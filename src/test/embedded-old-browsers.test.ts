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

function requireListener(listeners: Record<string, Array<(e: unknown) => void>>, type: string) {
  const listener = listeners[type]?.[0];
  if (!listener) throw new Error(`No se registró el evento ${type}`);
  return listener;
}

const indexHtml = readFileSync("public/app/index.html", "utf8");
const inlineScripts = Array.from(indexHtml.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)).map((m) => m[1] ?? "");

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
      (win["onerror"] as (...a: unknown[]) => void)("Unexpected token", "http://tv/app/core/x.js?v=1", 7, 3);
      expect(appended).toHaveLength(1);
      expect(String(appended[0]?.["textContent"])).toContain("Unexpected token en x.js?v=1:7");
      expect(win["__xuperErrors"]).toEqual(["Unexpected token en x.js?v=1:7"]);
    });

    it("un script que no carga sí muestra el cartel; una promesa rechazada solo se registra (con su origen)", () => {
      const { win, appended, listeners } = boot(TIZEN_UA);
      const err = new Error("sin red");
      err.stack = "Error: sin red\n    at fetchShelf (xe-bridge.js:10:5)\n    at run (xe-controller.js:3:1)";
      requireListener(listeners, "unhandledrejection")({ reason: err });
      expect(appended).toHaveLength(0);
      requireListener(listeners, "error")({ target: { tagName: "SCRIPT", src: "http://tv/app/core/y.js?v=2" } });
      expect(appended).toHaveLength(1);
      expect(String(appended[0]?.["textContent"])).toContain("No cargo y.js");
      const errs = win["__xuperErrors"] as string[];
      expect(errs).toHaveLength(2);
      expect(errs[0]).toContain("Promesa rechazada: sin red");
      expect(errs[0]).toContain("xe-bridge.js:10:5");
    });

    it("un módulo opcional (.mjs) que no carga no dispara el cartel", () => {
      const { appended, listeners } = boot(TIZEN_UA);
      requireListener(listeners, "error")({ target: { tagName: "SCRIPT", src: "http://tv/app/core/media/xe-auto-subs.mjs?v=1" } });
      expect(appended).toHaveLength(0);
    });

    it("con ?debug=1 también muestra las promesas rechazadas", () => {
      const { appended, listeners } = boot(DESKTOP_UA, "?debug=1");
      requireListener(listeners, "unhandledrejection")({ reason: new Error("x") });
      expect(appended).toHaveLength(1);
    });

    it("en PC solo registra el error, sin tapar la pantalla", () => {
      const { win, appended } = boot(DESKTOP_UA);
      (win["onerror"] as (...a: unknown[]) => void)("boom", "", 1, 1);
      expect(appended).toHaveLength(0);
      expect(win["__xuperErrors"]).toEqual(["boom en inline:1"]);
    });
  });
});

describe("tarjetas del inicio en Chromium 69", () => {
  const css = readFileSync("public/app/styles/xe-theme.css", "utf8");
  const start = css.lastIndexOf("@supports not (aspect-ratio: 1 / 1) {");
  const block = css.slice(start);

  it("el bloque de respaldo existe, va al final y usa medidas fijas 2:3 sin funciones ni gap nuevos", () => {
    expect(start).toBeGreaterThan(0);
    expect(block).toContain("width: 248px !important");
    expect(block).toContain("height: 372px !important");
    expect(block).toContain("margin-right: 24px !important");
    expect(block).toContain("gap: 0 !important");
    expect(block).toContain("overflow: hidden !important");
    expect(block).toContain("min-height: 442px");
    expect(block.slice(block.indexOf("{") + 1)).not.toMatch(/clamp\(|(^|[^-a-z])(min|max)\(|aspect-ratio\s*:|(^|[\s;{])inset\s*:|dvh/);
    expect(block).not.toMatch(/(^|[\s;{])gap:\s*[1-9]/);
  });

  it("no toca el móvil", () => {
    expect(block).not.toContain("xe-mobile");
  });

  describe("carga de portadas", () => {
    const ctl = readFileSync("public/app/core/shell/xe-controller.js", "utf8");
    const src = ctl.slice(ctl.indexOf("var xeNativeLazyImg"), ctl.indexOf("function Ze(e, t, skipLiveAutoplay)"));

    const make = (opts: { native: boolean; io: boolean }) => {
      const observed: Array<Record<string, unknown>> = [];
      let cb: (e: unknown[]) => void = () => {};
      const win: Record<string, unknown> = {};
      function IO(this: unknown, fn: (e: unknown[]) => void) {
        cb = fn;
      }
      IO.prototype.observe = (el: Record<string, unknown>) => observed.push(el);
      IO.prototype.unobserve = () => {};
      const HTMLImg = function () {} as unknown as { prototype: Record<string, unknown> };
      if (opts.native) HTMLImg.prototype["loading"] = "";
      const factory = new Function(
        "xeSafeUrl",
        "HTMLImageElement",
        "IntersectionObserver",
        `${src}; return {enqueueCatalogImg:enqueueCatalogImg};`,
      );
      const api = factory((u: string) => u, HTMLImg, opts.io ? IO : undefined);
      return { api, observed, fire: (els: unknown[]) => cb(els) };
    };
    const card = (n: number) => {
      const imgs: Array<Record<string, unknown>> = [];
      let prev: Record<string, unknown> | null = null;
      for (let i = 0; i < n; i++) {
        const img: Record<string, unknown> = { src: "" };
        const poster: Record<string, unknown> = { nextSibling: null, querySelector: () => img };
        img["parentNode"] = poster;
        if (prev) prev["nextSibling"] = poster;
        prev = poster;
        imgs.push(img);
      }
      return imgs;
    };

    it("en Chromium sin loading=lazy solo baja la portada visible y las 3 siguientes", () => {
      const { api, observed, fire } = make({ native: false, io: true });
      const imgs = card(8);
      imgs.forEach((im, i) => api.enqueueCatalogImg(im, "http://p/" + i + ".jpg", false));
      expect(imgs.every((im) => im["src"] === "")).toBe(true);
      expect(observed).toHaveLength(8);
      fire([{ isIntersecting: true, target: imgs[0] }]);
      expect(imgs.map((im) => im["src"])).toEqual([
        "http://p/0.jpg",
        "http://p/1.jpg",
        "http://p/2.jpg",
        "http://p/3.jpg",
        "",
        "",
        "",
        "",
      ]);
    });

    it("sin IntersectionObserver carga todo como antes; con loading nativo no usa observer", () => {
      const a = make({ native: false, io: false });
      const [x] = card(1);
      if (!x) throw new Error("No se creó la portada de prueba");
      a.api.enqueueCatalogImg(x, "http://p/x.jpg", false);
      expect(x["src"]).toBe("http://p/x.jpg");
      const b = make({ native: true, io: true });
      const [y] = card(1);
      if (!y) throw new Error("No se creó la portada de prueba");
      b.api.enqueueCatalogImg(y, "http://p/y.jpg", false);
      expect(y["src"]).toBe("http://p/y.jpg");
      expect(b.observed).toHaveLength(0);
    });

    it("las portadas prioritarias (eager) cargan de inmediato", () => {
      const { api, observed } = make({ native: false, io: true });
      const [z] = card(1);
      if (!z) throw new Error("No se creó la portada de prueba");
      api.enqueueCatalogImg(z, "http://p/z.jpg", true);
      expect(z["src"]).toBe("http://p/z.jpg");
      expect(observed).toHaveLength(0);
    });
  });
});

describe("vigilante de la pantalla de inicio (TV)", () => {
  const boot = inlineScripts.find((c) => c.includes("__xuperErrors")) as string;

  function run(opts: { visible: boolean; booted: boolean }) {
    const timers: Array<{ fn: () => void; ms: number }> = [];
    const appended: Array<{ textContent: string }> = [];
    const sp = {
      className: "splash-screen",
      style: { display: "" } as Record<string, string>,
      getBoundingClientRect: () => ({ width: opts.visible ? 1920 : 0, height: opts.visible ? 1080 : 0 }),
    };
    const win: Record<string, unknown> = {
      localStorage: { getItem: () => null },
      addEventListener: () => {},
      getComputedStyle: () => ({ display: opts.visible ? "flex" : "none", visibility: "visible", opacity: opts.visible ? "1" : "0" }),
    };
    if (opts.booted) win["__xuper"] = {};
    const doc = {
      getElementById: (id: string) => (id === "splash-screen" ? sp : null),
      createElement: () => ({ setAttribute() {}, style: {}, parentNode: null, textContent: "" }),
      documentElement: { appendChild: (el: { textContent: string }) => appended.push(el) },
    };
    new Function(
      "window", "document", "navigator", "location", "setTimeout", "clearTimeout", "console",
      boot,
    )(
      win, doc, { userAgent: "Mozilla/5.0 (Linux; Android 11; MiTV-AYFRO) TV" }, { search: "" },
      (fn: () => void, ms: number) => (timers.push({ fn, ms }), timers.length),
      () => {}, { error() {} },
    );
    timers.filter((t) => t.ms === 25000).forEach((t) => t.fn());
    return { appended, sp, win };
  }

  it("no avisa si la app ya arrancó, y oculta la pantalla de inicio que quedó puesta", () => {
    const r = run({ visible: true, booted: true });
    expect(r.appended.length).toBe(0);
    expect(r.sp.style["display"]).toBe("none");
  });
  it("no avisa si la pantalla de inicio ya no se ve", () => {
    const r = run({ visible: false, booted: false });
    expect(r.appended.length).toBe(0);
  });
  it("avisa solo si no arrancó y la pantalla de inicio sigue a la vista", () => {
    const r = run({ visible: true, booted: false });
    expect(r.appended.length).toBe(1);
    expect(r.appended[0]?.textContent).toContain("sigue visible tras 25 s");
  });
});

describe("barra del reproductor en canal maximizado (TV/PC)", () => {
  const css = readFileSync("public/app/styles/xe-theme.css", "utf8");
  it("la barra de botones tiene posición en px antes de cada clamp() (motores sin clamp)", () => {
    const rule = css.slice(css.indexOf("Canal maximizado: botones abajo"));
    expect(rule.indexOf("bottom: 22px !important")).toBeGreaterThan(-1);
    expect(rule.indexOf("bottom: 22px !important")).toBeLessThan(rule.indexOf("bottom: clamp(10px, 2vh, 24px)"));
    const generic = css.slice(css.indexOf("html.xe-device-pc #screen-player .player-touch-bar,\nhtml.xe-device-tv #screen-player .player-touch-bar {"));
    expect(generic.indexOf("top: 28px !important")).toBeLessThan(generic.indexOf("top: clamp(10px, 2vh, 28px)"));
    expect(generic.indexOf("height: 54px !important")).toBeLessThan(generic.indexOf("height: clamp(36px, 5.2vh, 54px)"));
  });
});
