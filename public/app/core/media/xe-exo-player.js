/**
 * xe-exo-player.js
 * Puente ES5 entre X-SyEtv y ExoPlayer (Media3) cuando la webapp corre dentro del APK Android.
 * En navegadores normales, PWA, Tizen o webOS no se activa (available() === false) y
 * toda la reproducción continúa usando los motores web actuales.
 */
(function (w, d) {
  'use strict';

  var current = null;
  var sessions = Object.create(null);
  var sidCounter = 0;
  var lastBoundsKey = '';

  function bridge() {
    if (w.XeAndroidExo) return w.XeAndroidExo;
    try { if (w.parent && w.parent !== w && w.parent.XeAndroidExo) return w.parent.XeAndroidExo; } catch (_) {}
    try { if (w.top && w.top !== w && w.top.XeAndroidExo) return w.top.XeAndroidExo; } catch (_) {}
    return null;
  }

  function available() {
    var b = bridge();
    if (!b || typeof b.openMedia !== 'function') return false;
    if (typeof b.isAvailable === 'function') {
      try { return b.isAvailable() !== false; } catch (_) { return false; }
    }
    return true;
  }

  function proxyBase() {
    var b = bridge();
    if (!b || typeof b.getProxyBase !== 'function') return '';
    try { return String(b.getProxyBase() || ''); } catch (_) { return ''; }
  }

  function buildVodPlaylist(sid, baseUrl, segments) {
    var maxDur = 1;
    var i;
    for (i = 0; i < segments.length; i++) {
      var sd = Number(segments[i].duration || 0);
      if (sd > maxDur) maxDur = sd;
    }
    var lines = [
      '#EXTM3U',
      '#EXT-X-VERSION:3',
      '#EXT-X-PLAYLIST-TYPE:VOD',
      '#EXT-X-TARGETDURATION:' + Math.max(1, Math.ceil(maxDur)),
      '#EXT-X-MEDIA-SEQUENCE:0'
    ];
    for (i = 0; i < segments.length; i++) {
      var segDur = Number(segments[i].duration || 4);
      if (!(segDur > 0)) segDur = 4;
      lines.push('#EXTINF:' + segDur.toFixed(3) + ',');
      lines.push(baseUrl + '/vod/' + sid + '/seg/' + i + '.ts');
    }
    lines.push('#EXT-X-ENDLIST');
    return lines.join('\n');
  }

  var binaryCallbacks = Object.create(null);
  var binaryReqSeq = 0;

  function setTransparentClasses(on) {
    var active = !!on;
    var root = d.documentElement;
    var sp = d.getElementById('screen-player');
    if (root) root.classList.toggle('cactus-av-active', active);
    if (d.body) d.body.classList.toggle('cactus-av-active', active);
    if (sp) sp.classList.toggle('cactus-av-active', active);
    try {
      if (w.parent && w.parent !== w) {
        if (typeof w.parent.__xeSetParentExoTransparent === 'function') {
          w.parent.__xeSetParentExoTransparent(active);
        } else if (w.parent.document && w.parent.document.documentElement) {
          w.parent.document.documentElement.classList.toggle('xe-exo-transparent', active);
        }
        if (typeof w.parent.postMessage === 'function') {
          w.parent.postMessage({ type: 'xe-exo-transparent', active: active }, '*');
        }
      }
    } catch (_) {}
  }

  function hideHtmlPlayerElement() {
    var pe = d.getElementById('player-video');
    if (pe) {
      try { pe.pause(); } catch (_) {}
      pe.classList.remove('is-active');
    }
  }

  function getIframeOffset() {
    var ox = 0, oy = 0, topW = 0, topH = 0;
    try {
      if (w.parent && w.parent !== w && w.frameElement && typeof w.frameElement.getBoundingClientRect === 'function') {
        var fr = w.frameElement.getBoundingClientRect();
        if (fr) {
          ox = Number(fr.left) || 0;
          oy = Number(fr.top) || 0;
        }
        if (w.top) {
          topW = w.top.innerWidth || 0;
          topH = w.top.innerHeight || 0;
        }
      }
    } catch (_) {}
    return { ox: ox, oy: oy, topW: topW, topH: topH };
  }

  function syncBounds(force) {
    var b = bridge();
    if (!b || typeof b.setVideoBounds !== 'function') return;
    if (!current || current.stopped) {
      if (lastBoundsKey !== 'hidden' || force) {
        lastBoundsKey = 'hidden';
        try { b.setVideoBounds(0, 0, 0, 0, w.innerWidth || 1, w.innerHeight || 1, false, false); } catch (_) {}
      }
      return;
    }
    var sp = d.getElementById('screen-player');
    var spActive = !!(sp && sp.classList.contains('is-active'));
    var off = getIframeOffset();
    var vw = off.topW || w.innerWidth || d.documentElement.clientWidth || 1280;
    var vh = off.topH || w.innerHeight || d.documentElement.clientHeight || 720;

    if (!spActive) {
      var sh = d.getElementById('screen-home');
      var isLiveHome = !!(sh && sh.classList.contains('is-active') &&
        d.documentElement && d.documentElement.classList.contains('xe-is-live-tab') &&
        current.mode && current.mode.indexOf('live') === 0);
      if (isLiveHome) {
        var liveBox = sh.querySelector('.live-main');
        if (liveBox && typeof liveBox.getBoundingClientRect === 'function') {
          var lrect = liveBox.getBoundingClientRect();
          if (lrect && lrect.width > 1 && lrect.height > 1) {
            var lrx = Math.round(lrect.left + off.ox);
            var lry = Math.round(lrect.top + off.oy);
            var lrw = Math.round(lrect.width);
            var lrh = Math.round(lrect.height);
            var lkey = 'live-mini:' + lrx + ',' + lry + ',' + lrw + ',' + lrh + '/' + vw + 'x' + vh;
            if (force || lastBoundsKey !== lkey) {
              lastBoundsKey = lkey;
              try { b.setVideoBounds(lrx, lry, lrw, lrh, vw, vh, false, true); } catch (_) {}
            }
            return;
          }
        }
      }
      if (lastBoundsKey !== 'hidden' || force) {
        lastBoundsKey = 'hidden';
        try { b.setVideoBounds(0, 0, 0, 0, vw, vh, false, false); } catch (_) {}
      }
      return;
    }

    var isMini = sp.classList.contains('is-mini');

    if (!isMini) {
      var fsKey = 'fs:' + vw + 'x' + vh;
      if (force || lastBoundsKey !== fsKey) {
        lastBoundsKey = fsKey;
        try { b.setVideoBounds(0, 0, vw, vh, vw, vh, true, true); } catch (_) {}
      }
      return;
    }

    var isMob = d.documentElement && d.documentElement.classList.contains('xe-mobile');
    var targetEl = isMob
      ? (sp.querySelector('.player-stage') || sp)
      : (d.querySelector('#screen-detail .detail-player') || sp.querySelector('.player-stage'));

    if (!targetEl || typeof targetEl.getBoundingClientRect !== 'function') return;
    var rect = targetEl.getBoundingClientRect();
    if (!rect || rect.width <= 1 || rect.height <= 1) return;

    var rx = Math.round(rect.left + off.ox);
    var ry = Math.round(rect.top + off.oy);
    var rw = Math.round(rect.width);
    var rh = Math.round(rect.height);
    var key = 'mini:' + rx + ',' + ry + ',' + rw + ',' + rh + '/' + vw + 'x' + vh;
    if (force || lastBoundsKey !== key) {
      lastBoundsKey = key;
      try { b.setVideoBounds(rx, ry, rw, rh, vw, vh, false, true); } catch (_) {}
    }
  }

  function startBoundsWatcher(state) {
    stopBoundsWatcher(state);
    state.boundsTimer = setInterval(function () {
      if (current === state && !state.stopped) syncBounds(false);
    }, 250);
  }

  function stopBoundsWatcher(state) {
    if (state && state.boundsTimer) {
      clearInterval(state.boundsTimer);
      state.boundsTimer = null;
    }
  }

  function syncPlayPauseDom(paused) {
    var scrEl = d.getElementById('screen-player');
    if (scrEl) scrEl.classList.toggle('is-paused', !!paused);
    var pp1 = d.getElementById('ptb-btn-playpause');
    if (pp1) {
      pp1.textContent = paused ? '▶' : '⏸';
      pp1.setAttribute('aria-label', paused ? 'Reanudar' : 'Pausar');
    }
    var pp2 = d.getElementById('vod-btn-playpause');
    if (pp2) {
      pp2.textContent = paused ? '▶' : '⏸';
      pp2.setAttribute('aria-label', paused ? 'Reanudar' : 'Pausar');
    }
  }

  function notifyStatusText(msg) {
    if (typeof w.__xeSetPlayerStatusText === 'function') {
      try { w.__xeSetPlayerStatusText(msg); } catch (_) {}
    } else {
      var fe = d.getElementById('player-status');
      if (fe) {
        fe.textContent = msg || '';
        fe.classList.toggle('is-active', !!msg);
      }
    }
  }

  function autoSelectPreferredAudio(state) {
    if (!state || state.audioAutoApplied || w.__xeManualAudioSelected) return;
    var tracks = state.audioTracks || [];
    if (!tracks.length) return;
    var latIdx = -1, espIdx = -1, genIdx = -1;
    for (var i = 0; i < tracks.length; i++) {
      var code = String(tracks[i].lang || '').toLowerCase();
      var lbl = String(tracks[i].label || '').toLowerCase();
      if (/es[-_]?(419|mx|ar|co|pe|cl|lat)|esl|latino/.test(code) || /latino/.test(lbl)) {
        if (latIdx < 0) latIdx = i;
      } else if (/es[-_]?es|castell|esp(?!l)|spain|españa/.test(code) || /españa|castell/.test(lbl)) {
        if (espIdx < 0) espIdx = i;
      } else if (/^(es|spa)/.test(code) || /español/.test(lbl)) {
        if (genIdx < 0) genIdx = i;
      }
    }
    var pick = (latIdx >= 0) ? latIdx : ((espIdx >= 0) ? espIdx : ((genIdx >= 0) ? genIdx : -1));
    state.audioAutoApplied = true;
    if (pick >= 0 && !tracks[pick].selected) {
      setAudioTrack(pick, tracks[pick].lang || '');
    }
  }

  function stripRangeHeaderObj(hdrs) {
    var out = {};
    if (hdrs && typeof hdrs === 'object') {
      for (var k in hdrs) {
        if (Object.prototype.hasOwnProperty.call(hdrs, k) && String(k).toLowerCase() !== 'range') {
          out[k] = hdrs[k];
        }
      }
    }
    return out;
  }

  function resolveBridgeReq(reqId, obj) {
    var b = bridge();
    if (!b || typeof b.resolveRequest !== 'function') return;
    try {
      b.resolveRequest(reqId, JSON.stringify(obj || {}));
    } catch (_) {}
  }

  function renewVodSessionIfNeeded(sess, failedHost) {
    var needRenew = !!failedHost;
    var now = Date.now();
    if (!needRenew && sess.session && sess.session.expired) {
      var expMs = Number(sess.session.expired) * 1000;
      if (isFinite(expMs) && expMs - now < 180000) needRenew = true;
    }
    if (!needRenew && (now - sess.startedAt > 12 * 60 * 1000)) {
      needRenew = true;
    }
    if (!needRenew) return Promise.resolve(sess.session);
    if (sess.renewPromise) return sess.renewPromise;

    var renewFn = (sess.player && typeof sess.player.renewSession === 'function')
      ? sess.player.renewSession
      : (typeof sess.renewSession === 'function' ? sess.renewSession : null);

    if (!renewFn) return Promise.resolve(sess.session);

    sess.renewPromise = Promise.resolve().then(function () {
      return renewFn({ excludeHost: failedHost || '', preferAlternate: !!failedHost });
    }).then(function (newSession) {
      sess.renewPromise = null;
      if (newSession) {
        sess.session = newSession;
        sess.startedAt = Date.now();
      }
      return sess.session;
    }, function (err) {
      sess.renewPromise = null;
      throw err;
    });
    return sess.renewPromise;
  }

  function liveSessionNeedsRenew(sess, forceRenew) {
    if (forceRenew || !sess || !sess.session) return true;
    var now = Date.now();
    if (sess.session.expired) {
      var expMs = Number(sess.session.expired) * 1000;
      if (isFinite(expMs) && expMs - now < 120000) return true;
    }
    if (now - sess.startedAt > 10 * 60 * 1000) return true;
    return false;
  }

  function syncLiveMetaToNative(sess) {
    var b = bridge();
    if (!b || typeof b.registerLiveSessionWithConfig !== 'function' || !sess || !sess.sid || !sess.session || typeof sess.session.manifestRequest !== 'function') return;
    try {
      var mReq = sess.session.manifestRequest();
      if (!mReq || !mReq.url) return;
      b.registerLiveSessionWithConfig(sess.sid, JSON.stringify({
        manifestUrl: mReq.url,
        headers: mReq.headers || {},
        startedAt: sess.startedAt || Date.now(),
        expiredSec: Number(sess.session.expired || 0)
      }));
    } catch (_) {}
  }

  function renewLiveSessionIfNeeded(sess, forceRenew) {
    if (!liveSessionNeedsRenew(sess, forceRenew)) return Promise.resolve(sess.session);
    if (sess.renewPromise) return sess.renewPromise;

    sess.renewPromise = w.CactusDirect.connect().then(function (c) {
      if (forceRenew && c.stream && typeof c.stream.clearSlbCache === 'function') {
        c.stream.clearSlbCache();
      }
      var refreshChPromise = Promise.resolve();
      if (forceRenew && sess.item && sess.item.channelCode && c.live && typeof c.live.getLiveData === 'function') {
        refreshChPromise = c.live.getLiveData({ columnId: 76182 }).then(function (ld) {
          var list = (ld && (ld.liveList || (ld.data && ld.data.liveList) || ld.channels)) || [];
          for (var li = 0; li < list.length; li++) {
            var cand = list[li];
            if (cand && String(cand.channelCode || '') === String(sess.item.channelCode)) {
              if (Array.isArray(cand.liveAddressList) && cand.liveAddressList.length) {
                sess.item.liveAddressList = cand.liveAddressList;
              }
              break;
            }
          }
        }).catch(function () {});
      }
      return refreshChPromise.then(function () {
        return c.stream.getSlbInfo({ forceRefresh: !!forceRenew });
      }).then(function (slb) {
        var nextSession = c.stream.createCflSession('live', sess.item, slb);
        if (!nextSession || !nextSession.manifestRequest) {
          throw new Error('No se pudo renovar la sesión en vivo');
        }
        sess.session = nextSession;
        sess.startedAt = Date.now();
        syncLiveMetaToNative(sess);
        return nextSession;
      });
    }).then(function (s) {
      sess.renewPromise = null;
      return s;
    }, function (err) {
      sess.renewPromise = null;
      throw err;
    });
    return sess.renewPromise;
  }

  w.__xeExoBridgeCall = function (reqId, type, sid, arg, failedHost) {
    try {
      var sess = sessions[sid];
      if (!sess || sess.stopped) {
        resolveBridgeReq(reqId, { error: 'Sesión detenida' });
        return;
      }

      if (type === 'vodSeg') {
        var idx = parseInt(arg, 10);
        var seg = sess.segments && sess.segments[idx];
        if (!seg) {
          resolveBridgeReq(reqId, { error: 'Segmento fuera de rango: ' + arg });
          return;
        }
        renewVodSessionIfNeeded(sess, failedHost || '').then(function (activeSession) {
          if (!activeSession || typeof activeSession.mediaRequest !== 'function') {
            resolveBridgeReq(reqId, { error: 'Sin sesión SLB activa' });
            return;
          }
          var req = activeSession.mediaRequest('bytes=' + seg.start + '-' + seg.end);
          resolveBridgeReq(reqId, {
            url: req.url,
            headers: stripRangeHeaderObj(req.headers),
            start: seg.start,
            end: seg.end,
            host: activeSession.host || ''
          });
        }, function (err) {
          resolveBridgeReq(reqId, { error: String((err && err.message) || err || 'Error renovando sesión') });
        });
        return;
      }

      if (type === 'live_manifest') {
        var buildManifestPayload = function (liveSess) {
          var expSec = Number((liveSess && liveSess.expired) || 0);
          if (arg && /^https?:\/\//i.test(arg)) {
            var varReq = typeof liveSess.segmentRequest === 'function'
              ? liveSess.segmentRequest(arg)
              : { url: arg, headers: (liveSess.manifestRequest() && liveSess.manifestRequest().headers) || {} };
            return { url: varReq.url, headers: varReq.headers || {}, expiredSec: expSec };
          }
          var mReq = liveSess.manifestRequest();
          return { url: mReq.url, headers: mReq.headers || {}, expiredSec: expSec };
        };
        if (!liveSessionNeedsRenew(sess, !!failedHost)) {
          resolveBridgeReq(reqId, buildManifestPayload(sess.session));
          return;
        }
        renewLiveSessionIfNeeded(sess, !!failedHost).then(function (liveSess) {
          resolveBridgeReq(reqId, buildManifestPayload(liveSess));
        }, function (err) {
          resolveBridgeReq(reqId, { error: String((err && err.message) || err || 'Error manifiesto en vivo') });
        });
        return;
      }

      if (type === 'live_segment') {
        if (!liveSessionNeedsRenew(sess, !!failedHost)) {
          var fastSegReq = sess.session.segmentRequest(arg);
          resolveBridgeReq(reqId, {
            url: fastSegReq.url,
            headers: fastSegReq.headers || {},
            expiredSec: Number((sess.session && sess.session.expired) || 0)
          });
          return;
        }
        renewLiveSessionIfNeeded(sess, !!failedHost).then(function (liveSess) {
          var sReq = liveSess.segmentRequest(arg);
          resolveBridgeReq(reqId, {
            url: sReq.url,
            headers: sReq.headers || {},
            expiredSec: Number((liveSess && liveSess.expired) || 0)
          });
        }, function (err) {
          resolveBridgeReq(reqId, { error: String((err && err.message) || err || 'Error segmento en vivo') });
        });
        return;
      }

      resolveBridgeReq(reqId, { error: 'Tipo de petición no soportado: ' + type });
    } catch (e) {
      resolveBridgeReq(reqId, { error: String((e && e.message) || e || 'Error interno') });
    }
  };

  function applyDuration(state, rawDurSec) {
    if (!state || !(rawDurSec > 0) || !isFinite(rawDurSec)) return;
    var comp = Number(state.computedDurSec || 0);
    if (comp > 60) {
      var minAccepted = Math.max(30, comp * 0.25);
      if (rawDurSec < minAccepted) return;
    }
    state.durSec = rawDurSec;
  }

  w.__xeExoNativeEvent = function (evName, payload) {
    var state = current;
    if (!state || state.stopped) return;
    payload = payload || {};

    if (evName === 'progress') {
      var pos = Math.max(0, Number(payload.positionMs || 0) / 1000);
      var dur = Math.max(0, Number(payload.durationMs || 0) / 1000);
      applyDuration(state, dur);
      var effDur = Number(state.durSec || state.computedDurSec || 0);
      if (effDur > 0 && pos > effDur) pos = effDur;
      state.posSec = pos;
      state.paused = !payload.isPlaying && state.hasPlayed;
      w.__simulatedCurrentTime = pos;
      if (payload.isPlaying && state.hasPlayed && state.startedAt && (Date.now() - state.startedAt > 15000)) {
        state.liveRetries = 0;
        state.vodRetries = 0;
      }
      if (typeof w.__xuperUpdateProgress === 'function' && state.mode.indexOf('vod') === 0) {
        try { w.__xuperUpdateProgress(pos, effDur); } catch (_) {}
      }
      return;
    }

    if (evName === 'state') {
      var st = payload.state || '';
      var isPl = !!payload.isPlaying;
      if (typeof payload.durationMs === 'number' && payload.durationMs > 0) {
        applyDuration(state, payload.durationMs / 1000);
      }
      if (typeof payload.positionMs === 'number' && payload.positionMs >= 0) {
        var stPos = payload.positionMs / 1000;
        var stDur = Number(state.durSec || state.computedDurSec || 0);
        if (stDur > 0 && stPos > stDur) stPos = stDur;
        state.posSec = stPos;
        if (state.mode.indexOf('vod') === 0) w.__simulatedCurrentTime = stPos;
      }
      if (st === 'buffering') {
        state.buffering = true;
        if (!state.hasPlayed) notifyStatusText('Cargando vídeo…');
      } else if (st === 'ready') {
        state.buffering = false;
        state.paused = !isPl;
        if (!state.hasPlayed && isPl) {
          onFirstPlaying(state);
        } else if (state.hasPlayed) {
          notifyStatusText('');
        }
        syncPlayPauseDom(state.paused);
      } else if (st === 'ended') {
        var prematureVodEnd = (state.mode === 'vod-ts' && state.computedDurSec > 300 && state.posSec < 15);
        state.paused = true;
        syncPlayPauseDom(true);
        if (!prematureVodEnd && state.mode.indexOf('vod') === 0 && w.CactusPlaybackActions && typeof w.CactusPlaybackActions.completed === 'function') {
          try { w.CactusPlaybackActions.completed(); } catch (_) {}
        }
      }
      if (isPl && !state.hasPlayed) {
        onFirstPlaying(state);
      }
      return;
    }

    if (evName === 'tracks') {
      state.audioTracks = Array.isArray(payload.audio) ? payload.audio : [];
      state.textTracks = Array.isArray(payload.text) ? payload.text : [];
      autoSelectPreferredAudio(state);
      if (typeof w.__xeOnExoTracksUpdated === 'function') {
        try { w.__xeOnExoTracksUpdated(state.audioTracks, state.textTracks); } catch (_) {}
      }
      return;
    }

    if (evName === 'cues') {
      if (state.nativeTextEnabled) {
        state.cues = Array.isArray(payload.cues) ? payload.cues : [];
        if (typeof w.__xeRenderExternalCueText === 'function') {
          try { w.__xeRenderExternalCueText(state.cues.join('\n')); } catch (_) {}
        }
      }
      return;
    }

    if (evName === 'firstFrame') {
      state.firstFrame = true;
      if (state.frameTimer) { clearTimeout(state.frameTimer); state.frameTimer = null; }
      if (!state.hasPlayed) completeFirstPlaying(state);
      return;
    }

    if (evName === 'error') {
      handleNativeError(state, payload);
    }
  };

  w.__xeExoBinaryCallback = function (reqId, b64, errMsg, status) {
    var cb = binaryCallbacks[reqId];
    if (!cb) return;
    delete binaryCallbacks[reqId];
    if (errMsg || !b64) {
      var e = new Error(errMsg || ('HTTP ' + (status || 0)));
      e.status = Number(status || 0);
      cb.reject(e);
      return;
    }
    try {
      var bin = w.atob(b64);
      var len = bin.length;
      var bytes = new Uint8Array(len);
      for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
      cb.resolve(bytes.buffer);
    } catch (decErr) {
      cb.reject(decErr);
    }
  };

  function fetchBinary(req) {
    var b = bridge();
    if (!b || typeof b.fetchBinaryAsync !== 'function' || !req || !req.url) {
      return Promise.reject(new Error('fetchBinaryAsync no disponible'));
    }
    var reqId = ++binaryReqSeq;
    return new Promise(function (resolve, reject) {
      binaryCallbacks[reqId] = { resolve: resolve, reject: reject };
      try {
        b.fetchBinaryAsync(reqId, String(req.url), JSON.stringify(req.headers || {}));
      } catch (e) {
        delete binaryCallbacks[reqId];
        reject(e);
      }
    });
  }

  function warmUrl(req) {
    var b = bridge();
    if (!b || typeof b.warmUrl !== 'function' || !req || !req.url) return false;
    try {
      b.warmUrl(String(req.url), JSON.stringify(req.headers || {}));
      return true;
    } catch (_) {
      return false;
    }
  }

  // Películas/series (.ts): no se da por iniciada la reproducción hasta que ExoPlayer
  // dibuja el primer cuadro. Si suena audio pero no llega imagen (códec no soportado),
  // se rechaza y el motor VOD vuelve al reproductor clásico.
  var FIRST_FRAME_WAIT_MS = 6000;

  function failVodNoFrame(state) {
    var rej = state._rejectStart;
    state._rejectStart = null;
    state._resolveStart = null;
    stop();
    if (rej) {
      try { rej(new Error('ExoPlayer sin imagen (el video no se pudo decodificar)')); } catch (_) {}
    }
  }

  function onFirstPlaying(state) {
    if (!state || state.stopped || current !== state || state.hasPlayed) return;
    if (state.mode === 'vod-ts' && !state.firstFrame) {
      state.playingSeen = true;
      if (!state.frameTimer) {
        state.frameTimer = setTimeout(function () {
          state.frameTimer = null;
          if (state.stopped || current !== state || state.hasPlayed || state.firstFrame) return;
          failVodNoFrame(state);
        }, FIRST_FRAME_WAIT_MS);
      }
      return;
    }
    completeFirstPlaying(state);
  }

  function completeFirstPlaying(state) {
    if (!state || state.stopped || current !== state || state.hasPlayed) return;
    if (state.frameTimer) { clearTimeout(state.frameTimer); state.frameTimer = null; }
    state.hasPlayed = true;
    state.paused = false;
    state.buffering = false;
    w.__liveHasPlayed = true;
    w.__liveConnecting = false;
    try { if (w.XeTiming) w.XeTiming.log('exo ▶ reproduciendo', true); } catch (_) {}
    if (w.CactusProgress && typeof w.CactusProgress.ready === 'function') {
      try { w.CactusProgress.ready(); } catch (_) {}
    }
    if (typeof w.__onStreamPlaying === 'function') {
      try { w.__onStreamPlaying(); } catch (_) {}
    }
    if (typeof w.__xeOnExoLivePlaying === 'function' && state.mode && state.mode.indexOf('live') === 0) {
      try { w.__xeOnExoLivePlaying(); } catch (_) {}
    }
    notifyStatusText('');
    syncBounds(true);
    syncPlayPauseDom(false);
    if (state._resolveStart) {
      var res = state._resolveStart;
      state._resolveStart = null;
      state._rejectStart = null;
      res(true);
    }
  }

  function unwrapRelayUrl(rawUrl) {
    var u = String(rawUrl || '');
    if (!u) return '';
    try {
      var rb = (w.XuperRelay && typeof w.XuperRelay.relayBase === 'function') ? w.XuperRelay.relayBase() : '';
      if ((rb && u.indexOf(rb + '/stream?') === 0) || /^https?:\/\/[^\/]+\/stream\?/i.test(u)) {
        var q = u.slice(u.indexOf('?') + 1);
        var parts = q.split('&');
        for (var i = 0; i < parts.length; i++) {
          var kv = parts[i].split('=');
          if (kv[0] === 'url' && kv[1]) return decodeURIComponent(kv[1]);
        }
      }
    } catch (_) {}
    var mW = /^https:\/\/[^\/]+\.workers\.dev\/(?:stream\?url=)?(.+)$/i.exec(u);
    if (mW) {
      try {
        var dec = decodeURIComponent(mW[1]);
        if (/^https?:\/\//i.test(dec)) return dec;
      } catch (_) {}
      if (/^https?:\/\//i.test(mW[1])) return mW[1];
    }
    return u;
  }

  function attachRelayHeadersIfNeeded(targetUrl, hdrs) {
    var out = {};
    if (hdrs && typeof hdrs === 'object') {
      for (var k in hdrs) {
        if (Object.prototype.hasOwnProperty.call(hdrs, k)) out[k] = hdrs[k];
      }
    }
    try {
      var rb = (w.XuperRelay && typeof w.XuperRelay.relayBase === 'function') ? w.XuperRelay.relayBase() : '';
      if (rb && targetUrl && String(targetUrl).indexOf(rb + '/stream?') === 0) {
        var ro = new URL(rb, w.location.href).origin;
        if (ro) {
          if (!out.Origin && !out.origin) out.Origin = ro;
          if (!out.Referer && !out.referer) out.Referer = ro + '/';
        }
      }
    } catch (_) {}
    return out;
  }

  function handleNativeError(state, payload) {
    if (!state || state.stopped || current !== state) return;
    var msg = (payload && payload.message) ? String(payload.message) : 'Error de reproducción nativo';
    var b = bridge();
    var isCodecOrDrm = /codec|decod|mediacodec|drm|widevine|clearkey|no soportado|sin imagen/i.test(msg);

    // 1) Respaldo MP4 directo -> URL Worker
    if (state.mode === 'vod-mp4' && state.fallbackUrl && !state.usedFallback && b) {
      state.usedFallback = true;
      try {
        b.openMedia(JSON.stringify({
          mode: 'vod',
          url: state.fallbackUrl,
          startPositionMs: Math.round((state.posSec || state.startSec || 0) * 1000),
          headers: attachRelayHeadersIfNeeded(state.fallbackUrl, {})
        }));
        return;
      } catch (_) {}
    }

    // 2) Respaldo Live directo -> XuperRelay (si el CDN bloquea IP directa)
    if (state.mode === 'live-direct' && !state.usedFallback && b &&
        w.XuperRelay && typeof w.XuperRelay.streamUrl === 'function' &&
        typeof w.XuperRelay.relayBase === 'function' && w.XuperRelay.relayBase()) {
      var relayUrl = w.XuperRelay.streamUrl({
        url: state.rawUrl,
        referer: state.referer || '',
        origin: state.origin || '',
        userAgent: state.userAgent || ''
      });
      if (relayUrl && relayUrl !== state.rawUrl) {
        state.usedFallback = true;
        try {
          b.openMedia(JSON.stringify({
            mode: 'live',
            url: relayUrl,
            mimeType: state.mimeType || '',
            drmScheme: state.drmScheme || '',
            drmLicenseUri: state.drmLicenseUri || '',
            clearKeys: state.clearKeys || null,
            headers: attachRelayHeadersIfNeeded(relayUrl, {})
          }));
          return;
        } catch (_) {}
      }
    }

    // 2b) Reintento post-inicio en vivo directo si hubo caída temporal de red
    if (state.mode === 'live-direct' && state.hasPlayed && !isCodecOrDrm && (state.liveRetries || 0) < 2 && b) {
      state.liveRetries = (state.liveRetries || 0) + 1;
      notifyStatusText('Reconectando señal…');
      var recDirectUrl = state.usedFallback && w.XuperRelay && typeof w.XuperRelay.streamUrl === 'function' && w.XuperRelay.relayBase && w.XuperRelay.relayBase()
        ? w.XuperRelay.streamUrl({ url: state.rawUrl, referer: state.referer || '', origin: state.origin || '', userAgent: state.userAgent || '' })
        : state.rawUrl;
      var recDirectHdrs = {};
      if (state.referer) recDirectHdrs.Referer = state.referer;
      if (state.origin) recDirectHdrs.Origin = state.origin;
      if (state.userAgent) recDirectHdrs['User-Agent'] = state.userAgent;
      setTimeout(function () {
        if (state.stopped || current !== state) return;
        try {
          b.openMedia(JSON.stringify({
            mode: 'live',
            url: recDirectUrl,
            mimeType: state.mimeType || '',
            drmScheme: state.drmScheme || '',
            drmLicenseUri: state.drmLicenseUri || '',
            clearKeys: state.clearKeys || null,
            headers: attachRelayHeadersIfNeeded(recDirectUrl, recDirectHdrs)
          }));
        } catch (_) {}
      }, 650);
      return;
    }

    // 3) Reintento Live Portal con renovación forzada de SLB/digest
    if (state.mode === 'live-portal' && !isCodecOrDrm && (state.liveRetries || 0) < 2 && b) {
      var liveBase = proxyBase();
      if (liveBase) {
        state.liveRetries = (state.liveRetries || 0) + 1;
        notifyStatusText('Reconectando señal…');
        renewLiveSessionIfNeeded(state, true).then(function () {
          if (state.stopped || current !== state) return;
          b.openMedia(JSON.stringify({
            mode: 'live',
            url: liveBase + '/live/' + state.sid + '/playlist.m3u8',
            mimeType: 'application/x-mpegURL',
            headers: {}
          }));
        }, function () {
          if (state.stopped || current !== state) return;
          var rej1 = state._rejectStart;
          state._rejectStart = null;
          state._resolveStart = null;
          stop();
          if (rej1) {
            try { rej1(new Error(msg)); } catch (_) {}
          } else if (typeof w.__onStreamError === 'function') {
            try { w.__onStreamError(msg); } catch (_) {}
          }
        });
        return;
      }
    }

    // 4) Reintento post-inicio VOD TS con renovación SLB
    if (state.mode === 'vod-ts' && state.hasPlayed && !isCodecOrDrm && (state.vodRetries || 0) < 2 && b) {
      var vodBase = proxyBase();
      if (vodBase) {
        state.vodRetries = (state.vodRetries || 0) + 1;
        notifyStatusText('Reanudando reproducción…');
        renewVodSessionIfNeeded(state, 'retry').then(function () {
          if (state.stopped || current !== state) return;
          b.openMedia(JSON.stringify({
            mode: 'vod',
            url: vodBase + '/vod/' + state.sid + '/playlist.m3u8',
            mimeType: 'application/x-mpegURL',
            startPositionMs: Math.max(0, Math.round((state.posSec || state.startSec || 0) * 1000)),
            headers: {}
          }));
        }, function () {
          if (state.stopped || current !== state) return;
          stop();
          if (typeof w.__onStreamError === 'function') {
            try { w.__onStreamError(msg); } catch (_) {}
          }
        });
        return;
      }
    }

    var rej = state._rejectStart;
    state._rejectStart = null;
    state._resolveStart = null;
    stop();
    if (rej) {
      try { rej(new Error(msg)); } catch (_) {}
    } else if (typeof w.__onStreamError === 'function') {
      try { w.__onStreamError(msg); } catch (_) {}
    }
  }

  function startSessionBase(mode, extra) {
    stop();
    var b = bridge();
    if (!b) return null;
    var sid = 'exo_' + (++sidCounter) + '_' + Date.now();
    var startPosSec = Number((extra && extra.startSec) || 0);
    var initDurSec = Number((extra && extra.duration) || 0);
    var compDurSec = Number((extra && extra.computedDurSec) || initDurSec || 0);
    if (mode.indexOf('vod') === 0) {
      w.__simulatedCurrentTime = startPosSec;
    }
    var state = {
      sid: sid,
      mode: mode,
      stopped: false,
      hasPlayed: false,
      paused: false,
      buffering: true,
      posSec: startPosSec,
      durSec: initDurSec,
      computedDurSec: compDurSec,
      startSec: startPosSec,
      audioTracks: [],
      textTracks: [],
      cues: [],
      nativeTextEnabled: false,
      audioAutoApplied: false,
      startedAt: Date.now(),
      player: (extra && extra.player) || null,
      segments: (extra && extra.segments) || null,
      session: (extra && extra.session) || null,
      item: (extra && extra.item) || null,
      renewSession: (extra && extra.renewSession) || null,
      rawUrl: (extra && extra.rawUrl) || '',
      fallbackUrl: (extra && extra.fallbackUrl) || '',
      mimeType: (extra && extra.mimeType) || '',
      drmScheme: (extra && extra.drmScheme) || '',
      drmLicenseUri: (extra && extra.drmLicenseUri) || '',
      clearKeys: (extra && extra.clearKeys) || null,
      referer: (extra && extra.referer) || '',
      origin: (extra && extra.origin) || '',
      userAgent: (extra && extra.userAgent) || '',
      usedFallback: false,
      liveRetries: 0,
      vodRetries: 0
    };
    current = state;
    sessions[sid] = state;
    w.__xeManualAudioSelected = false;
    setTransparentClasses(true);
    hideHtmlPlayerElement();
    startBoundsWatcher(state);
    syncBounds(true);
    return state;
  }

  function findStartSegmentIndex(segments, startSec) {
    if (!segments || !segments.length || !(startSec > 0)) return 0;
    var acc = 0;
    for (var i = 0; i < segments.length; i++) {
      var dur = Number(segments[i].duration || 4);
      if (!(dur > 0)) dur = 4;
      if (acc + dur > startSec) return i;
      acc += dur;
    }
    return Math.max(0, segments.length - 1);
  }

  function startVod(player, info) {
    if (!available() || !player || !player.segments || !player.segments.length) {
      return Promise.reject(new Error('ExoPlayer no disponible para VOD TS'));
    }
    var base = proxyBase();
    if (!base) return Promise.reject(new Error('Servidor local ExoPlayer no iniciado'));

    var startSec = Number((info && (info.startTime || info.resume)) || player.startTime || player.resume || 0);
    var segDurSum = 0;
    for (var sdi = 0; sdi < player.segments.length; sdi++) {
      var sd = Number(player.segments[sdi].duration || 0);
      if (sd > 0 && isFinite(sd)) segDurSum += sd;
    }
    var knownDur = Number(player.duration || (info && info.duration) || 0);
    if (!(knownDur > 0) && segDurSum > 0) knownDur = Math.round(segDurSum);

    var state = startSessionBase('vod-ts', {
      player: player,
      segments: player.segments,
      session: player.session,
      item: player.item || (info && info.item) || null,
      startSec: startSec,
      duration: knownDur,
      computedDurSec: knownDur
    });
    if (!state) return Promise.reject(new Error('No se pudo crear sesión ExoPlayer'));

    if (typeof w.__xuperUpdateProgress === 'function' && knownDur > 0) {
      try { w.__xuperUpdateProgress(startSec, knownDur); } catch (_) {}
    }

    try { if (w.XeTiming) w.XeTiming.log('exo vod-ts: registrando playlist (' + player.segments.length + ' segs)'); } catch (_) {}
    var m3u8 = buildVodPlaylist(state.sid, base, player.segments);
    var b = bridge();
    if (typeof b.registerVodSession === 'function') {
      var startIdx = findStartSegmentIndex(player.segments, startSec);
      var compactSegs = [];
      for (var si = 0; si < player.segments.length; si++) {
        compactSegs.push([Number(player.segments[si].start || 0), Number(player.segments[si].end || 0)]);
      }
      var seedUrl = '';
      var seedHeaders = {};
      var seedHost = '';
      var seedExp = 0;
      try {
        if (player.session && typeof player.session.mediaRequest === 'function') {
          var firstSeg = player.segments[startIdx] || player.segments[0];
          var sReq = player.session.mediaRequest('bytes=' + firstSeg.start + '-' + firstSeg.end);
          seedUrl = (sReq && sReq.url) || '';
          seedHeaders = stripRangeHeaderObj(sReq && sReq.headers);
          seedHost = player.session.host || '';
          seedExp = Number(player.session.expired || 0);
        }
      } catch (_) {}
      try {
        b.registerVodSession(state.sid, JSON.stringify({
          m3u8: m3u8,
          startIdx: startIdx,
          url: seedUrl,
          headers: seedHeaders,
          host: seedHost,
          startedAt: state.startedAt,
          expiredSec: seedExp,
          segments: compactSegs
        }));
      } catch (_) {
        b.registerVodPlaylist(state.sid, m3u8);
      }
    } else {
      b.registerVodPlaylist(state.sid, m3u8);
    }
    if (w.CactusProgress && typeof w.CactusProgress.loading === 'function') {
      try { w.CactusProgress.loading(); } catch (_) {}
    }
    notifyStatusText('Iniciando vídeo…');

    return new Promise(function (resolve, reject) {
      state._resolveStart = resolve;
      state._rejectStart = reject;
      try {
        b.openMedia(JSON.stringify({
          mode: 'vod',
          url: base + '/vod/' + state.sid + '/playlist.m3u8',
          mimeType: 'application/x-mpegURL',
          startPositionMs: Math.max(0, Math.round(startSec * 1000)),
          headers: {}
        }));
      } catch (e) {
        stop();
        reject(e);
      }
    });
  }

  function startVodMp4(opts) {
    if (!available() || !opts || !(opts.rawUrl || opts.url)) {
      return Promise.reject(new Error('ExoPlayer no disponible para MP4'));
    }
    var startSec = Number(opts.startTime || opts.resume || 0);
    var primaryUrl = opts.rawUrl || opts.url;
    var fbUrl = (opts.fallbackUrl && opts.fallbackUrl !== primaryUrl) ? opts.fallbackUrl : '';
    var state = startSessionBase('vod-mp4', {
      rawUrl: primaryUrl,
      fallbackUrl: fbUrl,
      startSec: startSec,
      duration: Number(opts.duration || 0),
      item: opts.item || null
    });
    if (!state) return Promise.reject(new Error('No se pudo iniciar ExoPlayer MP4'));
    notifyStatusText('Iniciando vídeo…');

    return new Promise(function (resolve, reject) {
      state._resolveStart = resolve;
      state._rejectStart = reject;
      try {
        bridge().openMedia(JSON.stringify({
          mode: 'vod',
          url: primaryUrl,
          startPositionMs: Math.max(0, Math.round(startSec * 1000)),
          headers: attachRelayHeadersIfNeeded(primaryUrl, (opts.rawUrl && opts.headers) ? opts.headers : {})
        }));
      } catch (e) {
        state._rejectStart = null;
        state._resolveStart = null;
        stop();
        reject(e);
      }
    });
  }

  function startLivePortal(opts) {
    if (!available() || !opts || !opts.item) {
      return Promise.reject(new Error('ExoPlayer no disponible para Live Portal'));
    }
    var base = proxyBase();
    if (!base) return Promise.reject(new Error('Servidor local ExoPlayer no iniciado'));

    var state = startSessionBase('live-portal', { item: opts.item });
    if (!state) return Promise.reject(new Error('No se pudo crear sesión Live ExoPlayer'));
    var b = bridge();
    b.registerLiveSession(state.sid);
    notifyStatusText('Cargando ' + (opts.title || 'señal') + '…');

    return renewLiveSessionIfNeeded(state, false).then(function () {
      if (state.stopped || current !== state) throw new Error('Cambio de canal cancelado.');
      return new Promise(function (resolve, reject) {
        state._resolveStart = resolve;
        state._rejectStart = reject;
        try {
          b.openMedia(JSON.stringify({
            mode: 'live',
            url: base + '/live/' + state.sid + '/playlist.m3u8',
            mimeType: 'application/x-mpegURL',
            headers: {}
          }));
        } catch (e) {
          state._rejectStart = null;
          state._resolveStart = null;
          stop();
          reject(e);
        }
      });
    }, function (err) {
      if (!state.stopped && current === state) {
        state._rejectStart = null;
        state._resolveStart = null;
        stop();
      }
      throw err;
    });
  }

  function startLiveDirect(opts) {
    if (!available() || !opts || !opts.url) {
      return Promise.reject(new Error('ExoPlayer no disponible para Live directo'));
    }
    var cleanUrl = unwrapRelayUrl(opts.url);
    var cleanLower = String(cleanUrl || '').toLowerCase();
    var hasHlsExt = /\.m3u8(?:$|[?#])|[?&](?:type|output|format)=m3u8\b|\/hls\//i.test(cleanLower);
    var hasDashExt = /\.mpd(?:$|[?#])|\/manifest(?:\.mpd)?(?:$|[?#])/i.test(cleanLower);
    var mime = '';
    if (opts.isDash || hasDashExt || (opts.drmScheme && !hasHlsExt && !opts.isHls)) mime = 'application/dash+xml';
    else if (opts.isHls || hasHlsExt) mime = 'application/x-mpegURL';

    var rawHdrs = {};
    if (opts.referer) rawHdrs.Referer = opts.referer;
    if (opts.origin) rawHdrs.Origin = opts.origin;
    if (opts.userAgent) rawHdrs['User-Agent'] = opts.userAgent;
    var hdrs = attachRelayHeadersIfNeeded(opts.url, rawHdrs);

    var state = startSessionBase('live-direct', {
      rawUrl: opts.url,
      mimeType: mime,
      drmScheme: opts.drmScheme || '',
      drmLicenseUri: opts.drmLicenseUri || '',
      clearKeys: opts.clearKeys || null,
      referer: opts.referer || '',
      origin: opts.origin || '',
      userAgent: opts.userAgent || ''
    });
    if (!state) return Promise.reject(new Error('No se pudo crear sesión Live directa'));
    notifyStatusText('Cargando ' + (opts.title || 'señal') + '…');

    return new Promise(function (resolve, reject) {
      state._resolveStart = resolve;
      state._rejectStart = reject;
      try {
        bridge().openMedia(JSON.stringify({
          mode: 'live',
          url: opts.url,
          mimeType: mime,
          drmScheme: opts.drmScheme || '',
          drmLicenseUri: opts.drmLicenseUri || '',
          clearKeys: opts.clearKeys || null,
          headers: hdrs
        }));
      } catch (e) {
        state._rejectStart = null;
        state._resolveStart = null;
        stop();
        reject(e);
      }
    });
  }

  function stop() {
    var old = current;
    current = null;
    lastBoundsKey = '';
    if (old) {
      old.stopped = true;
      if (old.frameTimer) { clearTimeout(old.frameTimer); old.frameTimer = null; }
      stopBoundsWatcher(old);
      delete sessions[old.sid];
      if (old._rejectStart) {
        try { old._rejectStart(new Error('Reproducción cancelada.')); } catch (_) {}
        old._rejectStart = null;
        old._resolveStart = null;
      }
    }
    setTransparentClasses(false);
    var b = bridge();
    if (b) {
      if (typeof b.setAudioBoost === 'function') {
        try { b.setAudioBoost('off'); } catch (_) {}
      }
      try { b.stop(); } catch (_) {}
      try { b.setVideoBounds(0, 0, 0, 0, w.innerWidth || 1, w.innerHeight || 1, false, false); } catch (_) {}
    }
  }

  function isActive() {
    return !!(current && !current.stopped);
  }

  function isPaused() {
    return !current || !!current.paused;
  }

  function play() {
    var b = bridge();
    if (!current || !b) return;
    current.paused = false;
    syncPlayPauseDom(false);
    try { b.play(); } catch (_) {}
  }

  function pause() {
    var b = bridge();
    if (!current || !b) return;
    current.paused = true;
    syncPlayPauseDom(true);
    try { b.pause(); } catch (_) {}
  }

  function seekTo(sec) {
    var b = bridge();
    if (!current || !b) return;
    var s = Math.max(0, Number(sec) || 0);
    current.posSec = s;
    try { b.seekTo(Math.round(s * 1000)); } catch (_) {}
  }

  function getCurrentTime() {
    return current ? Number(current.posSec || 0) : 0;
  }

  function getDuration() {
    return current ? Number(current.durSec || 0) : 0;
  }

  function setAspect(mode) {
    var b = bridge();
    if (b && typeof b.setResizeMode === 'function') {
      try { b.setResizeMode(mode || 'contain'); } catch (_) {}
    }
  }

  function setAudioBoost(level) {
    var b = bridge();
    if (!b || typeof b.setAudioBoost !== 'function') return false;
    try {
      b.setAudioBoost(String(level || 'off'));
      return true;
    } catch (_) {
      return false;
    }
  }

  function getAudioTracks() {
    return (current && current.audioTracks) ? current.audioTracks.slice() : [];
  }

  function setAudioTrack(index, langCode) {
    w.__xeManualAudioSelected = true;
    var b = bridge();
    if (b && typeof b.selectAudioTrack === 'function') {
      try { b.selectAudioTrack(Number(index) || 0, String(langCode || '')); } catch (_) {}
    }
  }

  function getTextTracks() {
    return (current && current.textTracks) ? current.textTracks.slice() : [];
  }

  function setTextTrack(index) {
    if (!current) return;
    var idx = Number(index);
    current.nativeTextEnabled = idx >= 0;
    if (!current.nativeTextEnabled) current.cues = [];
    var b = bridge();
    if (b && typeof b.selectTextTrack === 'function') {
      try { b.selectTextTrack(isNaN(idx) ? -1 : idx); } catch (_) {}
    }
  }

  function setLandscapeMode(landscape) {
    var b = bridge();
    if (b && typeof b.setLandscapeMode === 'function') {
      try { b.setLandscapeMode(!!landscape); } catch (_) {}
    }
  }

  function getStateMeta() {
    if (!current || current.stopped) return null;
    return {
      sid: current.sid,
      mode: current.mode,
      hasPlayed: !!current.hasPlayed,
      paused: !!current.paused,
      rawUrl: current.rawUrl || ''
    };
  }

  w.XeExoPlayer = {
    version: '1.3.0',
    available: available,
    isActive: isActive,
    isPaused: isPaused,
    getStateMeta: getStateMeta,
    fetchBinary: fetchBinary,
    warmUrl: warmUrl,
    startVod: startVod,
    startVodMp4: startVodMp4,
    startLivePortal: startLivePortal,
    startLiveDirect: startLiveDirect,
    stop: stop,
    play: play,
    pause: pause,
    seekTo: seekTo,
    getCurrentTime: getCurrentTime,
    getDuration: getDuration,
    setAspect: setAspect,
    setAudioBoost: setAudioBoost,
    getAudioTracks: getAudioTracks,
    setAudioTrack: setAudioTrack,
    getTextTracks: getTextTracks,
    setTextTrack: setTextTrack,
    syncBounds: syncBounds,
    setLandscapeMode: setLandscapeMode
  };
})(window, document);
