import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function walk(dir: string, out: string[] = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(js|mjs|html|ts|tsx)$/.test(name)) out.push(full);
  }
  return out;
}

const controller = readFileSync("public/app/core/shell/xe-controller.js", "utf8");

describe("TMDB solo a través del Worker", () => {
  it("el frontend no contiene tokens ni llamadas directas a TMDB", () => {
    for (const file of [...walk("public/app"), ...walk("src")]) {
      if (file.endsWith("embedded-tmdb-worker.test.ts")) continue;
      const text = readFileSync(file, "utf8");
      expect(text, file).not.toMatch(/api\.themoviedb\.org/);
      expect(text, file).not.toMatch(/eyJhbGciOi[A-Za-z0-9_-]{20,}/);
      expect(text, file).not.toMatch(/api_key=/);
    }
  });

  it("xeTmdbJson pide a <relay>/tmdb<ruta> y falla sin relay", async () => {
    const from = controller.indexOf("function xeTmdbJson");
    const to = controller.indexOf("function xeResolveVodImdbId", from);
    const make = (base: string, fetchImpl: unknown) =>
      new Function("window", "fetch", `${controller.slice(from, to)}; return xeTmdbJson;`)(
        { XuperRelay: { relayBase: () => base } },
        fetchImpl,
      );
    const urls: string[] = [];
    const ok = make("https://w.example", (u: string) => {
      urls.push(u);
      return Promise.resolve({ ok: true, json: () => Promise.resolve({ results: [] }) });
    });
    expect(await ok("/search/movie?query=a")).toEqual({ results: [] });
    expect(urls).toEqual(["https://w.example/tmdb/search/movie?query=a"]);
    const none = make("", () => Promise.resolve({}));
    await expect(none("/search/movie?query=a")).rejects.toThrow();
  });
});

describe("Traducción de subtítulos por el Worker", () => {
  const mod = readFileSync("public/app/core/media/xe-auto-subs.mjs", "utf8");
  it("el controlador pasa translateUrl y el módulo la usa antes de los servicios públicos", () => {
    expect(controller).toMatch(/translateUrl:.*relayBase\(\)\+"\/translate"/);
    expect(mod).toContain("translateViaWorker(originals)");
    expect(mod.indexOf("translateViaWorker(originals)")).toBeLessThan(
      mod.indexOf("const res = await translateToSpanish(joined)"),
    );
  });
  it("avisa cuando no se pudo traducir y nunca deja el inglés como pista", () => {
    expect(mod).toContain("No se pudo traducir el subtítulo al español en este momento");
    expect(mod).not.toContain("Inglés (sin traducción fiable)");
  });
});

describe("Pistas automáticas ligadas al video actual", () => {
  it("solo se listan las pistas generadas del mismo título/episodio y se purgan al cambiar de video", () => {
    expect(controller).toContain("function xeAutoSubsCacheKey()");
    expect(controller).toMatch(/genTrack\.cacheId===xeAutoSubsCacheKey\(\)/);
    expect(controller).toMatch(/agTrack\.cacheId===xeAutoSubsCacheKey\(\)/);
    const purges = controller.match(/xeAutoSubsDiscardTrack&&xeAutoSubsDiscardTrack\(\)/g) || [];
    expect(purges.length).toBeGreaterThanOrEqual(2);
  });
});
