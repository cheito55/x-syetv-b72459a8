import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

const controller = readFileSync("public/app/core/shell/xe-controller.js", "utf8");
const bridge = readFileSync("public/app/core/shell/xe-bridge.js", "utf8");

function pinPanels() {
  localStorage.clear();
  const state = { crOn: false };
  const create = (tag: string, classes?: string, text?: string) => {
    const el = document.createElement(tag);
    if (classes) el.className = classes;
    if (text) el.textContent = text;
    return el;
  };
  const source = controller.slice(
    controller.indexOf("function xePinGet()"),
    controller.indexOf('window.addEventListener("keydown",function(ev)'),
  );
  return new Function(
    "n",
    "ke",
    "localStorage",
    "showPlayerToast",
    "Fe",
    `${source}; return { parent: xeBuildParentPanel(), adult: xeBuildAdultPanel(), get: xePinGet };`,
  )(create, state, localStorage, vi.fn(), vi.fn()) as {
    parent: HTMLElement;
    adult: HTMLElement;
    get: () => string;
  };
}

function press(panel: HTMLElement, label: string) {
  const key = panel.querySelector<HTMLElement & { _activate: () => void }>(
    `[aria-label="${label}"]`,
  );
  if (!key) throw new Error(`Missing keypad key ${label}`);
  key._activate();
}

function enter(panel: HTMLElement, pin: string) {
  for (const digit of pin) press(panel, digit);
  press(panel, "Aceptar");
}

describe("Embedded parental controls", () => {
  it("requires a complete four-digit PIN before saving", () => {
    const panels = pinPanels();
    enter(panels.parent, "135");
    expect(panels.get()).toBe("");
    enter(panels.parent, "1357");
    expect(panels.get()).toBe("1357");
  });

  it("requires the current PIN before replacing it", () => {
    const panels = pinPanels();
    enter(panels.parent, "1357");
    enter(panels.parent, "0000");
    expect(panels.get()).toBe("1357");
    enter(panels.parent, "1357");
    enter(panels.parent, "2468");
    expect(panels.get()).toBe("2468");
  });

  it("rejects incorrect PINs when enabling adult content", () => {
    const panels = pinPanels();
    enter(panels.parent, "1357");
    enter(panels.adult, "0000");
    expect(localStorage.getItem("xuper_adult_on")).not.toBe("1");
    enter(panels.adult, "1357");
    expect(localStorage.getItem("xuper_adult_on")).toBe("1");
  });

  it("resets the PIN with two-step confirmation and locks adult content", () => {
    const panels = pinPanels();
    enter(panels.parent, "1357");
    enter(panels.adult, "1357");
    expect(localStorage.getItem("xuper_adult_on")).toBe("1");
    press(panels.parent, "Restablecer contraseña");
    expect(panels.get()).toBe("1357");
    press(panels.parent, "Restablecer contraseña");
    expect(panels.get()).toBe("");
    expect(localStorage.getItem("xuper_adult_on")).toBe("0");
  });
});

describe("Embedded device detection", () => {
  function detect(ua: string, width: number, height: number, maxTouchPoints = 0) {
    const source = bridge.slice(
      bridge.indexOf("function detectDeviceKind"),
      bridge.indexOf("function fitResolution"),
    );
    return new Function("w", `${source}; return detectDeviceKind(${width}, ${height});`)({
      navigator: { userAgent: ua, maxTouchPoints },
      location: { search: "" },
      localStorage: { getItem: () => null },
    });
  }
  it("keeps the TV distribution even on a narrow Smart TV viewport", () => {
    expect(detect("SMART-TV; Tizen 6.0 Mobile Safari", 656, 603)).toBe("tv");
  });
  it("keeps the phone distribution in landscape", () => {
    expect(detect("Android Mobile Safari", 1080, 720, 5)).toBe("mobile");
  });
  it("uses the PC distribution on a desktop screen", () => {
    expect(detect("Windows Chrome", 1366, 768)).toBe("pc");
  });

  it("detects an Android TV box without touch as TV even at 960x540", () => {
    expect(
      detect(
        "Mozilla/5.0 (Linux; Android 11; TVBOX) AppleWebKit/537.36 Chrome/110.0 Safari/537.36",
        960,
        540,
        0,
      ),
    ).toBe("tv");
  });
});

describe("Embedded resolution selection", () => {
  it("persists 720p and applies the best stream level at or below 720p", () => {
    localStorage.clear();
    const hls = {
      levels: [{ height: 1080 }, { height: 480 }, { height: 720 }],
      currentLevel: -1,
      autoLevelCapping: -1,
    };
    const state = { playback: { resolution: 0 } };
    const source = controller.slice(
      controller.indexOf("function saveGlobalPlaybackPrefs"),
      controller.indexOf("var xuperLocalKey"),
    );
    const set = new Function(
      "ke",
      "window",
      "localStorage",
      "r",
      "K",
      "Oe",
      "pe",
      "VOD_RES_KEYS",
      "showPlayerToast",
      `${source}; return setVodResolution;`,
    )(
      state,
      {},
      localStorage,
      () => null,
      null,
      null,
      { _hls: hls },
      ["auto", "1080", "720", "480"],
      vi.fn(),
    ) as (value: string, live: boolean) => void;
    set("720", true);
    expect(localStorage.getItem("xuper_vod_resolution")).toBe("720");
    expect(hls.currentLevel).toBe(2);
    expect(hls.autoLevelCapping).toBe(2);
    set("auto", true);
    expect(hls.currentLevel).toBe(-1);
    expect(hls.autoLevelCapping).toBe(-1);
  });
});

describe("Adult channel visibility wiring", () => {
  function adultVisibility(enabled: boolean) {
    const start = bridge.indexOf("var isAdultContentEnabled");
    const end = bridge.indexOf("function refreshMasterChannelCache", start);
    const source = bridge.slice(start, end);
    const storage = new Map<string, string>();
    if (enabled) {
      storage.set("xuper_adult_on", "1");
      storage.set("xuper_parental_pin", "1357");
    }
    return new Function(
      "localStorage",
      `${source}; return { enabled: isAdultContentEnabled, adult: isAdultChannel, hidden: shouldHideAdultChannel };`,
    )({
      getItem: (key: string) => storage.get(key) ?? null,
    }) as {
      enabled: () => boolean;
      adult: (channel: { name?: string; channelCode?: string; columnId?: number }) => boolean;
      hidden: (channel: { name?: string; channelCode?: string; columnId?: number }) => boolean;
    };
  }

  it("hides adult channels until the PIN-protected switch is enabled", () => {
    const locked = adultVisibility(false);
    const unlocked = adultVisibility(true);
    const channel = { name: "Playboy TV" };
    expect(locked.enabled()).toBe(false);
    expect(locked.hidden(channel)).toBe(true);
    expect(unlocked.enabled()).toBe(true);
    expect(unlocked.hidden(channel)).toBe(false);
  });

  it("recognizes channels returned from the dedicated adult category", () => {
    const locked = adultVisibility(false);
    expect(locked.adult({ name: "Canal sin etiqueta", columnId: 76208 })).toBe(true);
    expect(locked.hidden({ name: "Canal sin etiqueta", columnId: 76208 })).toBe(true);
  });

  it("does not hardcode the adult category as an empty result", () => {
    expect(bridge).not.toMatch(
      /if \(Number\(colId\) === 76208\) \{\s*return setTimeout\(function\(\) \{\s*callback\(null, \{ returnValue: true, channels: \[\] \}\);/,
    );
    expect(bridge).toContain("Number(colId) === 76208 && !isAdultContentEnabled()");
  });
});
describe("PC, TV and Mobile layout alignments", () => {
  const theme = readFileSync("public/app/styles/xe-theme.css", "utf8");

  it("aligns PC recommendation shelves with top bento cards (192px offset)", () => {
    expect(theme).toContain("margin-left: 178px !important;");
    expect(theme).toContain("width: calc(100% - 178px) !important;");
  });

  it("positions PC and TV Live TV players without overlapping the channel column", () => {
    expect(theme).toContain("left: 212px !important;");
    expect(theme).toContain("width: 1184px !important;");
    expect(theme).toContain("left: 272px !important;");
    expect(theme).toContain("width: 1024px !important;");
  });

  it("makes mobile episode chooser narrower, more translucent, and play-icon-only", () => {
    expect(theme).toContain("width: min(76%, 320px) !important;");
    expect(theme).toContain("width: min(58%, 410px) !important;");
    expect(theme).toContain("background: rgba(10,14,22,.56) !important;");
    expect(theme).toContain("background: transparent !important;");
  });
});
describe("TV Stick, Fire TV, Chromecast and Generic TV Box detection", () => {
  function detect(ua: string, width: number, height: number, maxTouchPoints = 0) {
    const source = bridge.slice(
      bridge.indexOf("function detectDeviceKind"),
      bridge.indexOf("function fitResolution"),
    );
    return new Function("w", `${source}; return detectDeviceKind(${width}, ${height});`)({
      navigator: { userAgent: ua, maxTouchPoints },
      location: { search: "" },
      localStorage: { getItem: () => null },
    });
  }

  it("detects Xiaomi Mi TV Stick models even with low CSS width", () => {
    expect(
      detect(
        "Mozilla/5.0 (Linux; Android 11; MDZ-24-AA) AppleWebKit/537.36 Chrome/110.0 Safari/537.36",
        640,
        360,
      ),
    ).toBe("tv");
    expect(
      detect(
        "Mozilla/5.0 (Linux; Android 9; Aquaman) AppleWebKit/537.36 Chrome/96.0 Safari/537.36",
        854,
        480,
      ),
    ).toBe("tv");
    expect(
      detect(
        "Mozilla/5.0 (Linux; Android 11; MiTV-AESP0) AppleWebKit/537.36 Chrome/110.0 Safari/537.36",
        960,
        540,
      ),
    ).toBe("tv");
  });

  it("detects Amazon Fire TV sticks, Chromecast with Google TV, and generic TV boxes", () => {
    expect(
      detect(
        "Mozilla/5.0 (Linux; Android 9; AFTMM) AppleWebKit/537.36 Chrome/110.0 Safari/537.36",
        960,
        540,
      ),
    ).toBe("tv");
    expect(
      detect(
        "Mozilla/5.0 (Linux; Android 12; Sabrina) AppleWebKit/537.36 Chrome/110.0 Safari/537.36",
        960,
        540,
      ),
    ).toBe("tv");
    expect(
      detect(
        "Mozilla/5.0 (Linux; Android 10; X96Max_Plus) AppleWebKit/537.36 Chrome/100.0 Safari/537.36",
        960,
        540,
      ),
    ).toBe("tv");
    expect(
      detect(
        "Mozilla/5.0 (Linux; Android 11; MECOOL KM2) AppleWebKit/537.36 Chrome/108.0 Safari/537.36",
        960,
        540,
      ),
    ).toBe("tv");
    expect(
      detect(
        "Mozilla/5.0 (Linux; Android 12; Onn 4K Streaming Box) AppleWebKit/537.36 Chrome/112.0 Safari/537.36",
        960,
        540,
      ),
    ).toBe("tv");
  });

  it("detects Samsung, LG and Sony Smart TV browsers (modern and legacy)", () => {
    expect(
      detect(
        "Mozilla/5.0 (SMART-TV; LINUX; Tizen 6.5) AppleWebKit/537.36 85.0/6.5 TV Safari/537.36",
        1280,
        720,
      ),
    ).toBe("tv");
    expect(detect("Mozilla/5.0 (SMART-TV; Linux; Maple) AppleWebKit/537.36", 1280, 720)).toBe("tv");
    expect(
      detect(
        "Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 Chrome/87.0 Safari/537.36",
        1280,
        720,
      ),
    ).toBe("tv");
    expect(
      detect(
        "Mozilla/5.0 (DirectFB; Linux armv7l) AppleWebKit/534.26+ LG NetCast.TV-2013",
        1280,
        720,
      ),
    ).toBe("tv");
    expect(
      detect(
        "Mozilla/5.0 (Linux; Android 10; BRAVIA 4K UR3) AppleWebKit/537.36 Chrome/90.0 Safari/537.36",
        960,
        540,
      ),
    ).toBe("tv");
    expect(
      detect("Opera/9.80 (Linux mips; U; SonyCEBrowser/1.0; KDL-42W705B) Presto/2.12", 1280, 720),
    ).toBe("tv");
  });
  it("detects unlabeled Android TV boxes with no touchscreen at scaled resolutions", () => {
    expect(
      detect(
        "Mozilla/5.0 (Linux; Android 11; Generic Build/RD2A) AppleWebKit/537.36 Chrome/110.0 Safari/537.36",
        640,
        360,
        0,
      ),
    ).toBe("tv");
  });

  it("maps Android D-pad keyCodes and e.key / e.code fallbacks in controller without requiring prior click", () => {
    expect(controller).toContain("19===t&&!_isPause");
    expect(controller).toContain("23===t||66===t||160===t");
    expect(controller).toContain("NumpadEnter");
  });
});

describe("TV browser Mobile-UA & Samsung Internet D-pad compatibility", () => {
  function detect(ua: string, width: number, height: number, maxTouchPoints = 0) {
    const source = bridge.slice(
      bridge.indexOf("function detectDeviceKind"),
      bridge.indexOf("function fitResolution"),
    );
    return new Function("w", `${source}; return detectDeviceKind(${width}, ${height});`)({
      navigator: { userAgent: ua, maxTouchPoints },
      location: { search: "" },
      localStorage: { getItem: () => null },
    });
  }

  it("detects Chrome and Samsung Internet on non-touch Android TV boxes even with Mobile in UA", () => {
    expect(
      detect(
        "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Mobile Safari/537.36",
        1280,
        720,
        0,
      ),
    ).toBe("tv");
    expect(
      detect(
        "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36",
        1280,
        720,
        0,
      ),
    ).toBe("tv");
  });

  it("detects Samsung Internet in Linux desktop mode on non-touch TV displays", () => {
    expect(
      detect(
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Safari/537.36",
        1280,
        720,
        0,
      ),
    ).toBe("tv");
  });

  it("keeps touchscreen phones in mobile mode even in landscape", () => {
    expect(
      detect(
        "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 Chrome/121.0.0.0 Mobile Safari/537.36",
        915,
        412,
        5,
      ),
    ).toBe("mobile");
  });

  it("syncs native tabindex and DOM focus in controller while listening on both window and document", () => {
    expect(controller).toContain("function syncNativeFocus(");
    expect(controller).toContain('window.addEventListener("keydown",$e,!0)');
    expect(controller).toContain('document.addEventListener("keydown",$e,!0)');
    expect(controller).toContain("GamepadDPadUp");
  });
});

describe("TV sidebar, settings dialog, maximize icon, and VOD bottom bar D-pad", () => {
  const html = readFileSync("public/app/index.html", "utf8");
  const theme = readFileSync("public/app/styles/xe-theme.css", "utf8");

  it("places Volver and Ajustes inside .vod-bottom-row below the seekbar", () => {
    const bottomRow = html.slice(
      html.indexOf('class="vod-bottom-row"'),
      html.indexOf("<!-- VOD Subtitle Text Overlay -->"),
    );
    expect(bottomRow).toContain('id="vod-btn-back"');
    expect(bottomRow).toContain('id="vod-btn-settings"');
    expect(bottomRow).toContain('id="vod-btn-fullscreen"');
  });

  it("hides duplicated .tab-pill and top .player-touch-bar during TV fullscreen VOD", () => {
    expect(theme).toContain("html.xe-device-tv .home-tabs .tab-item .tab-pill {");
    expect(theme).toContain(
      "html.xe-device-tv #screen-player.is-vod:not(.is-mini) .player-touch-bar {",
    );
    expect(theme).toContain("html.xe-device-tv .dps-btn.is-selected {");
    expect(theme).toContain("padding: 0 36px 0 18px !important;");
  });

  it("uses the maximize SVG icon on detail Pantalla completa and supports VOD D-pad control focus", () => {
    expect(controller).toContain('if("fullscreen"===x[_].kind){k=n("span","detail-btn-icon");');
    expect(controller).toContain("function moveVodControlFocus(dir)");
    expect(controller).toContain("function isVodControlFocused()");
    expect(controller).toContain('var vodBack=r("vod-btn-back")');
  });
});
describe("Blue TV focus consistency, Search focus guard, Subtitles D-pad, Top Live categories, and Mi Espacio back placement", () => {
  const html = readFileSync("public/app/index.html", "utf8");
  const theme = readFileSync("public/app/styles/xe-theme.css", "utf8");

  it("removes legacy green selection colors from CSS and uses blue switches", () => {
    expect(theme).not.toMatch(/#00c853|#00e676|#69f0ae/i);
    expect(theme).toContain("html:not(.xe-mobile) .sp-switch.on");
    expect(theme).toContain("background: #3a66fe !important;");
  });

  it("keeps TV live categories bar visible above the player and channels list", () => {
    expect(theme).toContain(
      "html.xe-device-tv #screen-home .live-cats-drawer { left:272px!important; right:24px!important; width:auto!important; top:8px!important; height:52px!important; display:flex!important; z-index:35!important; }",
    );
    expect(theme).toContain(
      "html.xe-device-tv #screen-home .live-bottom-bar { top:668px!important; left:272px!important; width:1024px!important; }",
    );
    expect(controller).toContain(
      '!document.documentElement.classList.contains("xe-device-tv")&&(461===t',
    );
  });

  it("keeps search typing focused on keyboard and Volver only under the sidebar", () => {
    expect(theme).toContain(
      "html:not(.xe-mobile) #search-touch-back { display: none !important; }",
    );
    expect(controller).toContain("function ejecutarBusqueda(focusResults)");
    expect(controller).toContain("ejecutarBusqueda(!1)");
    expect(controller).toContain('var uBtn=n("div","kb-feedback kb-back focusable","← Volver")');
  });

  it("places Mi Espacio Volver above Historia and separates Global Playback Subtítulos from Idioma", () => {
    const hmAside = html.slice(html.indexOf('class="hm-sidebar"'), html.indexOf('id="hm-menu"'));
    expect(hmAside).toContain('id="hm-touch-back"');
    expect(theme).toContain("top: 494px;");
    expect(theme).toContain("html.xe-device-tv .sp-subtitle-h { top:490px !important; }");
    expect(controller).toContain('var hmBackBtn = r("hm-touch-back");');
    expect(controller).toContain("function bindPlaybackNav()");
  });

  it("wires D-pad navigation through #dps-sub-switch without double toggling and removes Notifications icon", () => {
    expect(controller).toContain("function bindDpsNavigation()");
    expect(controller).toContain("Di._hasDirectClick=!0;");
    expect(controller).toContain("pe&&pe.textTracks&&pe.textTracks.length");
    expect(controller).not.toContain("icon_notify_message.png");
  });
});


describe("Live artwork opacity/contain, series detail scaling, playback stability, and PC TV-parity", () => {
  const theme = readFileSync("public/app/styles/xe-theme.css", "utf8");
  const liveEngine = readFileSync("public/app/core/media/xe-live-engine.js", "utf8");
  const vodEngine = readFileSync("public/app/core/media/xe-vod-engine.js", "utf8");

  it("renders Live TV preview backdrop at contain scale and translucent without zoom clipping", () => {
    expect(theme).toContain("html.xe-device-tv .live-main .live-frame,\nhtml.xe-device-pc .live-main .live-frame");
    expect(theme).toContain("background-size: contain !important;");
    expect(theme).toContain("opacity: 0.42 !important;");
    expect(liveEngine).not.toContain("0,230,118");
  });

  it("scales series detail bottom so Quizás te guste posters and titles are not clipped", () => {
    expect(controller).toContain("var _xeCompactSeries=I(e)&&xeIsTvOrPc()");
    expect(theme).toContain("html.xe-device-pc .detail-grid.xe-rel-compact .d-name");
    expect(theme).toContain("display: block !important;");
    expect(theme).toContain("top: 582px !important;");
  });

  it("prevents double playback restarts and 1-second transient abort/HLS error flashes", () => {
    expect(controller).toContain("function xeVodKey(item,ep)");
    expect(controller).toContain("window.__vodLoadingKey=vodKey");
    expect(controller).toContain("function gt(e,t,skipAutoplay)");
    expect(controller).toContain("livePreviewKey=chKey");
    expect(vodEngine).toContain("var pendingStart=false;");
    expect(liveEngine).toContain("var aborted=s.stopped||playing!==s||(err&&err.name==='AbortError')");
    expect(liveEngine).toContain("if(s.hls && !s._hlsFatal){return;}");
  });

  it("brings full TV layout, icons, categories bar, and keyboard navigation to PC", () => {
    expect(controller).toContain("function xeIsTvOrPc()");
    expect(theme).toContain("html.xe-device-pc #screen-home .live-cats-drawer");
    expect(theme).toContain("html.xe-device-pc #screen-home .live-arrow-up");
    expect(theme).toContain("html.xe-device-pc #screen-player .player-episodes");
    expect(theme).toContain("html.xe-device-pc .dialog-playsettings-box");
    expect(theme).toContain("html:not(.xe-device-tv):not(.xe-device-pc) .live-cats-arrow { display: none !important; }");
  });
});
