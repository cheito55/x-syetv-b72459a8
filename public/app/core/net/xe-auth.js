(function (root) {
  "use strict";
  var cfg = typeof require === "function" ? require("./xe-env.js") : root.XuperConfig;
  var MAX_SESSION_AGE = 21600000;
  function Session(api, device) {
    this.api = api;
    this.dev = device;
    this._inflight = null;
  }
  Session.prototype.snToken = function () {
    var self = this;
    var payload = Object.assign({ userId: self.dev.userId || "", userToken: self.dev.userToken || "", portalCode: "" }, self.dev.fields());
    if (self.dev.identityVersion === "2") {
      Object.assign(payload, self.dev.registrationFields());
      if (!self.dev.store.get("xuper.registeredSn")) payload.sn = "";
    }
    return self.api.call(cfg.EP.snToken, payload).then(function (response) {
      var data = response.data || {};
      // A complete Worker session is already adopted by XuperApi. It must not
      // be registered again using the browser's original installation identity.
      if (data.fromPool) return data;
      if (self.dev.acceptRegistration) self.dev.acceptRegistration(data);
      if (data.snToken) self.dev.setSnToken(data.snToken);
      return data.snToken || self.dev.snToken;
    });
  };
  Session.prototype.active = function (openNum) {
    var self = this;
    var payload = Object.assign({ authCode: "", authVersion: "", channel: "default", macAddr: "02:00:00:00:00:00", matadata: "", openNum: openNum == null ? 1 : openNum, signdata: "", snToken: self.dev.snToken || "", portalCode: "" }, self.dev.fields());
    return self.api.call(cfg.EP.active, payload).then(function (response) {
      var data = response.data || {};
      if (!data.userId || !data.userToken) throw new Error("La activación no devolvió una sesión válida");
      if (!data.fromPool) {
        self.dev.setSession(String(data.userId), String(data.userToken));
        self.dev.store.set("xuper.fromPool", "0");
        self.dev.store.set("xuper.sessionOrigin", "direct");
        self.dev.store.set("xuper.invalidUserId", "");
      }
      try {
        if (typeof window !== "undefined") window.dispatchEvent(new Event("xe-session-updated"));
      } catch (_) {}
      return data;
    });
  };
  Session.prototype.ensure = function () {
    if (!this.dev.isSessionStale(MAX_SESSION_AGE)) {
      return Promise.resolve({ userId: this.dev.userId, userToken: this.dev.userToken, cached: true, fromPool: this.dev.store.get("xuper.fromPool") === "1" });
    }
    return this.refresh();
  };
  Session.prototype.rotate = function (excludedUserId) {
    var self = this;
    var excluded = excludedUserId || self.dev.invalidateSession();
    if (self._inflight) return self._inflight;
    self._inflight = self.api.ensureSession({ exclude: excluded }).then(function (data) {
      self._inflight = null;
      return data;
    }, function (err) { self._inflight = null; throw err; });
    return self._inflight;
  };
  Session.prototype.refresh = function () {
    var self = this;
    if (self._inflight) return self._inflight;
    if (self.dev.store.get("xuper.sessionInvalid") === "1" || (self.dev.userId && self.dev.isSessionStale(MAX_SESSION_AGE))) {
      return self.rotate(self.dev.invalidateSession());
    }
    self._inflight = self.snToken().then(function (registration) {
      if (registration && registration.fromPool) return registration;
      var old = self.dev.store.get("xuper.openNum");
      var next = old == null && self.dev.identityVersion === "2" ? 0 : Number(old || "0") + 1;
      self.dev.store.set("xuper.openNum", String(next));
      return self.active(next);
    }).catch(function () {
      var excluded = self.dev.invalidateSession();
      return self.api.ensureSession({ exclude: excluded });
    }).then(function (data) { self._inflight = null; return data; }, function (err) { self._inflight = null; throw err; });
    return self._inflight;
  };
  root.XuperSession = { Session: Session };
  if (typeof module !== "undefined" && module.exports) module.exports = root.XuperSession;
})(typeof globalThis !== "undefined" ? globalThis : this);