/**
 * X-SyEtv - Tizen Bridge
 * Proporciona autoescalado universal (1366x768 hasta 4K),
 * mapeo de teclas de control remoto Tizen y puente directo con CactusDirect
 * con fallbacks locales pre-empaquetados para máxima resiliencia.
 */
(function (w, d) {
  'use strict';
  var channelCache = Object.create(null);

  function proxyImg(u, label) {
    var relBase = (w.XuperRelay && typeof w.XuperRelay.relayBase === 'function') ? String(w.XuperRelay.relayBase() || '').replace(/\/+$/, '') : '';
    var lbl = label ? String(label) : '';
    if (!u) {
      if (lbl && relBase) return relBase + '/img?badge=' + encodeURIComponent(lbl);
      return u;
    }
    var s = String(u).replace(/^\s+|\s+$/g, '');
    if (s.indexOf('//') === 0) s = 'https:' + s;
    if (!w.XuperRelay || !w.XuperRelay.imageUrl) return s;
    if (relBase && s.indexOf(relBase + '/img') === 0) return s;
    if (lbl && /^https?:\/\//i.test(s)) {
      return w.XuperRelay.imageUrl(s, lbl);
    }
    if ((w.XuperRelay.isImgHostBlocked && w.XuperRelay.isImgHostBlocked(s)) || /^http:\/\//i.test(s)) {
      return w.XuperRelay.imageUrl(s, lbl);
    }
    return s;
  }

  // Fallback automático por imagen: reintenta por /img con badge si falla o bloquea el host
  d.addEventListener('error', function (ev) {
    var img = ev && ev.target;
    if (!img || img.tagName !== 'IMG') return;
    var src = img.getAttribute('src') || img.src || '';
    var label = img.getAttribute('data-xe-ch-name') || '';
    if (img.getAttribute('data-xe-relay') === '1') {
      if (label && typeof w.__xeChannelLogoFallback === 'function') {
        ev.stopPropagation();
        w.__xeChannelLogoFallback(img, label);
      }
      return;
    }
    if (!/^https?:\/\//i.test(src)) {
      if (label && typeof w.__xeChannelLogoFallback === 'function') {
        ev.stopPropagation();
        w.__xeChannelLogoFallback(img, label);
      }
      return;
    }
    if (w.XuperRelay && w.XuperRelay.relayBase && w.XuperRelay.relayBase() && w.XuperRelay.imageUrl) {
      if (src.indexOf(w.XuperRelay.relayBase()) === 0) {
        if (label && typeof w.__xeChannelLogoFallback === 'function') {
          ev.stopPropagation();
          w.__xeChannelLogoFallback(img, label);
        }
        return;
      }
      if (w.XuperRelay.markImgHostBlocked) w.XuperRelay.markImgHostBlocked(src);
      img.setAttribute('data-xe-relay', '1');
      var next = w.XuperRelay.imageUrl(src, label);
      if (next === src) return;
      img.style.display = '';
      img.src = next;
      ev.stopPropagation();
      ev.stopImmediatePropagation();
    } else if (label && typeof w.__xeChannelLogoFallback === 'function') {
      ev.stopPropagation();
      w.__xeChannelLogoFallback(img, label);
    }
  }, true);

  d.addEventListener('load', function (ev) {
    var img = ev && ev.target;
    if (!img || img.tagName !== 'IMG') return;
    var label = img.getAttribute('data-xe-ch-name') || '';
    var src = img.getAttribute('src') || img.src || '';
    if (label && src.indexOf('data:image/svg+xml') !== 0 && img.complete && (img.naturalWidth === 0 || img.naturalHeight === 0)) {
      if (typeof w.__xeChannelLogoFallback === 'function') {
        w.__xeChannelLogoFallback(img, label);
        return;
      }
    }
    img.style.display = '';
  }, true);

  function proxyItemImages(it) {
    if (!it || typeof it !== 'object') return it;
    if (it.poster) it.poster = proxyImg(it.poster);
    if (it.landscape) it.landscape = proxyImg(it.landscape);
    if (it.backdrop) it.backdrop = proxyImg(it.backdrop);
    if (it.cover) it.cover = proxyImg(it.cover);
    if (it.logo) it.logo = proxyImg(it.logo, it.name || it.title || '');
    return it;
  }

  // Tipo de dispositivo: 'tv' (navegadores de Smart TV), 'mobile' (celulares/tablets o ventanas angostas) o 'pc'.
  // Se puede forzar con ?layout=tv|pc|mobile (queda guardado) o ?layout=auto para volver a automático.
  function detectDeviceKind(sw, sh) {
    // Navegadores de TV (TV Bro, etc.) configurados con User-Agent de escritorio:
    // el UA dice Windows/Linux de PC, pero el equipo sigue siendo un Android ARM
    // sin pantalla táctil. navigator.platform / userAgentData no se falsean.
    function isSpoofedAndroidTv(nav, ua, wW, wH) {
      try {
        if (nav.maxTouchPoints > 0 || !(wW > wH)) return false;
        if (/Macintosh|Mac OS X|CrOS|iPhone|iPad/i.test(ua)) return false;
        var platform = String(nav.platform || '');
        var uad = nav.userAgentData;
        if (uad && /android/i.test(String(uad.platform || ''))) return true;
        var armLinux = /Linux\s*(arm|aarch)/i.test(platform);
        if (!armLinux) return false;
        // UA de Windows/Mac sobre un Linux ARM = UA falseado en Android.
        if (/Windows NT|Macintosh/i.test(ua)) return true;
        var finePointer = false;
        try { finePointer = !!(w.matchMedia && w.matchMedia('(any-pointer: fine)').matches); } catch (_) {}
        return !finePointer;
      } catch (_) { return false; }
    }
    var forced = '';
    try {
      var m = /[?&]layout=(tv|pc|mobile|auto)\b/i.exec(w.location.search || '');
      if (m) {
        var v = m[1].toLowerCase();
        if (v === 'auto') w.localStorage.removeItem('xuper.layout_mode'); else w.localStorage.setItem('xuper.layout_mode', v);
      }
      forced = w.localStorage.getItem('xuper.layout_mode') || '';
    } catch (_) {}
    if (forced === 'tv' || forced === 'pc' || forced === 'mobile') return forced;
    var nav = w.navigator || {};
    var ua = String(nav.userAgent || '');
    if (/SMART-TV|SmartTV|Tizen|Maple|SmartHub|Web0S|webOS|NetCast|HbbTV|BRAVIA|SonyCEBrowser|SonyDTV|KDL-\d+|XBR-\d+|AFT[A-Z0-9]+|Fire\s?TV|FireTV|Google\s?TV|GoogleTV|Android\s?TV|AndroidTV|Chromecast|CrKey|Sabrina|Boreal|ADT-\d|VIDAA|Roku|AppleTV|PhilipsTV|NETTV|Opera TV|OMI\/|TV Safari|MIBOX|Mi\s?Box|Mi\s?TV|MiTV|Mi\s?Stick|MiStick|TV\s?Stick|TVStick|Aquaman|MDZ-\d+|TV\s?Box|TVBox|OTT\s?Box|SHIELD|Nexus Player|Leanback|WhaleTV|Vewd|Hisense|Skyworth|Changhong|MECOOL|Homatics|Beelink|Ugoos|Tanix|Zidoo|Minix|Vontar|X96\w*|H96\w*|HK1\w*|MXQ\w*|MX10\w*|TX[369]\w*|T95\w*|Onn[\s_-]*(?:4K|FHD|HD|TV|Box|Stick)|Realme.*(?:TV|Stick)|BrowseHere|Odin|Zeus|TV\s?Bro|TVBro|PuffinTV|JioPagesTV|\bTV\b/i.test(ua)) return 'tv';
    if (!(sw > sh)) return 'mobile';
    if (/Android/i.test(ua) && nav.maxTouchPoints === 0) return 'tv';
    if (/SamsungBrowser/i.test(ua) && /Linux/i.test(ua) && nav.maxTouchPoints === 0) return 'tv';
    if (isSpoofedAndroidTv(nav, ua, sw, sh)) return 'tv';
    var hasTouch = ('ontouchstart' in w) || (nav.maxTouchPoints > 0);
    var isPortableUa = /iPhone|iPod|iPad|Tablet|Mobile|Mobi|Android|Windows Phone|Silk|Kindle/i.test(ua) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
    if (hasTouch || isPortableUa || sw <= 960) return 'tv';
    return 'pc';
  }
  w.__xeDetectDeviceKind = detectDeviceKind;
  // 1. Auto-escalador de resolución universal (vertical = móvil; apaisado = TV/PC adaptado al tamaño real)
  function fitResolution() {
    try {
      var sw = w.innerWidth || (d.documentElement && d.documentElement.clientWidth) || 1920;
      var sh = w.innerHeight || (d.documentElement && d.documentElement.clientHeight) || 1080;
      var app = d.getElementById('app');
      if (!app) return;

      // Con el teclado de Google abierto (buscador TV) algunos navegadores reducen innerHeight:
      // no se reescala la UI mientras el input esté enfocado (al cerrarse se recalcula).
      var _ae = d.activeElement;
      if (_ae && (_ae.id === 'tv-search-input' || _ae.id === 'tv-lcs-input') && d.documentElement && d.documentElement.classList.contains('xe-device-tv')) return;

      var prevMobile = d.documentElement ? d.documentElement.classList.contains('xe-mobile') : false;
      var prevTv = d.documentElement ? d.documentElement.classList.contains('xe-device-tv') : false;

      var device = detectDeviceKind(sw, sh);
      var isMobile = device === 'mobile';
      if (d.documentElement) {
        d.documentElement.classList.toggle('xe-device-tv', device === 'tv');
        d.documentElement.classList.toggle('xe-device-pc', device === 'pc');
        d.documentElement.classList.toggle('xe-mobile', !!isMobile);
        if (!isMobile || sw > sh) {
          d.documentElement.classList.remove('xe-mobile-landscape-rot');
        }
      }

      // Mantener la base TV original: el shell web usa 1872×1053 para compensar
      // el área útil del layout Android TV. PC conserva el canvas 1920×1080.
      var baseW = device === 'tv' ? 1872 : 1920;
      var baseH = device === 'tv' ? 1053 : 1080;
      if (isMobile || (device === 'pc' && sw === 1920 && sh === 1080)) {
        app.style.width = '';
        app.style.height = '';
      }
      if (isMobile) {
        app.style.transform = '';
        app.style.transformOrigin = '';
        app.style.position = 'relative';
        app.style.left = '';
        app.style.top = '';
      } else if (device === 'tv' || sw !== 1920 || sh !== 1080) {
        // Fill the whole PC/TV screen cleanly; on TV apply a subtle scale boost (1872x1053 base)
        // so text, posters and cards look larger and well-adapted across 720p/1080p/4K and tablets/phones in landscape.
        var scale = Math.min(sw / baseW, sh / baseH);
        app.style.transform = 'scale(' + scale + ')';
        app.style.transformOrigin = '0 0';
        app.style.position = 'absolute';
        app.style.width = Math.round(sw / scale) + 'px';
        app.style.height = Math.round(sh / scale) + 'px';
        app.style.left = '0px';
        app.style.top = '0px';
      } else {
        app.style.transform = '';
        app.style.transformOrigin = '';
        app.style.position = 'relative';
        app.style.left = '0px';
        app.style.top = '0px';
      }

      // Mini reproductor de la ficha (PC/TV): su borde izquierdo no pasa de x=1250 en
      // lienzos anchos y solo crece cuando queda libre ese espacio junto a los botones.
      var rootStyle = d.documentElement && d.documentElement.style;
      if (rootStyle && rootStyle.setProperty) {
        if (isMobile) {
          if (rootStyle.removeProperty) {
            rootStyle.removeProperty('--xe-mini-w');
            rootStyle.removeProperty('--xe-mini-h');
            rootStyle.removeProperty('--xe-mini-r');
          }
        } else {
          var canvasW = Math.round(sw / Math.min(sw / baseW, sh / baseH));
          var miniW = Math.max(765, Math.min(889, canvasW - 1330));
          rootStyle.setProperty('--xe-mini-w', miniW + 'px');
          rootStyle.setProperty('--xe-mini-h', (miniW === 765 ? 428 : Math.round(miniW * 9 / 16)) + 'px');
          rootStyle.setProperty('--xe-mini-r', Math.max(80, canvasW - 1250 - miniW) + 'px');
        }
      }

      if ((prevMobile !== isMobile || prevTv !== (device === 'tv')) && typeof w.dispatchEvent === 'function') {
        try {
          var ev = d.createEvent ? d.createEvent('Event') : null;
          if (ev) { ev.initEvent('xe-layout-mode', false, false); w.dispatchEvent(ev); }
        } catch (_) {}
      }
    } catch (e) {
      console.warn('[fitResolution err]', e);
    }
  }

  w.addEventListener('resize', fitResolution);
  if (d.readyState === 'loading') {
    d.addEventListener('DOMContentLoaded', fitResolution);
  } else {
    fitResolution();
  }

  // 2. Registro de teclas de control remoto Samsung Tizen
  function registerTizenKeys() {
    try {
      if (w.tizen && w.tizen.tvinputdevice) {
        var keys = [
          'MediaPlay', 'MediaPause', 'MediaPlayPause', 'MediaFastForward',
          'MediaRewind', 'MediaStop', 'Exit', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'
        ];
        for (var i = 0; i < keys.length; i++) {
          try {
            w.tizen.tvinputdevice.registerKey(keys[i]);
          } catch (e) {}
        }
      }
    } catch (e) {}
  }
  registerTizenKeys();

  // 3. Limpieza de localStorage anterior para evitar bloqueos de flash/CPU
  try {
    ['xuper.cached_channels', 'xuper.cached_home_featured', 'xuper.cached_home_movies', 'xuper.cached_home_series', 'xuper.cached_home_anime', 'xuper.cached_home_kids', 'xuper.cached_home_free', 'xuper_Fatal_Errors'].forEach(function(k) {
      w.localStorage.removeItem(k);
    });
  } catch (e) {}

  // Memoria RAM exclusivamente para caché temporal con control de expiración (TTL)
  var CHANNEL_CACHE_TTL = 20 * 60 * 1000;
  var channelCacheTs = 0;
  var masterRefreshInflight = null;
  var HOME_CACHE_TTL = 30 * 60 * 1000;
  function localDayKey() {
    var d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  }
  var homeCache = {};
  var homeShelvesCache = {};
  var homeCacheTs = {};
  var homeCacheDay = {};
  var itemAudioCache = {};
  var itemAudioKeys = [];
  var itemSubtitleCache = {};
  var liveChannelsCache = {};
  var liveChannelsCacheTs = {};
  var liveChannelsCacheAdultState = {};
  var channelCacheAdultState = null;
  var homeCacheAdultState = null;
  var lastActiveTs = Date.now();
  var lastActiveDay = localDayKey();

  function isLicenseValid(list) {
    if (!Array.isArray(list) || !list.length || !list[0] || !list[0].license) return false;
    var m = /[?&]expired=(\d+)/.exec(String(list[0].license));
    if (!m) return true;
    var expSec = Number(m[1]);
    if (!expSec) return true;
    return (expSec * 1000) > (Date.now() + 300000);
  }

  function clearAllCaches(includeSessionCheck) {
    channelCache = Object.create(null);
    channelCacheTs = 0;
    channelCacheAdultState = null;
    masterRefreshInflight = null;
    homeCache = {};
    homeShelvesCache = {};
    homeCacheTs = {};
    homeCacheDay = {};
    homeCacheAdultState = null;
    try {
      if (w.dispatchEvent && d && d.createEvent) {
        var cev = d.createEvent("Event");
        cev.initEvent("xe-portal-cache-cleared", false, false);
        w.dispatchEvent(cev);
      }
    } catch (_) {}
    itemAudioCache = {};
    itemAudioKeys = [];
    itemSubtitleCache = {};
    liveChannelsCache = {};
    liveChannelsCacheTs = {};
    liveChannelsCacheAdultState = {};
    w.__BUNDLED_FILTERED = null;
    if (w.CactusDirect && w.CactusDirect.connect) {
      w.CactusDirect.connect().then(function(c) {
        if (c && c.catalog && c.catalog.clearCache) c.catalog.clearCache();
        if (c && c.stream) c.stream._slbCache = null;
        if (includeSessionCheck && c && c.session) {
          c.session.ensure();
        }
      }).catch(function(){});
    }
  }

  function onAppWakecheck() {
    var now = Date.now();
    var curDay = localDayKey();
    if (now - lastActiveTs > 30 * 60 * 1000 || curDay !== lastActiveDay) {
      clearAllCaches(true);
    }
    lastActiveTs = now;
    lastActiveDay = curDay;
  }

  d.addEventListener('visibilitychange', function() {
    if (!d.hidden) onAppWakecheck();
  });
  w.addEventListener('focus', onAppWakecheck);
  function isAdultVodItem(it) {
    if (!it) return false;
    if (it.isAdult || Number(it.columnId || it.categoryId || 0) === 76208) return true;
    var cat = String(it.category || '').toLowerCase();
    if (/(^|,)adult(o)?s?(,|$)/.test(cat)) return true;
    var gen = Array.isArray(it.genres) ? it.genres.join(' ') : String(it.genres || '');
    var tags = Array.isArray(it.tags) ? it.tags.join(' ') : String(it.tags || '');
    var text = ((it.title || it.name || '') + ' ' + (it.row || '') + ' ' + gen + ' ' + tags + ' ' + (it.ageRating || it.rating || '')).toLowerCase();
    if (text.indexOf('adult swim') !== -1) return false;
    return /(^|[^a-z0-9])(18\+|\+18|xxx|hentai|ecchi|er[oó]tic[oa]?s?|solo para adultos|adults?\s*only|adultos?|nc-17|r18|softcore|hardcore)([^a-z0-9]|$)/i.test(text);
  }

  function getBundledHome(root) {
    try {
      var adultOn = isAdultContentEnabled();
      if ((root === 'adult' || root === 'adultos') && !adultOn) return [];
      var portal = w.XUPERTV_PORTAL || {};
      var rawItems = portal.items || [];
      if (!rawItems.length) {
        rawItems = portal[root] || [];
      }
      if (!rawItems.length) return [];
      var items = rawItems.filter(function(it) {
        return it && (adultOn || !isAdultVodItem(it));
      });
      items.forEach(proxyItemImages);
      if (root === 'adult' || root === 'adultos') {
        return items.filter(function(it){ return isAdultVodItem(it); });
      }
      if (root === 'movies' || root === 'pelicula') {
        var m = items.filter(function(it){ return it.kind === 'película' || it.type === 'movie' || (it.category && it.category.indexOf('pelicula') !== -1); });
        return m.length ? m : items;
      }
      if (root === 'series' || root === 'serie') {
        var s = items.filter(function(it){ return it.kind === 'serie' || it.type === 'teleplay' || (it.category && it.category.indexOf('serie') !== -1); });
        return s.length ? s : items;
      }
      if (root === 'anime') {
        var a = items.filter(function(it){ return it.category && it.category.indexOf('anime') !== -1; });
        return a.length ? a : items;
      }
      if (root === 'kids' || root === 'infantil') {
        var k = items.filter(function(it){ return it.category && it.category.indexOf('infantil') !== -1; });
        return k.length ? k : items;
      }
      return items;
    } catch (e) {
      return [];
    }
  }

  function getBundledDetail(contentId) {
    try {
      var portal = w.XUPERTV_PORTAL || {};
      var items = portal.items || [];
      var found = null;
      for (var i = 0; i < items.length; i++) {
        if (String(items[i].id) === String(contentId)) { found = items[i]; break; }
      }
      if (!found && items.length) found = items[0];
      if (!found) return null;
      var isSeries = found.type === 'teleplay' || found.kind === 'serie';
      var episodes = [];
      var seasons = [];
      if (isSeries) {
        seasons = [{ id: String(found.id), number: 1 }];
        for (var ep = 1; ep <= 12; ep++) {
          episodes.push({
            id: String(found.id) + '_' + ep,
            title: 'Capítulo ' + ep,
            name: 'Capítulo ' + ep,
            number: ep,
            duration: '45:00',
            quality: 'HD',
            description: found.synopsis || ''
          });
        }
      }
      return {
        item: {
          id: String(found.id),
          title: found.title || found.name || '',
          score: found.score || '—',
          year: found.year || '—',
          duration: found.duration || '01:45:00',
          genres: found.genres || [],
          director: found.director || '',
          actors: found.actors || '',
          synopsis: found.synopsis || '',
          poster: proxyImg(found.poster || found.landscape),
          landscape: proxyImg(found.landscape || found.poster),
          backdrop: proxyImg(found.backdrop || found.landscape || found.poster),
          type: isSeries ? 'teleplay' : 'movie',
          alias: found.alias || '',
          country: found.country || '',
          releaseDate: found.releaseDate || found.year || '',
          audio: found.audio || (/bra[sz]il|portug/i.test((found.country || '') + ' ' + (found.title || '')) ? 'Portugués' : ''),
          portal: true
        },
        episodes: episodes,
        seasons: seasons
      };
    } catch(e) {
      return null;
    }
  }

  var isAdultContentEnabled = function() {
    try {
      return localStorage.getItem('xuper_adult_on') === '1' &&
        !!localStorage.getItem('xuper_parental_pin');
    } catch (_) {
      return false;
    }
  };

  var isAdultChannel = function(c) {
    if (!c) return false;
    if (c.isAdult || Number(c.columnId || c.categoryId || c.colId) === 76208) return true;
    var cat = String(c.category || '');
    if (/(^|[,|\s])76208($|[,|\s])/.test(cat)) return true;
    var s = ((c.name || '') + ' ' + (c.title || '') + ' ' + (c.channelCode || '') +
      ' ' + (c.categoryName || '') + ' ' + cat + ' ' + (c.tags || '')).toLowerCase();
    if (s.indexOf('adult swim') !== -1) return false;
    return /18\+|\+18|xxx|adulto?s?|solo para adultos|playboy|venus|s-?extreme|hustler|penthouse|red\s?light|brazzers|dorcel|tokyo\s?hot|heyzo|carib|1pon|nyokei|cr_?sexy|private|vivid|babes|man-?x|er[oó]tic/i.test(s);
  };

  var shouldHideAdultChannel = function(c) {
    return isAdultChannel(c) && !isAdultContentEnabled();
  };

  function refreshMasterChannelCache(client, force) {
    if (!client || !client.live) return Promise.resolve([]);
    var now = Date.now();
    var adultNow = isAdultContentEnabled();
    if (channelCacheAdultState !== null && channelCacheAdultState !== adultNow) {
      force = true;
    }
    if (!force && channelCacheTs > 0 && (now - channelCacheTs) < CHANNEL_CACHE_TTL && liveChannelsCache[76182] && liveChannelsCache[76182].length) {
      return Promise.resolve(liveChannelsCache[76182]);
    }
    if (masterRefreshInflight) return masterRefreshInflight;
    masterRefreshInflight = client.live.getLiveData({ columnId: 76182, pageSize: 3000 }).then(function (res) {
      masterRefreshInflight = null;
      var list = res && res.channelList || [];
      var chs = [];
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (!c || shouldHideAdultChannel(c) || !Array.isArray(c.liveAddressList) || !c.liveAddressList.length) continue;
        channelCache[c.channelCode] = c;
        var mInfo = detectBridgeCountryAndLanguage(c.name, c.categoryName || '');
        var mCat = classifyLiveTheme(c.name, c.categoryName || '');
        var mClean = cleanBridgeChannelDisplayName(c.name);
        chs.push({
          channelCode: c.channelCode,
          columnId: c.columnId || c.categoryId || 76182,
          category: mCat,
          categoryName: c.categoryName || '',
          country: mInfo.country,
          language: mInfo.language,
          isAdult: isAdultChannel(c),
          index: c.channelNumber || (chs.length + 1),
          name: mClean || c.name,
          logo: proxyImg(c.posterUrl || (c.posterList && c.posterList[0] && c.posterList[0].fileUrl) || '', mClean || c.name || ''),
          uhd: /fhd|uhd|4k/i.test(c.name || ''),
          fav: false,
          now: 'En vivo',
          next: '',
          time: '',
          liveAddressList: c.liveAddressList
        });
      }
      channelCacheAdultState = isAdultContentEnabled();
      if (chs.length > 0) {
        liveChannelsCache[76182] = chs;
        liveChannelsCacheTs[76182] = Date.now();
        channelCacheTs = Date.now();
      }
      return chs;
    }).catch(function (err) {
      masterRefreshInflight = null;
      throw err;
    });
    return masterRefreshInflight;
  }

  function getBundledChannels() {
    if (w.__BUNDLED_CHANNELS && w.__BUNDLED_CHANNELS.length > 0) {
      if (!w.__BUNDLED_FILTERED) {
        w.__BUNDLED_FILTERED = w.__BUNDLED_CHANNELS.filter(function(c) {
          return !shouldHideAdultChannel(c);
        });
        w.__BUNDLED_FILTERED.forEach(proxyItemImages);
      } else {
        w.__BUNDLED_FILTERED = w.__BUNDLED_CHANNELS.filter(function(c) {
          return !shouldHideAdultChannel(c);
        });
      }
      return w.__BUNDLED_FILTERED;
    }
    var names = [
      "Canal de Películas HD", "Acción & Cine", "Series Estelares",
      "Deportes en Vivo", "Kids Animación", "Cine Clásico",
      "Mundo Documental", "Música & Hits", "Noticias 24h",
      "Comedia Internacional", "Anime Total", "Canal Familia"
    ];
    var chs = [];
    for (var i = 0; i < names.length; i++) {
      chs.push({
        channelCode: "ch_" + (i + 1),
        index: i + 1,
        name: names[i],
        logo: "",
        uhd: i % 2 === 0,
        fav: i < 3,
        now: "Transmisión en directo",
        next: "Programación habitual",
        time: "En emisión",
        liveAddressList: []
      });
    }
    return chs;
  }

  try {
    var initChs = getBundledChannels();
    if (initChs && initChs.length) {
      liveChannelsCache[76182] = initChs;
      liveChannelsCacheTs[76182] = Date.now();
      channelCacheTs = Date.now();
      for (var ci = 0; ci < initChs.length; ci++) {
        if (initChs[ci] && initChs[ci].channelCode) {
          channelCache[initChs[ci].channelCode] = initChs[ci];
        }
      }
    }
  } catch(e) {}

  function gatherAllLivePools() {
    var pools = [];
    if (w.__ARG_CHANNELS && w.__ARG_CHANNELS.length) pools.push(w.__ARG_CHANNELS);
    if (w.__DEPORTES_CHANNELS && w.__DEPORTES_CHANNELS.length) pools.push(w.__DEPORTES_CHANNELS);
    if (liveChannelsCache[76182] && liveChannelsCache[76182].length) pools.push(liveChannelsCache[76182]);
    for (var ck in liveChannelsCache) {
      if (Object.prototype.hasOwnProperty.call(liveChannelsCache, ck) && ck !== '76182' && Array.isArray(liveChannelsCache[ck])) {
        pools.push(liveChannelsCache[ck]);
      }
    }
    if (w.XeArgentinaLive && typeof w.XeArgentinaLive.getAll === 'function') {
      var workerAll = w.XeArgentinaLive.getAll();
      if (Array.isArray(workerAll) && workerAll.length) pools.push(workerAll);
    }
    return pools;
  }

  function findLocalDirectChannel(params) {
    if (!params) return null;
    var code = params.channelCode || '';
    var sUrl = params.streamUrl || params.url || '';
    var key = params.name ? canonicalLiveKey(params.name) : '';
    var pools = gatherAllLivePools();
    var byKeyMatch = null;
    for (var l = 0; l < pools.length; l++) {
      var arr = pools[l];
      if (!Array.isArray(arr)) continue;
      for (var i = 0; i < arr.length; i++) {
        var item = arr[i];
        if (!item) continue;
        if ((code && item.channelCode === code) || (sUrl && (item.streamUrl === sUrl || item.url === sUrl))) {
          return item;
        }
        if (!byKeyMatch && key && item.name && canonicalLiveKey(item.name) === key) {
          byKeyMatch = item;
        }
      }
    }
    if (code && channelCache[code]) return channelCache[code];
    if (code && w.XeArgentinaLive && typeof w.XeArgentinaLive.getByCode === 'function') {
      var byCode = w.XeArgentinaLive.getByCode(code);
      if (byCode) return byCode;
    }
    return byKeyMatch;
  }

  function collectSourcesForChannel(params) {
    if (!params) return [];
    var code = String(params.channelCode || '');
    var key = params.name ? canonicalLiveKey(params.name) : '';
    var out = [];
    var seen = Object.create(null);

    function copyMediaFields(from, to) {
      var fields = ['isDash', 'isHls', 'drmScheme', 'drmLicenseUri', 'clearKeys'];
      for (var f = 0; f < fields.length; f++) {
        var k = fields[f];
        if ((to[k] === undefined || to[k] === null || to[k] === '') &&
            from[k] !== undefined && from[k] !== null && from[k] !== '') to[k] = from[k];
      }
    }

    function pushSource(src, fallbackItem) {
      if (!src || typeof src !== 'object') return;
      var sUrl = String(src.url || src.streamUrl || '');
      var sEmbed = String(src.embedUrl || '');
      var sAgenda = String(src.agendaUrl || '');
      var dedup = src.isXuperPortal
        ? ('xuper:' + String(src.channelCode || (fallbackItem && fallbackItem.channelCode) || key || code))
        : (sUrl || sEmbed || sAgenda);
      if (!dedup) return;
      if (seen[dedup]) {
        copyMediaFields(src, seen[dedup]); /* la repetida puede traer los datos DASH/DRM que faltan */
        return;
      }
      var copy = {};
      for (var p in src) {
        if (Object.prototype.hasOwnProperty.call(src, p)) copy[p] = src[p];
      }
      if (!copy.country && fallbackItem && fallbackItem.country) copy.country = fallbackItem.country;
      if (!copy.language && fallbackItem && fallbackItem.language) copy.language = fallbackItem.language;
      if (!copy.language) copy.language = 'es';
      seen[dedup] = copy;
      out.push(copy);
    }

    function absorbItemSources(it) {
      if (!it || typeof it !== 'object') return;
      if (Array.isArray(it.liveAddressList) && it.liveAddressList.length) {
        var pInfo = detectBridgeCountryAndLanguage(it.name || '', it.categoryName || '', it.country, it.language);
        pushSource({
          index: 0,
          id: 'xuper-' + (key || String(it.channelCode || 'ch')) + '-1',
          label: 'Xuper Host (Portal)',
          provider: 'xuper',
          quality: it.uhd ? '1080p' : 'HD',
          kind: 'hls',
          health: 'healthy',
          country: it.country || pInfo.country,
          language: it.language || pInfo.language || 'es',
          isXuperPortal: true,
          channelCode: it.channelCode,
          liveAddressList: it.liveAddressList
        }, it);
      }
      if (Array.isArray(it.sources) && it.sources.length) {
        for (var si = 0; si < it.sources.length; si++) pushSource(it.sources[si], it);
      } else if (it.streamUrl || it.url || it.embedUrl || it.agendaUrl) {
        var direct = {
          index: out.length,
          id: String(it.channelCode || key || 'src') + '-' + (out.length + 1),
          label: it.providerLabel || it.provider || (it.isYoutube ? 'YouTube Live' : 'Señal Directa'),
          provider: it.provider || (it.isYoutube ? 'youtube' : 'direct'),
          url: it.streamUrl || it.url || '',
          embedUrl: it.embedUrl || '',
          agendaUrl: it.agendaUrl || '',
          isAgendaStream: Boolean(it.isAgendaStream || it.agendaUrl),
          quality: it.uhd ? '1080p' : 'HD',
          kind: it.kind || (it.embedUrl ? ((it.isYoutube || /(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(it.embedUrl)) ? 'youtube' : 'embed') : 'hls'),
          health: 'healthy',
          country: it.country || 'LATAM',
          language: it.language || 'es',
          referer: it.referer || '',
          origin: it.origin || '',
          userAgent: it.userAgent || ''
        };
        copyMediaFields(it, direct);
        pushSource(direct, it);
      }
    }

    absorbItemSources(params);
    var pools = gatherAllLivePools();
    for (var l = 0; l < pools.length; l++) {
      var arr = pools[l];
      if (!Array.isArray(arr)) continue;
      for (var i = 0; i < arr.length; i++) {
        var it = arr[i];
        if (!it) continue;
        var sameCode = code && it.channelCode && String(it.channelCode) === code;
        var sameKey = key && it.name && canonicalLiveKey(it.name) === key;
        if (sameCode || sameKey) absorbItemSources(it);
      }
    }
    if (code && channelCache[code]) absorbItemSources(channelCache[code]);

    out.sort(function (a, b) {
      var ah = a.health === 'failed' ? 0 : 1;
      var bh = b.health === 'failed' ? 0 : 1;
      if (ah !== bh) return bh - ah;
      if (a.isAgendaStream && b.isAgendaStream) return (Number(a.index) || 0) - (Number(b.index) || 0);
      var ap = a.kind === 'youtube' ? 2 : ((a.kind === 'embed' && !a.isXuperPortal) ? 1 : (a.isXuperPortal ? 1 : 0));
      var bp = b.kind === 'youtube' ? 2 : ((b.kind === 'embed' && !b.isXuperPortal) ? 1 : (b.isXuperPortal ? 1 : 0));
      if (ap !== bp) return bp - ap;
      var al = (a.language || 'es') === 'es' ? 1 : 0;
      var bl = (b.language || 'es') === 'es' ? 1 : 0;
      if (al !== bl) return bl - al;
      return 0;
    });
    for (var oi = 0; oi < out.length; oi++) out[oi].index = oi;
    return out;
  }
  w.__xuperCollectSourcesForChannel = collectSourcesForChannel;

  var REMOVED_PORTAL_CATEGORIES = [
    'más popular', 'mas popular', 'full hd', 'hd+(265)', 'hd+ (265)',
    'playback', 'desde internet', 'eventos ppv', 'vivo gratis'
  ];

  function stripBridgeAcc(s) {
    var str = String(s || '');
    if (str.normalize) str = str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return str.toLowerCase();
  }

  function isRemovedPortalCategoryName(name) {
    var low = stripBridgeAcc(name).replace(/\s+/g, ' ').trim();
    for (var i = 0; i < REMOVED_PORTAL_CATEGORIES.length; i++) {
      if (low === REMOVED_PORTAL_CATEGORIES[i] || low.indexOf(REMOVED_PORTAL_CATEGORIES[i]) !== -1) return true;
    }
    return false;
  }

  function cleanBridgeChannelDisplayName(rawName) {
    var n = String(rawName || '').replace(/\s+/g, ' ').trim();
    n = n.replace(/\s*\|\s*(?:ar|arg|argentina|br|bra|brasil|brazil|mx|mex|mexico|co|col|colombia|cl|chl|chile|uy|uru|uruguay|pe|per|peru|ec|ecu|ecuador|es|esp|espana|españa|cr|gt|hn|sv|ni|pa|us|usa|uk|it|fr|de|latam)\b.*$/i, '');
    n = n.replace(/\s*\((?:argentina|brasil|brazil|brasileno|brasileño|mexico|méxico|colombia|chile|uruguay|peru|perú|ecuador|espana|españa|costa rica|guatemala|honduras|el salvador|nicaragua|panama|panamá|italia|francia|alemania|ee\.?uu\.?|usa|uk|portugal|latam|ar|br|mx|co|cl|uy|pe|ec|es|cr|gt|hn|sv|ni|pa|us|it|fr|de)\)\s*$/i, '');
    n = n.replace(/\[(?:geo-blocked|not 24\/7|hd|fhd|sd|ar|br|mx|co|cl|es|us)\]/gi, '');
    return n.replace(/\s+/g, ' ').trim() || String(rawName || '').trim();
  }

  function detectBridgeCountryAndLanguage(rawName, hintCat, existingCountry, existingLang) {
    var c = existingCountry ? String(existingCountry) : '';
    var l = existingLang ? String(existingLang) : '';
    var txt = stripBridgeAcc((rawName || '') + ' ' + (hintCat || ''));
    if (!l) {
      if (/\(\s*(?:en|eng|english|ingles)\s*\)|\b(?:english|ingles)\b/i.test(txt)) l = 'en';
      else if (/\(\s*(?:it|ita|italiano|italian)\s*\)|\b(?:italiano|italian)\b/i.test(txt)) l = 'it';
      else if (/\(\s*(?:fr|fra|frances|french)\s*\)|\b(?:frances|french)\b/i.test(txt)) l = 'fr';
      else if (/\(\s*(?:pt|por|portugues|portuguese)\s*\)|\b(?:portugues|portuguese)\b/i.test(txt)) l = 'pt';
      else if (/\(\s*(?:de|aleman|german)\s*\)|\b(?:aleman|german)\b/i.test(txt)) l = 'de';
    }
    if (!c) {
      if (/\b(brasil|brazil|globo|band|sbt|record|sportv|premiere|combate)\b|\(\s*br\s*\)|\|\s*br\b/i.test(txt)) { c = 'Brasil'; l = l || 'pt'; }
      else if (/\b(argentina|telefe|el trece|eltrece|tyc|tn|todo noticias|c5n|a24|ln\+|america tv|tv publica|el nueve|cronica|canal 26|pakapaka|encuentro|tectv|volver|ciudad magazine|el tres|canal luz|rosario)\b|\(\s*ar\s*\)|\|\s*ar\b/i.test(txt)) { c = 'Argentina'; l = l || 'es'; }
      else if (/\b(costa rica|teletica|repretel)\b|\(\s*cr\s*\)|\|\s*cr\b/i.test(txt)) { c = 'Costa Rica'; l = l || 'es'; }
      else if (/\b(guatemala|guatevision|azteca guate)\b|\(\s*gt\s*\)|\|\s*gt\b/i.test(txt)) { c = 'Guatemala'; l = l || 'es'; }
      else if (/\b(honduras|televicentro|hch)\b|\(\s*hn\s*\)|\|\s*hn\b/i.test(txt)) { c = 'Honduras'; l = l || 'es'; }
      else if (/\b(el salvador|tcs|megavision)\b|\(\s*sv\s*\)|\|\s*sv\b/i.test(txt)) { c = 'El Salvador'; l = l || 'es'; }
      else if (/\b(nicaragua|tn8|viva nicaragua)\b|\(\s*ni\s*\)|\|\s*ni\b/i.test(txt)) { c = 'Nicaragua'; l = l || 'es'; }
      else if (/\b(panama|telemetro|tvmax|rpctv|sertv)\b|\(\s*pa\s*\)|\|\s*pa\b/i.test(txt)) { c = 'Panamá'; l = l || 'es'; }
      else if (/\b(colombia|caracol|rcn|win sports)\b|\(\s*co\s*\)|\|\s*co\b/i.test(txt)) { c = 'Colombia'; l = l || 'es'; }
      else if (/\b(mexico|televisa|tv azteca|las estrellas|tudn|canal 5)\b|\(\s*mx\s*\)|\|\s*mx\b/i.test(txt)) { c = 'México'; l = l || 'es'; }
      else if (/\b(chile|mega|chv|chilevision|tvn)\b|\(\s*cl\s*\)|\|\s*cl\b/i.test(txt)) { c = 'Chile'; l = l || 'es'; }
      else if (/\b(uruguay|vtv|teledoce|monte carlo)\b|\(\s*uy\s*\)|\|\s*uy\b/i.test(txt)) { c = 'Uruguay'; l = l || 'es'; }
      else if (/\b(peru|america peru|latina|panamericana)\b|\(\s*pe\s*\)|\|\s*pe\b/i.test(txt)) { c = 'Perú'; l = l || 'es'; }
      else if (/\b(ecuador|ecuavisa|teleamazonas)\b|\(\s*ec\s*\)|\|\s*ec\b/i.test(txt)) { c = 'Ecuador'; l = l || 'es'; }
      else if (/\b(espana|rtve|la 1|la 2|antena 3|telecinco|cuatro|la sexta|dazn|movistar)\b|\(\s*es\s*\)|\|\s*es\b/i.test(txt)) { c = 'España'; l = l || 'es'; }
      else if (/\b(italia|italy|rai 1|rai 2|rai 3|rai news|mediaset|canale 5)\b|\(\s*it\s*\)|\|\s*it\b/i.test(txt)) { c = 'Italia'; l = l || 'it'; }
      else if (/\b(francia|france|france 2|france 24|tf1|bfmtv)\b|\(\s*fr\s*\)|\|\s*fr\b/i.test(txt)) { c = 'Francia'; l = l || 'fr'; }
      else if (/\b(alemania|germany|zdf|ard)\b|\(\s*de\s*\)|\|\s*de\b/i.test(txt)) { c = 'Alemania'; l = l || 'de'; }
      else if (/\b(estados unidos|usa|cbs|nbc|abc|fox news|bbc|sky sports)\b|\(\s*(?:us|uk|en)\s*\)/i.test(txt)) { c = 'EE.UU.'; l = l || 'en'; }
      else { c = 'LATAM'; l = l || 'es'; }
    }
    if (!l) {
      if (c === 'Brasil' || c === 'Portugal') l = 'pt';
      else if (c === 'Italia') l = 'it';
      else if (c === 'Francia') l = 'fr';
      else if (c === 'Alemania') l = 'de';
      else if (c === 'EE.UU.' || c === 'Reino Unido') l = 'en';
      else l = 'es';
    }
    return { country: c, language: l };
  }

  function canonicalLiveKey(rawName) {
    var rawLow = stripBridgeAcc(rawName).replace(/\|.*$/, '').replace(/\[[^\]]*\]/g, '').replace(/\([^)]*\)/g, '').trim();
    var s = rawLow.replace(/\b(hd|fhd|uhd|4k|sd|tv|en vivo|live|oficial|latino|panregional|argentina|ar)\b/g, ' ').replace(/\s+/g, ' ').trim();
    if (/\brosario\b/.test(rawLow)) {
      if (/\btelefe\b/.test(s)) return 'teleferosario';
      if (/\b(el tres|canal 3|lt83)\b/.test(s)) return 'eltresrosario';
      if (/\bsomos\b/.test(s)) return 'somosrosario';
    }
    if (/^(?:el\s*tres(?:\s*tv)?|canal\s*3\s*rosario)$/.test(rawLow) || s === 'el tres') return 'eltresrosario';
    if (/^(?:el\s*trece|eltrece|canal\s*13)$/.test(s) || /\beltrece\b|\bel trece\b/.test(rawLow)) return 'eltrece';
    if (/^(?:telefe|canal\s*11)$/.test(s)) return 'telefe';
    if (/^(?:america(?:\s*2)?|america\s*tv)$/.test(s)) return 'americatv';
    if (/^(?:el\s*nueve|el\s*9|canal\s*9)$/.test(s)) return 'elnueve';
    if (/^(?:tv\s*publica|canal\s*7|tvp)$/.test(s)) return 'tvpublica';
    if (/^(?:tn|todo noticias)$/.test(s)) return 'tn';
    if (/^espn\s*2$/.test(s)) return 'espn2';
    if (/^espn\s*3$/.test(s)) return 'espn3';
    if (/^espn\s*4$/.test(s)) return 'espn4';
    if (/^espn\s*(?:1)?$/.test(s)) return 'espn';
    if (/^tyc\s*sports?$/.test(s)) return 'tycsports';
    if (/^hbo\s*(?:1)?$/.test(s)) return 'hbo';
    if (/^hbo\s*2$/.test(s)) return 'hbo2';
    if (/^hbo\s*plus$/.test(s)) return 'hboplus';
    return s.replace(/[^a-z0-9+]+/g, '') || rawLow.replace(/[^a-z0-9+]+/g, '');
  }

  /* ---- Categorías de TV: nombres repetidos y orden de canales ---- */
  var portalCatAliases = {};
  var THEME_CAT_NAME_KEYS = {
    argentina: ['argentina'],
    deportes: ['deportes', 'deporte', 'deportivo', 'deportivos', 'sports'],
    cine: ['cineyseries', 'cine', 'peliculas', 'peliculasyseries', 'series'],
    noticias: ['noticias', 'noticia', 'news'],
    infantil: ['infantil', 'infantilyanime', 'infantiles', 'kids', 'ninos', 'anime'],
    musica: ['musica', 'music'],
    cultura: ['cultura', 'culturaydoc', 'documentales', 'documental'],
    latam: ['latinoamerica', 'latam'],
    centroamerica: ['centroamerica', 'centro america', 'americacentral', 'centralamerica']
  };

  function normCatKey(name) {
    var t = String(name || '');
    if (t.normalize) t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return t.toLowerCase().replace(/[^a-z0-9]+/g, '');
  }

  var THEME_CAT_PATTERNS = [
    ['deportes', /deporte|sport|futbol|soccer/],
    ['cine', /cine|pelicula|movie/],
    ['infantil', /infantil|kids|anime|dibujo|ninos/],
    ['noticias', /noticia|news/],
    ['musica', /music/],
    ['cultura', /cultura|document/],
    ['centroamerica', /centroamerica|americacentral/],
    ['latam', /^latinoamerica$|^latam$/],
    ['argentina', /^argentina$/]
  ];

  function themeIdForCatKey(key) {
    if (!key) return '';
    for (var th in THEME_CAT_NAME_KEYS) {
      if (!Object.prototype.hasOwnProperty.call(THEME_CAT_NAME_KEYS, th)) continue;
      if (THEME_CAT_NAME_KEYS[th].indexOf(key) !== -1) return th;
    }
    if (key.length <= 26) {
      for (var i = 0; i < THEME_CAT_PATTERNS.length; i++) {
        if (THEME_CAT_PATTERNS[i][1].test(key)) return THEME_CAT_PATTERNS[i][0];
      }
    }
    return '';
  }

  function addPortalCatAlias(targetId, colId) {
    var k = String(targetId);
    if (!portalCatAliases[k]) portalCatAliases[k] = [];
    if (portalCatAliases[k].indexOf(colId) === -1) portalCatAliases[k].push(colId);
  }

  function xeNameChunks(name) {
    var t = String(name || '');
    if (t.normalize) t = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return t.toLowerCase().replace(/[^a-z0-9+ ]+/g, ' ').replace(/\s+/g, ' ').trim().match(/\d+|\D+/g) || [];
  }

  function xeNaturalCompare(a, b) {
    var ca = xeNameChunks(a), cb = xeNameChunks(b);
    var n = Math.min(ca.length, cb.length);
    for (var i = 0; i < n; i++) {
      var x = ca[i], y = cb[i];
      var nx = /^\d+$/.test(x), ny = /^\d+$/.test(y);
      if (nx && ny) {
        var dx = Number(x) - Number(y);
        if (dx !== 0) return dx;
      } else if (x !== y) {
        return x < y ? -1 : 1;
      }
    }
    return ca.length - cb.length;
  }

  /* Orden: Argentina primero, luego el resto por país (A-Z) y dentro de cada país por nombre (ESPN, ESPN 2, ESPN 3...) */
  function xeSortLiveChannels(list) {
    var decorated = [];
    for (var i = 0; i < list.length; i++) decorated.push({ ch: list[i], i: i });
    decorated.sort(function (a, b) {
      var ca = String(a.ch.country || ''), cb = String(b.ch.country || '');
      var ra = /^argentina$/i.test(ca) ? 0 : (ca ? 1 : 2);
      var rb = /^argentina$/i.test(cb) ? 0 : (cb ? 1 : 2);
      if (ra !== rb) return ra - rb;
      if (ra === 1 && ca !== cb) return xeNaturalCompare(ca, cb);
      var c = xeNaturalCompare(a.ch.name, b.ch.name);
      return c !== 0 ? c : a.i - b.i;
    });
    var out = [];
    for (var j = 0; j < decorated.length; j++) out.push(decorated[j].ch);
    return out;
  }

  function classifyLiveTheme(name, hintCat) {
    var txt = stripBridgeAcc((name || '') + ' ' + (hintCat || ''));
    if (/\b(espn|tyc|fox sports|fox deportes|tnt sports|dsports|directv sports|showsport|win sports|goltv|gol tv|gol play|bein|dazn|movistar(?:\+)?\s*(?:deportes|laliga|liga|champions|f1|motogp|golf|tenis|copa)?|#vamos|vamos\b|laliga|la liga|fifa\+|real madrid|barca|sevilla fc|betis|red bull|garage tv|claro sports|deport|futbol|soccer|tennis|nba|nfl|racing|esport3|combat|teledeporte|eurosport|sport\s*tv|sky\s*sport|arena\s*sport|eleven|ziggo\s*sport|premiere|sportv)\b/i.test(txt)) return 'deportes';
    if (/\b(hbo|cinemax|tnt(?!\s*sports)|space|warner|axn|sony|universal|studio universal|star channel|fx|paramount|amc|golden|cinecanal|film\s*&\s*arts|tcm|europa europa|i-?sat|a&e|syfy|comedy central|lifetime|multipremier|de pelicula|cine|pelicula|movies?|cinema|series|novelas)\b/i.test(txt)) return 'cine';
    if (/\b(cartoon|disney|nickelodeon|nick\s*jr|discovery kids|pakapaka|cartoonito|anime|babytv|tooncast|kids|infantil)\b/i.test(txt)) return 'infantil';
    if (/\b(todo noticias|\btn\b|c5n|a24|ln\+|la nacion|canal 26|cronica|infobae|ip noticias|noticias|news|cnn|dw\b|france 24|euronews|24 horas|24h)\b/i.test(txt)) return 'noticias';
    if (/\b(mtv|vh1|quiero musica|\bcm\b|htv|telehit|trace|musica|music|hits|vorterix)\b/i.test(txt)) return 'musica';
    if (/\b(discovery|nat\s*geo|national geographic|history|animal planet|encuentro|tectv|volver|canal a|canal luz|hgtv|tlc|gourmet|mas chic|cultura|documental)\b/i.test(txt)) return 'cultura';
    if (/\b(costa rica|teletica|repretel|guatemala|guatevision|honduras|televicentro|hch|el salvador|tcs|nicaragua|tn8|panama|telemetro|tvmax|rpctv|sertv|centroamerica)\b/i.test(txt)) return 'centroamerica';
    if (/argentina/i.test(txt)) return 'argentina';
    return 'latam';
  }

  function isWorkerLiveChannel(params, meta) {
    var code = String((params && params.channelCode) || (meta && meta.channelCode) || '');
    if ((params && params.agendaUrl) || (meta && meta.agendaUrl)) return true;
    if (meta && (meta.group || meta.category) && (!meta.liveAddressList || !meta.liveAddressList.length)) return true;
    if (params && (params.group || params.category) && (!params.liveAddressList || !params.liveAddressList.length)) return true;
    return /^(?:ch|arg|dep|yt|evt)-/i.test(code);
  }

  function loadWorkerLiveGroup(colId, cb) {
    var grp = String(colId || 'unified').toLowerCase();
    if (Number(colId) === 76206) grp = 'deportes';
    else if (Number(colId) === 76205) grp = 'cine';
    else if (Number(colId) === 79146) grp = 'infantil';
    else if (Number(colId) === 76193) grp = 'noticias';
    else if (Number(colId) === 76183) grp = 'musica';
    else if (Number(colId) === 76196) grp = 'cultura';
    else if (Number(colId) === 76182) grp = 'unified';

    if (w.XeArgentinaLive && typeof w.XeArgentinaLive.loadGroup === 'function') {
      return w.XeArgentinaLive.loadGroup(grp, function (list) {
        cb((list || []).slice());
      });
    }
    if (w.XeArgentinaLive && typeof w.XeArgentinaLive.loadAll === 'function') {
      return w.XeArgentinaLive.loadAll(function (all) {
        if (grp === 'unified') return cb((all || []).slice());
        cb((all || []).filter(function (c) { return c.category === grp; }));
      });
    }
    cb([]);
  }

  function mergeLiveChannelLists(portalList, complementaryList) {
    var byKey = {};
    var order = [];
    var lists = [portalList || [], complementaryList || []];

    function buildPortalSource(ch, k, idx) {
      var info = detectBridgeCountryAndLanguage(ch.name, ch.categoryName || ch.category, ch.country, ch.language);
      return {
        index: idx,
        id: 'xuper-' + k + '-1',
        label: 'Xuper Host (Portal)',
        provider: 'xuper',
        quality: ch.uhd ? '1080p' : 'HD',
        kind: 'hls',
        health: 'healthy',
        country: info.country,
        language: info.language || 'es',
        isXuperPortal: true,
        channelCode: ch.channelCode,
        liveAddressList: ch.liveAddressList
      };
    }

    function dedupSourcesList(srcs) {
      var res = [];
      var seenS = Object.create(null);
      for (var s = 0; s < srcs.length; s++) {
        var it = srcs[s];
        if (!it || typeof it !== 'object') continue;
        var keyS = it.isXuperPortal
          ? ('xuper:' + String(it.channelCode || it.id || s))
          : String(it.url || it.streamUrl || it.embedUrl || ('src:' + s));
        if (seenS[keyS]) continue;
        seenS[keyS] = true;
        res.push(it);
      }
      res.sort(function (a, b) {
        var ah = a.health === 'failed' ? 0 : 1;
        var bh = b.health === 'failed' ? 0 : 1;
        if (ah !== bh) return bh - ah;
        var ap = (a.kind === 'youtube' || a.embedUrl) ? 2 : (a.isXuperPortal ? 1 : 0);
        var bp = (b.kind === 'youtube' || b.embedUrl) ? 2 : (b.isXuperPortal ? 1 : 0);
        if (ap !== bp) return bp - ap;
        var al = (a.language || 'es') === 'es' ? 1 : 0;
        var bl = (b.language || 'es') === 'es' ? 1 : 0;
        if (al !== bl) return bl - al;
        return 0;
      });
      for (var r = 0; r < res.length; r++) res[r].index = r;
      return res;
    }

    function absorb(ch) {
      if (!ch || !ch.name) return;
      var k = canonicalLiveKey(ch.name) || String(ch.channelCode || ch.name);
      var cat = classifyLiveTheme(ch.name, ch.category || ch.categoryName || ch.group);
      var info = detectBridgeCountryAndLanguage(ch.name, ch.categoryName || ch.category, ch.country, ch.language);
      var cleanName = cleanBridgeChannelDisplayName(ch.name);
      var hasPortalStream = Array.isArray(ch.liveAddressList) && ch.liveAddressList.length > 0;
      var entry = byKey[k];
      if (!entry) {
        entry = {};
        for (var prop in ch) {
          if (Object.prototype.hasOwnProperty.call(ch, prop)) entry[prop] = ch[prop];
        }
        entry.name = cleanName || ch.name;
        entry.category = ch.category || cat;
        entry.group = entry.category;
        entry.country = ch.country || info.country;
        entry.language = ch.language || info.language;
        entry.logo = proxyImg(entry.logo || '', entry.name);
        entry.sources = Array.isArray(ch.sources) ? ch.sources.slice() : [];
        if (hasPortalStream) {
          entry.sources.unshift(buildPortalSource(ch, k, 0));
        } else if (!entry.sources.length && (ch.streamUrl || ch.url || ch.embedUrl)) {
          entry.sources.push({
            index: 0,
            id: String(ch.channelCode || k) + '-1',
            label: ch.providerLabel || ch.provider || 'Señal Directa',
            provider: ch.provider || 'direct',
            url: ch.streamUrl || ch.url || '',
            embedUrl: ch.embedUrl || '',
            quality: ch.uhd ? '1080p' : 'HD',
            kind: ch.kind || (ch.embedUrl ? ((ch.isYoutube || /(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(ch.embedUrl)) ? 'youtube' : 'embed') : 'hls'),
            health: 'healthy',
            country: entry.country,
            language: entry.language
          });
        }
        entry.sources = dedupSourcesList(entry.sources);
        entry.sourceCount = entry.sources.length;
        byKey[k] = entry;
        order.push(entry);
        return;
      }

      if (hasPortalStream && (!Array.isArray(entry.liveAddressList) || !entry.liveAddressList.length)) {
        entry.liveAddressList = ch.liveAddressList.slice();
        if (ch.channelCode) entry.channelCode = ch.channelCode;
        delete entry.streamUrl;
        delete entry.url;
        entry.sources.unshift(buildPortalSource(ch, k, 0));
      }
      var hasRealEntryLogo = entry.logo && String(entry.logo).indexOf('/img?badge=') === -1;
      var hasRealChLogo = ch.logo && String(ch.logo).indexOf('/img?badge=') === -1;
      if ((!hasRealEntryLogo && hasRealChLogo) || (!entry.logo && ch.logo)) {
        entry.logo = proxyImg(ch.logo, entry.name);
      }
      if (ch.uhd) entry.uhd = true;
      if (entry.language !== 'es' && (ch.language === 'es' || info.language === 'es')) {
        entry.language = 'es';
        entry.country = ch.country || info.country;
      }
      if (Array.isArray(ch.sources) && ch.sources.length) {
        for (var si = 0; si < ch.sources.length; si++) {
          entry.sources.push(ch.sources[si]);
        }
      } else if (!hasPortalStream && (ch.streamUrl || ch.url || ch.embedUrl)) {
        entry.sources.push({
          index: entry.sources.length,
          id: String(ch.channelCode || k) + '-' + (entry.sources.length + 1),
          label: ch.providerLabel || ch.provider || 'Señal Directa',
          provider: ch.provider || 'direct',
          url: ch.streamUrl || ch.url || '',
          embedUrl: ch.embedUrl || '',
          quality: ch.uhd ? '1080p' : 'HD',
          kind: ch.kind || (ch.embedUrl ? ((ch.isYoutube || /(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(ch.embedUrl)) ? 'youtube' : 'embed') : 'hls'),
          health: 'healthy',
          country: ch.country || info.country,
          language: ch.language || info.language
        });
      }
      entry.sources = dedupSourcesList(entry.sources);
      entry.sourceCount = entry.sources.length;
      var chIsRealYt = Boolean(ch.isYoutube || ch.kind === 'youtube' || (ch.embedUrl && /(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(ch.embedUrl) && !/\/embed\/live_stream\?channel=/i.test(ch.embedUrl)));
      if (ch.embedUrl && chIsRealYt && !entry.embedUrl) {
        entry.embedUrl = ch.embedUrl;
        entry.isYoutube = true;
      }
      var topS0 = entry.sources.length && entry.sources[0];
      if (topS0 && topS0.kind === 'youtube' && topS0.embedUrl) {
        entry.embedUrl = topS0.embedUrl;
        entry.isYoutube = true;
      }
    }

    for (var l = 0; l < lists.length; l++) {
      for (var i = 0; i < lists[l].length; i++) {
        absorb(lists[l][i]);
      }
    }
    var spanishFirst = [];
    var nonSpanish = [];
    for (var j = 0; j < order.length; j++) {
      if ((order[j].language || 'es') === 'es') spanishFirst.push(order[j]);
      else nonSpanish.push(order[j]);
    }
    var finalOrder = xeSortLiveChannels(spanishFirst).concat(xeSortLiveChannels(nonSpanish));
    for (var fIdx = 0; fIdx < finalOrder.length; fIdx++) {
      finalOrder[fIdx].index = fIdx + 1;
    }
    if (w.XePlayerSources && typeof w.XePlayerSources.registerChannelList === 'function') {
      try { w.XePlayerSources.registerChannelList(finalOrder); } catch (_) {}
    }
    return finalOrder;
  }

  function unwrapWorkerAndRelayUrl(rawUrl) {
    var u = String(rawUrl || '');
    if (!u) return '';
    try {
      var rb = (w.XuperRelay && typeof w.XuperRelay.relayBase === 'function') ? w.XuperRelay.relayBase() : '';
      if (rb && u.indexOf(rb + '/stream?') === 0) {
        var qs = u.slice((rb + '/stream?').length).split('&');
        for (var qi = 0; qi < qs.length; qi++) {
          var kv = qs[qi].split('=');
          if (kv[0] === 'url' && kv[1]) {
            var dec = decodeURIComponent(kv[1]);
            if (/^https?:\/\//i.test(dec)) return dec;
          }
        }
      }
    } catch (_) {}
    // FlowToken: si la URL ya trae /tok_ (o envuelve una con tok_), no desenvolver a la enc original.
    if (/\/tok_/i.test(u)) {
      try {
        var decTok = decodeURIComponent(u);
        if (/\/tok_/i.test(decTok)) return decTok.indexOf('/stream?') === -1 ? u : decTok;
      } catch (_) {}
      return u;
    }
    var mUnwrap = /^https:\/\/[^\/]+\.workers\.dev\/(?:stream\?url=)?(.+)$/i.exec(u);
    if (mUnwrap) {
      try {
        var decW = decodeURIComponent(mUnwrap[1]);
        if (/^https?:\/\//i.test(decW)) return decW;
      } catch (_) {}
      if (/^https?:\/\//i.test(mUnwrap[1])) return mUnwrap[1];
    }
    return u;
  }

  function flowIsCvattvDash(u) {
    try { return /cvattv\.com\.ar$/i.test(new URL(String(u || '')).hostname); } catch (_) { return false; }
  }
  function flowHasTok(u) { return /\/tok_/i.test(String(u || '')); }
  function flowNormalizeDashUrl(u) {
    var t = String(u || '').trim();
    if (!t) return t;
    if (!/^https?:\/\//i.test(t)) t = 'https://cdn.cvattv.com.ar/live/' + t.replace(/^\/+/, '');
    /* Igual que la APK PelisJuanita y el Worker: ClearKey usa la variante cenc */
    if (t.indexOf('SA_Live_dash_cenc') === -1) {
      t = t.replace('SA_Live_dash_enc_C', 'SA_Live_dash_cenc').replace('SA_Live_dash_enc_U', 'SA_Live_dash_cenc').replace('SA_Live_dash_enc', 'SA_Live_dash_cenc');
    }
    return t;
  }
  function flowAlternateDashUrl(u) {
    var t = flowNormalizeDashUrl(u);
    if (!t || !/cvattv\.com\.ar/i.test(t)) return '';
    if (/SA_Live_dash_enc_C/i.test(t)) return t.replace(/SA_Live_dash_enc_C/i, 'SA_Live_dash_cenc');
    if (/SA_Live_dash_enc_U/i.test(t)) return t.replace(/SA_Live_dash_enc_U/i, 'SA_Live_dash_cenc');
    if (/SA_Live_dash_enc/i.test(t)) return t.replace(/SA_Live_dash_enc/i, 'SA_Live_dash_cenc');
    if (/SA_Live_dash_cenc/i.test(t)) return t.replace(/SA_Live_dash_cenc/i, 'SA_Live_dash_enc_C');
    return '';
  }
  // === v143: fallback DIRECTO sin /tok_ (sin tokenizar, sin relay, Shaka sigue siendo
  // el reproductor que carga estas URLs) ===
  // Prueba variantes de subdominio del CDN de cvattv + la variante SA_Live_dash_enc_C, por si
  // el host/variante que vino del catalogo esta caido para esta IP/ISP pero otro subdominio del
  // mismo CDN si responde. La lista es ajustable a mano: sumar aqui cualquier subdominio nuevo
  // que se detecte funcionando (no hay forma de "adivinarlos" con certeza, por eso se prueban
  // en orden en vez de asumir que uno en particular sirve).
  var FLOW_CVATTV_HOST_CANDIDATES = [
    'cdn.cvattv.com.ar',
    'cdn01.cvattv.com.ar',
    'cdn02.cvattv.com.ar',
    'cdn1.cvattv.com.ar',
    'cdn2.cvattv.com.ar',
    'cdnlive.cvattv.com.ar',
    'live.cvattv.com.ar'
  ];
  function flowSwapDashVariant(u, wantCenc) {
    if (!u) return u;
    if (wantCenc) {
      if (/SA_Live_dash_cenc/i.test(u)) return u;
      return u.replace(/SA_Live_dash_enc_C/i, 'SA_Live_dash_cenc').replace(/SA_Live_dash_enc_U/i, 'SA_Live_dash_cenc').replace(/SA_Live_dash_enc\b/i, 'SA_Live_dash_cenc');
    }
    if (/SA_Live_dash_enc_C/i.test(u)) return u;
    if (/SA_Live_dash_cenc/i.test(u)) return u.replace(/SA_Live_dash_cenc/i, 'SA_Live_dash_enc_C');
    return u;
  }
  // Lista ordenada de URLs DIRECTAS (mismo path, sin /tok_, sin relay) para reintentar cuando
  // la URL original y su /tok_ fallan: cada host candidato, en las dos variantes (cenc y enc_C).
  function flowBuildDirectNoTokCandidates(rawUrl) {
    var base = flowNormalizeDashUrl(rawUrl);
    if (!base || !flowIsCvattvDash(base)) return [];
    var baseNoTok = flowHasTok(base) ? base.replace(/\/tok_[^/]+\//i, '/') : base;
    var path = '';
    try { var pu = new URL(baseNoTok); path = pu.pathname + pu.search; } catch (_) {
      var m = /^https?:\/\/[^\/]+(\/.*)$/i.exec(baseNoTok);
      path = m ? m[1] : '';
    }
    if (!path) return [];
    var origHost = '';
    try { origHost = new URL(baseNoTok).hostname.toLowerCase(); } catch (_) {}
    var hosts = FLOW_CVATTV_HOST_CANDIDATES.slice();
    if (origHost && hosts.indexOf(origHost) === -1) hosts.unshift(origHost);
    var seen = {};
    var out = [];
    for (var hi = 0; hi < hosts.length; hi++) {
      for (var vi = 0; vi < 2; vi++) {
        var variantUrl = flowSwapDashVariant('https://' + hosts[hi] + path, vi === 1);
        if (flowHasTok(variantUrl) || seen[variantUrl] || variantUrl === baseNoTok) continue;
        seen[variantUrl] = true;
        out.push(variantUrl);
      }
    }
    return out;
  }
  w.__xeBuildCvattvDirectCandidates = flowBuildDirectNoTokCandidates;
  // === Modo opcional con la extension "VideoPlayer MPD/M3U8/M3U/EPG" (sharkiller.dev) ===
  // ID de Chrome: opmeopcambhfimffbomjgemehjkbbmji. Protocolo publico (wiki del proyecto,
  // paginas "Embed player" y "URL parameters"): la extension tiene sus propias paginas de
  // reproduccion (chrome-extension://<id>/pages/player.html para un MPD/video suelto,
  // .../iptv/player.html para listas .m3u/.m3u8); la URL del medio va como hash (#url) y un
  // parametro opcional &headers= con un JSON en Base64 ({"origin":"...","referer":"...",
  // "user-agent":"..."}) fuerza esos headers en el pedido que hace la extension. Eso es lo que
  // permite fijar Origin/Referer de portal.app.flow.com.ar cuando el borde lo exige, algo que
  // una WebApp pura no puede hacer via fetch/XHR/Shaka (el navegador no deja falsificar esos
  // headers). No expone ningun objeto en window: se detecta metiendo un iframe oculto a su
  // pagina y viendo si carga (si no esta instalada, el navegador tira net::ERR_FAILED).
  // Si no esta instalada, no pasa nada: se sigue con el fallback 100% directo de siempre.
  var FLOW_EXT_ID = 'opmeopcambhfimffbomjgemehjkbbmji';
  function flowExtPlayerUrl(kind) {
    return 'chrome-extension://' + FLOW_EXT_ID + '/' + (kind === 'iptv' ? 'iptv/player.html' : 'pages/player.html');
  }
  var flowExtCache = { checked: false, available: false, pending: null };
  function flowDetectExtension() {
    if (flowExtCache.checked) return Promise.resolve(flowExtCache.available);
    if (flowExtCache.pending) return flowExtCache.pending;
    flowExtCache.pending = new Promise(function (resolve) {
      var done = false;
      function finish(ok) {
        if (done) return;
        done = true;
        flowExtCache.checked = true;
        flowExtCache.available = ok;
        flowExtCache.pending = null;
        resolve(ok);
      }
      var fetchFn = (typeof fetch === 'function') ? fetch : null;
      if (!fetchFn) { finish(false); return; }
      var ctrl = null, timer = null;
      try {
        if (typeof AbortController !== 'undefined') ctrl = new AbortController();
      } catch (_) {}
      timer = setTimeout(function () {
        try { if (ctrl) ctrl.abort(); } catch (_) {}
        finish(false);
      }, 1200);
      var fOpts = { method: 'GET' };
      if (ctrl) fOpts.signal = ctrl.signal;
      fetchFn(flowExtPlayerUrl('direct'), fOpts).then(function (r) {
        if (!r || !r.ok) {
          if (timer) clearTimeout(timer);
          try { if (r && r.body && r.body.cancel) r.body.cancel(); } catch (_) {}
          finish(false);
          return;
        }
        return r.text().then(function (txt) {
          if (timer) clearTimeout(timer);
          finish(Boolean(txt && /<html|<script|<title|player/i.test(txt)));
        });
      }).catch(function () {
        if (timer) clearTimeout(timer);
        finish(false);
      });
    });
    return flowExtCache.pending;
  }
  function flowExtensionAvailable() { return !!flowExtCache.available; }
  // Dispara la deteccion apenas carga el bridge para que ya este resuelta cuando haga falta.
  try { flowDetectExtension(); } catch (_) {}
  // Arma la URL de la extension (headers y ClearKeys embebidos en Base64) para el MPD/URL dado.
  function flowBuildExtensionPlayerUrl(mediaUrl, headers, clearKeys) {
    var s = String(mediaUrl || '');
    if (!s) return '';
    var kind = (/\.m3u8?(?:$|[?#])/i.test(s) && !/\.mpd(?:$|[?#])/i.test(s)) ? 'iptv' : 'direct';
    var base = flowExtPlayerUrl(kind);
    var h = headers || {};
    var hdrJson = '';
    var ckJson = '';
    try {
      var ua = h.userAgent || h['user-agent'];
      if (h.origin || h.referer || ua) {
        var hdrObj = {};
        if (h.origin) hdrObj.origin = h.origin;
        if (h.referer) hdrObj.referer = h.referer;
        if (ua) hdrObj['user-agent'] = ua;
        hdrJson = btoa(JSON.stringify(hdrObj));
      }
    } catch (_) {}
    try {
      if (clearKeys && typeof clearKeys === 'object') {
        var ckClean = {};
        var ckCnt = 0;
        for (var k in clearKeys) {
          if (!Object.prototype.hasOwnProperty.call(clearKeys, k)) continue;
          var kh = String(k || '').replace(/[^0-9a-fA-F]/g, '').toLowerCase();
          var vh = String(clearKeys[k] || '').replace(/[^0-9a-fA-F]/g, '').toLowerCase();
          if (kh && vh) { ckClean[kh] = vh; ckCnt++; }
        }
        if (ckCnt > 0) ckJson = btoa(JSON.stringify(ckClean));
      }
    } catch (_) {}
    var mediaHref = s;
    try {
      var mu = new URL(s);
      if (hdrJson) mu.searchParams.set('headers', hdrJson);
      if (ckJson) mu.searchParams.set('ck', ckJson);
      mediaHref = mu.toString();
    } catch (_) {
      var sep = s.indexOf('?') !== -1 ? '&' : '?';
      if (hdrJson) { mediaHref += sep + 'headers=' + encodeURIComponent(hdrJson); sep = '&'; }
      if (ckJson) { mediaHref += sep + 'ck=' + encodeURIComponent(ckJson); }
    }
    return base + '#' + mediaHref;
  }
  w.__xeFlowBuildExtensionPlayerUrl = flowBuildExtensionPlayerUrl;
  w.__xeFlowExtensionAvailable = flowExtensionAvailable;
  w.__xeFlowExtensionDetect = flowDetectExtension;
  // === v7.24.8b: "no-referrer" scoped a la ventana en que se prueba el fallback directo ===
  // Replica el <meta name="referrer" content="no-referrer"> que usan los wrappers que abren
  // cvattv directo sin token: mientras el CDN no exija Origin/Referer de portal.app.flow.com.ar
  // (esa parte la cubre la extension, no esto), no mandar Referer del todo suele alcanzar.
  // Se agrega/saca dinamicamente para no afectar al resto de la app (relay, pelisjuanita, etc.,
  // que van con headers explicitos via el Worker y no dependen del Referer real del navegador).
  function flowApplyNoReferrer() {
    try {
      var existing = document.querySelector('meta[name="referrer"][data-xe-flow-direct]');
      if (existing) return existing;
      var m = document.createElement('meta');
      m.setAttribute('name', 'referrer');
      m.setAttribute('content', 'no-referrer');
      m.setAttribute('data-xe-flow-direct', '1');
      document.head.appendChild(m);
      return m;
    } catch (_) { return null; }
  }
  function flowRemoveNoReferrer(m) {
    try { if (m && m.parentNode) m.parentNode.removeChild(m); } catch (_) {}
  }
  w.__xeApplyNoReferrer = flowApplyNoReferrer;
  w.__xeRemoveNoReferrer = flowRemoveNoReferrer;
  // Prueba liviana (GET con Range de 1 byte, sin cookies, sin referrer) antes de cargar el
  // candidato en Shaka: como la respuesta cross-origin suele venir opaca (no se puede leer el
  // status), que la promesa resuelva sin tirar error ya indica que el host respondio algo; un
  // error de red/DNS (host caido o bloqueado) sí se puede detectar y descarta ese candidato.
  function flowProbeDirectUrl(url) {
    return new Promise(function (resolve) {
      var done = false;
      function finish(ok) { if (!done) { done = true; resolve(ok); } }
      var ctrl = null, timer = null;
      try {
        if (typeof AbortController !== 'undefined') {
          ctrl = new AbortController();
          timer = setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 3000);
        }
      } catch (_) {}
      var opts = { method: 'GET', credentials: 'omit', referrerPolicy: 'no-referrer', mode: 'cors' };
      if (ctrl) opts.signal = ctrl.signal;
      var fetchFn = (typeof fetch === 'function') ? fetch : null;
      if (!fetchFn) { finish(true); return; }
      fetchFn(url, opts).then(function (r) {
        if (timer) clearTimeout(timer);
        try { if (r.body && r.body.cancel) r.body.cancel(); } catch (_) {}
        finish(Boolean(r && r.status > 0 && r.status < 400));
      }).catch(function () {
        if (timer) clearTimeout(timer);
        finish(false);
      });
    });
  }
  w.__xeProbeCvattvDirectUrl = flowProbeDirectUrl;
  // === v131: FlowToken DIRECTO desde la TV (IP argentina, sin Worker/Render) ===
  var FLOW_DIRECT_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 8 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Mobile Safari/537.36';
  var flowDirectTokenCache = {};
  /* v140: tokenizacion manual por redirect. El XHR sigue redirects y nunca
     expone Location cross-origin; fetch con redirect:'follow' (v139) descarga
     el MPD entero y en WebView TV viejos r.url puede no exponer la URL tok_.
     Con redirect:'manual' se lee el header Location exacto (302 -> /tok_...)
     sin descargar el manifiesto, igual que hace la web de PelisJuanita.
     Si el navegador degrada a 'opaqueredirect', se reintenta con 'follow'
     y se usa r.url como respaldo. */
  function flowFetchNoFollow(url) {
    return new Promise(function (resolve) {
      var done = false;
      function finish(v) { if (!done) { done = true; resolve(v); } }
      var fetchFn = (typeof fetch === 'function') ? fetch : null;
      if (fetchFn) {
        function doFetch(mode, isRetry) {
          var ctrl = null;
          var timer = null;
          try {
            if (typeof AbortController !== 'undefined') {
              ctrl = new AbortController();
              timer = setTimeout(function () { try { ctrl.abort(); } catch (_) {} }, 2800);
            }
          } catch (_) {}
          var opts = { method: 'GET', credentials: 'omit', redirect: mode };
          if (ctrl) opts.signal = ctrl.signal;
          fetchFn(url, opts).then(function (r) {
            if (timer) clearTimeout(timer);
            var loc = '';
            try { loc = r.headers.get('location') || ''; } catch (_) {}
            var rtype = '';
            try { rtype = r.type || ''; } catch (_) {}
            /* opaqueredirect: el navegador siguio el redirect pero oculta
               Location y r.url. Reintentar siguiendo y leyendo r.url. */
            if (!isRetry && (rtype === 'opaqueredirect' || (!loc && r.status === 0))) {
              try { if (r.body && r.body.cancel) r.body.cancel(); } catch (_) {}
              doFetch('follow', true);
              return;
            }
            try { if (r.body && r.body.cancel) r.body.cancel(); } catch (_) {}
            finish({ status: r.status || 0, location: loc, finalUrl: r.url || url });
          }).catch(function () {
            if (timer) clearTimeout(timer);
            finish({ status: 0, location: '', finalUrl: url });
          });
        }
        doFetch('manual', false);
        return;
      }
      finish({ status: 0, location: '', finalUrl: url });
    });
  }
  /* v142: tokenizacion NATIVA opcional (como FlowTokenManager de la APK
     PelisJuanita). Si el APK expone window.XeAndroidExo.getFlowTokenizedUrl(url)
     o tokenizeFlowUrl(url), se usa Java HttpURLConnection con
     setInstanceFollowRedirects(false) leyendo el header Location exacto,
     sin depender de que el WebView exponga redirects de fetch.
     Si no existe, se sigue con fetch manual (v140). El resultado se cachea
     igual y debe contener /tok_ para considerarse valido. */
  function flowTokenizeNative(rawUrl) {
    try {
      var b = null;
      try { b = w.XeFlowToken || null; } catch (_) {}
      if (!b) { try { b = w.XeAndroidExo || null; } catch (_) {} }
      if (!b) { try { b = (w.parent && w.parent.XeFlowToken) || null; } catch (_) {} }
      if (!b) { try { b = (w.parent && w.parent.XeAndroidExo) || null; } catch (_) {} }
      if (!b) return null;
      var fn = null;
      if (typeof b.getFlowTokenizedUrl === 'function') fn = b.getFlowTokenizedUrl;
      else if (typeof b.tokenizeFlowUrl === 'function') fn = b.tokenizeFlowUrl;
      else if (typeof b.getTokenizedUrl === 'function') fn = b.getTokenizedUrl;
      if (!fn) return null;
      var out = fn.call(b, rawUrl);
      if (out && typeof out.then === 'function') return out;
      return Promise.resolve(out);
    } catch (_) { return null; }
  }
  function flowTokenizeDirect(rawUrl) {
    var start = flowNormalizeDashUrl(rawUrl);
    var hit = flowDirectTokenCache[start];
    if (hit && hit.url && flowHasTok(hit.url) && (Date.now() - hit.ts) < 4 * 60 * 1000) {
      return Promise.resolve({ url: hit.url, origin: 'https://portal.app.flow.com.ar', referer: 'https://portal.app.flow.com.ar/', flowTokenized: true });
    }
    var nativeP = flowTokenizeNative(start);
    if (nativeP) {
      return Promise.resolve(nativeP).then(function (nativeUrl) {
        var nu = String(nativeUrl || '');
        if (nu && flowHasTok(nu)) {
          flowDirectTokenCache[start] = { url: nu, ts: Date.now() };
          return { url: nu, origin: 'https://portal.app.flow.com.ar', referer: 'https://portal.app.flow.com.ar/', flowTokenized: true };
        }
        return null;
      }).then(function (nativeRes) {
        if (nativeRes) return nativeRes;
        return flowTokenizeDirectJs(start);
      }).catch(function () { return flowTokenizeDirectJs(start); });
    }
    return flowTokenizeDirectJs(start);
  }
  function flowClearTokenCache(rawUrl) {
    if (!rawUrl) { flowDirectTokenCache = {}; return; }
    var norm = flowNormalizeDashUrl(rawUrl);
    if (flowDirectTokenCache[norm]) delete flowDirectTokenCache[norm];
    if (flowDirectTokenCache[rawUrl]) delete flowDirectTokenCache[rawUrl];
    for (var ck in flowDirectTokenCache) {
      if (Object.prototype.hasOwnProperty.call(flowDirectTokenCache, ck)) {
        var entry = flowDirectTokenCache[ck];
        if (entry && entry.url && entry.url === rawUrl) delete flowDirectTokenCache[ck];
      }
    }
  }
  w.__xeClearFlowTokenCache = flowClearTokenCache;
  w.__xeRetokenizeFlowUrl = function (rawUrl, clearOld) {
    if (clearOld) flowClearTokenCache(rawUrl);
    var baseTarget = rawUrl;
    if (clearOld && flowHasTok(rawUrl)) {
      baseTarget = String(rawUrl).replace(/\/tok_[^/]+\//i, '/');
    }
    return flowTokenizeDirect(baseTarget);
  };
  function flowTokenizeDirectJs(start) {
    var current = start;
    var hops = 0;
    var deadline = Date.now() + 7000;
    function step() {
      if (Date.now() > deadline) return Promise.resolve({ url: current, origin: 'https://portal.app.flow.com.ar', referer: 'https://portal.app.flow.com.ar/', flowTokenized: flowHasTok(current) });
      if (flowHasTok(current)) {
        flowDirectTokenCache[start] = { url: current, ts: Date.now() };
        return Promise.resolve({ url: current, origin: 'https://portal.app.flow.com.ar', referer: 'https://portal.app.flow.com.ar/', flowTokenized: true });
      }
      if (hops++ >= 6) return Promise.resolve({ url: current, origin: 'https://portal.app.flow.com.ar', referer: 'https://portal.app.flow.com.ar/', flowTokenized: flowHasTok(current) });
      return flowFetchNoFollow(current).then(function (r) {
        if (r.status >= 300 && r.status < 400 && r.location) {
          try { current = new URL(r.location, current).toString(); } catch (_) { return { url: current, origin: '', referer: '', flowTokenized: false }; }
          return step();
        }
        if (r.finalUrl && flowHasTok(r.finalUrl)) current = r.finalUrl;
        return { url: current, origin: 'https://portal.app.flow.com.ar', referer: 'https://portal.app.flow.com.ar/', flowTokenized: flowHasTok(current) };
      });
    }
    return step();
  }
  // === v134: APIs PelisJuanita DIRECTO en el repo (sin consultar el Worker) ===
  // Igual que la web de PelisJuanita: el navegador pide canales_json.php (CORS *),
  // tokeniza el DASH de cvattv desde SU propia IP y reproduce directo.
  // El Worker queda solo como respaldo si el directo falla.
  var PELIS_CANALES_URL = 'https://pelisjuanita.com/tv/app/canales_json.php';
  var pelisCanalesCache = null;
  var pelisCanalesTs = 0;
  var pelisCanalesPromise = null;
  var pelisBlockedUntil = 0;
  var PELIS_BLOCK_COOLDOWN_MS = 10 * 60 * 1000;
  function pelisIsBlocked() {
    return !!(pelisBlockedUntil && Date.now() < pelisBlockedUntil);
  }
  function pelisFetchJson(url) {
    return new Promise(function (resolve, reject) {
      try {
        var xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.timeout = 6500;
        xhr.setRequestHeader('Accept', 'application/json, text/plain, */*');
        xhr.onreadystatechange = function () {
          if (xhr.readyState === 4) {
            if (xhr.status >= 200 && xhr.status < 300) {
              var rawTxt = String(xhr.responseText || '').replace(/^\s+/, '');
              if (/^<!doctype|^<html/i.test(rawTxt)) {
                pelisBlockedUntil = Date.now() + PELIS_BLOCK_COOLDOWN_MS;
                return reject(new Error('Cloudflare HTML'));
              }
              try { resolve(JSON.parse(rawTxt)); } catch (e) { reject(e); }
            } else {
              if (xhr.status === 0 || xhr.status === 401 || xhr.status === 403 || xhr.status === 503) {
                pelisBlockedUntil = Date.now() + PELIS_BLOCK_COOLDOWN_MS;
              }
              reject(new Error('HTTP ' + xhr.status));
            }
          }
        };
        xhr.onerror = function () { pelisBlockedUntil = Date.now() + PELIS_BLOCK_COOLDOWN_MS; reject(new Error('red')); };
        xhr.ontimeout = function () { pelisBlockedUntil = Date.now() + PELIS_BLOCK_COOLDOWN_MS; reject(new Error('timeout')); };
        xhr.send(null);
      } catch (e) { reject(e); }
    });
  }
  function pelisLoadCanales(force) {
    var now = Date.now();
    if (!force && pelisCanalesCache && (now - pelisCanalesTs) < 5 * 60 * 1000) return Promise.resolve(pelisCanalesCache);
    if (!force && pelisIsBlocked()) return Promise.reject(new Error('pelis-cooldown'));
    if (pelisCanalesPromise && !force) return pelisCanalesPromise;
    if (force) pelisBlockedUntil = 0;
    pelisCanalesPromise = pelisFetchJson(PELIS_CANALES_URL).then(function (data) {
      var list = Array.isArray(data) ? data : (data && (data.canales || data.data)) || [];
      pelisCanalesCache = list; pelisCanalesTs = Date.now(); pelisBlockedUntil = 0; pelisCanalesPromise = null;
      return list;
    }).catch(function (e) { pelisCanalesPromise = null; throw e; });
    return pelisCanalesPromise;
  }
  function pelisNormKey(x) {
    return String(x || '').replace(/\u24bc/g, '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ').replace(/\b(hd|fhd|uhd|4k|sd|tv|en vivo|live|panregional|sur|latin america|latinoamerica|24 7|g)\b/g, ' ').replace(/\s+/g, ' ').trim();
  }
  var PELIS_SLUG_ALIASES = {
    eltresrosario: ['eltres', 'el-tres', 'el-tres-rosario'],
    eltres: ['eltres', 'el-tres', 'el-tres-rosario'],
    tvpublica: ['tv-publica', 'tvp', 'canal-7'],
    elgourmet: ['el-gourmet', 'el-gourmet-panregional'],
    santafecanal: ['rts-santa-fe', 'santa-fe-canal', '5r-tv'],
    pakapaka: ['pakapaka', 'paka-paka']
  };
  function pelisClearKeysFrom(item) {
    if (!item) return null;
    /* v137: el Worker serializa las claves PelisJuanita como
       drmLicenseUri='?kid=<kid>&key=<key2>' (no como campos key/key2 sueltos).
       Sin este parseo, clearKeys quedaba null y el DASH cifrado nunca arrancaba. */
    var kid = String(item.key || item.keyId || item.kid || '').replace(/-/g, '').toLowerCase();
    var kval = String(item.key2 || item.keyValue || item.k || '').replace(/-/g, '').toLowerCase();
    if (!(/^[0-9a-f]{32}$/.test(kid) && /^[0-9a-f]{32}$/.test(kval))) {
      var lic = String(item.drmLicenseUri || item.licenseUri || '');
      var mk = /[?&]kid=([0-9a-fA-F-]{32,36})/.exec(lic);
      var mv = /[?&]key=([0-9a-fA-F-]{32,36})/.exec(lic);
      if (mk && mv) {
        kid = mk[1].replace(/-/g, '').toLowerCase();
        kval = mv[1].replace(/-/g, '').toLowerCase();
      }
    }
    if (item.clearKeys && typeof item.clearKeys === 'object') {
      for (var ck in item.clearKeys) {
        if (Object.prototype.hasOwnProperty.call(item.clearKeys, ck)) {
          var ckk = String(ck).replace(/-/g, '').toLowerCase();
          var ckv = String(item.clearKeys[ck]).replace(/-/g, '').toLowerCase();
          if (/^[0-9a-f]{32}$/.test(ckk) && /^[0-9a-f]{32}$/.test(ckv)) { var co = {}; co[ckk] = ckv; return co; }
        }
      }
    }
    if (/^[0-9a-f]{32}$/.test(kid) && /^[0-9a-f]{32}$/.test(kval)) { var o = {}; o[kid] = kval; return o; }
    return null;
  }
  function pelisFindChannel(params, meta) {
    var wantName = pelisNormKey((params && params.name) || (meta && meta.name) || '');
    var wantSlug = String((params && (params.slug || params.channelSlug)) || (meta && (meta.slug || meta.channelSlug)) || '').toLowerCase();
    var wantCode = String((params && params.channelCode) || (meta && meta.channelCode) || '').toLowerCase();
    if (!wantSlug && wantCode) wantSlug = wantCode.replace(/^(arg|dep|ch|yt)-/i, '');
    var wantKey = canonicalLiveKey((params && params.name) || (meta && meta.name) || '');
    var slugCandidates = [];
    if (wantSlug) slugCandidates.push(wantSlug, wantSlug.replace(/-/g, ''));
    if (wantKey && PELIS_SLUG_ALIASES[wantKey]) {
      for (var ai = 0; ai < PELIS_SLUG_ALIASES[wantKey].length; ai++) {
        var al = PELIS_SLUG_ALIASES[wantKey][ai];
        slugCandidates.push(al, al.replace(/-/g, ''));
      }
    }
    return pelisLoadCanales(false).then(function (list) {
      for (var i = 0; i < list.length; i++) {
        var c = list[i] || {};
        var cSlug = String(c.slug || '').toLowerCase();
        var cSlugFlat = cSlug.replace(/-/g, '');
        if (cSlug && slugCandidates.length) {
          for (var si = 0; si < slugCandidates.length; si++) {
            if (cSlug === slugCandidates[si] || cSlugFlat === slugCandidates[si]) return c;
          }
        }
        if (wantCode && (cSlug === wantCode || String(c.codigo || '').toLowerCase() === wantCode || String(c.id || '').toLowerCase() === wantCode)) return c;
      }
      if (wantName) {
        for (var j = 0; j < list.length; j++) {
          var cj = list[j] || {};
          var n = pelisNormKey(cj.nombre || cj.name || '');
          if (n && n === wantName) return cj;
        }
        var wantDigits = wantName.replace(/[^0-9]/g, '');
        for (var k = 0; k < list.length; k++) {
          var ck = list[k] || {};
          var nk = pelisNormKey(ck.nombre || ck.name || '');
          if (!nk) continue;
          if (nk.replace(/[^0-9]/g, '') !== wantDigits) continue;
          if ((wantName.indexOf(nk) !== -1 || nk.indexOf(wantName) !== -1) && Math.abs(nk.length - wantName.length) <= 6) {
            return ck;
          }
        }
      }
      return null;
    });
  }
  // Resuelve un canal PelisJuanita: en APK con ExoPlayer pasa directo (Java sigue tok_ sin CORS);
  // en WebApp (Shaka) intenta tokenizar desde el navegador y sino devuelve norm para probar directo / fallback.
  function pelisFixProtoUrl(u) {
    var s = String(u || '').trim();
    if (!s) return '';
    if (s.indexOf('//') === 0) s = 'https:' + s;
    return s.replace(/^http:\/\/((?:www\.)?pelisjuanita\.com\/)/i, 'https://$1');
  }
  function pelisLooksHtmlEmbedUrl(u) {
    var s = String(u || '').trim();
    if (!s) return false;
    if (/\.m3u8(?:$|[?#])/i.test(s) || /\.mpd(?:$|[?#])/i.test(s)) return false;
    return /\.(?:php|html?)(?:$|[?#])/i.test(s) || /pelisjuanita\.com\/|pinkfruti\.sbs\/|bestleague\.day\/|tvf90\.com\/|tv-90\.com\/|msvhub\.sbs\/|mdstrm\.com\/embed/i.test(s);
  }
  function pelisIsExtractableEmbed(u) {
    return /(?:pelisjuanita\.com\/|pinkfruti\.sbs\/|bestleague\.day\/|tvf90\.com\/|tv-90\.com\/|msvhub\.sbs\/|youtube\.com\/embed\/live_stream\?channel=)/i.test(String(u || ''));
  }
  function pelisResolveFromItem(c, opts) {
    if (!c) return Promise.resolve(null);
    opts = opts || {};
    var dash = pelisFixProtoUrl(c.dash || c.mpd || c.urlDash || '');
    var rawHls = pelisFixProtoUrl(c.m3u8 || c.hls || c.url || '');
    var emb = pelisFixProtoUrl(c.embed || c.embedUrl || '');
    if (rawHls && pelisLooksHtmlEmbedUrl(rawHls)) {
      if (!emb) emb = rawHls;
      rawHls = '';
    }
    var hls = (rawHls && (/\.m3u8/i.test(rawHls) || (/^https?:\/\//i.test(rawHls) && !/\.mpd(?:$|[?#])/i.test(rawHls) && !pelisLooksHtmlEmbedUrl(rawHls)))) ? rawHls : '';
    var hasValidDash = Boolean(dash && (/\.mpd/i.test(dash) || /cvattv\.com\.ar/i.test(dash)));
    var preferDash = opts.preferKind === 'dash';
    var preferHls = opts.preferKind === 'hls';
    if (hls && (!hasValidDash || preferHls || !preferDash)) {
      return Promise.resolve({ url: hls, proxyPath: hls, directUrl: hls, isDash: false, isHls: true, drmScheme: '', drmLicenseUri: '', clearKeys: null, referer: '', origin: '', userAgent: '', flowTokenized: false, name: c.nombre || c.name || '' });
    }
    if (hasValidDash && !preferHls) {
      var norm = flowNormalizeDashUrl(dash);
      var altDash = flowAlternateDashUrl(norm);
      var ckMap = pelisClearKeysFrom(c);
      var directCandidates = flowBuildDirectNoTokCandidates(norm);
      if (opts.skipTokenize) {
        return Promise.resolve({ url: norm, proxyPath: norm, directUrl: norm, fallbackDashUrl: altDash, fallbackDashUrls: directCandidates, isDash: true, isHls: false, drmScheme: 'clearkey', drmLicenseUri: '', clearKeys: ckMap, referer: 'https://portal.app.flow.com.ar/', origin: 'https://portal.app.flow.com.ar', userAgent: FLOW_DIRECT_UA, flowTokenized: false, name: c.nombre || c.name || '' });
      }
      return flowTokenizeDirect(norm).then(function (ft) {
        if (ft && ft.flowTokenized && ft.url) {
          return { url: ft.url, proxyPath: ft.url, directUrl: ft.url, fallbackDashUrl: altDash, fallbackDashUrls: directCandidates, isDash: true, isHls: false, drmScheme: 'clearkey', drmLicenseUri: '', clearKeys: ckMap, referer: 'https://portal.app.flow.com.ar/', origin: 'https://portal.app.flow.com.ar', userAgent: FLOW_DIRECT_UA, flowTokenized: true, name: c.nombre || c.name || '' };
        }
        return { url: norm, proxyPath: norm, directUrl: norm, fallbackDashUrl: altDash, fallbackDashUrls: directCandidates, isDash: true, isHls: false, drmScheme: 'clearkey', drmLicenseUri: '', clearKeys: ckMap, referer: 'https://portal.app.flow.com.ar/', origin: 'https://portal.app.flow.com.ar', userAgent: FLOW_DIRECT_UA, flowTokenized: false, name: c.nombre || c.name || '' };
      });
    }
    if (emb) {
      if (pelisIsExtractableEmbed(emb)) {
        /* Dejar que el Worker extraiga ytplayer.html / pinkfruti / bestleague / tvf90 / golden.php */
        return Promise.resolve(null);
      }
      var isYtEmb = /(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(emb);
      return Promise.resolve({ url: emb, proxyPath: emb, directUrl: emb, embedUrl: emb, kind: isYtEmb ? 'youtube' : 'embed', isDash: false, isHls: false, isYoutube: isYtEmb, drmScheme: '', drmLicenseUri: '', clearKeys: null, referer: '', origin: '', userAgent: '', flowTokenized: false, name: c.nombre || c.name || '' });
    }
    return Promise.resolve(null);
  }
  function pelisResolveDirect(params, meta) {
    var skipTokenize = !!(w.XeExoPlayer && w.XeExoPlayer.available && w.XeExoPlayer.available() && !w.__xeWebOnlyLive);
    var hasIdx = (params && params.sourceIndex !== undefined && params.sourceIndex !== null && params.sourceIndex !== '');
    var chosen = null;
    try {
      var idx = hasIdx ? Number(params.sourceIndex) : -1;
      var pools = [meta, params];
      for (var pi = 0; pi < pools.length && !chosen; pi++) {
        var pool = pools[pi] || {};
        var arr = Array.isArray(pool.sources) ? pool.sources : [];
        if (idx >= 0 && arr[idx]) chosen = arr[idx];
        else if (arr.length && idx < 0) chosen = arr[0];
        if (!chosen && pool && (pool.dash || pool.mpd || pool.streamUrl || pool.url)) chosen = pool;
      }
    } catch (_) {}
    if (chosen) {
      if (chosen.agendaUrl || chosen.kind === 'youtube' || chosen.kind === 'embed' || chosen.isXuperPortal) {
        return Promise.resolve(null);
      }
      var item0 = {
        dash: String(chosen.dash || chosen.mpd || chosen.urlDash || chosen.url || chosen.streamUrl || '').trim(),
        m3u8: String(chosen.m3u8 || chosen.hls || ''),
        embed: String(chosen.embed || chosen.embedUrl || ''),
        key: chosen.key || chosen.keyId || chosen.kid || '',
        key2: chosen.key2 || chosen.keyValue || chosen.k || '',
        drmLicenseUri: chosen.drmLicenseUri || chosen.licenseUri || '',
        drmScheme: chosen.drmScheme || '',
        clearKeys: (chosen.clearKeys && typeof chosen.clearKeys === 'object') ? chosen.clearKeys : null,
        nombre: chosen.nombre || chosen.name || chosen.label || ''
      };
      var chosenUrl = item0.dash || item0.m3u8 || item0.embed;
      var isPelisDash = /cvattv\.com\.ar/i.test(chosenUrl) || /\.mpd(?:$|[?#])/i.test(chosenUrl);
      if (chosenUrl && isPelisDash) return pelisResolveFromItem(item0, { skipTokenize: skipTokenize, preferKind: 'dash' });
      if (chosenUrl && item0.embed && !chosen.agendaUrl) return pelisResolveFromItem(item0, { skipTokenize: skipTokenize });
      if (chosenUrl && /\.m3u8/i.test(chosenUrl) && /pelisjuanita/i.test(String(chosen.providerLabel || chosen.provider || chosen.label || ''))) {
        return pelisResolveFromItem({ m3u8: chosenUrl, nombre: item0.nombre }, { skipTokenize: skipTokenize, preferKind: 'hls' });
      }
      if (!chosenUrl && /pelisjuanita/i.test(String(chosen.provider || chosen.providerLabel || chosen.label || ''))) {
        if (pelisIsBlocked() && !(params && params.forceRefresh === true)) return Promise.resolve(null);
        var prefK = (chosen.kind === 'dash' || chosen.isDash || chosen.drmScheme === 'clearkey') ? 'dash' : ((chosen.kind === 'hls' || chosen.isHls) ? 'hls' : '');
        return pelisFindChannel(params, meta).then(function (c) {
          return c ? pelisResolveFromItem(c, { skipTokenize: skipTokenize, preferKind: prefK }) : null;
        });
      }
      // Si la fuente elegida explícitamente o en failover NO es PelisJuanita (ej. YouTube, Portal, agenda, HLS externo),
      // devolver null para que la resuelva XeArgentinaLive / el flujo normal sin secuestrarla por nombre.
      if (hasIdx || (params && params._isFailoverRetry)) {
        return Promise.resolve(null);
      }
    }
    if (pelisIsBlocked() && !(params && params.forceRefresh === true)) return Promise.resolve(null);
    return pelisFindChannel(params, meta).then(function (c) { return c ? pelisResolveFromItem(c, { skipTokenize: skipTokenize }) : null; });
  }

  function flowResolvePlayUrl(data, metaPortal, params) {
    var raw = unwrapWorkerAndRelayUrl((data && data.url) || '');
    var direct = (data && data.directUrl) || '';
    var cand = flowHasTok(raw) ? raw : (flowHasTok(direct) ? direct : (raw || direct));
    var isDash = !!((data && data.isDash) || /\.mpd(?:$|[?#])|\/manifest(?:\.mpd)?(?:$|[?#])/i.test(cand));
    if (!isDash || !flowIsCvattvDash(cand)) {
      return Promise.resolve({ url: (data && data.url) || cand, directUrl: direct || cand, origin: (data && data.origin) || '', referer: (data && data.referer) || '', flowTokenized: !!(data && data.flowTokenized) });
    }
    if (flowHasTok(cand)) {
      return Promise.resolve({ url: cand, directUrl: cand, origin: (data && data.origin) || 'https://portal.app.flow.com.ar', referer: (data && data.referer) || 'https://portal.app.flow.com.ar/', flowTokenized: true });
    }
    var normalized = flowNormalizeDashUrl(cand);
    /* v145 web-only: no devolver la URL cruda "para ExoPlayer"; tokenizar por web
       (fetch manual) y, si falla, Shaka sigue el 302 al cargar el MPD. */
    return flowTokenizeDirect(normalized).then(function (ft) {
      if (ft && ft.flowTokenized && ft.url) return ft;
      return {
        url: normalized,
        directUrl: normalized,
        origin: (data && data.origin) || 'https://portal.app.flow.com.ar',
        referer: (data && data.referer) || 'https://portal.app.flow.com.ar/',
        flowTokenized: false
      };
    }).catch(function () {
      return {
        url: normalized,
        directUrl: normalized,
        origin: (data && data.origin) || 'https://portal.app.flow.com.ar',
        referer: (data && data.referer) || 'https://portal.app.flow.com.ar/',
        flowTokenized: false
      };
    });
  }
  function needsWorkerChannelResolve(directUrl, params, chosenSrc, topMetaSrc, earlyMeta, hasExplicitSrcIdx) {
    if (!isWorkerLiveChannel(params, earlyMeta)) return false;
    var u = String(directUrl || '');
    if (!u || !/^https?:\/\//i.test(u)) return true;
    if (params && params.forceRefresh === true) return true;
    if ((params && params.agendaUrl) || (chosenSrc && chosenSrc.agendaUrl) || (!hasExplicitSrcIdx && ((earlyMeta && earlyMeta.agendaUrl) || (topMetaSrc && topMetaSrc.agendaUrl)))) return true;
    if (/(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(u) && /\/embed\/live_stream\?channel=/i.test(u)) return true;
    if (chosenSrc && (chosenSrc.kind === 'embed' || chosenSrc.kind === 'page')) return true;
    if (!hasExplicitSrcIdx && topMetaSrc && (topMetaSrc.kind === 'embed' || topMetaSrc.kind === 'page')) return true;
    if ((params && params.pelisPageUrl) || (chosenSrc && chosenSrc.pelisPageUrl) || /pelisjuanita\.com\/|pinkfruti\.sbs|bestleague\.day|tvf90\.com|tv-90\.com|msvhub\.sbs/i.test(u)) return true;
    if (!hasExplicitSrcIdx && ((earlyMeta && earlyMeta.pelisPageUrl) || (topMetaSrc && topMetaSrc.pelisPageUrl))) return true;
    if (/cvattv\.com\.ar/i.test(u)) {
      var ckMeta = (chosenSrc && chosenSrc.clearKeys) || (topMetaSrc && topMetaSrc.clearKeys) || (earlyMeta && earlyMeta.clearKeys) || (params && params.clearKeys);
      var licMeta = (chosenSrc && chosenSrc.drmLicenseUri) || (topMetaSrc && topMetaSrc.drmLicenseUri) || (earlyMeta && earlyMeta.drmLicenseUri) || (params && params.drmLicenseUri) || '';
      return !(flowHasTok(u) && (ckMeta || licMeta));
    }
    if (/\.mpd(?:$|[?#])|\/manifest(?:\.mpd)?(?:$|[?#])/i.test(u)) return false;
    if (chosenSrc && (chosenSrc.kind === 'dash' || chosenSrc.isDash || chosenSrc.drmScheme)) return true;
    if (!hasExplicitSrcIdx && ((params && (params.drmScheme || params.isDash)) || (earlyMeta && (earlyMeta.drmScheme || earlyMeta.isDash)) || (topMetaSrc && (topMetaSrc.kind === 'dash' || topMetaSrc.isDash || topMetaSrc.drmScheme)))) return true;
    if (/^http:\/\//i.test(u)) return true;
    return false;
  }

  function buildDirectLiveResponse(directStream, params, resolvedMeta) {
    var meta = resolvedMeta || findLocalDirectChannel(params) || {};
    var scheme = (resolvedMeta && resolvedMeta.drmScheme !== undefined)
      ? resolvedMeta.drmScheme
      : ((params && params.drmScheme) || meta.drmScheme || '');
    var licenseUri = (resolvedMeta && resolvedMeta.drmLicenseUri !== undefined)
      ? resolvedMeta.drmLicenseUri
      : ((resolvedMeta && (resolvedMeta.drmScheme === '' || (resolvedMeta.isHls && !resolvedMeta.isDash))) ? '' : ((params && params.drmLicenseUri) || meta.drmLicenseUri || ''));
    var clearKeys = (resolvedMeta && resolvedMeta.clearKeys !== undefined)
      ? resolvedMeta.clearKeys
      : ((resolvedMeta && (resolvedMeta.drmScheme === '' || (resolvedMeta.isHls && !resolvedMeta.isDash))) ? null : ((params && params.clearKeys) || meta.clearKeys || null));
    /* v137: si clearKeys vino null pero hay drmLicenseUri tipo ?kid=..&key=.. (Worker), derivarlo */
    if (!clearKeys && licenseUri && scheme === 'clearkey') {
      clearKeys = pelisClearKeysFrom({ drmLicenseUri: licenseUri });
    }
    if (!clearKeys && resolvedMeta && resolvedMeta.drmLicenseUri && scheme === 'clearkey') {
      clearKeys = pelisClearKeysFrom(resolvedMeta);
    }
    var referer = (resolvedMeta && resolvedMeta.referer !== undefined)
      ? resolvedMeta.referer
      : ((params && params.referer) || meta.referer || '');
    var origin = (resolvedMeta && resolvedMeta.origin !== undefined)
      ? resolvedMeta.origin
      : ((params && params.origin) || meta.origin || '');
    var userAgent = (resolvedMeta && resolvedMeta.userAgent !== undefined)
      ? resolvedMeta.userAgent
      : ((params && params.userAgent) || meta.userAgent || '');
    var embedUrl = (resolvedMeta && resolvedMeta.embedUrl) || (params && params.embedUrl) || '';
    var resKind = String((resolvedMeta && resolvedMeta.kind) || '').toLowerCase();
    var isYoutube = Boolean((resolvedMeta && (resolvedMeta.isYoutube || resKind === 'youtube')) || (params && params.isYoutube) || (embedUrl && /(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(embedUrl) && !/\/embed\/live_stream\?channel=/i.test(embedUrl)));
    var isEmbedFrame = !isYoutube && (resKind === 'embed' || resKind === 'page');
    var cleanUrl = String(directStream || embedUrl || '');
    var mUnwrap = /^https:\/\/[^\/]+\.workers\.dev\/(https?:\/\/.+)$/i.exec(cleanUrl);
    if (mUnwrap) cleanUrl = mUnwrap[1];
    var sniffUrl = unwrapWorkerAndRelayUrl(cleanUrl);
    var isHlsHint = !isYoutube && !isEmbedFrame && (/\.m3u8(?:$|[?#])|[?&](?:type|output|format)=m3u8\b|\/hls\//i.test(sniffUrl));
    var isDashHint = !isYoutube && !isEmbedFrame && /\.mpd(?:$|[?#])|\/manifest(?:\.mpd)?(?:$|[?#])/i.test(sniffUrl);
    var metaWantsHls = !!(resolvedMeta && resolvedMeta.isHls === true);
    var isDash = !isYoutube && !isEmbedFrame && ((resolvedMeta && typeof resolvedMeta.isDash === 'boolean')
      ? resolvedMeta.isDash
      : (!isHlsHint && !metaWantsHls && (isDashHint || Boolean(scheme))));
    var isHls = !isYoutube && !isEmbedFrame && !isDash && (isHlsHint || (resolvedMeta && typeof resolvedMeta.isHls === 'boolean' ? resolvedMeta.isHls : !/\.(?:mp4|ts)(?:$|[?#])/i.test(sniffUrl)));
    return {
      returnValue: true,
      url: cleanUrl,
      proxyPath: cleanUrl,
      directUrl: (resolvedMeta && resolvedMeta.directUrl) || '',
      fallbackDashUrl: (resolvedMeta && resolvedMeta.fallbackDashUrl) || '',
      fallbackDashUrls: (resolvedMeta && resolvedMeta.fallbackDashUrls) || [],
      flowTokenized: Boolean(resolvedMeta && resolvedMeta.flowTokenized),
      pelisEgressConfigured: Boolean(resolvedMeta && resolvedMeta.pelisEgressConfigured),
      kind: resKind || (isYoutube ? 'youtube' : (isDash ? 'dash' : (isHls ? 'hls' : (isEmbedFrame ? 'embed' : '')))),
      frameBlocked: Boolean(resolvedMeta && resolvedMeta.frameBlocked),
      corsAllowed: Boolean(resolvedMeta && resolvedMeta.corsAllowed),
      embedUrl: embedUrl || (isEmbedFrame ? cleanUrl : ''),
      isYoutube: isYoutube,
      isHls: isHls,
      isDash: isDash,
      drmScheme: scheme,
      drmLicenseUri: licenseUri,
      clearKeys: clearKeys,
      referer: referer,
      origin: origin,
      userAgent: userAgent
    };
  }

  function deliverDirectLiveResult(directRes, params, meta, callback) {
    var playUrl = directRes.proxyPath || directRes.url || '';
    var unwrappedPlayUrl = unwrapWorkerAndRelayUrl(playUrl);
    var exoTargetUrl = (unwrappedPlayUrl && flowIsCvattvDash(unwrappedPlayUrl))
      ? unwrappedPlayUrl
      : ((directRes.directUrl && flowIsCvattvDash(directRes.directUrl)) ? directRes.directUrl : playUrl);
    var normClearKeys = directRes.clearKeys || pelisClearKeysFrom({ clearKeys: directRes.clearKeys, drmLicenseUri: directRes.drmLicenseUri });
    var exoFallbacks = [];
    if (directRes.fallbackDashUrl) exoFallbacks.push(directRes.fallbackDashUrl);
    if (Array.isArray(directRes.fallbackDashUrls)) {
      for (var efi = 0; efi < directRes.fallbackDashUrls.length; efi++) {
        var efu = directRes.fallbackDashUrls[efi];
        if (efu && exoFallbacks.indexOf(efu) < 0) exoFallbacks.push(efu);
      }
    }
    var isFrameResult = Boolean(directRes.isYoutube || directRes.kind === 'embed' || directRes.kind === 'page');
    if (!w.__xeWebOnlyLive && !isFrameResult && !(params && params.forInline) && w.XeExoPlayer && w.XeExoPlayer.available && w.XeExoPlayer.available() && exoTargetUrl) {
      w.XeExoPlayer.startLiveDirect({
        url: exoTargetUrl,
        fallbackUrls: exoFallbacks,
        title: (params && params.name) || (meta && meta.name) || 'Canal en vivo',
        isHls: !!directRes.isHls,
        isDash: !!directRes.isDash,
        drmScheme: directRes.drmScheme || '',
        drmLicenseUri: directRes.drmLicenseUri || '',
        clearKeys: normClearKeys || null,
        referer: directRes.referer || '',
        origin: directRes.origin || '',
        userAgent: directRes.userAgent || ''
      }).catch(function (err) {
        console.warn('[ExoPlayer live direct error]', err);
        var errStr = String(err && err.message || err || '');
        if (/cancelad/i.test(errStr)) return;
        if (w.__onStreamError) w.__onStreamError(errStr);
      });
      return callback(null, {
        returnValue: true,
        url: '__cactus_exo__',
        proxyPath: '__cactus_exo__',
        fallbackDashUrl: directRes.fallbackDashUrl || '',
        fallbackDashUrls: exoFallbacks,
        isHls: directRes.isHls,
        isDash: directRes.isDash,
        drmScheme: directRes.drmScheme,
        drmLicenseUri: directRes.drmLicenseUri,
        clearKeys: normClearKeys || null,
        referer: directRes.referer,
        origin: directRes.origin,
        userAgent: directRes.userAgent
      });
    }
    if (!isFrameResult && w.CactusAVPlay && w.CactusAVPlay.available && w.CactusAVPlay.available() && !directRes.isDash && !directRes.drmScheme) {
      var avUrl = playUrl;
      if ((directRes.referer || directRes.origin || directRes.userAgent) && w.XuperRelay && typeof w.XuperRelay.streamUrl === 'function') {
        var relayBase = (typeof w.XuperRelay.relayBase === 'function') ? w.XuperRelay.relayBase() : '';
        if (!relayBase || avUrl.indexOf(relayBase + '/stream?') !== 0) {
          avUrl = w.XuperRelay.streamUrl({
            url: avUrl,
            referer: directRes.referer || '',
            origin: directRes.origin || '',
            userAgent: directRes.userAgent || ''
          });
        }
      }
      w.CactusAVPlay.start({
        url: avUrl,
        title: (params && params.name) || (meta && meta.name) || 'Canal en vivo',
        kind: 'live',
        drmScheme: directRes.drmScheme,
        drmLicenseUri: directRes.drmLicenseUri,
        referer: directRes.referer,
        origin: directRes.origin,
        userAgent: directRes.userAgent
      }).then(function () {
        console.log('[AVPlay live direct success]');
      }).catch(function (err) {
        console.warn('[AVPlay live direct error, falling back to web player]', err);
        if (typeof w.pn === 'function') {
          w.pn(playUrl);
        }
      });
      return callback(null, {
        returnValue: true,
        url: '__cactus_live__',
        proxyPath: '__cactus_live__',
        isHls: directRes.isHls,
        isDash: directRes.isDash,
        drmScheme: directRes.drmScheme,
        drmLicenseUri: directRes.drmLicenseUri,
        clearKeys: directRes.clearKeys,
        referer: directRes.referer,
        origin: directRes.origin,
        userAgent: directRes.userAgent
      });
    }
    return callback(null, directRes);
  }

  // 4. Puente de servicios: Reemplaza las llamadas de webOS Luna service por CactusDirect nativo
  function serviceCall(method, params, callback) {
    params = params || {};
    callback = callback || function () {};

    if (method === 'ping' || method === 'keepAlive' || method === 'heartbeat') {
      return setTimeout(function () {
        callback(null, { returnValue: true, alive: true });
      }, 0);
    }

    if (method === 'resolveLive') {
      var earlyMeta = findLocalDirectChannel(params);
      var metaSrcs = collectSourcesForChannel(earlyMeta || params);
      if (!metaSrcs.length && earlyMeta && Array.isArray(earlyMeta.sources)) metaSrcs = earlyMeta.sources.slice();
      var reqSrcIdx = params && params.sourceIndex;
      var hasExplicitSrcIdx = reqSrcIdx !== undefined && reqSrcIdx !== null && reqSrcIdx !== '';
      var chosenSrc = hasExplicitSrcIdx && metaSrcs[Number(reqSrcIdx)] ? metaSrcs[Number(reqSrcIdx)] : null;
      var topMetaSrc = (!hasExplicitSrcIdx && metaSrcs.length) ? metaSrcs[0] : null;
      var hasPortalHost = (earlyMeta && Array.isArray(earlyMeta.liveAddressList) && earlyMeta.liveAddressList.length > 0) ||
        (params && Array.isArray(params.liveAddressList) && params.liveAddressList.length > 0);
      var earlyDirect = (!hasExplicitSrcIdx)
        ? ((params && (params.embedUrl || params.streamUrl || params.url)) || (topMetaSrc && !topMetaSrc.isXuperPortal && (topMetaSrc.embedUrl || topMetaSrc.url || topMetaSrc.streamUrl)) || (!hasPortalHost && earlyMeta && (earlyMeta.embedUrl || earlyMeta.streamUrl || earlyMeta.url)) || '')
        : ((chosenSrc && !chosenSrc.isXuperPortal && (chosenSrc.embedUrl || chosenSrc.url || chosenSrc.streamUrl)) || '');

      var reqSrcId = (chosenSrc && chosenSrc.id) || (params && params.sourceId) || '';
      var shouldResolveViaWorker = needsWorkerChannelResolve(earlyDirect, params, chosenSrc, topMetaSrc, earlyMeta, hasExplicitSrcIdx);

      if (params.forcePortal || (chosenSrc && chosenSrc.isXuperPortal && (chosenSrc.liveAddressList || hasPortalHost)) || (!hasExplicitSrcIdx && topMetaSrc && topMetaSrc.isXuperPortal && hasPortalHost)) {
        // Usuario eligió o priorizó la señal del portal Xuper -> continúa hacia el flujo portal manteniendo todas las fuentes
      } else if (earlyDirect && /^https?:\/\//i.test(earlyDirect) && !shouldResolveViaWorker) {
        var earlyMetaObj = chosenSrc || topMetaSrc || earlyMeta;
        var earlyBuilt = buildDirectLiveResponse(earlyDirect, params, earlyMetaObj);
        if (metaSrcs.length) {
          earlyBuilt.sources = metaSrcs;
          earlyBuilt.activeSourceIndex = hasExplicitSrcIdx ? Number(reqSrcIdx) : 0;
        }
        if (w.XePlayerSources && typeof w.XePlayerSources.updateFromResolved === 'function') {
          w.XePlayerSources.updateFromResolved(earlyMeta || params, earlyBuilt);
        }
        return deliverDirectLiveResult(earlyBuilt, params, earlyMeta || chosenSrc, callback);
      } else if (isWorkerLiveChannel(params, earlyMeta) || (earlyDirect && /cvattv\.com\.ar/i.test(earlyDirect))) {
        /* v134: primero directo en repo (canales_json.php + tok_ desde tu IP).
           Solo si eso falla, se consulta el Worker como respaldo. */
        /* v138: se extrae el respaldo Worker a una funcion para reutilizarlo tambien
           cuando pelisResolveDirect RECHAZA (canales_json.php devuelve HTML de
           Cloudflare, error de red o timeout). Antes el .catch cortaba con
           "Canal no disponible" sin intentar el Worker. */
        var isNativeExo = !!(w.XeExoPlayer && w.XeExoPlayer.available && w.XeExoPlayer.available() && !w.__xeWebOnlyLive);
        var deliverPelisDirect = function (pr) {
          var pBuilt = buildDirectLiveResponse(pr.url, params, pr);
          if (metaSrcs.length) { pBuilt.sources = metaSrcs; pBuilt.activeSourceIndex = hasExplicitSrcIdx ? Number(reqSrcIdx) : 0; }
          if (w.XePlayerSources && typeof w.XePlayerSources.updateFromResolved === 'function') w.XePlayerSources.updateFromResolved(earlyMeta || params, pBuilt);
          return deliverDirectLiveResult(pBuilt, params, earlyMeta || chosenSrc, callback);
        };
        var pelisWorkerFallback = function (directFallbackItem) {
          if (!(w.XeArgentinaLive && typeof w.XeArgentinaLive.resolve === 'function')) {
            if (directFallbackItem && directFallbackItem.url) return deliverPelisDirect(directFallbackItem);
            return callback(new Error('Canal no disponible'), { returnValue: false, errorText: 'Canal no disponible' });
          }
          var workerTargetCode2 = (earlyMeta && isWorkerLiveChannel({}, earlyMeta) && earlyMeta.channelCode) || params.channelCode;
          var reqAgendaUrl2 = (chosenSrc && chosenSrc.agendaUrl) || (!hasExplicitSrcIdx && topMetaSrc && topMetaSrc.agendaUrl) || (params && params.agendaUrl) || (earlyMeta && earlyMeta.agendaUrl) || '';
          return w.XeArgentinaLive.resolve(workerTargetCode2, function (rErr2, rData2) {
            if (rErr2 || !rData2 || !(rData2.proxyPath || rData2.url)) {
              if (directFallbackItem && directFallbackItem.url) return deliverPelisDirect(directFallbackItem);
              return callback(rErr2 || new Error('Canal no disponible'), { returnValue: false, errorText: String((rErr2 && rErr2.message) || 'Canal no disponible') });
            }
            var rawWorkerPlay = rData2.proxyPath || rData2.url;
            // En navegador web, si el Worker devolvio /stream?url=https://cdn.cvattv... sin tok_,
            // pasar la URL directa limpia para que Shaka intente directo primero en Argentina.
            if (!isNativeExo && rData2.directUrl && flowIsCvattvDash(rData2.directUrl) && !rData2.flowTokenized && /\/stream\?/i.test(String(rawWorkerPlay))) {
              rawWorkerPlay = rData2.directUrl;
            }
            var finishWorkerFallback = function (finalUrl, ftMeta) {
              var mergedMeta = rData2;
              if (ftMeta && ftMeta.url) {
                mergedMeta = {};
                for (var mk in rData2) if (Object.prototype.hasOwnProperty.call(rData2, mk)) mergedMeta[mk] = rData2[mk];
                mergedMeta.url = ftMeta.url;
                mergedMeta.proxyPath = ftMeta.url;
                mergedMeta.directUrl = ftMeta.url;
                mergedMeta.flowTokenized = Boolean(ftMeta.flowTokenized);
                if (ftMeta.origin) mergedMeta.origin = ftMeta.origin;
                if (ftMeta.referer) mergedMeta.referer = ftMeta.referer;
              }
              var built2 = buildDirectLiveResponse(finalUrl, params, mergedMeta);
              var merged2 = Array.isArray(rData2.sources) && rData2.sources.length
                ? rData2.sources.slice()
                : (metaSrcs.length ? metaSrcs.slice() : []);
              if (merged2.length) {
                built2.sources = merged2;
                if (earlyMeta && !reqAgendaUrl2) {
                  earlyMeta.sources = merged2.slice();
                  earlyMeta.sourceCount = merged2.length;
                }
              }
              if (rData2.activeSourceIndex !== undefined) built2.activeSourceIndex = rData2.activeSourceIndex;
              else if (hasExplicitSrcIdx) built2.activeSourceIndex = Number(reqSrcIdx);
              if (w.XePlayerSources && typeof w.XePlayerSources.updateFromResolved === 'function') w.XePlayerSources.updateFromResolved(earlyMeta || params, built2);
              return deliverDirectLiveResult(built2, params, earlyMeta || mergedMeta, callback);
            };
            if (!isNativeExo && rData2.isDash && flowIsCvattvDash(rawWorkerPlay) && !flowHasTok(rawWorkerPlay)) {
              var normWorkerDash = flowNormalizeDashUrl(rawWorkerPlay);
              return flowTokenizeDirect(normWorkerDash).then(function (ft) {
                if (ft && ft.flowTokenized && ft.url) return finishWorkerFallback(ft.url, ft);
                return finishWorkerFallback(normWorkerDash, null);
              }).catch(function () {
                return finishWorkerFallback(normWorkerDash, null);
              });
            }
            return finishWorkerFallback(rawWorkerPlay, null);
          }, params.forceRefresh === true, hasExplicitSrcIdx ? Number(reqSrcIdx) : undefined, reqAgendaUrl2, reqSrcId);
        };
        return pelisResolveDirect(params, earlyMeta || chosenSrc || topMetaSrc).then(function (pr) {
          if (pr && pr.url) {
            // Si el item cvattv llego sin clearKeys desde el listado local, consultar
            // al Worker (sincronizado con PelisJuanita API) para completar las claves DRM.
            if (!isNativeExo && pr.isDash && flowIsCvattvDash(pr.url) && !pr.clearKeys && !pr.drmLicenseUri &&
                isWorkerLiveChannel(params, earlyMeta) &&
                w.XeArgentinaLive && typeof w.XeArgentinaLive.resolve === 'function') {
              return pelisWorkerFallback(pr);
            }
            return deliverPelisDirect(pr);
          }
          return pelisWorkerFallback(null);
        }).catch(function () {
          try { return pelisWorkerFallback(null); } catch (_) {
            return callback(new Error('Canal no disponible'), { returnValue: false, errorText: 'Canal no disponible' });
          }
        });
      } else if (isWorkerLiveChannel(params, earlyMeta) && w.XeArgentinaLive && typeof w.XeArgentinaLive.resolve === 'function') {
        var workerTargetCode = (earlyMeta && isWorkerLiveChannel({}, earlyMeta) && earlyMeta.channelCode) || params.channelCode;
        var reqAgendaUrl1 = (chosenSrc && chosenSrc.agendaUrl) || (!hasExplicitSrcIdx && topMetaSrc && topMetaSrc.agendaUrl) || (params && params.agendaUrl) || (earlyMeta && earlyMeta.agendaUrl) || '';
        return w.XeArgentinaLive.resolve(workerTargetCode, function (rErr, rData) {
          if (rErr || !rData || !(rData.proxyPath || rData.url)) {
            if (earlyDirect && /^https?:\/\//i.test(earlyDirect) && !hasPortalHost) {
              var ytFbObj = chosenSrc || topMetaSrc || earlyMeta;
              var fbDirectTarget = flowIsCvattvDash(earlyDirect) ? flowNormalizeDashUrl(earlyDirect) : earlyDirect;
              var ytFbBuilt = buildDirectLiveResponse(fbDirectTarget, params, ytFbObj);
              if (metaSrcs.length) {
                ytFbBuilt.sources = metaSrcs;
                ytFbBuilt.activeSourceIndex = hasExplicitSrcIdx ? Number(reqSrcIdx) : 0;
              }
              return deliverDirectLiveResult(ytFbBuilt, params, earlyMeta || chosenSrc, callback);
            }
            return callback(rErr || new Error('Canal no disponible'), {
              returnValue: false,
              errorText: String((rErr && rErr.message) || 'Canal no disponible')
            });
          }
          var built = buildDirectLiveResponse(rData.proxyPath || rData.url, params, rData);
          var mergedSrcs = metaSrcs.length ? metaSrcs.slice() : (Array.isArray(rData.sources) ? rData.sources.slice() : []);
          if (Array.isArray(rData.sources) && rData.sources.length) {
            mergedSrcs = rData.sources.slice();
            if (earlyMeta && !reqAgendaUrl1) {
              earlyMeta.sources = mergedSrcs.slice();
              earlyMeta.sourceCount = mergedSrcs.length;
              if (rData.embedUrl) earlyMeta.embedUrl = rData.embedUrl;
            }
          }
          if (mergedSrcs.length) built.sources = mergedSrcs;
          if (rData.activeSourceIndex !== undefined) built.activeSourceIndex = rData.activeSourceIndex;
          else if (hasExplicitSrcIdx) built.activeSourceIndex = Number(reqSrcIdx);
          if (w.XePlayerSources && typeof w.XePlayerSources.updateFromResolved === 'function') {
            w.XePlayerSources.updateFromResolved(earlyMeta || params, built);
          }
          return deliverDirectLiveResult(built, params, earlyMeta || rData, callback);
        }, params.forceRefresh === true, hasExplicitSrcIdx ? Number(reqSrcIdx) : undefined, reqAgendaUrl1, reqSrcId);
      }
    }

    if (method === 'mediaInfo') {
      var cid = String(params.contentId || '');
      var cachedAudio = itemAudioCache[cid] || '';
      var cachedSubs = itemSubtitleCache[cid] || [];
      if (!cachedAudio || !cachedSubs.length) {
        var bd = getBundledDetail(cid);
        if (bd && bd.item) {
          if (!cachedAudio && bd.item.audio) cachedAudio = bd.item.audio;
          if (!cachedSubs.length && bd.item.subtitles && bd.item.subtitles.length) cachedSubs = bd.item.subtitles;
        }
      }
      return setTimeout(function() {
        callback(null, {
          returnValue: true,
          name: params.title || '',
          audio: cachedAudio || '',
          subtitles: cachedSubs || [],
          tracks: [],
          duration: 0
        });
      }, 0);
    }

    if (method === 'netdiag') {
      return setTimeout(function() {
        callback(null, {
          returnValue: true,
          hosts: [
            { host: 'api.portal.magis', doh: { ok: true, ips: ['127.0.0.1'] }, system: { ok: true, ips: ['127.0.0.1'] } }
          ],
          layers: { portal: true, session: true, stream: true },
          version: '2.0.5'
        });
      }, 0);
    }

    if (method === 'home') {
      var rootCheck = params.root || 'movies';
      var homeAdultNow = isAdultContentEnabled();
      if (homeCacheAdultState !== null && homeCacheAdultState !== homeAdultNow) {
        homeCache = {}; homeShelvesCache = {}; homeCacheTs = {}; homeCacheDay = {};
      }
      homeCacheAdultState = homeAdultNow;
      if ((rootCheck === 'adult' || rootCheck === 'adultos') && !homeAdultNow) {
        return setTimeout(function () {
          callback(null, { returnValue: true, root: rootCheck, items: [] });
        }, 0);
      }
      var cacheDayOk = homeCacheDay[rootCheck] === localDayKey();
      var cacheAgeOk = (Date.now() - (homeCacheTs[rootCheck] || 0)) < HOME_CACHE_TTL;
      if (!params.forceRefresh && homeCache[rootCheck] && homeCache[rootCheck].length > 0 && cacheDayOk && cacheAgeOk) {
        return setTimeout(function () {
          callback(null, { returnValue: true, root: rootCheck, items: homeCache[rootCheck], shelves: homeShelvesCache[rootCheck] || [] });
        }, 0);
      }
      if (homeCache[rootCheck] && (!cacheDayOk || !cacheAgeOk || params.forceRefresh)) {
        delete homeCache[rootCheck];
        delete homeShelvesCache[rootCheck];
        delete homeCacheTs[rootCheck];
        delete homeCacheDay[rootCheck];
      }
      if (rootCheck === 'free') {
        var freeBundled = getBundledHome('free');
        homeCache['free'] = freeBundled;
        return setTimeout(function () {
          callback(null, { returnValue: true, root: 'free', items: freeBundled });
        }, 0);
      }
    }

    try {
      if (!w.CactusDirect || !w.CactusDirect.connect) {
        // Fallbacks automáticos sin arrojar excepción
        if (method === 'home') {
          var rFallback = params.root || 'movies';
          return callback(null, { returnValue: true, root: rFallback, items: getBundledHome(rFallback), fallback: true });
        }
        if (method === 'detail') {
          var bd = getBundledDetail(params.contentId);
          if (bd) return callback(null, { returnValue: true, item: bd.item, episodes: bd.episodes, seasons: bd.seasons });
        }
        if (method === 'liveChannels') {
          var fbCol = params && params.columnId;
          var fbColLower = String(fbCol || '').toLowerCase();
          var fbThemes = ['argentina', 'deportes', 'cine', 'noticias', 'infantil', 'musica', 'cultura', 'latam'];
          if (fbThemes.indexOf(fbColLower) !== -1 || Number(fbCol) === 76206 || Number(fbCol) === 76182) {
            return loadWorkerLiveGroup(fbCol || 'unified', function (fbList) {
              var mergedFb = mergeLiveChannelLists(getBundledChannels(), fbList || []);
              if (fbThemes.indexOf(fbColLower) !== -1) {
                mergedFb = mergedFb.filter(function (c) { return c.category === fbColLower || classifyLiveTheme(c.name, c.categoryName) === fbColLower; });
              }
              callback(null, { returnValue: true, channels: mergedFb });
            });
          }
          return callback(null, { returnValue: true, channels: mergeLiveChannelLists(getBundledChannels(), []) });
        }
        if (method === 'liveCategories') {
          return callback(null, { returnValue: true, categories: [
            { id: 76182, name: 'Todos' },
            { id: 'favorites', name: '⭐ Favoritos', isFavorite: true },
            { id: 'sports-agenda', name: '⚽ Agenda Deportiva', isAgenda: true },
            { id: 'argentina', name: 'Argentina' },
            { id: 'deportes', name: 'Deportes' },
            { id: 'cine', name: 'Cine y Series' },
            { id: 'noticias', name: 'Noticias' },
            { id: 'infantil', name: 'Infantil y Anime' },
            { id: 'musica', name: 'Música' },
            { id: 'cultura', name: 'Cultura y Doc' },
            { id: 'latam', name: 'Latinoamérica' }
          ] });
        }
        return setTimeout(function () {
          callback(new Error('CactusDirect no disponible'), { returnValue: false });
        }, 0);
      }

      w.CactusDirect.connect().then(function (client) {

        function getPosterUrl(node) {
          if (!node) return '';
          var list = node.posterList || [];
          for (var j = 0; j < list.length; j++) {
            if (list[j] && list[j].fileType === 'icon' && list[j].fileUrl) return proxyImg(list[j].fileUrl);
          }
          for (var i = 0; i < list.length; i++) {
            if (list[i] && list[i].fileType === 'poster' && list[i].fileUrl) return proxyImg(list[i].fileUrl);
          }
          for (var k = 0; k < list.length; k++) {
            if (list[k] && list[k].fileUrl) return proxyImg(list[k].fileUrl);
          }
          return proxyImg(node.posterUrl || node.poster || node.fileUrl || node.cover || node.imageUrl || node.landscape || '');
        }

        function getBackdropUrl(node) {
          if (!node) return '';
          var list = node.posterList || [];
          for (var i = 0; i < list.length; i++) {
            if (list[i] && list[i].fileType === 'poster' && list[i].fileUrl) return proxyImg(list[i].fileUrl);
          }
          for (var j = 0; j < list.length; j++) {
            if (list[j] && list[j].fileType === 'stage' && list[j].fileUrl) return proxyImg(list[j].fileUrl);
          }
          return proxyImg(node.backdrop || node.landscape || '');
        }

        if (method === 'home') {
          var rootName = params.root || 'movies';
          var fetchShelf = function(colId, pgSize) {
            if (!client || !client.api || !client.catalog || !w.XuperConfig) return Promise.resolve([]);
            return client.api.call(w.XuperConfig.EP.getShelveData, client.catalog._base({
              columnId: colId,
              columnType: '2',
              pageNum: 1,
              pageSize: pgSize || 40,
              encryptVersion: 0
            })).then(function(r) {
              return (r && r.data && r.data.assetList) || [];
            }).catch(function() { return []; });
          };
          // Columnas "recomendadas" que el portal arma y renueva solo (cada 1-2 días): son las mismas
          // que muestra la app original en cada pestaña. Van PRIMERO para que mande su orden.
          // Las columnas recomendadas del portal traen un assetList de adelanto que NO siempre es propio de
          // cada columna (varias plataformas repetían las mismas portadas). El contenido real de cada una se
          // pide con su columnId, igual que las listas fijas. Si no llega a tiempo y su adelanto es idéntico
          // al de otra columna, se descarta esa fila en vez de mostrar portadas repetidas.
          var resolveColumns = function(cols) {
            var firstKey = function(list) {
              var ks = [];
              for (var k = 0; k < Math.min(5, (list || []).length); k++) ks.push(String(list[k] && (list[k].contentId || list[k].id)));
              return ks.join('|');
            };
            var count = {}, queue = [], idx = 0, started = Date.now();
            for (var ci = 0; ci < cols.length; ci++) {
              var fk = firstKey(cols[ci].assetList);
              count[fk] = (count[fk] || 0) + 1;
              if (cols[ci].id && queue.length < 22) queue.push(cols[ci]);
            }
            var worker = function() {
              if (idx >= queue.length || Date.now() - started > 5500) return Promise.resolve();
              var col = queue[idx++];
              return fetchShelf(col.id, 24).then(function(list) {
                if (list && list.length) { col.assetList = list; col.resolved = true; }
              }).then(worker);
            };
            return Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]).then(function() {
              return cols.filter(function(c) { return c.resolved || count[firstKey(c.assetList)] < 2; });
            });
          };
          var fetchRecommended = function(code, pgSize) {
            var none = { assets: [], cols: [] };
            if (!client || !client.catalog || !client.catalog.getNextColumns) return Promise.resolve(none);
            return client.catalog.getNextColumns(code, 1, pgSize || 20).then(function(r) {
              var cols = (r && r.recommendList) || [], keep = [];
              for (var c = 0; c < cols.length; c++) {
                var col = cols[c];
                if (col && col.name && !/tr[aá]iler/i.test(col.name || '') && Array.isArray(col.assetList)) {
                  keep.push({
                    id: col.columnId || col.id || '',
                    name: String(col.name || col.title || '').replace(/^\s+|\s+$/g, ''),
                    assetList: col.assetList
                  });
                }
              }
              return resolveColumns(keep).then(function(good) {
                var assets = [];
                for (var g = 0; g < good.length; g++) assets = assets.concat(good[g].assetList);
                return { assets: assets, cols: good };
              });
            }).catch(function() { return none; });
          };
          // Filas con el nombre que les pone el portal (Netflix, HBO Max, Familia, Suspenso…), tal como
          // las muestra la app original. Solo entran títulos que ya se mapearon (sin adultos si está apagado).
          var homeShelves = [];
          var shelfAdultRegex = /18\+|\+18|adult|er[oó]t|hentai|xxx|sensual|ecchi/i;
          var buildShelves = function(cols, mapped) {
            var have = {}, out = [], names = {};
            for (var mi = 0; mi < mapped.length; mi++) have[mapped[mi].id] = true;
            for (var ci = 0; ci < (cols || []).length; ci++) {
              var nm = cols[ci].name;
              if (!nm || (shelfAdultRegex.test(nm) && !/adult\s*swim/i.test(nm)) || names[nm.toLowerCase()]) continue;
              var ids = [], seenIds = {}, list = cols[ci].assetList || [];
              for (var ai = 0; ai < list.length; ai++) {
                var sid = String((list[ai] && (list[ai].contentId || list[ai].id)) || '');
                if (sid && have[sid] && !seenIds[sid]) { seenIds[sid] = true; ids.push(sid); }
              }
              if (ids.length >= 3) { names[nm.toLowerCase()] = true; out.push({ name: nm, ids: ids.slice(0, 24) }); }
            }
            return out.slice(0, 16);
          };
          var mapServerNode = function(a, catTag, forceKind) {
            if (!a || !(a.contentId || a.id)) return null;
            var titleStr = a.name || a.title || '';
            var nodeAdult = catTag === 'adult' || isAdultVodItem({
              title: titleStr,
              genres: a.genres,
              tags: a.tags,
              category: catTag || '',
              columnId: a.columnId
            });
            if (nodeAdult && !isAdultContentEnabled()) return null;
            var isSer = forceKind === 'serie' || a.programType === 'teleplay' || a.programType === 'series' || String(a.type) === '0' || (a.volumnCount && parseInt(a.volumnCount, 10) > 1);
            var pUrl = getPosterUrl(a);
            if (!pUrl) return null;
            var bUrl = getBackdropUrl(a) || pUrl;
            var rel = String(a.releaseTime || a.releaseDate || '');
            var yr = rel.slice(0, 4) || (a.year ? String(a.year) : '2026');
            var gArr = a.tags ? (typeof a.tags === 'string' ? a.tags.split(',') : a.tags) : (a.genres || []);
            return {
              id: String(a.contentId || a.id),
              contentId: String(a.contentId || a.id),
              rawType: isSer ? '0' : '1',
              type: isSer ? 'teleplay' : 'movie',
              programType: isSer ? 'teleplay' : 'movie',
              title: titleStr,
              alias: a.alias || '',
              category: catTag,
              score: a.score != null ? String(a.score) : '8.0',
              year: yr,
              releaseDate: rel,
              shelveTime: a.shelveTime || a.updateTime || '',
              duration: a.duration || '',
              genres: gArr,
              director: a.director || '—',
              actors: a.actorDisplay || a.actors || '—',
              synopsis: a.description || a.synopsis || 'Sin sinopsis disponible.',
              kind: isSer ? 'serie' : 'película',
              poster: pUrl,
              landscape: bUrl,
              backdrop: bUrl,
              country: a.originalCountry || a.country || '',
              audio: a.audio || a.audioInfo || a.language || a.languages || a.dubLanguage || '',
              volumeCount: parseInt(a.volumnCount || a.volumeCount, 10) || 0,
              updateCount: parseInt(a.updateCount, 10) || 0,
              isAdult: !!nodeAdult,
              portal: true,
              _portal: true
            };
          };

          var homePromise;
          if (rootName === 'movies' || rootName === 'pelicula') {
            homePromise = Promise.all([fetchShelf(76264, 45), fetchShelf(76263, 45), fetchShelf(79105, 35), fetchRecommended('masnew_movies', 30)]).then(function(lists) {
              var raw = [].concat(lists[3].assets, lists[0] || [], lists[1] || [], lists[2] || []);
              var out = [];
              for (var i = 0; i < raw.length; i++) {
                var m = mapServerNode(raw[i], 'pelicula', 'película');
                if (m) out.push(m);
              }
              homeShelves = buildShelves(lists[3].cols, out);
              return out;
            });
          } else if (rootName === 'series' || rootName === 'serie') {
            homePromise = Promise.all([fetchShelf(76237, 45), fetchShelf(76235, 45), fetchRecommended('masnew_series', 30)]).then(function(lists) {
              var raw = [].concat(lists[2].assets, lists[0] || [], lists[1] || []);
              var out = [];
              for (var i = 0; i < raw.length; i++) {
                var s = mapServerNode(raw[i], 'serie', 'serie');
                if (s) out.push(s);
              }
              homeShelves = buildShelves(lists[2].cols, out);
              return out;
            });
          } else if (rootName === 'featured' || rootName === 'destacado') {
            homePromise = Promise.all([
              fetchShelf(79105, 30),
              fetchShelf(76264, 20),
              fetchShelf(76237, 20),
              fetchRecommended('masnew_featured', 30)
            ]).then(function(resArr) {
              var raw = [].concat(resArr[3].assets, resArr[0] || [], resArr[1] || [], resArr[2] || []);
              var out = [];
              for (var i = 0; i < raw.length; i++) {
                var f = mapServerNode(raw[i], 'destacado', null);
                if (f) out.push(f);
              }
              homeShelves = buildShelves(resArr[3].cols, out);
              return out;
            });
          } else if (rootName === 'anime') {
            homePromise = Promise.all([fetchShelf(76210, 40), fetchShelf(76209, 40), fetchRecommended('masnew_anime', 30)]).then(function(lists) {
              var raw = [].concat(lists[2].assets, lists[0] || [], lists[1] || []);
              var out = [];
              for (var i = 0; i < raw.length; i++) {
                var an = mapServerNode(raw[i], 'anime', null);
                if (an) out.push(an);
              }
              homeShelves = buildShelves(lists[2].cols, out);
              return out;
            });
          } else if (rootName === 'kids' || rootName === 'infantil') {
            homePromise = Promise.all([
              fetchRecommended('masnew_kids', 30),
              fetchShelf(76794, 40)
            ]).then(function(resArr) {
              var raw = [].concat(resArr[0].assets, resArr[1] || []);
              var out = [];
              for (var i = 0; i < raw.length; i++) {
                var kd = mapServerNode(raw[i], 'infantil', null);
                if (kd) out.push(kd);
              }
              homeShelves = buildShelves(resArr[0].cols, out);
              return out;
            });
          } else if (rootName === 'explorar') {
            // Pestaña Explorar: las columnas por género y por plataforma (Netflix, HBO, Prime Video, Familia…)
            homePromise = fetchRecommended('masnew_explorar', 60).then(function(rec) {
              var out = [];
              for (var i = 0; i < rec.assets.length; i++) {
                var ex = mapServerNode(rec.assets[i], 'explorar', null);
                if (ex) out.push(ex);
              }
              homeShelves = buildShelves(rec.cols, out);
              return out;
            });
          } else if (rootName === 'adult' || rootName === 'adultos') {
            if (!isAdultContentEnabled()) {
              homePromise = Promise.resolve([]);
            } else {
              var adultColRegex = /18\+|\+18|adult|er[oó]t|hentai|xxx|sensual|ecchi/i;
              homePromise = Promise.all([
                client.catalog.getRootColumns().catch(function(){ return null; }),
                client.catalog.getNextColumns('masnew_explorar', 1, 50).catch(function(){ return null; }),
                client.catalog.getNextColumns('masnew_adult', 1, 50).catch(function(){ return null; }),
                client.catalog.getCategories('masnew_movies').catch(function(){ return []; }),
                client.catalog.getCategories('masnew_series').catch(function(){ return []; })
              ]).then(function(resArr) {
                var shelfIds = {};
                var rawAssets = [];
                var addColIfAdult = function(col) {
                  if (!col) return;
                  var nm = String(col.name || col.title || col.code || '');
                  if (/adult\s*swim/i.test(nm)) return;
                  if (adultColRegex.test(nm) || Number(col.columnId || col.id) === 76208) {
                    var cid = col.columnId || col.id;
                    if (cid) shelfIds[String(cid)] = true;
                  }
                  if (Array.isArray(col.assetList) && col.assetList.length) {
                    for (var ai = 0; ai < col.assetList.length; ai++) {
                      var ast = col.assetList[ai];
                      if (ast && (adultColRegex.test(nm) || isAdultVodItem({ title: ast.name || ast.title, genres: ast.genres, tags: ast.tags }))) {
                        rawAssets.push(ast);
                      }
                    }
                  }
                };
                var rootCols = (resArr[0] && resArr[0].childColumnList) || [];
                rootCols.forEach(addColIfAdult);
                var expCols = (resArr[1] && resArr[1].recommendList) || [];
                expCols.forEach(addColIfAdult);
                var adCols = (resArr[2] && resArr[2].recommendList) || [];
                adCols.forEach(function(col) {
                  if (!col) return;
                  if (col.columnId || col.id) shelfIds[String(col.columnId || col.id)] = true;
                  if (Array.isArray(col.assetList)) rawAssets = rawAssets.concat(col.assetList);
                });
                (resArr[3] || []).forEach(addColIfAdult);
                (resArr[4] || []).forEach(addColIfAdult);
                var ids = Object.keys(shelfIds);
                var shelfFetches = ids.slice(0, 8).map(function(cid) {
                  return fetchShelf(Number(cid) || cid, 45);
                });
                return Promise.all(shelfFetches).then(function(lists) {
                  for (var li = 0; li < lists.length; li++) {
                    if (Array.isArray(lists[li])) rawAssets = rawAssets.concat(lists[li]);
                  }
                  if (rawAssets.length >= 8) return rawAssets;
                  return Promise.all([
                    client.catalog.search('erotic', 1, 25, '4').catch(function(){ return null; }),
                    client.catalog.search('hentai', 1, 25, '4').catch(function(){ return null; }),
                    client.catalog.search('18+', 1, 25, '4').catch(function(){ return null; })
                  ]).then(function(sRes) {
                    var seenIds = {};
                    var collectSearch = function(node) {
                      if (!node || typeof node !== 'object') return;
                      if (node.contentId || (node.id && (node.title || node.name))) {
                        var nid = String(node.contentId || node.id);
                        if (!seenIds[nid]) {
                          seenIds[nid] = true;
                          rawAssets.push(node);
                        }
                        return;
                      }
                      if (Array.isArray(node)) {
                        for (var i = 0; i < node.length; i++) collectSearch(node[i]);
                        return;
                      }
                      var keys = ['searchList', 'searchResult', 'programList', 'resultList', 'items', 'records', 'rows', 'list', 'data', 'result'];
                      for (var k = 0; k < keys.length; k++) {
                        if (node[keys[k]]) collectSearch(node[keys[k]]);
                      }
                    };
                    sRes.forEach(collectSearch);
                    return rawAssets;
                  });
                });
              }).then(function(raw) {
                var out = [];
                for (var i = 0; i < raw.length; i++) {
                  var ad = mapServerNode(raw[i], 'adult', null);
                  if (ad) {
                    ad.isAdult = true;
                    out.push(ad);
                  }
                }
                return out;
              });
            }
          } else {
            homePromise = Promise.resolve([]);
          }

          var homeTimeout = new Promise(function(_, reject) {
            setTimeout(function() { reject(new Error('home live timeout')); }, 15000);
          });

          return Promise.race([homePromise, homeTimeout]).then(function(liveItems) {
            var localFallback = getBundledHome(rootName);
            if (!liveItems || !liveItems.length) {
              // fetchShelf() traga los errores y devuelve [] → no hubo datos en vivo. Se avisa con
              // fallback:true para que la app no tome la lista de fábrica como la de hoy ni la guarde.
              console.warn('[home live empty → snapshot local]', rootName);
              return callback(null, { returnValue: true, root: rootName, items: localFallback, fallback: true });
            }
            var seen = {}, merged = [];
            for (var i = 0; i < liveItems.length; i++) {
              var lid = String(liveItems[i].id);
              if (!seen[lid]) {
                seen[lid] = true;
                merged.push(liveItems[i]);
              }
            }
            for (var j = 0; j < (rootName === 'explorar' ? 0 : localFallback.length); j++) {
              var bid = String(localFallback[j].id);
              if (!seen[bid]) {
                seen[bid] = true;
                merged.push(localFallback[j]);
              }
            }
            homeCache[rootName] = merged;
            homeShelvesCache[rootName] = homeShelves;
            homeCacheTs[rootName] = Date.now();
            homeCacheDay[rootName] = localDayKey();
            return callback(null, { returnValue: true, root: rootName, items: merged, shelves: homeShelves });
          }).catch(function(err) {
            console.warn('[home live fetch fallback]', rootName, err && err.message);
            var fallback = getBundledHome(rootName);
            return callback(null, { returnValue: true, root: rootName, items: fallback, fallback: true });
          });
        }

        if (method === 'detail') {
          var contentId = params.contentId;
          var reqType = String(params.type != null ? params.type : (params.isSeries ? '0' : (params.rawType != null ? params.rawType : '0')));
          var tryGetDetail = function(t) {
            return client.catalog.getItemData(contentId, t);
          };
          return tryGetDetail(reqType).catch(function () {
            var altType = (reqType === '0') ? '1' : '0';
            return tryGetDetail(altType);
          }).then(function (data) {
            var item = null;
            var episodes = [];
            var seasons = [];
            if (data && data.assetData) {
              var a = data.assetData;
              var pType = String(a.programType || a.type || a.contentType || '').toLowerCase();
              var isMovie = (pType === 'movie' || pType === 'pelicula' || pType === 'película' || pType === '1');
              var isSeries = !isMovie && (pType === 'teleplay' || pType === 'series' || pType === '0' || (a.volumnCount && parseInt(a.volumnCount, 10) > 1) || (a.volumeCount && parseInt(a.volumeCount, 10) > 1) || (a.sameSeasonSeriesList && a.sameSeasonSeriesList.length > 1) || (a.simpleProgramList && a.simpleProgramList.length > 1));
              var posterUrl = getPosterUrl(a);
              var backdropUrl = getBackdropUrl(a) || posterUrl;
              var audioStr = a.audio || a.audioInfo || a.language || a.languages || a.dubLanguage || a.voiceLanguage || '';
              if (!audioStr && (a.movieList || a.simpleProgramList)) {
                var mList = a.movieList || a.simpleProgramList;
                for (var mi = 0; mi < mList.length; mi++) {
                  if (mList[mi] && (mList[mi].audio || mList[mi].audioInfo)) {
                    audioStr = mList[mi].audio || mList[mi].audioInfo;
                    break;
                  }
                }
              }
              if (!audioStr && /bra[sz]il|portug/i.test((a.originalCountry || a.country || '') + ' ' + (a.name || a.title || ''))) {
                audioStr = 'Portugués';
              }
              if (audioStr) {
                itemAudioCache[String(contentId)] = audioStr;
              }
              var extractedSubs = (w.CactusTracks ? w.CactusTracks.collect(a) : (a.subtitles || [])) || [];
              if (extractedSubs.length) {
                itemSubtitleCache[String(contentId)] = extractedSubs;
              }
              item = {
                id: String(a.contentId),
                contentId: String(a.contentId),
                title: a.name || a.title || '',
                score: a.score || '—',
                year: a.releaseTime ? a.releaseTime.slice(0, 4) : '—',
                duration: a.duration || '',
                genres: a.tags ? (typeof a.tags === 'string' ? a.tags.split(',') : a.tags) : (a.genres || []),
                director: a.director || '',
                actors: a.actorDisplay || a.actors || '',
                synopsis: a.description || a.synopsis || '',
                poster: posterUrl,
                landscape: backdropUrl,
                backdrop: backdropUrl,
                type: isSeries ? 'teleplay' : 'movie',
                kind: isSeries ? 'serie' : 'película',
                rawType: isSeries ? '0' : '1',
                alias: a.alias || '',
                country: a.originalCountry || a.country || '',
                releaseDate: a.releaseTime || a.releaseDate || '',
                audio: audioStr || '',
                subtitles: extractedSubs,
                portal: true,
                _portal: true
              };

              if (isSeries) {
                var progList = a.simpleProgramList || a.itemList || [];
                for (var e = 0; e < progList.length; e++) {
                  var ep = progList[e];
                  var epName = ep.episodeTitle || ep.episodeName || ep.chapterTitle || ep.chapterName;
                  episodes.push({
                    id: String(ep.contentId || ep.id),
                    episodeTitle: typeof epName === 'string' ? epName : '',
                    title: ep.name || ep.title || ('Capítulo ' + (e + 1)),
                    name: ep.name || ep.title || ('Capítulo ' + (e + 1)),
                    number: ep.seriesNumber || ep.number || (e + 1),
                    duration: ep.duration || '',
                    quality: ep.quality || 'HD',
                    description: ep.description || ep.synopsis || ''
                  });
                }

                var ssList = a.sameSeasonSeriesList || [];
                for (var s = 0; s < ssList.length; s++) {
                  seasons.push({
                    id: String(ssList[s].contentId),
                    number: ssList[s].seasonNumber || (s + 1)
                  });
                }
              }
            }
            callback(null, { returnValue: true, item: item, episodes: episodes, seasons: seasons });
          }).catch(function (err) {
            console.warn('[detail error, using bundled]', err);
            var bd = getBundledDetail(contentId);
            if (bd) return callback(null, { returnValue: true, item: bd.item, episodes: bd.episodes, seasons: bd.seasons });
            callback(err, { returnValue: false, errorText: String(err && err.message || err) });          });
        }

        if (method === 'search') {
          var query = params.value || '';
          var normBridge = function(s) {
            if (!s) return '';
            try {
              return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ñ/g, 'n').trim();
            } catch(e) { return String(s).toLowerCase().trim(); }
          };
          var stripBridge = function(s) {
            return normBridge(s).replace(/[^a-z0-9]/g, '');
          };
          var scoreBridgeItem = function(it, qNorm, qStrip) {
            if (!it || !qNorm) return 0;
            var tN = normBridge(it.title || it.name || '');
            var tStrip = stripBridge(it.title || it.name || '');
            var aN = normBridge(it.alias || '');
            var aStrip = stripBridge(it.alias || '');
            var genStr = Array.isArray(it.genres) ? it.genres.join(' ') : (it.genres || '');
            var s = 0;
            if (tN === qNorm || (qStrip.length > 1 && tStrip === qStrip)) s += 10000;
            else if (tN.indexOf(qNorm) === 0 || (qStrip.length > 1 && tStrip.indexOf(qStrip) === 0)) s += 5000;
            else if (tN.indexOf(qNorm) !== -1 || (qStrip.length > 1 && tStrip.indexOf(qStrip) !== -1)) s += 2500;
            else if (aN.indexOf(qNorm) !== -1 || (qStrip.length > 1 && aStrip.indexOf(qStrip) !== -1)) s += 1500;
            else {
              var full = tN + ' ' + aN + ' ' + normBridge(it.actors || '') + ' ' + normBridge(it.director || '') + ' ' + normBridge(genStr) + ' ' + normBridge(it.synopsis || '');
              if (full.indexOf(qNorm) !== -1) {
                s += 500;
              } else {
                var tokens = qNorm.split(/\s+/).filter(Boolean);
                if (tokens.length > 1) {
                  var allMatch = true;
                  for (var tk = 0; tk < tokens.length; tk++) {
                    if (full.indexOf(tokens[tk]) === -1) { allMatch = false; break; }
                  }
                  if (allMatch) s += 450;
                }
              }
            }
            if (s > 0 && (it._portal || it.portal)) s += 300;
            return s;
          };

          var searchLocalPool = function(q) {
            var nq = normBridge(q);
            var sq = stripBridge(q);
            if (!nq && !sq) return [];
            var pool = ((w.XUPERTV_PORTAL && w.XUPERTV_PORTAL.items) || []).concat((w.XUPERTV_CATALOG && w.XUPERTV_CATALOG.items) || []);
            var matches = [], seen = {};
            for (var k = 0; k < pool.length; k++) {
              var it = pool[k];
              if (!it) continue;
              var cid = String(it.id || k);
              var sc = scoreBridgeItem(it, nq, sq);
              if (sc > 0 && !seen[cid]) {
                seen[cid] = true;
                matches.push({ item: it, score: sc });
              }
            }
            matches.sort(function(a, b) { return b.score - a.score; });
            return matches.map(function(m) { return m.item; });
          };

          var extractSearchFromApi = function(obj) {
            var res = [], seenMap = {};
            var skipShelfRegex = /^(recommend|hot|guess|banner|history|top|related|like|topic|rank|default|home|featured|popular|trend|special|column)/i;
            var walk = function(node) {
              if (!node || typeof node !== 'object') return;
              if (node.contentId || (node.id && (node.title || node.name))) {
                var id = String(node.contentId || node.id);
                if (!seenMap[id]) {
                  seenMap[id] = true;
                  var isSeries = (node.programType === 'teleplay' || node.programType === 'series' || String(node.type) === '0' || (node.volumnCount && parseInt(node.volumnCount, 10) > 1));
                  var pUrl = getPosterUrl(node);
                  var bUrl = getBackdropUrl(node) || pUrl;
                  res.push({
                    id: id,
                    contentId: id,
                    title: node.name || node.title || '',
                    alias: node.alias || '',
                    score: node.score || '—',
                    year: node.releaseTime ? String(node.releaseTime).slice(0, 4) : (node.year || '—'),
                    poster: pUrl,
                    landscape: bUrl,
                    backdrop: bUrl,
                    type: isSeries ? 'teleplay' : 'movie',
                    kind: isSeries ? 'serie' : 'película',
                    programType: isSeries ? 'teleplay' : 'movie',
                    rawType: isSeries ? '0' : '1',
                    genres: node.tags ? (typeof node.tags === 'string' ? node.tags.split(',') : node.tags) : (node.genres || []),
                    director: node.director || '',
                    actors: node.actorDisplay || node.actors || '',
                    synopsis: node.description || node.synopsis || node.programUpdateContent || '',
                    portal: true,
                    _portal: true,
                    _fromSearchApi: true
                  });
                }
                return;
              }
              if (Array.isArray(node)) {
                for (var ai = 0; ai < node.length; ai++) walk(node[ai]);
                return;
              }
              var preferredKeys = ['searchList', 'searchResult', 'programList', 'resultList', 'items', 'records', 'rows', 'list', 'data', 'result'];
              for (var pk = 0; pk < preferredKeys.length; pk++) {
                var pKey = preferredKeys[pk];
                if (Object.prototype.hasOwnProperty.call(node, pKey) && node[pKey]) {
                  walk(node[pKey]);
                }
              }
              for (var key in node) {
                if (Object.prototype.hasOwnProperty.call(node, key)) {
                  if (preferredKeys.indexOf(key) !== -1) continue;
                  if (skipShelfRegex.test(key)) continue;
                  walk(node[key]);
                }
              }
            };
            walk(obj);
            return res;
          };

          return client.catalog.search(query, 1, 50, '4').then(function (data) {
            var apiItems = extractSearchFromApi(data);
            var qNorm = normBridge(query), qStrip = stripBridge(query);
            var localItems = searchLocalPool(query);
            var seen = {}, merged = [];
            var adultSearchAllowed = isAdultContentEnabled();
            for (var a = 0; a < apiItems.length; a++) {
              var apiIt = apiItems[a];
              if (apiIt && (apiIt.title || apiIt.name) && (adultSearchAllowed || !isAdultVodItem(apiIt)) && !seen[String(apiIt.id)]) {
                seen[String(apiIt.id)] = true;
                merged.push(apiIt);
              }
            }
            for (var b = 0; b < localItems.length; b++) {
              if ((adultSearchAllowed || !isAdultVodItem(localItems[b])) && !seen[String(localItems[b].id)]) {
                seen[String(localItems[b].id)] = true;
                merged.push(localItems[b]);
              }
            }
            merged.sort(function(a, b) {
              var sB = scoreBridgeItem(b, qNorm, qStrip) || (b._fromSearchApi ? 80 : 0);
              var sA = scoreBridgeItem(a, qNorm, qStrip) || (a._fromSearchApi ? 80 : 0);
              return sB - sA;
            });
            callback(null, { returnValue: true, items: merged, total: merged.length });
          }).catch(function (err) {
            console.warn('[search API error, using local search pool]', err);
            var localItems = searchLocalPool(query);
            callback(null, { returnValue: true, items: localItems, total: localItems.length });
          });
        }

        function fetchAliasColumnChannels(ids) {
          if (!ids || !ids.length || !client || !client.live) return Promise.resolve([]);
          var jobs = [];
          for (var ai = 0; ai < ids.length; ai++) {
            (function (aid) {
              jobs.push(Promise.race([
                client.live.getLiveData({ columnId: aid, pageSize: 3000 }),
                new Promise(function (_, rej) { setTimeout(function () { rej(new Error('alias timeout')); }, 7000); })
              ]).then(function (res) {
                var lst = (res && res.channelList) || [];
                var got = [];
                for (var k = 0; k < lst.length; k++) {
                  var c = lst[k];
                  if (!c || shouldHideAdultChannel(c) || !Array.isArray(c.liveAddressList) || !c.liveAddressList.length) continue;
                  channelCache[c.channelCode] = c;
                  var tCat = classifyLiveTheme(c.name, c.categoryName);
                  var inf = detectBridgeCountryAndLanguage(c.name, c.categoryName || '');
                  var cn = cleanBridgeChannelDisplayName(c.name);
                  got.push({
                    channelCode: c.channelCode,
                    columnId: Number(aid) || c.columnId || c.categoryId || null,
                    category: tCat,
                    categoryName: c.categoryName || tCat,
                    country: inf.country,
                    language: inf.language,
                    isAdult: isAdultChannel(c),
                    index: c.channelNumber || (got.length + 1),
                    name: cn || c.name,
                    logo: proxyImg(c.posterUrl || (c.posterList && c.posterList[0] && c.posterList[0].fileUrl) || '', cn || c.name || ''),
                    uhd: /fhd|uhd|4k/i.test(c.name || ''),
                    fav: false,
                    now: 'En vivo',
                    next: '',
                    time: '',
                    liveAddressList: c.liveAddressList
                  });
                }
                return got;
              }).catch(function () { return []; }));
            })(ids[ai]);
          }
          return Promise.all(jobs).then(function (arrs) {
            var all = [];
            for (var q = 0; q < arrs.length; q++) all = all.concat(arrs[q]);
            return all;
          });
        }

        if (method === 'liveChannels') {
          var colId = params.columnId || 76182;
          var thematicCols = ['argentina', 'deportes', 'cine', 'noticias', 'infantil', 'musica', 'cultura', 'latam', 'centroamerica'];
          var colLower = String(colId).toLowerCase();
          if (thematicCols.indexOf(colLower) !== -1) {
            var ensureMasterForTheme = (liveChannelsCache[76182] && liveChannelsCache[76182].length)
              ? Promise.resolve(liveChannelsCache[76182])
              : ((client && client.live)
                  ? Promise.race([
                      refreshMasterChannelCache(client, false).catch(function () { return []; }),
                      new Promise(function (resolveT) { setTimeout(function () { resolveT(liveChannelsCache[76182] || []); }, 4500); })
                    ])
                  : Promise.resolve([]));
            var workerThemePromise = new Promise(function (resolveW) {
              loadWorkerLiveGroup(colLower, function (list) { resolveW(list || []); });
            });
            var aliasThemePromise = fetchAliasColumnChannels(portalCatAliases[colLower] || []);
            return Promise.all([ensureMasterForTheme, workerThemePromise, aliasThemePromise]).then(function (themePair) {
              var cachedAll = (themePair[0] && themePair[0].length) ? themePair[0] : (liveChannelsCache[76182] || []);
              var localList = themePair[1] || [];
              var portalThemed = [];
              for (var pti = 0; pti < cachedAll.length; pti++) {
                var pc = cachedAll[pti];
                if (!pc) continue;
                var pCat = classifyLiveTheme(pc.name, pc.categoryName || pc.category);
                var isArgPortal = (colLower === 'argentina' && pc.country === 'Argentina' && pCat !== 'deportes' && pc.category !== 'deportes');
                if (pc.category === colLower || pCat === colLower || isArgPortal) {
                  portalThemed.push(pc);
                }
              }
              var basePortalThemed = portalThemed.concat(themePair[2] || []);
              var combinedThemed = basePortalThemed.length
                ? mergeLiveChannelLists(basePortalThemed, localList)
                : mergeLiveChannelLists(localList, []);
              liveChannelsCache[colLower] = combinedThemed;
              liveChannelsCacheTs[colLower] = Date.now();
              callback(null, { returnValue: true, channels: combinedThemed });
            });
          }
          if (colId === 'favorites') {
            var favList = [];
            try {
              var raw = (typeof localStorage !== 'undefined') ? localStorage.getItem('xuper_favorite_channels') : null;
              var favCodes = raw ? JSON.parse(raw) : [];
              if (Array.isArray(favCodes) && favCodes.length > 0) {
                var pool = (liveChannelsCache[76182] && liveChannelsCache[76182].length) ? liveChannelsCache[76182] : getBundledChannels();
                if (w.__ARG_CHANNELS && w.__ARG_CHANNELS.length) pool = pool.concat(w.__ARG_CHANNELS);
                if (w.__DEPORTES_CHANNELS && w.__DEPORTES_CHANNELS.length) pool = pool.concat(w.__DEPORTES_CHANNELS);
                for (var f = 0; f < pool.length; f++) {
                  var pch = pool[f];
                  if (favCodes.indexOf(pch.channelCode || pch.name) !== -1 || pch.fav) {
                    favList.push(pch);
                  }
                }
              }
            } catch(e) {}
            return setTimeout(function() {
              callback(null, { returnValue: true, channels: favList });
            }, 0);
          }
          var liveAdultNow = isAdultContentEnabled();
          if (Number(colId) === 76208 && !liveAdultNow) {
            return setTimeout(function() {
              callback(null, { returnValue: true, channels: [] });
            }, 0);
          }
          var nowMs = Date.now();
          if (liveChannelsCacheAdultState[colId] === liveAdultNow && liveChannelsCache[colId] && liveChannelsCache[colId].length && (nowMs - (liveChannelsCacheTs[colId] || 0)) < CHANNEL_CACHE_TTL) {
            return setTimeout(function() {
              callback(null, { returnValue: true, channels: liveChannelsCache[colId] });
            }, 0);
          }
          if (client && client.live) {
            var isTodosCat = Number(colId) === 76182;
            var isDeportesCat = Number(colId) === 76206 || colLower === 'deportes';
            var workerExtraPromise = (isDeportesCat || isTodosCat)
              ? new Promise(function (resolveExtra) {
                  loadWorkerLiveGroup(isTodosCat ? 'unified' : 76206, function (list) { resolveExtra(list || []); });
                })
              : Promise.resolve([]);
            var timeoutPromise = new Promise(function(_, reject) {
              setTimeout(function() { reject(new Error('liveChannels fetch timeout')); }, 8000);
            });
            return Promise.all([
              Promise.race([
                client.live.getLiveData({ columnId: colId, pageSize: 3000 }),
                timeoutPromise
              ]).catch(function (portalErr) {
                if (isDeportesCat || isTodosCat) return { channelList: [], _portalErr: portalErr };
                throw portalErr;
              }),
              workerExtraPromise,
              fetchAliasColumnChannels(portalCatAliases[String(colId)] || [])
            ]).then(function (pair) {
              var res = pair[0];
              var workerExtra = pair[1] || [];
              var aliasExtra = pair[2] || [];
              var list = (res && res.channelList) || [];
              var chs = [];
              for (var i = 0; i < list.length; i++) {
                var c = list[i];
                if (!c || (Number(colId) === 76208 && !isAdultContentEnabled()) || shouldHideAdultChannel(c) || !Array.isArray(c.liveAddressList) || !c.liveAddressList.length) continue;
                channelCache[c.channelCode] = c;
                var chIsAdult = Number(colId) === 76208 || isAdultChannel(c);
                var themeCat = classifyLiveTheme(c.name, c.categoryName);
                var clInfo = detectBridgeCountryAndLanguage(c.name, c.categoryName || '');
                var cleanChName = cleanBridgeChannelDisplayName(c.name);
                chs.push({
                  channelCode: c.channelCode,
                  columnId: Number(colId) || c.columnId || c.categoryId || null,
                  category: themeCat,
                  categoryName: c.categoryName || (Number(colId) === 76208 ? '18+ Adultos' : themeCat),
                  country: clInfo.country,
                  language: clInfo.language,
                  isAdult: chIsAdult,
                  index: c.channelNumber || (chs.length + 1),
                  name: cleanChName || c.name,
                  logo: proxyImg(c.posterUrl || (c.posterList && c.posterList[0] && c.posterList[0].fileUrl) || '', cleanChName || c.name || ''),
                  uhd: /fhd|uhd|4k/i.test(c.name || ''),
                  fav: false,
                  now: 'En vivo',
                  next: '',
                  time: '',
                  liveAddressList: c.liveAddressList
                });
              }
              if (aliasExtra.length) chs = chs.concat(aliasExtra);
              if ((isDeportesCat || isTodosCat) && workerExtra.length) {
                chs = mergeLiveChannelLists(chs, workerExtra);
              } else if (chs.length) {
                chs = mergeLiveChannelLists(chs, []);
              }
              if (chs.length > 0) {
                liveChannelsCache[colId] = chs;
                liveChannelsCacheTs[colId] = Date.now();
                liveChannelsCacheAdultState[colId] = isAdultContentEnabled();
                if (Number(colId) === 76182) {
                  channelCacheTs = Date.now();
                  channelCacheAdultState = isAdultContentEnabled();
                }
                return callback(null, { returnValue: true, channels: chs });
              }
              if (Number(colId) === 76208 || params.isAdult) {
                if (!isAdultContentEnabled()) return callback(null, { returnValue: true, channels: [] });
                return refreshMasterChannelCache(client, true).then(function(masterList) {
                  var adultOnly = (masterList || []).filter(function(mch) { return isAdultChannel(mch); });
                  liveChannelsCache[colId] = adultOnly;
                  liveChannelsCacheTs[colId] = Date.now();
                  liveChannelsCacheAdultState[colId] = true;
                  return callback(null, { returnValue: true, channels: adultOnly });
                }).catch(function() {
                  return callback(null, { returnValue: true, channels: [] });
                });
              }
              var fallback = (liveChannelsCache[76182] && liveChannelsCache[76182].length) ? liveChannelsCache[76182] : getBundledChannels();
              return callback(null, { returnValue: true, channels: fallback });
            }).catch(function (err) {
              console.warn('[liveChannels category fetch error, using fallback]', err);
              if (Number(colId) === 76208 || params.isAdult) {
                var masterAdult = (liveChannelsCache[76182] || getBundledChannels()).filter(function(mch) { return isAdultChannel(mch); });
                return callback(null, { returnValue: true, channels: isAdultContentEnabled() ? masterAdult : [] });
              }
              var fallback = (liveChannelsCache[76182] && liveChannelsCache[76182].length) ? liveChannelsCache[76182] : getBundledChannels();
              return callback(null, { returnValue: true, channels: fallback });
            });
          }
          var fallbackChs = (liveChannelsCache[colId] && liveChannelsCache[colId].length) ? liveChannelsCache[colId] : getBundledChannels();
          return setTimeout(function() {
            callback(null, { returnValue: true, channels: fallbackChs });
          }, 0);
        }

        if (method === 'liveCategories') {
          var adultOnCat = isAdultContentEnabled();
          return Promise.all([
            client.catalog.getNextColumns('masnew_live', 1, 50),
            adultOnCat ? client.catalog.getColumnContents('masnew_live', 1, 100).catch(function() { return null; }) : Promise.resolve(null)
          ]).then(function (results) {
            var r = results[0];
            var colContent = results[1];
            var rec = (r && r.recommendList) || [];
            var extraCols = (colContent && colContent.childColumnList) || [];
            var categories = [];
            var seenCatIds = {};
            var seenCatNames = {};
            portalCatAliases = {};
            var hasAdultCat = false;
            categories.push({ id: 76182, name: 'Todos' });
            categories.push({ id: 'favorites', name: '⭐ Favoritos', isFavorite: true });
            categories.push({ id: 'sports-agenda', name: '⚽ Agenda Deportiva', isAgenda: true });
            categories.push({ id: 'argentina', name: 'Argentina' });
            categories.push({ id: 'deportes', name: 'Deportes' });
            categories.push({ id: 'cine', name: 'Cine y Series' });
            categories.push({ id: 'noticias', name: 'Noticias' });
            categories.push({ id: 'infantil', name: 'Infantil y Anime' });
            categories.push({ id: 'musica', name: 'Música' });
            categories.push({ id: 'cultura', name: 'Cultura y Doc' });
            categories.push({ id: 'latam', name: 'Latinoamérica' });
            categories.push({ id: 'centroamerica', name: 'Centroamérica' });
            var pushCat = function(rawCol, idx) {
              var rawId = rawCol && (rawCol.columnId || rawCol.id);
              if (!rawId) return;
              var colId = Number(rawId);
              if (seenCatIds[String(rawId)]) return;
              var cName = rawCol.name || rawCol.title || ('Categoría ' + (idx + 1));
              if (/espn/i.test(cName)) {
                addPortalCatAlias('deportes', colId);
                seenCatIds[String(rawId)] = true;
                return;
              }
              if (cName === 'ChannelList' || colId === 76182 || isRemovedPortalCategoryName(cName)) return;
              var isAdultC = colId === 76208 || /18\+|\+18|adult|xxx|er[oó]t/i.test(cName);
              if (isAdultC && !adultOnCat) return;
              if (!isAdultC) {
                var nameKey = normCatKey(cName);
                if (nameKey === 'todos') return;
                var themeHit = themeIdForCatKey(nameKey);
                if (themeHit) {
                  /* ya existe la categoría temática: sus canales se suman a ella (no se pierde ninguno) */
                  addPortalCatAlias(themeHit, colId);
                  seenCatIds[String(rawId)] = true;
                  return;
                }
                if (seenCatNames[nameKey]) {
                  addPortalCatAlias(seenCatNames[nameKey], colId);
                  seenCatIds[String(rawId)] = true;
                  return;
                }
                seenCatNames[nameKey] = colId;
              }
              if (isAdultC) hasAdultCat = true;
              seenCatIds[String(rawId)] = true;
              categories.push({
                id: rawId,
                name: cName,
                code: rawCol.code || '',
                isAdult: isAdultC
              });
            };
            for (var i = 0; i < rec.length; i++) pushCat(rec[i], i);
            for (var j = 0; j < extraCols.length; j++) pushCat(extraCols[j], j);
            /* pasada final: si quedó alguna categoría con el mismo nombre, se funde con la primera (sus canales se suman) */
            var seenFinal = {};
            var dedupedCats = [];
            for (var dc = 0; dc < categories.length; dc++) {
              var dCat = categories[dc];
              var dKey = normCatKey(String(dCat.name || '').replace(/^[^A-Za-z0-9\u00C0-\u017F]+/, ''));
              if (dCat.isAdult || dCat.isFavorite || dCat.isAgenda || !dKey) { dedupedCats.push(dCat); continue; }
              if (seenFinal[dKey] !== undefined) {
                var firstCat = seenFinal[dKey];
                if (String(dCat.id) !== String(firstCat.id)) addPortalCatAlias(firstCat.id, dCat.id);
                continue;
              }
              seenFinal[dKey] = dCat;
              dedupedCats.push(dCat);
            }
            categories = dedupedCats;
            if (adultOnCat && !hasAdultCat) {
              categories.push({ id: 76208, name: '🔞 18+ Adultos', code: 'adult', isAdult: true });
            }
            callback(null, { returnValue: true, categories: categories });
          }).catch(function (err) {
            console.warn('[liveCategories error, using default]', err);
            callback(null, { returnValue: true, categories: [
              { id: 76182, name: 'Todos' },
              { id: 'favorites', name: '⭐ Favoritos', isFavorite: true },
              { id: 'sports-agenda', name: '⚽ Agenda Deportiva', isAgenda: true },
              { id: 'argentina', name: 'Argentina' },
              { id: 76206, name: 'Deportes' },
              { id: 76205, name: 'Cine y Series' },
              { id: 79146, name: 'Infantil' },
              { id: 76188, name: 'Colombia' },
              { id: 76190, name: 'Ecuador' },
              { id: 76207, name: 'Chile' },
              { id: 76197, name: 'México' },
              { id: 76187, name: 'Perú' },
              { id: 76191, name: 'España' },
              { id: 76194, name: 'Estados Unidos' },
              { id: 76193, name: 'Noticias' },
              { id: 76183, name: 'Música' },
              { id: 76196, name: 'Cultura' },
              { id: 76189, name: '24/7' }
            ] });
          });
        }

        if (method === 'filterOptions') {
          var rootCol = (params && (params.root || params.columnCode)) || 'movies';
          return client.catalog.filterOptions(rootCol).then(function (res) {
            callback(null, { returnValue: true, data: res });
          }).catch(function (err) {
            console.warn('[filterOptions error]', err);
            callback(null, { returnValue: false, errorText: String(err && err.message || err) });
          });
        }

        if (method === 'filterContent') {
          var rootCol2 = (params && (params.root || params.columnCode)) || 'movies';
          return client.catalog.filterContent(rootCol2, params || {}).then(function (res) {
            var items = extractFromApi(res);
            callback(null, { returnValue: true, items: items, total: items.length });
          }).catch(function (err) {
            console.warn('[filterContent error]', err);
            callback(null, { returnValue: false, errorText: String(err && err.message || err) });
          });
        }

        if (method === 'resolve' || method === 'resolveSmooth') {
          var isSeries = String(params.type) === '0';
          var sId = params.contentId;
          var isAltPlayer = (method === 'resolveSmooth' || !!params.forceRelay);
          var isForceRef = !!(isAltPlayer || params.forceRefresh);
          if (isForceRef && client && client.stream && typeof client.stream.clearSlbCache === 'function') {
            client.stream.clearSlbCache();
          }
          var item = {
            contentId: sId,
            type: isSeries ? '0' : '1',
            episode: isSeries ? (Number(params.episode) || 1) : 1,
            _forceRefresh: isForceRef,
            _preferAlternateCdn: isAltPlayer,
            _excludeSlbHost: params.excludeHost || ''
          };
          if (isSeries) {
            item.seriesContentId = params.seriesContentId || sId;
            item.columnId = params.columnId || 76178;
          }
          return w.CactusDirect.http('play', [item]).then(function (res) {
            return res.json().then(function (json) {
              var data = json && json.data;
              if (!data) {
                return callback(new Error(json && json.error || 'No se pudo resolver el enlace de reproducción'), { returnValue: false });
              }
              var rSubs = data.subtitles || [];
              if (rSubs.length) {
                itemSubtitleCache[String(sId)] = rSubs;
                if (isSeries && params.seriesContentId) itemSubtitleCache[String(params.seriesContentId)] = rSubs;
              }
              var startPos = params.startTime || params.resume || (w.__resumeStartTime || 0);
              if (data.engine === 'cactus-vod-ts' && w.CactusVODBrowser) {
                w.CactusVODBrowser.start(data, {
                  title: params.title || 'Reproducción',
                  resume: startPos,
                  startTime: startPos,
                  subtitles: data.subtitles || []
                }).then(function() {
                  console.log('[CactusVODBrowser] Started successfully');
                }).catch(function (err) {
                  console.error('[CactusVODBrowser error]', err);
                  var errStr = String(err && err.message || err || '');
                  if (!/cancelad/i.test(errStr) && w.__onStreamError) w.__onStreamError(errStr);
                });
                return callback(null, {
                  returnValue: true,
                  proxyPath: '__cactus_vod__',
                  url: '__cactus_vod__',
                  mime: 'application/vnd.apple.mpegurl',
                  duration: data.duration || 0,
                  subtitles: data.subtitles || [],
                  isHls: true,
                  data: data
                });
              }
              var streamUrl = data.url || '';
              if (w.XeExoPlayer && w.XeExoPlayer.available && w.XeExoPlayer.available() && (data.rawUrl || streamUrl)) {
                w.XeExoPlayer.startVodMp4({
                  rawUrl: data.rawUrl || '',
                  url: streamUrl,
                  fallbackUrl: streamUrl,
                  headers: data.rawHeaders || (data.session && data.session.headers) || {},
                  title: params.title || 'Reproducción',
                  duration: data.duration || 0,
                  subtitles: data.subtitles || [],
                  startTime: startPos,
                  resume: startPos,
                  item: item
                }).catch(function(err){
                  console.error('[ExoPlayer MP4 error]', err);
                  var errStr = String(err && err.message || err || '');
                  if (!/cancelad/i.test(errStr) && w.__onStreamError) w.__onStreamError(errStr);
                });
                return callback(null, {
                  returnValue: true,
                  proxyPath: '__cactus_exo__',
                  url: '__cactus_exo__',
                  mime: 'video/mp4',
                  duration: data.duration || 0,
                  subtitles: data.subtitles || [],
                  data: data
                });
              }
              if (w.CactusAVPlay && w.CactusAVPlay.available() && streamUrl) {
                w.CactusAVPlay.start({
                  url: streamUrl,
                  title: params.title || 'Reproducción',
                  kind: 'vod',
                  subtitles: data.subtitles || [],
                  startTime: startPos,
                  resume: startPos
                }).catch(function(err){ console.error('[CactusAVPlay error]', err); });
                return callback(null, {
                  returnValue: true,
                  proxyPath: '__cactus_avplay__',
                  url: '__cactus_avplay__',
                  mime: 'video/mp4',
                  duration: data.duration || 0,
                  subtitles: data.subtitles || []
                });
              }
              callback(null, {
                returnValue: true,
                proxyPath: streamUrl,
                url: streamUrl,
                transcodeUrl: data.transcodeUrl || '',
                encodeFormat: data.encodeFormat || '',
                mime: 'video/mp4',
                duration: data.duration || 0,
                subtitles: data.subtitles || [],
                isHls: streamUrl.indexOf('.m3u8') !== -1,
                data: data
              });
            });
          }).catch(function (err) {
            console.error('[resolve error]', err);
            callback(err, { returnValue: false, errorText: String(err && err.message || err) });
          });
        }

        if (method === 'resolveLive') {
          var localMatch1 = findLocalDirectChannel(params);
          var allLiveSrcs = collectSourcesForChannel(localMatch1 || params);
          var reqIdx2 = params && params.sourceIndex;
          var hasIdx2 = reqIdx2 !== undefined && reqIdx2 !== null && reqIdx2 !== '';
          var chosenSrc2 = hasIdx2 && allLiveSrcs[Number(reqIdx2)] ? allLiveSrcs[Number(reqIdx2)] : null;
          var topSrc2 = (!hasIdx2 && allLiveSrcs.length) ? allLiveSrcs[0] : null;
          var hasPortal1 = (localMatch1 && Array.isArray(localMatch1.liveAddressList) && localMatch1.liveAddressList.length > 0) ||
            (params && Array.isArray(params.liveAddressList) && params.liveAddressList.length > 0);
          var directStream = !hasIdx2
            ? ((params.embedUrl || params.streamUrl || params.url) || (topSrc2 && !topSrc2.isXuperPortal && (topSrc2.embedUrl || topSrc2.url || topSrc2.streamUrl)) || (!hasPortal1 && localMatch1 && (localMatch1.embedUrl || localMatch1.streamUrl || localMatch1.url)) || '')
            : ((chosenSrc2 && !chosenSrc2.isXuperPortal && (chosenSrc2.embedUrl || chosenSrc2.url || chosenSrc2.streamUrl)) || '');
          var needW2 = needsWorkerChannelResolve(directStream, params, chosenSrc2, topSrc2, localMatch1, hasIdx2);
          if (!params.forcePortal && (!chosenSrc2 || !chosenSrc2.isXuperPortal) && (!hasIdx2 ? !(topSrc2 && topSrc2.isXuperPortal && hasPortal1) : true) && directStream && /^https?:\/\//i.test(directStream) && !needW2) {
            var directBuilt2 = buildDirectLiveResponse(directStream, params, chosenSrc2 || topSrc2 || localMatch1);
            if (allLiveSrcs.length) {
              directBuilt2.sources = allLiveSrcs;
              directBuilt2.activeSourceIndex = hasIdx2 ? Number(reqIdx2) : 0;
            }
            if (w.XePlayerSources && typeof w.XePlayerSources.updateFromResolved === 'function') {
              w.XePlayerSources.updateFromResolved(localMatch1 || params, directBuilt2);
            }
            return deliverDirectLiveResult(directBuilt2, params, localMatch1 || chosenSrc2, callback);
          }
          var tuneWithItem = function(chItem) {
            var metaPortal = findLocalDirectChannel(params) || chItem;
            var portalSrcs = collectSourcesForChannel(metaPortal || chItem);
            if (!portalSrcs.length) {
              var pInfo = detectBridgeCountryAndLanguage(chItem.name || '', '', '', '');
              portalSrcs = [{ label: 'Xuper Host (Portal)', provider: 'xuper', quality: 'HD', health: 'healthy', country: pInfo.country, language: pInfo.language || 'es', isXuperPortal: true, channelCode: chItem.channelCode, liveAddressList: chItem.liveAddressList }];
            }
            if (w.XePlayerSources && typeof w.XePlayerSources.updateFromResolved === 'function') {
              w.XePlayerSources.updateFromResolved(metaPortal, { sources: portalSrcs, activeSourceIndex: (params && params.sourceIndex) || 0 });
            }
            var playStarted = Date.now();
            return w.CactusDirect.http('play', [chItem]).then(function (res) {
              return res.json().then(function (json) {
                if (w.__xuperLiveDiag) console.info('[Live timing] play API', Date.now() - playStarted, 'ms', chItem.name || chItem.channelCode);
                var data = json && json.data;
                if (data && data.engine === 'cactus-live-15' && !(params && params.forInline) && w.XeExoPlayer && w.XeExoPlayer.available && w.XeExoPlayer.available()) {
                  w.XeExoPlayer.startLivePortal({
                    title: chItem.name,
                    item: chItem
                  }).catch(function (err) {
                    console.error('[ExoPlayer live portal error]', err);
                    var errStr = String(err && err.message || err || '');
                    if (/cancelad/i.test(errStr)) return;
                    if (w.CactusAVPlay && w.CactusAVPlay.available && w.CactusAVPlay.available()) {
                      w.CactusAVPlay.start({
                        kind: 'live',
                        engine: 'cactus-live-15',
                        title: chItem.name,
                        item: chItem
                      }).catch(function (avErr) {
                        if (w.__onStreamError) w.__onStreamError(String(avErr && avErr.message || avErr || errStr));
                      });
                      return;
                    }
                    if (w.__onStreamError) w.__onStreamError(errStr);
                  });
                  return callback(null, {
                    returnValue: true,
                    url: '__cactus_exo__',
                    proxyPath: '__cactus_exo__',
                    isHls: true
                  });
                }
                if (data && data.engine === 'cactus-live-15' && w.CactusAVPlay) {
                  w.CactusAVPlay.start({
                    kind: 'live',
                    engine: 'cactus-live-15',
                    title: chItem.name,
                    item: chItem
                  }).then(function() {
                    console.log('[CactusLiveTV] Playing channel successfully');
                  }).catch(function (err) {
                    console.error('[CactusAVPlay live error]', err);
                    if (w.__onStreamError) w.__onStreamError(String(err && err.message || err));
                  });
                  return callback(null, {
                    returnValue: true,
                    url: '__cactus_live__',
                    proxyPath: '__cactus_live__',
                    isHls: true
                  });
                }
                var directUrl = data && data.url;
                if (directUrl) {
                  var flowStartDirect = function () {
                    var dSniff = unwrapWorkerAndRelayUrl(directUrl);
                    var dIsHls = /\.m3u8(?:$|[?#])|[?&](?:type|output|format)=m3u8\b|\/hls\//i.test(dSniff) || !!(data.isHls);
                    var dIsDash = !dIsHls && (/\.mpd(?:$|[?#])|\/manifest(?:\.mpd)?(?:$|[?#])/i.test(dSniff) || !!(data.isDash));
                    var dScheme = (data && data.drmScheme) || (metaPortal && metaPortal.drmScheme) || (params && params.drmScheme) || '';
                    var dLic = (data && data.drmLicenseUri) || (metaPortal && metaPortal.drmLicenseUri) || (params && params.drmLicenseUri) || '';
                    var dKeys = (data && data.clearKeys) || (metaPortal && metaPortal.clearKeys) || (params && params.clearKeys) || null;
                    var dRef = (data && data.referer) || (metaPortal && metaPortal.referer) || (params && params.referer) || '';
                    var dOrg = (data && data.origin) || (metaPortal && metaPortal.origin) || (params && params.origin) || '';
                    var dUa = (data && data.userAgent) || (metaPortal && metaPortal.userAgent) || (params && params.userAgent) || '';
                    /* v141: DASH ClearKey cvattv -> siempre Shaka web (ver deliverDirectLiveResult). */
                    var xeIsCvattvCK2 = !!dIsDash && String(dScheme || '').toLowerCase() === 'clearkey' && /cvattv\.com\.ar/i.test(String(directUrl || ''));
                    if (false && !(params && params.forInline) && w.XeExoPlayer && w.XeExoPlayer.available && w.XeExoPlayer.available()) { /* v145 web-only live */
                      w.XeExoPlayer.startLiveDirect({
                        url: directUrl,
                        title: chItem.name,
                        isHls: dIsHls,
                        isDash: dIsDash,
                        drmScheme: dScheme,
                        drmLicenseUri: dLic,
                        clearKeys: dKeys,
                        referer: dRef,
                        origin: dOrg,
                        userAgent: dUa
                      }).catch(function(err){
                        console.error('[ExoPlayer live url]', err);
                        var errStr = String(err && err.message || err || '');
                        if (/cancelad/i.test(errStr)) return;
                        if (w.__onStreamError) w.__onStreamError(errStr);
                      });
                      return callback(null, { returnValue: true, url: '__cactus_exo__', proxyPath: '__cactus_exo__', isHls: dIsHls || !dIsDash, isDash: dIsDash, drmScheme: dScheme, drmLicenseUri: dLic, clearKeys: dKeys, referer: dRef, origin: dOrg, userAgent: dUa });
                    }
                    if (w.CactusAVPlay && w.CactusAVPlay.available()) {
                      w.CactusAVPlay.start({
                        url: directUrl,
                        title: chItem.name,
                        kind: 'live'
                      }).catch(function(err){ console.error('[AVPlay live]', err); });
                      return callback(null, { returnValue: true, url: '__cactus_live__', proxyPath: '__cactus_live__', isHls: true });
                    }
                      return callback(null, { returnValue: true, url: directUrl, proxyPath: directUrl, directUrl: (data && data.directUrl) || '', flowTokenized: !!(data && data.flowTokenized), isHls: dIsHls || !dIsDash, isDash: dIsDash, drmScheme: dScheme, drmLicenseUri: dLic, clearKeys: dKeys, referer: dRef, origin: dOrg, userAgent: dUa });
                    };
                    flowResolvePlayUrl(data, metaPortal, params).then(function (fr) {
                      if (fr && fr.url) directUrl = fr.url;
                      if (fr && fr.directUrl && !data.directUrl) data.directUrl = fr.directUrl;
                      if (fr && fr.flowTokenized) data.flowTokenized = true;
                      if (fr && fr.origin && !data.origin) data.origin = fr.origin;
                      if (fr && fr.referer && !data.referer) data.referer = fr.referer;
                    }).then(flowStartDirect, flowStartDirect);
                  return;
                }
                callback(new Error(json && json.error || 'No se pudo sintonizar el canal'), { returnValue: false });
              });
            });
          }

          var forceLiveRefresh = params.forceRefresh === true;
          var isCacheFresh = !forceLiveRefresh && channelCacheTs > 0 && (Date.now() - channelCacheTs) < CHANNEL_CACHE_TTL;
          var cached = channelCache[params.channelCode] || {};
          var fastList = forceLiveRefresh ? null : ((isCacheFresh && isLicenseValid(cached.liveAddressList))
            ? cached.liveAddressList
            : ((params.liveAddressList && params.liveAddressList.length && params.liveAddressList[0].license && isLicenseValid(params.liveAddressList))
                ? params.liveAddressList
                : (isLicenseValid(cached.liveAddressList) ? cached.liveAddressList : null)));

          if (fastList && fastList.length && fastList[0].license) {
            return tuneWithItem({
              channelCode: params.channelCode,
              name: params.name || cached.name || 'Canal en vivo',
              liveAddressList: fastList
            }).catch(function (err) {
              console.warn('[resolveLive fastList tune failed, attempting refreshMasterChannelCache]', err);
              return refreshMasterChannelCache(client, true).then(function() {
                var fresh = channelCache[params.channelCode];
                var freshList = (fresh && isLicenseValid(fresh.liveAddressList)) ? fresh.liveAddressList : null;
                if (freshList && freshList.length) {
                  return tuneWithItem({
                    channelCode: params.channelCode,
                    name: params.name || (fresh && fresh.name) || 'Canal en vivo',
                    liveAddressList: freshList
                  });
                }
                throw err;
              }).catch(function (err2) {
                console.error('[resolveLive error]', err2);
                callback(err2, { returnValue: false, errorText: String(err2 && err2.message || err2) });
              });
            });
          }

          return refreshMasterChannelCache(client, forceLiveRefresh || !isCacheFresh).then(function () {
            var fresh = channelCache[params.channelCode];
            var fallbackList = (fresh && isLicenseValid(fresh.liveAddressList))
              ? fresh.liveAddressList
              : (!forceLiveRefresh && isLicenseValid(params.liveAddressList) ? params.liveAddressList : (!forceLiveRefresh ? ((fresh && fresh.liveAddressList) || params.liveAddressList || []) : []));
            if (fallbackList && fallbackList.length) {
              return tuneWithItem({
                channelCode: params.channelCode,
                name: params.name || (fresh && fresh.name) || 'Canal en vivo',
                liveAddressList: fallbackList
              });
            }
            throw new Error('Canal sin licencia de emisión disponible');
          }).catch(function (err) {
            var fallback = !forceLiveRefresh ? (isLicenseValid(params.liveAddressList) ? params.liveAddressList : (cached.liveAddressList || [])) : [];
            if (fallback && fallback.length) {
              return tuneWithItem({
                channelCode: params.channelCode,
                name: params.name || cached.name || 'Canal en vivo',
                liveAddressList: fallback
              }).catch(function (err2) {
                callback(err2, { returnValue: false, errorText: String(err2 && err2.message || err2) });
              });
            }
            console.error('[resolveLive error after refresh]', err);
            callback(err, { returnValue: false, errorText: String(err && err.message || err) });
          });
        }

        callback(new Error('Método desconocido: ' + method), { returnValue: false });
      }).catch(function (err) {
        console.warn('[CactusDirect.connect rejected, using local fallback]', method, err);
        if (method === 'home') {
          return callback(null, { returnValue: true, root: params.root || 'movies', items: getBundledHome(params.root || 'movies'), fallback: true });
        }
        if (method === 'liveChannels') {
          var fbCol = params && params.columnId;
          var fbColLower = String(fbCol || '').toLowerCase();
          var fbThemes = ['argentina', 'deportes', 'cine', 'noticias', 'infantil', 'musica', 'cultura', 'latam', 'centroamerica'];
          if (fbThemes.indexOf(fbColLower) !== -1 || Number(fbCol) === 76206 || Number(fbCol) === 76182) {
            return loadWorkerLiveGroup(fbCol || 'unified', function (fbList) {
              var mergedFb = mergeLiveChannelLists(getBundledChannels(), fbList || []);
              if (fbThemes.indexOf(fbColLower) !== -1) {
                mergedFb = mergedFb.filter(function (c) { return c.category === fbColLower || classifyLiveTheme(c.name, c.categoryName) === fbColLower; });
              }
              callback(null, { returnValue: true, channels: mergedFb });
            });
          }
          return callback(null, { returnValue: true, channels: mergeLiveChannelLists(getBundledChannels(), []) });
        }
        if (method === 'liveCategories') {
          return callback(null, { returnValue: true, categories: [
            { id: 76182, name: 'Todos' },
            { id: 'favorites', name: '⭐ Favoritos', isFavorite: true },
            { id: 'sports-agenda', name: '⚽ Agenda Deportiva', isAgenda: true },
            { id: 'argentina', name: 'Argentina' },
            { id: 'deportes', name: 'Deportes' },
            { id: 'cine', name: 'Cine y Series' },
            { id: 'noticias', name: 'Noticias' },
            { id: 'infantil', name: 'Infantil y Anime' },
            { id: 'musica', name: 'Música' },
            { id: 'cultura', name: 'Cultura y Doc' },
            { id: 'latam', name: 'Latinoamérica' },
            { id: 'centroamerica', name: 'Centroamérica' }
          ] });
        }
        if (method === 'resolveLive') {
          /* Canales con enlace directo (Argentina, Deportes, m3u.cl): no necesitan la sesión del portal */
          var localMatch2 = findLocalDirectChannel(params);
          var fbSrcs = collectSourcesForChannel(localMatch2 || params);
          var fbTop = fbSrcs.length ? fbSrcs[0] : null;
          var directFb = (params && (params.embedUrl || params.streamUrl || params.url)) || (fbTop && (fbTop.embedUrl || fbTop.url || fbTop.streamUrl)) || (localMatch2 && (localMatch2.embedUrl || localMatch2.streamUrl || localMatch2.url)) || '';
          var fbIdx = params && params.sourceIndex;
          var hasFbIdx = fbIdx !== undefined && fbIdx !== null && fbIdx !== '';
          var fbChosen = (hasFbIdx && fbSrcs[Number(fbIdx)]) ? fbSrcs[Number(fbIdx)] : fbTop;
          var needFbResolve = needsWorkerChannelResolve(directFb, params, fbChosen, fbTop, localMatch2, hasFbIdx);
          if (directFb && /^https?:\/\//i.test(directFb) && !needFbResolve) {
            var fbBuilt = buildDirectLiveResponse(directFb, params, fbChosen || localMatch2);
            if (fbSrcs.length) {
              fbBuilt.sources = fbSrcs;
              fbBuilt.activeSourceIndex = hasFbIdx ? Number(fbIdx) : 0;
            }
            if (w.XePlayerSources && typeof w.XePlayerSources.updateFromResolved === 'function') {
              w.XePlayerSources.updateFromResolved(localMatch2 || params, fbBuilt);
            }
            return deliverDirectLiveResult(fbBuilt, params, localMatch2, callback);
          }
          if (isWorkerLiveChannel(params, localMatch2) && w.XeArgentinaLive && typeof w.XeArgentinaLive.resolve === 'function') {
            var fbCode = (localMatch2 && isWorkerLiveChannel({}, localMatch2) && localMatch2.channelCode) || params.channelCode;
            var fbSrcId = (fbChosen && fbChosen.id) || (params && params.sourceId) || '';
            var reqAgendaUrl2 = (fbChosen && fbChosen.agendaUrl) || (params && params.agendaUrl) || (localMatch2 && localMatch2.agendaUrl) || '';
            return w.XeArgentinaLive.resolve(fbCode, function (rErr2, rData2) {
              if (rErr2 || !rData2 || !(rData2.proxyPath || rData2.url)) {
                if (directFb && /^https?:\/\//i.test(directFb)) {
                  var fbDirectTarget = flowIsCvattvDash(directFb) ? flowNormalizeDashUrl(directFb) : directFb;
                  var fbDirectBuilt = buildDirectLiveResponse(fbDirectTarget, params, fbChosen || localMatch2);
                  if (fbSrcs.length) {
                    fbDirectBuilt.sources = fbSrcs;
                    fbDirectBuilt.activeSourceIndex = hasFbIdx ? Number(fbIdx) : 0;
                  }
                  return deliverDirectLiveResult(fbDirectBuilt, params, localMatch2, callback);
                }
                return callback(rErr2 || new Error('Canal no disponible'), {
                  returnValue: false,
                  errorText: String((rErr2 && rErr2.message) || 'Canal no disponible')
                });
              }
              var fbBuilt2 = buildDirectLiveResponse(rData2.proxyPath || rData2.url, params, rData2);
              var finishOfflineFb = function (finalBuilt) {
                var mergedFbSrcs = fbSrcs.length ? fbSrcs : (Array.isArray(rData2.sources) ? rData2.sources : []);
                if (Array.isArray(rData2.sources) && rData2.sources.length) {
                  mergedFbSrcs = rData2.sources.slice();
                  if (localMatch2 && !reqAgendaUrl2) {
                    localMatch2.sources = mergedFbSrcs.slice();
                    localMatch2.sourceCount = mergedFbSrcs.length;
                    if (rData2.embedUrl) localMatch2.embedUrl = rData2.embedUrl;
                  }
                }
                if (mergedFbSrcs.length) finalBuilt.sources = mergedFbSrcs;
                if (rData2.activeSourceIndex !== undefined) finalBuilt.activeSourceIndex = rData2.activeSourceIndex;
                if (w.XePlayerSources && typeof w.XePlayerSources.updateFromResolved === 'function') {
                  w.XePlayerSources.updateFromResolved(localMatch2 || params, finalBuilt);
                }
                return deliverDirectLiveResult(finalBuilt, params, localMatch2 || rData2, callback);
              };
              if (rData2.isDash && flowIsCvattvDash(fbBuilt2.url) && !flowHasTok(fbBuilt2.url)) {
                var normFbDash = flowNormalizeDashUrl(fbBuilt2.url);
                return flowTokenizeDirect(normFbDash).then(function (ft) {
                  if (ft && ft.flowTokenized && ft.url) {
                    fbBuilt2.url = ft.url; fbBuilt2.proxyPath = ft.url; fbBuilt2.directUrl = ft.url; fbBuilt2.flowTokenized = true;
                  }
                  return finishOfflineFb(fbBuilt2);
                }).catch(function () { return finishOfflineFb(fbBuilt2); });
              }
              return finishOfflineFb(fbBuilt2);
            }, params.forceRefresh === true, params && params.sourceIndex, reqAgendaUrl2, fbSrcId);
          }
        }
        callback(err, { returnValue: false, errorText: String(err && err.message || err) });
      });
    } catch (syncErr) {
      console.error('[Tizen Bridge Sync Error]', method, syncErr);
      if (method === 'home') {
        return callback(null, { returnValue: true, root: params.root || 'movies', items: getBundledHome(params.root || 'movies'), fallback: true });
      }
      if (method === 'liveChannels') {
        return callback(null, { returnValue: true, channels: getBundledChannels() });
      }
      if (method === 'liveCategories') {
        return callback(null, { returnValue: true, categories: [{ id: 76182, name: 'Todos' }] });
      }
      callback(syncErr, { returnValue: false, errorText: String(syncErr && syncErr.message || syncErr) });
    }
    return true;
  }

  // Exportar el puente como mock de webOS.service para máxima compatibilidad con el controlador
  w.webOS = w.webOS || {};
  w.webOS.service = {
    request: function (uri, opts) {
      opts = opts || {};
      var method = opts.method;
      var params = opts.parameters;
      serviceCall(method, params, function (err, res) {
        if (err || (res && res.returnValue === false)) {
          if (opts.onFailure) opts.onFailure(err || res);
        } else {
          if (opts.onSuccess) opts.onSuccess(res);
        }
      });
      return { cancel: function () {} };
    }
  };

  w.XuperTizenBridge = {
    call: serviceCall,
    fitResolution: fitResolution,
    clearCaches: function() { clearAllCaches(true); }
  };

})(window, document);
