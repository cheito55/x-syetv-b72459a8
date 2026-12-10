import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const controller = readFileSync("public/app/core/shell/xe-controller.js", "utf8");
const bridge = readFileSync("public/app/core/shell/xe-bridge.js", "utf8");

type Item = { id: string; category?: string; _catOrder?: Record<string, number> };
type HomeReply = { returnValue?: boolean; items?: Item[]; fallback?: boolean };

/** Carga N() y sus ayudantes tal cual están en el controlador, con un portal simulado. */
function load(opts: { u: Item[]; replies: Record<string, HomeReply | "error"> }) {
  const start = controller.indexOf("function N(){");
  const end = controller.indexOf("function xeCatalogSig()");
  expect(start).toBeGreaterThan(0);
  expect(end).toBeGreaterThan(start);
  const source = controller.slice(start, end);

  const timers: Array<{ ms: number; fn: () => void }> = [];
  const applied: Array<Record<string, Item[]>> = [];
  const y: Record<string, unknown> = { roots: 0, refreshing: false };
  const D = (_m: string, p: { root: string }, cb: (err: unknown, res: HomeReply | null) => void) => {
    const r = opts.replies[p.root];
    if (r === "error") cb("sin conexión", null);
    else cb(null, r ?? { returnValue: true, items: [] });
    return true;
  };
  const fakeTimeout = (fn: () => void, ms: number) => {
    // los pasos de 250ms entre raíces se ejecutan al instante; el resto se guarda para inspeccionarlo
    if (ms === 250) fn();
    else timers.push({ ms, fn });
    return 0;
  };
  const roots = ["featured", "movies", "series", "anime", "kids", "free"];
  const factory = new Function(
    "u",
    "y",
    "D",
    "P",
    "getActiveVodRoots",
    "setTimeout",
    `${source}; return { N: N, keep: xeKeepRootFromCurrent };`,
  );
  const api = factory(opts.u, y, D, (e: Record<string, Item[]>) => applied.push(e), () => roots, fakeTimeout);
  return { ...api, timers, applied, y };
}

const live = (ids: string[]): HomeReply => ({ returnValue: true, items: ids.map((id) => ({ id })) });
const bundled = (ids: string[]): HomeReply => ({ returnValue: true, fallback: true, items: ids.map((id) => ({ id })) });

describe("Inicio: el catálogo del portal se actualiza de verdad", () => {
  it("con el portal respondiendo, aplica lo que llegó en vivo y no reintenta", () => {
    const t = load({
      u: [],
      replies: {
        featured: live(["f1", "f2"]),
        movies: live(["m1"]),
        series: live(["s1"]),
        anime: live(["a1"]),
        kids: live(["k1"]),
        free: live(["g1"]),
      },
    });
    t.N();
    expect(t.applied).toHaveLength(1);
    expect(t.applied[0].featured.map((i: Item) => i.id)).toEqual(["f1", "f2"]);
    expect(t.timers).toHaveLength(0);
    expect(t.y.retries).toBe(0);
  });

  it("si el portal no respondió y el puente devolvió la lista de fábrica, NO la toma como la de hoy y reintenta", () => {
    const previous: Item[] = [{ id: "ayer", category: "destacado", _catOrder: { destacado: 0 } }];
    const t = load({
      u: previous,
      replies: {
        featured: bundled(["x1"]),
        movies: bundled(["x2"]),
        series: "error",
        anime: bundled(["x3"]),
        kids: bundled(["x4"]),
        free: live(["g1"]), // «free» siempre es estática por diseño: no cuenta como señal de que hay conexión
      },
    });
    t.N();
    expect(t.applied).toHaveLength(0);
    expect(previous).toHaveLength(1);
    expect(t.timers.map((x: { ms: number }) => x.ms)).toEqual([30_000]);
  });

  it("si solo falla una categoría, conserva lo último bueno de esa y actualiza las demás", () => {
    const t = load({
      u: [
        { id: "m-b", category: "pelicula", _catOrder: { pelicula: 1 } },
        { id: "m-a", category: "pelicula,destacado", _catOrder: { pelicula: 0, destacado: 3 } },
        { id: "s-old", category: "serie", _catOrder: { serie: 0 } },
      ],
      replies: {
        featured: live(["f1"]),
        movies: bundled(["fabrica"]),
        series: live(["s1"]),
        anime: live(["a1"]),
        kids: live(["k1"]),
        free: live(["g1"]),
      },
    });
    t.N();
    expect(t.applied).toHaveLength(1);
    expect(t.applied[0].movies.map((i: Item) => i.id)).toEqual(["m-a", "m-b"]); // orden guardado, sin «fabrica»
    expect(t.applied[0].series.map((i: Item) => i.id)).toEqual(["s1"]);
    expect(t.timers.map((x: { ms: number }) => x.ms)).toEqual([30_000]);
  });

  it("reintenta cada vez más espaciado y se detiene tras 4 intentos", () => {
    const t = load({ u: [], replies: { featured: "error", movies: "error", series: "error", anime: "error", kids: "error" } });
    const waits: number[] = [];
    t.N();
    for (let i = 0; i < 6 && t.timers.length; i++) {
      const next = t.timers.shift()!;
      waits.push(next.ms);
      next.fn();
    }
    expect(waits).toEqual([30_000, 90_000, 180_000, 300_000]);
    expect(t.timers).toHaveLength(0);
  });
});

describe("Inicio: puente y arranque", () => {
  it("el puente avisa con fallback:true siempre que devuelve la lista de fábrica en vez de datos en vivo", () => {
    expect(bridge.match(/fallback: true/g)?.length).toBeGreaterThanOrEqual(5);
    expect(bridge).toContain("if (!liveItems || !liveItems.length)");
  });

  it("la actualización en vivo arranca a los 4 s (no a los 18 s)", () => {
    expect(controller).toContain("y.rootsLoaded=!0;N();}},4000);");
    expect(controller).not.toContain("N();}},18000);");
  });

  it("el inicio se vuelve a dibujar tras una actualización en vivo solo si cambió algo y el foco está en el menú", () => {
    expect(controller).toContain('("portal"!==t||xeCatalogSig()!==__sigBefore&&xeCanRefreshHomeNow())');
    expect(controller).toContain('function xeCanRefreshHomeNow(){try{if("home"!==ke.screen)return!1;var f=ke.focus;return!f||void 0!==f._tab}catch(e){return!1}}');
  });
});

describe("Inicio: mismas columnas recomendadas que la app original", () => {
  it("cada pestaña pide al portal sus columnas recomendadas (las que se renuevan solas) y las pone primero", () => {
    expect(bridge).toContain("var fetchRecommended = function(code, pgSize)");
    for (const code of ["masnew_movies", "masnew_series", "masnew_anime", "masnew_featured"]) {
      expect(bridge).toContain(`fetchRecommended('${code}'`);
    }
    expect(bridge).toContain("var raw = [].concat(lists[3] || [], lists[0] || [], lists[1] || [], lists[2] || []);"); // películas
    expect(bridge).toContain("var raw = [].concat(lists[2] || [], lists[0] || [], lists[1] || []);"); // series y anime
    expect(bridge).toContain("var raw = [].concat(resArr[3] || [], resArr[0] || [], resArr[1] || [], resArr[2] || []);"); // destacados
  });

  it("si una columna recomendada no existe o falla, las listas fijas siguen funcionando", () => {
    const helper = bridge.slice(bridge.indexOf("var fetchRecommended"), bridge.indexOf("var mapServerNode"));
    expect(helper).toContain(".catch(function() { return []; })");
    expect(helper).toContain("tr[aá]iler");
  });
});

