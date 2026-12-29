/* X-SyEtv - Centralized Cloudflare Relay Helper (Tizen 3.0 - 10.0 ES5) */
(function (root) {
  "use strict";
  var isNode = typeof require === "function";
  var cfg = isNode ? require("./xe-env.js") : (root.XuperConfig || {});
  var _clockOffsetMs = 0;
  var _portalBlocked = false;
  var _blockedImgHosts = Object.create(null);
  _blockedImgHosts["dio3ka.lpsyujwj.xyz"] = true;
  _blockedImgHosts["static.wikia.nocookie.net"] = true;
  var _blockedStreamHosts = Object.create(null);

  function extractHost(rawUrl) {
    var m = /^https?:\/\/([^\/:?#]+)/i.exec(String(rawUrl || ""));
    return m ? m[1].toLowerCase() : "";
  }

  var BLOCK_TTL_MS = 20 * 60 * 1000;
  function readBlockedStore(key) {
    try {
      if (typeof localStorage === "undefined") return null;
      var raw = localStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_) { return null; }
  }
  function writeBlockedStore(key, val) {
    try {
      if (typeof localStorage !== "undefined") localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function isPortalBlocked() {
    if (_portalBlocked) return true;
    var rec = readBlockedStore("xuper.portal_blocked");
    if (rec && rec.ts && (Date.now() - Number(rec.ts)) < BLOCK_TTL_MS) {
      _portalBlocked = true;
      return true;
    }
    return false;
  }
  function markPortalBlocked() {
    _portalBlocked = true;
    writeBlockedStore("xuper.portal_blocked", { ts: Date.now() });
  }

  function isImgHostBlocked(rawUrl) {
    var h = extractHost(rawUrl);
    if (!h) return false;
    if (_blockedImgHosts[h]) return true;
    var map = readBlockedStore("xuper.img_blocked_hosts");
    if (map && map[h] && (Date.now() - Number(map[h])) < BLOCK_TTL_MS) {
      _blockedImgHosts[h] = true;
      return true;
    }
    return false;
  }
  function markImgHostBlocked(rawUrl) {
    var h = extractHost(rawUrl);
    if (!h) return;
    _blockedImgHosts[h] = true;
    var map = readBlockedStore("xuper.img_blocked_hosts") || {};
    var now = Date.now(), cleaned = {}, k;
    for (k in map) {
      if (Object.prototype.hasOwnProperty.call(map, k) && (now - Number(map[k])) < BLOCK_TTL_MS) cleaned[k] = map[k];
    }
    cleaned[h] = now;
    writeBlockedStore("xuper.img_blocked_hosts", cleaned);
  }

  function isStreamHostBlocked(rawUrl) {
    var h = extractHost(rawUrl);
    if (!h) return false;
    if (h === "cvattv.com.ar" || /\.cvattv\.com\.ar$/i.test(h)) return false;
    if (_blockedStreamHosts[h]) return true;
    var map = readBlockedStore("xuper.stream_blocked_hosts");
    if (map && map[h] && (Date.now() - Number(map[h])) < BLOCK_TTL_MS) {
      _blockedStreamHosts[h] = true;
      return true;
    }
    return false;
  }
  function markStreamHostBlocked(rawUrl) {
    var h = extractHost(rawUrl);
    if (!h) return;
    if (h === "cvattv.com.ar" || /\.cvattv\.com\.ar$/i.test(h)) return;
    _blockedStreamHosts[h] = true;
    var map = readBlockedStore("xuper.stream_blocked_hosts") || {};
    var now = Date.now(), cleaned = {}, k;
    for (k in map) {
      if (Object.prototype.hasOwnProperty.call(map, k) && (now - Number(map[k])) < BLOCK_TTL_MS) cleaned[k] = map[k];
    }
    cleaned[h] = now;
    writeBlockedStore("xuper.stream_blocked_hosts", cleaned);
  }

  function md5Hex(input) {
    if (isNode) {
      return require("crypto").createHash("md5").update(String(input)).digest("hex");
    }
    if (root.CryptoJS && root.CryptoJS.MD5) {
      return root.CryptoJS.MD5(String(input)).toString();
    }
    return "";
  }

  function trimSlash(u) {
    return String(u || "").replace(/\/+$/, "");
  }

  function setMediaCors(el, url) {
    if (!el || !el.setAttribute) return;
    var base = relayBase();
    if (base && String(url || "").indexOf(base + "/") === 0) el.setAttribute("crossorigin", "anonymous");
    else el.removeAttribute("crossorigin");
  }

  function relayBase() {
    if (!cfg || cfg.RELAY_ENABLED === false) return "";
    var raw = trimSlash(cfg.RELAY_URL || "");
    if (!raw || !/^https?:\/\//i.test(raw)) return "";
    if (typeof cfg.isTrustedRelayUrl === "function" && !cfg.isTrustedRelayUrl(raw)) return "";
    return raw;
  }

  // El navegador nunca contiene ni calcula firmas: RELAY_SALT permanece en Cloudflare.
  // El Worker valida Origin/Referer y firma los recursos hijos de los manifiestos HLS.

  function isLocalOrRelay(rawUrl) {
    var s = String(rawUrl || "");
    if (!/^https?:\/\//i.test(s)) return true;
    var base = relayBase();
    if (base && s.indexOf(base) === 0) return true;
    return /^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:|\/|$)/i.test(s);
  }


  function parseHostAndPath(rawUrl) {
    var m = /^https?:\/\/([^\/?#]+)(\/[^?#]*)?(\?[^#]*)?/i.exec(String(rawUrl || ""));
    if (!m) return null;
    return {
      host: m[1].split(":")[0],
      authority: m[1],
      path: m[2] || "/",
      search: m[3] || ""
    };
  }

  function cleanClientHeaders(hdrs) {
    var out = {};
    if (!hdrs) return out;
    var k;
    for (k in hdrs) {
      if (!Object.prototype.hasOwnProperty.call(hdrs, k)) continue;
      if (/^(user-agent|connection|accept-encoding|host|content-length)$/i.test(k)) continue;
      out[k] = hdrs[k];
    }
    return out;
  }

  function getHeaderCI(hdrs, target) {
    if (!hdrs) return "";
    var low = String(target || "").toLowerCase();
    var k;
    for (k in hdrs) {
      if (Object.prototype.hasOwnProperty.call(hdrs, k) && String(k).toLowerCase() === low) {
        return hdrs[k] == null ? "" : String(hdrs[k]);
      }
    }
    return "";
  }

  function appendProxyHeaderParams(baseUrl, req) {
    if (!req) return baseUrl;
    var out = String(baseUrl || "");
    var hdrs = req.headers || null;
    var ref = req.referer || getHeaderCI(hdrs, "referer");
    var org = req.origin || getHeaderCI(hdrs, "origin");
    var ua = req.userAgent || getHeaderCI(hdrs, "user-agent");
    if (ref && /^https?:\/\//i.test(ref) && out.indexOf("&h_ref=") === -1 && out.indexOf("?h_ref=") === -1) {
      out += (out.indexOf("?") === -1 ? "?" : "&") + "h_ref=" + encodeURIComponent(ref);
    }
    if (org && /^https?:\/\//i.test(org) && out.indexOf("&h_org=") === -1 && out.indexOf("?h_org=") === -1) {
      out += (out.indexOf("?") === -1 ? "?" : "&") + "h_org=" + encodeURIComponent(org);
    }
    if (ua && !/[^\x20-\x7e]/.test(ua) && out.indexOf("&h_ua=") === -1 && out.indexOf("?h_ua=") === -1) {
      out += (out.indexOf("?") === -1 ? "?" : "&") + "h_ua=" + encodeURIComponent(ua);
    }
    return out;
  }

  function syncClockFromHeaders(headers) {
    if (!headers || typeof headers.get !== "function") return;
    var st = headers.get("x-server-time") || headers.get("X-Server-Time");
    if (!st) return;
    var serverMs = Number(st);
    if (!isFinite(serverMs) || serverMs < 1500000000000) return;
    var diff = serverMs - Date.now();
    if (Math.abs(diff) > 10000) {
      _clockOffsetMs = diff;
    } else if (Math.abs(_clockOffsetMs) > 0 && Math.abs(diff) <= 5000) {
      _clockOffsetMs = 0;
    }
  }

  function syncClock(fetchFn) {
    var base = relayBase();
    if (!base || typeof fetchFn !== "function") return Promise.resolve(false);
    return fetchFn(base + "/time", { method: "GET", cache: "no-store" }).then(function (res) {
      syncClockFromHeaders(res && res.headers);
      if (res && typeof res.text === "function") {
        return res.text().then(function (txt) {
          try {
            var j = JSON.parse(txt);
            if (j && j.serverTime) {
              var s = Number(j.serverTime);
              if (isFinite(s) && s > 1500000000000) _clockOffsetMs = s - Date.now();
            }
          } catch (_) {}
          return true;
        });
      }
      return true;
    }).catch(function () { return false; });
  }

  function wrapPortalRequest(targetUrl, opts, device) {
    opts = opts || {};
    var base = relayBase();
    var p = parseHostAndPath(targetUrl);
    if (!base || !p) {
      return { url: targetUrl, options: opts, relayed: false };
    }
    var merged = cleanClientHeaders(opts.headers);
    merged["X-Target-Host"] = p.host;

    var nextOpts = {};
    for (var k in opts) {
      if (Object.prototype.hasOwnProperty.call(opts, k)) nextOpts[k] = opts[k];
    }
    nextOpts.headers = merged;
    return {
      url: base + p.path + p.search,
      options: nextOpts,
      relayed: true
    };
  }

  function wrapMediaRequest(req, kind, device) {
    if (!req || !req.url) return req;
    var base = relayBase();
    if (!base || isLocalOrRelay(req.url)) return req;
    var p = parseHostAndPath(req.url);
    if (!p) return req;
    var route = kind === "sub" ? "/sub" : "/stream";
    var merged = cleanClientHeaders(req.headers);
    var url = appendProxyHeaderParams(base + route + "?url=" + encodeURIComponent(req.url), req);
    return {
      url: url,
      headers: merged,
      relayed: true
    };
  }

  function wrapSubtitleUrl(rawUrl, device) {
    var base = relayBase();
    if (!base || !rawUrl || isLocalOrRelay(rawUrl)) return rawUrl;
    var p = parseHostAndPath(rawUrl);
    if (!p) return rawUrl;
    return base + "/sub?url=" + encodeURIComponent(rawUrl);
  }

  function imageUrl(rawUrl, label) {
    var base = relayBase();
    if (!base || !rawUrl || isLocalOrRelay(rawUrl)) return rawUrl;
    var k = md5Hex("x-syetv-img:" + rawUrl).slice(0, 16);
    if (!k) return rawUrl;
    var u = base + "/img?url=" + encodeURIComponent(rawUrl) + "&k=" + k;
    if (label) u += "&label=" + encodeURIComponent(String(label));
    return u;
  }

  function donateSession(fetchFn, device) {
    if (typeof fetchFn !== "function" || !device || !device.sn || !device.userId || !device.userToken) {
      return Promise.resolve(false);
    }
    var base = relayBase();
    var payloadStr = JSON.stringify({
      sn: device.sn,
      snToken: device.snToken || "",
      drmId: device.drmId || "",
      userId: device.userId,
      userToken: device.userToken
    });
    var tasks = [];
    if (base) {
      var hdrs = { "Content-Type": "application/json; charset=utf-8" };
      tasks.push(
        fetchFn(base + "/session/donate", {
          method: "POST",
          headers: hdrs,
          body: payloadStr
        }).then(function (res) {
          syncClockFromHeaders(res && res.headers);
          return !!(res && res.ok);
        }).catch(function () { return false; })
      );
    }
    if (!tasks.length) return Promise.resolve(false);
    return Promise.all(tasks).then(function (results) {
      return results.some(Boolean);
    }).catch(function () { return false; });
  }

  function fetchFallbackSession(fetchFn, device, options) {
    options = options || {};
    var base = relayBase();
    if (!base || typeof fetchFn !== "function") return Promise.resolve(null);
    var qs = [];
    if (options.exclude) qs.push("exclude=" + encodeURIComponent(options.exclude));
    if (options.rotate) qs.push("rotate=1");
    var query = qs.length ? "?" + qs.join("&") : "";
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var ensureTimeoutMs = (options.exclude || options.rotate) ? 28000 : 20000;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ensureTimeoutMs) : null;
    var fetchOptions = {
      method: "GET",
      cache: "no-store",
      headers: {}
    };
    if (ctrl) fetchOptions.signal = ctrl.signal;
    return fetchFn(base + "/session/ensure" + query, fetchOptions).then(function (res) {
      syncClockFromHeaders(res && res.headers);
      if (!res || !res.ok) return null;
      return res.text().then(function (txt) {
        try {
          var j = JSON.parse(txt);
          var session = j && j.session;
          if (!(j && j.ok && session && session.userId && session.userToken)) return null; /* si el Worker no pudo renovar y devuelve la misma sesión, decide ensureSession (xe-net.js) */
           session.ts = Number(session.ts || j.ts || 0) || Date.now();
           return session;
        } catch (_) { return null; }
      });
    }).catch(function () { return null; }).then(function (session) {
      if (timer) clearTimeout(timer);
      return session;
    });
  }

  // Native HLS and the standard hls.js loader cannot attach relay headers.
  // Sign the manifest URL instead; the Worker rewrites its child resources.
  function streamUrl(req, device) {
    if (!req || !req.url) return "";
    /* v133: tok_ de cvattv atado a la IP de la TV; nunca envolver en /stream */
    if (/\/tok_/i.test(String(req.url)) && /cvattv\.com\.ar/i.test(String(req.url))) return req.url;
    var base = relayBase(), p = parseHostAndPath(req.url);
    if (!base || !p || isLocalOrRelay(req.url)) return req.url;
    return appendProxyHeaderParams(base + "/stream?url=" + encodeURIComponent(req.url), req);
  }

  function transcodeBase() {
    var url = trimSlash(cfg && cfg.TRANSCODER_URL || "");
    return /^https:\/\//i.test(url) ? url : "";
  }
  function requireMediaResponse(response) {
    var type = response && response.headers && response.headers.get("content-type") || "";
    var isUpHtml = Boolean(response && response.headers && response.headers.get("X-Upstream-Html") === "1");
    if (/text\/html/i.test(type) || isUpHtml) {
      var err = new Error("El servidor devolvió una página web en lugar de vídeo.");
      err.status = (response && Number(response.status)) || 502;
      err.upstreamHtml = true;
      throw err;
    }
    return response;
  }
  function transcodeRequest(fetchFn, path, options) {
    var base = transcodeBase();
    if (!base) return Promise.reject(new Error("Este vídeo requiere HEVC compatible o un servicio de conversión configurado."));
    return fetchFn(base + path, options).then(requireMediaResponse);
  }
  function attachHls(video, hls) {
    if (!video) return;
    destroyHls(video);
    video._hls = video._hlsInstance = hls;
  }
  function destroyHls(video) {
    if (!video) return;
    var first = video._hls, second = video._hlsInstance;
    video._hls = video._hlsInstance = null;
    if (first) try { first.destroy(); } catch (_) {}
    if (second && second !== first) try { second.destroy(); } catch (_) {}
  }
  function mediaError(status) {
    var err = new Error("El servidor multimedia rechazó la solicitud (HTTP " + status + ").");
    err.status = status;
    return err;
  }

  function isExpiredMedia(error) {
    if (!error) return false;
    var status = Number(error.status || error.code || (error.response && error.response.code) || (error.networkDetails && error.networkDetails.status));
    if (status === 401 || status === 403 || status === 410) return true;
    if (error.upstreamHtml) return true;
    var msg = String(error.message || "");
    if (/p[aá]gina web en lugar de v[ií]deo|X-Upstream-Html/i.test(msg)) return true;
    if (error.networkDetails && typeof error.networkDetails.getResponseHeader === "function") {
      try {
        if (error.networkDetails.getResponseHeader("X-Upstream-Html") === "1") return true;
      } catch (_) {}
    }
    return false;
  }

  function recoverHls(state, hls, error, renew, fail) {
    if (!error || !error.fatal) return;
    var now = Date.now();
    var recovery = state._hlsRecovery || (state._hlsRecovery = {
      auth: 0, authWinTs: 0, authTs: 0,
      network: 0, netWinTs: 0,
      media: 0, mediaWinTs: 0,
      pending: false, renewed: false, renewTs: 0
    });
    if (recovery.pending) return;
    if (!recovery.authWinTs || (now - recovery.authWinTs) >= 25000) {
      recovery.auth = 0;
      recovery.authWinTs = now;
    }
    if (!recovery.netWinTs || (now - recovery.netWinTs) >= 60000) {
      recovery.network = 0;
      recovery.netWinTs = now;
    }
    if (!recovery.mediaWinTs || (now - recovery.mediaWinTs) >= 60000) {
      recovery.media = 0;
      recovery.mediaWinTs = now;
    }
    if (error.type === "networkError") {
      if (isExpiredMedia(error)) {
        if (recovery.auth >= 1) return fail(mediaError(Number(error.response && error.response.code || error.status || error.code || 403)));
        recovery.auth++;
        recovery.authTs = now;
        recovery.renewed = true;
        recovery.renewTs = now;
        recovery.pending = true;
        hls.stopLoad();
        return Promise.resolve().then(renew).then(function () {
          recovery.pending = false;
          if (!state.stopped) hls.startLoad();
        }, function (err) { recovery.pending = false; fail(err); });
      }
      if (recovery.network++ < 2) { hls.startLoad(); return; }
      /* Some live CDNs close an expiring stream without returning 401/403/410.
         Refresh the session when needed, with a 25s cooldown across long sessions. */
      var canRenewSilent = !recovery.renewed || (recovery.renewTs && (now - recovery.renewTs) >= 25000);
      if (canRenewSilent && typeof renew === "function") {
        recovery.renewed = true;
        recovery.renewTs = now;
        recovery.network = 0;
        recovery.netWinTs = now;
        recovery.pending = true;
        hls.stopLoad();
        return Promise.resolve().then(renew).then(function () {
          recovery.pending = false;
          if (!state.stopped) hls.startLoad();
        }, function (err) { recovery.pending = false; fail(err); });
      }
    } else if (error.type === "mediaError" && recovery.media++ < 1) {
      hls.recoverMediaError(); return;
    }
    fail(new Error("No se pudo continuar la reproducción: " + (error.details || error.type || "error HLS")));
  }

  function fetchMedia(fetchFn, req, kind, fetchOpts, device) {
    fetchOpts = fetchOpts || {};
    var userSignal = fetchOpts.signal;
    if (userSignal && userSignal.aborted) {
      var ae = new Error("Aborted");
      ae.name = "AbortError";
      return Promise.reject(ae);
    }
    var base = relayBase();
    function buildOpts(url, hdrs, sig) {
      var o = {
        method: fetchOpts.method || "GET",
        headers: hdrs || {},
        redirect: fetchOpts.redirect || "follow",
        cache: fetchOpts.cache || "no-store"
      };
      if (sig) o.signal = sig;
      return o;
    }
    function doRelay() {
      var wReq = wrapMediaRequest(req, kind, device);
      var mergedHdrs = Object.assign({}, wReq.headers || {}, cleanClientHeaders(fetchOpts.headers));
      var tRelay = Date.now();
      return fetchFn(wReq.url, buildOpts(wReq.url, mergedHdrs, userSignal)).then(function (r) {
        try { if (root.XeTiming) root.XeTiming.log("relay " + kind + " " + extractHost(req.url) + ": cabeceras " + (Date.now() - tRelay) + " ms"); } catch (_) {}
        syncClockFromHeaders(r && r.headers);
        return requireMediaResponse(r);
      });
    }
    if (!base || isLocalOrRelay(req.url)) {
      var localHdrs = Object.assign({}, cleanClientHeaders(req.headers), cleanClientHeaders(fetchOpts.headers));
      return fetchFn(req.url, buildOpts(req.url, localHdrs, userSignal));
    }
    if (isStreamHostBlocked(req.url)) {
      return doRelay();
    }
    var isHttpsPage = typeof window !== "undefined" && window.location && /^https:$/i.test(window.location.protocol);
    if (isHttpsPage && /^http:\/\//i.test(String(req.url || ""))) {
      markStreamHostBlocked(req.url);
      return doRelay();
    }
    var directHdrs = Object.assign({}, cleanClientHeaders(req.headers), cleanClientHeaders(fetchOpts.headers));
    var probeCtrl = typeof AbortController === "function" ? new AbortController() : null;
    var probeTimedOut = false;
    var probeTimer = null;
    var onUserAbort = null;
    if (probeCtrl) {
      if (userSignal && typeof userSignal.addEventListener === "function") {
        onUserAbort = function () { try { probeCtrl.abort(); } catch (_) {} };
        userSignal.addEventListener("abort", onUserAbort, { once: true });
      }
      probeTimer = setTimeout(function () {
        probeTimedOut = true;
        try { probeCtrl.abort(); } catch (_) {}
      }, 1800);
    }
    function cleanupProbe() {
      if (probeTimer) { clearTimeout(probeTimer); probeTimer = null; }
      if (onUserAbort && userSignal && typeof userSignal.removeEventListener === "function") {
        try { userSignal.removeEventListener("abort", onUserAbort); } catch (_) {}
        onUserAbort = null;
      }
    }
    return fetchFn(req.url, buildOpts(req.url, directHdrs, probeCtrl ? probeCtrl.signal : userSignal)).then(function (r) {
      cleanupProbe();
      if (r && (r.ok || r.status === 206)) {
        return r;
      }
      // If direct failed with geo-block/server error (403/451/5xx), fallback to Worker once
      if (r && (r.status === 403 || r.status === 451 || r.status >= 500)) {
        try { if (r.body && r.body.cancel) r.body.cancel(); } catch (_) {}
        markStreamHostBlocked(req.url);
        return doRelay();
      }
      return r;
    }, function (err) {
      cleanupProbe();
      if (userSignal && userSignal.aborted && !probeTimedOut) {
        throw err;
      }
      markStreamHostBlocked(req.url);
      return doRelay();
    });
  }

  var api = {
    relayBase: relayBase,
    transcodeBase: transcodeBase,
    transcodeRequest: transcodeRequest,
    requireMediaResponse: requireMediaResponse,
    attachHls: attachHls,
    destroyHls: destroyHls,
    isPortalBlocked: isPortalBlocked,
    markPortalBlocked: markPortalBlocked,
    isImgHostBlocked: isImgHostBlocked,
    markImgHostBlocked: markImgHostBlocked,
    isStreamHostBlocked: isStreamHostBlocked,
    markStreamHostBlocked: markStreamHostBlocked,
    wrapPortalRequest: wrapPortalRequest,
    wrapMediaRequest: wrapMediaRequest,
    streamUrl: streamUrl,
    mediaError: mediaError,
    isExpiredMedia: isExpiredMedia,
    setMediaCors: setMediaCors,
    recoverHls: recoverHls,
    fetchMedia: fetchMedia,
    wrapSubtitleUrl: wrapSubtitleUrl,
    imageUrl: imageUrl,
    syncClockFromHeaders: syncClockFromHeaders,
    syncClock: syncClock,
    donateSession: donateSession,
    fetchFallbackSession: fetchFallbackSession
  };

  root.XuperRelay = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})("undefined" !== typeof globalThis ? globalThis : this);

/* Panel en pantalla con los tiempos de arranque de una película (diagnóstico).
   Aparece al preparar un video y se oculta solo ~15 s después de la última línea.
   Apagado por defecto. Activar: abrir la webapp con ?xedebug=1 (desactivar con ?xedebug=0) o pulsar la tecla 9 tres veces seguidas. */
(function (root) {
  "use strict";
  if (typeof document === "undefined" || !root || root.XeTiming) return;
  var lines = [], t0 = 0, box = null, hideTimer = null, nines = [], played = false, lastAt = 0, nConv = 0, nRelay = 0;
  function lsGet(k) { try { return root.localStorage.getItem(k); } catch (_) { return null; } }
  function lsSet(k, v) { try { root.localStorage.setItem(k, v); } catch (_) {} }
  try {
    var m = /[?&]xedebug=([01])/.exec(String(root.location && root.location.search || ""));
    if (m) lsSet("xe_timing_panel_on", m[1]);
  } catch (_) {}
  function enabled() { return lsGet("xe_timing_panel_on") === "1"; }
  function ensureBox() {
    if (box && box.parentNode) return box;
    if (!document.body) return null;
    box = document.createElement("div");
    box.id = "xe-timing-panel";
    box.style.cssText = "position:fixed;top:6px;left:6px;z-index:2147483647;max-width:70vw;padding:6px 9px;" +
      "background:rgba(0,0,0,.78);color:#9fe8ff;font:11px/1.3 monospace;white-space:pre-wrap;" +
      "border-radius:6px;pointer-events:none;display:none";
    document.body.appendChild(box);
    return box;
  }
  function render() {
    var b = ensureBox();
    if (!b) return;
    if (!enabled() || !lines.length) { b.style.display = "none"; return; }
    b.textContent = "Tiempos de arranque (build 1219h)\n" + lines.slice(0, 18).join("\n");
    b.style.display = "block";
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(function () { if (box) box.style.display = "none"; }, 15000);
  }
  var api = {
    reset: function () { lines = []; t0 = Date.now(); lastAt = t0; played = false; nConv = 0; nRelay = 0; render(); },
    begin: function () { if (!t0 || Date.now() - lastAt > 30000) api.reset(); },
    log: function (msg, onlyIfActive) {
      try { console.info("[XeTiming] " + msg); } catch (_) {}
      if (!t0) { if (onlyIfActive) return; t0 = Date.now(); }
      if (onlyIfActive && Date.now() - t0 > 90000) return;
      if (msg === "\u25B6 reproduciendo") { if (played) return; played = true; }
      lastAt = Date.now();
      if (/^motor: convirtiendo segmento/.test(msg) && ++nConv > 3) return;
      if (/^relay /.test(msg) && ++nRelay > 6) return;
      var ms = String(Date.now() - t0);
      while (ms.length < 5) ms = " " + ms;
      lines.push(ms + " ms  " + String(msg).slice(0, 90));
      render();
    }
  };
  root.XeTiming = api;
  try {
    document.addEventListener("keydown", function (e) {
      var tag = e.target && e.target.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      var now = Date.now();
      if (e.key === "9" || e.keyCode === 57 || e.keyCode === 105) {
        nines = nines.filter(function (t) { return now - t < 2000; });
        nines.push(now);
        if (nines.length >= 3) {
          nines = [];
          lsSet("xe_timing_panel_on", enabled() ? "0" : "1");
          if (!enabled() && box) box.style.display = "none";
        }
      } else { nines = []; }
    }, true);
  } catch (_) {}
})("undefined" !== typeof globalThis ? globalThis : this);
