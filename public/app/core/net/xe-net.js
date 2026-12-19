!function (t) {
  "use strict";
  var isNode = "function" == typeof require,
    r = isNode ? require("./xe-env.js") : t.XuperConfig,
    n = isNode ? require("./xe-cipher.js") : t.XuperCrypto,
    relay = isNode ? require("./xe-relay.js") : t.XuperRelay;

  function o(opts) {
    opts = opts || {};
    var sHost = null;
    try {
      sHost = typeof localStorage !== "undefined" && localStorage.getItem("xuper.working_host");
    } catch (_) {}
    this.hosts = opts.hosts || r.PORTAL_HOSTS.slice();
    this.host = sHost && this.hosts.indexOf(sHost) !== -1 ? sHost : (opts.host || this.hosts[0]);
    this.scheme = opts.scheme || "https";
    this.timeout = opts.timeout || 5000;
    this._fetch = opts.fetch || function () {
      if ("function" == typeof fetch) return fetch;
      throw new Error("fetch no disponible");
    }();
    this.debug = !!opts.debug;
    this.headers = Object.assign({}, r.HEADERS, opts.headers || {});
    ["User-Agent", "Connection", "Accept-Encoding", "Host", "Content-Length"].forEach(function (k) {
      delete this.headers[k];
    }, this);
    this.minInterval = null != opts.minInterval ? opts.minInterval : 120;
    this._turn = Promise.resolve();
    this._lastCall = 0;
  }

  function i(t) {
    if (null == t) return null;
    var e = "res" in t ? "res" : "data" in t ? "data" : null;
    if (!e) return t;
    var val = t[e];
    if ("string" == typeof val && /^[0-9a-fA-F]+$/.test(val) && val.length > 16) {
      try { return JSON.parse(n.unwrap(val)); } catch (_) {
        try { return n.unwrap(val); } catch (_) { return val; }
      }
    }
    return val;
  }

  function a(t) {
    return null == t ? null : "err" in t ? String(t.err) : "returnCode" in t ? String(t.returnCode) : "code" in t ? String(t.code) : null;
  }

  function isSessionError(error) {
    return !!(error && error.portalError && /^(portal10000[234]|portal10002[789]|portal100030|portal200001|aaa10002[789]|aaa100030|aaa10000[123]|aaa10008[0-9]|aaa10009[0-9]|10002[789]|100030|10008[0-9]|401|403)$/i.test(String(error.code || "")));
  }

  o.prototype.ensureSession = function (options) {
    var self = this;
    options = options || {};
    if (self._sessionPoolInflight) return self._sessionPoolInflight;
    var exclude = String(options.exclude || (self.device && self.device.store.get("xuper.invalidUserId")) || "");
    var implicitExclude = !options.exclude && !!exclude; /* marca guardada de una sesión caída: no debe bloquear para siempre */
    function usable(session) {
      return !!(session && session.userId && session.userToken && String(session.userToken).length >= 16 && session.sn && String(session.sn).length >= 8 && session.sn !== "imported" && (String(session.userId) !== exclude || implicitExclude));
    }
    /* Reintenta antes de rendirse: arranque en frío del Worker, límite temporal o sesión repetida (rotate=1 pide otra del pool). */
    function attempt(n) {
      return Promise.resolve().then(function () {
        return relay && relay.fetchFallbackSession ? relay.fetchFallbackSession(self._fetch, self.device, { exclude: exclude, rotate: n > 0 }) : null;
      }).then(function (session) {
        if (usable(session) || n >= 2 || !relay || !relay.fetchFallbackSession) return session;
        return new Promise(function (resolve) { setTimeout(resolve, 1500 * (n + 1)); }).then(function () { return attempt(n + 1); });
      });
    }
    self._sessionPoolInflight = attempt(0).then(function (session) {
      if (!session || !session.userId || !session.userToken || String(session.userToken).length < 16 || !session.sn || String(session.sn).length < 8 || session.sn === "imported" || (String(session.userId) === exclude && !implicitExclude)) {
        throw new Error("No se recibió una nueva sesión válida del servicio de respaldo.");
      }
      if (!self.device || !self.device.adoptSession) throw new Error("No se encontró el dispositivo para aplicar la sesión.");
      if (options.refresh && self.device.store.get("xuper.sessionOrigin") === "manual") return { cached: true };
      if (options.refresh && self.device.userToken && String(session.userToken) === self.device.userToken && Number(session.ts) <= self.device.sessionTs) return { cached: true };
      return self.device.adoptSession(session);
    }).then(function (session) { self._sessionPoolInflight = null; return session; }, function (err) { self._sessionPoolInflight = null; throw err; });
    return self._sessionPoolInflight;
  };

  o.prototype._wait = function () {
    var self = this;
    var p = self._turn.then(function () {
      var gap = self.minInterval - (Date.now() - self._lastCall);
      if (self._lastCall && gap > 0) {
        return new Promise(function (resolve) { setTimeout(resolve, gap); });
      }
    }).then(function () {
      self._lastCall = Date.now();
    });
    self._turn = p.catch(function () {});
    return p;
  };

  o.prototype._sendOnce = function (endpoint, payloadStr, host, reqHeaders, useRelay, timeoutMs, clockRetried) {
    var self = this;
    var targetUrl = self.scheme + "://" + host + "/api/portalCore/" + endpoint;
    var hdrs = Object.assign({}, self.headers, reqHeaders || {});
    var fetchUrl = targetUrl;
    var fetchOpts = { method: "POST", headers: hdrs, body: payloadStr };

    if (useRelay && relay && relay.relayBase && relay.relayBase()) {
      var wrapped = relay.wrapPortalRequest(targetUrl, fetchOpts, self.device);
      fetchUrl = wrapped.url;
      fetchOpts = wrapped.options;
    }

    var ctrl = "function" == typeof AbortController ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, timeoutMs || self.timeout) : null;
    if (ctrl) fetchOpts.signal = ctrl.signal;

    return self._fetch(fetchUrl, fetchOpts).then(function (res) {
      if (relay && relay.syncClockFromHeaders && res && res.headers) {
        relay.syncClockFromHeaders(res.headers);
      }
      if (useRelay && res.status === 403 && !clockRetried && relay && relay.syncClock) {
        return relay.syncClock(self._fetch).then(function () {
          if (timer) clearTimeout(timer);
          return self._sendOnce(endpoint, payloadStr, host, reqHeaders, true, timeoutMs, true);
        });
      }
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.text();
    }).then(function (txt) {
      if (timer) clearTimeout(timer);
      var parsed;
      try { parsed = JSON.parse(txt); } catch (_) {
        throw new Error("El portal devolvió una respuesta no válida");
      }
      if (!parsed || "object" != typeof parsed || Array.isArray(parsed)) {
        throw new Error("Respuesta de portal no válida");
      }
      var code = a(parsed);
      if (null === code) throw new Error("Respuesta de portal sin estado");
      var bodyData = i(parsed);
      if ("0" !== code) {
        var pe = new Error("El servidor rechazó " + endpoint + " (código " + code + ")");
        pe.code = code;
        pe.portalError = true;
        throw pe;
      }
      self.host = host;
      try { typeof localStorage !== "undefined" && localStorage.setItem("xuper.working_host", host); } catch (_) {}
      if ("v8/active" === endpoint && bodyData && !bodyData.fromPool && self.device) {
        if (self.device.store && typeof self.device.store.set === "function") {
          try {
            self.device.store.set("xuper.fromPool", "0");
            self.device.store.set("xuper.sessionOrigin", "direct");
            if (bodyData.userId) self.device.store.set("xuper.userId", String(bodyData.userId));
            if (bodyData.userToken) self.device.store.set("xuper.userToken", String(bodyData.userToken));
            if (self.device.sn) self.device.store.set("xuper.sn", String(self.device.sn));
            if (self.device.snToken) self.device.store.set("xuper.snToken", String(self.device.snToken));
            self.device.store.set("xuper.registeredSn", "1");
          } catch (_) {}
        }
        try {
          if (typeof localStorage !== "undefined") {
            if (bodyData.userId) localStorage.setItem("xuper.userId", String(bodyData.userId));
            if (bodyData.userToken) localStorage.setItem("xuper.userToken", String(bodyData.userToken));
            if (self.device.sn) localStorage.setItem("xuper.sn", String(self.device.sn));
            if (self.device.snToken) localStorage.setItem("xuper.snToken", String(self.device.snToken));
            localStorage.setItem("xuper.fromPool", "0");
            localStorage.setItem("xuper.sessionOrigin", "direct");
          }
          if (typeof window !== "undefined" && window.dispatchEvent && typeof document !== "undefined" && document.createEvent) {
            var sEv = document.createEvent("Event");
            sEv.initEvent("xe-session-updated", false, false);
            window.dispatchEvent(sEv);
          }
        } catch (_) {}
      }
      if ((!useRelay || ("v8/active" === endpoint && bodyData && !bodyData.fromPool)) && self.device && self.device.sn && relay && relay.donateSession) {
        var donateUid = ("v8/active" === endpoint && bodyData && bodyData.userId) ? bodyData.userId : self.device.userId;
        var donateTok = ("v8/active" === endpoint && bodyData && bodyData.userToken) ? bodyData.userToken : self.device.userToken;
        var isFromPool = false;
        try { isFromPool = !!(self.device.store && "1" === self.device.store.get("xuper.fromPool")); } catch (_) {}
        var shouldDonate = false;
        if ("v8/active" === endpoint && donateUid && donateTok && (!bodyData || !bodyData.fromPool)) {
          shouldDonate = true;
        } else if (!isFromPool && donateUid && donateTok && String(donateTok).length >= 16) {
          try {
            var lastD = Number(typeof localStorage !== "undefined" && localStorage.getItem("xuper.lastDonateTs") || 0);
            if (!lastD || Date.now() - lastD > 3600000) shouldDonate = true;
          } catch (_) { shouldDonate = true; }
        }
        if (shouldDonate) {
          setTimeout(function () {
            try {
              try { typeof localStorage !== "undefined" && localStorage.setItem("xuper.lastDonateTs", String(Date.now())); } catch (_) {}
              relay.donateSession(self._fetch, {
                sn: self.device.sn,
                snToken: self.device.snToken || "",
                drmId: self.device.drmId || "",
                userId: donateUid,
                userToken: donateTok
              });
            } catch (_) {}
          }, 300);
        }
      }
      self.debug && console.log("[api]", endpoint, "code=" + code, useRelay ? "(relay)" : "(direct)");
      return { code: code, data: bodyData, envelope: parsed };
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  };

  o.prototype.call = function (endpoint, payload, opts) {
    var self = this;
    opts = opts || {};
    var bodyStr = n.wrap(JSON.stringify(payload));
    var hosts = [self.host].concat(self.hosts.filter(function (h) { return h !== self.host; }));
    var hasRelay = !!(relay && relay.relayBase && relay.relayBase());
    var isActivation = ("v3/snToken" === endpoint || "v8/active" === endpoint || "v8/login" === endpoint);

    var isPlayback = /^(v10\/startPlayVOD|v4\/startPlayLive|v6\/startPlayBTV|v15\/getSlbInfo)$/i.test(endpoint);
    function runMode(useRelay, limitHosts, overrideTimeout) {
      var idx = 0;
      // El Worker v7.x elige el host del portal por su cuenta e ignora X-Target-Host:
      // rotar los 6 hosts por relay solo repite la misma petición. RELAY_HOST_ROTATION=true lo restaura.
      // Al reproducir se da más margen (relay dormido) y 1 reintento solo si falló rápido.
      var playRelay = useRelay && isPlayback && r.RELAY_HOST_ROTATION !== true;
      var list = limitHosts ? hosts.slice(0, limitHosts) : (useRelay && r.RELAY_HOST_ROTATION !== true ? hosts.slice(0, playRelay ? 2 : 1) : hosts);
      var tout = overrideTimeout || ((!useRelay && isActivation) ? 2500 : (playRelay ? Math.max(self.timeout || 0, 26000) : self.timeout));
      function nextHost() {
        if (idx >= list.length) {
          return Promise.reject(new Error("todos los hosts fallaron para " + endpoint));
        }
        var h = list[idx++], startedAt = Date.now();
        return self._sendOnce(endpoint, bodyStr, h, opts.headers, useRelay, tout, false).catch(function (err) {
          if (err && err.portalError) throw err;
          self.debug && console.log("[api] host", h, useRelay ? "(relay)" : "(direct)", "fallo:", err.message);
          if (playRelay) {
            if (Date.now() - startedAt >= tout - 500) idx = list.length;
            else if (idx < list.length) return new Promise(function (resolve) { setTimeout(resolve, 350); }).then(nextHost);
          }
          return nextHost();
        });
      }
      return nextHost();
    }

    return self._wait().then(function () {
      var relayUrl = hasRelay ? relay.relayBase() : "";
      var sameOriginRelay = !!(relayUrl && typeof window !== "undefined" && window.location && relayUrl.indexOf(window.location.origin) === 0);
      var portalAlreadyBlocked = !!(hasRelay && ((relay.isPortalBlocked && relay.isPortalBlocked()) || sameOriginRelay));
      var isBrowserHttp = typeof window !== "undefined" && window.location && /^https?:$/i.test(window.location.protocol);

      function trySessionPool(baseErr) {
        if (baseErr && String(baseErr.code || "") === "portal100024") {
          if (self.device && self.device.store) self.device.store.set("xuper.blockedRegion", "1");
        }
        if (isActivation && hasRelay) {
          return self.ensureSession().then(function (session) {
            return { code: "0", data: session, envelope: { returnCode: "0" } };
          });
        }
        throw baseErr;
      }

      var chain;
      if (opts.directOnly) {
        chain = runMode(false, 2, opts.timeout || 5500);
      } else if (isActivation) {
        if (hasRelay && self.device && self.device.store.get("xuper.blockedRegion") === "1") {
          chain = trySessionPool(new Error("Activación directa bloqueada en esta región."));
        } else {
        // ACTIVACIÓN: siempre intentar primero desde la IP del usuario (directo),
        // igual que hace la APK. El Worker de CF suele devolver portal100024.
        self.debug && console.log("[xe-net] Activación en modo DIRECTO (IP del usuario)...");
        // En navegador con Worker disponible el intento directo suele fallar por CORS/región:
        // se acota (2 hosts, 4 s) para no retrasar el arranque en frío antes del Pool.
        var fastDirect = !!(isBrowserHttp && hasRelay);
        chain = runMode(false, fastDirect ? 1 : 0, fastDirect ? 2200 : 8000).catch(function (directErr) {
          self.debug && console.warn("[xe-net] Activación directa falló (" + (directErr && directErr.message) + "). Intentando Worker/puente...");
          if (directErr && String(directErr.code || "") === "portal100024") return trySessionPool(directErr);
          // NO marcamos portalBlocked aquí: el fallo de activación no debe
          // forzar todo el tráfico por el Worker.
          if (hasRelay) {
            return runMode(true, 0, 8000).catch(function (relayErr) {
              var pickedErr = (relayErr && String(relayErr.code || "") === "portal100024") ? relayErr : directErr;
              return trySessionPool(pickedErr);
            });
          }
          return trySessionPool(directErr);
        });
        }
      } else if (!hasRelay) {
        chain = runMode(false);
      } else if (portalAlreadyBlocked) {
        chain = runMode(true);
      } else {
        // Resto de endpoints: directo primero (1 host rápido en navegador), Worker si falla
        chain = runMode(false, isBrowserHttp ? 1 : 2, isBrowserHttp ? 2000 : 3500).catch(function (directErr) {
          self.debug && console.warn("[xe-net] Ruta directa fallida en " + endpoint + " (" + directErr.message + "), usando Worker...");
          if (relay && relay.markPortalBlocked) relay.markPortalBlocked();
          return runMode(true);
        });
      }
      return chain.catch(function (tErr) {
        if (tErr && tErr.portalError) {
          var isExp = isSessionError(tErr);
          var badUid = isExp && self.device && self.device.invalidateSession ? self.device.invalidateSession() : "";
          if (isExp && self.onSessionExpired && !opts._isSessionRetry && "v3/snToken" !== endpoint && "v8/active" !== endpoint) {
            console.warn("[xe-net] Renovando sesión automáticamente (" + tErr.code + ") en " + endpoint);
            return self.onSessionExpired(badUid).then(function () {
              var nextPayload = Object.assign({}, payload, self.device ? self.device.fields() : {});
              if (self.device) {
                nextPayload.userId = self.device.userId;
                nextPayload.userToken = self.device.userToken;
              }
              return self.call(endpoint, nextPayload, Object.assign({}, opts, { _isSessionRetry: true }));
            });
          }
          if (isExp && "v3/snToken" !== endpoint && "v8/active" !== endpoint) {
            var codeTag = tErr.code || "aaa100028";
            var expErr = new Error("Sesión inválida o expirada (" + codeTag + ") en " + endpoint + ". Abre desde un país sin bloqueo/VPN o ingresa credenciales válidas en Ajustes → Conexión y Puente.");
            expErr.code = tErr.code;
            expErr.portalError = true;
            throw expErr;
          }
          throw tErr;
        }
        try { typeof localStorage !== "undefined" && localStorage.removeItem("xuper.working_host"); } catch (_) {}
        self.host = self.hosts[0];
        throw tErr;
      });
    });
  };

  var s = { Api: o, extractPayload: i, envelopeCode: a, isSessionError: isSessionError };
  t.XuperApi = s;
  "undefined" != typeof module && module.exports && (module.exports = s);
}("undefined" != typeof globalThis ? globalThis : this);
