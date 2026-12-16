import { describe, expect, it, vi } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const appDir = join(__dirname, "../../public/app");
const workerPath = [
  join(__dirname, "../../worker/x-syetv-worker-v7.22.3.js"),
  join(__dirname, "../../public/assets/x-syetv-worker-v7.22.3.js"),
].find((p) => existsSync(p)) || join(__dirname, "../../worker/x-syetv-worker-v7.22.3.js");

function encodeSportsonlineEconfig(payloadObj: Record<string, unknown>): string {
  const jsonB64 = Buffer.from(JSON.stringify(payloadObj), "utf8").toString("base64");
  const chunkLen = Math.ceil(jsonB64.length / 4);
  const origParts = [
    jsonB64.slice(0, chunkLen),
    jsonB64.slice(chunkLen, chunkLen * 2),
    jsonB64.slice(chunkLen * 2, chunkLen * 3),
    jsonB64.slice(chunkLen * 3),
  ];
  // Worker order = [2, 0, 3, 1]: slot i encodes origParts[order[i]] and inserts decoy at index 3
  const order = [2, 0, 3, 1];
  const encodedChunks = order.map((origIdx) => {
    const b64 = Buffer.from(origParts[origIdx] ?? "", "utf8").toString("base64");
    return b64.slice(0, 3) + "X" + b64.slice(3);
  });
  const maxLen = Math.max(...encodedChunks.map((c) => c.length));
  const padded = encodedChunks.map((c) => c.padEnd(maxLen, "="));
  return Buffer.from(padded.join(""), "utf8").toString("base64");
}

function loadWorkerModule() {
  const raw = readFileSync(workerPath, "utf8");
  const body = raw.replace(/export\s+default\s*\{/, "return {");
  return new Function(body)();
}

describe("Worker v7.22.3 /live/sports-events + /live/sports-resolve (FutbolVicio + Sportsonline)", () => {
  it("extrae el .m3u8 de _econfig dentro del iframe y devuelve URL firmada de /stream", async () => {
    const worker = loadWorkerModule();
    const fakeM3u8 = "https://cdn-live.test/live/ch1/playlist.m3u8";
    const enc = encodeSportsonlineEconfig({
      stream_url_nop2p: fakeM3u8,
      stream_url: "https://cdn-live.test/p2p/ch1/playlist.m3u8",
      turnstile_key: "",
      sandbox_block: true,
    });

    const phpUrl = "https://sportsonliinne.click/channels/hd/hd8.php";
    const embedUrl = "https://3f341c2da63a1637a756ed216fbc68f0.dynprayer.net/e/abc123";

    const origFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const u = typeof input === "string" ? input : input.toString();
      if (u === phpUrl) {
        return new Response(
          `<div id="html1"><img src="SCCfwxq.png"></div><iframe src="${embedUrl}" allowfullscreen></iframe>`,
          { status: 200, headers: { "Content-Type": "text/html" } },
        );
      }
      if (u === embedUrl) {
        const hdrs = new Headers(init?.headers);
        if (hdrs.get("Origin") !== "https://sportsonliinne.click") {
          return new Response("Forbidden", { status: 403 });
        }
        return new Response(`<script>window._econfig = "${enc}";</script>`, {
          status: 200,
          headers: { "Content-Type": "text/html" },
        });
      }
      if (u === fakeM3u8) {
        return new Response("#EXTM3U\n#EXT-X-VERSION:3\n#EXTINF:4,\nseg1.ts\n", {
          status: 200,
          headers: { "Content-Type": "application/vnd.apple.mpegurl" },
        });
      }
      return new Response("Not Found", { status: 404 });
    }) as typeof fetch;

    try {
      const req = new Request(
        `https://xuper-webapp.cheito55.workers.dev/live/sports-resolve?url=${encodeURIComponent(phpUrl)}&refresh=1`,
        { headers: { Origin: "https://x-syetv.lovable.app" } },
      );
      const res = await worker.fetch(
        req,
        {
          ALLOWED_ORIGINS: "https://x-syetv.lovable.app",
          RELAY_SALT: "0123456789abcdef0123456789abcdef",
        },
        { waitUntil: () => {} },
      );

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.ok).toBe(true);
      expect(data.isYoutube).toBe(false);
      expect(data.isHls).toBe(true);
      expect(data.directUrl).toBe(fakeM3u8);
      expect(data.proxyPath).toContain("https://xuper-webapp.cheito55.workers.dev/stream?url=");
      expect(data.proxyPath).toContain(encodeURIComponent(fakeM3u8));
      expect(data.proxyPath).toContain("&h_ref=");
      expect(data.proxyPath).toContain("&h_org=");
      expect(data.proxyPath).toContain("&s=");
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it("informa notLiveYet cuando el canal aún devuelve 404 y bloquea hosts fuera de la lista blanca", async () => {
    const worker = loadWorkerModule();
    const phpNotLive = "https://sportsonliinne.click/channels/bra/br1.php";
    const embedNotLive = "https://filemars.net/e/br1test";
    const enc404 = encodeSportsonlineEconfig({
      stream_url_nop2p: "https://cdn-live.test/live/br1/index.m3u8",
    });

    const origFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const u = typeof input === "string" ? input : input.toString();
      if (u === phpNotLive)
        return new Response(`<iframe src="${embedNotLive}"></iframe>`, { status: 200 });
      if (u === embedNotLive)
        return new Response(`<script>window._econfig="${enc404}";</script>`, { status: 200 });
      return new Response("Not Found", { status: 404 });
    }) as typeof fetch;

    try {
      const blockedReq = new Request(
        `https://xuper-webapp.cheito55.workers.dev/live/sports-resolve?url=${encodeURIComponent("https://evil.attacker.example/test.php")}`,
        { headers: { Origin: "https://x-syetv.lovable.app" } },
      );
      const blockedRes = await worker.fetch(
        blockedReq,
        { ALLOWED_ORIGINS: "https://x-syetv.lovable.app" },
        {},
      );
      expect(blockedRes.status).toBe(403);

      const req404 = new Request(
        `https://xuper-webapp.cheito55.workers.dev/live/sports-resolve?url=${encodeURIComponent(phpNotLive)}&refresh=1`,
        { headers: { Origin: "https://x-syetv.lovable.app" } },
      );
      const res404 = await worker.fetch(
        req404,
        { ALLOWED_ORIGINS: "https://x-syetv.lovable.app" },
        {},
      );
      expect(res404.status).toBe(200);
      const json404 = await res404.json();
      expect(json404.ok).toBe(false);
      expect(json404.notLiveYet).toBe(true);
      expect(json404.status).toBe(404);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it("la webapp resuelve eventos evt-* mediante /live/sports-resolve sin usar iframe ni XeYouTube", async () => {
    const requested: string[] = [];
    const argSrc = readFileSync(join(appDir, "core/media/xe-argentina-live.js"), "utf8");
    expect(argSrc.length).toBeLessThan(12000);

    const php1 = "https://sportsonliinne.click/channels/hd/hd8.php";
    const php2 = "https://sportsonliinne.click/channels/hd/hd9.php";
    const win = {
      localStorage: { getItem: () => null, setItem: () => {} },
      XuperRelay: { relayBase: () => "https://xuper-webapp.cheito55.workers.dev" },
      XeArgentinaLive: {} as {
        isSupportedChannelCode: (c: string) => boolean;
        registerAgendaChannel: (ch: Record<string, unknown>) => void;
        resolve: (
          code: string,
          cb: (err: Error | null, res: Record<string, unknown>) => void,
          force: boolean,
          idx: number,
        ) => void;
      },
      fetch: (url: string) => {
        requested.push(url);
        if (url.indexOf(encodeURIComponent(php1)) !== -1) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () =>
              Promise.resolve({
                ok: false,
                returnValue: false,
                notLiveYet: true,
                error: "Transmisión aún no disponible (HTTP 404)",
              }),
          });
        }
        if (url.indexOf(encodeURIComponent(php2)) !== -1) {
          return Promise.resolve({
            ok: true,
            status: 200,
            json: () =>
              Promise.resolve({
                ok: true,
                returnValue: true,
                isYoutube: false,
                isHls: true,
                url: "https://xuper-webapp.cheito55.workers.dev/stream?url=https%3A%2F%2Fcdn.test%2Fhd9.m3u8",
                proxyPath:
                  "https://xuper-webapp.cheito55.workers.dev/stream?url=https%3A%2F%2Fcdn.test%2Fhd9.m3u8",
              }),
          });
        }
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve({ ok: false }),
        });
      },
    };
    new Function("window", "XMLHttpRequest", argSrc)(win, null);

    expect(win.XeArgentinaLive.isSupportedChannelCode("evt-123")).toBe(true);
    win.XeArgentinaLive.registerAgendaChannel({
      channelCode: "evt-123",
      name: "River x Boca",
      agendaUrl: php1,
      sources: [
        { index: 0, label: "Señal 1", agendaUrl: php1, isAgendaStream: true, kind: "hls" },
        { index: 1, label: "Señal 2", agendaUrl: php2, isAgendaStream: true, kind: "hls" },
      ],
    });

    await expect(
      new Promise((resolve, reject) => {
        win.XeArgentinaLive.resolve(
          "evt-123",
          (err: Error | null, res: unknown) => {
            if (err) reject(err);
            else resolve(res);
          },
          true,
          0,
        );
      }),
    ).rejects.toThrow(/404|disponible/i);

    const res2 = await new Promise<Record<string, unknown>>((resolve, reject) => {
      win.XeArgentinaLive.resolve(
        "evt-123",
        (err: Error | null, res: Record<string, unknown>) => {
          if (err) reject(err);
          else resolve(res);
        },
        true,
        1,
      );
    });
    expect(res2.isYoutube).toBe(false);
    expect(res2.isHls).toBe(true);
    expect(res2.proxyPath).toContain("/stream?url=");
    expect(requested.some((u) => u.includes("/live/resolve?code=evt-123"))).toBe(false);
    expect(requested.some((u) => u.includes("/live/sports-resolve?url="))).toBe(true);

    const sourcesSrc = readFileSync(join(appDir, "core/shell/xe-player-sources.js"), "utf8");
    const bridgeSrc = readFileSync(join(appDir, "core/shell/xe-bridge.js"), "utf8");
    const ctlSrc = readFileSync(join(appDir, "core/shell/xe-controller.js"), "utf8");
    expect(sourcesSrc).toContain("agendaUrl: streams[i].url");
    expect(sourcesSrc).toContain("isYoutube: false");
    expect(sourcesSrc).toContain("registerAgendaChannel");
    expect(bridgeSrc).toContain("var sAgenda = String(src.agendaUrl || '')");
    expect(bridgeSrc).toContain("evt");
    expect(ctlSrc).toContain("nextCh.agendaUrl=");
  });

  it("fusiona futbolvicio.xyz y sportsonline.st en un único listado, prioriza español y deja el resto en Fuentes", async () => {
    const worker = loadWorkerModule();
    const now = Date.now();
    const limaDt = new Date(now + 3600000 - 5 * 3600000);
    const yyyy = limaDt.getUTCFullYear();
    const mm = String(limaDt.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(limaDt.getUTCDate()).padStart(2, "0");
    const hh = String(limaDt.getUTCHours()).padStart(2, "0");
    const mi = String(limaDt.getUTCMinutes()).padStart(2, "0");

    const lisbonParts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Lisbon",
      weekday: "long",
      hourCycle: "h23",
      hour: "2-digit",
      minute: "2-digit",
    }).formatToParts(new Date(now + 3600000));
    const lp = (t: string) => lisbonParts.find((x) => x.type === t)?.value || "";
    const progTxt = [
      lp("weekday").toUpperCase(),
      "HD1 ENGLISH",
      "BR1 BRAZILIAN",
      "HD8 SPANISH",
      `${lp("hour")}:${lp("minute")}   Liverpool x AFC Bournemouth | https://sportsonliinne.click/channels/bra/br1.php`,
      `${lp("hour")}:${lp("minute")}   Liverpool x AFC Bournemouth | https://sportsonliinne.click/channels/hd/hd1.php`,
      `${lp("hour")}:${lp("minute")}   Only Sportsonline x Club | https://sportsonliinne.click/channels/hd/hd8.php`,
    ].join("\n");

    const origFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const u = typeof input === "string" ? input : input.toString();
      if (u.includes("futbolvicio.xyz/api/agenda")) {
        return new Response(JSON.stringify({
          eventos: [{
            fecha: `${yyyy}-${mm}-${dd}`,
            hora: `${hh}:${mi}`,
            torneo: "Inglaterra",
            titulo: "EFL Cup: Liverpool vs AFC Bournemouth",
            opciones: [
              { id: "fv-br", nombre: "Sportv BR HD", src: "dl" },
              { id: "fv-es", nombre: "ESPN FHD", src: "xu" },
            ],
          }],
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      if (u.includes("sportsonline.st/prog.txt")) {
        return new Response(progTxt, { status: 200, headers: { "Content-Type": "text/plain" } });
      }
      return new Response("Not found", { status: 404 });
    }) as typeof fetch;

    try {
      const req = new Request("https://xuper-webapp.cheito55.workers.dev/live/sports-events?refresh=1", {
        headers: { Origin: "https://x-syetv.lovable.app" },
      });
      const res = await worker.fetch(req, { ALLOWED_ORIGINS: "https://x-syetv.lovable.app" }, { waitUntil: () => {} });
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.ok).toBe(true);
      expect(json.events.length).toBe(2);
      const liverpool = json.events.find((e: { title: string }) => /Liverpool/i.test(e.title));
      expect(liverpool).toBeTruthy();
      expect(liverpool.primaryLang).toBe("es");
      expect(liverpool.streams[0].lang).toBe("es");
      expect(liverpool.streams[0].label).toContain("ESPN");
      expect(liverpool.streams.length).toBe(4);
      expect(liverpool.streams.some((st: { provider: string }) => st.provider === "sportsonline")).toBe(true);
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  it("resuelve señales de futbolvicio.xyz (/api/resolve -> /s/...) y evita 403 con UA Mozilla en sportsonline", async () => {
    const worker = loadWorkerModule();
    const fvApi = "https://futbolvicio.xyz/api/resolve?id=fv-es";
    const fvM3u8 = "https://futbolvicio.xyz/s/demoToken";
    const enc = encodeSportsonlineEconfig({
      stream_url_nop2p: "https://cdn-dead.test/404.m3u8",
      stream_url: "https://cdn-live.test/ok/playlist.m3u8",
    });
    const spPhp = "https://sportsonliinne.click/channels/hd/hd8.php";
    const spEmb = "https://e0a5e5e0bf492b7a94c77886bd09b57b.dynprayer.net/e/demo123";

    const origFetch = globalThis.fetch;
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const u = typeof input === "string" ? input : input.toString();
      const ua = new Headers(init?.headers).get("User-Agent") || "";
      if (/Mozilla\/5\.0/i.test(ua) && (u === spEmb || u.includes("cdn-live.test"))) {
        return new Response("Forbidden", { status: 403 });
      }
      if (u.startsWith(fvApi)) {
        return new Response(JSON.stringify({ ok: true, url: "/s/demoToken" }), {
          status: 200, headers: { "Content-Type": "application/json" },
        });
      }
      if (u === fvM3u8) {
        return new Response("#EXTM3U\n#EXTINF:4,\n/s/seg1\n", {
          status: 200, headers: { "Content-Type": "application/vnd.apple.mpegurl" },
        });
      }
      if (u === spPhp) return new Response(`<iframe src="${spEmb}"></iframe>`, { status: 200 });
      if (u === spEmb) return new Response(`<script>_econfig="${enc}";</script>`, { status: 200 });
      if (u === "https://cdn-live.test/ok/playlist.m3u8") {
        return new Response("#EXTM3U\n#EXTINF:4,\nseg.ts\n", { status: 200 });
      }
      return new Response("Not Found", { status: 404 });
    }) as typeof fetch;

    try {
      const env = { ALLOWED_ORIGINS: "https://x-syetv.lovable.app", RELAY_SALT: "0123456789abcdef0123456789abcdef" };
      const fvRes = await worker.fetch(
        new Request(`https://xuper-webapp.cheito55.workers.dev/live/sports-resolve?url=${encodeURIComponent(fvApi)}&refresh=1`, {
          headers: { Origin: "https://x-syetv.lovable.app" },
        }),
        env, { waitUntil: () => {} },
      );
      const fvJson = await fvRes.json();
      expect(fvJson.ok).toBe(true);
      expect(fvJson.directUrl).toBe(fvM3u8);
      expect(fvJson.proxyPath).toContain(encodeURIComponent("https://futbolvicio.xyz/"));

      const spRes = await worker.fetch(
        new Request(`https://xuper-webapp.cheito55.workers.dev/live/sports-resolve?url=${encodeURIComponent(spPhp)}&refresh=1`, {
          headers: { Origin: "https://x-syetv.lovable.app" },
        }),
        env, { waitUntil: () => {} },
      );
      const spJson = await spRes.json();
      expect(spJson.ok).toBe(true);
      expect(spJson.directUrl).toBe("https://cdn-live.test/ok/playlist.m3u8");
      expect(spJson.proxyPath).toContain("&h_ua=node");
    } finally {
      globalThis.fetch = origFetch;
    }
  });
});
