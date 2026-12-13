import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const app = join(process.cwd(), "public/app");
const read = (p: string) => readFileSync(join(app, p), "utf8");

describe("Buscador de Internet (OK.ru)", () => {
  const html = read("index.html");
  const mod = read("core/shell/xe-web-search.js");
  const controller = read("core/shell/xe-controller.js");
  const css = read("styles/xe-theme.css");

  it("la pantalla carga el módulo con el mismo token de versión que el resto", () => {
    const tag = html.match(/core\/shell\/xe-web-search\.js\?v=([0-9a-z]+)/);
    const ctl = html.match(/core\/shell\/xe-controller\.js\?v=([0-9a-z]+)/);
    expect(tag).not.toBeNull();
    expect(tag![1]).toBe(ctl![1]);
    expect(html.indexOf("xe-web-search.js")).toBeLessThan(html.indexOf("xe-controller.js"));
    expect(html).toContain('id="ws-panel"');
  });

  it("filtra por duración en el Worker y lo anuncia en pantalla (película > 50 min, serie > 15 min)", () => {
    expect(mod).toContain("más de 50 min");
    expect(mod).toContain("más de 15 min");
    expect(mod).toContain("/okru/search?q=");
    expect(mod).toContain("/okru/resolve?id=");
    expect(mod).toContain("&kind=");
  });

  it("no guarda cookies ni habla con ok.ru desde el navegador", () => {
    expect(mod).not.toMatch(/https?:\/\/(?:www\.)?ok\.ru/i);
    expect(mod).not.toMatch(/document\.cookie|JSESSIONID|AUTHCODE|setRequestHeader/);
  });

  it("el controlador abre el módulo y la ficha vuelve al buscador", () => {
    expect(controller).toContain("XeWebSearch.open(xeWebSearchHost())");
    expect(controller).toMatch(/"websearch"===n\.screen/);
  });

  it("reproduce con la ficha del catálogo: item sin portal, con fuente y mime", () => {
    expect(mod).toContain("_portal = false");
    expect(mod).toContain("_detailsLoaded = true");
    expect(mod).toContain('"video/mp4"');
    expect(mod).toContain("application/vnd.apple.mpegurl");
  });

  it("el reproductor carga el HLS de fuentes sueltas (loadSource + attachMedia)", () => {
    expect(controller).toContain("try{hls.loadSource(e);hls.attachMedia(pe);}catch(_){}");
  });

  it("los estilos del buscador no usan funciones que Chromium 69 descarta", () => {
    const start = css.indexOf("/* Buscador de Internet (OK.ru).");
    const end = css.indexOf('/* Menú izquierdo: "Buscador de Internet"');
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const block = css.slice(start + 160, end).replace(/\/\*[\s\S]*?\*\//g, "");
    expect(block).not.toMatch(/clamp\(|\bmin\(|\bmax\(|aspect-ratio|[^-]gap\s*:/);
  });

  it("el módulo es ES5 (sin flechas, let/const ni plantillas)", () => {
    const code = mod.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    expect(code).not.toMatch(/=>|\blet\s|\bconst\s|`/);
  });

  it("distingue errores de OK_COOKIE caducado/faltante y 403 por origen", () => {
    expect(mod).toContain("cookie_expired");
    expect(mod).toContain("cookie_missing");
    expect(mod).toContain("Acceso bloqueado por origen (403)");
    expect(mod).not.toContain("versión 7.20.10");
  });
});

describe("Buscador de Internet (OK.ru): calidad según dispositivo", () => {
  const mod = read("core/shell/xe-web-search.js");
  const ctl = read("core/shell/xe-controller.js");

  it("en TV empieza en HD y deja las calidades pesadas para el final", () => {
    expect(mod).toContain("TV_MAX_RANK");
    expect(mod).toContain("xe-device-tv");
    expect(mod).toContain("function buildChain");
  });

  it("si una calidad falla o se queda sin imagen, prueba la siguiente", () => {
    expect(mod).toContain("function tryNext");
    expect(mod).toContain('addEventListener("error"');
    expect(mod).toContain("videoWidth === 0");
    expect(ctl).toContain("currentItem:function(){return ke.playerItem;}");
  });

  it("mientras quedan calidades de respaldo en OK.ru, no muestra error de canal y reintenta al maximizar", () => {
    expect(mod).toContain("hasFallback: hasFallback");
    expect(ctl).toContain("window.XeWebSearch.hasFallback()");
    expect(ctl).toContain("!pe.error");
  });
});
