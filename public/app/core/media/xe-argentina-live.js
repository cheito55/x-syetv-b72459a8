/* Cargador complementario de TV en vivo y Agenda Deportiva para X-SyEtv Worker v7.22.2 (ES5 compatible) */
(function (w) {
  "use strict";
  var LIVE_LIST_TTL_MS = 600000, SPORTS_TTL_MS = 300000;
  var unifiedList = [], categoryList = [], resolveCache = {}, waiters = [];
  var loaded = false, loadedTs = 0, loading = false, lastFailTs = 0;
  var sportsEventsCache = [], sportsLoadedTs = 0, sportsResolveCache = {}, agendaChannels = {};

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
    if(/\brosario\b/.test(rl)){if(/\btelefe\b/.test(s))return"teleferosario";if(/\b(el tres|canal 3|lt83)\b/.test(s))return"eltresrosario";if(/\bsomos\b/.test(s))return"somosrosario";}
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
    item.country=item.country||(item.primarySource&&item.primarySource.country)||"LATAM";
    item.language=item.language||(item.primarySource&&item.primarySource.language)||"es";
    item.logo=normalizeLogoUrl(item.logo,lbl);
    item.fallbackLogo=badgeUrl(lbl);
    item.sources=Array.isArray(item.sources)?item.sources:[];
    return item;
  }
  function httpJson(method,url,body,cb){
    var XHR=w.XMLHttpRequest||(typeof XMLHttpRequest!=="undefined"?XMLHttpRequest:null);
    if(XHR){try{var xhr=new XHR(),done=false;xhr.open(method,url,true);xhr.timeout=14000;if(body)xhr.setRequestHeader("Content-Type","application/json");xhr.onreadystatechange=function(){if(done||xhr.readyState!==4)return;done=true;if(xhr.status>=200&&xhr.status<300){try{cb(null,JSON.parse(xhr.responseText||"{}"));}catch(e){cb(e,null);}}else cb(new Error("HTTP "+(xhr.status||0)),null);};xhr.onerror=function(){if(!done){done=true;cb(new Error("Error de red"),null);}};xhr.ontimeout=function(){if(!done){done=true;cb(new Error("Tiempo agotado"),null);}};xhr.send(body?JSON.stringify(body):null);return;}catch(_){}}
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
        categoryList=Array.isArray(data.categories)?data.categories:[];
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
  function resolveAgenda(agendaUrl,cb,forceRefresh){
    var target=String(agendaUrl||"").replace(/^\s+|\s+$/g,"");
    if(!target)return cb(new Error("Señal inválida"),null);
    if(!forceRefresh&&sportsResolveCache[target]&&(Date.now()-sportsResolveCache[target].ts)<60000)return cb(null,sportsResolveCache[target].data);
    var base=relayBase();if(!base)return cb(new Error("Sin relay configurado"),null);
    httpJson("GET",base+"/live/sports-resolve?url="+encodeURIComponent(target)+(forceRefresh?"&refresh=1":""),null,function(err,data){
      if(err||!data||!data.ok||!(data.proxyPath||data.url))return cb(err||new Error((data&&data.error)||"Señal aún no disponible"),null);
      sportsResolveCache[target]={ts:Date.now(),data:data};cb(null,data);
    });
  }
  function getPageUrl(agendaUrl){
    var t=String(agendaUrl||"").replace(/^\s+|\s+$/g,"");var b=relayBase();
    if(!t||!b)return "";
    return b+"/live/sports-page?url="+encodeURIComponent(t);
  }
  var prefetchedAt={};
  function prefetchAgenda(urls){
    if(!Array.isArray(urls))return;
    var n=0;
    for(var i=0;i<urls.length&&n<4;i++){
      var u=String(urls[i]||"");if(!u)continue;
      if(prefetchedAt[u]&&Date.now()-prefetchedAt[u]<50000)continue;
      prefetchedAt[u]=Date.now();n++;
      (function(url,delay){setTimeout(function(){try{resolveAgenda(url,function(){},false);}catch(_){}},delay);})(u,n*350);
    }
  }
  function getPageLink(agendaUrl,cb){
    var target=String(agendaUrl||"").replace(/^\s+|\s+$/g,"");
    if(!target)return cb(new Error("Señal inválida"),null);
    var base=relayBase();if(!base)return cb(new Error("Sin relay configurado"),null);
    httpJson("GET",base+"/live/sports-page-link?url="+encodeURIComponent(target),null,function(err,data){
      if(err||!data||!data.ok||!data.pageUrl)return cb(err||new Error((data&&data.error)||"Página no disponible"),null);
      cb(null,data.pageUrl);
    });
  }
  function registerAgendaChannel(ch){if(ch&&ch.channelCode)agendaChannels[String(ch.channelCode)]=ch;}
  function resolve(code,cb,forceRefresh,sourceIndex,explicitAgendaUrl){
    var c=String(code||"").replace(/^\s+|\s+$/g,"");
    var sIdx=(sourceIndex!==undefined&&sourceIndex!==null&&sourceIndex!=="")?Number(sourceIndex):-1;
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
    var ck=c+"::"+(sIdx>=0?sIdx:"auto");
    if(!forceRefresh&&resolveCache[ck]&&(Date.now()-resolveCache[ck].ts)<90000)return cb(null,resolveCache[ck].data);
    var base=relayBase();if(!base)return cb(new Error("Sin relay configurado"),null);
    httpJson("GET",base+"/live/resolve?code="+encodeURIComponent(c)+(sIdx>=0?"&sourceIndex="+encodeURIComponent(String(sIdx)):""),null,function(err,data){
      if(err||!data||!data.ok)return cb(err||new Error((data&&data.error)||"Canal no disponible"),null);
      resolveCache[ck]={ts:Date.now(),data:data};cb(null,data);
    });
  }
  function reportHealth(streamUrl,ok){var base=relayBase();if(base&&streamUrl)httpJson("POST",base+"/live/report-health",{url:streamUrl,ok:Boolean(ok)},function(){});}
  function loadSportsEvents(cb,forceRefresh){
    if(!forceRefresh&&sportsEventsCache.length&&(Date.now()-sportsLoadedTs)<SPORTS_TTL_MS)return cb(null,sportsEventsCache.slice());
    var base=relayBase();if(!base)return cb(new Error("Sin relay configurado"),[]);
    httpJson("GET",base+"/live/sports-events"+(forceRefresh?"?refresh=1":""),null,function(err,data){
      if(err||!data||!data.ok||!Array.isArray(data.events))return cb(err||new Error("Agenda no disponible"),[]);
      sportsEventsCache=data.events;sportsLoadedTs=Date.now();cb(null,sportsEventsCache.slice());
    });
  }
  w.XeArgentinaLive={
    load:function(cb){return loadGroup("argentina",cb);},
    loadGroup:loadGroup,loadAll:loadAll,
    getAll:function(){return unifiedList.slice();},
    getCategories:function(){return categoryList.slice();},
    getByCode:function(code){return findByCodeOrName(code,"");},
    findByCodeOrName:findByCodeOrName,canonicalKey:canonicalKey,
    resolve:resolve,resolveAgenda:resolveAgenda,getPageLink:getPageLink,getPageUrl:getPageUrl,prefetchAgenda:prefetchAgenda,registerAgendaChannel:registerAgendaChannel,
    reportHealth:reportHealth,loadSportsEvents:loadSportsEvents,
    fallbackLogo:function(chOrName){return(chOrName&&typeof chOrName==="object")?(chOrName.fallbackLogo||badgeUrl(chOrName.name||"TV")):badgeUrl(chOrName);},
    isSupportedChannelCode:function(code){var s=String(code||"");return s.indexOf("ch-")===0||s.indexOf("arg-")===0||s.indexOf("dep-")===0||s.indexOf("yt-")===0||s.indexOf("evt-")===0;}
  };
  setTimeout(function(){loadAll(function(){},false);},400);
})(window);
