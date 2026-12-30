/* Cargador complementario de TV en vivo y Agenda Deportiva para X-SyEtv Worker v7.22.2 (ES5 compatible) */
(function (w) {
  "use strict";
  var LIVE_LIST_TTL_MS = 600000, SPORTS_TTL_MS = 300000;
  var unifiedList = [], categoryList = [], resolveCache = {}, waiters = [];
  var loaded = false, loadedTs = 0, loading = false, lastFailTs = 0;
  var sportsEventsCache = [], sportsLoadedTs = 0, sportsResolveCache = {}, agendaChannels = {}, sourceOptionsCache = {};

  function relayBase(){try{if(w.XuperRelay&&typeof w.XuperRelay.relayBase==="function")return String(w.XuperRelay.relayBase()||"").replace(/\/+$/,"");if(w.XuperConfig&&w.XuperConfig.RELAY_URL)return String(w.XuperConfig.RELAY_URL||"").replace(/\/+$/,"")}catch(_){}return "";}
  function badgeUrl(label){var b=relayBase();return b?(b+"/img?badge="+encodeURIComponent(String(label||"TV"))):"";}
  function normalizeLogoUrl(rawLogo,name){
    var s=String(rawLogo||"").replace(/^\s+|\s+$/g,"");if(!s)return badgeUrl(name);
    if(s.indexOf("//")===0)s="https:"+s;
    var nested=/^https?:\/\/(?:i\.)?postimg\.cc\/[^/]+\/(https?:\/\/.+)$/i.exec(s);
    if(nested)s=nested[1].replace(/^\s+|\s+$/g,"");
    var b=relayBase();
    if(b&&/^https?:\/\//i.test(s)&&s.indexOf(b+"/img")!==0)return b+"/img?url="+encodeURIComponent(s)+"&label="+encodeURIComponent(String(name||"TV"));
    return s||badgeUrl(name);
  }
  function stripAcc(s){var t=String(s||"");return(t.normalize?t.normalize("NFD").replace(/[\u0300-\u036f]/g,""):t).toLowerCase();}
  function canonicalKey(rawName){
    var rl=stripAcc(rawName).replace(/\|.*$/,"").replace(/\[[^\]]*\]/g,"").replace(/\([^)]*\)/g,"").trim();
    var s=rl.replace(/\b(hd|fhd|uhd|4k|sd|tv|en vivo|live|oficial|latino|panregional|argentina|ar)\b/g," ").replace(/\s+/g," ").trim();
    if(/\brosario\b/.test(rl)){if(/\btelefe\b/.test(s))return"teleferosario";if(/\b(el tres|canal 3|lt83)\b/.test(s))return"eltresrosario";if(/\bsomos\b/.test(s))return"somosrosario";}if(/^(?:el\s*tres(?:\s*tv)?|canal\s*3\s*rosario)$/.test(rl)||s==="el tres")return"eltresrosario";
    if(/^(?:el\s*trece|eltrece|canal\s*13)$/.test(s)||/\beltrece\b|\bel trece\b/.test(rl))return"eltrece";
    if(/^(?:telefe|canal\s*11)$/.test(s))return"telefe";
    if(/^(?:america(?:\s*2)?|america\s*tv)$/.test(s))return"americatv";
    if(/^(?:el\s*nueve|el\s*9|canal\s*9)$/.test(s))return"elnueve";
    if(/^(?:tv\s*publica|canal\s*7|tvp)$/.test(s))return"tvpublica";
    if(/^(?:tn|todo noticias)$/.test(s))return"tn";
    if(/^espn\s*([2-4])$/.test(s))return"espn"+RegExp.$1;
    if(/^espn\s*(?:1)?$/.test(s))return"espn";
    if(/^tyc\s*sports?$/.test(s))return"tycsports";
    if(/^hbo\s*(?:1)?$/.test(s))return"hbo";
    if(/^hbo\s*2$/.test(s))return"hbo2";
    if(/^hbo\s*plus$/.test(s))return"hboplus";
    return s.replace(/[^a-z0-9+]+/g,"")||rl.replace(/[^a-z0-9+]+/g,"");
  }
  function normalizeChannel(ch,groupName){
    var item={},k;
    if(ch&&typeof ch==="object"){for(k in ch)if(Object.prototype.hasOwnProperty.call(ch,k))item[k]=ch[k];}
    var lbl=String(item.name||item.channelCode||"TV");
    item.group=item.category||item.group||groupName||"argentina";
    item.category=item.category||item.group||"argentina";
    item.categoryLabel=item.categoryLabel||"TV en vivo";
    item.country=item.country||(item.primarySource&&item.primarySource.country)||"";
    item.language=item.language||(item.primarySource&&item.primarySource.language)||"";
    item.logo=normalizeLogoUrl(item.logo,lbl);
    item.fallbackLogo=badgeUrl(lbl);
    item.sources=Array.isArray(item.sources)?item.sources:[];
    return item;
  }
  function httpJson(method,url,body,cb,retried){
    /* resolver un canal puede tardar (tokens y relay dormido): mas espera y un reintento */
    var slow=method==="GET"&&/\/live\/(?:sports-)?resolve\?/.test(url);
    if(slow&&!retried){var first=cb;cb=function(e,d){if(e&&/^(?:HTTP 0|Error de red|Tiempo agotado)$/.test(String(e.message||"")))return httpJson(method,url,body,first,true);first(e,d);};}
    var XHR=w.XMLHttpRequest||(typeof XMLHttpRequest!=="undefined"?XMLHttpRequest:null);
    if(XHR){try{var xhr=new XHR(),done=false;xhr.open(method,url,true);xhr.timeout=slow?30000:14000;if(body)xhr.setRequestHeader("Content-Type","application/json");xhr.onreadystatechange=function(){if(done||xhr.readyState!==4)return;done=true;if(xhr.status>=200&&xhr.status<300){try{cb(null,JSON.parse(xhr.responseText||"{}"));}catch(e){cb(e,null);}}else cb(new Error("HTTP "+(xhr.status||0)),null);};xhr.onerror=function(){if(!done){done=true;cb(new Error("Error de red"),null);}};xhr.ontimeout=function(){if(!done){done=true;cb(new Error("Tiempo agotado"),null);}};xhr.send(body?JSON.stringify(body):null);return;}catch(_){}}
    var fetchFn=w.fetch||(typeof fetch==="function"?fetch:null);
    if(fetchFn){var opts={method:method,cache:"no-store"};if(body){opts.headers={"Content-Type":"application/json"};opts.body=JSON.stringify(body);}fetchFn(url,opts).then(function(r){if(!r||!r.ok)throw new Error("HTTP "+(r?r.status:0));return r.json();}).then(function(d){cb(null,d);}).catch(function(e){cb(e||new Error("Error de red"),null);});return;}
    cb(new Error("Sin transporte HTTP"),null);
  }
  function flushWaiters(){var list=waiters.splice(0,waiters.length);for(var i=0;i<list.length;i++){try{list[i](unifiedList.slice());}catch(_){}}}
  function loadAll(cb,forceRefresh){
    var now=Date.now();
    if(!forceRefresh&&loaded&&unifiedList.length&&(now-loadedTs)<LIVE_LIST_TTL_MS){if(typeof cb==="function")cb(unifiedList.slice());return;}
    if(typeof cb==="function")waiters.push(cb);
    if(loading)return;
    if(!forceRefresh&&lastFailTs&&(now-lastFailTs)<12000){flushWaiters();return;}
    var base=relayBase();if(!base){lastFailTs=now;flushWaiters();return;}
    loading=true;
    httpJson("GET",base+"/live/channels?group=unified"+(forceRefresh?"&refresh=1":""),null,function(err,data){
      loading=false;
      if(!err&&data&&data.ok&&Array.isArray(data.channels)){
        unifiedList=data.channels.map(function(c){return normalizeChannel(c,c.category);});
        categoryList=Array.isArray(data.categories)?data.categories.filter(function(ct){return ct&&!/vivo\s*gratis/i.test(String(ct.name||""));}):[];
        loaded=true;loadedTs=Date.now();lastFailTs=0;
        if(w.XePlayerSources&&typeof w.XePlayerSources.refreshActiveChannel==="function"){try{w.XePlayerSources.refreshActiveChannel();}catch(_){}}
      }else lastFailTs=Date.now();
      flushWaiters();
    });
  }
  function loadGroup(groupId,cb,forceRefresh){
    var g=String(groupId||"unified").toLowerCase();
    loadAll(function(all){
      if(g==="all"||g==="unified"||g==="todos")return cb(all);
      if(g==="76206"||g==="sports"||g==="deportes")return cb(all.filter(function(c){return c.category==="deportes";}));
      if(g==="argentina")return cb(all.filter(function(c){return(c.category==="argentina"||c.country==="Argentina")&&c.category!=="deportes";}));
      return cb(all.filter(function(c){return c.category===g;}));
    },forceRefresh);
  }
  var idxList=null,idxByCode={},idxByKey={};
  function buildIndex(){
    if(idxList===unifiedList)return;
    idxList=unifiedList;idxByCode={};idxByKey={};
    for(var i=0;i<unifiedList.length;i++){
      var it=unifiedList[i];if(!it)continue;
      var c="$"+it.channelCode,k="$"+canonicalKey(it.name);
      if(idxByCode[c]===undefined)idxByCode[c]=i;
      if(idxByKey[k]===undefined)idxByKey[k]=i;
    }
  }
  function findByCodeOrName(code,name){
    var c=String(code||"");
    if(c&&agendaChannels[c])return agendaChannels[c];
    var k=name?canonicalKey(name):"";
    buildIndex();
    var byCode=c?idxByCode["$"+c]:undefined,byKey=k?idxByKey["$"+k]:undefined;
    var pos=byCode===undefined?byKey:(byKey===undefined?byCode:Math.min(byCode,byKey));
    return pos===undefined?null:unifiedList[pos];
  }
  function loadSourceOptions(code,cb,forceRefresh){
    var c=String(code||"").replace(/^\s+|\s+$/g,"");
    if(!c)return cb(new Error("Código inválido"),[]);
    var now=Date.now(),cached=sourceOptionsCache[c];
    if(!forceRefresh&&cached&&(now-cached.ts)<300000)return cb(null,cached.sources.slice());
    var base=relayBase();if(!base)return cb(new Error("Sin relay configurado"),[]);
    httpJson("GET",base+"/live/resolve?code="+encodeURIComponent(c)+"&sourcesOnly=1"+(forceRefresh?"&refresh=1":""),null,function(err,data){
      if(err||!data||!data.ok||!Array.isArray(data.sources))return cb(err||new Error((data&&data.error)||"Fuentes no disponibles"),[]);
      sourceOptionsCache[c]={ts:Date.now(),sources:data.sources};cb(null,data.sources.slice());
    });
  }
  function resolveAgenda(agendaUrl,cb,forceRefresh){
    var target=String(agendaUrl||"").replace(/^\s+|\s+$/g,"");
    if(!target)return cb(new Error("Señal inválida"),null);
    if(!forceRefresh&&sportsResolveCache[target]&&(Date.now()-sportsResolveCache[target].ts)<60000)return cb(null,sportsResolveCache[target].data);
    var base=relayBase();if(!base)return cb(new Error("Sin relay configurado"),null);
    httpJson("GET",base+"/live/sports-resolve?url="+encodeURIComponent(target)+(forceRefresh?"&refresh=1":""),null,function(err,data){
      if(!err&&data&&data.externalOnly&&data.kind==="iframe"&&data.embedUrl){
        return cb(null,{ok:true,returnValue:true,isYoutube:false,kind:"embed",embedUrl:data.embedUrl,proxyPath:data.embedUrl,url:data.embedUrl,sources:[]});
      }
      if(err||!data||!data.ok||!(data.proxyPath||data.url))return cb(err||new Error((data&&data.error)||"Señal aún no disponible"),null);
      sportsResolveCache[target]={ts:Date.now(),data:data};cb(null,data);
    });
  }
  function registerAgendaChannel(ch){if(ch&&ch.channelCode)agendaChannels[String(ch.channelCode)]=ch;}
  function resolve(code,cb,forceRefresh,sourceIndex,explicitAgendaUrl,explicitSourceId){
    var c=String(code||"").replace(/^\s+|\s+$/g,"");
    var sIdx=(sourceIndex!==undefined&&sourceIndex!==null&&sourceIndex!=="")?Number(sourceIndex):-1;
    var sId=explicitSourceId?String(explicitSourceId).replace(/^\s+|\s+$/g,""):"";
    var regCh=c?agendaChannels[c]:null;
    var agIdx=(sIdx>=0&&regCh&&Array.isArray(regCh.sources)&&regCh.sources[sIdx])?sIdx:0;
    var agUrl=explicitAgendaUrl||(regCh&&Array.isArray(regCh.sources)&&regCh.sources[agIdx]&&regCh.sources[agIdx].agendaUrl)||(regCh&&regCh.agendaUrl)||"";
    if(agUrl){
      return resolveAgenda(agUrl,function(aErr,aData){
        if(aErr||!aData)return cb(aErr||new Error("Señal aún no disponible"),null);
        if(regCh&&Array.isArray(regCh.sources)&&regCh.sources.length){aData.sources=regCh.sources;aData.activeSourceIndex=agIdx;}
        cb(null,aData);
      },forceRefresh);
    }
    if(!c)return cb(new Error("Código inválido"),null);
    var ck=c+"::"+(sId||(sIdx>=0?sIdx:"auto"));
    if(!forceRefresh&&resolveCache[ck]&&(Date.now()-resolveCache[ck].ts)<90000)return cb(null,resolveCache[ck].data);
    var base=relayBase();if(!base)return cb(new Error("Sin relay configurado"),null);
    httpJson("GET",base+"/live/resolve?code="+encodeURIComponent(c)+(sIdx>=0?"&sourceIndex="+encodeURIComponent(String(sIdx)):"")+(sId?"&sourceId="+encodeURIComponent(sId):"")+(forceRefresh?"&refresh=1":""),null,function(err,data){
      if(err||!data||!data.ok)return cb(err||new Error((data&&data.error)||"Canal no disponible"),null);
      resolveCache[ck]={ts:Date.now(),data:data};cb(null,data);
    });
  }
  function reportHealth(streamUrl,ok){var base=relayBase();if(base&&streamUrl)httpJson("POST",base+"/live/report-health",{url:streamUrl,ok:Boolean(ok)},function(){});}
  /* v135: agenda DIRECTA en el repo (sin Worker). PelisJuanita + FutbolVicio
     en el navegador; el Worker /live/sports-events queda solo como respaldo.
     Formato de salida = el que ya espera xe-player-sources:
     {id,title,startTs,durationMin,sport,competition,streams:[{label,provider,url,lang,langLabel,quality}]} */
  function directJson(url,cb){
    try{
      var x=new XMLHttpRequest();x.open("GET",url,true);x.timeout=12000;
      x.setRequestHeader("Accept","application/json, text/plain, */*");
      x.onreadystatechange=function(){if(x.readyState===4){if(x.status>=200&&x.status<300){try{cb(null,JSON.parse(x.responseText))}catch(e){cb(e,null)}}else cb(new Error("HTTP "+x.status),null)}};
      x.onerror=function(){cb(new Error("red"),null)};x.ontimeout=function(){cb(new Error("timeout"),null)};
      x.send(null);
    }catch(e){cb(e,null)}
  }
  function agendaTs(fecha,hora,tz){
    var f=String(fecha||"").split("-"),h=String(hora||"00:00").split(":");
    if(f.length!==3)return 0;
    if(tz){
      var p=function(v){var n=Number(v)||0;return(n<10?"0":"")+n;};
      var iso=f[0]+"-"+p(f[1])+"-"+p(f[2])+"T"+p(h[0])+":"+p(h[1])+":"+p((h[2]||"0").split(".")[0])+tz;
      var parsed=Date.parse(iso);
      if(!isNaN(parsed)&&parsed>0)return parsed;
    }
    return new Date(Number(f[0]),Number(f[1])-1,Number(f[2]),Number(h[0]||0),Number(h[1]||0),Number((h[2]||"0").split(".")[0]||0)).getTime();
  }
  function decodePelisEmbedUrl(raw){
    var u=String(raw||"").replace(/^\s+|\s+$/g,"");
    if(!u)return "";
    if(u.indexOf("/embed/")===0)u="https://pelisjuanita.com/tv"+u;
    else if(u.indexOf("/")===0)u="https://pelisjuanita.com"+u;
    else if(u.indexOf("http")!==0)u="https://pelisjuanita.com/tv/"+u;
    var mr=/[?&]r=([^&#]+)/i.exec(u);
    if(mr&&typeof atob==="function"){
      try{
        var b=mr[1].replace(/-/g,"+").replace(/_/g,"/");
        while(b.length%4)b+="=";
        var d=atob(b).replace(/^\s+|\s+$/g,"");
        if(/^https?:\/\//i.test(d))return d;
      }catch(_){}
    }
    return u;
  }
  function inferAgendaStreamKind(raw,explicit){
    var k=String(explicit||"").toLowerCase();
    if(k==="youtube"||k==="hls"||k==="dash"||k==="file"||k==="embed"||k==="page")return k;
    var u=String(raw||"");
    if(/(?:youtube\.com|youtube-nocookie\.com|youtu\.be)\//i.test(u)||/ytplayer\.html/i.test(u))return "youtube";
    if(/\.m3u8(?:$|[?#])/i.test(u))return "hls";
    if(/\.mpd(?:$|[?#])/i.test(u))return "dash";
    if(/\.(?:mp4|m4v|webm)(?:$|[?#])/i.test(u))return "file";
    return "embed";
  }
  function agendaFromPelis(data){
    var out=[],rows=(data&&Array.isArray(data.data))?data.data:[];
    for(var i=0;i<rows.length;i++){
      var a=(rows[i]&&rows[i].attributes)||rows[i]||{};
      var title=String(a.diary_description||"").replace(/\s+/g," ").trim();
      var ts=agendaTs(a.date_diary,a.diary_hour,"-05:00"); if(!title||!ts)continue;
      var streams=[],seen={};
      function addStream(label,url,provider){
        if(!url||seen[url])return; seen[url]=1;
        streams.push({label:String(label||provider||"Se\u00f1al"),provider:String(provider||"pelisjuanita"),url:String(url),kind:inferAgendaStreamKind(url),lang:"es",langLabel:"",quality:"HD"});
      }
      var embeds=(a.embeds&&a.embeds.data)||[];
      for(var j=0;j<embeds.length;j++){var ea=(embeds[j]&&embeds[j].attributes)||{};var ifr=String(ea.embed_iframe||"");
        if(ifr)addStream(ea.embed_name,decodePelisEmbedUrl(ifr),"pelisjuanita");}
      var chans=(a.channels&&a.channels.data)||[];
      for(var k=0;k<chans.length;k++){var ca=(chans[k]&&chans[k].attributes)||{};
        addStream(ca.channel_name||ca.name,ca.channel_url||ca.url||ca.stream_url||ca.m3u8||ca.dash,"pelisjuanita");}
      if(!streams.length)continue;
      var sport="otros",low=title.toLowerCase();
      if(/f\u00fatbol|laliga|liga|premier|champions|libertadores|sudamericana|copa|vs\.?/.test(low))sport="futbol";
      else if(/nba|b\u00e1squet|basket|euroliga/.test(low))sport="basquet";
      else if(/tenis|atp|wta/.test(low))sport="tenis";
      else if(/f1|f\u00f3rmula|motogp|nascar|rally/.test(low))sport="motor";
      out.push({id:"pelis-"+(a.id||rows[i].id||(ts+"-"+i)),title:title,startTs:ts,durationMin:120,sport:sport,competition:"",streams:streams});
    }
    return out;
  }
  function agendaFromFutbolVicio(data){
    var out=[],rows=(data&&Array.isArray(data.eventos))?data.eventos:[];
    for(var i=0;i<rows.length;i++){
      var ev=rows[i]||{}; var title=String(ev.titulo||"").replace(/\s+/g," ").trim();
      var ts=agendaTs(ev.fecha,ev.hora); if(!title||!ts)continue;
      var streams=[],seen={},opts=Array.isArray(ev.opciones)?ev.opciones:[];
      for(var j=0;j<opts.length;j++){var o=opts[j]||{}; if(!o.id)continue;
        var u="https://futbolvicio.xyz/api/stream/"+encodeURIComponent(String(o.id));
        if(seen[u])continue; seen[u]=1;
        streams.push({label:String(o.nombre||o.canal||"Se\u00f1al"),provider:"futbolvicio",url:u,kind:"embed",lang:"es",langLabel:"",quality:"HD"});}
      if(!streams.length)continue;
      out.push({id:"fv-"+ts+"-"+i,title:title,startTs:ts,durationMin:120,sport:"futbol",competition:String(ev.torneo||""),streams:streams});
    }
    return out;
  }
  function agendaMergeDirect(pelis,fv){
    var byKey={},out=[];
    function keyOf(e){return String(e.startTs)+":"+String(e.title||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();}
    function pushAll(list){for(var i=0;i<list.length;i++){var e=list[i],k=keyOf(e);
      if(byKey[k]){var ex=byKey[k],seen={};ex.streams.forEach(function(st){seen[st.url]=1});
        e.streams.forEach(function(st){if(!seen[st.url]){ex.streams.push(st);seen[st.url]=1}});}
      else{byKey[k]=e;out.push(e);}}}
    pushAll(pelis||[]);pushAll(fv||[]);
    out.sort(function(a,b){return a.startTs-b.startTs});
    return out;
  }
  function loadSportsEventsDirect(cb){
    var pending=2,pelis=[],fv=[],doneErr=null;
    function fin(){ if(--pending>0)return;
      var merged=agendaMergeDirect(pelis,fv);
      if(merged.length){sportsEventsCache=merged;sportsLoadedTs=Date.now();cb(null,merged.slice());}
      else cb(doneErr||new Error("Agenda directa sin eventos"),[]);
    }
    directJson("https://pelisjuanita.com/tv/agenda/api-agenda.php",function(e1,d1){ if(e1)doneErr=e1; else {try{pelis=agendaFromPelis(d1)}catch(_){}} fin(); });
    directJson("https://futbolvicio.xyz/api/agenda",function(e2,d2){ if(e2)doneErr=doneErr||e2; else {try{fv=agendaFromFutbolVicio(d2)}catch(_){}} fin(); });
  }
  function loadSportsEvents(cb,forceRefresh){
    if(!forceRefresh&&sportsEventsCache.length&&(Date.now()-sportsLoadedTs)<SPORTS_TTL_MS)return cb(null,sportsEventsCache.slice());
    var base=relayBase();
    var isWebOrigin=!!(w.location&&/^https?:$/i.test(String(w.location.protocol||"")));
    if(base&&isWebOrigin){
      return httpJson("GET",base+"/live/sports-events"+(forceRefresh?"?refresh=1":""),null,function(err,data){
        if(!err&&data&&data.ok&&Array.isArray(data.events)&&data.events.length){
          sportsEventsCache=data.events;sportsLoadedTs=Date.now();return cb(null,sportsEventsCache.slice());
        }
        loadSportsEventsDirect(function(dErr,dEvents){
          if(!dErr&&dEvents&&dEvents.length)return cb(null,dEvents.slice());
          cb(err||dErr||new Error("Agenda no disponible"),sportsEventsCache.slice());
        });
      });
    }
    loadSportsEventsDirect(function(dErr,dEvents){
      if(!dErr&&dEvents&&dEvents.length)return cb(null,dEvents.slice());
      if(!base)return cb(dErr||new Error("Agenda no disponible"),sportsEventsCache.slice());
      httpJson("GET",base+"/live/sports-events"+(forceRefresh?"?refresh=1":""),null,function(err,data){
        if(err||!data||!data.ok||!Array.isArray(data.events))return cb(err||dErr||new Error("Agenda no disponible"),sportsEventsCache.slice());
        sportsEventsCache=data.events;sportsLoadedTs=Date.now();cb(null,sportsEventsCache.slice());
      });
    });
  }
  w.XeArgentinaLive={
    load:function(cb){return loadGroup("argentina",cb);},
    loadGroup:loadGroup,loadAll:loadAll,
    getAll:function(){return unifiedList.slice();},
    getCategories:function(){return categoryList.slice();},
    getByCode:function(code){return findByCodeOrName(code,"");},
    findByCodeOrName:findByCodeOrName,canonicalKey:canonicalKey,
    resolve:resolve,resolveAgenda:resolveAgenda,loadSourceOptions:loadSourceOptions,registerAgendaChannel:registerAgendaChannel,
    reportHealth:reportHealth,loadSportsEvents:loadSportsEvents,
    fallbackLogo:function(chOrName){return(chOrName&&typeof chOrName==="object")?(chOrName.fallbackLogo||badgeUrl(chOrName.name||"TV")):badgeUrl(chOrName);},
    isSupportedChannelCode:function(code){var s=String(code||"");return s.indexOf("ch-")===0||s.indexOf("arg-")===0||s.indexOf("dep-")===0||s.indexOf("yt-")===0||s.indexOf("evt-")===0;}
  };
  setTimeout(function(){loadAll(function(){},false);},400);
})(window);
