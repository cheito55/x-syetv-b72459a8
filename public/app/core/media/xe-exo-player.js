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
  // Cambio de canal en maximizado: la superficie nativa no se oculta mientras llega el canal nuevo
  // (igual que en TV, donde el reproductor sigue maximizado y solo cambia la señal).
  var boundsHold = false;
  var boundsHoldTimer = null;

  function bridge() {
    return w.XeAndroidExo || null;
  }

  function available() {
    var mode = 'auto';
    try { mode = String((w.localStorage && w.localStorage.getItem('xuper_exo_mode')) || 'auto').toLowerCase(); } catch (_) {}
    // 'web' = el usuario forzó el reproductor web. 'auto' (por defecto) = dentro del APK se usa ExoPlayer
    // (puente window.XeAndroidExo) y fuera del APK (navegador, PWA, Tizen, webOS) no hay puente -> web.
    // Si ExoPlayer falla con un contenido, VOD/series caen solos al reproductor web (xe-vod-engine).
    if (mode === 'web') return false;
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

  function setTransparentClasses(on, mode) {
    var active = !!on;
    var isHomeInline = active && mode === 'inline-live';
    var root = d.documentElement;
    var sp = d.getElementById('screen-player');
    if (root) {
      root.classList.toggle('cactus-av-active', active && !isHomeInline);
      root.classList.toggle('cactus-av-home-live', isHomeInline);
    }
    if (d.body) {
      d.body.classList.toggle('cactus-av-active', active && !isHomeInline);
      d.body.classList.toggle('cactus-av-home-live', isHomeInline);
    }
    if (sp) sp.classList.toggle('cactus-av-active', active && !isHomeInline);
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
      try { if (w.XuperRelay && w.XuperRelay.destroyHls) w.XuperRelay.destroyHls(pe); } catch (_) {}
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
      if (boundsHold) return;
      if (lastBoundsKey !== 'hidden' || force) {
        lastBoundsKey = 'hidden';
        try { b.setVideoBounds(0, 0, 0, 0, w.innerWidth || 1, w.innerHeight || 1, false, false); } catch (_) {}
      }
      return;
    }
    var off = getIframeOffset();
    var vw = off.topW || w.innerWidth || d.documentElement.clientWidth || 1280;
    var vh = off.topH || w.innerHeight || d.documentElement.clientHeight || 720;

    var sp = d.getElementById('screen-player');
    if (!sp || !sp.classList.contains('is-active')) {
      if (current.mode === 'inline-live') {
        var sh = d.getElementById('screen-home');
        var lm = sh && sh.classList.contains('is-active') ? sh.querySelector('.home-page.is-current .live-main') : null;
        if (lm && typeof lm.getBoundingClientRect === 'function') {
          var lRect = lm.getBoundingClientRect();
          if (lRect && lRect.width > 1 && lRect.height > 1) {
            var lx = Math.round(lRect.left + off.ox);
            var ly = Math.round(lRect.top + off.oy);
            var lw = Math.round(lRect.width);
            var lh = Math.round(lRect.height);
            var lKey = 'inline:' + lx + ',' + ly + ',' + lw + ',' + lh + '/' + vw + 'x' + vh;
            if (force || lastBoundsKey !== lKey) {
              lastBoundsKey = lKey;
              try { b.setVideoBounds(lx, ly, lw, lh, vw, vh, false, true); } catch (_) {}
            }
            return;
          }
        }
      }
      if (lastBoundsKey !== 'hidden' || force) {
        lastBoundsKey = 'hidden';
        try { b.setVideoBounds(0, 0, 0, 0, w.innerWidth || 1, w.innerHeight || 1, false, false); } catch (_) {}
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

  function sendHiddenBounds() {
    var b = bridge();
    if (!b || typeof b.setVideoBounds !== 'function') return;
    lastBoundsKey = 'hidden';
    try { b.setVideoBounds(0, 0, 0, 0, w.innerWidth || 1, w.innerHeight || 1, false, false); } catch (_) {}
  }

  function releaseBoundsHold() {
    boundsHold = false;
    if (boundsHoldTimer) { clearTimeout(boundsHoldTimer); boundsHoldTimer = null; }
  }

  // Si el canal nuevo no llega en 8 s, recién ahí se oculta la superficie.
  function holdSurface() {
    releaseBoundsHold();
    boundsHold = true;
    boundsHoldTimer = setTimeout(function () {
      boundsHoldTimer = null;
      boundsHold = false;
      if (!current || current.stopped) sendHiddenBounds();
    }, 8000);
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
    var latIdx = -1, espIdx = -1, genIdx = -1, engIdx = -1, ptIdx = -1;
    for (var i = 0; i < tracks.length; i++) {
      var code = String(tracks[i].lang || '').toLowerCase();
      var lbl = String(tracks[i].label || '').toLowerCase();
      if (/es[-_]?(419|mx|ar|co|pe|cl|lat)|esl|latino/.test(code) || /latino/.test(lbl)) {
        if (latIdx < 0) latIdx = i;
      } else if (/es[-_]?es|castell|esp(?!l)|spain|españa/.test(code) || /españa|castell/.test(lbl)) {
        if (espIdx < 0) espIdx = i;
      } else if (/^(es|spa)/.test(code) || /español/.test(lbl)) {
        if (genIdx < 0) genIdx = i;
      } else if (/^(en|eng|ing)/.test(code) || /ingl[eé]s|english/.test(lbl)) {
        if (engIdx < 0) engIdx = i;
      } else if (/^(pt|por)/.test(code) || /portugu[eé]s|portuguese|brasil/.test(lbl)) {
        if (ptIdx < 0) ptIdx = i;
      }
    }
    var pref = (typeof w.__xePreferredAudioIdx === 'number') ? w.__xePreferredAudioIdx : 0;
    var pick = -1;
    if (pref === 1) {
      pick = (espIdx >= 0) ? espIdx : ((genIdx >= 0) ? genIdx : ((latIdx >= 0) ? latIdx : -1));
    } else if (pref === 2) {
      pick = engIdx;
    } else if (pref === 3) {
      pick = ptIdx;
    } else {
      pick = (latIdx >= 0) ? latIdx : ((espIdx >= 0) ? espIdx : ((genIdx >= 0) ? genIdx : -1));
    }
    state.audioAutoApplied = true;
    if (pick >= 0 && !tracks[pick].selected) {
      setAudioTrack(pick, tracks[pick].lang || '');
    }
  }

  /* El rango lo pone el servidor local en cada pedido: no debe quedar fijo en las cabeceras. */
  function stripRangeHeaderObj(hdrs) {
    var out = {};
    for (var k in (hdrs || {})) {
      if (Object.prototype.hasOwnProperty.call(hdrs, k) && String(k).toLowerCase() !== 'range') out[k] = hdrs[k];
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
    if (state.mode === 'vod-ts' && state.computedDurSec > 0) return;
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
      if (state.seekTimer || Date.now() < (state.ignoreProgressUntil || 0)) return;
      var pos = Math.max(0, Number(payload.positionMs || 0) / 1000) + (state.offsetSec || 0);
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
      if (typeof payload.positionMs === 'number' && payload.positionMs >= 0 && !state.seekTimer && Date.now() >= (state.ignoreProgressUntil || 0)) {
        var stPos = payload.positionMs / 1000 + (state.offsetSec || 0);
        var stDur = Number(state.durSec || state.computedDurSec || 0);
        if (stDur > 0 && stPos > stDur) stPos = stDur;
        state.posSec = stPos;
        if (state.mode.indexOf('vod') === 0) w.__simulatedCurrentTime = stPos;
      }
      if (st === 'buffering') {
        state.buffering = true;
        if (state.mode === 'inline-live') {
          if (typeof state._inlineOnWaiting === 'function') { try { state._inlineOnWaiting(); } catch (_) {} }
        } else if (!state.hasPlayed) {
          notifyStatusText('Cargando vídeo…');
        }
      } else if (st === 'ready') {
        state.buffering = false;
        state.paused = !isPl;
        if (!state.hasPlayed && isPl) {
          onFirstPlaying(state);
        } else if (state.hasPlayed && state.mode !== 'inline-live') {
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
      if (state.audioPick) setAudioTrack(state.audioPick.index, state.audioPick.lang);
      else autoSelectPreferredAudio(state);
      if (state.offsetSec && state.textPick >= 0) setTextTrack(state.textPick);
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
    setTimeout(function () { if (w.__xeApplyBoostNow) w.__xeApplyBoostNow(); }, 0);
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
    if (state.mode === 'inline-live') {
      if (typeof state._inlineOnPlaying === 'function') {
        try { state._inlineOnPlaying(); } catch (_) {}
      }
      syncBounds(true);
    } else {
      if (w.CactusProgress && typeof w.CactusProgress.ready === 'function') {
        try { w.CactusProgress.ready(); } catch (_) {}
      }
      if (typeof w.__onStreamPlaying === 'function') {
        try { w.__onStreamPlaying(); } catch (_) {}
      }
      notifyStatusText('');
      syncBounds(true);
      syncPlayPauseDom(false);
    }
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

  function normalizeClearKeysMap(ck, licUri) {
    var out = {};
    var count = 0;
    if (ck && typeof ck === 'object') {
      for (var k in ck) {
        if (!Object.prototype.hasOwnProperty.call(ck, k)) continue;
        var kh = String(k || '').replace(/[^0-9a-fA-F]/g, '').toLowerCase();
        var vh = String(ck[k] || '').replace(/[^0-9a-fA-F]/g, '').toLowerCase();
        if (/^[0-9a-f]{32}$/.test(kh) && /^[0-9a-f]{32}$/.test(vh)) {
          out[kh] = vh;
          count++;
        }
      }
    }
    if (!count && licUri) {
      var s = String(licUri);
      var mk = /[?&](?:kid|keyid|id)=([0-9a-fA-F-]{32,36})/i.exec(s);
      var mv = /[?&](?:key|k)=([0-9a-fA-F-]{32,36})/i.exec(s);
      if (mk && mv) {
        var k2 = mk[1].replace(/-/g, '').toLowerCase();
        var v2 = mv[1].replace(/-/g, '').toLowerCase();
        if (/^[0-9a-f]{32}$/.test(k2) && /^[0-9a-f]{32}$/.test(v2)) {
          out[k2] = v2;
          count++;
        }
      }
    }
    return count > 0 ? out : null;
  }

  function isCvattvUrl(u) {
    return /cvattv\.com\.ar/i.test(String(u || ''));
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

    // 2) Respaldo Live directo / inline -> XuperRelay (si el CDN bloquea IP directa) o rotación cvattv
    // Nunca enviar cvattv.com.ar (con o sin tok_) al Worker en EE. UU.: ExoPlayer ya corre en la IP del dispositivo.
    var xeIsCvattv = isCvattvUrl(state.rawUrl);
    if (xeIsCvattv && (state.mode === 'live-direct' || state.mode === 'inline-live') && !state.hasPlayed &&
        Array.isArray(state.cvattvFallbacks) && state.cvattvFallbacks.length && b) {
      var nextCvIdx = Number(state.cvattvFallbackIdx || 0);
      if (nextCvIdx < state.cvattvFallbacks.length) {
        var nextCvUrl = String(state.cvattvFallbacks[nextCvIdx] || '');
        state.cvattvFallbackIdx = nextCvIdx + 1;
        if (nextCvUrl && nextCvUrl !== state.rawUrl) {
          state.rawUrl = nextCvUrl;
          var isEncC = /SA_Live_dash_enc_C/i.test(nextCvUrl) && !xeFlowHasTok(nextCvUrl);
          var cvHdrs = {};
          if (!isEncC) {
            if (state.referer) cvHdrs.Referer = state.referer;
            if (state.origin) cvHdrs.Origin = state.origin;
          }
          if (state.userAgent) cvHdrs['User-Agent'] = state.userAgent;
          try {
            b.openMedia(JSON.stringify({
              mode: 'live',
              url: nextCvUrl,
              mimeType: state.mimeType || 'application/dash+xml',
              drmScheme: state.drmScheme || '',
              drmLicenseUri: state.drmLicenseUri || '',
              clearKeys: state.clearKeys || null,
              headers: attachRelayHeadersIfNeeded(nextCvUrl, cvHdrs)
            }));
            return;
          } catch (_) {}
        }
      }
    }
    if (!xeIsCvattv && (state.mode === 'live-direct' || state.mode === 'inline-live') && !state.usedFallback && b &&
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
          openVodFrom(state, state.posSec || state.startSec || 0);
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

    if (state.mode === 'live-direct' && typeof w.__xeFallbackLiveToWeb === 'function') {
      var webUrl = state.rawUrl;
      var done = state._resolveStart;
      state._resolveStart = null;
      state._rejectStart = null;
      stop();
      if (w.__xeFallbackLiveToWeb(webUrl)) {
        if (done) done();
      } else if (typeof w.__onStreamError === 'function') {
        try { w.__onStreamError(msg); } catch (_) {}
      }
      return;
    }

    var vodRej = null;
    var inlineErrCb = (state.mode === 'inline-live' && typeof state._inlineOnError === 'function') ? state._inlineOnError : null;
    if (state.mode === 'vod-ts' && state._rejectStart) {
      vodRej = state._rejectStart;
      state._rejectStart = null;
      state._resolveStart = null;
    }
    stop();
    if (vodRej) {
      try { vodRej(new Error(msg)); } catch (_) {}
    } else if (state._rejectStart) {
      var rej = state._rejectStart;
      state._resolveStart = null;
      state._rejectStart = null;
      rej(new Error(msg));
    } else if (inlineErrCb) {
      try { inlineErrCb(msg); } catch (_) {}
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
      cvattvFallbacks: (extra && Array.isArray(extra.cvattvFallbacks)) ? extra.cvattvFallbacks.slice() : [],
      cvattvFallbackIdx: 0,
      muted: !!(extra && extra.muted),
      _inlineOnPlaying: (extra && extra.onPlaying) || null,
      _inlineOnWaiting: (extra && extra.onWaiting) || null,
      _inlineOnError: (extra && extra.onError) || null,
      usedFallback: false,
      liveRetries: 0,
      vodRetries: 0
    };
    current = state;
    sessions[sid] = state;
    releaseBoundsHold();
    w.__xeManualAudioSelected = false;
    setTransparentClasses(true, mode);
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
    if (w.CactusProgress && typeof w.CactusProgress.loading === 'function') {
      try { w.CactusProgress.loading(); } catch (_) {}
    }
    notifyStatusText('Iniciando vídeo…');

    state.allSegments = player.segments;
    return new Promise(function (resolve, reject) {
      state._resolveStart = resolve;
      state._rejectStart = reject;
      try {
        openVodFrom(state, startSec);
      } catch (e) {
        stop();
        reject(e);
      }
    });
  }

  /* El archivo continuo no permite saltar: se vuelve a abrir empezando en el
     fragmento más cercano al tiempo pedido y se suma ese tiempo a la posición. */
  function openVodFrom(state, sec) {
    var b = bridge();
    var base = proxyBase();
    var all = state.allSegments;
    if (!b || !base || !all || !all.length) return;
    var idx = 0;
    var offset = 0;
    while (idx < all.length - 1) {
      var d = Number(all[idx].duration) > 0 ? Number(all[idx].duration) : 4;
      if (offset + d / 2 > sec) break;
      offset += d;
      idx++;
    }
    if (state.opened) {
      var oldSid = state.sid;
      delete sessions[oldSid];
      try { if (typeof b.clearSession === 'function') b.clearSession(oldSid); } catch (_) {}
      state.sid = 'exo_' + (++sidCounter) + '_' + Date.now();
      sessions[state.sid] = state;
      state.ignoreProgressUntil = Date.now() + 700;
    }
    state.opened = true;
    state.offsetSec = offset;
    state.posSec = offset;
    state.segments = all.slice(idx);
    var player = state.player;
    var m3u8 = buildVodPlaylist(state.sid, base, state.segments);
    if (typeof b.registerVodSession === 'function') {
      var compactSegs = [];
      for (var si = 0; si < state.segments.length; si++) {
        compactSegs.push([Number(state.segments[si].start || 0), Number(state.segments[si].end || 0)]);
      }
      var seedUrl = '';
      var seedHeaders = {};
      var seedHost = '';
      var seedExp = 0;
      try {
        var session = state.session || player.session;
        if (session && typeof session.mediaRequest === 'function') {
          var firstSeg = state.segments[0];
          var sReq = session.mediaRequest('bytes=' + firstSeg.start + '-' + firstSeg.end);
          seedUrl = (sReq && sReq.url) || '';
          seedHeaders = stripRangeHeaderObj(sReq && sReq.headers);
          seedHost = session.host || '';
          seedExp = Number(session.expired || 0);
        }
      } catch (_) {}
      try {
        b.registerVodSession(state.sid, JSON.stringify({
          m3u8: m3u8,
          startIdx: 0,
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
    b.openMedia(JSON.stringify({
      mode: 'vod',
      url: base + '/vod/' + state.sid + '/stream.ts',
      mimeType: 'video/mp2t',
      startPositionMs: 0,
      headers: {}
    }));
    if (state.paused) b.pause();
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
    var liveLdr1 = d.getElementById('player-live-loader');
    if (!(liveLdr1 && liveLdr1.classList.contains('is-visible'))) {
      notifyStatusText('Cargando ' + (opts.title || 'señal') + '…');
    }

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

  /* v142: red de seguridad pre-ExoPlayer para cvattv. La APK PelisJuanita
     tokeniza en Java (FlowTokenManager) ANTES de abrir ExoPlayer y si no
     obtiene /tok_ no reproduce. Aqui: si la URL que llega es cvattv sin
     /tok_, se tokeniza primero (puente nativo si existe; si no, fetch
     manual leyendo Location) y recien entonces se abre el nativo. */
  var xeFlowTokCache = {};
  function xeFlowNormalize(u) {
    return String(u || '').replace('SA_Live_dash_enc_C', 'SA_Live_dash_cenc').replace('SA_Live_dash_enc_U', 'SA_Live_dash_cenc').replace('SA_Live_dash_enc', 'SA_Live_dash_cenc');
  }
  function xeFlowHasTok(u) { return /\/tok_/i.test(String(u || '')); }
  function xeFlowIsDirectEncC(u) { return /SA_Live_dash_enc_C/i.test(String(u || '')); }
  function xeBuildCvattvFallbackList(primaryUrl, opts) {
    var list = [];
    function add(u) {
      var s = String(u || '');
      if (s && s !== primaryUrl && list.indexOf(s) < 0) list.push(s);
    }
    var origUrl = String((opts && opts.url) || '');
    if (origUrl && xeFlowIsDirectEncC(origUrl)) add(origUrl);
    if (opts && Array.isArray(opts.fallbackUrls)) {
      for (var i = 0; i < opts.fallbackUrls.length; i++) add(opts.fallbackUrls[i]);
    }
    var baseRaw = origUrl || primaryUrl;
    if (isCvattvUrl(baseRaw)) {
      var noTok = baseRaw.replace(/\/tok_[^/]+\//i, '/');
      if (/SA_Live_dash_cenc/i.test(noTok)) add(noTok.replace(/SA_Live_dash_cenc/i, 'SA_Live_dash_enc_C'));
      else if (/SA_Live_dash_enc_C/i.test(noTok)) add(noTok.replace(/SA_Live_dash_enc_C/i, 'SA_Live_dash_cenc'));
    }
    return list;
  }
  function xeFlowTokenize(u) {
    var start = xeFlowNormalize(u);
    var hit = xeFlowTokCache[start];
    if (hit && hit.url && (Date.now() - hit.ts) < 4 * 60 * 1000) return Promise.resolve(hit.url);
    function cacheAndReturn(nu) {
      nu = String(nu || '');
      if (nu && (xeFlowHasTok(nu) || nu.indexOf('http') === 0)) {
        if (xeFlowHasTok(nu)) xeFlowTokCache[start] = { url: nu, ts: Date.now() };
      }
      return nu;
    }
    function nativeTry() {
      try {
        var b = null;
        try { b = w.XeFlowToken || null; } catch (_) {}
        if (!b) b = bridge();
        if (!b) return null;
        var fn = null;
        if (typeof b.getFlowTokenizedUrl === 'function') fn = b.getFlowTokenizedUrl;
        else if (typeof b.tokenizeFlowUrl === 'function') fn = b.tokenizeFlowUrl;
        else if (typeof b.getTokenizedUrl === 'function') fn = b.getTokenizedUrl;
        if (!fn) return null;
        return Promise.resolve(fn.call(b, start)).then(cacheAndReturn);
      } catch (_) { return null; }
    }
    function jsTry() {
      return new Promise(function (resolve) {
        var done = false;
        var ac = typeof AbortController === 'function' ? new AbortController() : null;
        function fin(v) {
          if (done) return;
          done = true;
          if (timer) clearTimeout(timer);
          resolve(v);
        }
        if (typeof fetch !== 'function') { fin(''); return; }
        var timer = setTimeout(function () {
          try { if (ac) ac.abort(); } catch (_) {}
          fin('');
        }, 2800);
        var fOpts = { method: 'GET', credentials: 'omit', redirect: 'manual' };
        if (ac) fOpts.signal = ac.signal;
        fetch(start, fOpts).then(function (r) {
          try { if (r && r.body && typeof r.body.cancel === 'function') r.body.cancel(); } catch (_) {}
          var loc = '';
          try { loc = r.headers.get('location') || ''; } catch (_) {}
          var rt = '';
          try { rt = r.type || ''; } catch (_) {}
          if (loc) {
            try { fin(cacheAndReturn(new URL(loc, start).toString())); return; } catch (_) {}
          }
          if (rt === 'opaqueredirect' || r.status === 0) {
            var fOpts2 = { method: 'GET', credentials: 'omit', redirect: 'follow' };
            if (ac) fOpts2.signal = ac.signal;
            fetch(start, fOpts2).then(function (r2) {
              try { if (r2 && r2.body && typeof r2.body.cancel === 'function') r2.body.cancel(); } catch (_) {}
              fin(cacheAndReturn((r2 && r2.url) || ''));
            }).catch(function () { fin(''); });
            return;
          }
          fin(cacheAndReturn((r && r.url) || ''));
        }).catch(function () { fin(''); });
      });
    }
    var np = nativeTry();
    if (np) {
      return np.then(function (nu) {
        return nu ? String(nu) : '';
      }).catch(function () { return jsTry(); });
    }
    return jsTry();
  }
  function xeNeedsFlowToken(u, opts) {
    if (opts && (opts._flowTokenTried || opts._directNoTok)) return false;
    if (!isCvattvUrl(u)) return false;
    if (xeFlowHasTok(u)) return false;
    if (opts && String(opts.drmScheme || '').toLowerCase() === 'clearkey') return true;
    if (opts && opts.isDash) return true;
    return /\.mpd(?:$|[?#])/i.test(String(u || ''));
  }

  function startLiveDirect(opts) {
    if (!available() || !opts || !opts.url) {
      return Promise.reject(new Error('ExoPlayer no disponible para Live directo'));
    }
    var cleanUrl = unwrapRelayUrl(opts.url);
    var playTargetUrl = (cleanUrl && isCvattvUrl(cleanUrl)) ? cleanUrl : opts.url;
    if (xeNeedsFlowToken(playTargetUrl, opts)) {
      var tokOpts = opts;
      return xeFlowTokenize(playTargetUrl).then(function (tokUrl) {
        var nextOpts = {};
        for (var k in tokOpts) if (Object.prototype.hasOwnProperty.call(tokOpts, k)) nextOpts[k] = tokOpts[k];
        nextOpts._flowTokenTried = true;
        if (tokUrl && xeFlowHasTok(tokUrl)) {
          nextOpts.url = tokUrl;
          if (!nextOpts.referer) nextOpts.referer = 'https://portal.app.flow.com.ar/';
          if (!nextOpts.origin) nextOpts.origin = 'https://portal.app.flow.com.ar';
        } else if (tokUrl && /^https?:\/\//i.test(tokUrl)) {
          nextOpts.url = tokUrl;
        } else {
          nextOpts.url = playTargetUrl;
        }
        return startLiveDirect(nextOpts);
      });
    }
    var cleanLower = String(cleanUrl || '').toLowerCase();
    var hasHlsExt = /\.m3u8(?:$|[?#])|[?&](?:type|output|format)=m3u8\b|\/hls\//i.test(cleanLower);
    var hasDashExt = /\.mpd(?:$|[?#])|\/manifest(?:\.mpd)?(?:$|[?#])/i.test(cleanLower);
    var mime = '';
    if (opts.isDash || hasDashExt || (opts.drmScheme && !hasHlsExt && !opts.isHls)) mime = 'application/dash+xml';
    else if (opts.isHls || hasHlsExt) mime = 'application/x-mpegURL';

    var normClearKeys = normalizeClearKeysMap(opts.clearKeys, opts.drmLicenseUri);
    var rawHdrs = {};
    var directEncNoTok = xeFlowIsDirectEncC(playTargetUrl) && !xeFlowHasTok(playTargetUrl);
    if (!directEncNoTok) {
      if (opts.referer) rawHdrs.Referer = opts.referer;
      if (opts.origin) rawHdrs.Origin = opts.origin;
    }
    if (opts.userAgent) rawHdrs['User-Agent'] = opts.userAgent;
    var hdrs = attachRelayHeadersIfNeeded(playTargetUrl, rawHdrs);

    var state = startSessionBase('live-direct', {
      rawUrl: playTargetUrl,
      mimeType: mime,
      drmScheme: opts.drmScheme || '',
      drmLicenseUri: opts.drmLicenseUri || '',
      clearKeys: normClearKeys,
      referer: opts.referer || '',
      origin: opts.origin || '',
      userAgent: opts.userAgent || '',
      cvattvFallbacks: xeBuildCvattvFallbackList(playTargetUrl, opts)
    });
    if (!state) return Promise.reject(new Error('No se pudo crear sesión Live directa'));
    var liveLdr2 = d.getElementById('player-live-loader');
    if (!(liveLdr2 && liveLdr2.classList.contains('is-visible'))) {
      notifyStatusText('Cargando ' + (opts.title || 'señal') + '…');
    }

    return new Promise(function (resolve, reject) {
      state._resolveStart = resolve;
      state._rejectStart = reject;
      try {
        bridge().openMedia(JSON.stringify({
          mode: 'live',
          url: playTargetUrl,
          mimeType: mime,
          drmScheme: opts.drmScheme || '',
          drmLicenseUri: opts.drmLicenseUri || '',
          clearKeys: normClearKeys,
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

  function startInlineLive(opts) {
    if (!available() || !opts || !opts.url) {
      return Promise.reject(new Error('ExoPlayer no disponible para Live inline'));
    }
    var cleanUrl = unwrapRelayUrl(opts.url);
    var playTargetUrl = (cleanUrl && isCvattvUrl(cleanUrl)) ? cleanUrl : opts.url;
    if (xeNeedsFlowToken(playTargetUrl, opts)) {
      var tokOptsI = opts;
      return xeFlowTokenize(playTargetUrl).then(function (tokUrl) {
        var nextOptsI = {};
        for (var k2 in tokOptsI) if (Object.prototype.hasOwnProperty.call(tokOptsI, k2)) nextOptsI[k2] = tokOptsI[k2];
        nextOptsI._flowTokenTried = true;
        if (tokUrl && xeFlowHasTok(tokUrl)) {
          nextOptsI.url = tokUrl;
          if (!nextOptsI.referer) nextOptsI.referer = 'https://portal.app.flow.com.ar/';
          if (!nextOptsI.origin) nextOptsI.origin = 'https://portal.app.flow.com.ar';
        } else if (tokUrl && /^https?:\/\//i.test(tokUrl)) {
          nextOptsI.url = tokUrl;
        } else {
          nextOptsI.url = playTargetUrl;
        }
        return startInlineLive(nextOptsI);
      });
    }
    var cleanLower = String(cleanUrl || '').toLowerCase();
    var hasHlsExt = /\.m3u8(?:$|[?#])|[?&](?:type|output|format)=m3u8\b|\/hls\//i.test(cleanLower);
    var hasDashExt = /\.mpd(?:$|[?#])|\/manifest(?:\.mpd)?(?:$|[?#])/i.test(cleanLower);
    var mime = '';
    if (opts.isDash || hasDashExt || (opts.drmScheme && !hasHlsExt && !opts.isHls)) mime = 'application/dash+xml';
    else if (opts.isHls || hasHlsExt) mime = 'application/x-mpegURL';

    var normClearKeys = normalizeClearKeysMap(opts.clearKeys, opts.drmLicenseUri);
    var rawHdrs = {};
    var directEncNoTokI = xeFlowIsDirectEncC(playTargetUrl) && !xeFlowHasTok(playTargetUrl);
    if (!directEncNoTokI) {
      if (opts.referer) rawHdrs.Referer = opts.referer;
      if (opts.origin) rawHdrs.Origin = opts.origin;
    }
    if (opts.userAgent) rawHdrs['User-Agent'] = opts.userAgent;
    var hdrs = attachRelayHeadersIfNeeded(playTargetUrl, rawHdrs);

    var state = startSessionBase('inline-live', {
      rawUrl: playTargetUrl,
      mimeType: mime,
      drmScheme: opts.drmScheme || '',
      drmLicenseUri: opts.drmLicenseUri || '',
      clearKeys: normClearKeys,
      referer: opts.referer || '',
      origin: opts.origin || '',
      userAgent: opts.userAgent || '',
      cvattvFallbacks: xeBuildCvattvFallbackList(playTargetUrl, opts),
      muted: !!opts.muted,
      onPlaying: opts.onPlaying || null,
      onWaiting: opts.onWaiting || null,
      onError: opts.onError || null
    });
    if (!state) return Promise.reject(new Error('No se pudo crear sesión Live inline'));

    return new Promise(function (resolve, reject) {
      state._resolveStart = resolve;
      state._rejectStart = reject;
      try {
        var b = bridge();
        b.openMedia(JSON.stringify({
          mode: 'live',
          url: playTargetUrl,
          mimeType: mime,
          drmScheme: opts.drmScheme || '',
          drmLicenseUri: opts.drmLicenseUri || '',
          clearKeys: normClearKeys,
          headers: hdrs
        }));
        if (typeof b.setVolume === 'function') {
          try { b.setVolume(opts.muted ? 0 : 1); } catch (_) {}
        }
      } catch (e) {
        stop();
        reject(e);
      }
    });
  }

  function isInlineLiveActive() {
    return !!(current && !current.stopped && current.mode === 'inline-live');
  }

  function stopInlineLive() {
    if (isInlineLiveActive()) stop();
  }

  function promoteInlineToFullscreen() {
    if (!isInlineLiveActive()) return false;
    current.mode = 'live-direct';
    current._inlineOnPlaying = null;
    current._inlineOnWaiting = null;
    current._inlineOnError = null;
    current.muted = false;
    setTransparentClasses(true, 'live-direct');
    var b = bridge();
    if (b && typeof b.setVolume === 'function') {
      try { b.setVolume(1); } catch (_) {}
    }
    syncBounds(true);
    return true;
  }

  function demotePlayerToInline(cbs) {
    if (!current || current.stopped || (current.mode !== 'live-direct' && current.mode !== 'live-portal' && current.mode !== 'inline-live')) {
      return false;
    }
    current.mode = 'inline-live';
    current._inlineOnPlaying = (cbs && cbs.onPlaying) || null;
    current._inlineOnWaiting = (cbs && cbs.onWaiting) || null;
    current._inlineOnError = (cbs && cbs.onError) || null;
    setTransparentClasses(true, 'inline-live');
    var b = bridge();
    if (b && typeof b.setVolume === 'function' && cbs && typeof cbs.muted === 'boolean') {
      current.muted = !!cbs.muted;
      try { b.setVolume(cbs.muted ? 0 : 1); } catch (_) {}
    }
    lastBoundsKey = '';
    setTimeout(function () { syncBounds(true); }, 30);
    return true;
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
      try { b.stop(); } catch (_) {}
      var stayLandscape = isMaximizedNow() && isMobileViewport();
      if (stayLandscape) {
        landscapeWanted = true;
        // Cambio de canal en maximizado: no se manda "fullscreen=false" ni se suelta la orientación.
        holdSurface();
        holdLandscape();
      } else {
        releaseBoundsHold();
        try { b.setVideoBounds(0, 0, 0, 0, w.innerWidth || 1, w.innerHeight || 1, false, false); } catch (_) {}
        setLandscapeMode(false);
      }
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

  function setVolume(vol) {
    var b = bridge();
    if (!current || !b) return;
    var v = Math.max(0, Math.min(1, Number(vol) || 0));
    current.muted = !(v > 0);
    if (typeof b.setVolume === 'function') {
      try { b.setVolume(v); } catch (_) {}
    }
  }

  function seekTo(sec) {
    var b = bridge();
    if (!current || !b) return;
    var s = Math.max(0, Number(sec) || 0);
    current.posSec = s;
    if (current.mode === 'vod-ts' && current.allSegments) {
      var state = current;
      w.__simulatedCurrentTime = s;
      if (state.seekTimer) clearTimeout(state.seekTimer);
      state.seekTimer = setTimeout(function () {
        state.seekTimer = null;
        if (state.stopped || current !== state) return;
        try { openVodFrom(state, state.posSec); } catch (_) {}
      }, 500);
      return;
    }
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
    var idx = Number(index) || 0;
    var resolvedLang = String(langCode || '');
    if (current) current.audioPick = { index: idx, lang: resolvedLang };
    if (current && Array.isArray(current.audioTracks) && current.audioTracks.length) {
      for (var ti = 0; ti < current.audioTracks.length; ti++) {
        current.audioTracks[ti].selected = (ti === idx);
        if (ti === idx && !resolvedLang && current.audioTracks[ti].lang) {
          resolvedLang = String(current.audioTracks[ti].lang);
        }
      }
    }
    var b = bridge();
    if (b && typeof b.selectAudioTrack === 'function') {
      try { b.selectAudioTrack(idx, resolvedLang); } catch (_) {}
    }
  }

  function getTextTracks() {
    return (current && current.textTracks) ? current.textTracks.slice() : [];
  }

  function setTextTrack(index) {
    if (!current) return;
    var idx = Number(index);
    current.nativeTextEnabled = idx >= 0;
    current.textPick = idx;
    if (!current.nativeTextEnabled) current.cues = [];
    var b = bridge();
    if (b && typeof b.selectTextTrack === 'function') {
      try { b.selectTextTrack(isNaN(idx) ? -1 : idx); } catch (_) {}
    }
  }

  var landscapeWanted = false;
  var landscapeTimers = [];
  var landscapeGuardTimer = null;

  function isMobileViewport() {
    var root = d.documentElement;
    return !!(root && root.classList.contains('xe-mobile'));
  }

  function isMaximizedNow() {
    var root = d.documentElement;
    return !!(root && root.classList.contains('xe-true-fullscreen'));
  }

  function viewportIsPortrait() {
    var vw = w.innerWidth || 0;
    var vh = w.innerHeight || 0;
    return vw > 0 && vh > 0 && vw < vh;
  }

  function forceLandscape() {
    var b = bridge();
    if (!landscapeWanted || !b || typeof b.setLandscapeMode !== 'function') return;
    try { b.setLandscapeMode(true); } catch (_) {}
  }

  function clearLandscapeTimers() {
    while (landscapeTimers.length) clearTimeout(landscapeTimers.pop());
  }

  // Deja de querer horizontal (sin tocar la orientación nativa): solo apaga la guardia.
  function dropLandscapeWanted() {
    landscapeWanted = false;
    clearLandscapeTimers();
    if (landscapeGuardTimer) {
      clearInterval(landscapeGuardTimer);
      landscapeGuardTimer = null;
    }
  }

  // Si sigue maximizado y el visor quedó en vertical, vuelve a pedir horizontal.
  function guardLandscape() {
    if (!landscapeWanted) return;
    if (!isMaximizedNow()) { setLandscapeMode(false); return; }
    if (viewportIsPortrait()) forceLandscape();
  }

  // Tras un stop nativo (cambio de canal) el APK puede soltar la orientación tarde o en varios pasos:
  // se vuelve a pedir ya y otra vez en ráfaga, y la guardia cubre cualquier giro posterior.
  function holdLandscape() {
    if (!landscapeWanted) return;
    if (!landscapeGuardTimer) landscapeGuardTimer = setInterval(guardLandscape, 600);
    forceLandscape();
    clearLandscapeTimers();
    [150, 400, 900, 1800, 3500].forEach(function (ms) {
      landscapeTimers.push(setTimeout(guardLandscape, ms));
    });
  }

  function setLandscapeMode(landscape) {
    var b = bridge();
    if (landscape) {
      landscapeWanted = true;
      if (!landscapeGuardTimer) landscapeGuardTimer = setInterval(guardLandscape, 600);
    } else {
      dropLandscapeWanted();
    }
    if (b && typeof b.setLandscapeMode === 'function') {
      try { b.setLandscapeMode(!!landscape); } catch (_) {}
    }
  }

  function onViewportChange() {
    if (landscapeWanted) setTimeout(guardLandscape, 60);
  }
  try {
    w.addEventListener('resize', onViewportChange);
    w.addEventListener('orientationchange', onViewportChange);
  } catch (_) {}

  /* Películas/series en .ts: por HLS ExoPlayer solo expone UNA pista de audio por códec.
     El APK nuevo las sirve como archivo continuo (todas las pistas). En un APK sin ese soporte
     se usa el reproductor clásico, el mismo de la web. */
  var vodBridge = bridge();
  if (vodBridge && typeof vodBridge.supportsVodStream !== 'function') w.__xeExoVodDisabled = true;

  w.XeExoPlayer = {
    version: '1.2.3',
    available: available,
    isActive: isActive,
    isInlineLiveActive: isInlineLiveActive,
    isPaused: isPaused,
    fetchBinary: fetchBinary,
    warmUrl: warmUrl,
    startVod: startVod,
    startVodMp4: startVodMp4,
    startLivePortal: startLivePortal,
    startLiveDirect: startLiveDirect,
    startInlineLive: startInlineLive,
    promoteInlineToFullscreen: promoteInlineToFullscreen,
    demotePlayerToInline: demotePlayerToInline,
    stop: stop,
    stopInlineLive: stopInlineLive,
    play: play,
    pause: pause,
    setVolume: setVolume,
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
