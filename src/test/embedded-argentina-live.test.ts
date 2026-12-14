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
  it("lee la lista M3U: sin duplicados, prefiere el que no tiene bloqueo geográfico y deja los datos directos", () => {
    const win = loadModule();
    const list = win.XeArgentinaLive.parse(M3U);
    expect(list.map((c: any) => c.name)).toEqual(["Canal A", "Canal B", "Canal C"]);
    expect(list[0].url).toBe("https://ejemplo.test/a720/index.m3u8");
    expect(list[0].streamUrl).toBe(list[0].url);
    expect(list[2].channelCode).toBe("arg-canal-c");
    expect(new Set(list.map((c: any) => c.channelCode)).size).toBe(3);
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
    expect(bridge).toContain("XeArgentinaLive.whenReady");
    expect(bridge).toContain("Canales con enlace directo (Argentina, ESPN): no necesitan la sesión del servicio");
    expect(read("index.html")).toMatch(/core\/media\/xe-argentina-live\.js\?v=/);
  });

  it("el módulo es ES5", () => {
    const code = read("core/media/xe-argentina-live.js").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    expect(code).not.toMatch(/=>|\blet\s|\bconst\s|`/);
  });
});
