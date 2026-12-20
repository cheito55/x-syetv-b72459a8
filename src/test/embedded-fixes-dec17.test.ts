import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

const controller = readFileSync("public/app/core/shell/xe-controller.js", "utf8");
const sources = readFileSync("public/app/core/shell/xe-player-sources.js", "utf8");
const bridge = readFileSync("public/app/core/shell/xe-bridge.js", "utf8");
const vod = readFileSync("public/app/core/media/xe-vod-engine.js", "utf8");
const hevc = readFileSync("public/app/core/media/xe-hevc-engine.js", "utf8");
const relay = readFileSync("public/app/core/net/xe-relay.js", "utf8");
const manifest = readFileSync("public/app/core/net/xe-manifest.js", "utf8");
const theme = readFileSync("public/app/styles/xe-theme.css", "utf8");

describe("Regresiones 17-18/12: VOD, Sinopsis, Agenda TV y Continuidad sin cortes", () => {
  it("1. Al terminar una película vuelve automáticamente al menú de detalle", () => {
    const start = controller.indexOf("function handleEpisodeCompletion()");
    const end = controller.indexOf("window.CactusPlaybackActions");
    const block = controller.slice(start, end);
    expect(block).toContain("Película finalizada");
    expect(block).toContain("exitPlayerToMenu()");
    expect(block).toContain("dn()");
  });

  it("2. La sinopsis tiene tarjeta legible y los botones suben hacia Más (S) en lugar de saltarlo", () => {
    expect(theme).toContain("#screen-detail.is-synopsis-open .detail-synopsis");
    expect(theme).toContain("padding: 16px 20px 56px;");
    expect(theme).toContain(".detail-more.is-focused");
    expect(controller).toContain("S._onMove=function(dir)");
    expect(controller).toContain("J._onMove=function(dir)");
    expect(controller).toContain("(idx<3||sdOpen)&&S&&Ne(S)");
  });

  it("3. Renovación SLB + startPlayVOD + reintento en HTML upstream y cambio a Reproductor 2", () => {
    expect(relay).toContain("err.upstreamHtml = true");
    expect(manifest).toContain("clearSlbCache");
    expect(manifest).toContain("preferAlternate");
    expect(vod).toContain("prepare(itemRef,{forceRefresh:true");
    expect(hevc).toContain("scheduleProactiveRenew");
    expect(bridge).toContain("clearSlbCache");
    expect(controller).toContain("forceRefresh:!0,excludeHost:curHost,startTime:e");
    expect(controller).toContain("_vodMp4StallTimer");
  });

  it("4 y 5. En Agenda Deportiva TV: Izquierda va al reproductor, Derecha resalta lista y Abajo desde reproductor selecciona Fuentes", () => {
    expect(controller).toContain("window.__xeFocusLivePlayer=function()");
    expect(sources).toContain("w.__xeFocusLivePlayer");
    expect(controller).not.toContain('("right"===dir||"down"===dir)&&window.XePlayerSources');
    expect(theme).toContain("html.xe-device-tv .xe-list-agenda .xe-agenda-card.is-focused");
    expect(theme).toContain("html.xe-device-tv #screen-home .live-info .live-sources-btn.is-focused");
  });

  it("6. Mini <-> Max y rotación móvil conservan la reproducción en Live TV y VOD sin cortes ni recargas", () => {
    expect(controller).toContain("function xeEnterLiveFullscreenSeamless(");
    expect(controller).toContain("function xeExitLivePlayerSeamless(");
    expect(controller).toContain("function xeHandleOrientationChange(");
    expect(controller).toContain("window.__xeIsVodAlreadyActive=xeIsVodPlayingOrLoading");
    expect(bridge).toContain("hasTouch && Math.min(sw, sh) <= 640");
    expect(hevc).toContain("earlyPending");
  });

  it("7. xe-relay reenvía User-Agent/Referer/Origin en h_ua/h_ref/h_org para wrapMediaRequest y streamUrl", () => {
    expect(relay).toContain("function appendProxyHeaderParams(");
    expect(relay).toContain('getHeaderCI(hdrs, "user-agent")');
    expect(relay).toContain('"&h_ua=" + encodeURIComponent(ua)');
  });

  it("8. Grilla OK.ru en TV y móvil usa minmax(0, 1fr) y .ws-cell min-width: 0 para carátulas uniformes", () => {
    expect(theme).toContain("grid-template-columns: repeat(4, minmax(0, 1fr))");
    expect(theme).toContain("grid-template-columns: repeat(2, minmax(0, 1fr))");
    expect(theme).toContain("#screen-websearch .ws-cell { min-width: 0; width: 100%;");
  });

  it("9. Scroll táctil en móvil maximizado (vertical, horizontal y rotado xe-mobile-landscape-rot)", () => {
    expect(controller).toContain("function xeBindRotatedTouchScroll()");
    expect(controller).toContain("activeEl.scrollTop+=dx");
    expect(controller).toContain("activeEl.scrollLeft-=dy");
    expect(theme).toContain("html.xe-mobile-landscape-rot .live-channel-search-overlay");
    expect(theme).toContain("html.xe-mobile #screen-player .player-channels .pc-list");
    expect(theme).toContain("touch-action: pan-y !important;");
  });
});
