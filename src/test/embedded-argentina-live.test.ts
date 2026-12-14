import { describe, expect, it } from "bun:test";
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
  new Function("window", src)(win);
  return { win, requested };
}

describe("Canales en vivo alojados en Worker y categoría Argentina", () => {
  it("no deja listas de canales, URLs de stream ni claves DRM en el repositorio", () => {
    const loaderSrc = read("core/media/xe-argentina-live.js");
    const liveIdxSrc = read("store/xe-live-index.js");
    expect(loaderSrc.length).toBeLessThan(8000);
    expect(loaderSrc).not.toMatch(/cenc\.mpd|\.m3u8|drmLicenseUri|clearKeys|oikoapp|holy-dew|sensa-cdn/i);
    expect(liveIdxSrc).not.toContain("__ESPN_CHANNELS");
    expect(liveIdxSrc).not.toContain("wiwy-espn");
    expect(existsSync(join(app, "media/ui/common/espn.png"))).toBe(false);
    expect(existsSync(join(app, "media/ui/common/espn2.png"))).toBe(false);
  });

  it("carga las listas desde /live/channels y resuelve un canal individual en /live/resolve", async () => {
    const { win, requested } = loadWorkerLoader({
      "https://xuper-webapp.cheito55.workers.dev/live/channels?group=all": {
        ok: true,
        groups: {
          argentina: [{ channelCode: "arg-tn", index: 1, name: "TN HD", logo: "https://x.test/tn.png", group: "argentina", isDash: true, isHls: false, drmScheme: "clearkey" }],
          sensa: [{ channelCode: "sensa-telefe", index: 1, name: "Telefe", logo: "", group: "sensa", isDash: false, isHls: true, drmScheme: "" }],
          deportes: [{ channelCode: "dep-tyc", index: 1, name: "TyC Sports", logo: "", group: "deportes", isDash: false, isHls: true, drmScheme: "" }],
        },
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
      win.XeArgentinaLive.whenAllReady(() => resolve());
    });

    expect(requested[0]).toBe("https://xuper-webapp.cheito55.workers.dev/live/channels?group=all");
    expect(win.XeArgentinaLive.get("argentina")).toHaveLength(1);
    expect(win.XeArgentinaLive.get("sensa")).toHaveLength(1);
    expect(win.XeArgentinaLive.get("deportes")).toHaveLength(1);
    expect(win.__ARG_CHANNELS[0].url).toBeUndefined();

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
    expect(bridge).toContain("sensa-argentina");
    expect(bridge).toContain("xsy_deportes");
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

describe("Móvil: buscador de canales sobre el mini reproductor", () => {
  const ctl = read("core/shell/xe-controller.js");
  const css = read("styles/xe-theme.css");

  it("se arma antes del mini reproductor y reproduce en la misma sección TV", () => {
    expect(ctl).toContain("xeBuildMobileLiveSearchBar()");
    expect(ctl.indexOf("xeBuildMobileLiveSearchBar();if(mlsBar)e.appendChild(mlsBar)")).toBeLessThan(ctl.indexOf('e.appendChild($);var t=n("div","live-info")'));
    expect(ctl).toContain("function xeMobileLiveSearchPlay");
    expect(ctl).toContain("getSearchChannelPool()");
  });

  it("los resultados van sobre el reproductor con fondo translúcido y solo en móvil", () => {
    expect(css).toMatch(/\.mls-bar \{ display: none; \}/);
    expect(css).toMatch(/html\.xe-mobile \.mls-results \{[^}]*rgba\(10, 14, 28, 0\.78\)/);
    expect(css).toContain("backdrop-filter: blur(10px)");
  });
});
