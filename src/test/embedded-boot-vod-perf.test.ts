import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const readApp = (rel: string) => readFileSync(`public/app/${rel}`, "utf8");

function loadRelayWithLocation(protocol = "https:") {
  const root = {
    location: { protocol },
    XuperConfig: { RELAY_URL: "https://relay.example", RELAY_ENABLED: true },
    CryptoJS: { MD5: () => ({ toString: () => "0123456789abcdef0123456789abcdef" }) },
  };
  return new Function(
    "globalThis",
    "window",
    "require",
    "localStorage",
    `${readApp("core/net/xe-relay.js")};return globalThis.XuperRelay;`,
  )(root, root, undefined, localStorage) as {
    isPortalBlocked: () => boolean;
    markPortalBlocked: () => void;
    isStreamHostBlocked: (url: string) => boolean;
    markStreamHostBlocked: (url: string) => void;
    fetchMedia: (
      fetcher: typeof fetch,
      req: { url: string; headers?: Record<string, string> },
      kind: string,
      options?: { headers?: Record<string, string> },
    ) => Promise<Response>;
  };
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-19T12:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Boot, relay & VOD startup optimizations", () => {
  it("loads external shaka-player asynchronously and bumps cache versions together", () => {
    const html = readApp("index.html");
    const sw = readApp("service-worker.js");
    expect(html).toMatch(/<script async src="https:\/\/cdn\.jsdelivr\.net\/npm\/shaka-player@/);
    expect(html).toContain(
      "s.async=true;s.src='https://cdnjs.cloudflare.com/ajax/libs/shaka-player/",
    );
    expect(html).toContain("?v=20261219a");
    expect(sw).toContain("x-syetv-shell-v86");
    expect(sw).toContain("x-syetv-assets-v86");
    expect(readApp("core/shell/xe-controller.js")).toContain("setTimeout(dismissSplashScreen,100)");
  });

  it("persists portal and stream host block markers for 20 minutes across reloads", () => {
    const relay1 = loadRelayWithLocation("https:");
    expect(relay1.isPortalBlocked()).toBe(false);
    expect(relay1.isStreamHostBlocked("http://vod.example.com/movie.mp4")).toBe(false);

    relay1.markPortalBlocked();
    relay1.markStreamHostBlocked("http://vod.example.com/movie.mp4");

    const relayReloaded = loadRelayWithLocation("https:");
    expect(relayReloaded.isPortalBlocked()).toBe(true);
    expect(relayReloaded.isStreamHostBlocked("http://vod.example.com/movie.mp4")).toBe(true);

    vi.advanceTimersByTime(20 * 60 * 1000 + 1);
    const relayExpired = loadRelayWithLocation("https:");
    expect(relayExpired.isPortalBlocked()).toBe(false);
    expect(relayExpired.isStreamHostBlocked("http://vod.example.com/movie.mp4")).toBe(false);
  });

  it("routes http:// media directly through the Worker on https:// pages without probing", async () => {
    const relay = loadRelayWithLocation("https:");
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("ok", { status: 200 }));

    await relay.fetchMedia(fetcher, { url: "http://plain-cdn.example/video.mp4" }, "stream");

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(String(fetcher.mock.calls[0]?.[0])).toBe(
      "https://relay.example/stream?url=http%3A%2F%2Fplain-cdn.example%2Fvideo.mp4",
    );
    expect(relay.isStreamHostBlocked("http://plain-cdn.example/video.mp4")).toBe(true);
  });

  it("bounds direct browser timeouts in xe-net without slow 4s probes", () => {
    const netSrc = readApp("core/net/xe-net.js");
    expect(netSrc).toContain("runMode(false, fastDirect ? 1 : 0, fastDirect ? 2200 : 8000)");
    expect(netSrc).toContain("runMode(false, isBrowserHttp ? 1 : 2, isBrowserHttp ? 2000 : 3500)");
  });

  it("prefetches SLB info concurrently with startPlayVOD in xe-vod-engine", async () => {
    const events: string[] = [];
    let releaseSlb!: () => void;
    let releaseMeta!: () => void;
    const slbPromise = new Promise<{ host: string }>((resolve) => {
      releaseSlb = () => {
        events.push("slb-resolved");
        resolve({ host: "slb.example" });
      };
    });
    const metaPromise = new Promise<Record<string, unknown>>((resolve) => {
      releaseMeta = () => {
        events.push("meta-resolved");
        resolve({
          episodeList: [
            {
              totalMovieList: [
                {
                  movieList: [
                    {
                      contentId: "m1",
                      encodeFormat: "h264",
                      videoFormat: "mp4",
                      resolution: "1080p",
                      licenseList: [{ tag: "free", license: "lic-1" }],
                    },
                  ],
                },
              ],
            },
          ],
          subtitlesList: [],
        });
      };
    });

    const getSlbInfo = vi.fn(() => {
      events.push("getSlbInfo-called");
      return slbPromise;
    });
    const startPlayVOD = vi.fn(() => {
      events.push("startPlayVOD-called");
      return metaPromise;
    });
    const createCflSession = vi.fn(() => ({
      mediaRequest: () => ({ url: "https://cdn.example/movie.mp4", headers: {} }),
    }));

    const root: Record<string, unknown> = {
      __vodRes: "1080p",
      signO3: () => "sig",
      CactusDirect: {
        http: vi.fn(),
        connect: () =>
          Promise.resolve({
            stream: {
              clearSlbCache: vi.fn(),
              getSlbInfo,
              startPlayVOD,
              createCflSession,
            },
          }),
      },
      CactusTracks: { collectSelected: () => [] },
    };

    const vodEngine = new Function(
      "window",
      "document",
      `${readApp("core/media/xe-vod-engine.js")};return window.CactusVODBrowser;`,
    )(root, document) as {
      prepare: (
        item: Record<string, unknown>,
        opts: Record<string, unknown>,
      ) => Promise<{ container?: string; url?: string }>;
    };

    const prep = vodEngine.prepare({ contentId: "vod-1", type: "movie" }, {});
    await Promise.resolve();
    await Promise.resolve();
    expect(startPlayVOD).toHaveBeenCalledTimes(1);
    expect(getSlbInfo).toHaveBeenCalledTimes(1);
    expect(events).toEqual(["getSlbInfo-called", "startPlayVOD-called"]);

    releaseMeta();
    releaseSlb();
    const res = await prep;
    expect(getSlbInfo).toHaveBeenCalledTimes(1);
    expect(res.container).toBe("mp4");
    expect(res.url).toBe("https://cdn.example/movie.mp4");
  });

  it("fast-paths H.264 playback and isolates __browserNoHevcMse from H.264/unknown titles", async () => {
    const legacyStart = vi.fn().mockResolvedValue("legacy-ok");
    const parseSegment0 = vi.fn();
    const root = {
      __browserNoHevcMse: true,
      location: { protocol: "https:" },
      Hls: { isSupported: () => true },
      MediaSource: { isTypeSupported: () => false },
      CactusFmp4: { parseSegment0 },
    };

    const hevc = new Function(
      "window",
      "document",
      "MediaSource",
      "Hls",
      `${readApp("core/media/xe-hevc-engine.js")};return window.CactusHEVC;`,
    )(root, document, root.MediaSource, root.Hls) as {
      start: (
        player: {
          encodeFormat: string;
          segments: Array<{ url: string }>;
          session?: { authHeaders: Record<string, string> };
          transcodeH264?: boolean;
        },
        info: Record<string, unknown>,
        legacy: (...a: unknown[]) => unknown,
      ) => Promise<unknown>;
    };

    const h264Player: {
      encodeFormat: string;
      segments: Array<{ url: string }>;
      session: { authHeaders: Record<string, string> };
      transcodeH264?: boolean;
    } = {
      encodeFormat: "h264",
      segments: [{ url: "https://cdn.example/seg0.ts" }],
      session: { authHeaders: {} },
    };
    const out = await hevc.start(h264Player, {}, legacyStart);
    expect(out).toBe("legacy-ok");
    expect(legacyStart).toHaveBeenCalledTimes(1);
    expect(h264Player.transcodeH264).toBeUndefined();
    expect(parseSegment0).not.toHaveBeenCalled();

    const hevcPlayer: {
      encodeFormat: string;
      segments: Array<{ url: string }>;
      transcodeH264?: boolean;
    } = {
      encodeFormat: "h265",
      segments: [{ url: "https://cdn.example/seg0.ts" }],
    };
    await hevc.start(hevcPlayer, {}, legacyStart);
    expect(hevcPlayer.transcodeH264).toBe(true);
  });

  it("keeps a loading indicator visible during __cactus_vod__ startup until playback begins", () => {
    const ctrl = readApp("core/shell/xe-controller.js");
    const from = ctrl.indexOf("function pn(e){");
    const to = ctrl.indexOf("function un(e,t,opts)", from);
    expect(from).toBeGreaterThan(-1);
    expect(to).toBeGreaterThan(from);
    const pnSrc = ctrl.slice(from, to).replace(/window\.pn=pn;?\s*$/, "");

    const statusCalls: string[] = [];
    const onStreamPlaying = vi.fn();
    const pe: {
      paused: boolean;
      readyState: number;
      currentTime: number;
      duration: number;
      classList: { add: ReturnType<typeof vi.fn>; remove: ReturnType<typeof vi.fn> };
      oncanplay?: () => void;
      onwaiting?: () => void;
      ontimeupdate?: () => void;
    } = {
      paused: true,
      readyState: 0,
      currentTime: 0,
      duration: 120,
      classList: { add: vi.fn(), remove: vi.fn() },
    };
    const root: Record<string, unknown> = {
      __onStreamPlaying: onStreamPlaying,
      XuperRelay: { relayBase: () => "" },
    };

    const pn = new Function(
      "window",
      "ke",
      "pe",
      "ue",
      "ea",
      "cn",
      "Fa",
      "Ca",
      "oi",
      "sa",
      "ri",
      "li",
      "pi",
      "syncPlayPauseButtons",
      "xeShouldForceRelay",
      "xeBuildRelayUrl",
      "handleEpisodeCompletion",
      `var Ya = "", ni = null;
       ${pnSrc}
       return pn;`,
    )(
      root,
      { playerMode: "vod", screen: "player", playerItem: {} },
      pe,
      null,
      "contain",
      (msg: string) => statusCalls.push(msg),
      vi.fn(),
      vi.fn(),
      vi.fn(),
      vi.fn(),
      vi.fn(),
      vi.fn(),
      vi.fn(),
      vi.fn(),
      () => false,
      (u: string) => u,
      vi.fn(),
    ) as (url: string) => void;

    pn("__cactus_vod__");
    expect(statusCalls).toEqual(["Iniciando reproducción…"]);

    pe.oncanplay?.();
    expect(statusCalls).toEqual(["Iniciando reproducción…", ""]);

    pe.onwaiting?.();
    expect(statusCalls[statusCalls.length - 1]).toBe("Cargando vídeo…");

    pe.currentTime = 0.5;
    pe.ontimeupdate?.();
    expect(onStreamPlaying).toHaveBeenCalledTimes(1);
    expect(statusCalls[statusCalls.length - 1]).toBe("");
  });

  it("lazy-loads heavy offline store indexes, deduplicates R(), races SW navigate, and prefetches HEVC seg 1", () => {
    const html = readApp("index.html");
    const sw = readApp("service-worker.js");
    const ctrl = readApp("core/shell/xe-controller.js");
    const hevc = readApp("core/media/xe-hevc-engine.js");

    expect(html).toContain('id="xe-critical-splash-css"');
    expect(html).toContain("window.__xeLoadBundledStore");
    expect(html).not.toContain('<script src="store/xe-vod-index.js');
    expect(html).not.toContain('<script src="store/xe-live-index.js');
    expect(sw).toContain("Promise.race");
    expect(ctrl).toContain("xuper_live_channels_v1");
    expect(ctrl).toContain('"cache"===g.source||"portal"===g.source');
    expect(ctrl).toContain("Xe(!0)");
    expect(hevc).toContain("prefetchPending");
  });

  it("protects Home inline live TV from portal rebuilds and increases live buffer cushion", () => {
    const ctrl = readApp("core/shell/xe-controller.js");
    const live = readApp("core/media/xe-live-engine.js");

    expect(ctrl).toContain("window.__xeHomeNeedsRebuild=(0!==_curP)");
    expect(ctrl).toContain("if(window.__xeKeepLiveOnTransition||!window.__xeHomeNeedsRebuild");
    expect(ctrl).toContain("liveSyncDurationCount:3,liveMaxLatencyDurationCount:8");
    expect(ctrl).toContain("window.__xeInlineAudioRequested=false");

    expect(live).toContain("liveSyncDurationCount:3");
    expect(live).toContain("liveMaxLatencyDurationCount:8");
    expect(live).toContain("manifestLoadingMaxRetry:4");
    expect(live).toContain("fragLoadingMaxRetry:4");
    expect(live).toContain("chunks.length>3?chunks.length-3");
    expect(live).toContain("_stallTicks>=16");
  });
});
