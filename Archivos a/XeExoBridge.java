package com.xsyetv.exoplayer;

import android.app.Activity;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONObject;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Interfaz @JavascriptInterface expuesta como window.XeAndroidExo en el WebView.
 * Permite a la webapp control completo sobre ExoPlayer (Media3), descargas binarias
 * directas (IDXG sin pasar por el Worker), pre-calentamiento de CDN y sesiones VOD
 * precargadas sin viajes redondos a JS por cada segmento.
 */
public final class XeExoBridge {
    private static final class PendingRequest {
        final CountDownLatch latch = new CountDownLatch(1);
        volatile String payload;
    }

    private final Activity activity;
    private final WebView webView;
    private final XeExoPlayerHost host;
    private final XeLocalHlsServer server;
    private final AtomicInteger seq = new AtomicInteger(1);
    private final Map<Integer, PendingRequest> pending = new ConcurrentHashMap<>();

    public XeExoBridge(Activity activity, WebView webView, XeExoPlayerHost host) {
        this.activity = activity;
        this.webView = webView;
        this.host = host;
        this.server = new XeLocalHlsServer(this);
        try {
            this.server.start();
        } catch (Exception ignored) {}
    }

    public XeLocalHlsServer getServer() {
        return server;
    }

    public void destroy() {
        for (PendingRequest req : pending.values()) {
            req.latch.countDown();
        }
        pending.clear();
        server.stop();
    }

    @JavascriptInterface
    public boolean isAvailable() {
        return true;
    }

    @JavascriptInterface
    public String getVersion() {
        return "1.1.0-media3";
    }

    @JavascriptInterface
    public String getProxyBase() {
        return server.getBaseUrl();
    }

    @JavascriptInterface
    public void registerVodPlaylist(String sid, String m3u8) {
        server.registerVodPlaylist(sid, m3u8);
    }

    @JavascriptInterface
    public void registerVodSession(String sid, String configJson) {
        server.registerVodSession(sid, configJson);
    }

    @JavascriptInterface
    public void warmUrl(String url, String headersJson) {
        server.warmUrlAsync(url, headersJson);
    }

    @JavascriptInterface
    public void fetchBinaryAsync(int reqId, String url, String headersJson) {
        server.fetchBinaryAsync(reqId, url, headersJson);
    }

    @JavascriptInterface
    public void registerLiveSession(String sid) {
        server.registerLiveSession(sid);
    }

    @JavascriptInterface
    public void registerLiveSessionWithConfig(String sid, String configJson) {
        server.registerLiveSession(sid, configJson);
    }

    @JavascriptInterface
    public void clearSession(String sid) {
        server.clearSession(sid);
    }

    @JavascriptInterface
    public void openMedia(String configJson) {
        host.openMediaJson(configJson);
    }

    @JavascriptInterface
    public void play() {
        host.play();
    }

    @JavascriptInterface
    public void pause() {
        host.pause();
    }

    @JavascriptInterface
    public void seekTo(double positionMs) {
        host.seekTo((long) positionMs);
    }

    @JavascriptInterface
    public void stop() {
        server.clearAllSessions();
        host.stop();
    }

    @JavascriptInterface
    public void setVolume(double volume) {
        host.setVolume((float) volume);
    }

    @JavascriptInterface
    public boolean supportsVodStream() {
        return true;
    }

    @JavascriptInterface
    public void setAudioBoost(String level) {
        host.setAudioBoost(level);
    }

    @JavascriptInterface
    public void setResizeMode(String mode) {
        host.setResizeMode(mode);
    }

    @JavascriptInterface
    public void selectAudioTrack(int trackIndex, String langCode) {
        host.selectAudioTrack(trackIndex, langCode);
    }

    @JavascriptInterface
    public void selectTextTrack(int trackIndex) {
        host.selectTextTrack(trackIndex);
    }

    @JavascriptInterface
    public void setVideoBounds(double xCss, double yCss, double wCss, double hCss, double viewportW, double viewportH, boolean fullscreen, boolean visible) {
        host.setVideoBounds(xCss, yCss, wCss, hCss, viewportW, viewportH, fullscreen, visible);
    }

    @JavascriptInterface
    public void setLandscapeMode(boolean landscape) {
        host.setLandscapeMode(landscape);
    }

    @JavascriptInterface
    public void resolveRequest(int reqId, String jsonPayload) {
        PendingRequest req = pending.remove(reqId);
        if (req != null) {
            req.payload = jsonPayload;
            req.latch.countDown();
        }
    }

    public JSONObject requestVodSegmentSync(String sid, int segIdx, String failedHost) {
        return invokeJsAndWait("vodSeg", sid, String.valueOf(segIdx), failedHost != null ? failedHost : "");
    }

    public JSONObject requestLiveSync(String sid, String action, String arg, String failedHost) {
        return invokeJsAndWait("live_" + action, sid, arg != null ? arg : "", failedHost != null ? failedHost : "");
    }

    public void emitBinaryCallback(int reqId, String base64Payload, String errorMsg, int statusCode) {
        final String js = buildDispatchJs("__xeExoBinaryCallback",
                reqId + "," +
                JSONObject.quote(base64Payload != null ? base64Payload : "") + "," +
                JSONObject.quote(errorMsg != null ? errorMsg : "") + "," +
                statusCode);
        activity.runOnUiThread(() -> {
            try {
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {}
        });
    }

    private JSONObject invokeJsAndWait(String type, String sid, String arg, String failedHost) {
        final int reqId = seq.getAndIncrement();
        PendingRequest req = new PendingRequest();
        pending.put(reqId, req);

        final String jsCall = buildDispatchJs("__xeExoBridgeCall",
                reqId + "," +
                JSONObject.quote(type) + "," +
                JSONObject.quote(sid) + "," +
                JSONObject.quote(arg) + "," +
                JSONObject.quote(failedHost));

        activity.runOnUiThread(() -> {
            try {
                webView.evaluateJavascript(jsCall, null);
            } catch (Throwable t) {
                PendingRequest removed = pending.remove(reqId);
                if (removed != null) removed.latch.countDown();
            }
        });

        try {
            if (!req.latch.await(15, TimeUnit.SECONDS)) {
                pending.remove(reqId);
                return null;
            }
            if (req.payload == null || req.payload.isEmpty()) return null;
            return new JSONObject(req.payload);
        } catch (Exception e) {
            pending.remove(reqId);
            return null;
        }
    }

    /**
     * Genera el JS que invoca window[fn](args) en el documento correcto.
     * En móvil la webapp corre dentro de un iframe (/app/index.html) y las funciones
     * __xeExo* las define xe-exo-player.js en ese iframe, no en la ventana principal.
     * Orden: iframes (si tienen la función) -> ventana principal (modo TV sin iframe).
     */
    private static String buildDispatchJs(String fn, String argsCsv) {
        return "(function(){var n=" + JSONObject.quote(fn) + ";var a=[" + argsCsv + "];" +
                "try{var fr=document.querySelectorAll('iframe');" +
                "for(var i=0;i<fr.length;i++){var c=null;try{c=fr[i].contentWindow}catch(e){}" +
                "if(c&&typeof c[n]==='function'){c[n].apply(c,a);return true}}}catch(e){}" +
                "if(typeof window[n]==='function'){window[n].apply(window,a);return true}" +
                "return false})();";
    }

    public void setWebViewTransparency(final boolean active) {
        final String js = "(function(){" +
                "var css='html.xe-exo-java-on,html.xe-exo-java-on body,html.xe-exo-java-on #app," +
                "html.xe-exo-java-on:not(.xe-mobile) #screen-detail,html.xe-exo-java-on:not(.xe-mobile) #screen-detail .detail-player," +
                "html.xe-exo-java-on.xe-is-live-tab:not(.xe-player-open) #screen-home," +
                "html.xe-exo-java-on.xe-is-live-tab:not(.xe-player-open) .home-pages," +
                "html.xe-exo-java-on.xe-is-live-tab:not(.xe-player-open) .home-page.is-current," +
                "html.xe-exo-java-on.xe-is-live-tab:not(.xe-player-open) .live-main," +
                "html.xe-exo-java-on #screen-player,html.xe-exo-java-on #screen-player.is-active," +
                "html.xe-exo-java-on #screen-player:not(.is-mini),html.xe-exo-java-on #screen-player.is-mini," +
                "html.xe-exo-java-on.xe-mobile #screen-player.is-mini,html.xe-exo-java-on.xe-mobile #screen-player.is-mini .player-stage," +
                "html.xe-exo-java-on #screen-player .player-stage,html.xe-exo-java-on #player-stage{" +
                "background:transparent!important;background-color:transparent!important;}" +
                "html.xe-exo-java-on.xe-is-live-tab:not(.xe-player-open) .home-atmosphere-art," +
                "html.xe-exo-java-on.xe-is-live-tab:not(.xe-player-open) .live-main .live-preview-video," +
                "html.xe-exo-java-on #screen-player .player-frame,html.xe-exo-java-on #player-video{" +
                "opacity:0!important;visibility:hidden!important;background:transparent!important;pointer-events:none!important;}';" +
                "function applyDoc(doc,isTop){if(!doc||!doc.documentElement)return;" +
                "var id='xe-exo-java-style';var st=doc.getElementById(id);" +
                "if(" + (active ? "true" : "false") + "){" +
                "if(!st&&doc.head){st=doc.createElement('style');st.id=id;st.textContent=css;doc.head.appendChild(st);}" +
                "doc.documentElement.classList.add('xe-exo-java-on');" +
                "if(isTop&&doc.body){doc.body.style.setProperty('background','transparent','important');" +
                "var divs=doc.body.children;for(var i=0;i<divs.length;i++){if(divs[i]&&divs[i].querySelector&&divs[i].querySelector('iframe')){divs[i].style.setProperty('background','transparent','important');}}}" +
                "}else{" +
                "doc.documentElement.classList.remove('xe-exo-java-on');" +
                "if(isTop&&doc.body){doc.body.style.removeProperty('background');" +
                "var divs2=doc.body.children;for(var j=0;j<divs2.length;j++){if(divs2[j]&&divs2[j].querySelector&&divs2[j].querySelector('iframe')){divs2[j].style.setProperty('background','#070b14');}}}" +
                "}}" +
                "try{applyDoc(document,true);}catch(e){}" +
                "try{var fr=document.querySelectorAll('iframe');for(var k=0;k<fr.length;k++){" +
                "try{applyDoc(fr[k].contentDocument,false);}catch(e2){}" +
                "try{if(fr[k].contentWindow&&fr[k].contentWindow.postMessage){fr[k].contentWindow.postMessage({type:'xe-exo-transparent',active:" + (active ? "true" : "false") + "},'*');}}catch(e4){}" +
                "}}catch(e3){}" +
                "})();";
        activity.runOnUiThread(() -> {
            try {
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {}
        });
    }

    public void emitEvent(String eventName, JSONObject data) {
        final String payload = (data != null ? data.toString() : "{}");
        final String js = buildDispatchJs("__xeExoNativeEvent",
                JSONObject.quote(eventName) + "," + payload);
        activity.runOnUiThread(() -> {
            try {
                webView.evaluateJavascript(js, null);
            } catch (Throwable ignored) {}
        });
    }
}
