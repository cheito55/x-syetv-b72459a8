import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

// Mismos patrones que usa public/app/core/shell/xe-bridge.js para detectar TV.
const TV_UA =
  /SMART-TV|SmartTV|Tizen|Web0S|webOS|NetCast|HbbTV|BRAVIA|AFT[A-Z]|GoogleTV|Android ?TV|CrKey|VIDAA|Roku|AppleTV|PhilipsTV|NETTV|Opera TV|OMI\/|TV Safari|MIBOX|Mi\s?TV|TV ?Box|TVBox|SHIELD|Nexus Player|Leanback|WhaleTV|Vewd|Hisense|Skyworth|Changhong/i;

function isTvDevice(): boolean {
  const ua = navigator.userAgent || "";
  if (TV_UA.test(ua)) return true;
  const isAndroidNonMobile = /Android/i.test(ua) && !/Android.*Mobile|Mobi/i.test(ua);
  return isAndroidNonMobile && window.innerWidth >= 960 && window.innerWidth > window.innerHeight;
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "X-SyEtv" },
      { name: "description", content: "TV en vivo, películas y series con reproductor integrado." },
      { property: "og:title", content: "X-SyEtv" },
      { property: "og:description", content: "TV en vivo, películas y series con reproductor integrado." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    // En TV Box / TV Stick el mando no puede "hacer clic" dentro del iframe, así que
    // las teclas del D-pad se quedaban en esta página y la app nunca las recibía.
    // En TV abrimos la app directamente, sin iframe.
    if (isTvDevice()) {
      window.location.replace("/app/index.html" + window.location.search);
      return () => {};
    }

    const frame = frameRef.current;
    const focusApp = () => {
      try {
        frame?.contentWindow?.focus();
      } catch {
        /* sin acceso al iframe */
      }
    };

    // Respaldo para equipos no detectados: si una tecla llega a esta página,
    // le damos el foco a la app y le reenviamos la misma tecla.
    const forwardKey = (ev: KeyboardEvent) => {
      const win = frame?.contentWindow as (Window & typeof globalThis) | null | undefined;
      const doc = frame?.contentDocument;
      if (!win || !doc) return;
      const KeyEvt = win.KeyboardEvent || KeyboardEvent;
      const copy = new KeyEvt(ev.type, {
        key: ev.key,
        code: ev.code,
        location: ev.location,
        repeat: ev.repeat,
        altKey: ev.altKey,
        ctrlKey: ev.ctrlKey,
        shiftKey: ev.shiftKey,
        metaKey: ev.metaKey,
        bubbles: true,
        cancelable: true,
      });
      // La app lee keyCode/which (mandos Android: 19-23, 4; webOS 461; Tizen 10009).
      Object.defineProperty(copy, "keyCode", { get: () => ev.keyCode });
      Object.defineProperty(copy, "which", { get: () => ev.which || ev.keyCode });
      focusApp();
      const target = doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : doc;
      if (!target.dispatchEvent(copy)) ev.preventDefault();
    };

    frame?.addEventListener("load", focusApp);
    window.addEventListener("keydown", forwardKey);
    window.addEventListener("keyup", forwardKey);
    focusApp();
    return () => {
      frame?.removeEventListener("load", focusApp);
      window.removeEventListener("keydown", forwardKey);
      window.removeEventListener("keyup", forwardKey);
    };
  }, []);

  return (
    <div
      className="fixed inset-x-0 top-0 h-dvh w-full bg-foreground"
      style={{
        paddingTop: "env(safe-area-inset-top, 0px)",
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
        paddingLeft: "env(safe-area-inset-left, 0px)",
        paddingRight: "env(safe-area-inset-right, 0px)",
      }}
    >
      <iframe
        ref={frameRef}
        src="/app/index.html"
        title="X-SyEtv"
        allow="autoplay; fullscreen; encrypted-media"
        allowFullScreen
        tabIndex={0}
        className="block h-full w-full border-0"
      />
    </div>
  );
}
