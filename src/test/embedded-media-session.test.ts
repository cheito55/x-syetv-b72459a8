import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const source = (name: string) => readFileSync(`public/app/core/${name}.js`, "utf8");
const HOUR = 3600000;
const PREFIX = "cactus.samsung.v101.device.";
type PoolSession = { userId: string; userToken: string; sn: string; drmId: string; ts: number };
interface Device {
  userId: string; userToken: string; sessionTs: number; drmId: string; _memGrace: unknown;
  store: { get: (key: string) => string | null };
  adoptSession: (session: PoolSession) => PoolSession;
  isSessionStale: (age?: number) => boolean;
  invalidateSession: () => string;
  setSession: (id: string, token: string, ts?: number, origin?: string) => void;
}
interface Relay {
  fetchFallbackSession: (fetcher: typeof fetch, device: unknown, options?: { exclude: string }) => Promise<PoolSession>;
  fetchMedia: (fetcher: typeof fetch, req: { url: string; headers?: Record<string, string> }, kind: string, options?: { headers: Record<string, string> }) => Promise<Response>;
  streamUrl: (req: { url: string }) => string;
  isImgHostBlocked: (url: string) => boolean;
  markStreamHostBlocked: (url: string) => void;
  attachHls: (video: object, hls: object) => void;
  destroyHls: (video: object) => void;
  transcodeRequest: (fetcher: typeof fetch, path: string, options: object) => Promise<Response>;
  recoverHls: (state: object, hls: object, error: object, renew: () => Promise<void>, fail: (error: Error) => void) => Promise<void> | void;
}
function loadRelay(): Relay {
  const root = {
    XuperConfig: { RELAY_URL: "https://relay.example", RELAY_ENABLED: true, RELAY_SALT: "test" },
    CryptoJS: { MD5: () => ({ toString: () => "0123456789abcdef0123456789abcdef" }) },
  };
  return new Function("globalThis", "require", "localStorage", `${source("net/xe-relay")};return globalThis.XuperRelay;`)(root, undefined, localStorage) as Relay;
}
function loadDevice(): Device {
  localStorage.setItem(PREFIX + "xuper.sn", "test-device");
  localStorage.setItem(PREFIX + "xuper.drmId", "test-drm");
  const storage = {
    get: (key: string) => localStorage.getItem(PREFIX + key),
    set: (key: string, value: string) => localStorage.setItem(PREFIX + key, value),
  };
  return new Function("globalThis", "require", "localStorage", "storage", `${source("net/xe-identity")};return new globalThis.XuperDevice.Device({storage});`)({ XuperConfig: { DEVICE_TEMPLATE: {} } }, undefined, localStorage, storage) as Device;
}
function pool(ts = Date.now()): PoolSession {
  return { userId: "synthetic-user", userToken: "synthetic-token-not-a-credential", sn: "synthetic-device", drmId: "synthetic-drm", ts };
}
beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); vi.setSystemTime(new Date("2026-12-01T02:00:00Z")); });
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); document.body.innerHTML = ""; });

describe("Pool credential lifecycle", () => {
  it("preserves the Worker's real timestamp without invalidating the pool on local exclusion", async () => {
    const relay = loadRelay(), session = pool(Date.now() - HOUR);
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ ok: true, session }), { headers: { "content-type": "application/json" } }));
    expect((await relay.fetchFallbackSession(fetcher, {}, { exclude: "old-user" })).ts).toBe(session.ts);
    expect(String(fetcher.mock.calls[0]?.[0])).toBe("https://relay.example/session/ensure?exclude=old-user");
  });
  it("synchronizes timestamps and DRM in both storage namespaces", () => {
    const device = loadDevice(), session = pool(Date.now() - 2 * HOUR);
    device.adoptSession(session);
    expect(device.sessionTs).toBe(session.ts);
    expect(device.drmId).toBe("synthetic-drm");
    for (const prefix of ["", PREFIX]) {
      expect(localStorage.getItem(prefix + "xuper.sessionTs")).toBe(String(session.ts));
      expect(localStorage.getItem(prefix + "xuper.drmId")).toBe("synthetic-drm");
    }
  });
  it("removes pool credentials from storage at six hours while retaining two-hour RAM grace", () => {
    const device = loadDevice(); device.adoptSession(pool());
    vi.advanceTimersByTime(6 * HOUR);
    expect(device.isSessionStale()).toBe(false);
    expect(device.userId).toBe("synthetic-user");
    expect(device._memGrace).toBeTruthy();
    for (const prefix of ["", PREFIX]) for (const key of ["userId", "userToken", "sessionTs", "fromPool", "sessionOrigin"]) {
      expect(localStorage.getItem(prefix + "xuper." + key)).toBeNull();
    }
    vi.advanceTimersByTime(2 * HOUR);
    expect(device.isSessionStale()).toBe(true);
    expect(device.userToken).toBe("");
    expect(device._memGrace).toBeNull();
  });
  it("does not restore expired pool credentials after a reload", () => {
    loadDevice().adoptSession(pool()); vi.advanceTimersByTime(6 * HOUR);
    expect(loadDevice().userToken).toBe("");
  });
  it("consults the Worker starting at five hours, without interrupting a cached session", async () => {
    const device = loadDevice(); device.adoptSession(pool());
    const ensureSession = vi.fn().mockResolvedValue(pool());
    const session = new Function("globalThis", "require", `${source("net/xe-auth")};return new globalThis.XuperSession.Session(api,device);`.replace("api,device", "globalThis.api,globalThis.device"))({ XuperConfig: { RELAY_ENABLED: true }, api: { ensureSession }, device }, undefined) as { ensure: () => Promise<unknown> };
    vi.advanceTimersByTime(5 * HOUR - 1); await session.ensure();
    expect(ensureSession).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1); await session.ensure();
    expect(ensureSession).toHaveBeenCalledExactlyOnceWith({ refresh: true });
    expect(device.userToken).toBe("synthetic-token-not-a-credential");
  });
  it("clears both invalidation markers when manual credentials are saved", () => {
    const device = loadDevice(); device.adoptSession(pool()); device.invalidateSession();
    device.setSession("manual-user", "synthetic-manual-token", Date.now(), "manual");
    for (const prefix of ["", PREFIX]) {
      expect(localStorage.getItem(prefix + "xuper.sessionInvalid")).toBeNull();
      expect(localStorage.getItem(prefix + "xuper.invalidUserId")).toBeNull();
      expect(localStorage.getItem(prefix + "xuper.sessionOrigin")).toBe("manual");
    }
  });
  it("keeps a successful direct activation active after reloading on the same TV", async () => {
    for (const prefix of ["", PREFIX]) {
      localStorage.setItem(prefix + "xuper.sessionInvalid", "1");
      localStorage.setItem(prefix + "xuper.invalidUserId", "expired-user");
    }
    class Api {
      device?: Device;
      constructor(_options: unknown) {}
      call(endpoint: string) {
        return Promise.resolve(endpoint === "v3/snToken"
          ? { data: { snToken: "synthetic-sn-token", isNew: "1", sn: "registered-sn" } }
          : { data: { userId: "direct-user", userToken: "synthetic-direct-token" } });
      }
    }
    const globals = window as unknown as Record<string, unknown>;
    globals["XuperConfig"] = { DEVICE_TEMPLATE: {}, EP: { snToken: "v3/snToken", active: "v8/active" } };
    globals["XuperApi"] = { Api };
    new Function("window", source("media/xe-gateway"))(window);
    const direct = globals["CactusDirect"] as { probeOwnSession: () => Promise<{ ok: boolean }> };
    expect((await direct.probeOwnSession()).ok).toBe(true);
    const restored = loadDevice();
    expect(restored.userId).toBe("direct-user");
    expect(restored.isSessionStale()).toBe(false);
    for (const prefix of ["", PREFIX]) {
      expect(localStorage.getItem(prefix + "xuper.sessionInvalid")).toBeNull();
      expect(localStorage.getItem(prefix + "xuper.invalidUserId")).toBeNull();
      expect(localStorage.getItem(prefix + "xuper.drmId")).toBe(restored.drmId);
    }
    delete globals["CactusDirect"];
    delete globals["XuperApi"];
    delete globals["XuperConfig"];
  });
});

describe("Signed media transport", () => {
  it("retains Range through the Worker and never falls back to a nonexistent local relay", async () => {
    const relay = loadRelay(); relay.markStreamHostBlocked("https://cdn.example/movie.ts");
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response("", { status: 503 }));
    await relay.fetchMedia(fetcher, { url: "https://cdn.example/movie.ts", headers: { Range: "bytes=100-199" } }, "stream");
    expect(fetcher).toHaveBeenCalledTimes(1);
    const call = fetcher.mock.calls[0];
    expect(String(call?.[0])).toBe("https://relay.example/stream?url=https%3A%2F%2Fcdn.example%2Fmovie.ts");
    expect(call?.[1]?.headers).toMatchObject({ Range: "bytes=100-199", "X-Eclex-Sig": "0123456789abcdef0123456789abcdef" });
  });
  it("signs URLs for native video and standard HLS loaders", () => {
    const url = new URL(loadRelay().streamUrl({ url: "https://cdn.example/live.m3u8" }));
    expect(url.pathname).toBe("/stream"); expect(url.searchParams.get("t")).toBe(String(Date.now()));
    expect(url.searchParams.get("d")).toBeTruthy(); expect(url.searchParams.get("s")).toHaveLength(32);
  });
  it("rejects unconfigured conversion without making any HTTP request", async () => {
    const fetcher = vi.fn<typeof fetch>();
    await expect(loadRelay().transcodeRequest(fetcher, "/transcode", {})).rejects.toThrow("HEVC");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("destroys a shared HLS instance exactly once and clears both references", () => {
    const relay = loadRelay(), video: { _hls?: object | null; _hlsInstance?: object | null } = {};
    const hls = { destroy: vi.fn() }; relay.attachHls(video, hls);
    expect(video._hls).toBe(hls); expect(video._hlsInstance).toBe(hls);
    relay.destroyHls(video); expect(hls.destroy).toHaveBeenCalledTimes(1);
    expect(video._hls).toBeNull(); expect(video._hlsInstance).toBeNull();
  });
  it.each([401, 403, 410])("renews an expired HLS link only once for HTTP %i", async (status) => {
    const relay = loadRelay(), state = {}, hls = { stopLoad: vi.fn(), startLoad: vi.fn() };
    const renew = vi.fn().mockResolvedValue(undefined), fail = vi.fn();
    const error = { fatal: true, type: "networkError", response: { code: status } };
    await relay.recoverHls(state, hls, error, renew, fail);
    await relay.recoverHls(state, hls, error, renew, fail);
    expect(renew).toHaveBeenCalledTimes(1); expect(fail).toHaveBeenCalledTimes(1);
  });
});

describe("Available VOD quality", () => {
  function select(heights: number[], target: string) {
    const vod = source("media/xe-vod-engine");
    const selection = vod.slice(vod.indexOf("  function movieResHeight"), vod.indexOf("  function columnOptions"));
    const movies = heights.map(height => ({ definition: `${height}p`, licenseList: [{ license: "test" }], encodeFormat: "h264" }));
    return new Function("meta", "target", "canPlayHevcMp4", `${selection};return movieFrom(meta,target).definition;`)({ episodeList: [{ totalMovieList: [{ movieList: movies }] }] }, target, () => false) as string;
  }
  it.each([["480", "480p"], ["720", "720p"], ["1080", "1080p"], ["auto", "1080p"]])("selects the available variant for %s", (target, expected) => {
    expect(select([1080, 480, 720], target)).toBe(expected);
  });
  it("uses the highest variant below the requested ceiling", () => { expect(select([1080, 360, 480], "720")).toBe("480p"); });
  it("uses the lowest available variant when all exceed the requested ceiling", () => { expect(select([1080, 720], "480")).toBe("720p"); });
  it("accepts an unknown height without requiring conversion", () => { expect(select([0], "480")).toBe("0p"); });
});

describe("First-load artwork recovery", () => {
  it("pre-routes the known unavailable image host", () => {
    expect(loadRelay().isImgHostBlocked("https://dio3ka.lpsyujwj.xyz/poster.jpg")).toBe(true);
  });
  it("keeps a pending image queue slot during relay retry and releases it on load", () => {
    const relay = loadRelay(), bridge = source("shell/xe-bridge");
    const handlers = bridge.slice(bridge.indexOf("  d.addEventListener('error'"), bridge.indexOf("  function proxyItemImages"));
    const isolated = document.implementation.createHTMLDocument("images"), img = isolated.createElement("img");
    isolated.body.appendChild(img); img.src = "https://cdn.example/poster.jpg";
    const originalError = vi.fn(() => { img.style.display = "none"; }); img.onerror = originalError;
    const root = { XuperRelay: { ...relay, imageUrl: () => "https://relay.example/img?url=poster" } };
    new Function("w", "d", handlers)(root, isolated);
    img.dispatchEvent(new Event("error")); expect(originalError).not.toHaveBeenCalled();
    expect(img.src).toBe("https://relay.example/img?url=poster");
    img.style.display = "none"; img.dispatchEvent(new Event("load")); expect(img.style.display).toBe("");
    img.dispatchEvent(new Event("error")); expect(originalError).toHaveBeenCalledTimes(1);
  });
});