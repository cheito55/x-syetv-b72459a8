import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildTvRedirectScript } from "../lib/tv-redirect-script";

// Samsung Tizen 5.5 = Chromium 69 (ES2018). Nada de sintaxis ni APIs más nuevas en lo que se carga suelto.
const TIZEN_UA =
  "Mozilla/5.0 (SMART-TV; LINUX; Tizen 5.5) AppleWebKit/537.36 (KHTML, like Gecko) 69.0.3497.106.1/5.5 TV Safari/537.36";
const DESKTOP_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

const MODERN = [
  { name: "optional chaining ?.", re: /\?\.[A-Za-z_$[(]/ },
  { name: "nullish ??", re: /\?\?=?[^?:]/ },
  { name: "replaceAll", re: /\.replaceAll\(/ },
  { name: "matchAll", re: /\.matchAll\(/ },
  { name: "Object.fromEntries", re: /Object\.fromEntries/ },
  { name: "Promise.allSettled", re: /Promise\.allSettled/ },
  { name: "structuredClone", re: /structuredClone/ },
  { name: "dvh", re: /\d\s*dvh/ },
  { name: "||= &&=", re: /\|\|=|&&=/ },
];

function listJs(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) listJs(p, out);
    else if (/\.(js|mjs)$/.test(f) && !/\.min\.js$/.test(f)) out.push(p);
  }
  return out;
}

const indexHtml = readFileSync("public/app/index.html", "utf8");
const inlineScripts = Array.from(indexHtml.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)).map((m) => m[1]);

describe("compatibilidad con Chromium 69 (Samsung Tizen 5.5)", () => {
  it("los scripts sueltos de /app no usan sintaxis ni APIs ES2020+", () => {
    const found: string[] = [];
    for (const f of [...listJs("public/app/core"), ...listJs("public/app/store")]) {
      const src = readFileSync(f, "utf8");
      for (const m of MODERN) if (m.re.test(src)) found.push(`${f}: ${m.name}`);
    }
    expect(found).toEqual([]);
  });

  it("los scripts en línea de /app/index.html son ES5", () => {
    expect(inlineScripts.length).toBeGreaterThan(0);
    for (const code of inlineScripts) {
      for (const m of MODERN) expect(m.re.test(code), m.name).toBe(false);
      expect(/=>|\blet\s|\bconst\s|`/.test(code)).toBe(false);
    }
  });

  it("el script del <head> de la página contenedora es ES5 y redirige solo en TV", () => {
    const code = buildTvRedirectScript("Tizen|SMART-TV");
    for (const m of MODERN) expect(m.re.test(code), m.name).toBe(false);
    expect(/=>|\blet\s|\bconst\s|`/.test(code)).toBe(false);

    const run = (ua: string, search = "", store: Record<string, string> = {}) => {
      const calls: string[] = [];
      const win = {
        location: { search, hash: "#x", replace: (u: string) => calls.push(u) },
        localStorage: { getItem: (k: string) => store[k] ?? null },
        innerWidth: 1920,
        innerHeight: 1080,
        screen: { width: 1920, height: 1080 },
      };
      new Function("window", "navigator", code)(win, { userAgent: ua, maxTouchPoints: 1 });
      return calls;
    };
    expect(run(TIZEN_UA, "?a=1")).toEqual(["/app/index.html?a=1#x"]);
    expect(run(DESKTOP_UA)).toEqual([]);
    expect(run(DESKTOP_UA, "?layout=tv")).toEqual(["/app/index.html?layout=tv#x"]);
    expect(run(DESKTOP_UA, "", { "xuper.layout_mode": "tv" })).toHaveLength(1);
    expect(run(DESKTOP_UA, "?layout=pc", { "xuper.layout_mode": "tv" })).toEqual([]);
    // sin localStorage ni window.screen no debe lanzar
    expect(() => new Function("window", "navigator", code)({ location: { search: "", hash: "", replace() {} } }, { userAgent: "x" })).not.toThrow();
  });

  it("la ruta / inserta ese script antes del paquete de React", () => {
    const route = readFileSync("src/routes/index.tsx", "utf8");
    expect(route).toContain("scripts: [{ children: buildTvRedirectScript(TV_UA.source) }]");
  });

  describe("aviso de error al iniciar", () => {
    const errorScript = inlineScripts.find((c) => c.includes("__xuperErrors")) as string;

    const boot = (ua: string, search = "") => {
      const appended: Array<Record<string, unknown>> = [];
      const listeners: Record<string, Array<(e: unknown) => void>> = {};
      const win: Record<string, unknown> = {
        localStorage: { getItem: () => null },
        addEventListener: (t: string, fn: (e: unknown) => void) => (listeners[t] = (listeners[t] || []).concat(fn)),
      };
      const doc = {
        createElement: () => ({ style: {}, setAttribute() {}, parentNode: null as unknown }),
        documentElement: { appendChild: (el: Record<string, unknown>) => appended.push(el) },
        getElementById: () => null,
      };
      new Function("window", "document", "navigator", "location", "setTimeout", "clearTimeout", "console", errorScript)(
        win,
        doc,
        { userAgent: ua },
        { search },
        () => 1,
        () => {},
        { error() {} },
      );
      return { win, appended, listeners };
    };

    it("en TV muestra el error en pantalla", () => {
      const { win, appended } = boot(TIZEN_UA);
      (win.onerror as (...a: unknown[]) => void)("Unexpected token", "http://tv/app/core/x.js?v=1", 7, 3);
      expect(appended).toHaveLength(1);
      expect(String(appended[0].textContent)).toContain("Unexpected token en x.js?v=1:7");
      expect(win.__xuperErrors).toEqual(["Unexpected token en x.js?v=1:7"]);
    });

    it("captura promesas rechazadas y scripts que no cargan", () => {
      const { win, appended, listeners } = boot(TIZEN_UA);
      listeners.unhandledrejection[0]({ reason: new Error("sin red") });
      listeners.error[0]({ target: { tagName: "SCRIPT", src: "http://tv/app/core/y.js?v=2" } });
      expect(String(appended[0].textContent)).toContain("Promesa rechazada: sin red");
      expect(String(appended[0].textContent)).toContain("No cargo y.js");
      expect((win.__xuperErrors as string[]).length).toBe(2);
    });

    it("en PC solo registra el error, sin tapar la pantalla", () => {
      const { win, appended } = boot(DESKTOP_UA);
      (win.onerror as (...a: unknown[]) => void)("boom", "", 1, 1);
      expect(appended).toHaveLength(0);
      expect(win.__xuperErrors).toEqual(["boom en inline:1"]);
    });
  });
});
