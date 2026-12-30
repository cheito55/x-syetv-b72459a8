/* X-SyEtv A/V Sync
 * Mueve el audio respecto del video en reproductores MSE (HEVC propio, hls.js, Shaka)
 * sumando un desfase a timestampOffset del buffer de audio.
 * ms > 0 retrasa el audio; ms < 0 lo adelanta.
 */
(function(w){'use strict';
  var KEY='xuper_audio_sync_ms',MAX=1500;
  var current=0,timer=null,list=[];
  function clamp(v){v=Math.round(Number(v)||0);return v>MAX?MAX:(v<-MAX?-MAX:v);}
  try{current=clamp(w.localStorage.getItem(KEY));}catch(_){}

  var MS=w.MediaSource||w.WebKitMediaSource,SB=w.SourceBuffer;
  var desc=SB&&Object.getOwnPropertyDescriptor(SB.prototype,'timestampOffset');
  if(MS&&desc&&desc.get&&desc.set&&w.URL&&w.URL.createObjectURL){
    var create=w.URL.createObjectURL;
    w.URL.createObjectURL=function(obj){
      var url=create.apply(this,arguments);
      if(obj instanceof MS)obj.__xeUrl=url;
      return url;
    };
    var add=MS.prototype.addSourceBuffer;
    MS.prototype.addSourceBuffer=function(mime){
      var sb=add.apply(this,arguments);
      /* Un buffer con video y audio juntos no se puede separar */
      if(/^audio\//i.test(String(mime||'')))wrap(this,sb);
      else{this.__xeVideo=this.__xeVideo||[];this.__xeVideo.push(sb);}
      return sb;
    };
  }
  function wrap(ms,sb){
    var base=desc.get.call(sb),append=sb.appendBuffer;
    function write(){
      var want=base+current/1000;
      if(Math.abs(desc.get.call(sb)-want)>0.0005)desc.set.call(sb,want);
    }
    try{
      Object.defineProperty(sb,'timestampOffset',{configurable:true,
        get:function(){return base;},
        set:function(v){base=Number(v)||0;desc.set.call(sb,base+current/1000);}});
      sb.appendBuffer=function(data){
        /* En medio de un fragmento el navegador no deja cambiarlo: queda para el siguiente */
        try{write();}catch(_){}
        return append.call(sb,data);
      };
      list=list.filter(function(x){return x.ms.readyState!=='closed';});
      list.push({ms:ms,sb:sb});
    }catch(_){}
  }
  function entryFor(video){
    if(!video)return null;
    var src=String(video.currentSrc||video.src||'');
    for(var i=list.length-1;i>=0;i--)if(list[i].ms.__xeUrl===src&&list[i].ms.readyState!=='closed')return list[i];
    return null;
  }
  /* Vuelve a pedir lo que ya estaba en memoria para que el cambio se note enseguida */
  function refresh(video){
    var e=entryFor(video);
    if(!e||!isFinite(video.duration))return; /* en vivo se aplica a los fragmentos siguientes */
    var at=video.currentTime,hls=video._hls||video._hlsInstance;
    function again(){try{video.currentTime=at+0.01;}catch(_){}}
    if(hls&&w.Hls&&w.Hls.Events&&hls.trigger){
      hls.once(w.Hls.Events.BUFFER_FLUSHED,function(){setTimeout(again,60);});
      hls.trigger(w.Hls.Events.BUFFER_FLUSHING,{startOffset:0,endOffset:Number.POSITIVE_INFINITY,type:null});
      return;
    }
    var buffers=(e.ms.__xeVideo||[]).concat([e.sb]),left=buffers.length;
    function one(){if(--left===0)again();}
    buffers.forEach(function(sb){
      (function clear(){
        if(sb.updating){sb.addEventListener('updateend',function next(){sb.removeEventListener('updateend',next);clear();});return;}
        try{
          if(!sb.buffered.length)return one();
          sb.addEventListener('updateend',function done(){sb.removeEventListener('updateend',done);one();});
          sb.remove(0,Infinity);
        }catch(_){one();}
      })();
    });
  }
  /* Al comienzo, con el audio retrasado queda un hueco: saltarlo */
  if(w.document&&w.document.addEventListener)w.document.addEventListener('waiting',function(ev){
    var v=ev.target;
    if(!current||!entryFor(v)||!v.buffered.length)return;
    var start=v.buffered.start(0);
    if(v.currentTime<start&&start<=MAX/1000+0.5)v.currentTime=start+0.01;
  },true);

  w.XeAvSync={
    max:MAX,
    get:function(){return current;},
    handles:function(video){return !!entryFor(video);},
    set:function(v,video){
      var next=clamp(v),changed=next!==current;
      current=next;
      try{w.localStorage.setItem(KEY,String(next));}catch(_){}
      if(timer)clearTimeout(timer);
      /* se espera a que termine de tocar + o - antes de recargar */
      if(changed&&video)timer=setTimeout(function(){timer=null;refresh(video);},900);
      return next;
    }
  };
})(window);
