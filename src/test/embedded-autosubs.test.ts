import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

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
