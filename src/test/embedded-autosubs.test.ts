import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

const controller = readFileSync("public/app/core/shell/xe-controller.js", "utf8");
const html = readFileSync("public/app/index.html", "utf8");
const theme = readFileSync("public/app/styles/xe-theme.css", "utf8");
const worker = readFileSync("public/app/service-worker.js", "utf8");

function section(start: string, end: string) {
  const from = controller.indexOf(start);
  const to = controller.indexOf(end, from);
  if (from < 0 || to < 0) throw new Error(`Missing controller section: ${start} → ${end}`);
  return controller.slice(from, to);
}

function fakeStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    getItem: (key: string) => (key in data ? data[key] : null),
    setItem: (key: string, value: string) => {
      data[key] = String(value);
    },
  };
}

describe("Respaldo de subtítulos automáticos (opcional)", () => {
  function helpers(
    storage: ReturnType<typeof fakeStorage>,
    win: Record<string, unknown>,
    nativeTracks: unknown[],
  ) {
    const calls: string[] = [];
    const toasts: string[] = [];
    const factory = new Function(
      "localStorage",
      "window",
      "pe",
      "ke",
      "getAvailableSubtitleTracks",
      "showPlayerToast",
      "calls",
      `let Qi = null, Gi = true, Ji = true;
       const r = () => null, saveGlobalPlaybackPrefs = () => {}, xeApplySubtitleTrack = () => {},
         updatePsvSubtitles = () => {}, Va = () => {}, xeSyncAutoSubsUi = () => {};
       ${section("function xeIsSpanishSubtitleLabel", "function Ca(e)")}
       ${section("var XE_AUTOSUBS_KEY", "function xeAutoSubsDiscardTrack")}
       ${section("function xeAutoSubsStart", "function xeAutoSubsSchedule")}
       return { xeAutoSubsEnabled, xeAutoSubsCapable, xeAutoSubsStart, xeAutoSubsStop };`,
    );
    const video = { captureStream: () => ({}) };
    const api = factory(
      storage,
      win,
      video,
      {
        playerMode: "vod",
        playerItem: { id: "pelicula-1", title: "Película" },
        playerEpisode: null,
        playback: {},
      },
      (nativeOnly?: boolean) => (nativeOnly ? nativeTracks : nativeTracks),
      (message: string) => toasts.push(message),
      calls,
    ) as {
      xeAutoSubsEnabled: () => boolean;
      xeAutoSubsCapable: () => boolean;
      xeAutoSubsStart: () => void;
      xeAutoSubsStop: () => void;
    };
    return { api, calls, toasts, video };
  }

  function engine(calls: string[]) {
    return {
      start: () => {
        calls.push("start");
        return Promise.resolve();
      },
      stop: () => calls.push("stop"),
      isRunning: () => false,
    };
  }

  it("viene apagado por defecto", () => {
    const calls: string[] = [];
    const { api } = helpers(fakeStorage(), { XeAutoSubs: engine(calls) }, []);
    expect(api.xeAutoSubsEnabled()).toBe(false);
  });

  it("no arranca mientras el interruptor esté apagado", () => {
    const calls: string[] = [];
    const { api } = helpers(fakeStorage(), { XeAutoSubs: engine(calls) }, []);
    api.xeAutoSubsStart();
    expect(calls).not.toContain("start");
  });

  it("arranca solo si el interruptor está activo y el video no trae subtítulos", () => {
    const calls: string[] = [];
    const { api } = helpers(
      fakeStorage({ xuper_auto_subs_enabled: "true" }),
      { XeAutoSubs: engine(calls) },
      [],
    );
    api.xeAutoSubsStart();
    expect(calls).toContain("start");
  });

  it("no interviene cuando el video trae sus propios subtítulos", () => {
    const calls: string[] = [];
    const { api } = helpers(
      fakeStorage({ xuper_auto_subs_enabled: "true" }),
      { XeAutoSubs: engine(calls) },
      [{ textTrackIndex: 0, lang: "es" }],
    );
    api.xeAutoSubsStart();
    expect(calls).not.toContain("start");
  });

  it("si el video solo trae subtítulos en inglés, igual busca español (latino primero) o traduce", () => {
    const calls: string[] = [];
    const { api } = helpers(
      fakeStorage({ xuper_auto_subs_enabled: "true" }),
      { XeAutoSubs: engine(calls) },
      [{ textTrackIndex: 0, lang: "en", label: "English" }],
    );
    api.xeAutoSubsStart();
    expect(calls).toContain("start");
  });

  it("no hace nada si el navegador no ofrece el motor", () => {
    const { api } = helpers(fakeStorage({ xuper_auto_subs_enabled: "true" }), {}, []);
    expect(api.xeAutoSubsCapable()).toBe(false);
    expect(() => api.xeAutoSubsStart()).not.toThrow();
  });

  it("las pistas generadas solo se listan cuando no se piden solo las originales", () => {
    const list = section("function getAvailableSubtitleTracks", "function toggleSubtitles");
    expect(list).toContain("if(!nativeOnly&&pe&&pe._captions");
    expect(list).toContain("genTrack.generated");
  });

  it("el diálogo Idioma y subtítulos tiene el interruptor, apagado de inicio", () => {
    expect(html).toContain('id="dps-row-autosubs"');
    const row = html.slice(
      html.indexOf('id="dps-row-autosubs"'),
      html.indexOf('id="dps-row-size"'),
    );
    expect(row).toContain('id="dps-autosubs-switch"');
    expect(row).toContain(">OFF<");
    expect(controller).toContain('"dps-row-lang","dps-row-autosubs","dps-row-size"');
  });

  it("la sección IDIOMA del reproductor ofrece el mismo interruptor", () => {
    expect(controller).toContain("xeAppendPsvAutoSubs(row)");
    expect(controller).toContain('btn.id="psv-btn-autosubs"');
  });

  it("permite el respaldo en VOD sin captureStream (TV/iOS) para usar catálogo gratuito", () => {
    const calls: string[] = [];
    const { api, video } = helpers(
      fakeStorage({ xuper_auto_subs_enabled: "true" }),
      { XeAutoSubs: engine(calls) },
      [],
    );
    delete (video as { captureStream?: unknown }).captureStream;
    expect(api.xeAutoSubsCapable()).toBe(true);
    api.xeAutoSubsStart();
    expect(calls).toContain("start");
  });

  it("xe-auto-subs combina catálogo gratuito (OpenSubtitles/Cinemeta) y ASR rápido con VAD y q8", () => {
    const autoSubs = readFileSync("public/app/core/media/xe-auto-subs.mjs", "utf8");
    const tizenAv = readFileSync("public/app/core/media/xe-tizen-av.js", "utf8");
    expect(autoSubs).toContain("https://opensubtitles-v3.strem.io/subtitles/");
    expect(autoSubs).toContain("https://v3-cinemeta.strem.io/catalog/");
    expect(autoSubs).toContain("isAllowedCatalogUrl");
    expect(autoSubs).toContain("TARGET_CHUNK_SECONDS = 4.5");
    expect(autoSubs).toMatch(/dtype:\s*['"]q8['"]/);
    expect(controller).toContain("function xeResolveVodImdbId");
    expect(tizenAv).toContain("ensureExternalCaptions");
    expect(tizenAv).toContain("selectExternalTrackIndex");
  });

  it("Ca() activa el respaldo por sí solo aunque xuper_subtitles_enabled sea false y exista pista nativa en inglés", () => {
    const calls: string[] = [];
    const storage = fakeStorage({
      xuper_auto_subs_enabled: "true",
      xuper_subtitles_enabled: "false",
    });
    const factory = new Function(
      "localStorage",
      "window",
      "pe",
      "ke",
      "getAvailableSubtitleTracks",
      "oa",
      "xeApplySubtitleTrack",
      "xeAutoSubsSchedule",
      `let Qi = null, Gi = false, Ji = false;
       ${section("var XE_AUTOSUBS_KEY", "function xeAutoSubsDiscardTrack")}
       ${section("function Ca(e){", "function wa(){")}
       return {
         ca: Ca,
         state: () => ({ Gi, Ji, subEnabled: window.__subtitlesEnabled }),
       };`,
    );
    const win: Record<string, unknown> = {};
    const peMock = {
      paused: false,
      readyState: 4,
      _hls: { subtitleTrack: 0, subtitleDisplay: true },
      textTracks: [{ language: "en", mode: "showing" }],
    };
    const engTrack = { lang: "en", label: "Inglés", hlsIndex: 0 };
    const api = factory(
      storage,
      win,
      peMock,
      { playerMode: "vod", playerItem: { id: "s1" }, playback: { subtitle: false } },
      () => [engTrack],
      () => calls.push("oa:null"),
      () => calls.push("apply"),
      () => calls.push("schedule"),
    ) as {
      ca: (item: unknown) => void;
      state: () => { Gi: boolean; Ji: boolean; subEnabled: boolean };
    };
    api.ca({ id: "s1" });
    expect(calls).toContain("schedule");
    expect(calls).not.toContain("apply");
    expect(peMock._hls.subtitleTrack).toBe(-1);
    expect(peMock._hls.subtitleDisplay).toBe(false);
    expect(peMock.textTracks[0].mode).toBe("disabled");
    expect(api.state().Gi).toBe(true);
    expect(api.state().subEnabled).toBe(true);
  });

  it("Ca() programa el respaldo aunque xuper_subtitles_enabled estuviera en false", () => {
    const calls: string[] = [];
    const storage = fakeStorage({
      xuper_auto_subs_enabled: "true",
      xuper_subtitles_enabled: "false",
    });
    const factory = new Function(
      "localStorage",
      "window",
      "pe",
      "ke",
      "getAvailableSubtitleTracks",
      "oa",
      "xeApplySubtitleTrack",
      "xeAutoSubsSchedule",
      `let Qi = null, Gi = false, Ji = false;
       ${section("var XE_AUTOSUBS_KEY", "function xeAutoSubsDiscardTrack")}
       ${section("function Ca(e){", "function wa(){")}
       return {
         ca: Ca,
         state: () => ({ Gi, Ji, subEnabled: window.__subtitlesEnabled }),
       };`,
    );
    const win: Record<string, unknown> = {};
    const api = factory(
      storage,
      win,
      { paused: false, readyState: 4 },
      { playerMode: "vod", playerItem: { id: "m1" }, playback: { subtitle: false } },
      () => [],
      () => calls.push("oa:null"),
      () => calls.push("apply"),
      () => calls.push("schedule"),
    ) as {
      ca: (item: unknown) => void;
      state: () => { Gi: boolean; Ji: boolean; subEnabled: boolean };
    };
    api.ca({ id: "m1" });
    expect(calls).toContain("schedule");
    expect(api.state().Gi).toBe(true);
    expect(api.state().subEnabled).toBe(true);
  });

  it("CactusTracks.attach([]) conserva _captions generado y CollateralSubtitles recupera playbackStarted", () => {
    const trackMgr = readFileSync("public/app/core/media/xe-track-mgr.js", "utf8");
    const layer = {
      innerHTML: "",
      hidden: true,
      style: { display: "none" },
      firstChild: null as null | unknown,
      removeChild: () => {},
      appendChild: function (node: { textContent?: string }) {
        this.innerHTML = node.textContent || "cue";
      },
    };
    const fakeWin: Record<string, unknown> = { __subtitlesEnabled: true };
    const fakeDoc = {
      getElementById: (id: string) => (id === "subtitle-layer" ? layer : null),
      createElement: () => ({
        className: "",
        textContent: "",
        appendChild: function (child: { nodeValue?: string }) {
          if (child && child.nodeValue) this.textContent += child.nodeValue;
        },
      }),
      createTextNode: (txt: string) => ({ nodeValue: txt }),
    };
    new Function("window", "document", trackMgr)(fakeWin, fakeDoc);
    const CollateralSubtitles = fakeWin.CollateralSubtitles as {
      create: (
        video: Record<string, unknown>,
        layerEl: unknown,
        tracks: unknown[],
      ) => {
        select: (i: number) => void;
        update: (t: number) => void;
        destroy: () => void;
        tracks: unknown[];
      };
    };
    const CactusTracks = fakeWin.CactusTracks as {
      attach: (video: Record<string, unknown>, tracks: unknown[]) => unknown;
    };
    const fakeVideo: Record<string, unknown> = {
      paused: true,
      readyState: 0,
      currentTime: 0,
      addEventListener: () => {},
      removeEventListener: () => {},
    };
    const caps = CollateralSubtitles.create(fakeVideo, layer, [
      { generated: true, cues: [{ start: 1, end: 5, text: "Hola mundo" }] },
    ]);
    caps.tracks = [{ generated: true, cues: [{ start: 1, end: 5, text: "Hola mundo" }] }];
    fakeVideo._captions = caps;
    expect(CactusTracks.attach(fakeVideo, [])).toBe(caps);

    fakeVideo.paused = false;
    fakeVideo.readyState = 4;
    fakeVideo.currentTime = 2;
    caps.select(0);
    caps.update(2);
    expect(layer.hidden).toBe(false);
    expect(layer.innerHTML).toContain("Hola mundo");
    caps.destroy();
  });

  it("xe-auto-subs soporta código spl (Español Latino) y MyMemory como respaldo de traducción", () => {
    const autoSubs = readFileSync("public/app/core/media/xe-auto-subs.mjs", "utf8");
    expect(autoSubs).toContain("esl|spl|latino");
    expect(autoSubs).toContain("api.mymemory.translated.net/get");
  });

  it("no quedan restos del respaldo externo que nunca existió", () => {
    expect(controller).not.toContain("XuperSubtitleFallback");
    expect(controller).not.toContain("__xuperFallbackManual");
    expect(controller).not.toContain("xeScheduleFallbackSubtitles");
  });
});

describe("Subtítulos en el reproductor mini cuando se ocultan los controles", () => {
  it("móvil: baja al ocultarse y vuelve a subir al mostrarse", () => {
    expect(theme).toContain(
      "html.xe-mobile #screen-player.is-mini:not(.mini-controls-hidden) .player-subtitles",
    );
    expect(theme).toContain(
      "html.xe-mobile #screen-player.is-mini.mini-controls-hidden .player-subtitles",
    );
  });

  it("PC y TV: el texto baja con .mini-controls-hidden aunque el infobar conserve .is-active", () => {
    expect(theme).toContain(
      "html:not(.xe-mobile) #screen-player.is-mini.mini-controls-hidden .player-subtitles .player-subtitles-text",
    );
    expect(controller).toContain('miniScreen.classList.add("mini-controls-hidden")');
  });
});

describe("Los cambios de la app se aplican a quien ya la tenía instalada", () => {
  it("todos los scripts y estilos comparten la misma versión", () => {
    const tokens = new Set([...html.matchAll(/\?v=([0-9a-z]+)/g)].map((match) => match[1]));
    expect(tokens.size).toBe(1);
  });

  it("el service worker usa una caché nueva para descartar el código viejo", () => {
    const shell = /x-syetv-shell-v(\d+)/.exec(worker);
    const assets = /x-syetv-assets-v(\d+)/.exec(worker);
    expect(shell && assets && shell[1] === assets[1]).toBe(true);
    expect(Number(shell?.[1])).toBeGreaterThanOrEqual(16);
  });
});

describe("Marca X-SyEtv", () => {
  it("la cabecera, el inicio y los fondos usan las imágenes de X-SyEtv", () => {
    expect(html).toContain("/app/media/ui/common/xsyetv-logo.png");
    expect(theme).toContain("../media/ui/common/xsyetv-brand.jpg");
    expect(html).toContain("/app/media/ui/common/xsyetv-splash.jpg");
    expect(html).not.toMatch(/xuper-official-brand|1796272946288|alt="Xuper TV"|XUPER <b>/);
    expect(theme).not.toContain("xuper-official-brand");
    expect(theme).not.toMatch(/Eclectic/);
  });

  it("las portadas sin imagen usan el placeholder oscuro de X-SyEtv, no el gris de Xuper", () => {
    expect(existsSync("public/app/media/ui/common/xsyetv-placeholder.png")).toBe(true);
    expect(existsSync("public/app/media/ui/common/bg_placehoder_vertical.png")).toBe(false);
    expect(theme).toContain("xsyetv-placeholder.png");
    expect(controller).toContain("media/ui/common/xsyetv-placeholder.png");
    expect(html).not.toContain("bg_placehoder_vertical");
    expect(theme).not.toContain("bg_placehoder_vertical");
    expect(controller).not.toContain("bg_placehoder_vertical");
  });

  it("la imagen de inicio se muestra entera con los cuatro bordes difuminados", () => {
    const tail = theme.slice(theme.lastIndexOf("Inicio: la imagen se ve ENTERA"));
    expect(tail).toContain("width: min(100vw, 177.78vh) !important;");
    expect(tail).toContain("object-fit: contain !important;");
    expect(tail).toContain("mask-composite: intersect !important;");
    expect(tail).toMatch(/linear-gradient\(to right[^)]*\)[^;]*linear-gradient\(to bottom/);
  });
});

describe("Subtítulos automáticos tras pausas y con pista nativa en español", () => {
  it("Ca() detiene y descarta subtítulos automáticos si aparece pista nativa en español aunque el interruptor siga ON", () => {
    const calls: string[] = [];
    const storage = fakeStorage({
      xuper_auto_subs_enabled: "true",
      xuper_subtitles_enabled: "true",
    });
    const discardLayer = {
      innerHTML: "<span>Old</span>",
      hidden: false,
      style: { display: "block" },
    };
    const win: Record<string, unknown> = {
      XeAutoSubs: {
        stop: () => calls.push("stop"),
        isRunning: () => true,
      },
    };
    const factory = new Function(
      "localStorage",
      "window",
      "pe",
      "ke",
      "getAvailableSubtitleTracks",
      "oa",
      "xeApplySubtitleTrack",
      "xeAutoSubsSchedule",
      "r",
      [
        "let Qi = { generated: true };",
        "let Gi = true, Ji = false, ta = [{ generated: true }];",
        section("var XE_AUTOSUBS_KEY", "function xeAutoSubsStart"),
        section("function xeIsSpanishSubtitleLabel", "function Ca(e)"),
        section("function Ca(e){", "function wa(){"),
        "return { ca: Ca, state: () => ({ Qi, Gi, Ji, ta, subEnabled: window.__subtitlesEnabled }) };",
      ].join("\n"),
    );
    const peMock = {
      paused: false,
      readyState: 4,
      _captions: {
        tracks: [{ generated: true }, { lang: "es", label: "Español Latino" }],
        select: (i: number) => calls.push("capSelect:" + i),
      },
    };
    const api = factory(
      storage,
      win,
      peMock,
      { playerMode: "vod", playerItem: { id: "sp1" }, playback: { subtitle: true } },
      (nativeOnly?: boolean) =>
        nativeOnly
          ? [{ lang: "spa", label: "Español Latino", textTrackIndex: 0 }]
          : [{ lang: "spa", label: "Español Latino", textTrackIndex: 0 }],
      (idx: number | null) => calls.push("oa:" + idx),
      () => calls.push("apply"),
      () => calls.push("schedule"),
      (id: string) => (id === "subtitle-layer" ? discardLayer : null),
    ) as { ca: (item: unknown) => void; state: () => { Qi: unknown; ta: unknown[] } };

    api.ca({ id: "sp1" });
    expect(calls).toContain("stop");
    expect(calls).not.toContain("schedule");
    expect(calls).toContain("apply");
    expect(api.state().Qi).toEqual({ lang: "spa", label: "Español Latino", textTrackIndex: 0 });
    expect(discardLayer.hidden).toBe(true);

    calls.length = 0;
    const apiOff = factory(
      fakeStorage({ xuper_auto_subs_enabled: "true", xuper_subtitles_enabled: "false" }),
      win,
      peMock,
      { playerMode: "vod", playerItem: { id: "sp2" }, playback: { subtitle: false } },
      (nativeOnly?: boolean) =>
        nativeOnly
          ? [{ lang: "spa", label: "Spanish (CC)", textTrackIndex: 0 }]
          : [{ lang: "spa", label: "Spanish (CC)", textTrackIndex: 0 }],
      (idx: number | null) => calls.push("oa:" + idx),
      () => calls.push("apply"),
      () => calls.push("schedule"),
      (id: string) => (id === "subtitle-layer" ? discardLayer : null),
    ) as { ca: (item: unknown) => void; state: () => { Qi: unknown } };
    apiOff.ca({ id: "sp2" });
    expect(calls).toContain("stop");
    expect(calls).not.toContain("schedule");
    expect(calls).not.toContain("apply");
    expect(calls).toContain("oa:null");
    expect(apiOff.state().Qi).toBeNull();
  });

  it("xeAutoSubsSchedule no reinicia el timer con timeupdate repetidos y no duplica arranques por clave", () => {
    vi.useFakeTimers();
    try {
      const calls: string[] = [];
      let running = false;
      const storage = fakeStorage({ xuper_auto_subs_enabled: "true" });
      const win: Record<string, unknown> = {
        XeAutoSubs: {
          start: () => {
            running = true;
            calls.push("start");
            return Promise.resolve();
          },
          stop: () => {
            running = false;
            calls.push("stop");
          },
          isRunning: () => running,
        },
      };
      const factory = new Function(
        "localStorage",
        "window",
        "pe",
        "ke",
        "getAvailableSubtitleTracks",
        "xeNativeSpanishCount",
        "showPlayerToast",
        "xeIsSpanishSubtitleLabel",
        "r",
        "ca",
        "Qi",
        "Ji",
        "xeBuildTrackManagerForTarget",
        [
          "let xeResolveVodImdbId = async () => '';",
          "let _xeSubInfoTimer = null;",
          section("var XE_AUTOSUBS_KEY", "function xeAutoSubsDiscardTrack"),
          section("function xeAutoSubsStart", "function xeIsSpanishSubtitleLabel"),
          "return { xeAutoSubsSchedule };",
        ].join("\n"),
      );
      const api = factory(
        storage,
        win,
        { paused: false, currentTime: 2, duration: 100 },
        {
          playerMode: "vod",
          playerItem: { id: "mov-99", title: "Movie 99" },
          playerEpisode: null,
          playback: {},
        },
        () => [],
        () => 0,
        () => {},
        () => false,
        () => null,
        () => {},
        null,
        false,
        () => ({ tracks: [], select: () => {}, update: () => {} }),
      ) as { xeAutoSubsSchedule: (delay?: number) => void };

      for (let i = 0; i < 6; i++) {
        api.xeAutoSubsSchedule(1200);
        vi.advanceTimersByTime(150);
      }
      expect(calls).toEqual([]);
      vi.advanceTimersByTime(400);
      expect(calls).toEqual(["start"]);

      // Llamada extra en el mismo video ya intentado/activo no relanza otro start
      api.xeAutoSubsSchedule(500);
      vi.advanceTimersByTime(1000);
      expect(calls).toEqual(["start"]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("ASR local continúa tras una pausa de habla, ancla al tiempo en vivo y respeta el grafo compartido del potenciador", async () => {
    const g = globalThis as Record<string, unknown>;
    const prevWindow = g.window;
    const prevDoc = g.document;
    const prevFetch = g.fetch;
    const prevCaps = g.CollateralSubtitles;
    const prevAC = g.AudioContext;
    const prevTranscriber = g.__xeMockTranscriber;

    try {
      let currentPlaybackTime = 1;
      let sharedCloseCalled = false;
      let sharedBareDisconnectCalled = false;
      const sourceDisconnectedArgs: unknown[] = [];
      let processorHandler: ((ev: any) => void) | null = null;

      const sharedSource = {
        connect: () => {},
        disconnect: (arg?: unknown) => {
          if (arg === undefined) sharedBareDisconnectCalled = true;
          else sourceDisconnectedArgs.push(arg);
        },
      };
      const sharedContext: any = {
        sampleRate: 16000,
        state: "running",
        destination: {},
        close: () => {
          sharedCloseCalled = true;
        },
        createGain: () => ({ gain: { value: 0 }, connect: () => {}, disconnect: () => {} }),
        createScriptProcessor: () => ({
          onaudioprocess: null,
          connect: () => {},
          disconnect: () => {},
          set onaudioprocess(fn: any) {
            processorHandler = fn;
          },
          get onaudioprocess() {
            return processorHandler;
          },
        }),
      };

      const createdTracks: any[] = [];
      g.window = g;
      g.document = { getElementById: () => ({}) };
      g.AudioContext = function MockAudioContext() {
        return sharedContext;
      };
      g.CollateralSubtitles = {
        create: () => {
          const mgr = {
            tracks: [] as any[],
            select: () => {},
            update: () => {},
          };
          createdTracks.push(mgr);
          return mgr;
        },
      };
      let chunkIndex = 0;
      g.__xeMockTranscriber = async () => {
        chunkIndex++;
        return {
          text: chunkIndex === 1 ? "Hello first scene" : "We are back after pause",
        };
      };
      g.fetch = async (url: string) => {
        const u = String(url);
        if (u.includes("translate.googleapis.com")) {
          const q = new URL(u).searchParams.get("q") || "";
          const out = q.includes("first")
            ? "Hola primera escena"
            : "Estamos de vuelta tras la pausa";
          return new Response(JSON.stringify([[[out, q]]]));
        }
        return new Response("{}", { status: 404 });
      };

      await import("../../public/app/core/media/xe-auto-subs.mjs");
      const api = g.XeAutoSubs as any;

      const listeners = new Map<string, Set<Function>>();
      const video: any = {
        paused: false,
        muted: false,
        volume: 1,
        readyState: 4,
        addEventListener: (ev: string, fn: Function) => {
          if (!listeners.has(ev)) listeners.set(ev, new Set());
          listeners.get(ev)!.add(fn);
        },
        removeEventListener: (ev: string, fn: Function) => {
          listeners.get(ev)?.delete(fn);
        },
        get currentTime() {
          return currentPlaybackTime;
        },
        __xeAudioGraph: {
          active: true,
          source: sharedSource,
          context: sharedContext,
        },
      };

      await api.start(video, {
        cacheKey: "asr-pause-shared::1",
        title: "Test ASR Pause",
        getCurrentTime: () => currentPlaybackTime,
        onTrack: () => true,
      });

      const sendFrames = (amplitude: number, count: number, advanceSecPerFrame: number) => {
        const buf = new Float32Array(4096).fill(amplitude);
        for (let i = 0; i < count; i++) {
          currentPlaybackTime += advanceSecPerFrame;
          processorHandler?.({ inputBuffer: { getChannelData: () => buf } });
        }
      };

      // Bloque 1: habla ~2s (8 frames @ 4096/16000Hz = 2.048s) + pausa 4 frames
      sendFrames(0.08, 8, 0.25);
      sendFrames(0.0001, 4, 0.25);
      await new Promise((r) => setTimeout(r, 30));

      // Pausa larga de escena (~4s silencio puro)
      sendFrames(0.0001, 16, 0.25);

      // Bloque 2: vuelve a hablar después de la pausa
      sendFrames(0.09, 8, 0.25);
      sendFrames(0.0001, 4, 0.25);
      await new Promise((r) => setTimeout(r, 40));

      const cues = createdTracks[0].tracks[0].cues.map((c: any) => c.text);
      expect(cues).toEqual(["Hola primera escena", "Estamos de vuelta tras la pausa"]);
      const cue2 = createdTracks[0].tracks[0].cues[1];
      expect(cue2.start).toBeGreaterThanOrEqual(8);

      // Detener ASR no debe cerrar el AudioContext ni desconectar el grafo del potenciador
      api.stop(video);
      expect(sharedCloseCalled).toBe(false);
      expect(sharedBareDisconnectCalled).toBe(false);
      expect(sourceDisconnectedArgs.length).toBe(1);

      // Si el grafo compartido entrega 45 frames digitales en cero mientras el video avanza sin mute,
      // ASR se pausa limpio avisando conflicto con el potenciador sin cerrar el AudioContext.
      const statuses: string[] = [];
      await api.start(video, {
        cacheKey: "asr-zero-boost::1",
        title: "Test Zero Boost",
        getCurrentTime: () => currentPlaybackTime,
        onStatus: (m: string) => statuses.push(m),
        onTrack: () => true,
      });
      sendFrames(0, 46, 0.1);
      expect(api.isRunning(video)).toBe(false);
      expect(statuses.join(" ")).toMatch(/potenciador de sonido/i);
      expect(sharedCloseCalled).toBe(false);
    } finally {
      g.window = prevWindow;
      g.document = prevDoc;
      g.fetch = prevFetch;
      g.CollateralSubtitles = prevCaps;
      g.AudioContext = prevAC;
      g.__xeMockTranscriber = prevTranscriber;
    }
  });
});
