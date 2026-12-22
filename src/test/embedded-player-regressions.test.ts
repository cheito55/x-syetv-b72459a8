import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const controller = readFileSync("public/app/core/shell/xe-controller.js", "utf8");

function section(start: string, end: string) {
  const from = controller.indexOf(start);
  const to = controller.indexOf(end, from);
  if (from < 0 || to < 0) throw new Error(`Missing controller section: ${start} → ${end}`);
  return controller.slice(from, to);
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  document.body.innerHTML = "";
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Subtitle recovery", () => {
  function harness(track: Record<string, unknown>) {
    const video = {
      _hls: { subtitleTrack: -1, subtitleDisplay: false },
      _captions: { select: vi.fn() },
      textTracks: [{ mode: "disabled" }, { mode: "disabled" }],
    };
    const oa = vi.fn();
    const factory = new Function(
      "pe",
      "initialTrack",
      "window",
      "localStorage",
      "ke",
      "getAvailableSubtitleTracks",
      "saveGlobalPlaybackPrefs",
      "cn",
      "showPlayerToast",
      "r",
      "oa",
      "la",
      "Va",
      "updatePsvSubtitles",
      "wa",
      `let Gi = true, Ji = true, Qi = initialTrack, ta = [], Ki = 0;
       const Di = null;
       ${section("function xeApplySubtitleTrack", "function Ca(e)")}
       ${section("function toggleSubtitles", "function updatePsvSubStyle")}
       return { toggleSubtitles, get enabled() { return Gi; } };`,
    );
    const player = factory(
      video,
      track,
      {},
      localStorage,
      { playback: { subtitle: true } },
      () => [track],
      vi.fn(),
      vi.fn(),
      vi.fn(),
      () => null,
      oa,
      vi.fn(),
      vi.fn(),
      vi.fn(),
      vi.fn(),
    ) as { toggleSubtitles: () => void; enabled: boolean };
    return { video, player, oa };
  }

  it("restores the same native text track after off/on", () => {
    const { video, player } = harness({ textTrackIndex: 1, lang: "es" });
    player.toggleSubtitles();
    expect(video.textTracks.every((track) => track.mode === "disabled")).toBe(true);
    expect(video._hls.subtitleDisplay).toBe(false);
    player.toggleSubtitles();
    expect(player.enabled).toBe(true);
    expect(video.textTracks[0]?.mode).toBe("disabled");
    expect(video.textTracks[1]?.mode).toBe("showing");
    expect(video._hls.subtitleDisplay).toBe(true);
  });

  it("restores the same HLS track and makes it visible after off/on", () => {
    const { video, player } = harness({ hlsIndex: 2, lang: "es" });
    player.toggleSubtitles();
    expect(video._hls.subtitleTrack).toBe(-1);
    player.toggleSubtitles();
    expect(video._hls.subtitleTrack).toBe(2);
    expect(video._hls.subtitleDisplay).toBe(true);
  });
});

describe("Resume choice", () => {
  function resumeHarness(position: number) {
    const item = {
      id: "series-1",
      title: "Serie de prueba",
      episodes: [
        { id: "ep-1", number: 1, title: "El inicio" },
        { id: "ep-2", number: 2, title: "La revelación" },
      ],
    };
    const state = { focus: null as HTMLElement | null };
    const onChoice = vi.fn();
    const factory = new Function(
      "n",
      "document",
      "getXuperHistory",
      "formatTimeProgress",
      "ke",
      "Fe",
      `${section("function showResumePrompt", "function xeCloseResumePrompt")}
       return showResumePrompt;`,
    );
    const prompt = factory(
      (tag: string, classes?: string, text?: string) => {
        const el = document.createElement(tag);
        if (classes) el.className = classes;
        if (text) el.textContent = text;
        return el;
      },
      document,
      () => [{ id: item.id, episodeId: "ep-2", position }],
      () => "02:05",
      state,
      (el: HTMLElement) => {
        state.focus = el;
      },
    ) as (
      item: unknown,
      episode: unknown,
      callback: (position: number, episode: unknown) => void,
      allowPrompt?: boolean,
    ) => void;
    return { item, onChoice, prompt };
  }

  it("offers resume and restart using the saved position and episode", () => {
    const { item, onChoice, prompt } = resumeHarness(125);
    prompt(item, item.episodes[0], onChoice, true);
    const dialog = document.getElementById("xuper-resume-dialog");
    expect(dialog).not.toBeNull();
    expect(dialog?.textContent).toContain("02:05");
    const buttons = dialog?.querySelectorAll<HTMLElement & { _activate: () => void }>("button");
    expect(buttons).toHaveLength(2);
    buttons?.[0]?._activate();
    expect(onChoice).toHaveBeenCalledExactlyOnceWith(125, item.episodes[1]);
    expect(document.getElementById("xuper-resume-dialog")).toBeNull();
  });

  it("does not show a resume prompt for ordinary episode selection", () => {
    const { item, onChoice, prompt } = resumeHarness(125);
    prompt(item, item.episodes[1], onChoice);
    expect(document.getElementById("xuper-resume-dialog")).toBeNull();
    expect(onChoice).toHaveBeenCalledExactlyOnceWith(0, item.episodes[1]);
  });

  it("starts immediately when the saved position is too short to resume", () => {
    const { item, onChoice, prompt } = resumeHarness(12);
    prompt(item, item.episodes[0], onChoice, true);
    expect(document.getElementById("xuper-resume-dialog")).toBeNull();
    expect(onChoice).toHaveBeenCalledExactlyOnceWith(0, item.episodes[0]);
  });

  it("maximizes from the detail without showing the resume prompt", () => {
    const item = { id: "movie-1" };
    const episode = { id: "ep-1" };
    const state = {
      screen: "detail",
      detail: item,
      detailEpisode: episode,
      _enteredViaMaximize: false,
    };
    let choice: ((position: number, episode: unknown) => void) | undefined;
    const showResumePrompt = vi.fn((_item, _episode, callback) => {
      choice = callback;
    });
    const vn = vi.fn();
    const factory = new Function(
      "ke",
      "showResumePrompt",
      "vn",
      "document",
      "window",
      "isMobileViewport",
      "syncFullscreenButtons",
      "pi",
      `${section("function enterPlayerMaximize", "function exitPlayerMaximize")}
       return enterPlayerMaximize;`,
    );
    const maximize = factory(
      state,
      showResumePrompt,
      vn,
      document,
      { innerWidth: 1920, innerHeight: 1080 },
      () => false,
      vi.fn(),
      vi.fn(),
    ) as (alreadyLive: boolean, viaMaximize: boolean) => void;
    maximize(false, true);
    expect(showResumePrompt).not.toHaveBeenCalled();
    expect(vn).toHaveBeenCalledExactlyOnceWith(item, episode);
    expect(document.documentElement.classList.contains("xe-true-fullscreen")).toBe(true);
    document.documentElement.classList.remove("xe-true-fullscreen");
  });
});

describe("Episode menu behavior", () => {
  it("uses the real episode title and retains the numeric fallback", () => {
    const title = new Function(
      `${section("function Ta(e,t,i)", "function Ea(e)")}; return Ta;`,
    )() as (series: unknown, episode: unknown, index: number) => string;
    expect(title({ title: "Serie" }, { number: 2, episodeTitle: "La revelación" }, 1)).toBe(
      "La revelación",
    );
    expect(title({ title: "Serie" }, { number: 3 }, 2)).toBe("Episodio 3");
  });

  it("lets the remote move between episodes, season dropdown and Close", () => {
    document.body.innerHTML = `
      <button id="pe-season-toggle"></button>
      <button id="pe-close"></button>
      <div id="pe-episodes"><div class="pe-ep focusable is-current"></div></div>`;
    const state = { focus: null as HTMLElement | null };
    const qa = vi.fn();
    const factory = new Function(
      "r",
      "qi",
      "Be",
      "Fe",
      "qa",
      "xeToggleSeasonMenu",
      `${section("function xeBindEpisodeToolbar", "function xeSyncSeasonToggle")}
       return xeBindEpisodeToolbar;`,
    );
    const bind = factory(
      (id: string) => document.getElementById(id),
      document.getElementById("pe-episodes"),
      (root: HTMLElement) => root.querySelector(".focusable"),
      (el: HTMLElement) => {
        state.focus = el;
      },
      qa,
      vi.fn(),
    ) as () => void;
    bind();
    const close = document.getElementById("pe-close") as HTMLElement & {
      _onMove: (direction: string) => boolean;
      _activate: () => void;
    };
    const toggle = document.getElementById("pe-season-toggle") as HTMLElement & {
      _onMove: (direction: string) => boolean;
    };
    close._onMove("left");
    expect(state.focus).toBe(toggle);
    toggle._onMove("right");
    expect(state.focus).toBe(close);
    close._onMove("down");
    expect(state.focus).toBe(document.querySelector(".pe-ep"));
    close._activate();
    expect(qa).toHaveBeenCalledOnce();
  });

  it("moves focus from a real episode without shadowing the button lookup", () => {
    const makeNode = (className = "") => ({
      className,
      children: [] as any[],
      classList: { add() {} },
      appendChild(child: any) {
        this.children.push(child);
        return child;
      },
    });
    const episodes = makeNode();
    const close = makeNode("pe-close");
    const toggle = makeNode("pe-season-toggle");
    let focused: any = null;
    const run = new Function(
      "qi",
      "ke",
      "document",
      "r",
      "n",
      "o",
      "Ta",
      "Ea",
      "Fe",
      "xeBindEpisodeToolbar",
      "xeEnrichEpisodeTitles",
      "Da",
      `${section("function Oa(e,t)", "function Aa(e,t)")};
       Oa({id:'show',seasonId:'show',episodes:[{id:'ep-1',number:1,episodeTitle:'El encuentro'}]}, {id:'show',number:1});
       return qi.children[0];`,
    );
    const episode = run(
      episodes,
      { playerEpisode: null },
      {
        getElementById: (id: string) =>
          id === "pe-close" ? close : id === "pe-season-toggle" ? toggle : null,
      },
      () => {
        throw new Error("The local episode number shadowed the global element lookup");
      },
      (_tag: string, className: string) => makeNode(className),
      () => {},
      (_show: any, episode: any) => episode.episodeTitle,
      () => "42 min",
      (element: any) => {
        focused = element;
      },
      () => {},
      () => {},
      () => {},
    );
    expect(episode._onMove("up")).toBe(true);
    expect(focused).toBe(close);
    expect(episode._onMove("left")).toBe(true);
    expect(focused).toBe(toggle);
  });

  it("returns a mobile episode switch to the mini-player before loading it", () => {
    const item = {
      id: "series-1",
      seasonId: "series-1",
      episodes: [{ id: "ep-1" }, { id: "ep-2" }],
    };
    const state = {
      screen: "player",
      playerItem: item,
      playerReturn: { screen: "detail" },
      playerSeasonIndex: 0,
      detailSeason: 0,
      browserSeason: 0,
      episodeBrowserOpen: true,
      episodeSwitchSeq: 0,
      episodeSwitchTimer: null,
    };
    const fn = vi.fn();
    const back = vi.fn();
    const factory = new Function(
      "ke",
      "Ia",
      "isMobileViewport",
      "qa",
      "Vi",
      "xa",
      "se",
      "de",
      "bn",
      "Na",
      "dn",
      "cn",
      "fn",
      "je",
      `${section("function Da(e)", "function Na(e)")}
       return Da;`,
    );
    const select = factory(
      state,
      () => [{ id: "series-1", number: 1, _episodes: item.episodes }],
      () => true,
      vi.fn(),
      false,
      vi.fn(),
      null,
      null,
      vi.fn(),
      vi.fn(),
      vi.fn(),
      vi.fn(),
      fn,
      back,
    ) as (episode: unknown) => void;
    select(item.episodes[1]);
    expect(back).toHaveBeenCalledExactlyOnceWith(true);
    vi.advanceTimersByTime(600);
    expect(fn).toHaveBeenCalledExactlyOnceWith(item, item.episodes[1]);
  });
});

describe("Mobile live controls timeout", () => {
  it("hides live controls at exactly seven seconds, including while paused", () => {
    const state = {
      screen: "player",
      playerMode: "live",
      channelsOpen: false,
      streamError: "",
      infoTimer: null as ReturnType<typeof setTimeout> | null,
    };
    const hide = vi.fn();
    const factory = new Function(
      "ke",
      "r",
      "ei",
      "Vi",
      "ji",
      "pe",
      "ui",
      `${section("function ci()", "function xeControlsVisible")}
       return ci;`,
    )(state, () => null, 7000, false, false, { paused: true }, hide) as () => void;
    factory();
    vi.advanceTimersByTime(6999);
    expect(hide).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(hide).toHaveBeenCalledOnce();
  });
});

describe("Timeout isolation, subtitle re-enable, season D-pad, and TV performance", () => {
  it("clears VOD and Live startup timers on stop and guards bootHls against cancelled sessions", () => {
    const vodEngine = readFileSync("public/app/core/media/xe-vod-engine.js", "utf8");
    const liveEngine = readFileSync("public/app/core/media/xe-live-engine.js", "utf8");
    const tizenAv = readFileSync("public/app/core/media/xe-tizen-av.js", "utf8");

    expect(vodEngine).toContain(
      "if(s._startTimer){clearTimeout(s._startTimer);s._startTimer=null;}",
    );
    expect(vodEngine).toContain(
      "if(state.stopped||current!==state){reject(Error('Reproducción cancelada.'));return;}",
    );
    expect(liveEngine).toContain("if(s._waitTimer)try{clearTimeout(s._waitTimer);}catch(_){}");
    expect(liveEngine).toContain("if(s._bootTimer)try{clearTimeout(s._bootTimer);}catch(_){}");
    expect(liveEngine).toContain("function bootHls(){\n        if(s.stopped||playing!==s)return;");
    expect(tizenAv).toContain("if(startTimeout){clearTimeout(startTimeout);startTimeout=null;}");
    expect(tizenAv).toContain("document.createEvent('Event')");
  });

  it("prevents subtitle double-toggle and avoids double-layer overwrite when re-enabling captions", () => {
    expect(controller).toContain(
      "Di._hasDirectClick=!0;Di._activate=function(){if(Date.now()-(Di._lastToggleTs||0)<350)return;",
    );
    expect(controller).toContain("var handledExt=false;");
    expect(controller).toContain("var matchedQi=null;");
    expect(controller).not.toContain(
      "subtitleTrack:-1,enableWebVTT:false});window.XuperRelay.attachHls(pe,hls)",
    );
  });

  it("delegates Left/Right from #pe-close to #pe-season-toggle and opens season list with Down", () => {
    expect(controller).toContain(
      'if(37===t){if(ke.focus&&ke.focus._onMove&&ke.focus._onMove("left")){}',
    );
    expect(controller).toContain("tg._hasDirectClick=!0;");
    expect(controller).toContain(
      'if(typeof xeSeasonMenuIsOpen==="function"&&xeSeasonMenuIsOpen()&&Ei)',
    );
  });

  it("uses targeted TV lightweight rules without universal wildcard selectors and bumps index.html cache versions", () => {
    const html = readFileSync("public/app/index.html", "utf8");
    const theme = readFileSync("public/app/styles/xe-theme.css", "utf8");
    const sw = readFileSync("public/app/service-worker.js", "utf8");

    expect(theme).not.toContain("html.xe-device-tv *,");
    expect(theme).not.toContain('html.xe-device-tv [class*="blur"]');
    expect(theme).toContain("z-index: 680;");
    expect(theme).toContain("max-height: 480px !important;");
    expect(html).toMatch(/styles\/xe-theme\.css\?v=\d{8}[a-z]/);
    expect(html).toMatch(/core\/media\/xe-tizen-av\.js\?v=\d{8}[a-z]/);
    expect(html).toMatch(/core\/media\/xe-live-engine\.js\?v=\d{8}[a-z]/);
    expect(html).toMatch(/core\/media\/xe-vod-engine\.js\?v=\d{8}[a-z]/);
    expect(html).toMatch(/core\/shell\/xe-controller\.js\?v=\d{8}[a-z]/);
    expect(sw).toMatch(/x-syetv-shell-v\d+/);
  });
});

describe("Playback wait, old series names, mobile scaling and low-GPU TV", () => {
  const net = readFileSync("public/app/core/net/xe-net.js", "utf8");
  const bridge = readFileSync("public/app/core/shell/xe-bridge.js", "utf8");
  const theme = readFileSync("public/app/styles/xe-theme.css", "utf8");
  const html = readFileSync("public/app/index.html", "utf8");

  it("gives relay playback more time without sending a referrer", () => {
    expect(net).toContain("Math.max(self.timeout || 0, 26000)");
    expect(html).toContain('content="no-referrer"');
  });

  it("looks up episode names in more languages and only passes episode fields", () => {
    expect(controller).toContain("function xeCleanSeriesTitle(raw)");
    expect(controller).toContain('["es-ES","es-MX","en-US"]');
    expect(controller).not.toContain("shows.length===1?shows[0]");
    expect(bridge).toContain("ep.episodeTitle || ep.episodeName || ep.chapterTitle");
    expect(bridge).not.toContain("ep.programName || ep.programTitle || ep.chapterTitle");
  });

  it("keeps mobile screens compact and TV cards without transitions", () => {
    expect(theme).toContain("html.xe-mobile #screen-websearch .ws-back");
    expect(theme).toContain("html.xe-mobile .hm-sidebar .hm-sidebar-back");
    expect(theme).toContain("will-change: auto !important;");
  });
});

describe("Worker v7.20.6 adaptation, long-session renew, mobile aspect, PC blue pills, and root PWA", () => {
  const relay = readFileSync("public/app/core/net/xe-relay.js", "utf8");
  const gateway = readFileSync("public/app/core/media/xe-gateway.js", "utf8");
  const vodEngine = readFileSync("public/app/core/media/xe-vod-engine.js", "utf8");
  const hevcEngine = readFileSync("public/app/core/media/xe-hevc-engine.js", "utf8");
  const liveEngine = readFileSync("public/app/core/media/xe-live-engine.js", "utf8");
  const theme = readFileSync("public/app/styles/xe-theme.css", "utf8");
  const html = readFileSync("public/app/index.html", "utf8");
  const sw = readFileSync("public/app/service-worker.js", "utf8");
  const indexTsx = readFileSync("src/routes/index.tsx", "utf8");
  const tvPwa = readFileSync("public/app/core/shell/xe-tv-pwa.js", "utf8");

  it("keeps zero-secret Origin relay auth and allows repeated HLS renewals with cooldowns", () => {
    expect(relay).not.toMatch(/RELAY_SALT\s*[:=]/);
    expect(relay).toContain("recovery.authWinTs");
    expect(relay).toContain("recovery.netWinTs");
    expect(relay).toContain("recovery.mediaWinTs");
    expect(gateway).toContain("timeout: 20000");
  });

  it("supports repeated session/auth renewals after 10+ minutes across Live, VOD, and HEVC engines", () => {
    expect(vodEngine).toContain("s._vodRenewTs");
    expect(hevcEngine).toContain("s._authRetryTs");
    expect(liveEngine).toContain("s._ptRenewTs");
    expect(liveEngine).toContain("s._mseRenewTs");
    expect(liveEngine).toContain("skipPrefetch");
    expect(liveEngine).toContain("_initialPlaylist");
  });

  it("applies mobile aspect classes across portrait, landscape, rotated, mini-player, and Live TV format modal", () => {
    expect(vodEngine).toContain(
      ":not(.aspect-cover):not(.aspect-contain):not(.aspect-16-9):not(.aspect-4-3)",
    );
    expect(hevcEngine).toContain(
      ":not(.aspect-cover):not(.aspect-contain):not(.aspect-16-9):not(.aspect-4-3)",
    );
    expect(liveEngine).toContain(
      ":not(.aspect-cover):not(.aspect-contain):not(.aspect-16-9):not(.aspect-4-3)",
    );
    expect(controller).toContain(
      'ea=["cover","contain","16-9","4-3"][ke.playback&&ke.playback.screen]||"contain"',
    );
    expect(controller).toContain('"aspect"===dpsMode');
    expect(controller).toContain('Fa(ea||"contain")');
    expect(theme).toContain('#dialog-playsettings[data-mode="aspect"]');
    expect(theme).toContain(
      "html.xe-mobile.xe-mobile-landscape-rot #screen-player:not(.is-mini) #player-video.player-video.aspect-cover",
    );
    expect(theme).toContain("color: #dbeafe !important;");
  });

  it("serves the PWA from /app with one versioned cache for every script and style", () => {
    expect(indexTsx).toContain('{ rel: "manifest", href: "/app/manifest.webmanifest" }');
    expect(indexTsx).toContain('rel: "apple-touch-icon"');
    expect(tvPwa).toContain("register('./service-worker.js'");
    expect(sw).toMatch(/x-syetv-shell-v\d+/);
    const tokens = new Set([...html.matchAll(/\?v=([0-9a-z]+)/g)].map((match) => match[1]));
    expect(tokens.size).toBe(1);
  });
});

describe("TMDB episode lookup: Rebelde Way Temp.2, homonyms, year mismatch & split seasons", () => {
  it("xeSeasonNumber parses Temp.2, Temporada 3, 2\u00AA Temporada and S04 accurately", () => {
    const src = section("function xeSeasonNumber(item){", "function xeRefreshEpisodeNames(item){");
    const xeSeasonNumber = new Function(src + "; return xeSeasonNumber;")() as (
      item: Record<string, unknown>,
    ) => number;
    expect(
      xeSeasonNumber({
        id: "rw2",
        title: "Rebelde Way Temp.2",
        alias: "Rebelde Way S2",
        seasons: [],
      }),
    ).toBe(2);
    expect(xeSeasonNumber({ id: "s3", title: "Series Temporada 3", seasons: [] })).toBe(3);
    expect(xeSeasonNumber({ id: "s4", title: "Mi Serie", alias: "Show S04", seasons: [] })).toBe(4);
    expect(xeSeasonNumber({ id: "s2", title: "Otra 2\u00AA Temporada", seasons: [] })).toBe(2);
  });

  it("xeFetchSeasonNames drops year filter when year returns unrelated matches and falls back across top candidates + es-419", async () => {
    const cleanSrc = section("function xeCleanSeriesTitle(raw){", "function xeTmdbJson(path){");
    const normSrc = section(
      "function xeNormalizeEpisodeText(v){",
      "function xeEpisodeNumber(ep,index){",
    );
    const fetchSrc = section(
      "function xeFetchSeasonNames(title,year,sn,alias,epOffsetHint){",
      "function xeEnrichEpisodeTitles(",
    );

    const calls: string[] = [];
    const fakeTmdb = async (path: string) => {
      calls.push(path);
      if (
        path.startsWith("/search/tv?query=Mi%20Serie") &&
        path.includes("first_air_date_year=2003")
      ) {
        return {
          results: [
            {
              id: 1,
              name: "Programa Distinto 2003",
              original_name: "Other",
              first_air_date: "2003-01-01",
            },
          ],
        };
      }
      if (path === "/search/tv?query=Mi%20Serie&language=es-ES") {
        return {
          results: [
            { id: 100, name: "Mi Serie", original_name: "Mi Serie", first_air_date: "2005-01-01" },
            { id: 200, name: "Mi Serie", original_name: "Mi Serie", first_air_date: "2002-05-01" },
          ],
        };
      }
      if (
        path === "/tv/100/season/2?language=es-ES" ||
        path === "/tv/100/season/2?language=es-MX" ||
        path === "/tv/100/season/2?language=en-US" ||
        path === "/tv/100/season/2?language=es-419"
      ) {
        return { episodes: [] };
      }
      if (
        path === "/tv/200/season/2?language=es-ES" ||
        path === "/tv/200/season/2?language=es-MX" ||
        path === "/tv/200/season/2?language=en-US"
      ) {
        return { episodes: [{ episode_number: 1, name: "Episodio 1" }] };
      }
      if (path === "/tv/200/season/2?language=es-419") {
        return { episodes: [{ episode_number: 1, name: "El regreso" }] };
      }
      return { results: [], episodes: [] };
    };

    const xeFetchSeasonNames = new Function(
      "xeTmdbJson",
      "fetch",
      normSrc + "; " + cleanSrc + "; " + fetchSrc + "; return xeFetchSeasonNames;",
    )(fakeTmdb, async () => {
      throw new Error("no tvmaze needed");
    }) as (
      title: string,
      year: string,
      sn: number,
      alias?: string,
      epOffsetHint?: number,
    ) => Promise<Array<{ number: number; name: string }>>;

    const out = await xeFetchSeasonNames("Mi Serie", "2003", 2, "", 1);
    expect(out).toEqual([{ number: 1, name: "El regreso" }]);
    expect(calls).toContain("/search/tv?query=Mi%20Serie&language=es-ES");
    expect(calls).toContain("/tv/200/season/2?language=es-419");
  });

  it("xeResolveVodImdbId retries without year when year-filtered TMDB search has no valid match", () => {
    const src = section("function xeResolveVodImdbId(item,ep){", "function xeFetchSeasonNames(");
    expect(src).toContain("if((!rows.length||!pickImdbCandidate(rows))&&year)");
  });
});

describe("Potenciador de sonido (Web Audio + CORS + exclusión nativa)", () => {
  function createBoostHarness(
    opts: {
      nativeActive?: boolean;
      ya?: string;
      hls?: boolean;
      crossOrigin?: string | null;
      zeroFrames?: boolean;
      peak?: number;
    } = {},
  ) {
    document.body.innerHTML = [
      '<div id="dps-row-boost"><div id="dps-boost-options"><button data-boost="off"></button><button data-boost="low"></button><button data-boost="med"></button><button data-boost="high"></button></div></div>',
      '<div id="psv-sec-boost"><div id="psv-boost-row"><button data-boost="off"><span class="psv-check"></span></button><button data-boost="low"><span class="psv-check"></span></button><button data-boost="med"><span class="psv-check"></span></button><button data-boost="high"><span class="psv-check"></span></button></div></div>',
    ].join("");

    const gains: number[] = [];
    const compressorRatios: number[] = [];
    const connectedPairs: string[] = [];
    let rebindCalls = 0;
    const toasts: string[] = [];

    const mockGain = {
      gain: {
        _v: 1,
        set value(v: number) {
          this._v = v;
          gains.push(v);
        },
        get value() {
          return this._v;
        },
      },
      connect: (t: any) => connectedPairs.push("gain->" + (t?._tag || "node")),
      disconnect: () => {},
    };
    const mockComp = {
      _tag: "comp",
      threshold: { value: 0 },
      knee: { value: 0 },
      ratio: {
        _v: 1,
        set value(v: number) {
          this._v = v;
          compressorRatios.push(v);
        },
        get value() {
          return this._v;
        },
      },
      attack: { value: 0 },
      release: { value: 0 },
      connect: () => connectedPairs.push("comp->gain"),
      disconnect: () => {},
    };
    const mockAnalyser = {
      _tag: "analyser",
      fftSize: 256,
      connect: () => connectedPairs.push("analyser->dest"),
      disconnect: () => {},
      getFloatTimeDomainData: (arr: Float32Array) => {
        arr.fill(opts.zeroFrames ? 0 : (opts.peak ?? 0.25));
      },
    };
    const mockSource = {
      connect: (t: any) => connectedPairs.push("src->" + (t?._tag || "node")),
      disconnect: () => {},
    };
    const mockCtx = {
      state: "running",
      destination: { _tag: "dest" },
      resume: () => Promise.resolve(),
      createMediaElementSource: () => mockSource,
      createDynamicsCompressor: () => mockComp,
      createGain: () => mockGain,
      createAnalyser: () => mockAnalyser,
    };

    const peMock: any = {
      paused: false,
      ended: false,
      muted: false,
      volume: 1,
      readyState: 4,
      currentTime: 1,
      src: opts.ya || "",
      currentSrc: opts.ya || "",
      _hls: opts.hls ? {} : null,
      getAttribute: (k: string) => (k === "crossorigin" ? (opts.crossOrigin ?? null) : null),
    };

    const winMock: any = {
      location: { href: "https://app.example/app/", origin: "https://app.example" },
      AudioContext: function MockCtx() {
        return mockCtx;
      },
      CactusAVPlay: { isActive: () => !!opts.nativeActive },
      XeAutoSubs: {
        isRunning: () => true,
        rebind: () => {
          rebindCalls++;
          return true;
        },
      },
    };

    const keMock = {
      playerMode: "vod",
      playerItem: { id: "vid-1", title: "Movie" },
      playback: { resolution: 0, boost: 0 },
    };

    const boostCode = [
      'var VOD_RES_KEYS=["auto","1080","720","480"],XE_BOOST_KEYS=["off","low","med","high"],XE_BOOST_LABELS={off:"Normal",low:"Medio",med:"Alto",high:"Máximo"};',
      section("function saveGlobalPlaybackPrefs(){", "function getVodResolutionKey()"),
    ].join("\n");

    const factory = new Function(
      "window",
      "document",
      "localStorage",
      "pe",
      "ke",
      "Ya",
      "r",
      "showPlayerToast",
      "Oe",
      "Vi",
      "wa",
      boostCode +
        "\nreturn { xeBoostIsNativePlayer, xeBoostCanProcessCurrentMedia, xeApplyAudioBoost, xeSetVideoAudioBoost, xeSetGlobalAudioBoost, xeGetEffectiveAudioBoost, xeSyncAudioBoostUI, xeBindAudioBoostButtons };",
    );

    const api = factory(
      winMock,
      document,
      localStorage,
      peMock,
      keMock,
      opts.ya || "",
      (id: string) => document.getElementById(id),
      (m: string) => toasts.push(m),
      {},
      false,
      () => {},
    ) as any;

    return {
      api,
      peMock,
      keMock,
      gains,
      compressorRatios,
      connectedPairs,
      toasts,
      getRebindCalls: () => rebindCalls,
    };
  }

  it("HTML y CSS exponen el potenciador en Ajustes del video y Opciones de reproducción", () => {
    const html = readFileSync("public/app/index.html", "utf8");
    const theme = readFileSync("public/app/styles/xe-theme.css", "utf8");
    expect(html).toContain('id="dps-row-boost"');
    expect(html).toContain('id="psv-sec-boost"');
    expect(html).toContain('data-boost="high"');
    expect(theme).toContain("#dps-row-boost");
    expect(theme).toContain("#psv-sec-boost");
    expect(theme).toContain("#dps-row-boost.is-hidden");
  });

  it("oculta y bloquea el potenciador en reproductores nativos Samsung AVPlay/APK", () => {
    const { api } = createBoostHarness({ nativeActive: true, hls: true });
    expect(api.xeBoostIsNativePlayer()).toBe(true);
    expect(api.xeBoostCanProcessCurrentMedia()).toEqual({ ok: false, reason: "native" });
    api.xeSyncAudioBoostUI();
    expect(document.getElementById("dps-row-boost")?.classList.contains("is-hidden")).toBe(true);
    expect(document.getElementById("psv-sec-boost")?.classList.contains("is-hidden")).toBe(true);
    expect(api.xeApplyAudioBoost("high", false)).toBe(false);
  });

  it("exige CORS o HLS MSE antes de crear el nodo Web Audio y sube solo el volumen, sin compresor", () => {
    const corsBlocked = createBoostHarness({ ya: "https://cdn-sin-cors.example/video.mp4" });
    expect(corsBlocked.api.xeBoostCanProcessCurrentMedia()).toEqual({ ok: false, reason: "cors" });
    expect(corsBlocked.api.xeApplyAudioBoost("med", true)).toBe(false);
    expect(corsBlocked.toasts[0]).toMatch(/CORS/i);

    const hlsOk = createBoostHarness({ ya: "https://cdn.example/master.m3u8", hls: true });
    expect(hlsOk.api.xeBoostCanProcessCurrentMedia()).toEqual({ ok: true, reason: "hls" });
    expect(hlsOk.api.xeApplyAudioBoost("med", false)).toBe(true);
    expect(hlsOk.gains.at(-1)).toBeCloseTo(1.55);
    expect(hlsOk.compressorRatios).toHaveLength(0);
    expect(hlsOk.getRebindCalls()).toBe(1);
    expect(hlsOk.peMock.__xeAudioGraph.active).toBe(true);

    // Al volver a Normal ("off") la fuente va directo a la salida, sin ganancia ni compresor
    expect(hlsOk.api.xeApplyAudioBoost("off", false)).toBe(true);
    expect(hlsOk.connectedPairs.at(-1)).toBe("src->dest");
    expect(hlsOk.peMock.__xeAudioGraph.active).toBe(false);
  });

  it("permite override por video sin pisar la preferencia general guardada en localStorage", () => {
    const { api, keMock } = createBoostHarness({
      ya: "https://w.example/stream?u=1",
      crossOrigin: "anonymous",
    });
    api.xeSetGlobalAudioBoost("low");
    expect(localStorage.getItem("xuper_audio_boost")).toBe("low");
    expect(keMock.playback.boost).toBe(1);
    expect(api.xeGetEffectiveAudioBoost()).toBe("low");

    api.xeSetVideoAudioBoost("high", true);
    expect(api.xeGetEffectiveAudioBoost()).toBe("high");
    expect(localStorage.getItem("xuper_audio_boost")).toBe("low");

    keMock.playerItem = { id: "vid-2", title: "Other" };
    expect(api.xeGetEffectiveAudioBoost()).toBe("low");
  });

  it("aplica ganancia lineal fija sin compresor ni bombeo AGC aunque cambien los picos", () => {
    for (const peak of [0.6, 1]) {
      const { api, gains, compressorRatios } = createBoostHarness({ ya: "https://w.example/a.m3u8", hls: true, peak });
      expect(api.xeApplyAudioBoost("high", false)).toBe(true);
      expect(gains.at(-1)).toBeCloseTo(1.85);
      expect(compressorRatios).toHaveLength(0);
    }
  });

  it("el watchdog de silencio desactiva el potenciador si detecta ceros digitales por CORS", () => {
    const { api, peMock, toasts } = createBoostHarness({
      ya: "https://w.example/stream?u=2",
      crossOrigin: "anonymous",
      zeroFrames: true,
    });
    expect(api.xeApplyAudioBoost("high", false)).toBe(true);
    expect(peMock.__xeAudioGraph.active).toBe(true);

    // Tick 1 inicializa firstTime, luego currentTime avanza con silencio digital sostenido
    vi.advanceTimersByTime(450);
    for (let i = 0; i < 6; i++) {
      peMock.currentTime += 0.6;
      vi.advanceTimersByTime(450);
    }
    expect(peMock.__xeAudioGraph.active).toBe(false);
    expect(api.xeGetEffectiveAudioBoost()).toBe("off");
    expect(toasts.join(" ")).toMatch(/CORS/i);
  });
});
