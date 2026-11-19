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

    function runMode(useRelay, limitHosts, overrideTimeout) {
      var idx = 0;
      var list = limitHosts ? hosts.slice(0, limitHosts) : hosts;
      var tout = overrideTimeout || ((!useRelay && isActivation) ? 2500 : self.timeout);
      function nextHost() {
        if (idx >= list.length) {
          return Promise.reject(new Error("todos los hosts fallaron para " + endpoint));
        }
        var h = list[idx++];
        return self._sendOnce(endpoint, bodyStr, h, opts.headers, useRelay, tout, false).catch(function (err) {
          if (err && err.portalError) throw err;
          self.debug && console.log("[api] host", h, useRelay ? "(relay)" : "(direct)", "fallo:", err.message);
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

      function isValidPooledSession(s) {
        return !!(s && s.userId && s.userToken && String(s.userToken).length >= 16 && s.sn && String(s.sn).length >= 8 && s.sn !== "imported");
      }

      function trySessionPool(baseErr) {
        if ("v8/active" === endpoint && (hasRelay || (isBrowserHttp && window.location && window.location.origin))) {
          self.debug && console.warn("[xe-net] Consultando pool de sesiones...");
          var workerProm = (hasRelay && relay && relay.fetchFallbackSession)
            ? relay.fetchFallbackSession(self._fetch, self.device)
            : Promise.resolve(null);
          return workerProm.then(function (pooled) {
            if (isValidPooledSession(pooled)) return pooled;
            if (isBrowserHttp && !sameOriginRelay && window.location && window.location.origin) {
              return self._fetch(window.location.origin + "/relay/session/fallback", { method: "GET", cache: "no-store" })
                .then(function (r) { return r && r.ok ? r.json() : null; })
                .then(function (j) { return (j && j.ok && isValidPooledSession(j.session)) ? j.session : null; })
                .catch(function () { return null; });
            }
            return null;
          }).then(function (pooled) {
            if (pooled) {
              if (self.device) {
                if (pooled.sn) {
                  self.device.sn = pooled.sn;
                  if (self.device.store) {
                    self.device.store.set("xuper.sn", pooled.sn);
                    self.device.store.set("xuper.registeredSn", "1");
                  }
                }
                if (pooled.snToken && typeof self.device.setSnToken === "function") {
                  self.device.setSnToken(pooled.snToken);
                }
                if (self.device.store && typeof self.device.store.set === "function") {
                  try {
                    self.device.store.set("xuper.fromPool", "1");
                    self.device.store.set("xuper.sessionOrigin", "pool");
                  } catch (_) {}
                }
              }
              self.debug && console.log("[api]", endpoint, "code=0 (kv-pool)");
              return {
                code: "0",
                data: { userId: pooled.userId, userToken: pooled.userToken, fromPool: true },
                envelope: { returnCode: "0" }
              };
            }
            if (baseErr && String(baseErr.code || "") === "portal100024") {
              var geoErr = new Error("Bloqueo regional en activación (portal100024). Conecta desde un país sin geobloqueo/VPN o ingresa credenciales válidas en Ajustes → Conexión y Puente.");
              geoErr.code = "portal100024";
              geoErr.portalError = true;
              throw geoErr;
            }
            throw baseErr;
          });
        }
        if (baseErr && String(baseErr.code || "") === "portal100024") {
          var geoErr2 = new Error("Bloqueo regional en activación (portal100024). Conecta desde un país sin geobloqueo/VPN o ingresa credenciales válidas en Ajustes → Conexión y Puente.");
          geoErr2.code = "portal100024";
          geoErr2.portalError = true;
          throw geoErr2;
        }
        throw baseErr;
      }

      var chain;
      if (opts.directOnly) {
        chain = runMode(false, 2, opts.timeout || 5500);
      } else if (isActivation) {
        // ACTIVACIÓN: siempre intentar primero desde la IP del usuario (directo),
        // igual que hace la APK. El Worker de CF suele devolver portal100024.
        self.debug && console.log("[xe-net] Activación en modo DIRECTO (IP del usuario)...");
        chain = runMode(false, 0, 8000).catch(function (directErr) {
          self.debug && console.warn("[xe-net] Activación directa falló (" + (directErr && directErr.message) + "). Intentando Worker/puente...");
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
      } else if (!hasRelay) {
        chain = runMode(false);
      } else if (portalAlreadyBlocked) {
        chain = runMode(true);
      } else {
        // Resto de endpoints: directo primero, Worker si falla
        chain = runMode(false, 2, 3500).catch(function (directErr) {
          self.debug && console.warn("[xe-net] Ruta directa fallida en " + endpoint + " (" + directErr.message + "), usando Worker...");
          if (relay && relay.markPortalBlocked) relay.markPortalBlocked();
          return runMode(true);
        });
      }
      return chain.catch(function (tErr) {
        if (tErr && tErr.portalError) {
          var cStr = String(tErr.code || tErr.message || "");
          var isExp = /^(aaa10002[78]|aaa10000[123]|aaa10008[0-9]|aaa10009[0-9]|10002[78]|10008[0-9]|401|403)$/i.test(String(tErr.code || "")) ||
            /aaa10002[78]|aaa10000[123]|aaa10008[0-9]|aaa10009[0-9]|token|session|auth/i.test(cStr);
          if (isExp && self.onSessionExpired && !opts._isSessionRetry && "v3/snToken" !== endpoint && "v8/active" !== endpoint) {
            console.warn("[xe-net] Renovando sesión automáticamente (" + tErr.code + ") en " + endpoint);
            opts._isSessionRetry = true;
            return self.onSessionExpired().then(function () {
              if (payload && self.device) {
                if ("userId" in payload) payload.userId = self.device.userId;
                if ("userToken" in payload) payload.userToken = self.device.userToken;
              }
              return self.call(endpoint, payload, opts);
            });
          }
          if (isExp && "v3/snToken" !== endpoint && "v8/active" !== endpoint) {
            var badUid = self.device && self.device.userId ? String(self.device.userId) : "";
            if (self.device) {
              self.device.userId = "";
              self.device.userToken = "";
              self.device.sessionTs = 0;
              if (self.device.store && typeof self.device.store.set === "function") {
                try {
                  self.device.store.set("xuper.userId", "");
                  self.device.store.set("xuper.userToken", "");
                  self.device.store.set("xuper.sessionTs", "0");
                  self.device.store.set("xuper.fromPool", "");
                } catch (_) {}
              }
            }
            try {
              if (typeof localStorage !== "undefined") {
                ["cactus.samsung.v101.device.xuper.userId", "cactus.samsung.v101.device.xuper.userToken", "cactus.samsung.v101.device.xuper.sessionTs", "cactus.samsung.v101.device.xuper.fromPool", "xuper.userId", "xuper.userToken", "xuper.sessionTs"].forEach(function (k) {
                  localStorage.removeItem(k);
                });
              }
            } catch (_) {}
            if (badUid && isBrowserHttp && window.location && window.location.origin) {
              try {
                self._fetch(window.location.origin + "/relay/session/evict", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ userId: badUid })
                }).catch(function () {});
              } catch (_) {}
            }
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

  var s = { Api: o, extractPayload: i, envelopeCode: a };
  t.XuperApi = s;
  "undefined" != typeof module && module.exports && (module.exports = s);
}("undefined" != typeof globalThis ? globalThis : this);
