import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const app = join(__dirname, "../../public/app");
const read = (p: string) => readFileSync(join(app, p), "utf8");

const M3U = `#EXTM3U
#EXTINF:-1 tvg-id="CanalA.ar@SD" tvg-logo="https://x/a.png" group-title="General",Canal A (720p)
https://ejemplo.test/a720/index.m3u8
#EXTINF:-1 tvg-id="CanalA.ar@SD" tvg-logo="https://x/a.png" group-title="General",Canal A (1080p) [Geo-blocked]
https://ejemplo.test/a1080/index.m3u8
#EXTINF:-1 tvg-id="CanalB.ar@HD" group-title="Noticias",Canal B (1080p)
https://ejemplo.test/b/index.m3u8
#EXTINF:-1 tvg-id="" group-title="Deportes",Canal C [Not 24/7]
#EXTVLCOPT:http-referrer=https://x/
http://ejemplo.test/c/live.m3u8
`;

function loadModule() {
  const win: any = { localStorage: { getItem: () => null, setItem: () => {} } };
  const src = read("core/media/xe-argentina-live.js").replace("setTimeout(start, 1500);", "");
  new Function("window", src)(win);
  return win;
}

describe("Categoría Argentina de Canales en vivo", () => {
  it("carga los tres grupos del JSON y conserva las URLs y metadatos de origen", () => {
    const win = loadModule();
    expect(win.__ARG_CHANNELS.length).toBe(168);
    expect(win.__SENSA_ARG_CHANNELS.length).toBe(262);
    expect(win.__SPORTS_ARG_CHANNELS.length).toBe(243);
    expect(win.XeArgentinaLive.get("argentina")).toHaveLength(168);
    expect(win.XeArgentinaLive.get("sensa")).toHaveLength(262);
    expect(win.XeArgentinaLive.get("deportes")).toHaveLength(243);
    for (const c of win.__ARG_CHANNELS.concat(win.__SENSA_ARG_CHANNELS, win.__SPORTS_ARG_CHANNELS)) {
      expect(c.url).toMatch(/^https?:\/\//);
      expect(c.streamUrl).toBe(c.url);
      expect(c.channelCode).toBeTruthy();
    }
    const withDrm = win.__ARG_CHANNELS.find((c: any) => c.drmScheme && c.drmLicenseUri);
    expect(withDrm).toBeTruthy();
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

  it("la categoría que se llamaba ESPN ahora se llama Argentina (mismo id interno)", () => {
    const bridge = read("core/shell/xe-bridge.js");
    const ctl = read("core/shell/xe-controller.js");
    expect(bridge).not.toMatch(/name: 'ESPN'/);
    expect(ctl).not.toMatch(/name:"ESPN"/);
    expect(bridge).toContain("{ id: 'espn', name: 'Argentina', isEspn: true }");
    expect(ctl).toContain('{id:"espn",name:"Argentina",isEspn:!0}');
  });

  it("la categoría usa los canales de Argentina, también sin sesión, y los enlaces directos no la necesitan", () => {
    const bridge = read("core/shell/xe-bridge.js");
    expect(bridge).toContain("sensa-argentina");
    expect(bridge).toContain("xsy_deportes");
    expect(read("index.html")).toMatch(/core\/media\/xe-argentina-live\.js\?v=/);
  });

  it("el módulo es ES5", () => {
    const code = read("core/media/xe-argentina-live.js").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    expect(code).not.toMatch(/=>|\blet\s|\bconst\s|`/);
  });
});
