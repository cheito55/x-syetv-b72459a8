/* X-SyEtv VOD Transport Engine v2.0.23 */
(function (w, d) {
  'use strict';
  var oldHttp = w.CactusDirect && w.CactusDirect.http;
  if (!oldHttp) return;
  var H = 'https://cactus-media.invalid';
  var current = null, movieSequence = 0, cachedSeriesColId = 0;
  var FOUR_MB = 4 * 1024 * 1024;
  function errText(e) { return String(e && (e.message || e.name) || e || 'Error'); }
  function reported(e) { return new Error(errText(e).slice(0,240)); }
  function int(v, fallback) { var n = Number(v); return isFinite(n) && n >= 0 ? n : fallback; }
  function httpRequest(req, array, rangeCheck) {
    if (!req || !/^https?:\/\//i.test(req.url)) return Promise.reject(Error('El proveedor no entregó un destino de video válido.'));
    function browserFetch() {
      var p = (w.XuperRelay && w.XuperRelay.fetchMedia)
        ? w.XuperRelay.fetchMedia(w.fetch, req, 'stream', {redirect:'follow', cache:'no-store'})
        : (function(){
            var wReq = (w.XuperRelay && w.XuperRelay.wrapMediaRequest) ? w.XuperRelay.wrapMediaRequest(req, 'stream') : req;
            return w.fetch(wReq.url, {method:'GET', headers:wReq.headers || {}, redirect:'follow', cache:'no-store'});
          })();
      return p
        .then(function (r) {
          if (w.XuperRelay && w.XuperRelay.syncClockFromHeaders) w.XuperRelay.syncClockFromHeaders(r.headers);
          if (!r.ok && r.status !== 206) {try{if(r.body)r.body.cancel();}catch(_){ }throw w.XuperRelay.mediaError(r.status);}
          if (rangeCheck && r.status === 200) {
            try {if(r.body)r.body.cancel();}catch(_){}
            throw Error('El servidor no acepta solicitudes HTTP Range; no se descargará una película completa.');
          }
          if (!array) return r;
          return r.arrayBuffer();
        }).catch(function(e) {
          if (e instanceof TypeError) throw Error('El navegador Tizen no pudo leer el servidor multimedia. Revisa permisos CORS/HTTP del proveedor.');
          throw e;
        });
    }
    if (array && !rangeCheck && w.XeExoPlayer && w.XeExoPlayer.available && w.XeExoPlayer.available() && typeof w.XeExoPlayer.fetchBinary === 'function') {
      return w.XeExoPlayer.fetchBinary(req).catch(function(nativeErr) {
        var msg = String((nativeErr && nativeErr.message) || nativeErr || '');
        if (/no disponible/i.test(msg)) return browserFetch();
        throw nativeErr;
      });
    }
    return browserFetch();
  }
  function inspectIdxg(buffer, total) {
    var b = new Uint8Array(buffer), v = new DataView(buffer);
    if (b.length < 32 || String.fromCharCode(b[4],b[5],b[6],b[7]) !== 'idxg') throw Error('El índice IDXG no tiene un encabezado válido.');
    var len = b[12], base = 13 + len;
    if (base >= b.length - 12) throw Error('Índice IDXG incompleto.');
    var headerTotal = v.getUint32(base, false) * 4294967296 + v.getUint32(base + 4, false);
    if (!total || total <= 0 || !isFinite(total)) {
      total = (Number.isSafeInteger(headerTotal) && headerTotal > 0) ? headerTotal : 0;
    }
    function offset(pos) { return v.getUint32(pos,false)*4294967296 + v.getUint32(pos+4,false); }
    function point(pos) { return {off:offset(pos),ts:v.getUint32(pos+8,false)}; }
    function scan(pos, max) {
      var lastOff = -1, lastTs = -1, n = 0;
      for (var p=pos;p+12<=b.length && n<max;p+=12) {
        var x=point(p);
        if (!Number.isSafeInteger(x.off) || x.off<lastOff || x.ts<lastTs || (total && x.off>total+8388608)) break;
        lastOff=x.off; lastTs=x.ts; n++;
      }
      return n;
    }
    var best = -1, longest = 0;
    for (var s=base;s<base+256 && s+12<=b.length;s++) {
      var n=scan(s,32);
      if(n>longest){longest=n;best=s;}
    }
    if (best<0 || longest<2) throw Error('No se pudo leer la tabla de segmentos IDXG.');
    var count=scan(best, Math.min(100000,Math.floor((b.length-best)/12)));
    var entries=[];
    for(var j=0;j<count;j++)entries.push(point(best+j*12));
    var chunks=[], prevMs=0;
    for(var k=0;k<entries.length;k++) {
      var e=entries[k], end=k+1<entries.length ? entries[k+1].off : total;
      var duration=Math.max(0.05,(e.ts-prevMs)/1000);
      prevMs=e.ts;
      if(!end || end<=e.off) {
        end=e.off+Math.max(FOUR_MB,k>0 ? (e.off-entries[k-1].off)*2 : FOUR_MB);
      }
      if(end>e.off)chunks.push({start:e.off,end:end-1,length:end-e.off,duration:duration});
    }
    var grouped=[],pending=null;
    chunks.forEach(function(c){
      if(!pending)pending={start:c.start,end:c.end,duration:0};
      pending.end=c.end;pending.duration+=c.duration;
      /* Arranque rápido: el primer bloque se baja y remuxa entero antes del primer cuadro, así que va corto
         (~2,5 s), el segundo ~4 s y el resto ~6 s. Los cortes siempre caen en límites del índice IDXG. */
      var target=grouped.length===0?2.5:(grouped.length===1?4:6);
      if(pending.duration>=target){grouped.push(pending);pending=null;}
    });
    if(pending){if(grouped.length && pending.duration<3){var last=grouped[grouped.length-1];last.end=pending.end;last.duration+=pending.duration;} else grouped.push(pending);}
    if(!grouped.length)throw Error('El índice IDXG no contiene segmentos.');
    return grouped;
  }
  function getSelectedVodResolution() {
    var r = '';
    try {
      r = String(w.__xuperVodRes || localStorage.getItem('xuper_vod_resolution') || 'auto').toLowerCase().trim();
    } catch (_) {
      r = String(w.__xuperVodRes || 'auto').toLowerCase().trim();
    }
    if (r === '480' || r === '480p') return '480';
    if (r === '720' || r === '720p') return '720';
    if (r === '1080' || r === '1080p') return '1080';
    return 'auto';
  }
  function movieResHeight(m) {
    if (!m) return 0;
    var raw = String(m.definition || m.quality || m.resolution || m.name || m.tag || '');
    if (/2160|4k|uhd/i.test(raw)) return 2160;
    if (/1080|fhd|full\s*hd/i.test(raw)) return 1080;
    if (/720|hd/i.test(raw)) return 720;
    if (/480|sd/i.test(raw)) return 480;
    if (/360/i.test(raw)) return 360;
    return 0;
  }
  function movieFrom(meta, targetRes) {
    var variants = [], reqH = parseInt(targetRes, 10) || 0;
    (meta.episodeList || []).forEach(function(ep) {
      (ep.totalMovieList || []).forEach(function(tm) {
        (tm.movieList || []).forEach(function(m) {
          if (m.licenseList && m.licenseList.length) variants.push(m);
        });
      });
    });
    if (!variants.length) throw Error('El proveedor no devolvió variantes de video disponibles para esta película.');
    var compatible = variants.filter(function(m) { return !/h265|hevc/i.test(m.encodeFormat || '') || canPlayHevcMp4(); });
    if (compatible.length) variants = compatible;
    if (reqH) {
      var known = variants.filter(function(m) { return movieResHeight(m) > 0; });
      var below = known.filter(function(m) { return movieResHeight(m) <= reqH; });
      if (below.length) variants = below.sort(function(a,b) { return movieResHeight(b)-movieResHeight(a); });
      else if (known.length) variants = known.sort(function(a,b) { return movieResHeight(a)-movieResHeight(b); });
    } else {
      // Auto: prefer a broadly compatible Full HD-or-lower stream instead of
      // blindly selecting a 4K/high-bitrate variant that some devices cannot start.
      var autoKnown = variants.filter(function(m) { var h=movieResHeight(m); return h>0 && h<=1080; });
      if (autoKnown.length) variants = autoKnown;
      variants.sort(function(a,b) { return movieResHeight(b)-movieResHeight(a); });
    }
    return variants[0];
  }
  function columnOptions(c,item) {
    var isSeries = String(item.type) === '0';
    if (!isSeries) return Promise.resolve({ type: '1', episode: 1 });
    var opts = {
      type: '0',
      episode: Number(item.episode) || 1,
      seriesContentId: item.seriesContentId || item.contentId
    };
    if (cachedSeriesColId) {
      opts.columnId = cachedSeriesColId;
      return Promise.resolve(opts);
    }
    return c.catalog.getRootColumns().then(function(root){
      var children = root && root.childColumnList || [];
      var sCol = children.find(function(col){ return col.code === 'masnew_series' || /series/i.test(col.name); });
      cachedSeriesColId = sCol ? sCol.id : (item.columnId || 76178);
      opts.columnId = cachedSeriesColId;
      return opts;
    }).catch(function(){
      opts.columnId = item.columnId || 76178;
      return opts;
    });
  }
  function canPlayHevcMp4() {
    try {
      var v = d.createElement('video');
      if (!v || typeof v.canPlayType !== 'function') return false;
      var codecs = [
        'video/mp4; codecs="hvc1.1.6.L93.90"',
        'video/mp4; codecs="hev1.1.6.L93.90"',
        'video/mp4; codecs="hvc1"',
        'video/mp4; codecs="hev1"'
      ];
      for (var i = 0; i < codecs.length; i++) {
        var r = v.canPlayType(codecs[i]);
        if (r === 'probably' || r === 'maybe') return true;
      }
    } catch (_) {}
    return false;
  }
  function prepare(item, prepOpts) {
    if(!item||!item.contentId) return Promise.reject(Error('Falta contenido para preparar el video.'));
    prepOpts = prepOpts || {};
    var forceSlb = !!(prepOpts.forceRefresh || item._forceRefresh);
    var preferAlt = !!(prepOpts.preferAlternate || item._preferAlternateCdn);
    var excludeHost = prepOpts.excludeHost || item._excludeSlbHost || '';
    try{if(w.XeTiming)w.XeTiming.begin();}catch(_){}
    function tm(l){try{if(w.XeTiming)w.XeTiming.log('prepare: '+l);}catch(_){}}
    return w.CactusDirect.connect().then(function(c){
      tm('sesión lista');
      var fnSign = w.signO3 || (typeof signO3 === 'function' ? signO3 : null);
      if(!c.stream || typeof fnSign !== 'function') throw Error('Falta el módulo de transporte original.');
      w.signO3 = fnSign;
      if(forceSlb && typeof c.stream.clearSlbCache === 'function') c.stream.clearSlbCache();
      var slbPrefetch = c.stream.getSlbInfo({forceRefresh:forceSlb}).catch(function(){ return null; });
      var vodMetaProm = columnOptions(c,item).then(function(o){return c.stream.startPlayVOD(item.contentId,o);});
      return Promise.all([vodMetaProm, slbPrefetch]).then(function(pair){
        var meta = pair[0], prefetchedSlb = pair[1];
        tm('startPlayVOD + SLB');
        var targetRes=getSelectedVodResolution();
        var m=movieFrom(meta,targetRes);
        var license=(m.licenseList.find(function(e){return e.tag==='free';})||m.licenseList[0]).license;
        var params=c.stream.constructor.parseParams ? c.stream.constructor.parseParams(license) : {};
        var code=params.media_code||m.contentId;
        var container=String(m.videoFormat||'ts').toLowerCase()==='mp4'?'mp4':'ts';
        var encodeFmt=String(m.encodeFormat||'').toLowerCase();
        var subs=w.CactusTracks?w.CactusTracks.collectSelected(meta,m,item):[];
        var sessExtra = {mediaCode:code,license:license,container:container,excludeHost:excludeHost,preferAlternate:preferAlt};
        if(container==='mp4'){
          var mp4SlbProm = prefetchedSlb ? Promise.resolve(prefetchedSlb) : c.stream.getSlbInfo({forceRefresh:forceSlb});
          return mp4SlbProm.then(function(slb){
            var mp4Opts = {mediaCode:code,license:license,container:'mp4',excludeHost:excludeHost,preferAlternate:preferAlt};
            var session=c.stream.createCflSession('vod',mp4Opts,slb);
            var req=session.mediaRequest('bytes=0-');
            if(!req||!req.url) throw Error('El proveedor no devolvió URL para esta variante MP4.');
            var url = w.XuperRelay ? w.XuperRelay.streamUrl(req, c.device) : req.url;
            return {
              container:'mp4', url:url, directUrl:url, transcodeUrl:'', rawUrl:req.url,
              session:session, sessionOpts:mp4Opts,
              encodeFormat:encodeFmt, res:targetRes, subtitles:subs
            };
          });
        }
        function buildAndFetchIdxg(forceFlag) {
          var slbProm = (!forceFlag && prefetchedSlb) ? Promise.resolve(prefetchedSlb) : c.stream.getSlbInfo({forceRefresh:!!(forceFlag || forceSlb)});
          return slbProm.then(function(slb){
            var session=c.stream.createCflSession('vod',sessExtra,slb);
            /* Calentamiento del CDN: la primera petición al archivo de video puede tardar ~10 s en dar cabeceras
               (el CDN aún no lo tiene en caché). Se lanza en paralelo con la descarga del índice IDXG para que
               ambas esperas se solapen y el bloque 0 llegue ya con el archivo caliente. */
            try{
              var warmReq=session.mediaRequest('bytes=0-65535'),tWarm=Date.now();
              if (w.XeExoPlayer && w.XeExoPlayer.available && w.XeExoPlayer.available() && typeof w.XeExoPlayer.warmUrl === 'function' && w.XeExoPlayer.warmUrl(warmReq)) {
                tm('calentando CDN nativo (Java)');
              } else {
                tm('calentando CDN (Range 0-64 KB)');
                httpRequest(warmReq,true,false).then(function(){tm('CDN calentado en '+(Date.now()-tWarm)+' ms');},function(e){tm('calentamiento falló: '+(e&&e.message||e));});
              }
            }catch(e){tm('calentamiento no iniciado: '+(e&&e.message||e));}
            return httpRequest(session.idxgRequest(),true,false).then(function(index){
              tm('índice IDXG');
              var total = null;
              try {
                var b = new Uint8Array(index), v = new DataView(index);
                if (b.length >= 32 && String.fromCharCode(b[4],b[5],b[6],b[7]) === 'idxg') {
                  var base = 13 + b[12];
                  if (base + 8 <= b.length) {
                    var sz = v.getUint32(base, false) * 4294967296 + v.getUint32(base + 4, false);
                    if (Number.isSafeInteger(sz) && sz > 0) total = sz;
                  }
                }
              } catch(_) {}
              var segs=inspectIdxg(index,total);
              var totalDur=0;
              for(var dsi=0;dsi<segs.length;dsi++){totalDur+=Number(segs[dsi].duration||0);}
              return {
                container:'ts',
                segments:segs,
                duration:Math.round(totalDur),
                session:session,
                sessionOpts:sessExtra,
                encodeFormat:encodeFmt,
                transcodeH264:false,
                res:targetRes,
                subtitles:subs
              };
            });
          });
        }
        return buildAndFetchIdxg(false).catch(function(){
          return buildAndFetchIdxg(true);
        });
      });
    });
  }
  function keepScreenOn() {
    try {
      if (w.webapis && w.webapis.appcommon && typeof w.webapis.appcommon.setScreenSaver === 'function') {
        w.webapis.appcommon.setScreenSaver(w.webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_OFF, function(){}, function(){});
      }
    } catch(_) {}
    try {
      if (w.tizen && w.tizen.power && typeof w.tizen.power.request === 'function') {
        w.tizen.power.request('SCREEN', 'SCREEN_NORMAL');
      }
    } catch(_) {}
  }
  function restoreScreenSaver() {
    try {
      if (w.webapis && w.webapis.appcommon && typeof w.webapis.appcommon.setScreenSaver === 'function') {
        w.webapis.appcommon.setScreenSaver(w.webapis.appcommon.AppCommonScreenSaverState.SCREEN_SAVER_ON, function(){}, function(){});
      }
    } catch(_) {}
    try {
      if (w.tizen && w.tizen.power && typeof w.tizen.power.release === 'function') {
        w.tizen.power.release('SCREEN');
      }
    } catch(_) {}
  }
  function playlist(segments) {
    var max=1;
    segments.forEach(function(s){max=Math.max(max,Math.ceil(s.duration));});
    var lines=['#EXTM3U','#EXT-X-VERSION:3','#EXT-X-TARGETDURATION:'+max,'#EXT-X-MEDIA-SEQUENCE:0','#EXT-X-PLAYLIST-TYPE:VOD'];
    segments.forEach(function(s,i){lines.push('#EXTINF:'+s.duration.toFixed(3)+',',H+'/segment/'+i+'.ts');});
    lines.push('#EXT-X-ENDLIST');return lines.join('\n')+'\n';
  }
  // hls.js 1.5.x requires nested timing objects; v1.2 incorrectly provided
  // only the obsolete trequest/tfirst/tload fields. The playlist loader
  // later accesses stats.loading.first and can stall without visible errors.
  function perfNow(){return w.performance && typeof w.performance.now === 'function' ? w.performance.now() : Date.now();}
  function Loader(config) {
    this.config=config;this.aborted=false;this.controller=null;this.context=null;
    this.stats={aborted:false,loaded:0,total:0,retry:0,chunkCount:0,bwEstimate:0,
      loading:{start:0,first:0,end:0},parsing:{start:0,end:0},buffering:{start:0,first:0,end:0}};
  }
  Loader.prototype.destroy=function(){this.abort();};
  Loader.prototype.abort=function(){this.aborted=true;this.stats.aborted=true;if(this.controller)this.controller.abort();};
  Loader.prototype.load=function(context,config,callbacks){
    var self=this,s=current;self.aborted=false;self.context=context;
    self.stats.loading.start=perfNow();
    if(s){s.phase=context && context.type==='manifest' ? 'manifiesto HLS' :
      context && context.type==='level' ? 'lista de segmentos HLS' : 'solicitando fragmento MPEG-TS';
      if(s.status) s.status.textContent='Preparando película: '+s.phase+'…';}
    function okay(data,len) {
      if(self.aborted||!s||current!==s)return;
      self.stats.loading.first=self.stats.loading.end=perfNow();
      self.stats.loaded=self.stats.total=len;self.stats.chunkCount=1;
      if(s){s.phase=context && (context.type==='manifest'||context.type==='level')
        ? 'playlist recibida' : 'fragmento recibido ('+len+' bytes)';
        if(s.status) s.status.textContent='Preparando película: '+s.phase+'…';}
      callbacks.onSuccess({url:context.url,data:data,code:200},self.stats,context,null);
    }
    function bad(e){
      if(self.aborted||!s||current!==s)return;
      var msg=errText(e);s.error=msg;s.phase='Error de lectura multimedia';
      if(s.status)s.status.textContent='Error de video: '+msg;
      callbacks.onError({code:e.status||0,text:msg},context,null,self.stats);
    }
    if(context.url.indexOf(H+'/playlist.m3u8')===0)return okay(s&&s.playlist||'',s?s.playlist.length:0);
    var found=/\/segment\/(\d+)\.ts/.exec(context.url),number=found?Number(found[1]):-1;
    if(number<0 || !s || !s.segments[number]) return bad(Error('Fragmento de video desconocido.'));

    // Renovación proactiva de licencia + SLB antes de expirar (evita cortes ~15-38 min).
    if(s && s.session && typeof s.renewSession === 'function'){
      var nowMs = Date.now();
      var nowSec = nowMs / 1000;
      var expSec = Number(s.session.expired || 0);
      var ageMs = s._sessionStartedAt ? (nowMs - s._sessionStartedAt) : 0;
      if((expSec > 0 && nowSec >= expSec - 180) || (!expSec && ageMs >= 720000) || ageMs >= 900000){
        if(!s._proactiveRenewTs || (nowMs - s._proactiveRenewTs) > 45000){
          s._proactiveRenewTs = nowMs;
          s.renewSession({preferAlternate:false}).catch(function(){});
        }
      }
    }

    var part=s.segments[number];
    self.controller=new AbortController();
    function fetchRawViaRelay(req){
      return (w.XuperRelay&&w.XuperRelay.fetchMedia)
        ? w.XuperRelay.fetchMedia(w.fetch,req,'stream',{signal:self.controller.signal,redirect:'follow',cache:'no-store'})
        : (function(){
            var wReq=(w.XuperRelay&&w.XuperRelay.wrapMediaRequest)?w.XuperRelay.wrapMediaRequest(req,'stream'):req;
            return w.fetch(wReq.url,{headers:wReq.headers,signal:self.controller.signal,redirect:'follow',cache:'no-store'});
          })();
    }
    function fetchTranscoded(req){
      var resArg = (s && s.res) ? s.res : getSelectedVodResolution();
      var tcPath = '/transcode' + (resArg && resArg !== 'auto' ? ('?res=' + encodeURIComponent(resArg)) : '');
      return w.XuperRelay.transcodeRequest(w.fetch, '/transcode-url',{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({url:req.url,headers:req.headers||{},res:resArg||'auto'}),
        signal:self.controller.signal,
        cache:'no-store'
      }).then(function(r){
        if(w.XuperRelay.isExpiredMedia({status:r.status}))return r;
        if(r.ok)return r;
        return fetchRawViaRelay(req).then(function(raw){
          if(w.XuperRelay.isExpiredMedia({status:raw.status}))return raw;
          if(raw.status!==206&&!raw.ok)throw Error('CDN HTTP '+raw.status);
          return raw.arrayBuffer().then(function(buf){
            return w.XuperRelay.transcodeRequest(w.fetch,tcPath,{
              method:'POST',
              headers:{'Content-Type':'application/octet-stream'},
              body:buf,
              signal:self.controller.signal,
              cache:'no-store'
            });
          });
        });
      });
    }
    function tryRenewAndRetry(reason, attempt){
      var nowRenew=Date.now();
      if(typeof s.renewSession!=='function')return false;
      if(s._vodRenewTs&&(nowRenew-s._vodRenewTs)<=15000&&attempt>=2)return false;
      s._vodRenewTs=nowRenew;
      var curHost=s.session&&s.session.host||'';
      console.warn('[xe-vod-engine] '+reason+'. Renovando licencia/SLB...');
      s.renewSession({forceRefresh:true,excludeHost:curHost,preferAlternate:attempt>0}).then(function(){
        if(!self.aborted&&current===s)fetchChunk(attempt+1);
      }).catch(function(err){
        if(!self.aborted&&current===s){
          if(attempt<3){setTimeout(function(){if(!self.aborted&&current===s)fetchChunk(attempt+1);},900);}
          else bad(err);
        }
      });
      return true;
    }
    function fetchChunk(attempt){
      if(self.aborted||current!==s)return;
      var req=s.session.mediaRequest('bytes='+part.start+'-'+part.end);
      var p=s.transcodeH264 ? fetchTranscoded(req) : fetchRawViaRelay(req);
      p
        .then(function(r){
          if(w.XuperRelay&&w.XuperRelay.syncClockFromHeaders)w.XuperRelay.syncClockFromHeaders(r.headers);
          var upHtml=!!(r&&r.headers&&r.headers.get&&r.headers.get('X-Upstream-Html')==='1');
          if(w.XuperRelay.isExpiredMedia({status:r.status,upstreamHtml:upHtml})){
            try{if(r.body)r.body.cancel();}catch(_){}
            if(attempt<4&&tryRenewAndRetry('CDN HTTP '+r.status+(upHtml?' (HTML)':''),attempt))return;
            return bad(w.XuperRelay.mediaError(r.status));
          }
          if(s.transcodeH264 ? !r.ok : r.status!==206)throw w.XuperRelay.mediaError(r.status);
          return r.arrayBuffer().then(function(data){okay(data,data.byteLength);});
        })
        .catch(function(e){
          if(self.aborted)return;
          if(w.XuperRelay&&w.XuperRelay.isExpiredMedia(e)){
            if(attempt<4&&tryRenewAndRetry('CDN rechazó/devolvió HTML',attempt))return;
            return bad(e);
          }
          if(attempt<4){
            if(attempt>=2&&tryRenewAndRetry('Fallo de red en segmento ('+(e&&e.message||e)+')',attempt))return;
            setTimeout(function(){if(!self.aborted)fetchChunk(attempt+1);},700*(attempt+1));
            return;
          }
          bad(e instanceof TypeError?Error('El CDN impide consultar fragmentos desde Tizen (red/CORS).'):e);
        });
    }
    fetchChunk(0);
  };
  function clearUnmutePrompt(){
    var ub=d.getElementById('xuper-unmute-btn');
    if(ub&&ub.parentNode)ub.parentNode.removeChild(ub);
  }
  function showUnmutePrompt(video,panel){
    clearUnmutePrompt();
    if(!panel||!video||!video.muted)return;
    var ub=d.createElement('button');
    ub.id='xuper-unmute-btn';
    ub.className='xuper-unmute-btn';
    ub.type='button';
    ub.textContent='🔇 Audio silenciado · Toca o presiona OK para activar sonido';
    ub.onclick=function(ev){
      if(ev&&ev.stopPropagation)ev.stopPropagation();
      try{video.muted=false;video.volume=1;}catch(_){}
      clearUnmutePrompt();
    };
    panel.appendChild(ub);
  }
  function stop(preserveGenerated) {
    restoreScreenSaver();
    clearUnmutePrompt();
    var hEl=d.getElementById('cactus-vod-hint');if(hEl&&hEl.parentNode)hEl.parentNode.removeChild(hEl);
    var spEl=d.getElementById('screen-player')||d.getElementById('player');
    if(spEl)spEl.classList.remove('cactus-browser-vod');
    d.documentElement.classList.remove('modal-open');
    if(w.CactusHEVC && w.CactusHEVC.stop) w.CactusHEVC.stop(preserveGenerated);
    if(!current)return;
    var s=current;s.stopped=true;if(s._startTimer){clearTimeout(s._startTimer);s._startTimer=null;}if(w.CactusProgress)w.CactusProgress.suspend();current=null;
    var keepGen=preserveGenerated&&s.video&&s.video._captions&&Array.isArray(s.video._captions.tracks)&&s.video._captions.tracks.some(function(t){return t&&t.generated;});
    try{w.XuperRelay.destroyHls(s.video);s.hls=null;if(s.video._captions&&!keepGen){s.video._captions.destroy();s.video._captions=null;}}catch(_){}
    d.removeEventListener('keydown',s.onKey,false);
    try{s.video.pause();s.video.removeAttribute('src');s.video.load();}catch(_){}
    if(s.panel){s.panel.classList.remove('cactus-browser-vod');}
    if(s.status)s.status.textContent='';
  }
  function start(player,info) {
    stop(true);
    if (player.transcodeH264 && !w.XuperRelay.transcodeBase()) return Promise.reject(Error('Este navegador no admite HEVC y no hay un servicio de conversión configurado.'));
    keepScreenOn();
    if(!w.Hls||!w.Hls.isSupported())return Promise.reject(Error('MSE/Hls.js no está disponible en este televisor.'));
    var video=d.getElementById('player-video')||d.getElementById('video'),panel=d.getElementById('screen-player')||d.getElementById('player'),title=d.getElementById('vod-infobar-title')||d.getElementById('player-title');
    if(!video||!panel)return Promise.reject(Error('No se encontró el reproductor de Cactus TV.'));
    if(title)title.textContent=info&&info.title||'Cactus TV';
    var isMini = panel.classList.contains('is-mini') || (typeof ke !== 'undefined' && ke.screen === 'detail');
    if (!isMini) {
      panel.classList.remove('is-mini');
      d.documentElement.classList.add('modal-open');
    } else {
      panel.classList.add('is-mini');
      d.documentElement.classList.remove('modal-open');
    }
    panel.classList.add('cactus-browser-vod');
    if(w.CactusTracks)w.CactusTracks.attach(video,info&&info.subtitles||player.subtitles||[],function(message){var note=d.getElementById('player-note');if(note){note.textContent=message;note.hidden=!message;}},info&&info.subtitleLanguage);
    var style=d.getElementById('cactus-vod-browser-style');
    if(!style){style=d.createElement('style');style.id='cactus-vod-browser-style';
      style.textContent='#screen-player:not(.is-mini).cactus-browser-vod #player-video:not(.aspect-cover):not(.aspect-contain):not(.aspect-16-9):not(.aspect-4-3),#player:not(.is-mini).cactus-browser-vod #video:not(.aspect-cover):not(.aspect-contain):not(.aspect-16-9):not(.aspect-4-3){display:block!important;position:absolute;top:0;left:0;width:100%;height:100%;z-index:5;background:#000;object-fit:contain}'+
        'html:not(.xe-mobile) #screen-player.is-mini.cactus-browser-vod #player-video{display:block!important;position:absolute;top:0;left:0;width:765px!important;height:430px!important;z-index:5;background:#000;object-fit:contain}'+
        'html.xe-mobile #screen-player.is-mini.cactus-browser-vod #player-video{display:block!important;position:relative;top:0;left:0;width:100%!important;height:100%!important;z-index:5;background:#000;object-fit:contain}'+
        '#screen-player.is-mini #cactus-vod-hint{display:none!important}'+
        '#player.cactus-browser-vod #player-ui{display:none!important}'+
        '#cactus-vod-hint{position:absolute;bottom:198px;left:50%;transform:translateX(-50%);z-index:31;color:white;font:20px Arial;background:rgba(4,18,32,.85);padding:10px 18px;border-radius:9px;pointer-events:none;white-space:nowrap}'+
        'html.xe-mobile #cactus-vod-hint{bottom:122px;font-size:12px;padding:6px 12px;max-width:90vw;overflow:hidden;text-overflow:ellipsis}';d.head.appendChild(style);}
    var hint=d.getElementById('cactus-vod-hint');
    if(!hint){hint=d.createElement('div');hint.id='cactus-vod-hint';panel.appendChild(hint);}
    hint.textContent='Preparando película… · OK: pausa · ←/→: ±10 s · Atrás: salir';
    var state={
      video:video,
      panel:panel,
      segments:player.segments,
      session:player.session,
      sessionOpts:player.sessionOpts,
      transcodeH264:!!(player&&player.transcodeH264),
      res:(player&&player.res)||getSelectedVodResolution(),
      playlist:playlist(player.segments),
      hls:null,
      status:hint,
      error:'',
      phase:'iniciando Hls.js',
      onKey:null,
      _renewing:null,
      _sessionStartedAt:Date.now()
    };
    state.renewSession=function(renewOpts){
      if(state._renewing)return state._renewing;
      renewOpts=renewOpts||{};
      console.log('[xe-vod-engine] Renovando sesión CDN/SLB...');
      var curHost=state.session&&state.session.host||'';
      var itemRef=player.item||state.item||null;
      var run=(itemRef ? prepare(itemRef,{forceRefresh:true,excludeHost:renewOpts.excludeHost||curHost,preferAlternate:!!renewOpts.preferAlternate}).then(function(fresh){
        if(current!==state)throw Error('Reproducción cancelada.');
        if(fresh.container!=='ts')throw Error('El proveedor cambió el formato del vídeo.');
        state.session=fresh.session;state.sessionOpts=fresh.sessionOpts;
        state._sessionStartedAt=Date.now();
        if(fresh.segments&&fresh.segments.length){state.segments=fresh.segments;state.playlist=playlist(fresh.segments);}
        if(player){player.session=fresh.session;player.sessionOpts=fresh.sessionOpts;}
        return fresh.session;
      }) : w.CactusDirect.connect().then(function(c){
        if(c.stream&&typeof c.stream.clearSlbCache==='function')c.stream.clearSlbCache();
        return c.stream.getSlbInfo({forceRefresh:true}).then(function(newSlb){
          var opts=Object.assign({},state.sessionOpts||{},{excludeHost:renewOpts.excludeHost||curHost,preferAlternate:!!renewOpts.preferAlternate});
          var newSession=c.stream.createCflSession('vod',opts,newSlb);
          state.session=newSession;
          state._sessionStartedAt=Date.now();
          if(player)player.session=newSession;
          console.log('[xe-vod-engine] Sesión CDN/SLB renovada con éxito. Expira:', newSession.expired);
          return newSession;
        });
      }));
      state._renewing=run.then(function(session){state._renewing=null;return session;}).catch(function(err){
        state._renewing=null;
        console.warn('[xe-vod-engine] Falló renovación de sesión CDN/SLB:', err);
        throw err;
      });
      return state._renewing;
    };
    current=state;
    state.onKey=function(ev){if(current!==state)return;
      var p=d.getElementById('screen-player')||d.getElementById('player');
      if(p&&p.classList.contains('is-mini'))return;
      var k=ev.keyCode||ev.which;
      if(k===10009||k===461||k===27||k===8){return;}
      if(k===13||k===415||k===19){if(video.paused)video.play().catch(function(){});else video.pause();return;}
      if(k===37||k===39){try{video.currentTime=Math.max(0,Math.min(isFinite(video.duration)?video.duration:1e10,video.currentTime+(k===37?-10:10)));}catch(_){}return;}
    };
    d.addEventListener('keydown',state.onKey,false);
    return new Promise(function(resolve,reject){
      var finished=false,timeout=setTimeout(function(){if(state.stopped||current!==state){finished=true;state._startTimer=null;reject(Error('Reproducción cancelada.'));return;}fail(Error('El video no inició en '+(state.transcodeH264?45:25)+' segundos. Última etapa: '+state.phase+'. '+(state.error||'')));},state.transcodeH264?45000:25000);
      state._startTimer=timeout;
      function fail(e){if(finished)return;finished=true;clearTimeout(timeout);if(state._startTimer===timeout)state._startTimer=null;if(state.stopped||current!==state){reject(Error('Reproducción cancelada.'));return;}stop();reject(reported(e));}
      function playbackFailed(e){
        if(state.stopped||current!==state)return;
        if(!finished)return fail(e);
        stop();if(w.__onStreamError)w.__onStreamError(errText(e));
      }
      function success(){if(finished||state.stopped||current!==state)return;if(w.CactusProgress)w.CactusProgress.ready();if(w.__onStreamPlaying)try{w.__onStreamPlaying();}catch(_){}finished=true;clearTimeout(timeout);if(state._startTimer===timeout)state._startTimer=null;hint.textContent='OK: pausa · ←/→: ±10 s · Atrás: salir';setTimeout(function(){if(hint&&hint.parentNode)hint.parentNode.removeChild(hint);},4000);resolve(true);}
      function safePlay(){
        if(state.stopped||current!==state)return;
        try{video.muted=false;video.volume=1;}catch(_){}
        var p=video.play();
        if(p&&typeof p.catch==='function'){
          return p.catch(function(err){
            if(finished||current!==state)return;
            console.warn('[xe-vod-engine] Autoplay con sonido bloqueado, iniciando silenciado:', err&&err.message||err);
            try{video.muted=true;}catch(_){}
            showUnmutePrompt(video,panel);
            return video.play().catch(function(err2){
              if(!finished&&current===state)fail(err2);
            });
          });
        }
      }
      var hls=new w.Hls({loader:Loader,startPosition:info&&Number(info.resume)>0?Number(info.resume):-1,backBufferLength:30,maxBufferLength:50,maxMaxBufferLength:90,maxBufferSize:90000000,startFragPrefetch:true,maxBufferHole:0.5,nudgeMaxRetry:8,fragLoadingTimeOut:state.transcodeH264?40000:20000,fragLoadingMaxRetry:5,fragLoadingRetryDelay:600,fragLoadingMaxRetryTimeout:12000,levelLoadingMaxRetry:4,enableWorker:false,lowLatencyMode:false});
      state.hls=hls;w.XuperRelay.attachHls(video,hls);
      var triedTranscodeFallback=false;
      if(w.Hls.Events.AUDIO_TRACKS_UPDATED)hls.on(w.Hls.Events.AUDIO_TRACKS_UPDATED,function(){
        if(hls.__xeManualAudio!=null){hls.audioTrack=hls.__xeManualAudio;return;}var choice=w.CactusTracks?w.CactusTracks.preferredIndex(hls.audioTracks||[],info&&info.audioLanguage):-1;if(choice>=0)hls.audioTrack=choice;
      });
      hls.on(w.Hls.Events.ERROR,function(ev,e){
        var det=e&&e.details||'';
        state.phase='error Hls.js: '+(det||e&&e.type||'no especificado');
        if(e&&e.error&&e.error.message)state.error=String(e.error.message).slice(0,130);
        if(w.XuperRelay.transcodeBase()&&!state.transcodeH264&&!triedTranscodeFallback&&typeof w!=='undefined'&&w.location&&/^https?:$/i.test(w.location.protocol)&&(/bufferAddCodecError|fragParsingError|bufferAppendError/i.test(det)||(e&&e.fatal&&e.type===w.Hls.ErrorTypes.MEDIA_ERROR))){
          triedTranscodeFallback=true;
          w.__browserNoHevcMse=true;
          player.transcodeH264=true;
          state.transcodeH264=true;
          console.warn('[xe-vod-engine] MSE rechazó códec ('+det+'), reintentando con adaptador H.264...');
          try{hls.stopLoad();hls.loadSource(H+'/playlist.m3u8');}catch(_){}
          return;
        }
        w.XuperRelay.recoverHls(state,hls,e,state.renewSession,function(err){state._hlsFatal=true;playbackFailed(err);});
      });
      hls.on(w.Hls.Events.MANIFEST_LOADING,function(){state.phase='cargando manifiesto';});
      hls.on(w.Hls.Events.MANIFEST_PARSED,function(){state.phase='manifiesto procesado; iniciando video';});
      hls.on(w.Hls.Events.FRAG_LOADING,function(){state.phase='solicitando primer fragmento';});
      hls.on(w.Hls.Events.FRAG_LOADED,function(){state.phase='fragmento recibido por Hls.js';});
      hls.on(w.Hls.Events.FRAG_PARSED,function(){state.phase='fragmento MPEG-TS interpretado';});
      hls.on(w.Hls.Events.FRAG_BUFFERED,function(){state.phase='primer fragmento incorporado a MSE';if(video.paused&&!finished)safePlay();});
      video.addEventListener('playing',function(){if(current===state)success();},{once:true});
      video.addEventListener('error',function(){if(current===state&&!finished&&(!state.hls||state._hlsFatal))fail(Error('El decodificador rechazó el video (HTMLMediaElement error).'));});
      video.addEventListener('ended',function(){
        if(current===state&&w.CactusPlaybackActions&&typeof w.CactusPlaybackActions.completed==='function'){
          try{w.CactusPlaybackActions.completed();}catch(_){}
        }
      });
      video.addEventListener('timeupdate',function(){
        if(current===state&&w.__xuperUpdateProgress){
          try{w.__xuperUpdateProgress(video.currentTime,video.duration);}catch(e){}
        }
      });
      hls.on(w.Hls.Events.MEDIA_ATTACHED,function(){hls.loadSource(H+'/playlist.m3u8');});
      hls.attachMedia(video);
      hls.on(w.Hls.Events.MANIFEST_PARSED,function(){
        var resumeSec=Number(info&&(info.startTime||info.resume)||player&&(player.startTime||player.resume)||0);
        if(resumeSec>2&&Math.abs(video.currentTime-resumeSec)>3){try{video.currentTime=resumeSec;}catch(e){}}
        safePlay();
      });
    });
  }
  var pendingStart=false;
  w.CactusVODBrowser={prepare:prepare,start:function(player,info){pendingStart=true;if(player&&!player.renewSession){player.renewSession=function(rOpts){rOpts=rOpts||{};var curH=player.session&&player.session.host||'';var it=player.item||null;if(it){return prepare(it,{forceRefresh:true,excludeHost:rOpts.excludeHost||curH,preferAlternate:!!rOpts.preferAlternate}).then(function(fresh){if(fresh.session){player.session=fresh.session;player.sessionOpts=fresh.sessionOpts;}return fresh.session;});}return w.CactusDirect.connect().then(function(c){if(c.stream&&typeof c.stream.clearSlbCache==='function')c.stream.clearSlbCache();return c.stream.getSlbInfo({forceRefresh:true}).then(function(slb){var o=Object.assign({},player.sessionOpts||{},{excludeHost:rOpts.excludeHost||curH,preferAlternate:!!rOpts.preferAlternate});var ns=c.stream.createCflSession('vod',o,slb);player.session=ns;return ns;});});};}if(w.XeExoPlayer&&w.XeExoPlayer.available&&w.XeExoPlayer.available()&&!w.__xeExoVodDisabled){var exoP;try{exoP=w.XeExoPlayer.startVod(player,info);}catch(exoErr){exoP=Promise.reject(exoErr);}if(exoP&&typeof exoP.then==='function'){return new Promise(function(resolve,reject){var settled=false,exoTimer=null;function exoFallback(err){if(settled)return;settled=true;if(exoTimer){clearTimeout(exoTimer);exoTimer=null;}var msg=String(err&&err.message||err||'');if(/cancelad/i.test(msg)){pendingStart=false;reject(err);return;}if(/sin imagen|decod|codec|mediacodec|renderer/i.test(msg)){w.__xeExoVodDisabled=true;}w.__xeExoVodLastError=msg;try{localStorage.setItem('xeExoVodLastError',msg+' | '+new Date().toISOString());}catch(_){}try{console.warn('[ExoPlayer VOD] falló, uso el reproductor clásico:',msg);}catch(_){}try{if(w.XeTiming)w.XeTiming.log('exo vod falló -> motor clásico: '+msg);}catch(_){}try{if(w.__xeSetPlayerStatusText)w.__xeSetPlayerStatusText('ExoPlayer falló ('+msg.slice(0,80)+'). Usando reproductor clásico…');}catch(_){}try{w.XeExoPlayer.stop();}catch(_){}var p2;try{p2=w.CactusHEVC ? w.CactusHEVC.start(player,info,start) : start(player,info);}catch(e2){pendingStart=false;reject(e2);return;}if(p2&&typeof p2.then==='function'){p2.then(function(v){pendingStart=false;resolve(v);},function(e3){pendingStart=false;reject(e3);});}else{pendingStart=false;resolve(p2);}}exoTimer=setTimeout(function(){exoFallback(new Error('ExoPlayer no arrancó en 24 s'));},24000);exoP.then(function(v){if(settled)return;settled=true;if(exoTimer){clearTimeout(exoTimer);exoTimer=null;}pendingStart=false;resolve(v);},exoFallback);});}else{pendingStart=false;}return exoP;}var p=w.CactusHEVC ? w.CactusHEVC.start(player,info,start) : start(player,info);if(p&&typeof p.then==='function'){p.then(function(){pendingStart=false;},function(){pendingStart=false;});}else{pendingStart=false;}return p;},stop:function(){pendingStart=false;if(w.XeExoPlayer&&w.XeExoPlayer.isActive&&w.XeExoPlayer.isActive()){try{w.XeExoPlayer.stop();}catch(_){}}return stop();},isActive:function(){return !!current||!!pendingStart||!!(w.CactusHEVC&&w.CactusHEVC.isActive&&w.CactusHEVC.isActive())||!!(w.XeExoPlayer&&w.XeExoPlayer.isActive&&w.XeExoPlayer.isActive());},idxg:inspectIdxg,version:'1.2.6'};
  // Replace only play: preserve all other catalog requests, favorites and sessions.
  w.CactusDirect.http=function(method,args){
    if(method!=='play')return oldHttp(method,args);
    args=Array.isArray(args)?args:[];
    var item=args[0];
    if(!item || (item.liveAddressList&&item.liveAddressList.length))return oldHttp(method,args);
    return prepare(item).then(function(data){
      if(data.container==='mp4'){
        var rawReqHeaders=(data.session&&typeof data.session.mediaRequest==='function')?(data.session.mediaRequest('bytes=0-').headers||{}):{};
        return {ok:true,json:function(){return Promise.resolve({data:{engine:'cactus-vod-mp4',kind:'vod',container:'mp4',url:data.url,directUrl:data.directUrl||data.url,transcodeUrl:data.transcodeUrl||'',rawUrl:data.rawUrl||'',rawHeaders:rawReqHeaders,session:data.session,sessionOpts:data.sessionOpts,encodeFormat:data.encodeFormat||'',res:data.res||'auto',subtitles:data.subtitles}});}};
      }
      return {ok:true,json:function(){return Promise.resolve({data:{engine:'cactus-vod-ts',kind:'vod',url:'',item:item,segments:data.segments,duration:data.duration||0,session:data.session,sessionOpts:data.sessionOpts,encodeFormat:data.encodeFormat||'',transcodeH264:!!(data.transcodeH264||item._preferH264),res:data.res||'auto',subtitles:data.subtitles}});}};
    },function(e){return {ok:false,json:function(){return Promise.resolve({error:errText(e).slice(0,240)});}};});
  };
})(window,document);
