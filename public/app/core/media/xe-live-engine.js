/* X-SyEtv Live Transport Engine v2.0.26 */
(function(w,d){'use strict';
  var direct=w.CactusDirect, av=w.CactusAVPlay;
  if(!direct || !av || !direct.connect) return;
  var oldHttp=direct.http, oldStart=av.start, oldStop=av.stop;
  var MEDIA='https://cactus-live.invalid', playing=null, pending=null, ticket=0, statusId='cactus-live-status';
  var MS=w.MediaSource||w.WebKitMediaSource;
  function errorMessage(e){return String(e&&e.message||e||'Error de TV en vivo').slice(0,240);}
  function isLive(i){return !!(i&&Array.isArray(i.liveAddressList)&&i.liveAddressList.length);}
  function request(req,type,signal,maxRetries){
    if(!req||!/^https?:\/\//i.test(req.url||''))return Promise.reject(Error('El proveedor no devolvió una dirección multimedia válida.'));
    var retries=typeof maxRetries==='number'?maxRetries:3,attempt=0;
    function exec(){
      var p=(w.XuperRelay&&w.XuperRelay.fetchMedia)
        ? w.XuperRelay.fetchMedia(fetch,req,'stream',{signal:signal||undefined,cache:'no-store',redirect:'follow'})
        : (function(){
            var wReq=(w.XuperRelay&&w.XuperRelay.wrapMediaRequest)?w.XuperRelay.wrapMediaRequest(req,'stream'):req;
            return fetch(wReq.url,{method:'GET',headers:wReq.headers||{},signal:signal||undefined,cache:'no-store',redirect:'follow'});
          })();
      return p.then(function(r){
        if(w.XuperRelay&&w.XuperRelay.syncClockFromHeaders)w.XuperRelay.syncClockFromHeaders(r.headers);
        if(!r.ok){
          if(attempt<retries&&(r.status>=500||r.status===429||r.status===404)){
            attempt++;
            var delay=Math.min(1000,Math.round(200*Math.pow(1.5,attempt)));
            return new Promise(function(resolve){setTimeout(resolve,delay);}).then(exec);
          }
          throw w.XuperRelay.mediaError(r.status);
        }
        return type==='arraybuffer'?r.arrayBuffer():r.text();
      }).catch(function(e){
        if(e&&e.name==='AbortError')throw e;
        if(w.XuperRelay.isExpiredMedia(e))throw e;
        if(attempt<retries){
          attempt++;
          var delay=Math.min(1000,Math.round(200*Math.pow(1.5,attempt)));
          return new Promise(function(resolve){setTimeout(resolve,delay);}).then(exec);
        }
        if(e instanceof TypeError)throw Error('Tizen no puede acceder al servidor multimedia: red, HTTP o permisos CORS del proveedor.');
        throw e;
      });
    }
    return exec();
  }
  function resolveUrl(ref,base){
    ref=String(ref||'').trim();
    if(/^https?:\/\//i.test(ref))return ref;
    try{var u=new URL(ref,base);if(/^https?:$/.test(u.protocol))return u.href;}catch(_){}
    var m=/^(https?:\/\/[^\/]+)(\/[^?#]*)?/.exec(String(base||''));
    if(!m)throw Error('Manifest HLS con URL de segmento inválida.');
    var origin=m[1],path=m[2]||'/';
    if(ref.charAt(0)==='/')return origin+ref;
    var dir=path.slice(0,path.lastIndexOf('/')+1);
    return origin+dir+ref;
  }
  function transcodeSegRequest(req,signal){
    return w.XuperRelay.transcodeRequest(fetch,'/transcode-url',{
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body:JSON.stringify({url:req.url,headers:req.headers||{}}),
      signal:signal||undefined,
      cache:'no-store'
    }).then(function(r){
      if(w.XuperRelay.isExpiredMedia({status:r.status}))throw w.XuperRelay.mediaError(r.status);
      if(r.ok)return r.arrayBuffer();
      return request(req,'arraybuffer',signal,2).then(function(buf){
        return w.XuperRelay.transcodeRequest(fetch,'/transcode',{
          method:'POST',
          headers:{'Content-Type':'application/octet-stream'},
          body:buf,
          signal:signal||undefined,
          cache:'no-store'
        }).then(function(tr){
          if(!tr.ok)throw Error('Error transcodificando segmento en vivo (HTTP '+tr.status+').');
          return tr.arrayBuffer();
        });
      });
    });
  }
  function prefetchLiveSegments(s,startSeq,count){
    if(!s||s.stopped||!s.map||!s.session)return;
    var targetCount=count||6,current=startSeq||0,queued=0;
    var keys=Object.keys(s.map).map(Number).sort(function(a,b){return a-b;});
    s.segCache=s.segCache||Object.create(null);
    s.segOrder=s.segOrder||[];
    for(var i=0;i<keys.length;i++){
      var seq=keys[i];
      if(seq>=current&&!s.segCache[seq]){
        (function(seqNo){
          var url=s.map[seqNo];if(!url)return;
          var reqObj=s.session.segmentRequest(url);
          var segProm=s.transcodeToH264?transcodeSegRequest(reqObj,s.abort.signal):request(reqObj,'arraybuffer',s.abort.signal,3);
          s.segCache[seqNo]=segProm.then(function(buf){
            s.segCache[seqNo]=buf;return buf;
          }).catch(function(err){
            delete s.segCache[seqNo];throw err;
          });
          s.segOrder.push(seqNo);
        })(seq);
        queued++;
        if(queued>=targetCount)break;
      }
    }
    while(s.segOrder.length>24){
      var oldest=s.segOrder.shift();
      if(oldest<current-2){delete s.segCache[oldest];}
    }
  }
  function mediaManifest(s,txt,base,skipPrefetch){
    // Keep fMP4 maps, keys and byte ranges intact for hls.js. Its parser owns
    // the offsets and resolves every child URL from the original manifest URL.
    if(/#EXT-X-(MAP|KEY|SESSION-KEY|BYTERANGE)\s*:/i.test(txt)){
      s.passthrough=true;s.sourceUrl=base;s.sourceManifest=txt;
      return {passthrough:true,playlist:txt};
    }
    var lines=txt.replace(/\r/g,'').split('\n'), master=null, rawChunks=[], duration=4, headDur=4, live=true, disc=false;
    for(var j=0;j<lines.length;j++){
      var line=lines[j].trim();if(!line)continue;
      if(line.indexOf('#EXT-X-STREAM-INF:')===0){for(var k=j+1;k<lines.length;k++)if(lines[k].trim()&&!/^#/.test(lines[k].trim())){master=resolveUrl(lines[k].trim(),base);break;}break;}
      if(line.indexOf('#EXT-X-TARGETDURATION:')===0)headDur=Math.max(2,Number(line.split(':')[1])||4);
      else if(line.indexOf('#EXTINF:')===0)duration=Math.max(.2,Number(line.substring(8).split(',')[0])||4);
      else if(line==='#EXT-X-ENDLIST')live=false;
      else if(line==='#EXT-X-DISCONTINUITY')disc=true;
      else if(line.indexOf('#EXT-X-BYTERANGE')===0)throw Error('Los segmentos BYTERANGE aún no son compatibles con TV en vivo.');
      else if(line.charAt(0)!=='#'){
        rawChunks.push({uri:resolveUrl(line,base),duration:duration,discontinuity:disc});
        disc=false;duration=headDur;
      }
    }
    if(master)return {variant:master};
    if(!/^#EXTM3U/.test(txt)||!rawChunks.length)throw Error('El CDN no devolvió una lista HLS válida de segmentos.');

    // Asignación de secuencias estrictamente monotónicas e inmunes a saltos de CDN
    s.uriToSeq = s.uriToSeq || Object.create(null);
    var knownIdx = -1;
    for (var m = 0; m < rawChunks.length; m++) {
      if (typeof s.uriToSeq[rawChunks[m].uri] === 'number') {
        knownIdx = m;
        break;
      }
    }
    if (knownIdx !== -1) {
      var baseSeq = s.uriToSeq[rawChunks[knownIdx].uri];
      for (var b = knownIdx; b >= 0; b--) {
        var prevSeq = baseSeq - (knownIdx - b);
        s.uriToSeq[rawChunks[b].uri] = prevSeq;
        rawChunks[b].seq = prevSeq;
      }
      for (var f = knownIdx + 1; f < rawChunks.length; f++) {
        var nextSeqVal = baseSeq + (f - knownIdx);
        s.uriToSeq[rawChunks[f].uri] = nextSeqVal;
        rawChunks[f].seq = nextSeqVal;
        if (typeof s.nextSeq !== 'number' || nextSeqVal >= s.nextSeq) s.nextSeq = nextSeqVal + 1;
      }
    } else {
      if (typeof s.nextSeq !== 'number') s.nextSeq = 1000;
      for (var n = 0; n < rawChunks.length; n++) {
        var freshSeq = s.nextSeq++;
        s.uriToSeq[rawChunks[n].uri] = freshSeq;
        rawChunks[n].seq = freshSeq;
      }
    }
    var chunks = rawChunks;
    var sequence = chunks[0].seq;
    var output=['#EXTM3U','#EXT-X-VERSION:3','#EXT-X-TARGETDURATION:'+Math.ceil(headDur),'#EXT-X-MEDIA-SEQUENCE:'+sequence];
    for(var i=0;i<chunks.length;i++){
      var chunk=chunks[i];s.map[chunk.seq]=chunk.uri;
      if(chunk.discontinuity)output.push('#EXT-X-DISCONTINUITY');
      output.push('#EXTINF:'+chunk.duration.toFixed(3)+',');output.push(MEDIA+'/seg/'+chunk.seq+'.ts');
    }
    if(!live)output.push('#EXT-X-ENDLIST');
    // Don't keep thousands of obsolete segment URLs in TV memory.
    var keys=Object.keys(s.map);if(keys.length>320){keys.sort(function(a,b){return Number(a)-Number(b)});for(var z=0;z<keys.length-260;z++)delete s.map[keys[z]];}
    var uKeys=Object.keys(s.uriToSeq);if(uKeys.length>250){for(var u=0;u<uKeys.length-150;u++)delete s.uriToSeq[uKeys[u]];}
    if(!skipPrefetch&&chunks.length>0){
      var pfStart=chunks[Math.max(0,chunks.length-4)].seq;
      prefetchLiveSegments(s,pfStart,s.transcodeToH264?2:4);
    }
    return {playlist:output.join('\n')+'\n',chunks:chunks,target:headDur,live:live};
  }
  function refresh(s,skipPrefetch){
    var req=s.session.manifestRequest();return request(req,'text',s.abort.signal).then(function(text){
      if(s.tr)s.tr('M3U8:' + text.slice(0, 150).replace(/\r?\n/g, ' '));
      var data=mediaManifest(s,text,req.url,skipPrefetch);
      if(data.variant){
        var v=data.variant;
        // Provider authorizes both the main manifest and its official variant URI.
        return request(s.session.segmentRequest(v),'text',s.abort.signal).then(function(t){
          if(s.tr)s.tr('VM3U8:' + t.slice(0, 150).replace(/\r?\n/g, ' '));
          var p=mediaManifest(s,t,v,skipPrefetch);if(p.variant)throw Error('Manifest HLS anidado no compatible.');
          if((skipPrefetch||s._captureInitial)&&!p.passthrough){s._captureInitial=false;s._initialPlaylist={data:p,ts:Date.now()};}
          return p;
        });
      }
      if((skipPrefetch||s._captureInitial)&&!data.passthrough){s._captureInitial=false;s._initialPlaylist={data:data,ts:Date.now()};}
      return data;
    });
  }
  function getSegment(s,n,skipPrefetch){
    var url=s.map[n];if(!url)return Promise.reject(Error('El fragmento '+n+' ya salió de la ventana de emisión.'));
    if(!skipPrefetch)prefetchLiveSegments(s,n+1,s.transcodeToH264?2:4);
    if(s.segCache&&s.segCache[n]){
      var c=s.segCache[n];
      if(c instanceof ArrayBuffer)return Promise.resolve(c);
      if(c&&typeof c.then==='function')return c;
    }
    var reqObj=s.session.segmentRequest(url);
    var prom=(s.transcodeToH264?transcodeSegRequest(reqObj,s.abort.signal):request(reqObj,'arraybuffer',s.abort.signal,4)).catch(function(err){
      if(w.XuperRelay.isExpiredMedia(err)){
        return refreshWithSelfHeal(s).then(function(){
          var nextReq=s.session.segmentRequest(s.map[n]||url);
          return s.transcodeToH264?transcodeSegRequest(nextReq,s.abort.signal):request(nextReq,'arraybuffer',s.abort.signal,3);
        });
      }
      throw err;
    });
    s.segCache=s.segCache||Object.create(null);
    s.segOrder=s.segOrder||[];
    s.segCache[n]=prom;
    if(s.segOrder.indexOf(n)===-1)s.segOrder.push(n);
    return prom;
  }
  function stats(){return{aborted:false,loaded:0,total:0,retry:0,chunkCount:0,bwEstimate:0,
    loading:{start:0,first:0,end:0},parsing:{start:0,end:0},buffering:{start:0,first:0,end:0}};}
  function now(){return w.performance&&w.performance.now?w.performance.now():Date.now();}
  function LiveLoader(){this.stats=stats();this.aborted=false;this.controller=null;}
  LiveLoader.prototype.destroy=function(){this.abort();};
  LiveLoader.prototype.abort=function(){this.aborted=true;if(this.controller)this.controller.abort();};
  LiveLoader.prototype.load=function(context,cfg,cb){
    var self=this,s=playing,url=String(context.url||''),seq=/\/seg\/(\d+)\.ts/.exec(url);
    self.stats.loading.start=now();
    if(s&&s.passthrough){
      if(url===MEDIA+'/playlist.m3u8'){
        self.stats.loading.first=self.stats.loading.end=now();
        self.stats.loaded=self.stats.total=s.sourceManifest.length;
        cb.onSuccess({url:s.sourceUrl,data:s.sourceManifest,code:200},self.stats,context,null);return;
      }
      self.controller=new AbortController();
      function loadReal(renewed){
        if(self.aborted||playing!==s)return;
        var req=s.session.segmentRequest(url);
        req.headers=Object.assign({},req.headers||{});
        if(typeof context.rangeStart==='number'&&typeof context.rangeEnd==='number'&&context.rangeEnd>context.rangeStart){
          req.headers.Range='bytes='+context.rangeStart+'-'+(context.rangeEnd-1);
        }
        w.XuperRelay.fetchMedia(w.fetch.bind(w),req,'stream',{signal:self.controller.signal}).then(function(res){
          if(!res.ok)throw w.XuperRelay.mediaError(res.status);
          if(req.headers.Range&&res.status!==206){try{if(res.body)res.body.cancel();}catch(_){}throw Error('El servidor no conserva Range HTTP 206.');}
          return context.responseType==='arraybuffer'?res.arrayBuffer():res.text();
        }).then(function(data){
          if(self.aborted||playing!==s)return;
          self.stats.loading.first=self.stats.loading.end=now();self.stats.loaded=self.stats.total=typeof data==='string'?data.length:data.byteLength;
          cb.onSuccess({url:url,data:data,code:200},self.stats,context,null);
        }).catch(function(err){
          if(self.aborted||playing!==s)return;
          var nowPt=Date.now();
          if(w.XuperRelay.isExpiredMedia(err)&&(!renewed||!s._ptRenewTs||(nowPt-s._ptRenewTs)>20000)){
            s._ptRenewTs=nowPt;
            return renewLiveSession(s).then(function(){loadReal(true);},function(e){cb.onError({code:e.status||0,text:errorMessage(e)},context,null,self.stats);});
          }
          cb.onError({code:err.status||0,text:errorMessage(err)},context,null,self.stats);
        });
      }
      loadReal(false);return;
    }
    if(!s||url.indexOf(MEDIA)!==0){cb.onError({code:0,text:'URL HLS no controlada por Cactus Live'},context,null,self.stats);return;}
    var task;
    if(seq){
      task=getSegment(s,Number(seq[1]));
    }else if(url===MEDIA+'/playlist.m3u8'&&s._initialPlaylist&&(Date.now()-s._initialPlaylist.ts)<12000){
      var cachedInit=s._initialPlaylist.data;s._initialPlaylist=null;
      task=Promise.resolve(cachedInit.playlist);
    }else{
      task=refreshWithSelfHeal(s,false).then(function(x){return x.playlist;});
    }
    task.then(function(data){if(self.aborted||playing!==s)return;
      self.stats.loading.first=self.stats.loading.end=now();self.stats.loaded=self.stats.total=typeof data==='string'?data.length:data.byteLength;
      self.stats.chunkCount=1;cb.onSuccess({url:url,data:data,code:200},self.stats,context,null);
    }).catch(function(e){if(self.aborted||playing!==s)return;
      s.phase=errorMessage(e);cb.onError({code:e.status||0,text:s.phase},context,null,self.stats);
    });
  };
  function queueSB(sb,op){
    if(!sb)return Promise.resolve();
    if(!sb._queue)sb._queue=Promise.resolve();
    sb._queue=sb._queue.then(function(){
      return new Promise(function(resolve){
        if(!sb.updating){
          doOp();
        }else{
          var onWait=function(){sb.removeEventListener('updateend',onWait);doOp();};
          sb.addEventListener('updateend',onWait);
        }
        function doOp(){
          var timer=setTimeout(function(){
            sb.removeEventListener('updateend',done);
            sb.removeEventListener('error',bad);
            resolve();
          },8000);
          function done(){
            clearTimeout(timer);
            sb.removeEventListener('updateend',done);
            sb.removeEventListener('error',bad);
            resolve();
          }
          function bad(){
            clearTimeout(timer);
            sb.removeEventListener('updateend',done);
            sb.removeEventListener('error',bad);
            resolve();
          }
          sb.addEventListener('updateend',done);
          sb.addEventListener('error',bad);
          try{op();}catch(e){clearTimeout(timer);sb.removeEventListener('updateend',done);sb.removeEventListener('error',bad);resolve();}
        }
      });
    });
    return sb._queue;
  }
  function append(sb,data){
    if(!sb||!data)return Promise.resolve();
    return queueSB(sb,function(){sb.appendBuffer(data);});
  }
  function trim(sb,time){
    if(!sb||!sb.buffered.length||time<25)return Promise.resolve();
    return queueSB(sb,function(){
      try{
        if(!sb.buffered.length)return;
        var before=sb.buffered.start(0);
        var until=Math.min(time-15,sb.buffered.end(0)-1);
        if(until>before+2){
          sb.remove(before,until);
        }
      }catch(_){}
    });
  }
  function note(s,msg){s.phase=msg;if(!s.logs)s.logs=[];s.logs.push(msg);if(s.logs.length>10)s.logs.shift();if(s&&s.label&&!s.label.hidden){s.label.textContent=msg;return;}if(!s||s.mode!=='inline'){var e=d.getElementById(statusId);if(e&&!e.hidden)e.textContent=msg;}}
  function render(s,title){
    var tgt=(typeof w.__xeGetLiveTarget==='function')?w.__xeGetLiveTarget():null;
    if(tgt&&tgt.mode==='inline'&&tgt.panel&&tgt.video){
      s.mode='inline';
      s.panel=tgt.panel;
      s.video=tgt.video;
      s.panel.classList.add('cactus-live-15');
      s.panel.classList.add('is-preview-loading');
      s.panel.classList.remove('is-preview-playing');
      s.label=tgt.statusEl||null;
      if(s.label){s.label.hidden=false;s.label.textContent='Sintonizando TV en vivo…';}
      s.key=null;
      if(w.__xeSyncLiveUi)w.__xeSyncLiveUi();
      return;
    }
    s.mode='player';
    var p=d.getElementById('screen-player')||d.getElementById('player'),video=d.getElementById('player-video')||d.getElementById('video');
    if(!p||!video)throw Error('No se encontró el reproductor del Samsung.');
    var stg=d.getElementById('player-stage');if(stg)stg.classList.remove('is-vod');
    var vBar=d.getElementById('player-vod-infobar');if(vBar)vBar.classList.remove('is-active');
    p.hidden=false;p.classList.remove('is-mini');p.classList.add('cactus-live-15');p.classList.add('is-active');p.classList.remove('idle');
    var spinner=d.getElementById('vspin');if(spinner)spinner.hidden=true;
    d.documentElement.classList.add('modal-open');s.panel=p;s.video=video;
    video.tabIndex=-1;try{video.blur();}catch(_){}
    var t=d.getElementById('player-title');if(t)t.textContent=title||'TV en vivo';
    var styleEl=d.getElementById('cactus-live-15-style');
    if(!styleEl){styleEl=d.createElement('style');styleEl.id='cactus-live-15-style';d.head.appendChild(styleEl);}
    styleEl.textContent='#screen-player.cactus-live-15 #player-video:not(.aspect-cover):not(.aspect-contain):not(.aspect-16-9):not(.aspect-4-3),#player.cactus-live-15 #video:not(.aspect-cover):not(.aspect-contain):not(.aspect-16-9):not(.aspect-4-3){display:block!important;position:absolute!important;top:0!important;left:0!important;width:100%!important;height:100%!important;object-fit:contain;background:#000;z-index:1!important}'+
     '#screen-player.cactus-live-15 .player-frame{display:none!important}'+
     '#player.cactus-live-15 #player-ui{display:none!important}'+
     '#cactus-live-status{position:absolute;bottom:92px;left:20px;z-index:30!important;color:#fff;font:600 16px/1.3 Arial,sans-serif;background:rgba(9,12,28,0.82);padding:8px 14px;border-radius:8px;border:1px solid rgba(58,102,254,0.65);pointer-events:none}';
    var label=d.getElementById(statusId);if(!label){label=d.createElement('div');label.id=statusId;p.appendChild(label);}
    label.hidden=false;label.textContent='Sintonizando TV en vivo…';
    s.label=label;
    s.key=function(e){if(playing!==s)return;var k=e.keyCode||e.which;
      if(typeof ke!=='undefined'&&ke.channelsOpen)return;
      if(k===415||k===19){e.preventDefault();e.stopImmediatePropagation();
        if(s.video.paused)s.video.play().catch(function(){});else s.video.pause();}
    };
    d.addEventListener('keydown',s.key,true);
    if(w.__xeSyncLiveUi)w.__xeSyncLiveUi();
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
  function clearLiveUnmute(){
    var ub=d.getElementById('xuper-live-unmute-btn');
    if(ub&&ub.parentNode)ub.parentNode.removeChild(ub);
  }
  function showLiveUnmute(video,panel){
    clearLiveUnmute();
    if(!panel||!video||!video.muted)return;
    var ub=d.createElement('button');
    ub.id='xuper-live-unmute-btn';
    ub.className='xuper-unmute-btn';
    ub.type='button';
    ub.textContent='🔇 Audio silenciado · Toca para activar sonido';
    ub.onclick=function(ev){
      if(ev&&ev.stopPropagation)ev.stopPropagation();
      try{video.muted=false;video.volume=1;}catch(_){}
      clearLiveUnmute();
    };
    panel.appendChild(ub);
  }
  function bindInlineUiSync(s){
    if(!s||!s.video||s._uiSyncFn)return;
    var fn=function(){if(playing===s&&w.__xeSyncLiveUi)w.__xeSyncLiveUi();};
    s._uiSyncFn=fn;
    s.video.addEventListener('play',fn);
    s.video.addEventListener('pause',fn);
    s.video.addEventListener('volumechange',fn);
    s.video.addEventListener('playing',fn);
  }
  function unbindInlineUiSync(s){
    if(!s||!s.video||!s._uiSyncFn)return;
    var fn=s._uiSyncFn;
    s.video.removeEventListener('play',fn);
    s.video.removeEventListener('pause',fn);
    s.video.removeEventListener('volumechange',fn);
    s.video.removeEventListener('playing',fn);
    s._uiSyncFn=null;
  }
  function safeLivePlay(s){
    if(!s||!s.video)return;
    bindInlineUiSync(s);
    if(s.mode==='inline'){
      var wantAudio=(typeof w.__xeInlineWantUnmuted==='function')?w.__xeInlineWantUnmuted():!!w.__xeInlineAudioRequested;
      try{s.video.muted=!wantAudio;s.video.volume=wantAudio?1:0;}catch(_){}
      var pi=s.video.play();
      if(pi&&typeof pi.catch==='function'){
        pi.catch(function(e){
          if(s.tr)s.tr('inlinePlayErr:'+e.message);
          if(s.stopped||playing!==s)return;
          try{s.video.muted=true;s.video.volume=0;}catch(_){}
          w.__xeInlineAudioRequested=false;
          if(w.__xeSyncLiveUi)w.__xeSyncLiveUi();
          s.video.play().catch(function(e2){if(s.tr)s.tr('inlineMutedErr:'+e2.message);});
        });
      }
      if(w.__xeSyncLiveUi)w.__xeSyncLiveUi();
      return;
    }
    try{s.video.muted=false;s.video.volume=1;}catch(_){}
    var p=s.video.play();
    if(p&&typeof p.catch==='function'){
      p.catch(function(e){
        if(s.tr)s.tr('playErr:'+e.message);
        if(s.stopped||playing!==s)return;
        try{s.video.muted=true;}catch(_){}
        showLiveUnmute(s.video,s.panel);
        if(w.__xeSyncLiveUi)w.__xeSyncLiveUi();
        s.video.play().catch(function(e2){if(s.tr)s.tr('mutedPlayErr:'+e2.message);});
      });
    }
    if(w.__xeSyncLiveUi)w.__xeSyncLiveUi();
  }
  function stop(){
    restoreScreenSaver();
    clearLiveUnmute();
    var s=playing;playing=null;pending=null;ticket++;
    var stEl=d.getElementById(statusId);if(stEl)stEl.hidden=true;
    if(!s||s.mode!=='inline'){
      var spEl=d.getElementById('screen-player')||d.getElementById('player');
      if(spEl)spEl.classList.remove('cactus-live-15');
    }
    d.documentElement.classList.remove('modal-open');
    if(!s){if(w.__xeSyncLiveUi)w.__xeSyncLiveUi();return;}
    if(s.statTimer)try{clearInterval(s.statTimer);}catch(_){}
    if(s._waitTimer)try{clearTimeout(s._waitTimer);}catch(_){}
    s._waitTimer=null;
    if(s._bootTimer)try{clearTimeout(s._bootTimer);}catch(_){}
    s._bootTimer=null;
    s.stopped=true;if(s.abort)try{s.abort.abort();}catch(_){ }
    if(s.key)d.removeEventListener('keydown',s.key,true);
    unbindInlineUiSync(s);
    if(s.video)w.XuperRelay.destroyHls(s.video);s.hls=null;
    if(s.video){try{s.video.pause();s.video.removeAttribute('src');}catch(_){ }}
    if(s.url)try{URL.revokeObjectURL(s.url);}catch(_){ }
    if(s.segCache){s.segCache=null;s.segOrder=null;}
    if(s.uriToSeq){s.uriToSeq=null;}
    if(s.label){if(s.mode==='inline'){s.label.textContent='';s.label.hidden=false;}else{s.label.hidden=true;}}
    if(s.panel){s.panel.classList.remove('cactus-live-15','is-preview-loading','is-preview-playing');}
    if(w.__xeSyncLiveUi)w.__xeSyncLiveUi();
  }
  // Re-sintoniza el canal cuando el decodificador se queda clavado (sin avanzar)
  // a pesar de tener datos en búfer: recrea la sesión y reinicia el MSE.
  var recoverGate=0;
  function recoverLive(s){
    var item=s.rawItem;
    if(!item)return;
    var curTgt=(typeof w.__xeGetLiveTarget==='function')?w.__xeGetLiveTarget():null;
    if(s.mode==='inline'&&(!curTgt||curTgt.mode!=='inline'))return;
    var now=Date.now();
    if(now-recoverGate<12000)return;
    recoverGate=now;
    var title=s.title;
    console.warn('[LiveTV] Señal congelada detectada, re-sintonizando canal…');
    note(s,'Señal congelada, re-sintonizando…');
    stop();
    var recTicket=ticket;
    prepare(item).then(function(info){
      if(recTicket!==ticket)return;
      start(info,{title:title});
    }).catch(function(e){
      console.warn('[LiveTV] Re-sintonización falló:', errorMessage(e));
      if(w.__onStreamError)w.__onStreamError('Canal no disponible temporalmente');
    });
  }
  function waitPlaying(s,start){return new Promise(function(resolve,reject){
    var finished=false,timer=setTimeout(function(){if(s.stopped||playing!==s){finished=true;clear();reject(Error('Sintonización cancelada.'));return;}bad(Error('Tiempo de espera agotado'));},s.transcodeToH264?38000:25000);
    s._waitTimer=timer;
    if(w.__xeDebugMedia) w.__trace = [];
    function tr(msg){
      if(!w.__xeDebugMedia)return;
      if(!w.__trace)w.__trace=[];
      w.__trace.push(Math.round(performance.now())+' '+msg);
      if(w.__trace.length>15)w.__trace.shift();
    }
    s.tr = tr;
    function clear(keepErr){clearTimeout(timer);if(s._waitTimer===timer)s._waitTimer=null;if(s.video){s.video.removeEventListener('playing',good);if(!keepErr)s.video.removeEventListener('error',badEvent);}}
    function good(){
      if(finished)return;finished=true;clear(true);
      if(s.mode==='inline'&&s.panel){
        s.panel.classList.remove('is-preview-loading');
        s.panel.classList.add('is-preview-playing');
      }
      if(s.label){
        if(s.mode==='inline'){s.label.textContent='';s.label.hidden=true;}
        else{s.label.hidden=true;}
      }
      if(w.__onStreamPlaying)w.__onStreamPlaying();
      if(w.__xeSyncLiveUi)w.__xeSyncLiveUi();
      if(s.statTimer)clearInterval(s.statTimer);
      s.statTimer=setInterval(function(){
        if(playing!==s||!s.video)return;
        var ct=s.video.currentTime||0;
        var b=s.video.buffered;
        // Detección de congelamiento: reproduciendo pero el tiempo no avanza
        // pese a tener datos por delante -> decodificador clavado.
        if(!s.video.paused && ct>0 && b && b.length && (b.end(b.length-1)-ct)>0.5){
          if(typeof s._lastCt==='number' && ct<=s._lastCt+0.05){
            s._stallTicks=(s._stallTicks||0)+1;
            if(s._stallTicks===3 || s._stallTicks===6 || s._stallTicks===10){
              try{
                var nudge=s._stallTicks===10?0.3:(s._stallTicks===6?0.16:0.08);
                var target=Math.min(b.end(b.length-1)-0.1, s.video.currentTime+nudge);
                s.video.currentTime=target;
                if(s.video.paused)s.video.play().catch(function(){});
              }catch(_){}
            }else if(s._stallTicks>=16){
              s._stallTicks=0; recoverLive(s);
            }
          }else{
            s._stallTicks=0; s._lastCt=ct;
          }
        }else{
          s._stallTicks=0;
        }
      },500);
      resolve();
    }
    function badEvent(ev){
      if(!playing||playing!==s||s.stopped)return;
      var ve = s.video && s.video.error;
      if(!s.video || (!s.video.currentSrc && !s.video.getAttribute('src')) || (ve && ve.code === 4 && (!s.video.src || s.video.src === ''))) return;
      if(s.hls && !s._hlsFatal){return;}
      var c = ve ? ve.code : 0;
      var m = ve ? (ve.message || '') : '';
      if(s.onAudioFallback && s.hasAudio && !s.noAudio){
        finished=true;clear(false);
        s.noAudio=true;
        console.warn('[LiveTV] Audio MSE rechazado (err '+c+'), reintentando en modo solo-video');
        s.onAudioFallback().then(resolve,reject);
        return;
      }
      if(finished)return;
      var info = 'rs=' + (s.video?s.video.readyState:'?') + ' ns=' + (s.video?s.video.networkState:'?') + ' ct=' + (s.video?s.video.currentTime.toFixed(2):'?');
      var tStr = (w.__trace||[]).slice(-7).join(' || ');
      bad(Error('vErr ' + c + ': ' + m + ' (' + info + ') [' + tStr + ']'));
    }
    function bad(err){if(finished)return;finished=true;clear();
      /* Si este canal ya se detuvo (p. ej. se abrió una película), no mostrar su error ni detener lo que se reproduce ahora. */
      if(s.stopped||playing!==s){reject(Error('Sintonización cancelada.'));return;}
      stop();
      var em = (err && err.message ? err.message : 'Canal no disponible por el momento');
      if(w.__onStreamError)w.__onStreamError(em);
      reject(err);
    }
    s.rejectStart=bad;
    s.video.addEventListener('playing',good);s.video.addEventListener('error',badEvent);
    ['loadstart','loadedmetadata','loadeddata','canplay','waiting','stalled','seeked'].forEach(function(evt){
      s.video.addEventListener(evt,function(){tr('vid:'+evt);},{once:true});
    });
    Promise.resolve().then(start).catch(bad);
  });}
  function liveMSEStart(s,first,segno,preparsed){
    var parsed=preparsed||w.CactusFmp4.demux(new Uint8Array(first));
    var v=parsed.video,a=(!s.noAudio&&parsed.audio)?parsed.audio[0]:null;
    if(!v||!(/^hvc1\./.test(v.codec)||/^avc1\./.test(v.codec)))throw Error('Canal sin pista de vídeo compatible.');
    var mimeV='video/mp4; codecs="'+v.codec+'"',mimeA=a?'audio/mp4; codecs="'+a.codec+'"':null;
    if(!MS||!MS.isTypeSupported(mimeV))throw Error('Este Samsung no admite el códec de vídeo ('+v.codec+') a través de MSE.');
    if(a&&!MS.isTypeSupported(mimeA)){a=null;mimeA=null;}
    s.hasAudio=!!a;
    s.onAudioFallback=function(){
      if(s.url)try{URL.revokeObjectURL(s.url);}catch(_){}
      return liveMSEStart(s,first,segno,preparsed);
    };
    var ms=new MS();s.ms=ms;s.url=URL.createObjectURL(ms);s.video.src=s.url;
    return waitPlaying(s,function(){return new Promise(function(resolve,reject){
      ms.addEventListener('sourceopen',function(){
        if(s.stopped||playing!==s||s.ms!==ms||ms.readyState!=='open')return;
        var vb=ms.addSourceBuffer(mimeV),ab=a?ms.addSourceBuffer(mimeA):null;
        append(vb,w.CactusFmp4.initSegment(v)).then(function(){
          return (ab&&a)?append(ab,w.CactusFmp4.initSegment(a)):null;
        }).then(function(){
          if(s.stopped||playing!==s||s.ms!==ms)return;
          var origins=w.CactusFmp4.origins(v,(ab&&a)?a:null), videoOrigin=origins.video, audioOrigin=origins.audio, hints={video:{params:v.params,sps:v.sps}},seq=1,done={};
          done[segno]=true;
          note(s,'Transmitiendo señal en vivo…');
          var appV=append(vb,w.CactusFmp4.mediaSegment(v,seq,Math.max(0,Math.round(v.samples[0].dts-videoOrigin))));
          var appA=(ab&&a&&a.samples.length)?appV.then(function(){
            return append(ab,w.CactusFmp4.mediaSegment(a,seq,Math.max(0,Math.round(a.samples[0].dts-audioOrigin))));
          }):appV;
          return appA.then(function(){
            if(s.stopped||playing!==s||s.ms!==ms)return;
            seq++;
            safeLivePlay(s);
            function liveStep(){
              if(s.stopped||playing!==s||s.ms!==ms)return;
              refresh(s).then(function(info){
                var pieces=info.chunks;
                function processChunk(n){
                  if(n>=pieces.length||s.stopped||playing!==s||s.ms!==ms){
                    if(s.stopped||playing!==s||s.ms!==ms)return;
                    setTimeout(liveStep,Math.min(3000,Math.max(800,info.target*300)));
                    return;
                  }
                  var item=pieces[n],key=item.seq;
                  if(key<=segno||done[key]){
                    return processChunk(n+1);
                  }
                  done[key]=true;
                  getSegment(s,key).then(function(part){
                    if(s.stopped||playing!==s||s.ms!==ms)return;
                    var mp4=w.CactusFmp4.demux(new Uint8Array(part),hints);
                    var video=mp4.video,audio=(ab&&mp4.audio)?mp4.audio[0]:null;
                    if(!video||!video.samples.length)return processChunk(n+1);
                    if(video.codec!==v.codec)throw Error('El canal cambió de códec de vídeo durante la emisión.');
                    hints={video:{params:video.params,sps:video.sps}};
                    var tbase=Math.max(0,Math.round(video.samples[0].dts-videoOrigin));
                    var appV2=append(vb,w.CactusFmp4.mediaSegment(video,seq,tbase));
                    var appA2=(ab&&audio&&audio.samples.length)?appV2.then(function(){
                      return append(ab,w.CactusFmp4.mediaSegment(audio,seq,Math.max(0,Math.round(audio.samples[0].dts-audioOrigin))));
                    }):appV2;
                    return appA2.then(function(){
                      seq++;
                      if(s.segCache)delete s.segCache[key];
                      return trim(vb,s.video.currentTime).then(function(){
                        return ab?trim(ab,s.video.currentTime):null;
                      });
                    }).then(function(){
                      function waitLiveDrain(){
                        if(s.stopped||playing!==s||s.ms!==ms||!s.video.buffered.length||s.video.buffered.end(s.video.buffered.length-1)-s.video.currentTime<=30){
                          return processChunk(n+1);
                        }
                        setTimeout(waitLiveDrain,300);
                      }
                      waitLiveDrain();
                    });
                  }).catch(function(err){
                    if(s.tr)s.tr('chunkErr('+key+'):'+err.message);
                    processChunk(n+1);
                  });
                }
                processChunk(0);
              }).catch(function(rErr){
                if(s.tr)s.tr('refErr:'+rErr.message);
                if(w.XuperRelay&&w.XuperRelay.isExpiredMedia(rErr)&&(!s._mseRenewTs||(Date.now()-s._mseRenewTs)>20000)){
                  s._mseRenewTs=Date.now();
                  return renewLiveSession(s).catch(function(){}).then(function(){
                    if(!s.stopped&&playing===s&&s.ms===ms)setTimeout(liveStep,400);
                  });
                }
                if(!s.stopped&&playing===s&&s.ms===ms)setTimeout(liveStep,2000);
              });
            }
            liveStep();
          });
        }).catch(reject);
      },{once:true});
    });});
  }
  function h264Start(s){
    if(!w.Hls||!w.Hls.isSupported())return Promise.reject(Error('Hls.js/MSE no está disponible para este canal.'));
    var triedTranscodeFallback=false;
    return waitPlaying(s,function(){
      function bootHls(){
        if(s.stopped||playing!==s)return;
        if(s.hls){w.XuperRelay.destroyHls(s.video);s.hls=null;}
        var h=new w.Hls({loader:LiveLoader,enableWorker:false,lowLatencyMode:false,startFragPrefetch:true,
          maxBufferLength:s.transcodeToH264?18:24,maxMaxBufferLength:s.transcodeToH264?36:45,backBufferLength:12,
          liveSyncDurationCount:3,
          liveMaxLatencyDurationCount:8,maxLiveSyncPlaybackRate:1.04,maxBufferHole:0.5,manifestLoadingTimeOut:14000,
          manifestLoadingMaxRetry:4,manifestLoadingRetryDelay:500,fragLoadingTimeOut:s.transcodeToH264?25000:16000,
          fragLoadingMaxRetry:4,fragLoadingRetryDelay:500,nudgeOffset:0.1,nudgeMaxRetry:6,
          liveDurationInfinity:true,highBufferWatchdogPeriod:2});
        s.hls=h;w.XuperRelay.attachHls(s.video,h);
        h.on(w.Hls.Events.ERROR,function(e,data){
          var d = data ? (data.details || data.type || 'err') : 'err';
          if(s.tr)s.tr('hlsErr:'+d);
          if(w.XuperRelay.transcodeBase()&&!s.passthrough&&!s.transcodeToH264&&!triedTranscodeFallback&&typeof w!=='undefined'&&w.location&&/^https?:$/i.test(w.location.protocol)&&(/bufferAddCodecError|fragParsingError|bufferAppendError/i.test(d)||(data&&data.fatal&&data.type===w.Hls.ErrorTypes.MEDIA_ERROR))){
            triedTranscodeFallback=true;
            console.warn('[LiveTV] MSE rechazó flujo en vivo ('+d+'), activando adaptador H.264...');
            s.transcodeToH264=true;
            s.segCache=Object.create(null);
            s.segOrder=[];
            note(s,'Adaptando señal a H.264…');
            s._bootTimer=setTimeout(bootHls,50);
            return;
          }
          w.XuperRelay.recoverHls(s,h,data,function(){return renewLiveSession(s).then(function(){if(!s.stopped)h.loadSource(MEDIA+'/playlist.m3u8');});},function(err){
            if(s.stopped||playing!==s)return;
            s._hlsFatal=true;
            stop();if(s.rejectStart)s.rejectStart(err);
            if(w.__onStreamError)w.__onStreamError(errorMessage(err));
          });
        });
        h.on(w.Hls.Events.MEDIA_ATTACHED,function(){
          if(s.tr)s.tr('hls:attached');
          h.loadSource(MEDIA+'/playlist.m3u8');
        });
        h.on(w.Hls.Events.MANIFEST_PARSED,function(){
          if(s.tr)s.tr('hls:parsed');
          safeLivePlay(s);
        });
        h.on(w.Hls.Events.FRAG_PARSED,function(ev,data){
          var es=data&&data.frag&&data.frag.elementaryStreams;
          var aInfo=es&&es.audio?(es.audio.startPTS.toFixed(1)+'-'+es.audio.endPTS.toFixed(1)):'noA';
          var vInfo=es&&es.video?(es.video.startPTS.toFixed(1)+'-'+es.video.endPTS.toFixed(1)):'noV';
          if(s.tr)s.tr('FP:A('+aInfo+') V('+vInfo+')');
        });
        h.on(w.Hls.Events.BUFFER_CREATED,function(){if(s.tr)s.tr('hls:bufCreate');});
        h.on(w.Hls.Events.BUFFER_APPENDED,function(ev,data){
          var type=data?data.type:'?';
          var b=s.video&&s.video.buffered;
          var bInfo=b&&b.length?'['+b.start(0).toFixed(1)+'-'+b.end(0).toFixed(1)+']':'none';
          if(s.tr)s.tr('app('+type+','+bInfo+')');
          if(s.video&&s.video.paused)safeLivePlay(s);
        });
        h.attachMedia(s.video);
      }
      bootHls();
    });
  }
  function refreshWithSelfHeal(s,skipPrefetch){
    return refresh(s,skipPrefetch).catch(function(firstErr){
      if(s.stopped||playing!==s)throw firstErr;
      note(s,'Renovando señal del canal…');
      return direct.connect().then(function(c){
        var liveProm=s.channelCode?c.live.getLiveData({columnId:76182}).catch(function(){return null;}):Promise.resolve(null);
        return Promise.all([liveProm,c.stream.getSlbInfo({forceRefresh:true})]).then(function(res){
          if(s.stopped||playing!==s)throw firstErr;
          var liveData=res[0],slb=res[1],freshItem=null;
          if(liveData&&Array.isArray(liveData.channelList)&&s.channelCode){
            for(var i=0;i<liveData.channelList.length;i++){
              if(liveData.channelList[i].channelCode===s.channelCode){freshItem=liveData.channelList[i];break;}
            }
          }
          if(freshItem&&freshItem.liveAddressList&&freshItem.liveAddressList.length){
            s.session=c.stream.createCflSession('live',freshItem,slb);
          }else if(s.rawItem){
            s.session=c.stream.createCflSession('live',s.rawItem,slb);
          }
          return refresh(s,skipPrefetch);
        });
      }).catch(function(){throw firstErr;});
    });
  }
  function renewLiveSession(s){
    if(s._renewing)return s._renewing;
    s._renewing=direct.connect().then(function(c){
      var liveProm=s.channelCode?c.live.getLiveData({columnId:76182}).catch(function(){return null;}):Promise.resolve(null);
      return Promise.all([liveProm,c.stream.getSlbInfo({forceRefresh:true})]).then(function(res){
        if(s.stopped||playing!==s)throw Error('Sintonización cancelada.');
        var liveData=res[0],slb=res[1],freshItem=null;
        if(liveData&&Array.isArray(liveData.channelList)&&s.channelCode){
          for(var i=0;i<liveData.channelList.length;i++){
            if(liveData.channelList[i].channelCode===s.channelCode){freshItem=liveData.channelList[i];break;}
          }
        }
        /* Renovar licencia y SLB juntos; reutilizar el objeto viejo solo como último respaldo. */
        if(freshItem&&freshItem.liveAddressList&&freshItem.liveAddressList.length)s.rawItem=freshItem;
        s.session=c.stream.createCflSession('live',s.rawItem,slb);
        s.segCache=Object.create(null);s.segOrder=[];
        return refresh(s);
      });
    }).then(function(info){s._renewing=null;return info;},function(err){s._renewing=null;throw err;});
    return s._renewing;
  }
  function start(s,opt){
    stop();keepScreenOn();playing=s;s.abort=new AbortController();s.map={};s.stopped=false;
    s.segCache=Object.create(null);s.segOrder=[];s.uriToSeq=Object.create(null);s.nextSeq=1000;
    s.title=(opt&&opt.title)||s.title||'TV en vivo';
    s._lastCt=null;s._stallTicks=0;s._captureInitial=true;
    render(s,s.title);
    note(s,'Conectando con el canal real…');
    var canHevcMse=!!(MS&&MS.isTypeSupported&&MS.isTypeSupported('video/mp4; codecs="hvc1.1.6.L93.B0"'));
    var canTranscode=!!(w.XuperRelay&&typeof w.XuperRelay.transcodeBase==='function'&&w.XuperRelay.transcodeBase());
    return refreshWithSelfHeal(s,false).then(function(info){
      if(info.passthrough||(!canHevcMse&&!canTranscode))return h264Start(s);
      var chunks=info.chunks,startIdx=chunks.length>3?chunks.length-3:(chunks.length>2?chunks.length-2:0),first=chunks[startIdx];
      if(!first)throw Error('El canal no entregó segmentos disponibles.');
      return getSegment(s,first.seq,false).then(function(bytes){
        if(playing!==s)throw Error('Sintonización cancelada.');
        var result=null,finalBytes=bytes,finalSeq=first.seq;
        if(w.CactusFmp4&&bytes.byteLength>=376){try{result=w.CactusFmp4.demux(new Uint8Array(bytes));}catch(e){}}
        var nextChunk=(!result||!result.video)?(chunks[startIdx+1]||chunks[startIdx-1]||null):null;
        var nextProm=nextChunk?getSegment(s,nextChunk.seq,false).then(function(bytes2){
          var u1=new Uint8Array(bytes),u2=new Uint8Array(bytes2);
          var comb=new Uint8Array(u1.length+u2.length);
          if(nextChunk.seq>first.seq){comb.set(u1,0);comb.set(u2,u1.length);finalSeq=nextChunk.seq;}
          else{comb.set(u2,0);comb.set(u1,u2.length);finalSeq=first.seq;}
          finalBytes=comb.buffer;
          try{result=w.CactusFmp4.demux(comb);}catch(e){console.warn('[LiveTV demux2 err]',e.message);}
        }).catch(function(){}):Promise.resolve();
        return nextProm.then(function(){
          if(playing!==s)throw Error('Sintonización cancelada.');
          if(result&&result.video&&/^hvc1\./.test(result.video.codec)){
            var vMimeLive='video/mp4; codecs="'+result.video.codec+'"';
            if(MS&&MS.isTypeSupported&&MS.isTypeSupported(vMimeLive)){
              console.log('[LiveTV] MSE Direct HEVC codec:', result.video.codec, 'vSamples:', result.video.samples.length, 'aTracks:', result.audio?result.audio.length:0);
              note(s,'Canal HEVC: preparando MSE directo…');
              return liveMSEStart(s,finalBytes,finalSeq,result);
            }
            if(w.XuperRelay.transcodeBase()){
              console.warn('[LiveTV] Navegador no admite MSE '+result.video.codec+', adaptando señal a H.264...');
              s.transcodeToH264=true;
              s.segCache=Object.create(null);
              s.segOrder=[];
              note(s,'Canal HEVC: adaptando señal a H.264…');
              return h264Start(s);
            }
          }
          if(result&&result.video&&/^hvc1\./.test(result.video.codec)&&!w.XuperRelay.transcodeBase())throw Error('Este navegador no admite HEVC y no hay un servicio de conversión configurado.');
          console.log('[LiveTV] Using Hls.js engine (h264Start)');
          note(s,'Iniciando reproducción…');return h264Start(s);
        });
      });
    }).catch(function(err){var message=errorMessage(err);var aborted=s.stopped||playing!==s||(err&&err.name==='AbortError')||/abort|cancelad|interrup/i.test(message);if(aborted){if(playing===s)stop();return;}console.error('[LiveTV start err]',message);stop();if(w.__onStreamError)w.__onStreamError(message);throw Error('TV en vivo: '+message);});
  }
  function prepare(item){
    if(!isLive(item))return Promise.reject(Error('Este elemento no contiene una transmisión en vivo.'));
    return direct.connect().then(function(c){
      if(!c.stream||typeof c.stream.getSlbInfo!=='function'||typeof c.stream.createCflSession!=='function')
        throw Error('No está disponible el módulo de transmisión original.');
      return c.stream.getSlbInfo().then(function(slb){
        var session=c.stream.createCflSession('live',item,slb);
        if(!session||!session.manifestRequest||!session.segmentRequest)throw Error('El proveedor no concedió una sesión multimedia utilizable.');
        return {session:session,map:{},title:item.name||item.title||'TV en vivo',channelCode:item.channelCode||'',rawItem:item};
      });
    });
  }
  direct.http=function(method,args){
    if(method!=='play'||!args||!isLive(args[0]))return oldHttp(method,args);
    var my=++ticket;
    return prepare(args[0]).then(function(info){
      if(my!==ticket)throw Error('Cambio de canal cancelado.');
      pending=info;
      return {ok:true,json:function(){return Promise.resolve({data:{kind:'live',engine:'cactus-live-15',url:''}});}};
    },function(err){return {ok:false,json:function(){return Promise.resolve({error:errorMessage(err)});}};});
  };
  av.start=function(opts){
    if(opts&&opts.engine==='cactus-live-15'){
      if(!pending)return Promise.reject(Error('No se recibió la sesión de TV en vivo.'));
      var info=pending;pending=null;return start(info,opts);
    }
    stop();return oldStart.call(av,opts);
  };
  av.stop=function(){stop();return oldStop.call(av);};
  w.CactusLiveTV={version:'2.0.26',start:start,stop:stop,active:function(){return !!playing;},parseManifest:mediaManifest};
})(window,document);
