import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

const controller = readFileSync("public/app/core/shell/xe-controller.js", "utf8");
const bridge = readFileSync("public/app/core/shell/xe-bridge.js", "utf8");

type Item = { id: string; category?: string; _catOrder?: Record<string, number> };
type HomeReply = {
  returnValue?: boolean;
  items?: Item[];
  fallback?: boolean;
  shelves?: Array<{ name: string; ids: string[] }>;
};

/** Carga N() y sus ayudantes tal cual están en el controlador, con un portal simulado. */
function load(opts: { u: Item[]; replies: Record<string, HomeReply | "error">; screen?: string }) {
  const ke = { screen: opts.screen || "home" };
  const start = controller.indexOf("function N(){");
  const end = controller.indexOf("function xeCatalogSig()");
  expect(start).toBeGreaterThan(0);
  expect(end).toBeGreaterThan(start);
  const source = controller.slice(start, end);

  const timers: Array<{ ms: number; fn: () => void }> = [];
  const applied: Array<Record<string, Item[]>> = [];
  const y: Record<string, unknown> = { roots: 0, refreshing: false };
  const D = (
    _m: string,
    p: { root: string },
    cb: (err: unknown, res: HomeReply | null) => void,
  ) => {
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
  const roots = ["featured", "movies", "series", "anime", "kids", "explorar", "free"];
  const factory = new Function(
    "u",
    "y",
    "D",
    "P",
    "getActiveVodRoots",
    "setTimeout",
    "xeShelves",
    "xeSaveShelves",
    "window",
    "ke",
    `${source}; return { N: N, keep: xeKeepRootFromCurrent };`,
  );
  const shelves: Record<string, unknown> = {};
  const api = factory(
    opts.u,
    y,
    D,
    (e: Record<string, Item[]>) => applied.push(e),
    () => roots,
    fakeTimeout,
    shelves,
    () => {},
    {},
    ke,
  );
  return { ...api, timers, applied, y, shelves, ke };
}

const live = (ids: string[]): HomeReply => ({
  returnValue: true,
  items: ids.map((id) => ({ id })),
});
const bundled = (ids: string[]): HomeReply => ({
  returnValue: true,
  fallback: true,
  items: ids.map((id) => ({ id })),
});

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

  it("no actualiza el catálogo mientras se reproduce: espera 30 s y lo intenta de nuevo (máx. 6 veces)", () => {
    const t = load({
      u: [],
      replies: { movies: { returnValue: true, items: [{ id: "1" }] } },
      screen: "player",
    });
    t.N();
    expect(t.y.refreshing).toBe(false);
    expect(t.timers.map((x: { ms: number }) => x.ms)).toEqual([30000]);
    t.ke.screen = "home";
    t.timers[0].fn();
    expect(t.applied.length).toBeGreaterThan(0);
  });

  it("reintenta cada vez más espaciado y se detiene tras 4 intentos", () => {
    const t = load({
      u: [],
      replies: {
        featured: "error",
        movies: "error",
        series: "error",
        anime: "error",
        kids: "error",
      },
    });
    const waits: number[] = [];
    t.N();
    for (let i = 0; i < 6 && t.timers.length; i++) {
      const next = t.timers.shift();
      if (!next) throw new Error("No se programó el siguiente reintento");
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
    expect(controller).toContain(
      '("portal"!==t||(xeCatalogSig()!==__sigBefore||window.__xeShelvesChanged)&&xeCanRefreshHomeNow())',
    );
    expect(controller).toContain(
      'function xeCanRefreshHomeNow(){try{if("home"!==ke.screen)return!1;var f=ke.focus;return!f||void 0!==f._tab}catch(e){return!1}}',
    );
  });
});

describe("Inicio: mismas columnas recomendadas que la app original", () => {
  it("cada pestaña pide al portal sus columnas recomendadas (las que se renuevan solas) y las pone primero", () => {
    expect(bridge).toContain("var fetchRecommended = function(code, pgSize)");
    for (const code of ["masnew_movies", "masnew_series", "masnew_anime", "masnew_featured"]) {
      expect(bridge).toContain(`fetchRecommended('${code}'`);
    }
    expect(bridge).toContain(
      "var raw = [].concat(lists[3].assets, lists[0] || [], lists[1] || [], lists[2] || []);",
    ); // películas
    expect(bridge).toContain(
      "var raw = [].concat(lists[2].assets, lists[0] || [], lists[1] || []);",
    ); // series y anime
    expect(bridge).toContain(
      "var raw = [].concat(resArr[3].assets, resArr[0] || [], resArr[1] || [], resArr[2] || []);",
    ); // destacados
  });

  it("si una columna recomendada no existe o falla, las listas fijas siguen funcionando", () => {
    const helper = bridge.slice(
      bridge.indexOf("var fetchRecommended"),
      bridge.indexOf("var mapServerNode"),
    );
    expect(helper).toContain(".catch(function() { return none; })");
    expect(helper).toContain("tr[aá]iler");
  });
});

describe("Inicio y Explorar: filas con el nombre que les pone el portal (género y plataforma)", () => {
  const shelfSrc = bridge.slice(
    bridge.indexOf("var shelfAdultRegex"),
    bridge.indexOf("var mapServerNode"),
  );
  const buildShelves = new Function(`${shelfSrc}; return buildShelves;`)() as (
    cols: Array<{ name: string; assetList: Array<{ contentId: string }> }>,
    mapped: Array<{ id: string }>,
  ) => Array<{ name: string; ids: string[] }>;
  const assets = (...ids: string[]) => ids.map((contentId) => ({ contentId }));
  const mapped = (...ids: string[]) => ids.map((id) => ({ id }));

  it("arma una fila por columna del portal con su nombre, en su orden y sin repetir títulos", () => {
    const out = buildShelves(
      [
        { name: "Netflix", assetList: assets("1", "2", "2", "3", "4") },
        { name: "Familia", assetList: assets("5", "6", "7") },
        { name: "Netflix", assetList: assets("8", "9", "10") }, // nombre repetido: se ignora
      ],
      mapped("1", "2", "3", "4", "5", "6", "7", "8", "9", "10"),
    );
    expect(out).toEqual([
      { name: "Netflix", ids: ["1", "2", "3", "4"] },
      { name: "Familia", ids: ["5", "6", "7"] },
    ]);
  });

  it("descarta filas de adultos, filas casi vacías y títulos que no se pudieron mostrar", () => {
    const out = buildShelves(
      [
        { name: "Contenido +18", assetList: assets("1", "2", "3") },
        { name: "Adult Swim", assetList: assets("4", "5", "6") },
        { name: "Suspenso", assetList: assets("7", "8") }, // menos de 3
        { name: "Drama", assetList: assets("9", "10", "11", "12") },
      ],
      mapped("1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11"), // el 12 no se mapeó
    );
    expect(out.map((x) => x.name)).toEqual(["Adult Swim", "Drama"]);
    expect(out[1]?.ids).toEqual(["9", "10", "11"]);
  });

  it("el puente tiene la raíz explorar (masnew_explorar) y manda las filas junto con los títulos", () => {
    expect(bridge).toContain("rootName === 'explorar'");
    expect(bridge).toContain("fetchRecommended('masnew_explorar', 60)");
    expect(bridge).toContain("items: merged, shelves: homeShelves");
    expect(bridge).toContain(
      "items: homeCache[rootCheck], shelves: homeShelvesCache[rootCheck] || []",
    );
  });

  it("N() guarda las filas de cada categoría que llegó en vivo y conserva las anteriores si falla", () => {
    const t = load({
      u: [],
      replies: {
        featured: { ...live(["f1"]), shelves: [{ name: "Netflix", ids: ["f1", "f2", "f3"] }] },
        movies: live(["m1"]),
        series: live(["s1"]),
        anime: live(["a1"]),
        kids: live(["k1"]),
        explorar: { ...live(["e1"]), shelves: [{ name: "HBO Max", ids: ["e1", "e2", "e3"] }] },
        free: live(["g1"]),
      },
    });
    t.N();
    expect(t.shelves.destacado).toEqual([{ name: "Netflix", ids: ["f1", "f2", "f3"] }]);
    expect(t.shelves.explorar).toEqual([{ name: "HBO Max", ids: ["e1", "e2", "e3"] }]);
    expect(t.shelves.pelicula).toBeUndefined();
  });

  it("las pestañas usan esas filas (con su título) y si no hay, siguen con las filas de siempre", () => {
    for (const ck of ["destacado", "pelicula", "serie", "infantil", "anime"]) {
      expect(controller).toContain(`xeOtHome(e,t,"${ck}",`);
    }
    expect(controller).toContain(
      "function xeOtHome(e,t,ck,title){var n=t.slice(6),rows=xeShelfRows(ck,12);if(rows.length>=2)return Ot(e,rows[0]?.items,860,title,rows);n.length&&Ot(e,n,860,title)}",
    );
    expect(controller).toContain("function Ot(e, t, i, a, ov) {");
    expect(controller).toContain("rowTitles.push(ov[oi].title);");
    expect(controller).toContain('"Más títulos para descubrir"'); // filas de siempre como respaldo
  });

  it("Explorar usa las filas del portal en vez de buscar «netflix» en los títulos", () => {
    expect(controller).toContain('var xr = xeShelfRows("explorar", 14);');
    expect(controller).toContain("sections.push({title: xr[xi].title, items: xr[xi].items});");
    expect(controller).toContain("var filtered = sec.items ? sec.items.slice() :");
  });

  it("el caché del catálogo guarda primero lo que usan las filas y la raíz explorar se refresca", () => {
    expect(controller).toContain('"kids","explorar","free"]');
    expect(controller).toContain("(i<220||want[String(it.id)])");
    expect(controller).toContain("xuper_home_shelves_v1");
  });

  it("xeShelfRows resuelve los ids contra el catálogo, respeta el orden del portal y omite filas casi vacías", () => {
    const src = controller.slice(
      controller.indexOf("function xeShelfRows"),
      controller.indexOf("function saveCachedCatalog"),
    );
    const u = ["1", "2", "3", "4", "5"].map((id) => ({ id, title: `T${id}` }));
    const xeShelves = {
      explorar: [
        { name: "Prime Video", ids: ["3", "1", "2", "99"] }, // el 99 no está en el catálogo
        { name: "Suspenso", ids: ["4", "99"] }, // queda con 1 título: se omite
        { name: "Familia", ids: ["5", "4", "2"] },
      ],
    };
    const xeShelfRows = new Function("u", "xeShelves", `${src}; return xeShelfRows;`)(
      u,
      xeShelves,
    ) as (ck: string, max?: number) => Array<{ title: string; items: Array<{ id: string }> }>;
    const rows = xeShelfRows("explorar", 14);
    expect(rows.map((r) => r.title)).toEqual(["Prime Video", "Familia"]);
    expect(rows[0]?.items.map((i) => i.id)).toEqual(["3", "1", "2"]);
    expect(xeShelfRows("pelicula")).toEqual([]);
  });

  it("con adultos activados, la fila +18 de Explorar se arma con todo el catálogo (no solo con los títulos del banner)", () => {
    expect(controller).toContain(
      'dailyRotatePool((sec.isAdultSection ? u : t).filter(sec.filter), "explorar_sec_"',
    );
    expect(controller).toContain(
      'sections.push({title: "🔞 Películas para adultos (+18)", isAdultSection: true',
    );
    // si adultos está apagado, el puente no mapea títulos adultos ni filas con nombre de adultos
    expect(bridge).toContain("if (nodeAdult && !isAdultContentEnabled()) return null;");
  });

  describe("cada fila trae SU contenido (no un adelanto repetido entre plataformas)", () => {
    const src = bridge.slice(
      bridge.indexOf("var resolveColumns"),
      bridge.indexOf("var fetchRecommended"),
    );
    type Col = {
      id: string;
      name: string;
      assetList: Array<{ contentId: string }>;
      resolved?: boolean;
    };
    const mk = (fetchShelf: (id: string, n: number) => Promise<Array<{ contentId: string }>>) =>
      new Function("fetchShelf", "Date", `${src}; return resolveColumns;`)(fetchShelf, Date) as (
        cols: Col[],
      ) => Promise<Col[]>;
    const list = (...ids: string[]) => ids.map((contentId) => ({ contentId }));
    const generic = () => list("1", "2", "3", "4", "5", "6");

    it("pide a cada columna su propio contenido por columnId y reemplaza el adelanto", async () => {
      const asked: string[] = [];
      const resolve = mk(async (id) => {
        asked.push(id);
        return {
          prime: list("p1", "p2", "p3"),
          apple: list("a1", "a2", "a3"),
          hulu: list("h1", "h2", "h3"),
        }[id as "prime"];
      });
      const out = await resolve([
        { id: "prime", name: "Prime Video Movie", assetList: generic() },
        { id: "apple", name: "Apple TV+ Movie", assetList: generic() },
        { id: "hulu", name: "Hulu Movie", assetList: generic() },
      ]);
      expect(asked.sort()).toEqual(["apple", "hulu", "prime"]);
      expect(out.map((c) => c.assetList[0]?.contentId)).toEqual(["p1", "a1", "h1"]);
    });

    it("si una columna no responde y su adelanto es idéntico al de otras, descarta esa fila; si es único, la conserva", async () => {
      const resolve = mk(async (id) => (id === "prime" ? list("p1", "p2", "p3") : []));
      const out = await resolve([
        { id: "prime", name: "Prime Video", assetList: generic() },
        { id: "apple", name: "Apple TV+", assetList: generic() }, // sin respuesta + adelanto repetido → fuera
        { id: "hulu", name: "Hulu", assetList: generic() }, // idem
        { id: "fam", name: "Familia", assetList: list("f1", "f2", "f3") }, // sin respuesta pero adelanto propio → se queda
      ]);
      expect(out.map((c) => c.name)).toEqual(["Prime Video", "Familia"]);
    });

    it("el puente usa resolveColumns dentro de fetchRecommended", () => {
      expect(bridge).toContain("return resolveColumns(keep).then(function(good) {");
    });
  });
});

describe("Rotaci\u00F3n diaria real: cach\u00E9 IDB, puente, hero y reconstrucci\u00F3n diferida", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("xe-repository: si el cach\u00E9 IDB expir\u00F3 o es de ayer, espera datos frescos del portal y solo cae al viejo si falla la red", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 12, 23, 55, 0));
    const repoSrc = readFileSync("public/app/core/net/xe-repository.js", "utf8");
    const records = new Map<
      string,
      { key: string; value: unknown; expires: number; savedAt: number; day?: number }
    >();
    records.set('u1:getNextColumns:["masnew_movies",1,30]', {
      key: 'u1:getNextColumns:["masnew_movies",1,30]',
      value: { recommendList: [{ name: "Portada de ayer" }] },
      expires: Date.now() + 60_000,
      savedAt: Date.now(),
      day: 20261211,
    });
    const fakeIdb = {
      open: () => {
        const req: any = {};
        queueMicrotask(() => {
          req.result = {
            objectStoreNames: { contains: () => true },
            transaction: () => ({
              objectStore: () => ({
                get: (k: string) => {
                  const gr: any = {};
                  queueMicrotask(() => {
                    gr.result = records.get(k) || null;
                    gr.onsuccess && gr.onsuccess();
                  });
                  return gr;
                },
                put: (rec: any) => {
                  records.set(rec.key, rec);
                },
                clear: () => records.clear(),
              }),
            }),
          };
          req.onsuccess && req.onsuccess();
        });
        return req;
      },
    };
    const mod: { exports: any } = { exports: {} };
    new Function("module", "exports", "require", "indexedDB", repoSrc)(
      mod,
      mod.exports,
      () => ({ PORTAL_CODE: "xuper", EP: { getNextColumns: "/v1/next" }, fields: () => ({}) }),
      fakeIdb,
    );
    let callCount = 0;
    let shouldFail = false;
    const cat = new mod.exports.Catalog(
      {
        call: () => {
          callCount++;
          if (shouldFail) return Promise.reject(new Error("offline"));
          return Promise.resolve({ data: { recommendList: [{ name: "Portada nueva de hoy" }] } });
        },
      },
      { userId: "u1", userToken: "tok", fields: () => ({}) },
    );
    const first = await cat.getNextColumns("masnew_movies", 1, 30);
    expect(callCount).toBe(1);
    expect(first.recommendList[0].name).toBe("Portada nueva de hoy");
    expect(records.get('u1:getNextColumns:["masnew_movies",1,30]')?.day).toBe(20261212);

    const cachedSameDay = await cat.getNextColumns("masnew_movies", 1, 30);
    expect(callCount).toBe(1);
    expect(cachedSameDay.recommendList[0].name).toBe("Portada nueva de hoy");

    vi.setSystemTime(new Date(2026, 11, 13, 0, 5, 0));
    shouldFail = true;
    const fallbackOnError = await cat.getNextColumns("masnew_movies", 1, 30);
    expect(callCount).toBe(2);
    expect(fallbackOnError.recommendList[0].name).toBe("Portada nueva de hoy");
  });

  it("xe-bridge: expira homeCache al cambiar el d\u00EDa o pasados 30 min, avisa en wake y admite hasta 22 columnas", () => {
    expect(bridge).toContain("var HOME_CACHE_TTL = 30 * 60 * 1000;");
    expect(bridge).toContain("var cacheDayOk = homeCacheDay[rootCheck] === localDayKey();");
    expect(bridge).toContain(
      "var cacheAgeOk = (Date.now() - (homeCacheTs[rootCheck] || 0)) < HOME_CACHE_TTL;",
    );
    expect(bridge).toContain(
      "!params.forceRefresh && homeCache[rootCheck] && homeCache[rootCheck].length > 0 && cacheDayOk && cacheAgeOk",
    );
    expect(bridge).toContain("xe-portal-cache-cleared");
    expect(bridge).toContain("curDay !== lastActiveDay");
    expect(bridge).toContain("queue.length < 22");
    expect(bridge).toContain("if (col && col.name &&");
  });

  it("qt() rota las portadas hero cada d\u00EDa con __dailyRotationOffset=0 y N() dispara xeMaybeRefreshPortal al cambiar de d\u00EDa", () => {
    vi.useFakeTimers();
    const rotStart = controller.indexOf("var __dailyRotationOffset=0;");
    const rotEnd = controller.indexOf("function xeOtHome(");
    const rotSrc = controller.slice(rotStart, rotEnd);
    const u = Array.from({ length: 12 }, (_, idx) => ({
      id: "id" + (idx + 1),
      title: "Pel\u00EDcula " + (idx + 1),
      category: "pelicula",
      poster: "http://img/p" + idx + ".jpg",
      landscape: "http://img/l" + idx + ".jpg",
      _catOrder: { pelicula: idx },
    }));
    const runQtForDay = (day: number) => {
      vi.setSystemTime(new Date(2026, 11, day, 12, 0, 0));
      const fn = new Function(
        "u",
        "c",
        "isAdultVodItem",
        "xeAdultEnabled",
        rotSrc + "; return qt;",
      )(
        u,
        (s: string) => s.toLowerCase(),
        () => false,
        () => false,
      ) as (cat: string) => Array<{ id: string }>;
      return fn("pelicula")
        .slice(0, 6)
        .map((x) => x.id);
    };
    const day12 = runQtForDay(12);
    const day13 = runQtForDay(13);
    const day14 = runQtForDay(14);
    expect(
      new Set([day12.join(","), day13.join(","), day14.join(",")]).size,
    ).toBeGreaterThanOrEqual(2);

    expect(controller).toContain("function xeFlushPendingHomeRebuild(keepTab)");
    expect(controller).toContain("function xeMaybeRefreshPortal(force)");
    expect(controller).toContain("window.__xeHomeNeedsRebuild=!0;");
    expect(controller).toContain("y.lastLiveDay=");
  });
});
