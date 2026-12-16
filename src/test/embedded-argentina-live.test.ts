import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const app = join(__dirname, "../../public/app");
const read = (p: string) => readFileSync(join(app, p), "utf8");

function loadWorkerLoader(mockFetchMap: Record<string, unknown>) {
  const requested: string[] = [];
  const win: any = {
    localStorage: { getItem: () => null, setItem: () => {} },
    XuperRelay: { relayBase: () => "https://xuper-webapp.cheito55.workers.dev" },
    fetch: (url: string) => {
      requested.push(url);
      const body = mockFetchMap[url] ?? { ok: false, error: "Not mocked" };
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve(body),
      });
    },
  };
  const src = read("core/media/xe-argentina-live.js");
  new Function("window", "XMLHttpRequest", src)(win, null);
  return { win, requested };
}

describe("Canales en vivo alojados en Worker y categoría Argentina", () => {
  it("no deja listas de canales, URLs de stream ni claves DRM en el repositorio", () => {
    const loaderSrc = read("core/media/xe-argentina-live.js");
    const liveIdxSrc = read("store/xe-live-index.js");
    expect(loaderSrc.length).toBeLessThan(12000);
    expect(loaderSrc).not.toMatch(/cenc\.mpd|https?:\/\/[^"'\s]*\.m3u8|oikoapp|holy-dew|sensa-cdn/i); /* sin URLs ni claves; los nombres de campo (clearKeys, drmLicenseUri) del contrato con el Worker están permitidos */
    expect(liveIdxSrc).not.toContain("__ESPN_CHANNELS");
    expect(liveIdxSrc).not.toContain("wiwy-espn");
    expect(existsSync(join(app, "media/ui/common/espn.png"))).toBe(false);
    expect(existsSync(join(app, "media/ui/common/espn2.png"))).toBe(false);
  });

  it("carga las listas desde /live/channels?group=unified y resuelve un canal individual en /live/resolve", async () => {
    const { win, requested } = loadWorkerLoader({
      "https://xuper-webapp.cheito55.workers.dev/live/channels?group=unified": {
        ok: true,
        categories: [{ id: "argentina", name: "Argentina" }],
        channels: [
          {
            channelCode: "arg-tn",
            index: 1,
            name: "TN HD",
            logo: "https://x.test/tn.png",
            category: "argentina",
            country: "Argentina",
            isDash: true,
            isHls: false,
            drmScheme: "clearkey",
          },
        ],
      },
      "https://xuper-webapp.cheito55.workers.dev/live/resolve?code=arg-tn": {
        ok: true,
        returnValue: true,
        channelCode: "arg-tn",
        name: "TN HD",
        url: "https://cdn.test/tn/manifest.mpd",
        proxyPath: "https://cdn.test/tn/manifest.mpd",
        isDash: true,
        isHls: false,
        drmScheme: "clearkey",
        clearKeys: { "0123456789abcdef0123456789abcdef": "fedcba9876543210fedcba9876543210" },
      },
    });

    await new Promise<void>((resolve) => {
      win.XeArgentinaLive.loadAll(() => resolve());
    });

    expect(requested[0]).toBe("https://xuper-webapp.cheito55.workers.dev/live/channels?group=unified");
    const argList: any[] = await new Promise((resolve) => {
      win.XeArgentinaLive.loadGroup("argentina", (list: any[]) => resolve(list));
    });
    expect(argList).toHaveLength(1);
    expect(argList[0].url).toBeUndefined();

    const resolved: any = await new Promise((resolve, reject) => {
      win.XeArgentinaLive.resolve("arg-tn", (err: Error | null, res: unknown) => {
        if (err) reject(err);
        else resolve(res);
      });
    });
    expect(resolved.url).toBe("https://cdn.test/tn/manifest.mpd");
    expect(resolved.clearKeys).toEqual({ "0123456789abcdef0123456789abcdef": "fedcba9876543210fedcba9876543210" });
  });

  it("usa el ID correcto argentina (sin id espn ni isEspn) en puente y controlador", () => {
    const bridge = read("core/shell/xe-bridge.js");
    const ctl = read("core/shell/xe-controller.js");
    expect(bridge).not.toContain("__ESPN_CHANNELS");
    expect(bridge).not.toMatch(/id:\s*['"]espn['"]/i);
    expect(bridge).not.toContain("isEspn");
    expect(ctl).not.toContain("__ESPN_CHANNELS");
    expect(ctl).not.toMatch(/id:\s*['"]espn['"]/i);
    expect(ctl).not.toContain("isEspn");
    expect(bridge).toContain("{ id: 'argentina', name: 'Argentina' }");
    expect(ctl).toContain('{id:"argentina",name:"Argentina"}');
    expect(bridge).not.toContain("sensa-argentina");
    expect(bridge).not.toContain("xsy_deportes");
  });

  it("el visor de YouTube se engancha al mini reproductor y al maximizado", () => {
    const ctl = read("core/shell/xe-controller.js");
    const yt = read("core/media/xe-youtube-live.js");
    expect(ctl).toContain("window.XeYouTube.show($,dt,ch)");
    expect(ctl).toContain("window.XeYouTube.show(se,pe,e)");
    expect(ctl).toContain("window.XeYouTube.hide(se)");
    expect(yt).toContain("strict-origin-when-cross-origin");
    expect(read("index.html")).toMatch(/xe-youtube-live\.js\?v=/);
    expect(read("styles/xe-theme.css")).toContain(".xe-yt-frame");
    const code = yt.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    expect(code).not.toMatch(/=>|\blet\s|\bconst\s|`/);
  });

  it("corrige reproducción DASH/HLS con cabeceras, iconos con fallback y compatibilidad Tizen", () => {
    const ctl = read("core/shell/xe-controller.js");
    const bridge = read("core/shell/xe-bridge.js");
    const relay = read("core/net/xe-relay.js");
    expect(relay).toContain('static.wikia.nocookie.net');
    expect(relay).toContain('&label=');
    expect(bridge).toContain("ev.stopPropagation()");
    expect(bridge).toContain("data-xe-ch-name");
    expect(bridge).toContain("!directRes.isDash && !directRes.drmScheme");
    expect(ctl).toContain("xeChannelBadgeDataUri");
    expect(ctl).toContain("img.pi-logo-img");
    expect(ctl).toContain("updateVisibleChannelLogos(e,!0)");
    expect(ctl).toContain("ch&&(ch.referer||ch.origin||ch.userAgent)");
    expect(ctl).toContain("ch&&ch.clearKeys");
    expect(ctl).toContain("xeUnwrapRelayUrl(e)||e");
    expect(ctl).not.toContain('img.loading="lazy"');
  });

  it("el módulo es ES5 estricto", () => {
    const code = read("core/media/xe-argentina-live.js").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    expect(code).not.toMatch(/=>|\blet\s|\bconst\s|`/);
    expect(code).not.toMatch(/\?\.[A-Za-z_$[(]|\.replaceAll\(/);
  });
  it("carga Deportes (ESPN/TyC) desde el Worker y filtra Argentina sin filtrar canales de otras categorías", async () => {
    const { win } = loadWorkerLoader({
      "https://xuper-webapp.cheito55.workers.dev/live/channels?group=unified": {
        ok: true,
        categories: [
          { id: "argentina", name: "Argentina" },
          { id: "deportes", name: "Deportes" },
        ],
        channels: [
          {
            channelCode: "yt-telefe-rosario",
            index: 1,
            name: "Telefe Rosario",
            category: "argentina",
            country: "Argentina",
            isYoutube: true,
            embedUrl: "https://www.youtube.com/embed/live_stream?channel=UCPr0HEFKN8wtDIfcPsVB10Q",
          },
          {
            channelCode: "dep-espn-1",
            index: 1,
            name: "ESPN",
            logo: "https://x.test/espn.png",
            category: "deportes",
            isDash: false,
            isHls: true,
          },
        ],
      },
      "https://xuper-webapp.cheito55.workers.dev/live/resolve?code=dep-espn-1": {
        ok: true,
        returnValue: true,
        channelCode: "dep-espn-1",
        name: "ESPN",
        category: "deportes",
        url: "https://cdn.test/espn/playlist.m3u8",
        proxyPath: "https://cdn.test/espn/playlist.m3u8",
        isDash: false,
        isHls: true,
      },
    });
    await new Promise<void>((resolve) => {
      win.XeArgentinaLive.loadAll(() => resolve());
    });
    const depList: any[] = await new Promise((resolve) => {
      win.XeArgentinaLive.loadGroup("deportes", (list: any[]) => resolve(list));
    });
    expect(depList).toHaveLength(1);
    expect(depList[0].channelCode).toBe("dep-espn-1");
    const resolved: any = await new Promise((resolve, reject) => {
      win.XeArgentinaLive.resolve("dep-espn-1", (err: Error | null, res: unknown) => {
        if (err) reject(err);
        else resolve(res);
      });
    });
    expect(resolved.proxyPath).toBe("https://cdn.test/espn/playlist.m3u8");
    const bridge = read("core/shell/xe-bridge.js");
    expect(bridge).toContain("Number(colId) === 76206");
    expect(bridge).toContain("mergeLiveChannelLists");
  });

  it("xe-net reconoce los códigos de sesión expirada portal100027-30 y aaa100029-30", () => {
    const netSrc = read("core/net/xe-net.js");
    const win: any = { XuperConfig: { PORTAL_HOSTS: ["a.test"], HEADERS: {} }, XuperCrypto: {}, XuperRelay: {} };
    new Function("globalThis", "require", "module", netSrc)(win, undefined, undefined);
    expect(win.XuperApi.isSessionError({ portalError: true, code: "portal100027" })).toBe(true);
    expect(win.XuperApi.isSessionError({ portalError: true, code: "portal100030" })).toBe(true);
    expect(win.XuperApi.isSessionError({ portalError: true, code: "aaa100029" })).toBe(true);
    expect(win.XuperApi.isSessionError({ portalError: true, code: "portal100024" })).toBe(false);
  });
});


describe("Buscador general: los canales de TV se reproducen en la sección de TV", () => {
  const ctl = read("core/shell/xe-controller.js");

  it("busca en todo el conjunto de canales (no solo la categoría abierta)", () => {
    expect(ctl).toContain('var chPool=(typeof getSearchChannelPool==="function")?getSearchChannelPool()');
  });

  it("conserva la marca de canal al normalizar y lo reproduce en TV, sin pasar por la ficha de películas", () => {
    expect(ctl).toContain("normItem.isChannel=!0;normItem._channel=e[t]._channel;normItem._chRef=e[t]._chRef;");
    expect(ctl).toContain("if (e._chRef) { playLiveSearchChannel(e._chRef); return; }");
  });
});

describe("Buscador general: canales en vivo se distinguen de pelis/series", () => {
  const ctl = read("core/shell/xe-controller.js");
  const css = read("styles/xe-theme.css");

  it("no hay segundo buscador sobre el mini reproductor y la tarjeta lleva etiqueta", () => {
    expect(ctl).not.toContain("xeBuildMobileLiveSearchBar");
    expect(css).not.toContain(".mls-bar");
    expect(ctl).toContain('"p-live-tag", "Canal en Vivo"');
    expect(ctl).toContain('card.classList.add("is-live-ch")');
  });

  it("el logo del canal se muestra completo (contain), sin zoom", () => {
    expect(css).toMatch(/\.search-cell \.poster\.is-live-ch \.p-img,[\s\S]*?object-fit: contain !important;/);
    expect(css).toContain(".p-live-tag");
  });
});

describe("Iconos de canales, LN+ en YouTube con failover, Agenda Deportiva integrada y fuentes en mini-reproductor", () => {
  const bridge = read("core/shell/xe-bridge.js");
  const ctl = read("core/shell/xe-controller.js");
  const sources = read("core/shell/xe-player-sources.js");
  const css = read("styles/xe-theme.css");
  const workerCandidates = [
    join(__dirname, "../../worker/x-syetv-worker-v7.22.3.js"),
    join(__dirname, "../../public/assets/aistudio/x-syetv-worker-v7.22.2_6cad8725.js"),
    join(__dirname, "../../public/assets/aistudio/x-syetv-worker-v7.21.0_e0d0fd3b.js"),
  ];
  const workerPath = workerCandidates.find((p) => existsSync(p)) || workerCandidates[0];
  const worker = existsSync(workerPath) ? readFileSync(workerPath, "utf8") : "";

  it.skipIf(!worker)("el Worker conserva logos tv-logos y prioridad YouTube para LN+", () => {
    expect(worker).toContain("UCba3hpU7EFBSk817y9qZkiA");
    expect(worker).toContain("13200 - (yt.priority * 10)");
    expect(worker).toContain("tv-logo/tv-logos");
    expect(worker).toContain("country: ch.country");
  });

  it("la Agenda Deportiva usa tarjetas seleccionables con el control remoto y una sola fuente (sportsonline)", () => {
    const yt = read("core/media/xe-youtube-live.js");
    expect(sources).toContain("xe-agenda-card focusable");
    expect(sources).toContain("tuneChannelObject");
    expect(sources).toContain("formatLocalTime");
    expect(sources).toContain("getAgendaFocusEl");
    expect(sources).toContain('label: streams[i].label || ("Señal " + (srcs.length + 1))');
    expect(yt).toContain("allow-scripts allow-same-origin allow-forms allow-presentation");
    expect(yt).toContain("xe-agenda-frame");
    expect(ctl).toContain("!ch._fromAgenda");
    expect(ctl).toContain("__xeFocusHomeTab");
    expect(ctl).toContain("XePlayerSources.openAgenda()");
    expect(bridge).toContain("addPortalCatAlias('deportes', colId)");
  });

  it("activa fallback de iconos cuando naturalWidth/naturalHeight es 0 y preserva señales YouTube", () => {
    expect(bridge).toContain("img.naturalWidth === 0 || img.naturalHeight === 0");
    expect(bridge).toContain("if (!directRes.isYoutube && w.CactusAVPlay");
    expect(bridge).toContain("isYoutube: isYoutube");
    expect(ctl).toContain("xeTryNextLiveSource");
    expect(ctl).toContain("res.isYoutube&&(res.embedUrl||res.proxyPath");
  });

  it("coloca .live-sources-btn sobre maximizar en mini-reproductor e integra Agenda Deportiva en vivo", () => {
    expect(ctl).toContain('n("button","live-sources-btn")');
    expect(ctl).toContain("XePlayerSources.openFromMiniPlayer(srcBtn)");
    expect(sources).toContain("openInlineAgenda");
    expect(sources).toContain(".xe-list-agenda");
    expect(sources).toContain(".xe-inline-agenda");
    expect(sources).toContain("resolveChannelInClientPool");
    expect(css).toContain(".live-info .live-sources-btn");
    expect(css).toContain(".xe-inline-agenda");
    expect(css).toContain(".xe-list-agenda");
  });

  it("mantiene sintaxis ES5 estricta en xe-bridge.js, xe-player-sources.js y xe-argentina-live.js", () => {
    for (const file of ["core/shell/xe-bridge.js", "core/shell/xe-player-sources.js", "core/media/xe-argentina-live.js", "core/media/xe-youtube-live.js"]) {
      const code = read(file).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
      expect(code).not.toMatch(/=>|\blet\s|\bconst\s|`/);
    }
  });
});
