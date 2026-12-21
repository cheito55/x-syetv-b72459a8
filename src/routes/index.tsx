import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { buildTvRedirectScript } from "@/lib/tv-redirect-script";

// Mismos patrones que usa public/app/core/shell/xe-bridge.js para detectar TV.
const TV_UA =
  /SMART-TV|SmartTV|Tizen|Maple|SmartHub|Web0S|webOS|NetCast|HbbTV|BRAVIA|SonyCEBrowser|SonyDTV|KDL-\d+|XBR-\d+|AFT[A-Z0-9]+|Fire\s?TV|FireTV|Google\s?TV|GoogleTV|Android\s?TV|AndroidTV|Chromecast|CrKey|Sabrina|Boreal|ADT-\d|VIDAA|Roku|AppleTV|PhilipsTV|NETTV|Opera TV|OMI\/|TV Safari|MIBOX|Mi\s?Box|Mi\s?TV|MiTV|Mi\s?Stick|MiStick|TV\s?Stick|TVStick|Aquaman|MDZ-\d+|TV\s?Box|TVBox|OTT\s?Box|SHIELD|Nexus Player|Leanback|WhaleTV|Vewd|Hisense|Skyworth|Changhong|MECOOL|Homatics|Beelink|Ugoos|Tanix|Zidoo|Minix|Vontar|X96\w*|H96\w*|HK1\w*|MXQ\w*|MX10\w*|TX[369]\w*|T95\w*|Onn[\s_-]*(?:4K|FHD|HD|TV|Box|Stick)|Realme.*(?:TV|Stick)|BrowseHere|Odin|Zeus|TV\s?Bro|TVBro|PuffinTV|JioPagesTV|\bTV\b/i;

function isTvDevice(): boolean {
  try {
    const m = /[?&]layout=(tv|pc|mobile|auto)\b/i.exec(window.location.search || "");
    if (m?.[1]?.toLowerCase() === "tv") return true;
    if (!m && window.localStorage.getItem("xuper.layout_mode") === "tv") return true;
  } catch {
    /* ignore */
  }
  const ua = navigator.userAgent || "";
  if (TV_UA.test(ua)) return true;
  const w = Math.max(window.innerWidth, window.screen?.width || 0);
  const h = Math.max(window.innerHeight, window.screen?.height || 0);
  const landscape = w >= h;
  const noTouch = navigator.maxTouchPoints === 0;
  // Navegadores en TV Box/Stick (Chrome, Samsung Internet, Firefox, Opera) suelen incluir "Mobile" en el UA pero no tienen pantalla táctil.
  if (/Android/i.test(ua) && noTouch && landscape) return true;
  if (/SamsungBrowser/i.test(ua) && /Linux/i.test(ua) && noTouch && landscape) return true;
  const isAndroidNonMobile = /Android/i.test(ua) && !/Android.*Mobile|Mobi/i.test(ua);
  if (isAndroidNonMobile && landscape && (window.innerWidth >= 960 || noTouch)) return true;
  // TV Bro y similares con User-Agent de escritorio: el UA se falsea, pero
  // navigator.platform / userAgentData siguen delatando un Android ARM.
  return isSpoofedAndroidTv(ua, noTouch, landscape);
}

function isSpoofedAndroidTv(ua: string, noTouch: boolean, landscape: boolean): boolean {
  try {
    if (!noTouch || !landscape) return false;
    if (/Macintosh|Mac OS X|CrOS|iPhone|iPad/i.test(ua)) return false;
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    if (/android/i.test(String(nav.userAgentData?.platform || ""))) return true;
    const armLinux = /Linux\s*(arm|aarch)/i.test(String(nav.platform || ""));
    if (!armLinux) return false;
    if (/Windows NT|Macintosh/i.test(ua)) return true;
    return !window.matchMedia?.("(any-pointer: fine)").matches;
  } catch {
    return false;
  }
}

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "X-SyEtv" },
      { name: "description", content: "TV en vivo, películas y series con reproductor integrado." },
      { property: "og:title", content: "X-SyEtv" },
      {
        property: "og:description",
        content: "TV en vivo, películas y series con reproductor integrado.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [{ children: buildTvRedirectScript(TV_UA.source) }],
    links: [
      { rel: "manifest", href: "/app/manifest.webmanifest" },
      {
        rel: "icon",
        type: "image/png",
        sizes: "192x192",
        href: "/app/pwa-icons/xsyetv-192.png?i=3",
      },
      {
        rel: "icon",
        type: "image/png",
        sizes: "512x512",
        href: "/app/pwa-icons/xsyetv-512.png?i=3",
      },
      { rel: "apple-touch-icon", sizes: "192x192", href: "/app/pwa-icons/xsyetv-192.png?i=3" },
    ],
  }),
  component: Index,
});

function Index() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // En TV Box / TV Stick el mando no puede "hacer clic" dentro del iframe, así que
    // las teclas del D-pad se quedaban en esta página y la app nunca las recibía.
    // En TV abrimos la app directamente, sin iframe.
    if (isTvDevice()) {
      window.location.replace("/app/index.html" + window.location.search + window.location.hash);
      return () => {};
    }

    // Alto exacto de la ventana en px. El navegador de algunas Samsung (Tizen) no entiende `dvh`
    // y el iframe quedaba chico; en móvil esto también evita que la barra del navegador tape el pie.
    const box = boxRef.current;
    const fitHeight = () => {
      if (box && window.innerHeight > 0) box.style.height = `${window.innerHeight}px`;
    };
    fitHeight();
    window.addEventListener("resize", fitHeight);
    window.addEventListener("orientationchange", fitHeight);

    const frame = frameRef.current;
    const setParentExoTransparent = (active: boolean) => {
      try {
        document.documentElement.classList.toggle("xe-exo-transparent", !!active);
        document.body.style.backgroundColor = active ? "transparent" : "";
        if (box) box.style.background = active ? "transparent" : "#070b14";
      } catch {
        /* ignore */
      }
    };
    // Para APK móvil/tablet que cargan "/" en lugar de "/app/index.html":
    // expone window.xeNativeBack() en el contenedor y lo reenvía al iframe,
    // y transparenta el contenedor cuando ExoPlayer nativo está activo.
    const winWithBack = window as Window & {
      xeNativeBack?: () => boolean;
      __xeSetParentExoTransparent?: (active: boolean) => void;
    };
    winWithBack.__xeSetParentExoTransparent = setParentExoTransparent;
    winWithBack.xeNativeBack = () => {
      try {
        const child = frame?.contentWindow as
          (Window & { xeNativeBack?: () => boolean }) | null | undefined;
        if (child && typeof child.xeNativeBack === "function") {
          return child.xeNativeBack();
        }
      } catch {
        /* sin acceso al iframe */
      }
      return false;
    };
    const onMessage = (ev: MessageEvent) => {
      const data = ev?.data as { type?: string; active?: boolean } | null | undefined;
      if (data && data.type === "xe-exo-transparent") {
        setParentExoTransparent(!!data.active);
      }
    };
    window.addEventListener("message", onMessage);
    const focusApp = () => {
      try {
        frame?.focus();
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
      const target =
        doc.activeElement && doc.activeElement !== doc.body ? doc.activeElement : doc.body || doc;
      if (!target.dispatchEvent(copy)) ev.preventDefault();
    };

    const onVisibility = () => {
      if (!document.hidden) focusApp();
    };

    frame?.addEventListener("load", focusApp);
    window.addEventListener("focus", focusApp);
    window.addEventListener("pointerdown", focusApp, true);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("keydown", forwardKey, true);
    window.addEventListener("keyup", forwardKey, true);
    focusApp();

    return () => {
      if (winWithBack.xeNativeBack) delete winWithBack.xeNativeBack;
      if (winWithBack.__xeSetParentExoTransparent) delete winWithBack.__xeSetParentExoTransparent;
      setParentExoTransparent(false);
      window.removeEventListener("message", onMessage);
      window.removeEventListener("resize", fitHeight);
      window.removeEventListener("orientationchange", fitHeight);
      frame?.removeEventListener("load", focusApp);
      window.removeEventListener("focus", focusApp);
      window.removeEventListener("pointerdown", focusApp, true);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("keydown", forwardKey, true);
      window.removeEventListener("keyup", forwardKey, true);
    };
  }, []);

  return (
    // Estilos en línea (sin clases de Tailwind): los navegadores de TV viejos no entienden
    // `h-dvh` / `inset-x-0` y dejaban el iframe chico.
    <div
      ref={boxRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        boxSizing: "border-box",
        background: "#070b14",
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
        style={{ display: "block", width: "100%", height: "100%", border: 0 }}
      />
    </div>
  );
}
