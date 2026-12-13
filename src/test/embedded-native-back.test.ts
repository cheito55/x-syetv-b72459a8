import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const controller = readFileSync("public/app/core/shell/xe-controller.js", "utf8");

describe("Botón Atrás dentro de una APK (WebView)", () => {
  const exitSrc = controller.slice(
    controller.indexOf("function exitApp(){"),
    controller.indexOf("function je(force){"),
  );
  const hookSrc = controller.slice(
    controller.indexOf("window.xeNativeBack=function(){"),
    controller.indexOf("function installTvBackGuard(){"),
  );

  const build = (je: (win: Record<string, unknown>, exitApp: () => void) => void) => {
    const win: Record<string, unknown> = {};
    let leaveCalls = 0;
    win["__xeLeaveApp"] = () => {
      leaveCalls++;
    };
    const factory = new Function(
      "window",
      "jeImpl",
      `var je=function(f){jeImpl(window,exitApp)};${exitSrc}${hookSrc};return window.xeNativeBack;`,
    );
    const fn = factory(win, je) as () => boolean;
    return { fn, win, leaves: () => leaveCalls };
  };

  it("expone window.xeNativeBack para que la APK la llame", () => {
    expect(controller).toContain("window.xeNativeBack=function(){");
  });

  it("devuelve true cuando la app resolvió el Atrás (volvió de pantalla, cerró un menú o avisó)", () => {
    const { fn, win } = build(() => {});
    expect(fn()).toBe(true);
    expect(win["__xeNativeBackActive"]).toBe(false);
  });

  it("devuelve false cuando la app pide salir (2.º Atrás en el inicio) y no toca el historial", () => {
    const { fn, leaves } = build((_w, exitApp) => exitApp());
    expect(fn()).toBe(false);
    expect(leaves()).toBe(0); // no se usa history.go(-2): la APK cierra la Activity
  });

  it("fuera de la APK exitApp sigue igual (Tizen, webOS, salida por historial)", () => {
    const win: Record<string, unknown> = {};
    let leaves = 0;
    win["__xeLeaveApp"] = () => leaves++;
    new Function("window", `${exitSrc}; exitApp();`)(win);
    expect(leaves).toBe(1);
  });
});

describe("Soporte Tizen WGT (tizenhwkey + tecla Exit)", () => {
  const bridge = readFileSync("public/app/core/shell/xe-bridge.js", "utf8");
  const avPlay = readFileSync("public/app/core/media/xe-tizen-av.js", "utf8");

  it("registra Exit en tizen.tvinputdevice.registerKey", () => {
    expect(bridge).toContain("'MediaStop', 'Exit'");
  });

  it("escucha tizenhwkey en el controlador y en AVPlay con protección anti-doble disparo", () => {
    expect(controller).toContain('window.addEventListener("tizenhwkey",_onTizenHwKey,!1)');
    expect(controller).toContain("__xeLastTizenHwBackTs");
    expect(avPlay).toContain("window.addEventListener('tizenhwkey',tizenHwKey,true)");
    expect(avPlay).toContain("__xeLastTizenHwBackTs");
  });
});
