!function(){"use strict";var t=!1;function i(){return false;}function a(){}function n(e,t,i){var a=document.createElement(e);if("img"===e){a.decoding="async";}return t&&(a.className=t),null!=i&&(a.textContent=i),a}function r(e){return document.getElementById(e)}function o(e){for(;e.firstChild;)e.removeChild(e.firstChild)}function l(e,t,i,a,n){return e.style.position="absolute",e.style.left=t+"px",e.style.top=i+"px",void 0!==a&&(e.style.width=a+"px"),void 0!==n&&(e.style.height=n+"px"),e}function s(e,t){for(;e&&e!==document;){if(1===e.nodeType&&e.matches&&e.matches(t))return e;e=e.parentNode}return null}function d(e){return e<10?"0"+e:""+e}function c(e){return(e=String(e).toLowerCase()).normalize&&(e=e.normalize("NFD").replace(/[\u0300-\u036f]/g,"")),e}var p=["Acción","Drama","Comedia","Suspenso","Aventura","Animación","Familiar","Ciencia ficción"],u=[],f={Destacado:"destacado","Película":"pelicula",Serie:"serie",Gratis:"gratis",Infantil:"infantil",UHD:"uhd",Extra:"extra"};function v(e,t,i){for(var a=1;a<=t;a++){var n=p[(i+a)%p.length],r=p[(i+a+3)%p.length];u.push({id:u.length+1,title:"Cargando…",category:f[e]||"",score:(7.9+(i+a)%16/10).toFixed(1),year:2018+(i+a)%9,duration:1+(i+a)%2+" h "+(10+(7*i+5*a)%45)+" min",genres:n===r?[n]:[n,r],director:"",actors:"",synopsis:"",kind:e.toLowerCase()})}}v("Destacado",5,1),v("Película",7,2),v("Serie",7,3),v("Gratis",5,4),v("Infantil",8,5),v("UHD",4,6),v("Extra",4,7);var h=window.XUPERTV_API||{},m=/[?&]service=([^&]+)/.exec(window.location.search||"");m&&(h.devServiceUrl=decodeURIComponent(m[1]));var g={loading:!1,source:"demo",error:null},y={refreshing:!1,lastSync:0,roots:0,error:null},b=["featured","movies","series","anime","kids","explorar","free"];function getActiveVodRoots(){return xeAdultEnabled()?b.concat(["adult"]):b;}function C(e){if("[object Array]"===Object.prototype.toString.call(e))return e;if(!e)return[];for(var t=["items","movies","results","recommendList","movieList","totalMovieList","programList","data"],i=0;i<t.length;i++){if("[object Array]"===Object.prototype.toString.call(e[t[i]]))return e[t[i]];if(e[t[i]]&&"object"==typeof e[t[i]]){var a=C(e[t[i]]);if(a.length)return a}}return[]}function w(e){var t=h[e+"Url"];if(t)return String(t);var i=String(h.baseUrl||"").replace(/\/$/,""),a=String(h[e+"Path"]||"");return i&&a?i+("/"===a.charAt(0)?a:"/"+a):""}function S(){var e=h.session||{};return{userId:String(e.userId||""),userToken:String(e.userToken||""),portalCode:String(e.portalCode||""),homePageCode:String(e.homePageCode||""),version:String(e.version||"4.34.4")}}function x(){var e=S();return!!(e.userId&&e.userToken&&e.portalCode)}function _(e,t){var i=S();return"catalog"===e?{userId:i.userId,userToken:i.userToken,portalCode:i.portalCode,homePageCode:i.homePageCode,version:i.version}:"search"===e?{userToken:i.userToken,userId:i.userId,portalCode:i.portalCode,columnId:"",value:t||"",type:"",pageSize:20,pageNum:1,filter:""}:{userToken:i.userToken,userId:i.userId,portalCode:i.portalCode,programId:t}}function L(e){return e?(e=String(e),/^https?:\/\//i.test(e)||0===e.indexOf("data:")?e:h.imageBaseUrl?String(h.imageBaseUrl).replace(/\/$/,"")+"/"+e.replace(/^\//,""):e):""}function k(e,t){return null==e||""===e?t:String(e)}function I(e){if(!e)return false;if("movie"===e.type||"pelicula"===e.type||"película"===e.type||"movie"===e.kind||"película"===e.kind)return false;if("teleplay"===e.type||"series"===e.type||"serie"===e.kind)return true;if(e.category&&-1!==e.category.toLowerCase().indexOf("serie"))return true;if(e.seasons&&e.seasons.length>1)return true;if(e.episodes&&e.episodes.length>1)return true;if(e.volumeCount&&parseInt(e.volumeCount,10)>1)return true;if(e.volumnCount&&parseInt(e.volumnCount,10)>1)return true;return false;}function T(e,t){var rawG=(e=e||{}).genres||e.genre||e.tags||e.tag||[];"string"==typeof rawG&&(rawG=rawG.split(","));"[object Array]"!==Object.prototype.toString.call(rawG)&&(rawG=[]);for(var a=[],n=0;n<rawG.length;n++){var gItem=String("string"==typeof rawG[n]?rawG[n]:rawG[n].name||"").trim();gItem&&a.push(gItem);}var r=e.duration||e.runtime||e.runtimeMinutes||"";"number"==typeof r&&(r=Math.floor(r/60)+" h "+r%60+" min");var o=k(e.type||e.programType,""),l="teleplay"===o||"series"===o||"serie"===c(k(e.kind||"",""))||-1!==c(k(e.category||"","")).indexOf("serie")||e.episodes&&e.episodes.length>0||e.seasons&&e.seasons.length>0||e.volumeCount&&parseInt(e.volumeCount,10)>1||e.volumnCount&&parseInt(e.volumnCount,10)>1;var tagsStr=e.tags?(typeof e.tags==="string"?e.tags:(Array.isArray(e.tags)?e.tags.join(", "):"")):(e.tag||"");var audioVal=e.audio||e.audioInfo||e.language||e.languages||e.dubLanguage||e.voiceLanguage||"";if(!audioVal&&/bra[sz]il|portug/i.test((e.country||e.originalCountry||"")+" "+(e.title||e.name||""))){audioVal="Portugués";}return{id:k(e.id||e.contentId||e.vodId||e.programId||e.program_id||e.tmdb_id,"api-"+t),contentId:k(e.contentId||e.id||"",""),rawType:k(e.rawType||(l?"0":"1"),l?"0":"1"),title:k(e.title||e.name||e.programName||e.programTitle||e.original_title,"Sin título"),category:c(k(e.category||e.section||e.collection||e.homeSection,"")),score:k(e.score||e.vote_average||e.rating||e.movieRate||e.programScore,"—"),year:k((e.year&&e.year!=="—")?e.year:(e.release_year||e.programYear||(e.releaseDate||e.releaseTime||e.release_date||"").slice(0,4)||(String(e.row||"").match(/\b(19\d\d|20\d\d)\b/)||[0,"—"])[1]),"—"),duration:k(r,"—"),genres:a.length?a:["Sin clasificar"],tags:tagsStr,audio:audioVal||"",director:k(e.director,"—"),actors:k(e.actors||e.actorDisplay||e.cast,"—"),synopsis:k(e.synopsis||e.overview||e.description||e.programUpdateContent,"Sin sinopsis disponible."),kind:l?"serie":k(e.kind||e.media_type,"película"),poster:L(e.poster||e.posterUrl||e.poster_url||e.poster_path||e.image||e.imageUrl||e.cover||e.coverUrl||e.programPoster||e.programImage||(e.posterList&&e.posterList[0]&&(e.posterList[0].fileUrl||e.posterList[0].url))||""),landscape:L(e.landscape||e.landscapeUrl||e.landscape_url||e.wideImage||e.bannerImage||e.backdrop||e.poster),backdrop:L(e.backdrop||e.backdropUrl||e.backdrop_url||e.backdrop_path||e.landscape||e.poster),isAdult:!!(e.isAdult),columnId:e.columnId||null,ageRating:k(e.ageRating||e.ratingLevel||"",""),streamUrl:e.streamUrl||e.stream_url||"",type:o||(l?"teleplay":"movie"),row:k(e.row,""),alias:k(e.alias,""),country:k(e.country||e.originalCountry,""),releaseDate:k(e.releaseDate||e.releaseTime,""),tagline:k(e.tagline||e.viewPoint,""),volumeCount:parseInt(e.volumeCount||e.volumnCount,10)||0,updateCount:parseInt(e.updateCount,10)||0,episodes:e.episodes||[],seasons:e.seasons||[],moreAudio:void 0!==e.moreAudio?e.moreAudio:0,moreSubtitle:void 0!==e.moreSubtitle?e.moreSubtitle:0,_catOrder:e._catOrder||null,_portal:!0===e.portal||!0===e._portal||h&&"portal"===h.mode&&String(e.id||"").length>10}}function E(e,t,i){i=i||{};var a=new XMLHttpRequest,n=!1,r=parseInt(h.timeoutMs,10)||1e4;function o(e,i){n||(n=!0,t(e,i))}a.open(i.method||"GET",e,!0),a.timeout=r;var l=h.headers||{};for(var s in l)Object.prototype.hasOwnProperty.call(l,s)&&a.setRequestHeader(s,l[s]);void 0===i.body||l["Content-Type"]||l["content-type"]||a.setRequestHeader("Content-Type","application/json;charset=utf-8"),a.onreadystatechange=function(){if(4===a.readyState)if(a.status<200||a.status>=300)o("HTTP "+a.status);else try{o(null,JSON.parse(a.responseText))}catch(e){o("La API no devolvió JSON válido")}},a.onerror=function(){o("Error de red o CORS")},a.ontimeout=function(){o("Tiempo de espera agotado")};try{a.send(void 0===i.body?null:JSON.stringify(i.body))}catch(e){o(e.message||"No se pudo iniciar la petición")}}/* Filas con el nombre del portal (Netflix, HBO Max, Familia, Suspenso…), por categoría: {pelicula:[{name,ids}], …} */
var xeShelves=xeLoadShelves();
function xeLoadShelves(){try{var r=localStorage.getItem("xuper_home_shelves_v1");if(r){var p=JSON.parse(r);if(p&&"object"==typeof p)return p}}catch(e){}return{}}
function xeSaveShelves(){try{localStorage.setItem("xuper_home_shelves_v1",JSON.stringify(xeShelves))}catch(e){}}
function xeShelfRows(ck,maxRows){var list=xeShelves[ck];if(!list||!list.length)return[];var map={};for(var i=0;i<u.length;i++)map[String(u[i].id)]=u[i];var rows=[];for(var s=0;s<list.length;s++){var items=[];for(var j=0;j<list[s].ids.length;j++){var it=map[String(list[s].ids[j])];it&&items.push(it)}if(items.length>=3)rows.push({title:list[s].name,items:items.slice(0,20)})}return rows.slice(0,maxRows||12)}
function saveCachedCatalog(items){try{if(!items||!items.length)return;var want={},k,si,sj;for(k in xeShelves){var sl=xeShelves[k]||[];for(si=0;si<sl.length;si++)for(sj=0;sj<sl[si].ids.length&&sj<20;sj++)want[String(sl[si].ids[sj])]=!0}var toSave=[];for(var i=0;i<items.length&&toSave.length<450;i++){var it=items[i];if(it&&it.id&&(i<220||want[String(it.id)])&&!(typeof isAdultVodItem==="function"&&isAdultVodItem(it))){toSave.push({id:it.id,title:it.title||it.name||"",poster:it.poster||it.cover||"",landscape:it.landscape||it.backdrop||"",backdrop:it.backdrop||it.landscape||"",category:it.category||"",kind:it.kind||"",type:it.type||"",score:it.score||"",year:it.year||"",duration:it.duration||"",genres:it.genres||[],audio:it.audio||"",country:it.country||"",synopsis:String(it.synopsis||"").slice(0,220),_catOrder:it._catOrder||null,_portal:!!it._portal});}}localStorage.setItem("xuper_live_catalog_v3",JSON.stringify(toSave));}catch(e){}}
function loadCachedCatalog(){try{var raw=localStorage.getItem("xuper_live_catalog_v3");if(raw){var parsed=JSON.parse(raw);if(Array.isArray(parsed)&&parsed.length)return parsed;}}catch(e){}return null;}
function preloadCatalogPosters(list){try{var srcList=Array.isArray(list)&&list.length?list:u;if(!srcList||!srcList.length)return;var seen={},count=0,max=16;for(var idx=0;idx<srcList.length&&count<max;idx++){var it=srcList[idx];if(!it)continue;var rawUrl=(idx<4?(it.landscape||it.backdrop||it.poster):(it.poster||it.landscape))||"";var safe=rawUrl?xeSafeUrl(rawUrl):"";if(!safe||seen[safe])continue;seen[safe]=!0;count++;var im=new Image();im.decoding="async";if("fetchPriority"in im)im.fetchPriority="high";im.src=safe;}}catch(_){}}
function M(e,t,i){if(!e.length)return!1;var __sigBefore="portal"===t?xeCatalogSig():"";for(var a={},n=0;n<u.length;n++)a[String(u[n].id)]=u[n];u.splice(0,u.length);for(var o=0;o<e.length;o++){var l=T(e[o],o+1);i&&!1!==e[o].portal&&(l._portal=!0);var d=a[String(l.id)];d&&(d.episodes&&(l.episodes=d.episodes),d.seasons&&(l.seasons=d.seasons),d._detailsLoaded&&(l._detailsLoaded=!0),!l.streamUrl&&d.streamUrl&&(l.streamUrl=d.streamUrl)),u.push(l)}if(ke.detail){for(var c=!1,p=0;p<u.length;p++)if(String(u[p].id)===String(ke.detail.id)){ke.detail=u[p],c=!0;break}c||(ke.detail=u[0])}return g.source=t,g.error=null,("portal"===t||"api"===t)&&saveCachedCatalog(u),function(){if(Ie&&("portal"!==t||(xeCatalogSig()!==__sigBefore||window.__xeShelvesChanged)&&xeCanRefreshHomeNow())){var e=r("home-tabs"),tExp=!(!e||!e.classList.contains("is-expanded")||e.classList.contains("is-collapsed")),iTab=!(!ke.focus||void 0===ke.focus._tab),aNot=!(!ke.focus||!s(ke.focus,"#home-notify")),nPg=!(!ke.focus||!s(ke.focus,".home-page"));if(window.__xeHomeNeedsRebuild=!1,Te=[],Ee=[],Ke(),Ze(ke.tab,!1),"home"===ke.screen){if(iTab&&Ee[ke.tab])Fe(Ee[ke.tab],!0);else if(aNot){var o=Be(r("home-notify"));o&&Fe(o,!0)}else if(nPg){var l=Te[_e[ke.tab].page],d=l?Be(l):null;d&&Fe(d,!0)}if(tExp&&e){e.classList.add("is-expanded"),e.classList.remove("is-collapsed");var c=document.querySelector(".home-sidebar-bg");c&&c.classList.add("is-on")}}}else if(Ie&&"portal"===t&&(xeCatalogSig()!==__sigBefore||window.__xeShelvesChanged)){var _curP=(_e[ke.tab]&&_e[ke.tab].page>=0)?_e[ke.tab].page:0;window.__xeHomeNeedsRebuild=(0!==_curP);for(var _gp in Ge){if(Object.prototype.hasOwnProperty.call(Ge,_gp)&&Number(_gp)!==_curP&&Te[_gp]){delete Ge[_gp];Te[_gp].textContent="";}}}}(),!0}function q(e,t,i){var a,n=[];if(e)for(a=0;a<u.length;a++){-1!==c(u[a].category||"").split(",").indexOf(e)&&n.push(u[a])}if(n.length||(n=u.slice(i,i+t)),n.length||(n=u.slice(0,t)),n.length<t&&u.length){var r={};for(a=0;a<n.length;a++)r[String(n[a].id)]=!0;for(var o=0;n.length<t&&o<2*u.length;){var l=u[o%u.length];o++,r[String(l.id)]||(n.push(l),r[String(l.id)]=!0)}}return n}function O(){var e=window.XUPERTV_CATALOG;return e?C(e):[]}function A(){return!window.PalmServiceBridge||window.webOS&&window.webOS.service||(window.webOS=window.webOS||{},window.webOS.service={request:function(e,t){t=t||{};var i=new window.PalmServiceBridge;i.onservicecallback=function(e){var i;try{i=JSON.parse(e)}catch(t){i={returnValue:!1,errorText:e}}!1===i.returnValue?t.onFailure&&t.onFailure(i):t.onSuccess&&t.onSuccess(i)};var a=t.method?e.replace(/\/$/,"")+"/"+t.method:e;return i.call(a,JSON.stringify(t.parameters||{})),i}}),!!(window.webOS&&window.webOS.service&&window.webOS.service.request)}function D(e,t,n){if(window.XuperTizenBridge&&window.XuperTizenBridge.call){return window.XuperTizenBridge.call(e,t,function(err,res){if(n)n(err,res);}),!0;}if(n)n("Servicio no disponible",null);return!1;}function P(e){var t={},i=[],a={},ord={};var rootMap={featured:"destacado",movies:"pelicula",series:"serie",anime:"anime",kids:"infantil",explorar:"explorar",free:"gratis",adult:"adult"};function n(e,catKey,idx){if(e&&e.id){var n=String(e.id);if(t[n]){var r=t[n];for(var o in e)Object.prototype.hasOwnProperty.call(e,o)&&""!==e[o]&&"—"!==e[o]&&null!==e[o]&&void 0!==e[o]&&(r[o]=e[o])}else t[n]=e,i.push(n);ord[n]=ord[n]||{};if(catKey&&void 0===ord[n][catKey])ord[n][catKey]=idx;var l=String(e.category||"").split(",");a[n]=a[n]||{};for(var s=0;s<l.length;s++)l[s]&&(a[n][l[s]]=!0);catKey&&(a[n][catKey]=!0)}}var activeRoots=getActiveVodRoots();for(var r=0;r<activeRoots.length;r++){var rk=activeRoots[r],ck=rootMap[rk]||rk;for(var o=e[rk]||[],l=0;l<o.length;l++)o[l].portal=!0,n(o[l],ck,l)}if(i.length){for(var s=[],d=0;d<i.length;d++){var c=t[i[d]];c.category=Object.keys(a[i[d]]).join(","),c._catOrder=ord[i[d]]||{},s.push(c)}for(var p=function(){for(var e=O(),t=[],i=0;i<e.length;i++)if(e[i]&&e[i].streamUrl){var a={};for(var n in e[i])Object.prototype.hasOwnProperty.call(e[i],n)&&(a[n]=e[i][n]);a.category="demo",a.portal=!1,t.push(a)}return t}(),u=0;u<p.length;u++)s.push(p[u]);s.length&&M(s,"portal",!0)}}function N(){if(!y.refreshing){if("player"===ke.screen&&(y.deferN=(y.deferN||0)+1)<=6){setTimeout(N,3e4);return}y.deferN=0;y.refreshing=!0,y.error=null;var e={},t=0,roots=getActiveVodRoots(),failed=[],liveOk=0,newShelves={};var inflight=0,finished=!1;function fin(){y.refreshing=!1,y.lastSync=Date.now();if(!liveOk){xeScheduleLiveRetry();return}for(var fi=0;fi<failed.length;fi++)e[failed[fi]]=xeKeepRootFromCurrent(failed[fi]);failed.length?xeScheduleLiveRetry():(y.retries=0);y.lastLiveSync=Date.now();y.lastLiveDay=(new Date).getFullYear()*1e4+((new Date).getMonth()+1)*100+(new Date).getDate();var oldShelfSig=JSON.stringify(xeShelves);for(var sk in newShelves)xeShelves[sk]=newShelves[sk];window.__xeShelvesChanged=oldShelfSig!==JSON.stringify(xeShelves);xeSaveShelves();P(e);window.__xeShelvesChanged=!1;return}function pump(){while(inflight<3&&t<roots.length){var a=roots[t++];inflight++;D("home",{root:a},function(a){return function(err,n){!err&&n&&!1!==n.returnValue&&!n.fallback&&n.items&&n.items.length?(e[a]=n.items,y.roots++,"free"!==a&&liveOk++,n.shelves&&n.shelves.length&&(newShelves[xeRootKey(a)]=n.shelves)):(err||n&&n.fallback)&&(failed.push(a),err&&(y.error=err));inflight--;setTimeout(pump,50)}}(a))}if(!inflight&&t>=roots.length&&!finished){finished=!0;fin()}}pump()}}
/* La lista de fábrica del repo (xe-vod-index.js) solo sirve para arrancar sin conexión. Si el portal
   no respondió, N() NO la toma como "lo de hoy": conserva lo último que sí vino en vivo y reintenta. */
function xeRootKey(root){return{featured:"destacado",movies:"pelicula",series:"serie",anime:"anime",kids:"infantil",explorar:"explorar",free:"gratis",adult:"adult"}[root]||root}
function xeKeepRootFromCurrent(root){var map={featured:"destacado",movies:"pelicula",series:"serie",anime:"anime",kids:"infantil",explorar:"explorar",free:"gratis",adult:"adult"},ck=map[root]||root,out=[];for(var i=0;i<u.length;i++){var it=u[i];if(it&&-1!==String(it.category||"").split(",").indexOf(ck))out.push(it)}out.sort(function(x,y2){var ox=x._catOrder&&void 0!==x._catOrder[ck]?x._catOrder[ck]:999999,oy=y2._catOrder&&void 0!==y2._catOrder[ck]?y2._catOrder[ck]:999999;return ox-oy});return out}
function xeScheduleLiveRetry(){y.retries=(y.retries||0)+1;var waits=[30,90,180,300];if(y.retries>waits.length)return;setTimeout(N,waits[y.retries-1]*1e3)}
/* Firma del catálogo: ids y posición en cada categoría. Sirve para saber si lo que llegó cambia lo que se ve. */
function xeCatalogSig(){var out=[];for(var i=0;i<u.length;i++){var it=u[i];if(!it)continue;var o=it._catOrder||{},k,ps=[];for(k in o)Object.prototype.hasOwnProperty.call(o,k)&&ps.push(k+o[k]);out.push(String(it.id)+":"+ps.join("."))}return out.join(",")}
/* Redibuja el inicio con lo recién llegado solo si estás en el inicio y el foco está en el menú (o no hay foco):
   así no se mueve nada mientras recorres una fila. */
function xeCanRefreshHomeNow(){try{if("home"!==ke.screen)return!1;if(0===ke.tab&&(($&&($.classList.contains("is-preview-playing")||$.classList.contains("is-preview-loading")))||(window.CactusLiveTV&&window.CactusLiveTV.active&&window.CactusLiveTV.active())))return!1;var f=ke.focus;return!f||void 0!==f._tab}catch(e){return!1}}function xeLocalDayKey(){var d=new Date;return d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate()}function xeFlushPendingHomeRebuild(keepTab){if(window.__xeKeepLiveOnTransition||!window.__xeHomeNeedsRebuild||!Ie||"home"!==ke.screen)return!1;window.__xeHomeNeedsRebuild=!1;var e=r("home-tabs"),tExp=!(!e||!e.classList.contains("is-expanded")||e.classList.contains("is-collapsed"));Te=[];Ee=[];Ke();Ze(ke.tab,!1);if(keepTab&&Ee[ke.tab])Fe(Ee[ke.tab],!0);else if(!keepTab){var pg=_e[ke.tab]&&Te[_e[ke.tab].page],fc=pg?(pg._firstFocus||Be(pg)):Ee[ke.tab];fc&&Fe(fc,!0)}if(tExp&&e){e.classList.add("is-expanded"),e.classList.remove("is-collapsed");var bg=document.querySelector(".home-sidebar-bg");bg&&bg.classList.add("is-on")}return!0}function xeMaybeRefreshPortal(force){if(y.refreshing||!y.rootsLoaded||"player"===ke.screen)return;var today=xeLocalDayKey(),staleAge=y.lastLiveSync&&(Date.now()-y.lastLiveSync>1800000);if(force||today!==y.lastLiveDay||staleAge)N();}
function R(){if(u&&u.length&&("cache"===g.source||"portal"===g.source)){setTimeout(function(){if(!y.rootsLoaded){y.rootsLoaded=!0;N();}},200);return;}var e=window.XUPERTV_PORTAL,t=e?C(e):[],cached=loadCachedCatalog();if(cached&&cached.length){var seen={},merged=[];for(var ci=0;ci<cached.length;ci++){var cid=String(cached[ci].id);if(cid&&!seen[cid]){seen[cid]=!0;merged.push(cached[ci]);}}for(var bi=0;bi<t.length;bi++){var bid=String(t[bi].id);if(bid&&!seen[bid]){seen[bid]=!0;merged.push(t[bi]);}}t=merged;}t.length&&M(t,"portal-snapshot",!0);if(!t.length&&!e&&"function"===typeof window.__xeLoadBundledStore){window.__xeLoadBundledStore("vod",function(ok){if(ok&&!y.rootsLoaded&&"cache"!==g.source&&"portal"!==g.source&&window.XUPERTV_PORTAL){var snap=C(window.XUPERTV_PORTAL);snap.length&&M(snap,"portal-snapshot",!0);}});}setTimeout(function(){if(!y.rootsLoaded){y.rootsLoaded=!0;N();}},200);}function U(e,t){return M(O(),e||"bundled")?(t&&(g.error=t),!0):(g.error=t||"No hay catálogo local ni remoto",!1)}function F(){if(h.enabled)if("portal"!==h.mode)if("static"!==h.mode){var e=w("catalog");"xuper"!==h.mode||x()?e?(g.loading=!0,E(e,function(e,t){g.loading=!1;var i=function(e){if(!e||"object"!=typeof e)return"";var t=e.returnCode||e.code||e.errorCode||"",i=e.errorMessage||e.message||e.msg||"";return t||i?(t?String(t)+": ":"")+(i?String(i):"La API rechazó la petición"):""}(t);if(e||i||!M(C(t),"api")){var a=e||i||"La API no devolvió películas";U("bundled-fallback",a)||(g.error=a)}},"xuper"===h.mode?{method:"POST",body:_("catalog")}:null)):h.useBundledCatalog?U("bundled",null):g.error="Falta baseUrl/catalogUrl del catálogo autorizado":g.error="Falta la sesión de X-SyEtv (userId, userToken y portalCode)"}else U("bundled",null);else R()}function B(e,t){var i=T(t,e.id);for(var a in i)Object.prototype.hasOwnProperty.call(i,a)&&"—"!==i[a]&&""!==i[a]&&"Sin sinopsis disponible."!==i[a]&&(e[a]=i[a])}function H(e,t){if(t=t||function(){},!e)return t(null);if(e._detailsLoaded)return t(e);if(e._detailLoading)return e._detailWait=e._detailWait||[],void e._detailWait.push(t);if("portal"===h.mode&&e._portal)return e._detailLoading=!0,e._detailWait=[t],void D("detail",{contentId:e.id},function(t,i){e._detailLoading=!1;e._detailsLoaded=!0;if(!t&&i&&!1!==i.returnValue&&i.item){B(e,i.item),e.episodes=i.episodes||[],e.seasons=i.seasons||[],e.seasonId||(e.seasonId=e.id),xeEnrichEpisodeTitles(e);e.seasons&&e.seasons.length&&e.seasons.sort(function(e,t){return(parseInt(e.number,10)||0)-(parseInt(t.number,10)||0)});if((!e.seasons||!e.seasons.length)&&I(e)){var a=1,n=/S(\d+)/i.exec(e.alias||"")||/T(\d+)/i.exec(e.title||"");n&&(a=parseInt(n[1],10)||1),e.seasons=[{id:e.id,number:a}]}if(e.seasons&&e.seasons.length){for(var r=0,o=0;o<e.seasons.length;o++)if(e.seasons[o].id===e.id){r=o;break}ke.detailSeason=r}e.episodes&&e.episodes.length&&!ke.detailEpisode&&(ke.detailEpisode=e.episodes[0])}var l=e._detailWait||[];e._detailWait=[];var hadWaiter=l.length>0;for(var s=0;s<l.length;s++)l[s](e);if(ke.detail===e&&"detail"===ke.screen){var curKind=ke.focus&&void 0!==ke.focus._kind?ke.focus._kind:null;var curSeason=ke.focus&&ke.focus.classList&&ke.focus.classList.contains("detail-season");xePtKeepFocus(e);if(curSeason&&Y){var sBtn=Y.querySelector(".detail-season");sBtn&&Fe(sBtn);}if(!hadWaiter&&!(pe&&pe.src&&!pe.paused)&&!window.__vodLoadingKey)fn(e,ke.detailEpisode);}});var i=w("detail");return h.enabled&&i&&("xuper"!==h.mode||x())?(e._detailLoading=!0,void E(i.replace("{id}",encodeURIComponent(e.id)),function(i,a){if(e._detailLoading=!1,!i){var n=C(a),r=n.length?n[0]:a&&(a.item||a.movie||a);var hasWaiter=typeof t==="function"&&t.toString().length>14;r&&"object"==typeof r&&(B(e,r),e._detailsLoaded=!0,xeEnrichEpisodeTitles(e),ke.detail===e&&"detail"===ke.screen&&(xePtKeepFocus(e),hasWaiter||(pe&&pe.src&&!pe.paused)||window.__vodLoadingKey||fn(e,ke.detailEpisode)))}t(e)},"xuper"===h.mode?{method:"POST",body:_("detail",e.id)}:null)):t(e)}var z=[];!function(){if(window.__BUNDLED_CHANNELS&&window.__BUNDLED_CHANNELS.length>0){z=window.__BUNDLED_CHANNELS.slice();return;}try{var lc=localStorage.getItem("xuper_live_channels_v1");if(lc){var lp=JSON.parse(lc);if(Array.isArray(lp)&&lp.length){z=lp;return;}}}catch(_){}z.push({index:1,name:"Cargando canales…",now:"",next:"",time:""})}();var V,j,W,$,X,Q,G,J,K,Y,Z,ee,te,ie,ae,ne,re,oe,le,se,de,ce,pe,ue,fe,ve,he,me,ge,ye,be,Ce,we,Se;var xe={
tv:'<svg viewBox="0 0 33 33" aria-hidden="true"><rect x="4" y="7" width="25" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 29h9M16.5 25v4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
thumb:'<svg viewBox="0 0 33 33" aria-hidden="true"><path d="M16.5 4.5l3.7 7.4 8.2 1.2-5.9 5.8 1.4 8.2-7.4-3.9-7.4 3.9 1.4-8.2-5.9-5.8 8.2-1.2z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/></svg>',
film:'<svg viewBox="0 0 33 33" aria-hidden="true"><rect x="4" y="6" width="25" height="21" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M4 12h25M10 6v6m7-6v6m7-6v6M10 27v-6m7 6v-6m7 6v-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
strip:'<svg viewBox="0 0 33 33" aria-hidden="true"><rect x="5" y="5" width="23" height="23" rx="2.5" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M5 12h23M5 20h23M12 5v7m9-7v7m-9 8v8m9-8v8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>',
kids:'<svg viewBox="0 0 33 33" aria-hidden="true"><circle cx="16.5" cy="17" r="11.5" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M12 15h.1m8.8 0h.1M12.5 21c2.2 2.2 5.8 2.2 8 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M9 7l2-2m13 2-2-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
anime:'<svg viewBox="0 0 33 33" aria-hidden="true"><path d="M16.5 4.5l2.2 7 7.3-2.2-2.2 7.2 6.7 3.4-7 2.1-.1 7.4-6.9-3.6-6.8 3.6-.1-7.4-7-2.1 6.7-3.4-2.2-7.2 7.3 2.2z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
compass:'<svg viewBox="0 0 33 33" aria-hidden="true"><circle cx="16.5" cy="16.5" r="11.5" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M21.8 11.2l-3.1 7.5-7.5 3.1 3.1-7.5z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/></svg>',
novel:'<svg viewBox="0 0 33 33" aria-hidden="true"><path d="M4.5 7h9c2 0 3.5.8 4.5 2.2C19 7.8 20.5 7 22.5 7h6v21h-6c-2 0-3.5.8-4.5 2-1-1.2-2.5-2-4.5-2h-9z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M18 9v20" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
history:'<svg viewBox="0 0 33 33" aria-hidden="true"><circle cx="17" cy="17" r="11.5" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M17 10v7l5 3M5 9v6h6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg>',
fav:'<svg viewBox="0 0 33 33" aria-hidden="true"><path d="M16.5 28S4.5 21 4.5 12.8a6.2 6.2 0 0 1 12-2.1 6.2 6.2 0 0 1 12 2.1C28.5 21 16.5 28 16.5 28z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/></svg>',
globe:'<svg viewBox="0 0 33 33" aria-hidden="true"><circle cx="16.5" cy="16.5" r="11.5" fill="none" stroke="currentColor" stroke-width="2.1"/><path d="M5 16.5h23M16.5 5c3.2 3.2 4.8 7 4.8 11.5S19.7 24.8 16.5 28M16.5 5c-3.2 3.2-4.8 7-4.8 11.5s1.6 8.3 4.8 11.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>'
},_e=[{label:"TV",page:0,icon:"tv"},{label:"Destacados",page:1,icon:"thumb"},{label:"Películas",page:2,icon:"film"},{label:"Series",page:3,icon:"strip"},{label:"Kids",page:4,icon:"kids"},{label:"Anime",page:5,icon:"anime"},{label:"Explorar",page:6,icon:"compass"},{label:"Buscador de Internet",page:-3,icon:"globe"}],Le=[{id:"history",label:"Mi lista (Historial y Favoritos)"},{id:"playback",label:"Configuración global de reproducción"},{id:"cr",label:"Contenido adulto"},{id:"parent",label:"Configuraciones del Control Parental"},{id:"bridge",label:"Conexión y configuración"}],VOD_RES_KEYS=["auto","1080","720","480"],XE_BOOST_KEYS=["off","low","med","high"],XE_BOOST_LABELS={off:"Normal",low:"Medio",med:"Alto",high:"Máximo"},ke={screen:"welcome",tab:0,channel:0,focus:null,detail:null,detailReturn:null,detailRange:0,detailSeason:0,detailNeedsRebuild:!1,playerReturn:null,playerMode:"live",playerItem:null,playerEpisode:null,playerSeasonIndex:0,episodeBrowserOpen:!1,browserSeason:0,streamError:"",streamMode:"normal",trackIndex:0,channelsOpen:!1,infobar:!0,infoTimer:null,searchQuery:"",searchNumeric:!1,searchSeq:0,searchFocus:null,playback:{screen:1,audio:0,resolution:0,subLang:0,size:0,style:0,subtitle:!0,boost:0},crOn:!1,favs:{}};
(function(){try{var raw=localStorage.getItem("xuper_global_playback_v1");if(raw){var p=JSON.parse(raw);if(p&&"object"==typeof p){for(var k in ke.playback)if(Object.prototype.hasOwnProperty.call(p,k))ke.playback[k]=p[k];}}window.__xePreferredAudioIdx=Number(ke.playback&&ke.playback.audio)||0;var savedRes=String(localStorage.getItem("xuper_vod_resolution")||"").toLowerCase().trim();if(savedRes){var rIdx=VOD_RES_KEYS.indexOf(savedRes);if(rIdx>=0)ke.playback.resolution=rIdx;}window.__xuperVodRes=VOD_RES_KEYS[ke.playback.resolution]||"auto";var savedBoost=String(localStorage.getItem("xuper_audio_boost")||"").toLowerCase().trim();if(savedBoost&&XE_BOOST_KEYS.indexOf(savedBoost)>=0)ke.playback.boost=XE_BOOST_KEYS.indexOf(savedBoost);ke.crOn=localStorage.getItem("xuper_adult_on")==="1"&&!!localStorage.getItem("xuper_parental_pin");if(!localStorage.getItem("xuper_vod_auto_default_v1")){ke.playback.resolution=0;window.__xuperVodRes="auto";localStorage.setItem("xuper_vod_resolution","auto");localStorage.setItem("xuper_vod_auto_default_v1","1");}}catch(_){window.__xuperVodRes="auto";window.__xePreferredAudioIdx=0;}})();
function saveGlobalPlaybackPrefs(){window.__xePreferredAudioIdx=Number(ke.playback&&ke.playback.audio)||0;try{localStorage.setItem("xuper_global_playback_v1",JSON.stringify(ke.playback));localStorage.setItem("xuper_vod_resolution",VOD_RES_KEYS[ke.playback.resolution]||"auto");localStorage.setItem("xuper_audio_boost",XE_BOOST_KEYS[ke.playback.boost||0]||"off");}catch(_){}}
var xeVideoBoostMap={},xeBoostSilenceTimer=null,XE_BOOST_VOLUME={low:1.5,med:2,high:3},xeBoostVolumeTimer=null;
function xeBoostEl(){return "home"===ke.screen&&dt?dt:pe}
/* TV: boton de potenciador en el reproductor chico */
function xeSyncMiniBoost(){var b=document.querySelector("#screen-home .live-boost-btn");if(!b)return;var k=xeGetEffectiveAudioBoost();b.textContent="off"===k?"\uD83D\uDD0A":"\uD83D\uDD0A "+(XE_BOOST_LABELS[k]||"");b.classList.toggle("is-on","off"!==k)}
function xeCycleMiniBoost(){var i=XE_BOOST_KEYS.indexOf(xeGetEffectiveAudioBoost());xeSetVideoAudioBoost(XE_BOOST_KEYS[(i+1)%XE_BOOST_KEYS.length],!0);xeSyncMiniBoost()}
window.__xeApplyBoostNow=function(){try{xeApplyAudioBoostForCurrentVideo();xeSyncMiniBoost()}catch(_){}};
document.addEventListener("playing",function(ev){if(!dt||ev.target!==dt||"home"!==ke.screen)return;var ua=navigator.userActivation;if(ua&&!ua.hasBeenActive&&!dt.__xeAudioGraph)return;window.__xeApplyBoostNow()},!0);
function xeNormalizeBoostKey(k){var v=String(k||"off").toLowerCase().trim();return XE_BOOST_KEYS.indexOf(v)>=0?v:"off";}
function xeGetGlobalAudioBoostKey(){return XE_BOOST_KEYS[ke.playback&&ke.playback.boost||0]||"off";}
function xeBoostItemKey(){
  if("live"===ke.playerMode||"home"===ke.screen){
    var ch=(window.__xuperCurrentLiveChannel)||(typeof z!=="undefined"&&z&&z[ke.channel])||null;
    return "live::"+String((ch&&(ch.channelCode||ch.id||ch.name))||ke.channel||"0");
  }
  var item=ke.playerItem||ke.detail||null;
  if(!item)return "";
  return "vod::"+String(item.seriesId||item.id||item.contentId||item.title||"");
}
function xeGetEffectiveAudioBoost(){
  var k=xeBoostItemKey();
  if(k&&Object.prototype.hasOwnProperty.call(xeVideoBoostMap,k))return xeVideoBoostMap[k];
  return xeGetGlobalAudioBoostKey();
}
function xeGetAndroidExoBridge(){
  if(window.XeAndroidExo)return window.XeAndroidExo;
  try{if(window.parent&&window.parent!==window&&window.parent.XeAndroidExo)return window.parent.XeAndroidExo;}catch(_){}
  try{if(window.top&&window.top!==window&&window.top.XeAndroidExo)return window.top.XeAndroidExo;}catch(_){}
  return null;
}
function xeBoostHasExoBridge(){
  var b=xeGetAndroidExoBridge();
  return !!(window.XeExoPlayer&&typeof window.XeExoPlayer.setAudioBoost==="function"&&b&&typeof b.setAudioBoost==="function");
}
function xeBoostHasExoNative(){
  return !!(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()&&xeBoostHasExoBridge());
}
function xeBoostIsNativePlayer(){var pe=xeBoostEl();
  var avp=window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive();
  if(!avp&&pe&&/^blob:/i.test(pe.currentSrc||pe.src||""))return false;
  return !!(
    (window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive())||
    (window.CactusHEVC&&window.CactusHEVC.isActive&&window.CactusHEVC.isActive())||
    (window.CactusVODBrowser&&window.CactusVODBrowser.isActive&&window.CactusVODBrowser.isActive())||
    ("home"!==ke.screen&&typeof Ya!=="undefined"&&Ya&&(Ya.indexOf("__cactus_")===0||Ya.indexOf(".invalid")!==-1))
  );
}
function xeBoostCanProcessCurrentMedia(){var pe=xeBoostEl();
  if(!pe||xeBoostIsNativePlayer())return{ok:false,reason:"native"};
  if(/^blob:/i.test(pe.currentSrc||pe.src||""))return{ok:true,reason:"mse"};
  var src=("home"!==ke.screen&&typeof Ya!=="undefined"&&Ya)||pe.currentSrc||pe.src||"";
  if(!src)return{ok:false,reason:"no-src"};
  if(pe._hls||pe._hlsInstance)return{ok:true,reason:"hls"};
  try{
    var u=new URL(src,window.location.href);
    if(u.protocol==="blob:"||u.protocol==="data:"||u.origin===window.location.origin)return{ok:true,reason:"same-origin"};
  }catch(_){}
  if(pe.getAttribute&&pe.getAttribute("crossorigin")==="anonymous")return{ok:true,reason:"cors-attr"};
  return{ok:false,reason:"cors"};
}
function xeClearBoostSilenceWatchdog(){
  if(xeBoostSilenceTimer){clearInterval(xeBoostSilenceTimer);xeBoostSilenceTimer=null;}
}
function xeSyncAudioBoostUI(){
  var isNat=xeBoostIsNativePlayer()&&!xeBoostHasExoNative()&&!xeBoostHasExoBridge();
  var activeKey=xeGetEffectiveAudioBoost();
  var _syncMs=(typeof xeGetAudioSyncMs==="function")?xeGetAudioSyncMs():0;
  var _syncDps=r("dps-row-sync");if(_syncDps)_syncDps.classList.toggle("is-hidden",isNat);
  var _syncPsv=r("psv-sec-sync");if(_syncPsv)_syncPsv.classList.toggle("is-hidden",isNat);
  var _syncConts=[r("dps-sync-options"),r("psv-sync-row")];
  var _max=window.XeAvSync?window.XeAvSync.max:1500;
  for(var _sc=0;_sc<_syncConts.length;_sc++){
    if(!_syncConts[_sc])continue;
    var _val=_syncConts[_sc].querySelector(".xe-sync-value");if(_val)_val.textContent=xeAudioSyncLabel(_syncMs);
    var _dot=_syncConts[_sc].querySelector(".xe-sync-dot");if(_dot)_dot.style.left=(50+_syncMs/_max*50)+"%";
  }
  var dpsRow=r("dps-row-boost");
  if(dpsRow)dpsRow.classList.toggle("is-hidden",isNat);
  var psvSec=r("psv-sec-boost");
  if(psvSec)psvSec.classList.toggle("is-hidden",isNat);
  var containers=[r("dps-boost-options"),r("psv-boost-row")];
  for(var ci=0;ci<containers.length;ci++){
    if(!containers[ci])continue;
    var btns=containers[ci].querySelectorAll("[data-boost]");
    for(var bi=0;bi<btns.length;bi++){
      var match=btns[bi].getAttribute("data-boost")===activeKey;
      btns[bi].classList.toggle("is-selected",match);
      var chk=btns[bi].querySelector(".psv-check");
      if(chk)chk.style.display=match?"inline-block":"none";
    }
  }
  if(typeof Oe!=="undefined"&&Oe&&Oe.playback){
    var gIdx=XE_BOOST_KEYS.indexOf(xeGetGlobalAudioBoostKey());
    var pbOpts=Oe.playback.querySelectorAll(".pb-opt");
    for(var oi=0;oi<pbOpts.length;oi++){
      if("boost"===pbOpts[oi]._group)pbOpts[oi].classList.toggle("is-checked",pbOpts[oi]._index===gIdx);
    }
  }
}
function xeStartBoostSilenceWatchdog(graph){var pe=graph&&graph.el;
  xeClearBoostSilenceWatchdog();
  if(!graph||!graph.analyser||graph.audioVerified)return;
  var zeroChecks=0,firstTime=-1,floatBuf=typeof Float32Array!=="undefined"?new Float32Array(256):null,byteBuf=typeof Uint8Array!=="undefined"?new Uint8Array(256):null;
  xeBoostSilenceTimer=setInterval(function(){
    if(!pe||!graph.active||!graph.context||graph.context.state==="closed"){xeClearBoostSilenceWatchdog();return;}
    if(pe.paused||pe.ended||pe.muted||Number(pe.volume||1)<=0||Number(pe.readyState)<2||graph.context.state!=="running")return;
    var curT=Number(pe.currentTime||0);
    if(firstTime<0){firstTime=curT;return;}
    if(curT<=firstTime+0.4)return;
    var peak=0;
    try{
      if(floatBuf&&typeof graph.analyser.getFloatTimeDomainData==="function"){
        graph.analyser.getFloatTimeDomainData(floatBuf);
        for(var fi=0;fi<floatBuf.length;fi++){var av=Math.abs(floatBuf[fi]);if(av>peak)peak=av;}
      }else if(byteBuf&&typeof graph.analyser.getByteTimeDomainData==="function"){
        graph.analyser.getByteTimeDomainData(byteBuf);
        for(var bi=0;bi<byteBuf.length;bi++){var bv=Math.abs(byteBuf[bi]-128)/128;if(bv>peak)peak=bv;}
      }
    }catch(_){}
    if(peak>0.00005){
      graph.audioVerified=true;
            xeClearBoostSilenceWatchdog();
      return;
    }
    zeroChecks++;
    if(zeroChecks>=6){
      xeClearBoostSilenceWatchdog();
      var itemK=xeBoostItemKey();
      if(itemK)xeVideoBoostMap[itemK]="off";
      xeApplyAudioBoost("off",false);
      xeSyncAudioBoostUI();
      showPlayerToast("Audio bloqueado por CORS para potenciar; volvió al sonido normal");
    }
  },450);
}
/* Sincronía A/V en ms: positivo retrasa el audio, negativo lo adelanta (ver core/media/xe-av-sync.js). */
function xeGetAudioSyncMs(){return window.XeAvSync?window.XeAvSync.get():0;}
/* Retardo que debe hacer WebAudio: solo cuando el video no permite mover el audio en su buffer. */
function xeGetWebAudioDelayMs(){
  var v=xeGetAudioSyncMs();
  if(v<=0||(window.XeAvSync&&window.XeAvSync.handles(xeBoostEl())))return 0;
  return Math.min(v,1000);
}
function xeAudioSyncLabel(ms){return ms>0?("Audio retrasado "+ms+" ms"):ms<0?("Audio adelantado "+(-ms)+" ms"):"Normal";}
/* Solo puede haber UN gráfico de audio activo (dos videos sonando a la vez suenan "adelantados"/con eco). */
function xeDisconnectOtherAudioGraphs(el){
  try{
    var vs=document.querySelectorAll("video,audio");
    for(var i=0;i<vs.length;i++){
      var v=vs[i];if(v===el)continue;
      var og=v.__xeAudioGraph;
      if(og&&og.active){try{xeWireBoostGraph(og,false);og.active=false;og.level="off";}catch(_){}}
    }
  }catch(_){}
}
/* Red de seguridad para golpes repentinos: deja intacto todo hasta 0.9 y redondea los picos sin llegar a recortar */
function xeCreateBoostLimiter(ctx){
  if(typeof ctx.createWaveShaper!=="function"||typeof Float32Array==="undefined")return null;
  try{
    var n=4097,curve=new Float32Array(n),knee=0.9,room=0.09;
    for(var i=0;i<n;i++){
      var x=i*2/(n-1)-1,a=Math.abs(x);
      var y=a<=knee?a:knee+room*(1-Math.exp(-(a-knee)/room));
      curve[i]=x<0?-y:y;
    }
    var node=ctx.createWaveShaper();
    node.curve=curve;
    return node;
  }catch(_){return null;}
}
function xeStopBoostVolume(){
  if(xeBoostVolumeTimer){clearInterval(xeBoostVolumeTimer);xeBoostVolumeTimer=null;}
}
/* Volumen puro, sin compresor: se multiplica el sonido original hasta el nivel elegido,
   pero nunca más de lo que permiten sus picos (así no se recorta ni cambia el timbre). */
function xeStartBoostVolume(g){
  xeStopBoostVolume();
  var level=XE_BOOST_VOLUME[g.level]||1;
  if(!g.analyser||typeof g.analyser.getFloatTimeDomainData!=="function"||typeof Float32Array==="undefined"){
    xeSetBoostGain(g,level,0.03);
    return;
  }
  var buf=new Float32Array(2048);
  xeBoostVolumeTimer=setInterval(function(){
    var v0=g.el;
    if(!v0||!v0.isConnected||!g.active){xeStopBoostVolume();return;}
    if(v0.paused||v0.muted)return;
    var media=String(v0.currentSrc||v0.src||"")+"|"+xeBoostItemKey();
    if(media!==g.peakMedia){g.peakMedia=media;g.peak=0;}
    var now=0;
    try{
      g.analyser.getFloatTimeDomainData(buf);
      for(var i=0;i<buf.length;i++){var v=Math.abs(buf[i]);if(v>now)now=v;}
    }catch(_){return;}
    /* el pico recordado baja muy despacio (unos 0,2 dB por segundo) para que el volumen no "bombee" */
    g.peak=Math.max(now,(g.peak||0)*0.999);
    if(g.peak<=0.001)return;
    var target=Math.max(1,Math.min(level,0.9/g.peak));
    if(Math.abs(target-g.volume)<0.01)return;
    /* baja enseguida ante un pico, sube de a poco */
    xeSetBoostGain(g,target,target<g.volume?0.01:0.5);
  },40);
}
function xeSetBoostGain(g,value,seconds){
  var p=g.gain.gain;
  g.volume=value;
  try{if(typeof p.cancelScheduledValues==="function")p.cancelScheduledValues(0);}catch(_){}
  if(seconds&&typeof p.setTargetAtTime==="function"){
    try{p.setTargetAtTime(value,g.context.currentTime||0,seconds);return;}catch(_){}
  }
  p.value=value;
}
/* boosting=false: la fuente va directo a la salida. boosting=true: volumen (src -> gain) sin compresor. */
function xeWireBoostGraph(g,boosting){
  var src=g.source,out=g.context.destination;
  try{src.disconnect(out);}catch(_){}
  try{src.disconnect(g.gain);}catch(_){}
  if(g.analyser)try{src.disconnect(g.analyser);}catch(_){}
  if(g.delay){try{src.disconnect(g.delay);}catch(_){}try{g.delay.disconnect();}catch(_){}}
  try{g.gain.disconnect();}catch(_){}
  if(g.limiter)try{g.limiter.disconnect();}catch(_){}
  if(!boosting){
    xeStopBoostVolume();
    src.connect(out);
    return;
  }
  if(g.delay){src.connect(g.delay);g.delay.connect(g.gain);}
  else src.connect(g.gain);
  if(g.limiter){g.gain.connect(g.limiter);g.limiter.connect(out);}
  else g.gain.connect(out);
  /* el analizador escucha el sonido original; no forma parte de la salida */
  if(g.analyser)src.connect(g.analyser);
}
function xeApplyAudioBoost(levelKey,userInitiated){var pe=xeBoostEl();
  var norm=xeNormalizeBoostKey(levelKey);
  xeClearBoostSilenceWatchdog();
  xeStopBoostVolume();
  var syncMs=xeGetWebAudioDelayMs();
  if(xeBoostHasExoNative()){
    if(syncMs>0&&userInitiated)showPlayerToast("La sincronía A/V solo se aplica en el reproductor web");
    return !!window.XeExoPlayer.setAudioBoost(norm);
  }
  if(!pe)return false;
  var g=pe.__xeAudioGraph||null;
  if("off"===norm&&syncMs<=0){
    if(g){
      try{
        xeWireBoostGraph(g,false);
        g.level="off";
        g.active=false;
      }catch(_){}
    }
    return true;
  }
  var check=xeBoostCanProcessCurrentMedia();
  if(!check.ok){
    if(userInitiated){
      showPlayerToast("native"===check.reason
        ?"El potenciador y la sincronía solo funcionan en el reproductor del navegador (no en reproductor nativo/APK)"
        :"Este enlace directo bloquea el potenciador (CORS); el audio sigue normal");
    }
    return false;
  }
  var Ctx=window.AudioContext||window.webkitAudioContext;
  if(!Ctx){
    if(userInitiated)showPlayerToast("Este navegador no permite procesar el audio");
    return false;
  }
  try{
    var createdNow=false;
    if(!g||!g.context||g.context.state==="closed"){
      var ctx;
      /* "playback" usa un búfer más grande: evita cortes y chasquidos en TV y equipos lentos */
      try{ctx=new Ctx({latencyHint:"playback"});}catch(_){ctx=new Ctx();}
      var srcNode=ctx.createMediaElementSource(pe);
      var gainNode=ctx.createGain();
      var delayNode=typeof ctx.createDelay==="function"?ctx.createDelay(1):null;
      var analyser=typeof ctx.createAnalyser==="function"?ctx.createAnalyser():null;
      if(analyser)analyser.fftSize=2048;
      var limiter=xeCreateBoostLimiter(ctx);
      g={context:ctx,source:srcNode,gain:gainNode,delay:delayNode,limiter:limiter,analyser:analyser,level:norm,active:false,audioVerified:false};
      g.el=pe;pe.__xeAudioGraph=g;
      createdNow=true;
    }
    xeDisconnectOtherAudioGraphs(pe);
    if(g.context.state==="suspended"&&typeof g.context.resume==="function"){
      g.context.resume().catch(function(){});
    }
    /* Si ya estaba activo no se recablea: cambiar de nivel no produce "clic" */
    if(!g.active){
      xeSetBoostGain(g,1,0);
      xeWireBoostGraph(g,true);
    }
    if(g.delay){
      var sec=syncMs/1000,dp=g.delay.delayTime;
      try{if(typeof dp.setTargetAtTime==="function")dp.setTargetAtTime(sec,g.context.currentTime||0,0.05);else dp.value=sec;}catch(_){try{dp.value=sec;}catch(__){}}
    }
    g.level=norm;
    g.active=true;
    xeStartBoostVolume(g);
    if(createdNow&&window.XeAutoSubs&&typeof window.XeAutoSubs.isRunning==="function"&&window.XeAutoSubs.isRunning(pe)&&typeof window.XeAutoSubs.rebind==="function"){
      window.XeAutoSubs.rebind(pe);
    }
    if("off"!==norm)xeStartBoostSilenceWatchdog(g);
    return true;
  }catch(err){
    if(g){try{xeWireBoostGraph(g,false);}catch(_){}g.active=false;g.level="off";}
    if(userInitiated)showPlayerToast("No se pudo activar el potenciador en este video");
    return false;
  }
}
function xeApplyAudioBoostForCurrentVideo(){var pe=xeBoostEl();
  var target=xeGetEffectiveAudioBoost();
  if("off"===target&&!(typeof xeGetWebAudioDelayMs==="function"&&xeGetWebAudioDelayMs()>0)&&(!pe||!pe.__xeAudioGraph)&&!xeBoostHasExoNative())return;
  xeApplyAudioBoost(target,false);
  xeSyncAudioBoostUI();
}
function xeSetAudioSync(ms,userInitiated){
  if(!window.XeAvSync)return 0;
  var el=xeBoostEl();
  if(xeBoostHasExoNative()){showPlayerToast("La sincronía no está disponible con ExoPlayer");return xeGetAudioSyncMs();}
  if(Number(ms)<0&&el&&el.currentSrc&&!window.XeAvSync.handles(el)){
    showPlayerToast("En este video el audio solo se puede retrasar");
    ms=0;
  }
  var v=window.XeAvSync.set(ms,el);
  try{ if(xeGetWebAudioDelayMs()<=0&&"off"===xeGetEffectiveAudioBoost()) xeApplyAudioBoost("off",false); else xeApplyAudioBoostForCurrentVideo(); }catch(_){}
  xeSyncAudioBoostUI();
  if(userInitiated!==false)showPlayerToast("Sincronía: "+xeAudioSyncLabel(v));
  return v;
}
/* Preconecta DNS/TLS con el host del stream en cuanto se conoce la URL (arranque más rápido en TV). */
function xePreconnect(u){
  try{
    if(!u||!/^https?:\/\//i.test(u)||!document.head)return;
    var o=new URL(u,window.location.href);if(!/^https?:$/.test(o.protocol))return;
    var l=document.createElement("link");l.rel="preconnect";l.href=o.origin;l.crossOrigin="anonymous";
    document.head.appendChild(l);
    setTimeout(function(){try{l.parentNode&&l.parentNode.removeChild(l);}catch(_){}} ,12000);
  }catch(_){}
}
/* Cadena de respaldo ante un error fatal de hls.js (códec no soportado, señal rota, etc.). */
function xeHlsFatalFailover(err,data,hls,url,relayTried){
  var d=String((data&&(data.details||data.type))||"");
  var msg=String((err&&err.message)||"");
  var codecBad=/bufferAppend|BUFFER_INCOMPATIBLE|bufferAddCodec|bufferCodecParsing|fragParsing|remuxer|codec|decode/i.test(d+" "+msg);
  try{if(url&&window.XuperRelay&&window.XuperRelay.markStreamHostBlocked)window.XuperRelay.markStreamHostBlocked(url);}catch(_){}
  try{if(hls){hls.stopLoad();}}catch(_){}
  try{if(window.XuperRelay&&window.XuperRelay.destroyHls)window.XuperRelay.destroyHls(pe);}catch(_){}
  try{pe._hlsFatal=false;}catch(_){}
  var curCh=window.__xuperCurrentLiveChannel;
  if("live"===ke.playerMode&&curCh&&xeTryNextLiveSource(curCh,"player",url||Ya,codecBad?"Códec no soportado":"Error de señal"))return;
  if(!relayTried&&/^https?:\/\//i.test(String(url||""))&&window.XuperRelay&&window.XuperRelay.relayBase&&window.XuperRelay.relayBase()){
    var proxied=xeBuildRelayUrl(url,curCh);
    if(proxied&&proxied!==url){cn("Reintentando por el puente…");pn(proxied);return;}
  }
  try{pe._hlsFatal=true;}catch(_){}
  ke.streamError=(codecBad&&"live"===ke.playerMode)
    ?"Este canal usa un códec (p. ej. HEVC/AC-3) que este TV o navegador no decodifica en el reproductor web."
    :(msg||"Error cargando la señal");
  cn(ke.streamError,true);
}
function xeSetVideoAudioBoost(levelKey,userInitiated){
  var norm=xeNormalizeBoostKey(levelKey);
  var k=xeBoostItemKey();
  var prev=k&&Object.prototype.hasOwnProperty.call(xeVideoBoostMap,k)?xeVideoBoostMap[k]:null;
  if("off"!==norm){
    if(k)xeVideoBoostMap[k]=norm;
    if(!xeApplyAudioBoost(norm,userInitiated!==false)){
      if(k){if(prev!==null)xeVideoBoostMap[k]=prev;else delete xeVideoBoostMap[k];}
      xeSyncAudioBoostUI();
      return;
    }
  }else{
    if(k)xeVideoBoostMap[k]="off";
    xeApplyAudioBoost("off",false);
  }
  xeSyncAudioBoostUI();
  if(userInitiated!==false)showPlayerToast("Potenciador: "+(XE_BOOST_LABELS[norm]||"Normal"));
}
function xeSetGlobalAudioBoost(levelKey){var pe=xeBoostEl();
  var norm=xeNormalizeBoostKey(levelKey);
  var idx=XE_BOOST_KEYS.indexOf(norm);
  ke.playback.boost=idx>=0?idx:0;
  saveGlobalPlaybackPrefs();
  if((pe&&(pe.currentSrc||pe.src||pe._hls||pe._hlsInstance))||xeBoostHasExoNative()){
    var k=xeBoostItemKey();
    if(!k||!Object.prototype.hasOwnProperty.call(xeVideoBoostMap,k)){
      xeApplyAudioBoost(norm,false);
    }
  }
  xeSyncAudioBoostUI();
  showPlayerToast("Potenciador general: "+(XE_BOOST_LABELS[norm]||"Normal"));
}
function xeBindAudioBoostButtons(){
  var rows=[r("dps-boost-options"),r("psv-boost-row")];
  for(var a=0;a<rows.length;a++){
    if(!rows[a])continue;
    var bs=rows[a].querySelectorAll("[data-boost]");
    for(var i=0;i<bs.length;i++)(function(b){
      b._activate=function(){xeSetVideoAudioBoost(b.getAttribute("data-boost")||"off",true);if("function"===typeof wa&&Vi)wa();};
    })(bs[i]);
  }
  var syncRows=[r("dps-sync-options"),r("psv-sync-row")];
  for(var sr=0;sr<syncRows.length;sr++){
    if(!syncRows[sr])continue;
    var sb2=syncRows[sr].querySelectorAll("[data-sync-step]");
    for(var sj=0;sj<sb2.length;sj++)(function(b){b._activate=function(){var st=Number(b.getAttribute("data-sync-step"))||0;xeSetAudioSync(st?xeGetAudioSyncMs()+st:0,true);};})(sb2[sj]);
  }
  xeSyncAudioBoostUI();
}
function getVodResolutionKey(){return VOD_RES_KEYS[ke.playback&&ke.playback.resolution||0]||window.__xuperVodRes||"auto";}
function syncVodResolutionUI(){var k=getVodResolutionKey(),lbl=("auto"===k)?"Resolución":("Res. "+k+"p"),shortLbl=("auto"===k)?"Resolución":(k+"p"),qRow=r("psv-quality-row");if(qRow){for(var qb=qRow.querySelectorAll(".psv-btn"),i=0;i<qb.length;i++){var m=qb[i].getAttribute("data-quality")===k;qb[i].classList.toggle("is-selected",m);var cEl=qb[i].querySelector(".psv-check");if(cEl)cEl.style.display=m?"inline-block":"none";}}var dRow=r("dps-quality-options");if(dRow){for(var db=dRow.querySelectorAll(".dps-btn"),j=0;j<db.length;j++){db[j].classList.toggle("is-selected",db[j].getAttribute("data-quality")===k);}}var topAct=r("detail-top-actions");if(topAct){var tBtn=topAct.querySelector('.detail-top-btn[data-kind="quality"] span');if(tBtn)tBtn.textContent=shortLbl;}if(K){for(var b=0;b<K.children.length;b++){if("quality"===K.children[b]._kind){var sp=K.children[b].querySelector("span");if(sp)sp.textContent=lbl;}}}if(Oe&&Oe.playback){var pbOpts=Oe.playback.querySelectorAll(".pb-opt");for(var oIdx=0;oIdx<pbOpts.length;oIdx++){if("resolution"===pbOpts[oIdx]._group){pbOpts[oIdx].classList.toggle("is-checked",pbOpts[oIdx]._index===ke.playback.resolution);}}}}
function setVodResolution(resVal,applyLive){var norm=String(resVal||"auto").toLowerCase().trim().replace(/p$/,"");var idx=VOD_RES_KEYS.indexOf(norm);if(idx<0){idx=0;norm="auto";}var prev=getVodResolutionKey();ke.playback.resolution=idx;window.__xuperVodRes=norm;saveGlobalPlaybackPrefs();syncVodResolutionUI();showPlayerToast("Resolución: "+("auto"===norm?"Automática":norm+"p"));if(!applyLive||prev===norm)return;if(window.XeWebSearch&&window.XeWebSearch.setQuality&&window.XeWebSearch.setQuality())return;var hls=(pe&&(pe._hls||pe._hlsInstance));if(hls&&hls.levels&&hls.levels.length>1){if("auto"===norm){hls.autoLevelCapping=-1;hls.currentLevel=-1;}else{var maxH=parseInt(norm,10)||1080,pick=-1,bestH=-1,lowestIdx=0,lowestH=1e9;for(var lv=0;lv<hls.levels.length;lv++){var lh=Number(hls.levels[lv].height||0);if(lh>0&&lh<lowestH){lowestH=lh;lowestIdx=lv;}if(lh>0&&lh<=maxH&&lh>=bestH){bestH=lh;pick=lv;}}if(pick<0)pick=lowestIdx;hls.autoLevelCapping=pick;hls.currentLevel=pick;}return;}if("vod"===ke.playerMode&&("player"===ke.screen||"detail"===ke.screen)&&ke.playerItem&&pe){var curSec=Math.floor(getVodCurrentTime()||0);window.__resumeStartTime=curSec;cn("Cambiando resolución a "+("auto"===norm?"Auto":norm+"p")+"…");fn(ke.playerItem,ke.playerEpisode);}}
var xuperLocalKey="xuper_local_profile_v1",xuperProfile=null,lastHistorySaveTime=0,playerTickerInterval=null,historyCurrentSubTab="history";
function loadXuperProfile(){try{var raw=localStorage.getItem(xuperLocalKey);if(raw)xuperProfile=JSON.parse(raw);}catch(e){}if(!xuperProfile||!xuperProfile.id){xuperProfile={id:"TV-"+String(Date.now()).slice(-8),createdAt:Date.now(),history:[],favs:{}};saveXuperProfile();}if(!xuperProfile.history)xuperProfile.history=[];if(xuperProfile.history.length>40)xuperProfile.history=xuperProfile.history.slice(0,40);if(!xuperProfile.favs)xuperProfile.favs={};ke.favs=xuperProfile.favs;return xuperProfile;}
function saveXuperProfile(){try{if(xuperProfile)localStorage.setItem(xuperLocalKey,JSON.stringify(xuperProfile));}catch(e){}}

var hmCurrentTab = "history", hmEditMode = false, hmSelectedItems = {};
function isSeriesItem(item){
  if(!item) return false;
  if(I(item)) return true;
  var cat = String(item.category || item.kind || item.type || "").toLowerCase();
  if(/serie|anime|dorama|novela|animac/i.test(cat)) return true;
  if(item.episodes && item.episodes.length > 1) return true;
  if(item.seasons && item.seasons.length > 0) return true;
  if(item.volumeCount > 1 || item.volumnCount > 1) return true;
  return false;
}
function openHistoryManager(tab) {
  if (tab === "favs") tab = "fav-channels";
  hmCurrentTab = tab || "history";
  hmEditMode = false;
  hmSelectedItems = {};
  ke.screen = "history-manager";
  ze("history-manager");
  renderHistoryManager();
  var targetTab = r("hm-tab-" + (hmCurrentTab || "history"));
  if (targetTab) Fe(targetTab);
}
function renderHistoryManager() {
  var scr = r("screen-history-manager");
  if (!scr) return;
  scr.classList.toggle("is-editing", !!hmEditMode);
  var tabKeys = ["history", "fav-channels", "fav-movies", "fav-series", "list"];
  for (var k = 0; k < tabKeys.length; k++) {
    var tKey = tabKeys[k];
    var tEl = r("hm-tab-" + tKey);
    if (tEl) {
      tEl.classList.toggle("is-selected", tKey === hmCurrentTab);
      (function(key, el) {
        el._activate = function() {
          hmCurrentTab = key;
          renderHistoryManager();
        };
        el._onMove = function(dir) {
          if ("down" === dir) {
            var next = el.nextElementSibling;
            if (next && next.classList.contains("hm-tab-item")) {
              Fe(next);
              next._activate && next._activate();
            }
            return true;
          }
          if ("up" === dir) {
            var prev = el.previousElementSibling;
            if (prev && prev.classList.contains("hm-tab-item")) {
              Fe(prev);
              prev._activate && prev._activate();
            } else {
              var hmBackBtn = r("hm-touch-back");
              if (hmBackBtn && Ne(hmBackBtn)) Fe(hmBackBtn);
            }
            return true;
          }
          if ("right" === dir) {
            var editBtn = r("hm-btn-edit");
            if (editBtn && Ne(editBtn)) Fe(editBtn);
            else {
              var firstCard = r("hm-grid") ? r("hm-grid").querySelector(".hm-card.focusable") : null;
              if (firstCard) Fe(firstCard);
            }
            return true;
          }
          if ("left" === dir) return true;
          return false;
        };
      })(tKey, tEl);
    }
  }
  var btnEdit = r("hm-btn-edit");
  if (btnEdit) {
    btnEdit.classList.toggle("is-active", !!hmEditMode);
    var editSpan = btnEdit.querySelector("span");
    if (editSpan) editSpan.textContent = hmEditMode ? "Listo" : "Editar";
    btnEdit._activate = function() {
      hmEditMode = !hmEditMode;
      if (!hmEditMode) hmSelectedItems = {};
      renderHistoryManager();
      Fe(btnEdit);
    };
    btnEdit._onMove = function(dir) {
      if ("left" === dir) {
        var activeTab = r("hm-tab-" + (hmCurrentTab || "history"));
        if (activeTab) Fe(activeTab);
        return true;
      }
      if ("right" === dir) {
        var btnDel = r("hm-btn-delete");
        if (btnDel) Fe(btnDel);
        return true;
      }
      if ("down" === dir) {
        var firstCard = r("hm-grid") ? r("hm-grid").querySelector(".hm-card.focusable") : null;
        if (firstCard) Fe(firstCard);
        return true;
      }
      return false;
    };
  }
  var btnDel = r("hm-btn-delete");
  if (btnDel) {
    btnDel._activate = function() {
      if (!xuperProfile) loadXuperProfile();
      var countDel = 0;
      var curFavChannels = getStoredFavorites();
      if (hmEditMode && Object.keys(hmSelectedItems).length > 0) {
        if ("history" === hmCurrentTab) {
          xuperProfile.history = (xuperProfile.history || []).filter(function(x) { return !hmSelectedItems[String(x.id)]; });
        } else if ("fav-channels" === hmCurrentTab) {
          curFavChannels = curFavChannels.filter(function(ch){
            var chKey = "ch_" + (ch.channelCode || ch.id || ch.name);
            return !hmSelectedItems[chKey] && !hmSelectedItems[String(ch.id || ch.channelCode || ch.name)];
          });
          saveStoredFavorites(curFavChannels);
        } else if ("fav-movies" === hmCurrentTab || "fav-series" === hmCurrentTab) {
          for (var id in hmSelectedItems) {
            delete ke.favs[id];
          }
          xuperProfile.favs = ke.favs;
        } else {
          xuperProfile.watchlist = (xuperProfile.watchlist || []).filter(function(x) { return !hmSelectedItems[String(x.id)]; });
          curFavChannels = curFavChannels.filter(function(ch){
            var chKey = "ch_" + (ch.channelCode || ch.id || ch.name);
            return !hmSelectedItems[chKey] && !hmSelectedItems[String(ch.id || ch.channelCode || ch.name)];
          });
          saveStoredFavorites(curFavChannels);
        }
        hmSelectedItems = {};
        countDel = 1;
      } else {
        if ("history" === hmCurrentTab) {
          countDel = (xuperProfile.history || []).length;
          xuperProfile.history = [];
        } else if ("fav-channels" === hmCurrentTab) {
          countDel = curFavChannels.length;
          saveStoredFavorites([]);
        } else if ("fav-movies" === hmCurrentTab) {
          for (var fm = 0; fm < u.length; fm++) {
            if (!isSeriesItem(u[fm])) delete ke.favs[String(u[fm].id)];
          }
          xuperProfile.favs = ke.favs;
        } else if ("fav-series" === hmCurrentTab) {
          for (var fs = 0; fs < u.length; fs++) {
            if (isSeriesItem(u[fs])) delete ke.favs[String(u[fs].id)];
          }
          xuperProfile.favs = ke.favs;
        } else {
          countDel = (xuperProfile.watchlist || []).length;
          xuperProfile.watchlist = [];
        }
      }
      saveXuperProfile();
      cn("");
      showPlayerToast("Lista actualizada");
      renderHistoryManager();
      var activeTab = r("hm-tab-" + (hmCurrentTab || "history"));
      if (activeTab) Fe(activeTab);
    };
    btnDel._onMove = function(dir) {
      if ("left" === dir) {
        if (btnEdit) Fe(btnEdit);
        return true;
      }
      if ("down" === dir) {
        var firstCard = r("hm-grid") ? r("hm-grid").querySelector(".hm-card.focusable") : null;
        if (firstCard) Fe(firstCard);
        return true;
      }
      return false;
    };
  }
  if (!xuperProfile) loadXuperProfile();
  var list = [];
  var curFavChannels = getStoredFavorites();
  var sectionLabel = "títulos";
  if ("history" === hmCurrentTab) {
    list = getXuperHistory();
    sectionLabel = "en historial";
  } else if ("fav-channels" === hmCurrentTab) {
    for (var fch = 0; fch < curFavChannels.length; fch++) {
      var chObj = curFavChannels[fch];
      list.push({
        id: "ch_" + (chObj.channelCode || chObj.id || chObj.name),
        title: chObj.name || "Canal TV",
        poster: chObj.logo || "media/ui/common/xsyetv-placeholder.png",
        isLiveChannel: true,
        series: false,
        position: 0,
        rawChannel: chObj
      });
    }
    sectionLabel = "canales favoritos";
  } else if ("fav-movies" === hmCurrentTab) {
    for (var f = 0; f < u.length; f++) {
      if (ke.favs && ke.favs[String(u[f].id)] && !isSeriesItem(u[f])) {
        list.push({ id: u[f].id, title: u[f].title || u[f].name, poster: u[f].poster || u[f].cover, series: false, position: 0, _rawItem: u[f] });
      }
    }
    sectionLabel = "películas favoritas";
  } else if ("fav-series" === hmCurrentTab) {
    for (var f2 = 0; f2 < u.length; f2++) {
      if (ke.favs && ke.favs[String(u[f2].id)] && isSeriesItem(u[f2])) {
        list.push({ id: u[f2].id, title: u[f2].title || u[f2].name, poster: u[f2].poster || u[f2].cover, series: true, position: 0, _rawItem: u[f2] });
      }
    }
    sectionLabel = "series y anime favoritos";
  } else {
    var wl = xuperProfile.watchlist || [];
    for (var w = 0; w < wl.length; w++) list.push(wl[w]);
    sectionLabel = "en mi lista";
  }
  var totalCountEl = r("hm-total-count");
  if (totalCountEl) totalCountEl.textContent = "Total " + list.length + " " + sectionLabel;
  var grid = r("hm-grid");
  if (!grid) return;
  o(grid);
  if (!list.length) {
    var emp = n("div", "hm-empty", "No hay títulos en esta sección todavía.");
    grid.appendChild(emp);
    return;
  }
  for (var i = 0; i < list.length && i < 60; i++) {
    (function(cardItem, idx) {
      var card = n("div", "hm-card focusable" + (cardItem.isLiveChannel ? " is-live-card" : "") + (hmSelectedItems[String(cardItem.id)] ? " is-checked" : ""));
      card._item = cardItem;
      card._index = idx;
      var img = document.createElement("img");
      img.className = "hm-card-img";
      img.src = cardItem.poster || "media/ui/common/xsyetv-placeholder.png";
      img.onerror = function() { this.src = "media/ui/common/xsyetv-placeholder.png"; };
      card.appendChild(img);
      card.appendChild(n("div", "hm-card-shade"));
      card.appendChild(n("div", "hm-card-title", cardItem.title || "Contenido"));
      var progText = "";
      if (cardItem.isLiveChannel) {
        progText = "Canal en vivo";
      } else if (cardItem.series) {
        progText = cardItem.episodeNumber ? ("Capítulo " + cardItem.episodeNumber) : "Serie / Anime";
      } else if ("fav-movies" === hmCurrentTab) {
        progText = "Película";
      } else if ("history" === hmCurrentTab) {
        progText = cardItem.position > 0 ? ("Ya miró " + formatTimeProgress(cardItem.position)) : "Iniciado";
      } else {
        progText = "En mi lista";
      }
      card.appendChild(n("div", "hm-card-prog", progText));
      var chk = n("div", "hm-card-check");
      chk.innerHTML = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/></svg>';
      card.appendChild(chk);
      card._activate = function() {
        if (hmEditMode) {
          var idStr = String(cardItem.id);
          hmSelectedItems[idStr] = !hmSelectedItems[idStr];
          card.classList.toggle("is-checked", !!hmSelectedItems[idStr]);
        } else {
          if (cardItem.isLiveChannel && cardItem.rawChannel) {
            playLiveSearchChannel(cardItem.rawChannel);
            return;
          }
          At(xeHistoryEntryToItem(cardItem, "history" === hmCurrentTab));
        }
      };
      card._onMove = function(dir) {
        if ("left" === dir && (idx % 6 === 0)) {
          var activeTab = r("hm-tab-" + (hmCurrentTab || "history"));
          if (activeTab) Fe(activeTab);
          return true;
        }
        if ("up" === dir && idx < 6) {
          if (btnEdit && Ne(btnEdit)) { Fe(btnEdit); return true; }
        }
        return false;
      };
      grid.appendChild(card);
    })(list[i], i);
  }
}

/* Historia: reconstruye un título completo aunque ya no esté en el catálogo cargado.
   Antes se abría el detalle con un objeto incompleto (sin géneros/tipo) y la app se colgaba. */
function xeHistorySnapshot(item){var out={},keys=["id","contentId","rawType","type","kind","category","title","name","poster","landscape","backdrop","year","score","duration","genres","synopsis","director","actors","audio","columnId","seasonId","alias","country","volumeCount","updateCount","_portal"];for(var i=0;i<keys.length;i++){var v=item[keys[i]];if(v!==undefined&&v!==null&&v!=="")out[keys[i]]=v;}return out;}
function xeHistoryEntryToItem(entry,isHistory){if(!entry)return null;var found=entry._rawItem||null;if(!found){for(var k=0;k<u.length;k++){if(String(u[k].id)===String(entry.id)){found=u[k];break;}}}if(!found){var src=entry.raw||{};var base={};for(var key in src)if(Object.prototype.hasOwnProperty.call(src,key))base[key]=src[key];base.id=entry.id;base.title=entry.title||src.title||"Contenido";base.poster=entry.poster||src.poster||"";if(!base.type)base.type=entry.series?"teleplay":"movie";if(entry.series&&!base.kind)base.kind="serie";found=T(base,0);found._portal=(src._portal!==undefined)?!!src._portal:true;found._fromHistory=true;}if(isHistory&&entry.position>0){window.__resumeStartTime=entry.position;}return found;}
function getXuperHistory(){if(!xuperProfile)loadXuperProfile();return xuperProfile.history||[];}
function formatTimeProgress(sec){sec=Math.max(0,Math.floor(sec||0));var h=Math.floor(sec/3600),m=Math.floor((sec%3600)/60),s=sec%60;return(h>0?(h<10?"0"+h:h)+":":"")+(m<10?"0"+m:m)+":"+(s<10?"0"+s:s);}
function saveXuperHistory(curSec,durSec,force){var item=ke.playerItem||ke.detail;if(!item||!item.id||curSec<3)return;var now=Date.now();if(!force&&(now-lastHistorySaveTime<4000))return;lastHistorySaveTime=now;if(!xuperProfile)loadXuperProfile();var ep=ke.playerEpisode,itemId=String(item.id),isSeries=!!I(item);var histEntry={id:itemId,title:item.title||item.name||"Contenido",poster:item.poster||item.cover||"",series:isSeries,episodeId:ep&&ep.id?String(ep.id):"",episodeNumber:ep&&(ep.number||ep.seriesNumber)?String(ep.number||ep.seriesNumber):"",position:Math.floor(curSec),duration:Math.floor(durSec||item.duration||0),updatedAt:now,raw:xeHistorySnapshot(item)};var list=xuperProfile.history||[],newList=[histEntry];for(var i=0;i<list.length&&newList.length<40;i++){if(String(list[i].id)!==itemId)newList.push(list[i]);}xuperProfile.history=newList;saveXuperProfile();}
function toggleXuperFavorite(item){if(!item||!item.id)return false;if(!xuperProfile)loadXuperProfile();var id=String(item.id),isFav=!ke.favs[id];if(isFav){ke.favs[id]=true;}else{delete ke.favs[id];}xuperProfile.favs=ke.favs;saveXuperProfile();return isFav;}
function isXuperFavorite(id){if(!id)return false;if(!xuperProfile)loadXuperProfile();return!!(ke.favs&&ke.favs[String(id)]);}
var nextEpAutoTimer=null,episodeCompletionFired=!1;
function getNextEpisode(item,currentEp){
  if(!item)return null;
  var epList=item.episodes;
  if(!epList||!epList.length)return null;
  if(!currentEp)return epList.length>1?epList[1]:null;
  var curIdx=-1;
  for(var i=0;i<epList.length;i++){
    if(String(epList[i].id||epList[i].number)===String(currentEp.id||currentEp.number)||epList[i]===currentEp){
      curIdx=i;
      break;
    }
  }
  if(curIdx>=0&&curIdx+1<epList.length){
    return epList[curIdx+1];
  }
  if(item.seasons&&item.seasons.length>1){
    var curSeasonIdx=ke.playerSeasonIndex||0;
    if(curSeasonIdx+1<item.seasons.length){
      var nextSeason=item.seasons[curSeasonIdx+1];
      if(nextSeason&&nextSeason._episodes&&nextSeason._episodes.length){
        return nextSeason._episodes[0];
      }
    }
  }
  return null;
}

function handleEpisodeCompletion(){
  if("vod"!==ke.playerMode)return;
  if("player"!==ke.screen&&"detail"!==ke.screen)return;
  if(episodeCompletionFired)return;
  var item=ke.playerItem;
  var curEp=ke.playerEpisode;
  if(!item||!I(item)){
    episodeCompletionFired=!0;
    try{saveXuperHistory(0,(pe&&pe.duration)||0,true);}catch(_){}
    window.__resumeStartTime=0;
    window.__simulatedCurrentTime=0;
    showPlayerToast("Película finalizada");
    setTimeout(function(){
      if("vod"!==ke.playerMode)return;
      if("player"===ke.screen){
        if(!(ke.playerReturn&&"detail"===ke.playerReturn.screen)&&ke.detail){
          ke.playerReturn={screen:"detail",focus:null};
        }
        dn();
        exitPlayerToMenu();
      }else if("detail"===ke.screen){
        dn();
      }
    },450);
    return;
  }
  var nextEp=getNextEpisode(item,curEp);
  if(nextEp){
    episodeCompletionFired=!0;
    if(nextEpAutoTimer)clearTimeout(nextEpAutoTimer);
    var nextNum=nextEp.number||nextEp.seriesNumber||"";
    var nextLabel=nextEp.title||(nextNum?("Capítulo "+nextNum):"siguiente capítulo");
    cn("Reproduciendo "+nextLabel+" en 2 segundos…");
    showPlayerToast("▶ Siguiente: "+nextLabel);
    nextEpAutoTimer=setTimeout(function(){
      nextEpAutoTimer=null;
      episodeCompletionFired=!1;
      if("player"===ke.screen&&"vod"===ke.playerMode){
        window.__resumeStartTime=0;
        window.__simulatedCurrentTime=0;
        Pa(item,nextEp);
      }
    },2000);
  }else{
    episodeCompletionFired=!0;
    try{saveXuperHistory(0,(pe&&pe.duration)||0,true);}catch(_){}
    window.__resumeStartTime=0;
    window.__simulatedCurrentTime=0;
    showPlayerToast("Último capítulo finalizado");
    setTimeout(function(){
      if("vod"!==ke.playerMode)return;
      if("player"===ke.screen){
        if(!(ke.playerReturn&&"detail"===ke.playerReturn.screen)&&ke.detail){
          ke.playerReturn={screen:"detail",focus:null};
        }
        dn();
        exitPlayerToMenu();
      }else if("detail"===ke.screen){
        dn();
      }
    },1400);
  }
}

window.CactusPlaybackActions={
  getNext:function(){return getNextEpisode(ke.playerItem,ke.playerEpisode);},
  next:function(){handleEpisodeCompletion();},
  completed:function(){handleEpisodeCompletion();}
};

var subtitleTickerInterval=null;
function startSubtitleTicker(){stopSubtitleTicker();subtitleTickerInterval=setInterval(function(){if("player"===ke.screen&&"vod"===ke.playerMode&&Gi&&ta&&ta.length){sa(getVodCurrentTime());}},120);}
function stopSubtitleTicker(){if(subtitleTickerInterval){clearInterval(subtitleTickerInterval);subtitleTickerInterval=null;}}
window.__xuperUpdateProgress=function(pos,dur){var _spMini=r("screen-player");if(("player"!==ke.screen&&!("detail"===ke.screen&&_spMini&&_spMini.classList.contains("is-mini")))||"vod"!==ke.playerMode)return;if(window.__vodScrubActive)return;var p=Math.max(0,Number(pos)||0),d=Math.max(0,Number(dur)||0);if(d>0&&p>d)p=d;window.__simulatedCurrentTime=p;oi(p,d);sa(getVodCurrentTime());saveXuperHistory(p,d,false);};
function startPlayerTicker(){stopPlayerTicker();startSubtitleTicker();playerTickerInterval=setInterval(function(){var _spMini=r("screen-player");if(("player"===ke.screen||("detail"===ke.screen&&_spMini&&_spMini.classList.contains("is-mini")))&&"vod"===ke.playerMode){if(window.__vodScrubActive)return;var isExoAct=!!(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive());var isPaused=isExoAct?!!window.XeExoPlayer.isPaused():(pe?pe.paused:false);if(!isPaused){var dur=isExoAct?0:((pe&&isFinite(pe.duration)&&pe.duration>0)?pe.duration:0);if(!dur)dur=(ke.playerEpisode&&ke.playerEpisode.duration?ai(ke.playerEpisode.duration):(ke.playerItem&&ke.playerItem.duration?ai(ke.playerItem.duration):7200));if(isExoAct){var exoD=window.XeExoPlayer.getDuration();if(exoD>0)dur=exoD;var exoC=window.XeExoPlayer.getCurrentTime();window.__simulatedCurrentTime=exoC>0?exoC:(window.__simulatedCurrentTime||0);}else if(pe&&pe.currentTime>0){window.__simulatedCurrentTime=pe.currentTime;}else if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()){window.__simulatedCurrentTime=window.CactusAVPlay.getCurrentPosition();}else{window.__simulatedCurrentTime=(window.__simulatedCurrentTime||0)+1;}var cur=window.__simulatedCurrentTime;if(dur>0&&cur>dur)cur=dur;oi(cur,dur);sa(getVodCurrentTime());saveXuperHistory(cur,dur,false);if((isExoAct?dur>60:dur>30)&&cur>=dur-1.5&&!episodeCompletionFired){handleEpisodeCompletion();}}}},1000);}
function stopPlayerTicker(){if(playerTickerInterval){clearInterval(playerTickerInterval);playerTickerInterval=null;}stopSubtitleTicker();}
function buildHistoryPanel(){var panel=n("div","settings-panel history-panel is-active"),tabsRow=n("div","history-tabs"),subTabs=[{id:"history",label:"Historia"},{id:"favs",label:"Mis favoritos"}];for(var i=0;i<subTabs.length;i++)(function(st){var tabBtn=n("div","history-tab focusable"+(historyCurrentSubTab===st.id?" is-selected":""),st.label);tabBtn._activate=function(){historyCurrentSubTab=st.id;refreshHistoryPanel();};tabsRow.appendChild(tabBtn);})(subTabs[i]);panel.appendChild(tabsRow);panel.appendChild(n("div","history-rule"));var list=[];if("history"===historyCurrentSubTab){list=getXuperHistory();}else if("favs"===historyCurrentSubTab){if(!xuperProfile)loadXuperProfile();for(var o=0;o<u.length;o++){if(ke.favs&&ke.favs[String(u[o].id)]){list.push({id:u[o].id,title:u[o].title||u[o].name,poster:u[o].poster||u[o].cover,series:!!I(u[o]),position:0,_rawItem:u[o]});}}}var countRow=n("div","history-total","Total ");countRow.appendChild(n("span",null,String(list.length)));panel.appendChild(countRow);var grid=n("div","history-grid scrollable");if(list.length){for(var c=0;c<list.length&&c<40;c++)(function(cardItem){var card=n("div","history-card focusable"),img=document.createElement("img");img.className="history-poster";img.src=cardItem.poster||"media/ui/common/xsyetv-placeholder.png";img.onerror=function(){this.src="media/ui/common/xsyetv-placeholder.png";};card.appendChild(img);var progText=cardItem.series?("Ya miró hasta "+(cardItem.episodeNumber?("epis. "+cardItem.episodeNumber):"un episodio")):("Ya miró hasta "+(cardItem.position>0?formatTimeProgress(cardItem.position):"el inicio"));if("favs"===historyCurrentSubTab)progText="En favoritos";card.appendChild(n("div","history-progress",progText));card.appendChild(n("div","history-card-title",cardItem.title||"Contenido"));card._activate=function(){var isHistory="history"===historyCurrentSubTab,target=xeHistoryEntryToItem(cardItem,isHistory),exitAt=0;try{exitAt=Number(localStorage.getItem("xuper_last_app_exit_at"))||0;}catch(_){}var isOkru=String(cardItem.id).indexOf("okru:")===0;if(isOkru&&target)target.streamUrl="";var canAsk=!!(!isOkru&&isHistory&&Number(cardItem.position)>15&&Number(cardItem.updatedAt)>0&&exitAt>=Number(cardItem.updatedAt)-5000&&(Date.now()-exitAt)>=120000);window.__xuperResumeEligible=false;window.__resumeStartTime=0;window.__simulatedCurrentTime=0;if(!canAsk){if(isHistory&&Number(cardItem.position)>15){window.__resumeStartTime=Number(cardItem.position);window.__simulatedCurrentTime=Number(cardItem.position);}At(target);return;}H(target,function(){try{localStorage.removeItem("xuper_last_app_exit_at");}catch(_){}var requested=target.episodes&&target.episodes.length?target.episodes[0]:null;showResumePrompt(target,requested,function(pos,chosen){window.__resumeStartTime=pos;window.__simulatedCurrentTime=pos;if(chosen&&target.episodes&&target.episodes.length){for(var qi=0;qi<target.episodes.length;qi++)if(target.episodes[qi]===chosen||String(target.episodes[qi].id)===String(chosen.id)){if(qi>0)target.episodes.unshift(target.episodes.splice(qi,1)[0]);break;}}At(target);},true);});};grid.appendChild(card);})(list[c]);}else{grid.appendChild(n("div","history-grid-empty","No hay títulos para mostrar todavía."));}panel.appendChild(grid);return panel;}
function refreshHistoryPanel(){if(Oe&&Oe.history&&le){var newP=buildHistoryPanel();le.replaceChild(newP,Oe.history);Oe.history=newP;var f=Be(newP);if(f)Fe(f);}}
try{loadXuperProfile();}catch(e){}
var Ie=!1,Te=[],Ee=[],Me=[],qe=[],Oe={},Ae=[],De=[],Pe=null;
function isMobileViewport(){return!!(document.documentElement&&document.documentElement.classList&&document.documentElement.classList.contains("xe-mobile"));}
function syncMobileChrome(){
  var docEl=document.documentElement;
  if(docEl){
    docEl.classList.toggle("xe-is-live-tab",("home"===ke.screen&&0===ke.tab));
    docEl.classList.toggle("xe-hide-mob-bars",("player"===ke.screen));
    docEl.classList.toggle("xe-hide-mob-bottom",("player"===ke.screen||"detail"===ke.screen));
  }
  var bHome=r("mob-nav-home"),bLive=r("mob-nav-live"),bAcc=r("mob-nav-account");
  if(bHome)bHome.classList.toggle("is-active",("home"===ke.screen&&ke.tab>0)||"filter"===ke.screen||"search"===ke.screen||"detail"===ke.screen);
  if(bLive)bLive.classList.toggle("is-active",("home"===ke.screen&&0===ke.tab));
  if(bAcc)bAcc.classList.toggle("is-active",("settings"===ke.screen||"history-manager"===ke.screen));
  var subnav=r("mobile-vod-subnav");
  if(subnav){
    var showSub=("home"===ke.screen&&ke.tab>0);
    subnav.classList.toggle("is-visible",showSub);
    var btns=subnav.querySelectorAll(".mob-vod-tab");
    for(var bi=0;bi<btns.length;bi++){
      var isSel=(Number(btns[bi].getAttribute("data-tab"))===ke.tab);
      btns[bi].classList.toggle("is-selected",isSel);
      if(isSel&&btns[bi].offsetParent!==null){
        var sLeft=btns[bi].offsetLeft-(subnav.clientWidth/2)+(btns[bi].offsetWidth/2);
        if(sLeft<0)sLeft=0;
        subnav.scrollLeft=sLeft;
      }
    }
  }
}
var __xeRectPass=0;
function Ne(e){if(!e||!e.getBoundingClientRect)return!1;var _xrd=document.getElementById("xuper-resume-dialog");if(_xrd&&!_xrd.contains(e))return!1;if(s(e,".player-touch-bar .focusable")&&document.documentElement.classList.contains("xe-device-tv")){var pt=s(e,"#player-touch-bar");if(se&&se.classList.contains("is-vod")&&!se.classList.contains("is-mini"))return!1;if(pt&&!pt.classList.contains("is-hidden-bar")&&null!==e.offsetParent)return!0;}var _vbi=s(e,".player-vod-infobar");if(_vbi&&!_vbi.classList.contains("is-active"))return!1;if(typeof isLiveSearchOpen!=="undefined"&&isLiveSearchOpen)return!!s(e,"#live-channel-search-overlay")&&null!==e.offsetParent;if(ke.episodeBrowserOpen)return!!s(e,"#player-episodes")&&null!==e.offsetParent;if(ji)return!!s(e,"#dialog-playsettings")&&null!==e.offsetParent;if(Vi)return!!s(e,"#player-playsetting-view")&&null!==e.offsetParent;var i=s(e,".home-page");if(i&&!i.classList.contains("is-current"))return!1;var a=s(e,".settings-panel");if(a&&!a.classList.contains("is-active"))return!1;var n=s(e,".search-hot");if(n&&n.classList.contains("is-hidden"))return!1;var r=s(e,".search-results");if(r&&!r.classList.contains("is-active"))return!1;var o=s(e,".player-channels");if(o&&!o.classList.contains("is-active"))return!1;var l=s(e,".player-infobar");if(l&&!l.classList.contains("is-active"))return!1;if(null===e.offsetParent)return!1;var t=e.getBoundingClientRect();e._xeRect=t;e._xeRectPass=__xeRectPass;return!(t.width<1||t.height<1)}function Re(){__xeRectPass++;var scr,sel=".focusable";if(typeof isLiveSearchOpen!=="undefined"&&isLiveSearchOpen)scr=r("live-channel-search-overlay")||document;else if(window.XePlayerSources&&window.XePlayerSources.isOpen&&window.XePlayerSources.isOpen())scr=r("xe-sources-drawer")||document;else if(ji)scr=r("dialog-playsettings");else if(Vi)scr=r("player-playsetting-view");else if("home"===ke.screen){scr=r("screen-home")||document;sel="#home-tabs .focusable, #home-notify .focusable, .home-page.is-current .focusable";}else scr=r("screen-"+ke.screen)||document;if(!scr)scr=document;for(var e=scr.querySelectorAll(sel),t=[],i=0;i<e.length;i++){var el=e[i];if(Ne(el))t.push(el);}for(var j=0;j<t.length;j++){var fel=t[j];if(fel.tagName&&!/^(VIDEO|INPUT|TEXTAREA|SELECT)$/i.test(fel.tagName)&&!fel.hasAttribute("tabindex"))fel.setAttribute("tabindex","0");}return t}/* TV/PC: el desplazamiento de las filas de portadas se calcula con las medidas reales (antes suponía tarjetas de
   230x335 con 26 px de separación y filas de 415 px; con las tarjetas de ahora la fila de abajo quedaba cortada
   y los títulos no se veían, y las tarjetas lejanas salían de la pantalla). */
function xeScrollCardIntoView(e){
  var tr=e._trackEl,pg=e._pageEl,sec=tr.parentNode,kids=tr.children;
  var padL=(void 0!==tr._padL)?tr._padL:(tr._padL=(function(){var cs=window.getComputedStyle?window.getComputedStyle(tr):null;return cs?(parseFloat(cs.paddingLeft)||0):12;})());
  var pitch=(void 0!==tr._pitch)?tr._pitch:(tr._pitch=((kids.length>1&&kids[1].offsetLeft>kids[0].offsetLeft)?kids[1].offsetLeft-kids[0].offsetLeft:e.offsetWidth+24));
  var cLeft=padL+e._colIdx*pitch,cRight=cLeft+e.offsetWidth,tScr=tr.scrollLeft,viewW=tr.clientWidth||1700;
  if(cLeft<tScr+20)tr.scrollLeft=Math.max(0,cLeft-30);
  else if(cRight>tScr+viewW-40)tr.scrollLeft=cRight-viewW+50;
  var secH=(sec&&sec.offsetHeight)||415,rTop=e._rowTop||(sec&&sec.offsetTop)||860,viewH=pg.clientHeight||940,pScr=pg.scrollTop;
  var bottom=rTop+secH+16;
  if(rTop<pScr+40)pg.scrollTop=Math.max(0,rTop-40);
  else if(bottom>pScr+viewH)pg.scrollTop=Math.min(bottom-viewH,Math.max(0,rTop-40));
}
function Ue(e){if(e&&e._isBento&&e._pageEl){if(e._pageEl.scrollTop!==0)e._pageEl.scrollTop=0;return;}if(e&&void 0!==e._colIdx&&e._trackEl&&e._pageEl){if(xeIsTvOrPc()){xeScrollCardIntoView(e);return;}var cLeft=10+256*e._colIdx,cRight=cLeft+230,tScr=e._trackEl.scrollLeft;if(cLeft<tScr+20)e._trackEl.scrollLeft=Math.max(0,cLeft-30);else if(cRight>tScr+1660)e._trackEl.scrollLeft=cRight-1650;var rTop=e._rowTop||860,pScr=e._pageEl.scrollTop;if(rTop<pScr+40)e._pageEl.scrollTop=Math.max(0,rTop-40);else if(rTop+415>pScr+940)e._pageEl.scrollTop=rTop+415-940;return;}var app=document.getElementById("app"),scale=1;if(app&&app.style.transform){var sm=/scale\(([\d\.]+)\)/.exec(app.style.transform);if(sm)scale=parseFloat(sm[1])||1;}for(var t=s(e,".scrollable");t;){var cell=(e.parentNode&&e.parentNode.classList&&e.parentNode.classList.contains("search-cell"))?e.parentNode:null;var target=cell||e;var i=target.getBoundingClientRect(),a=t.getBoundingClientRect();if(i.top<a.top){t.scrollTop=Math.max(0,t.scrollTop-(a.top-i.top+40)/scale);}else if(i.bottom>a.bottom){t.scrollTop+=(i.bottom-a.bottom+40)/scale;}if(t.scrollWidth>t.clientWidth+1&&!t.classList.contains("home-page")){if(i.left<a.left){t.scrollLeft-=(a.left-i.left+40)/scale;}else if(i.right>a.right){t.scrollLeft+=(i.right-a.right+40)/scale;}}t=s(t.parentNode,".scrollable");}}function syncNativeFocus(el){try{if(!el||!el.tagName||/^(VIDEO|INPUT|TEXTAREA|SELECT)$/i.test(el.tagName))return;if(!el.hasAttribute("tabindex"))el.setAttribute("tabindex","0");if(typeof isMobileViewport==="function"&&isMobileViewport()&&!window.__xsyetvDpadAvailable)return;if(document.activeElement!==el&&el.focus){try{el.focus({preventScroll:true});}catch(_f){el.focus();}}}catch(_fe){}}function Fe(e,t){__lastNavInputTs=Date.now();if(e){if("home"===ke.screen&&window.__xeHomeNeedsRebuild&&void 0!==e._tab){var _tIdx=e._tab;if(xeFlushPendingHomeRebuild(!0)&&Ee[_tIdx])e=Ee[_tIdx];}if(ke.focus!==e){ke.focus&&ke.focus.classList.remove("is-focused"),ke.focus=e,e.classList.add("is-focused"),e._onFocus&&e._onFocus(),La(),xeSeasonMenuGuard(e);var i=r("home-tabs");if(i&&"home"===ke.screen){var a=s(e,".home-tabs");i.classList.toggle("is-expanded",!!a),i.classList.toggle("is-collapsed",!a);var n=document.querySelector(".home-sidebar-bg");n&&n.classList.toggle("is-on",!!a)}}t||Ue(e);syncNativeFocus(e);}}function Be(e){for(var t=e.querySelectorAll(".focusable"),i=0;i<t.length;i++)if(Ne(t[i]))return t[i];return null}function He(e){if("player"===ke.screen&&document.documentElement.classList.contains("xe-device-tv")){var _tvFocusables=Re();if(!ke.focus||_tvFocusables.indexOf(ke.focus)<0){if(_tvFocusables.length){Fe(_tvFocusables[0]);return;}}}if(ke.focus){if(!ke.focus._onMove||!ke.focus._onMove(e)){for(var t="home"===ke.screen&&s(ke.focus,".home-page"),i="home"===ke.screen&&s(ke.focus,".home-tabs"),sp="settings"===ke.screen&&s(ke.focus,".settings-panel"),sm="settings"===ke.screen&&s(ke.focus,".settings-menu"),a=Re(),_rp=__xeRectPass,n=(ke.focus._xeRectPass===_rp&&ke.focus._xeRect)?ke.focus._xeRect:ke.focus.getBoundingClientRect(),r=n.left+n.width/2,o=n.top+n.height/2,l=null,d=1e9,c=0;c<a.length;c++){var p=a[c];if(p!==ke.focus&&((!t||!s(p,".home-tabs"))&&(!i||s(p,".home-tabs"))&&(!sp||!s(p,".settings-menu"))&&(!sm||s(p,".settings-menu")))){var u,f,v,h=(p._xeRectPass===_rp&&p._xeRect)?p._xeRect:p.getBoundingClientRect(),m=h.left+h.width/2-r,g=h.top+h.height/2-o;if("left"===e){if(m>-4)continue;u=Math.max(0,n.left-h.right),f=Math.abs(g),v=h.bottom>n.top+2&&h.top<n.bottom-2;if(t&&!v&&Math.abs(g)>120)continue;}else if("right"===e){if(m<4)continue;u=Math.max(0,h.left-n.right),f=Math.abs(g),v=h.bottom>n.top+2&&h.top<n.bottom-2;if(t&&!v&&Math.abs(g)>120)continue;}else if("up"===e){if(g>-4)continue;u=Math.max(0,n.top-h.bottom),f=Math.abs(m),v=h.right>n.left+2&&h.left<n.right-2}else{if(g<4)continue;u=Math.max(0,h.top-n.bottom),f=Math.abs(m),v=h.right>n.left+2&&h.left<n.right-2}var y=u+2*f+(v?0:320);y<d&&(d=y,l=p)}}l?Fe(l):"left"===e&&t&&Ee[ke.tab]?Fe(Ee[ke.tab]):"left"===e&&sp&&oe&&(Fe(oe.querySelector(".settings-item.is-selected")||Ae[0]))}}else{var b=Re();b.length&&Fe(b[0])}}function ze(e){if("websearch"===e&&pe){try{pe.pause()}catch(_){}}if("search"!==e&&typeof xeCloseNativeSearch==="function")xeCloseNativeSearch(!1);if("detail"!==e&&typeof Ft==="function")Ft();if(("home"!==e||0!==ke.tab)&&!window.__xeKeepLiveOnTransition&&typeof ht==="function")ht();if("player"!==e&&typeof exitPlayerMaximize==="function")exitPlayerMaximize();for(var t=document.querySelectorAll(".screen"),i=0;i<t.length;i++)t[i].classList.remove("is-active");var a=r("screen-"+e);if(a&&a.classList.add("is-active"),ke.screen=e,"home"===e&&typeof xeFlushPendingHomeRebuild==="function"&&xeFlushPendingHomeRebuild(!1),r("screen-home")&&(r("screen-home").style.display="player"===e?"none":""),r("screen-detail")&&(r("screen-detail").style.display="player"===e?"none":""),"player"!==e&&ke.episodeBrowserOpen&&qa(!0),"player"!==e&&"detail"!==e){ji&&Ha(),Vi&&xa();var n=r("screen-player");n&&(n.classList.remove("is-mini"),n.classList.remove("is-active")),window.__xeKeepLiveOnTransition?xeKeepLiveLightCleanup():dn(),Ki++,ta=[],zi&&(zi.innerHTML="")}syncMobileChrome();}var Ve=0,exitArm=0;function exitApp(){if(window.__xeNativeBackActive){window.__xeWantsExit=!0;return}try{if(window.tizen&&window.tizen.application&&window.tizen.application.getCurrentApplication){window.tizen.application.getCurrentApplication().exit();return;}}catch(e){}try{if(window.webOSTV&&window.webOSTV.platformBack){window.webOSTV.platformBack();return;}if(window.PalmSystem&&window.PalmSystem.platformBack){window.PalmSystem.platformBack();return;}}catch(e){}try{window.__xeLeaveApp&&window.__xeLeaveApp();}catch(e){}}function je(force){var e=Date.now();if(!force&&e-Ve<250)return;if(typeof xeNativeSearchActive==="function"&&xeNativeSearchActive()){Ve=e;xeCloseNativeSearch(!0);return;}if(xeLcsNativeActive()){Ve=e;xeCloseLcsNative();var _lb=r("lcs-input-box");_lb&&Fe(_lb);return;}if(xeCloseResumePrompt()){Ve=e;return;}var _srcDr=r("xe-sources-drawer");if(_srcDr&&_srcDr.classList.contains("is-open")){Ve=e;if(window.XePlayerSources&&window.XePlayerSources.close)window.XePlayerSources.close(!0);else _srcDr.classList.remove("is-open");return;}if(Ve=e,ji)Ha();else{if("player"===ke.screen){if(ke.episodeBrowserOpen){if(xeSeasonMenuIsOpen()){xeCloseSeasonMenu();var _tg=r("pe-season-toggle");_tg&&Fe(_tg);return;}return void qa();}if(Vi)return void xa();if(ke.channelsOpen)return void Sn();var ret=ke.playerReturn;if(ret&&"detail"===ret.screen){ui(),vi();if(typeof exitPlayerMaximize==="function")exitPlayerMaximize();var t=r("screen-player"),i=r("screen-detail");t&&(t.classList.add("is-mini"),t.classList.add("is-active")),i&&(i.style.display="",i.classList.add("is-active")),ke.screen="detail";syncMobileChrome();fi();if(window.XeExoPlayer&&window.XeExoPlayer.syncBounds){setTimeout(function(){window.XeExoPlayer.syncBounds(!0);},40);}var a=!1;if(ke.detailNeedsRebuild&&ke.detail){ke.detailNeedsRebuild=!1,Pt(ke.detail),a=!0;var n=Y?Y.querySelector(".detail-season"):null;n&&Fe(n)}else ke.detail&&Na(ke.detail);if(!a)if(ret.focus&&Ne(ret.focus))Fe(ret.focus);else{var o=K?K.querySelector(".focusable"):null;o&&Fe(o)}return;}if(ke.infobar)return void ui();if(ke.vodInfobarVisible)return void vi();var wasLiveMode=("live"===ke.playerMode);if(wasLiveMode&&!(ret&&("search"===ret.screen||"filter"===ret.screen||"history-manager"===ret.screen||"settings"===ret.screen))&&xeHasActiveLivePlayerElement()){xeExitLivePlayerSeamless(ret);return;}if(typeof exitPlayerMaximize==="function")exitPlayerMaximize();dn();var l=r("screen-player");l&&(l.classList.remove("is-mini"),l.classList.remove("is-active")),ret&&("search"===ret.screen||"filter"===ret.screen||"history-manager"===ret.screen||"settings"===ret.screen)?(ze(ret.screen),ret.focus&&Ne(ret.focus)&&Fe(ret.focus)):(ze("home"),Ze(ke.tab,!1),wasLiveMode&&0===ke.tab&&mt(xeLiveChannelToPlay(),!0),ret&&ret.focus&&Ne(ret.focus)?Fe(ret.focus):Ee[ke.tab]&&Fe(Ee[ke.tab]));return;}if("detail"!==ke.screen){if("filter"===ke.screen)return void closeFilterScreen();if("history-manager"===ke.screen){if(hmEditMode){hmEditMode=false;renderHistoryManager();return;}ze("home");Ze(ke.tab,false);var recBtn=document.querySelector(".notify-item.rec");if(recBtn&&Ne(recBtn))Fe(recBtn);else if(Ee[ke.tab])Fe(Ee[ke.tab]);return;}if("search"===ke.screen)return Wt(),ze("home"),Ze(ke.tab,!1),void(Ee[ke.tab]&&Fe(Ee[ke.tab]));if("websearch"===ke.screen){if(window.XeWebSearch&&window.XeWebSearch.back&&window.XeWebSearch.back())return;return void closeWebSearchScreen();}if("settings"===ke.screen)return ze("home"),Ze(ke.tab,!1),void(Ee[ke.tab]&&Fe(Ee[ke.tab]));if("home"===ke.screen){if(1!==ke.tab||(Ee[1]&&ke.focus!==Ee[1])){if(1!==ke.tab)Ze(1,!0);if(Ee[1])Fe(Ee[1]);return;}var _now=Date.now();if(exitArm&&_now-exitArm<3e3){exitArm=0;exitApp();return;}exitArm=_now;showPlayerToast("Pulsa de nuevo para salir");setTimeout(function(){if(exitArm&&Date.now()-exitArm>=3e3)exitArm=0;},3e3)}}else{if(Ut){Ft();var t=Y?Y.querySelector(".detail-season"):null;return void(t&&Fe(t))}var i=r("screen-detail");if(i&&i.classList.contains("is-synopsis-open"))return void Dt();dn();var a=r("screen-player");a&&(a.classList.remove("is-mini"),a.classList.remove("is-active"));var n=ke.detailReturn;n&&("search"===n.screen||"websearch"===n.screen||"filter"===n.screen||"history-manager"===n.screen||"settings"===n.screen)?(ze(n.screen),n.focus&&Ne(n.focus)&&Fe(n.focus)):(ze("home"),Ze(ke.tab,!1),n&&n.focus&&Ne(n.focus)?Fe(n.focus):Ee[ke.tab]&&Fe(Ee[ke.tab]))}}}function We(){ke.focus&&ke.focus._activate&&ke.focus._activate()}function isVodCtrlVisible(el){if(!el)return!1;if(("vod-btn-back"===el.id||"vod-btn-settings"===el.id||"vod-btn-episodes"===el.id)&&!xeIsTvOrPc())return!1;var spEl=r("screen-player")||se;if("vod-btn-episodes"===el.id&&(!spEl||!spEl.classList.contains("is-series")))return!1;if(spEl&&spEl.classList.contains("is-mini")&&("vod-btn-back"===el.id||"vod-btn-settings"===el.id||"vod-btn-episodes"===el.id||el.classList.contains("is-seek-step")))return!1;try{var cs=window.getComputedStyle?window.getComputedStyle(el):null;if(cs&&("none"===cs.display||"hidden"===cs.visibility))return!1}catch(_){}if(document.documentElement&&document.documentElement.offsetWidth>0&&el.getBoundingClientRect){var rc=el.getBoundingClientRect();if(!rc||rc.width<1||rc.height<1)return!1}return!0}function getVodBottomControls(){var row=ve?ve.querySelector(".vod-bottom-row"):null;if(!row)return[];for(var btns=row.querySelectorAll(".vod-ctrl-btn.focusable"),out=[],i=0;i<btns.length;i++)isVodCtrlVisible(btns[i])&&out.push(btns[i]);return out}function isVodControlFocused(){return!(!ke.infobar||!ke.focus||!s(ke.focus,".player-vod-infobar"))}var XE_LIVE_BAR_IDS=["ptb-btn-back","ptb-btn-playpause","ptb-btn-channels","ptb-btn-prev","ptb-btn-next","ptb-btn-sources","ptb-btn-settings","ptb-btn-fullscreen"];
function xeLiveBarControls(){var o=[];for(var i=0;i<XE_LIVE_BAR_IDS.length;i++){var b=r(XE_LIVE_BAR_IDS[i]);if(b&&Ne(b))o.push(b);}return o;}
function xeLiveBarFocused(){return"player"===ke.screen&&"live"===ke.playerMode&&!ke.channelsOpen&&!!(ke.focus&&ke.focus.classList&&ke.focus.classList.contains("ptb-btn"));}
function xeLiveBarMove(d){var c=xeLiveBarControls(),i=c.indexOf(ke.focus);if(i<0)return;var n2=Math.max(0,Math.min(c.length-1,i+d));if(c[n2])Fe(c[n2]);}
function xeLiveBarEnter(){var c=xeLiveBarControls();if(!c.length)return!1;var ch=r("ptb-btn-channels");Fe(ch&&c.indexOf(ch)>=0?ch:c[0]);return!0;}
function moveVodControlFocus(dir){var list=getVodBottomControls();if(!list.length)return!1;var idx=list.indexOf(ke.focus);if(idx<0){var pref=r("vod-btn-playpause"),prefSet=r("vod-btn-settings");return Fe(pref&&isVodCtrlVisible(pref)?pref:(prefSet&&isVodCtrlVisible(prefSet)?prefSet:list[0])),ci(),!0}/* TV maximizado: Izquierda sobre el botón que está junto a "Volver" (Ajustes, o Episodios en series) ejecuta Volver directamente y regresa al mini, sin tener que seleccionarlo y apretar OK. */if("left"===dir&&idx>0&&list[idx-1]&&"vod-btn-back"===list[idx-1].id&&document.documentElement.classList.contains("xe-device-tv")){var _spm=r("screen-player")||se;if(_spm&&!_spm.classList.contains("is-mini")){exitPlayerToMenu();return!0;}}return"left"===dir&&idx>0?Fe(list[idx-1]):"right"===dir&&idx<list.length-1&&Fe(list[idx+1]),ci(),!0}var __xeLastKeyEvt=null;function $e(e){if(!e||e===__xeLastKeyEvt)return;__xeLastKeyEvt=e;var _tg=e&&e.target;if(_tg&&"tv-search-input"===_tg.id)return;if(_tg&&/^(INPUT|TEXTAREA|SELECT)$/i.test(_tg.tagName)){var _tk=e.keyCode||e.which;if(27===_tk||"Escape"===e.key){_tg.blur&&_tg.blur();}else{return;}}if(window.__splashScreenVisible){e&&e.preventDefault&&e.preventDefault();e&&e.stopPropagation&&e.stopPropagation();return;}if(i())return a(),void(e&&e.preventDefault&&e.preventDefault());var t=e.keyCode||e.which,n=e.key||"",c=e.code||"",r=!0;
  var _isPause=("Pause"===n||"MediaPause"===n);
  if((19===t&&!_isPause)||"DPAD_UP"===n||"ArrowUp"===n||"Up"===n||"NavigationUp"===n||"GamepadDPadUp"===n||"ArrowUp"===c){t=38;}
  else if(20===t||"DPAD_DOWN"===n||"ArrowDown"===n||"Down"===n||"NavigationDown"===n||"GamepadDPadDown"===n||"ArrowDown"===c){t=40;}
  else if(21===t||"DPAD_LEFT"===n||"ArrowLeft"===n||"Left"===n||"NavigationLeft"===n||"GamepadDPadLeft"===n||"ArrowLeft"===c){t=37;}
  else if(22===t||"DPAD_RIGHT"===n||"ArrowRight"===n||"Right"===n||"NavigationRight"===n||"GamepadDPadRight"===n||"ArrowRight"===c){t=39;}
  else if(23===t||66===t||160===t||"DPAD_CENTER"===n||"Select"===n||"OK"===n||"Enter"===n||"Accept"===n||"GamepadA"===n||"Enter"===c||"NumpadEnter"===c||"Select"===c){t=13;}
  else if(4===t||10182===t||"Back"===n||"GoBack"===n||"BrowserBack"===n||"XF86Back"===n||"Exit"===n||"BrowserBack"===c){t=461;}
  if(461===t||10009===t){if(e.repeat&&document.documentElement.classList.contains("xe-device-tv")){e.preventDefault&&e.preventDefault();return;}if("tizenhwkey"!==e.type&&window.__xeLastTizenHwBackTs&&Date.now()-window.__xeLastTizenHwBackTs<250){e.preventDefault&&e.preventDefault();e.stopPropagation&&e.stopPropagation();return;}if("keydown"===e.type||"tizenhwkey"===e.type){window.__xeLastBackKeyTs=Date.now();window.__xeBackHandledInKeydownTs=Date.now();}}
  if(window.__xsyetvDpadAvailable&&!window.__xsyetvDpadEnabled&&(37===t||38===t||39===t||40===t||13===t||461===t)){
    var _savedPref=null;try{_savedPref=localStorage.getItem("xuper.dpad_enabled");}catch(_){}
    if(_savedPref!=="0"){window.__xsyetvDpadEnabled=true;updateRemoteDpadButton();}
  } 
  if(typeof isLiveSearchOpen!=="undefined"&&isLiveSearchOpen){
    if(461===t||10009===t||27===t||"Back"===n||"GoBack"===n||"Escape"===n){
      closeLiveChannelSearch();
      e.preventDefault&&e.preventDefault();
      e.stopPropagation&&e.stopPropagation();
      return;
    }
    if(8===t){
      if(lcsCurrentQuery&&lcsCurrentQuery.length>0){
        lcsCurrentQuery=lcsCurrentQuery.slice(0,-1);
        updateLiveChannelSearchUI();
      }else{
        closeLiveChannelSearch();
      }
      e.preventDefault&&e.preventDefault();
      e.stopPropagation&&e.stopPropagation();
      return;
    }
    if(13===t){
      if(ke.focus&&ke.focus._activate){
        ke.focus._activate();
      }
      e.preventDefault&&e.preventDefault();
      e.stopPropagation&&e.stopPropagation();
      return;
    }
    if(37===t||38===t||39===t||40===t){
      var lcsDir = (37===t) ? "left" : ((38===t) ? "up" : ((39===t) ? "right" : "down"));
      if(ke.focus&&ke.focus._onMove&&ke.focus._onMove(lcsDir)){
        e.preventDefault&&e.preventDefault();
        e.stopPropagation&&e.stopPropagation();
        return;
      }
      He(lcsDir);
      e.preventDefault&&e.preventDefault();
      e.stopPropagation&&e.stopPropagation();
      return;
    }
    if(n&&1===n.length&&/^[a-zA-Z0-9 ]$/.test(n)&&13!==t&&32!==t){
      lcsCurrentQuery+=(n===" "?" ":n.toUpperCase());
      updateLiveChannelSearchUI();
      e.preventDefault&&e.preventDefault();
      e.stopPropagation&&e.stopPropagation();
      return;
    }
  }
  
  var isFavToggleKey = (405 === t || 406 === t || "ColorF2Yellow" === n || "Yellow" === n || "ColorF3Blue" === n || "Blue" === n);
  if (isFavToggleKey && ke.focus && void 0 !== ke.focus._channel && z[ke.focus._channel]) {
    var chToFav = z[ke.focus._channel];
    var wasAdded = toggleChannelFavorite(chToFav);
    showPlayerToast(wasAdded ? "⭐ Canal agregado a tus Favoritos" : "Canal eliminado de tus Favoritos");
    if (rt && (rt.id === "favorites" || rt.isFavorite)) {
      loadFavoritesCategory(function(){ Ja(); });
    }
    e.preventDefault && e.preventDefault();
    return;
  }
if(typeof isLiveSearchOpen!=="undefined"&&isLiveSearchOpen&&(461===t||10009===t||27===t||"Back"===n||"GoBack"===n||"Escape"===n)){
    closeLiveChannelSearch();
    e.preventDefault&&e.preventDefault();
    e.stopPropagation&&e.stopPropagation();
    return;
  }
if(typeof isLiveCatsOpen!=="undefined"&&isLiveCatsOpen&&!document.documentElement.classList.contains("xe-device-pc")&&!document.documentElement.classList.contains("xe-device-tv")&&(461===t||10009===t||27===t||"Back"===n||"GoBack"===n||"Escape"===n)){
    closeLiveCategoriesBar();
    e.preventDefault&&e.preventDefault();
    e.stopPropagation&&e.stopPropagation();
    return;
  }if("search"===ke.screen&&8===t&&(ke.searchQuery||"").length>0){var _sq=(ke.searchQuery||"").slice(0,-1);ke.searchQuery=_sq;Vt();if(!_sq)Wt();e.preventDefault&&e.preventDefault();e.stopPropagation&&e.stopPropagation();return;}if(461===t||10009===t||27===t||8===t||"Back"===n||"GoBack"===n||"Escape"===n)return(window.XePlayerSources&&window.XePlayerSources.isOpen&&window.XePlayerSources.isOpen())?(window.XePlayerSources.close(!0),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):ke.episodeBrowserOpen?(xeSeasonMenuIsOpen()?(xeCloseSeasonMenu(),document.getElementById("pe-season-toggle")&&Fe(document.getElementById("pe-season-toggle"))):qa(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):vt?(_t(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):ji?(Ha(!0),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):Vi?(xa(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):xeLiveBarFocused()?(Fe(se),pi(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):("player"===ke.screen&&"live"===ke.playerMode&&ke.focus&&ke.focus.classList&&ke.focus.classList.contains("pi-star"))?(Fe(se),ci(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):("player"===ke.screen&&"live"===ke.playerMode&&ke.infobar&&!ke.channelsOpen)?(ui(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):("player"===ke.screen&&"vod"===ke.playerMode&&isVodControlFocused())?(ui(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):ke.channelsOpen?(Sn(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):"filter"===ke.screen?(closeFilterScreen(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation())):(je(),e.preventDefault&&e.preventDefault(),void(e.stopPropagation&&e.stopPropagation()));if(ke.episodeBrowserOpen){var o=s(ke.focus,"#pe-seasons"),l=s(ke.focus,"#pe-episodes");if(37===t){if(ke.focus&&ke.focus._onMove&&ke.focus._onMove("left")){}else if(l&&Mi&&"none"!==Mi.style.display){var d=document.getElementById("pe-season-toggle");d&&Fe(d)}else He("left")}else if(39===t){if(ke.focus&&ke.focus._onMove&&ke.focus._onMove("right")){}else if(o){var c=qi?qi.querySelector(".pe-ep.is-current")||Be(qi):null;c&&Fe(c)}else He("right")}else 38===t?He("up"):40===t?He("down"):13===t||32===t?We():r=!1;r&&e.preventDefault&&e.preventDefault()}else{var p=415===t||"MediaPlay"===n||"Play"===n,u=19===t||"MediaPause"===n||"Pause"===n,f=10252===t||"MediaPlayPause"===n,v=417===t||"MediaFastForward"===n||"FastForward"===n,h=412===t||"MediaRewind"===n||"Rewind"===n,m=413===t||"MediaStop"===n||"Stop"===n;if("player"===ke.screen){if(p){if(pe&&pe.paused){try{pe.play()}catch(e){}li("none"),pi()}return void(e.preventDefault&&e.preventDefault())}if(u){if(pe&&!pe.paused){try{pe.pause()}catch(e){}li("pause"),pi()}return void(e.preventDefault&&e.preventDefault())}if(f)return di(),void(e.preventDefault&&e.preventDefault());if(v)return si(15),void(e.preventDefault&&e.preventDefault());if(h)return si(-15),void(e.preventDefault&&e.preventDefault());if(m)return je(),void(e.preventDefault&&e.preventDefault())}var g=457===t||93===t||467===t||"Menu"===n||"ContextMenu"===n;if("player"===ke.screen&&"vod"===ke.playerMode&&g)return ji?Ha():Ba(),void(e.preventDefault&&e.preventDefault());if("player"===ke.screen&&"live"===ke.playerMode&&g&&xeIsTv()&&!ke.channelsOpen&&xeLiveBarEnter())return void(e.preventDefault&&e.preventDefault());if("player"===ke.screen&&(37===t||38===t||39===t||40===t)){if(window.XePlayerSources&&window.XePlayerSources.isOpen&&window.XePlayerSources.isOpen())return 37===t?He("left"):38===t?He("up"):39===t?He("right"):40===t&&He("down"),void(e.preventDefault&&e.preventDefault(),e.stopPropagation&&e.stopPropagation());if(ji)return 37===t?He("left"):38===t?He("up"):39===t?He("right"):40===t&&He("down"),void(e.preventDefault&&e.preventDefault());if(Vi)return wa(),37===t?He("left"):38===t?He("up"):39===t?He("right"):40===t&&He("down"),void(e.preventDefault&&e.preventDefault());if("vod"===ke.playerMode){if(isVodControlFocused()){if(37===t)return moveVodControlFocus("left"),void(e.preventDefault&&e.preventDefault());if(39===t)return moveVodControlFocus("right"),void(e.preventDefault&&e.preventDefault());if(38===t)return ui(),void(e.preventDefault&&e.preventDefault());if(40===t)return ci(),void(e.preventDefault&&e.preventDefault())}if(37===t)return si(-10),void(e.preventDefault&&e.preventDefault());if(39===t)return si(10),void(e.preventDefault&&e.preventDefault());if(40===t)return pi(),moveVodControlFocus("enter"),void(e.preventDefault&&e.preventDefault());if(38===t)return ke.infobar?ui():pi(),void(e.preventDefault&&e.preventDefault())}else if(ke.channelsOpen){var dir=37===t?"left":38===t?"up":39===t?"right":40===t?"down":null;if(dir&&ke.focus&&ke.focus._onMove&&ke.focus._onMove(dir))return void(e.preventDefault&&e.preventDefault());if(39===t)return Sn(),void(e.preventDefault&&e.preventDefault());if(38===t){var curIdx=De.indexOf(ke.focus);if(curIdx<0&&ke.focus&&void 0!==ke.focus._channel){for(var cj=0;cj<De.length;cj++)if(De[cj]._channel===ke.focus._channel){curIdx=cj;break;}}if(curIdx>0&&De[curIdx-1]){Fe(De[curIdx-1]);scrollChannelIntoView(De[curIdx-1]);}else{var C=ce?(ce.querySelector(".pc-cat-pill.is-selected")||ce.querySelector(".pc-cat-pill")):null;if(C)Fe(C);}return void(e.preventDefault&&e.preventDefault());}if(40===t){var curIdx=De.indexOf(ke.focus);if(curIdx<0&&ke.focus&&void 0!==ke.focus._channel){for(var cj=0;cj<De.length;cj++)if(De[cj]._channel===ke.focus._channel){curIdx=cj;break;}}if(curIdx>=0&&curIdx<De.length-1&&De[curIdx+1]){Fe(De[curIdx+1]);scrollChannelIntoView(De[curIdx+1]);}else if(s(ke.focus,".pc-categories")||s(ke.focus,".pc-header")){var curRow=De.filter(function(x){return x._channel===ke.channel;})[0]||De[0];if(curRow){Fe(curRow);scrollChannelIntoView(curRow);}}return void(e.preventDefault&&e.preventDefault());}if(37===t){var C=ce?(ce.querySelector(".pc-cat-pill.is-selected")||ce.querySelector(".pc-cat-pill")):null;if(C)Fe(C);return void(e.preventDefault&&e.preventDefault());}}else{if(xeLiveBarFocused()){if(37===t)xeLiveBarMove(-1);else if(39===t)xeLiveBarMove(1);else if(38===t){Fe(se);pi();}return void(e.preventDefault&&e.preventDefault());}var _curLiveCh=window.__xuperCurrentLiveChannel||z[ke.channel];if((38===t||40===t)&&_curLiveCh&&_curLiveCh._fromAgenda){pi();return void(e.preventDefault&&e.preventDefault());}if(38===t)return ke.channel>0?St(ke.channel-1,!1):z.length&&St(z.length-1,!1),pi(),void(e.preventDefault&&e.preventDefault());if(40===t)return ke.channel<z.length-1?St(ke.channel+1,!1):z.length&&St(0,!1),pi(),void(e.preventDefault&&e.preventDefault());if(37===t||39===t){var star=de?de.querySelector(".pi-star"):null;if(star&&star.style.display!=="none"){if(ke.focus===star){Fe(se);}else{Fe(star);}pi();}else if(ke.focus&&ke.focus.classList&&ke.focus.classList.contains("pi-star")){Fe(se);pi();}return void(e.preventDefault&&e.preventDefault());}ke.infobar?ci():pi()}}if(37===t)He("left");else if(38===t)He("up");else if(39===t)He("right");else if(40===t)He("down");else if(13===t||32===t){if(window.XePlayerSources&&window.XePlayerSources.isOpen&&window.XePlayerSources.isOpen()){We();return void(e.preventDefault&&e.preventDefault(),e.stopPropagation&&e.stopPropagation());}if(ke.episodeBrowserOpen){We();return void(e.preventDefault&&e.preventDefault(),e.stopPropagation&&e.stopPropagation());}if(ji){We();return void(e.preventDefault&&e.preventDefault(),e.stopPropagation&&e.stopPropagation());}else if(Vi)wa(),We();else if("player"===ke.screen&&ke.channelsOpen){var ch=ke.focus&&void 0!==ke.focus._channel?ke.focus._channel:ke.channel;if(ke.focus&&s(ke.focus,".pc-list")&&!s(ke.focus,".xe-list-agenda")){St(ch,!0);Sn();Fe(se);return void(e.preventDefault&&e.preventDefault());}else{We();return void(e.preventDefault&&e.preventDefault());}}else if("player"===ke.screen&&ke.streamError&&pe&&pe.src&&!("live"===ke.playerMode&&xeIsTvOrPc())&&!("vod"===ke.playerMode&&isVodControlFocused())){var S=pe.play();S&&S.catch&&S.catch(function(){}),ke.streamError="",cn("")}else if("player"===ke.screen&&"live"===ke.playerMode){if(ke.focus&&ke.focus.classList&&(ke.focus.classList.contains("pi-star")||ke.focus.classList.contains("ptb-btn"))){We();return void(e.preventDefault&&e.preventDefault());}if(xeIsTvOrPc()&&xeLiveBarEnter()){pi();return void(e.preventDefault&&e.preventDefault());}wn(!1);return void(e.preventDefault&&e.preventDefault());}else"player"===ke.screen&&"vod"===ke.playerMode?(isVodControlFocused()?(We(),ci()):di()):We()}else if("search"===ke.screen&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&n&&1===n.length&&/^[a-zA-Z0-9 ]$/.test(n)&&32!==t&&13!==t){jt((ke.searchQuery||"")+n.toUpperCase());}else r=!1;r&&e.preventDefault&&e.preventDefault()}}function Xe(skipAutoplay){try{Pe&&(clearInterval(Pe),Pe=null);var startTab=1;ke.tab=startTab;Ie||Ke();ze("home");Ze(startTab,!1,!!skipAutoplay);if(Ee.length&&Ee[startTab]){Fe(Ee[startTab]);}else if(Ee.length&&Ee[0]){Fe(Ee[0]);}else if(Me.length&&Me[0]){Fe(Me[0]);}else if(X){Fe(X);}var e=r("home-tabs");e&&(e.classList.add("is-expanded"),e.classList.remove("is-collapsed"));var t=document.querySelector(".home-sidebar-bg");t&&t.classList.add("is-on");}catch(err){console.error("[Xe crash]",err);try{ze("home");}catch(e){for(var s=document.querySelectorAll(".screen"),k=0;k<s.length;k++)s[k].classList.remove("is-active");var home=r("screen-home");home&&home.classList.add("is-active");}}}var Qe=[function(e){$=n("div","live-main"),(dt=document.createElement("video")).className="live-preview-video",dt.setAttribute("poster","data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"),dt.preload="auto",dt.muted=!1,dt.volume=1,dt.removeAttribute("muted"),dt.setAttribute("playsinline",""),dt.setAttribute("webkit-playsinline",""),$.appendChild(dt),$.appendChild(n("div","live-frame")),$.appendChild(n("div","live-logo")),ct=n("div","live-preview-status"),$.appendChild(ct),$.appendChild(n("div","live-prompt-select","SELECCIONE UN CANAL PARA CONTINUAR")),$.addEventListener("click",function(ev){if(s(ev.target,".live-mute-btn,.live-play-btn,.live-fullscreen,.live-sources-btn,.live-boost-btn"))return;var wasHidden=$.classList.contains("live-controls-hidden");xeInlineLiveArm();if(wasHidden)return;toggleInlineLivePlayPause();}),e.appendChild($);var t=n("div","live-info");var livePlay=n("button","live-play-btn","");livePlay.type="button";livePlay.setAttribute("aria-label","Pausar o reproducir");livePlay.textContent="▶";livePlay.onclick=function(ev){ev.stopPropagation();xeInlineLiveArm();toggleInlineLivePlayPause();};t.appendChild(livePlay);var liveMute=n("button","live-mute-btn is-muted","");liveMute.type="button";liveMute.setAttribute("aria-label","Silenciar o activar audio");liveMute.innerHTML='<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>';liveMute.onclick=function(ev){ev.stopPropagation();xeInlineLiveArm();if(dt){dt.muted=!dt.muted;dt.volume=dt.muted?0:1;window.__xeInlineAudioPref=dt.muted?"muted":"unmuted";window.__xeInlineAudioRequested=!dt.muted;liveMute.classList.toggle("is-muted",!!dt.muted);if(window.XeExoPlayer&&window.XeExoPlayer.isInlineLiveActive&&window.XeExoPlayer.isInlineLiveActive()){if(window.XeExoPlayer.setVolume)window.XeExoPlayer.setVolume(dt.muted?0:1);if(!dt.muted&&window.XeExoPlayer.isPaused&&window.XeExoPlayer.isPaused())window.XeExoPlayer.play();}else if(!dt.muted&&dt.paused){try{var mp=dt.play();mp&&mp.catch&&mp.catch(function(){});}catch(_){}}syncInlineLiveControls();}};t.appendChild(liveMute);(W=n("div","live-channel")).style.right="112.5px",t.appendChild(W);var srcBtn=n("button","live-sources-btn");srcBtn.classList.add("focusable");srcBtn.type="button";srcBtn.setAttribute("aria-label","Cambiar fuente del canal");srcBtn.title="Fuentes";srcBtn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="10" cy="18" r="2" fill="currentColor"/></svg>';var openMiniSrc=function(){xeInlineLiveArm();if(window.XePlayerSources&&window.XePlayerSources.openFromMiniPlayer)window.XePlayerSources.openFromMiniPlayer(srcBtn);else if(window.XePlayerSources&&window.XePlayerSources.toggle)window.XePlayerSources.toggle(srcBtn);};srcBtn._hasDirectClick=!0;srcBtn._activate=openMiniSrc;srcBtn.onclick=function(ev){ev.preventDefault();ev.stopPropagation();openMiniSrc();};srcBtn._onMove=function(dir){
if("left"===dir&&boostBtn&&Ne(boostBtn))return Fe(boostBtn),!0;if("up"===dir||"left"===dir){return X&&Fe(X),!0;}if("right"===dir){if(window.XePlayerSources&&window.XePlayerSources.isInlineAgendaOpen&&window.XePlayerSources.isInlineAgendaOpen()){var _agS=window.XePlayerSources.getAgendaFocusEl&&window.XePlayerSources.getAgendaFocusEl();if(_agS&&Ne(_agS))return Fe(_agS),!0;}var rCh=Me.filter(function(x){return x._channel===ke.channel})[0]||Me[0];if(rCh)return Fe(rCh),!0;}if("down"===dir&&typeof liveBtnFavs!=="undefined"&&liveBtnFavs&&Ne(liveBtnFavs)){return Fe(liveBtnFavs),!0;}return"down"===dir;};t.appendChild(srcBtn);
var boostBtn=n("button","live-boost-btn focusable","\uD83D\uDD0A");
boostBtn.type="button";boostBtn.setAttribute("aria-label","Potenciador de audio");
boostBtn._hasDirectClick=!0;
boostBtn._activate=function(){xeInlineLiveArm();xeCycleMiniBoost()};
boostBtn.onclick=function(ev){ev.preventDefault();ev.stopPropagation();boostBtn._activate()};
boostBtn._onMove=function(dir){if("right"===dir)return Fe(srcBtn),!0;if("up"===dir||"left"===dir)return X&&Fe(X),!0;if("down"===dir&&typeof liveBtnFavs!=="undefined"&&liveBtnFavs&&Ne(liveBtnFavs))return Fe(liveBtnFavs),!0;return"down"===dir};
t.appendChild(boostBtn);
setTimeout(xeSyncMiniBoost,0);var i=n("button","live-fullscreen");i.type="button";i.setAttribute("aria-label","Maximizar pantalla");i.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 4h6v2H6v4H4V4zm10 0h6v6h-2V6h-4V4zM4 14h2v4h4v2H4v-6zm14 0h2v6h-6v-2h4v-4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';i._activate=function(){xeEnterLiveFullscreenSeamless(!0);};i.onclick=function(ev){ev.preventDefault();ev.stopPropagation();xeEnterLiveFullscreenSeamless(!0);};t.appendChild(i),$.appendChild(t);
var mlp=n("div","mobile-live-panel");mlp.id="mobile-live-panel";
var mlpTabs=n("div","mlp-tabs");
var mlpTabCat=n("button","mlp-tab is-selected","Categoría");mlpTabCat.type="button";mlpTabCat.setAttribute("data-mode","cat");
var mlpTabFav=n("button","mlp-tab","Favoritos");mlpTabFav.type="button";mlpTabFav.setAttribute("data-mode","fav");
mlpTabCat.onclick=function(){
  mlpTabCat.classList.add("is-selected");mlpTabFav.classList.remove("is-selected");
  mlpCats.style.display="";
  var todosCat=(nt&&nt.filter(function(c){return c.id===76182||/todos/i.test(c.name||"");})[0])||{id:76182,name:"Todos"};
  gt(todosCat,function(){renderMobileLiveCategories();},!0);
};
mlpTabFav.onclick=function(){
  mlpTabFav.classList.add("is-selected");mlpTabCat.classList.remove("is-selected");
  rt={id:"favorites",name:"⭐ Favoritos",isFavorite:true,isAddon:false};
  if(window.XePlayerSources&&window.XePlayerSources.setActiveCategory)window.XePlayerSources.setActiveCategory(rt);
  loadFavoritesCategory(function(){renderMobileLiveCategories();});
};
mlpTabs.appendChild(mlpTabCat);mlpTabs.appendChild(mlpTabFav);mlp.appendChild(mlpTabs);
var mlpCats=n("div","mlp-cats scrollable");mlpCats.id="mobile-live-cats";mlp.appendChild(mlpCats);
e.appendChild(mlp);
var a=n("div","live-arrow-up"),r=n("div","live-arrow-down");e.appendChild(a),e.appendChild(r),Q=n("div","live-list scrollable"),Q.onscroll=function(){flushHomeTvLogos(!0);xeLiveListArrowsUpd();},e.appendChild(Q),xeBindLiveListArrows(a,r,Q),Ct(!1),bt(),renderMobileLiveCategories(),(X=n("div","live-focus focusable"))._onMove=function(dir){
  if("right"===dir&&window.XePlayerSources&&window.XePlayerSources.isInlineAgendaOpen&&window.XePlayerSources.isInlineAgendaOpen()){
    var _agx=window.XePlayerSources.getAgendaFocusEl&&window.XePlayerSources.getAgendaFocusEl();
    if((!_agx||!Ne(_agx))&&Q)_agx=Q.querySelector(".xe-agenda-card.focusable, .xe-agenda-filter.focusable");
    if(_agx&&Ne(_agx))return Fe(_agx),!0;
  }
  if("down"===dir){
    var _mSrc=document.querySelector("#screen-home .live-sources-btn.focusable");
    if(_mSrc&&Ne(_mSrc))return Fe(_mSrc),!0;
    if(!xeIsTvOrPc()&&typeof liveBtnFavs!=="undefined"&&liveBtnFavs&&Ne(liveBtnFavs))return Fe(liveBtnFavs),!0;
    return!0;
  }
  /* TV: la estrella y la lupa están arriba del reproductor, a la derecha. */
  if(xeIsTvOrPc()){
    if("up"===dir&&typeof liveBtnFavs!=="undefined"&&liveBtnFavs&&Ne(liveBtnFavs))return Fe(liveBtnFavs),!0;
  }
  if("up"===dir){
    if(xeIsTvOrPc()&&typeof liveCatsDrawer!=="undefined"&&liveCatsDrawer){
      var topPill=liveCatsDrawer.querySelector(".live-cat-pill.is-selected")||liveCatsDrawer.querySelector(".live-cat-pill");
      if(topPill&&Ne(topPill))return Fe(topPill),!0;
    }
    var topSearch=document.querySelector("#home-notify .notify-item.search")||document.querySelector("#home-notify .focusable");
    if(topSearch)return Fe(topSearch),!0;
    var t=Me.filter(function(x){return x._channel===ke.channel})[0]||Me[0];
    if(t)return Fe(t),!0;
  }
  if("right"===dir){
    var t=Me.filter(function(x){return x._channel===ke.channel})[0]||Me[0];
    if(t)return Fe(t),!0;
  }
  return"left"===dir&&(Ee[0]&&Fe(Ee[0]),!0);
},X._activate=function(){if(xeIsTvOrPc()&&xeLiveChannelToPlay()){xeEnterLiveFullscreenSeamless(!0);return;}toggleInlineLivePlayPause();},e.appendChild(X);
setupLiveTvExternalBottomBar(e);
},function(e){var t=qt("destacado"),i=t.slice(0,6),a=!(!i[0]||!i[0]._portal);Mt(e,i,{titles:a,dots:a?4:0,shade:a});xeOtHome(e,t,"destacado","Destacados de hoy")},function(e){var t=qt("pelicula"),i=t.slice(0,6),a=!(!i[0]||!i[0]._portal);Mt(e,i,{titles:a,dots:a?4:0,shade:a});xeOtHome(e,t,"pelicula","Películas recomendadas hoy")},function(e){var t=qt("serie"),i=t.slice(0,6),a=!(!i[0]||!i[0]._portal);Mt(e,i,{titles:a,dots:a?3:2,shade:a});xeOtHome(e,t,"serie","Series recomendadas hoy")},function(e){var t=qt("infantil"),i=t.slice(0,6),a=!(!i[0]||!i[0]._portal);Mt(e,i,{titles:a,dots:a?3:2,shade:a});xeOtHome(e,t,"infantil","Recomendaciones para niños hoy")},function(e){var t=qt("anime"),i=t.slice(0,6),a=!(!i[0]||!i[0]._portal);Mt(e,i,{titles:a,dots:a?3:2,shade:a});xeOtHome(e,t,"anime","Anime recomendado hoy")},function(e) {
  var xr = xeShelfRows("explorar", 14);
  var xrHero = xr.length >= 2 ? qt("explorar") : [];
  var t = xrHero.length >= 4 ? xrHero.slice(0, 12) : (u.length ? dailyRotatePool(u, "explorar_hero") : []);
  var heroWrap = n("div", "mobile-bento-rail-wrap");
  var heroRail = n("div", "mobile-bento-rail");
  var bigExp = Tt(t[0], 192, 38.5, 1249, 703, {shade: true, pageEl: e, highRes: true});
  heroRail.appendChild(bigExp);
  var expSmalls = [];
  for (var i = 0; i < 3; i++) {
    var sc = Tt(t[(i + 1) % t.length], 1446, 38.5 + 231 * i, 413, 226, {badge: "", pageEl: e, preferPoster: true});
    heroRail.appendChild(sc);
    expSmalls.push(sc);
  }
  heroWrap.appendChild(heroRail);
  e.appendChild(heroWrap);
  e._bentoBigCards = [bigExp];
  e._bentoSmallCards = expSmalls;
  e._firstFocus = bigExp;
  var sections = [];
  if (xeAdultEnabled()) {
    sections.push({title: "🔞 Películas para adultos (+18)", isAdultSection: true, filter: function(x){ return isAdultVodItem(x); }});
  }
  if (xr.length >= 2) {
    for (var xi = 0; xi < xr.length; xi++) sections.push({title: xr[xi].title, items: xr[xi].items});
  } else sections.push(
    {title: "Netflix", filter: function(x){ if (isAdultVodItem(x)) return false; var s = ((x.row||"") + " " + (x.title||"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("netflix") !== -1; }},
    {title: "HBO Max", filter: function(x){ var s = ((x.row||"") + " " + (x.title||"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("hbo") !== -1 || s.indexOf("warner") !== -1; }},
    {title: "Disney+", filter: function(x){ var s = ((x.row||"") + " " + (x.title||"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("disney") !== -1 || s.indexOf("marvel") !== -1 || s.indexOf("pixar") !== -1; }},
    {title: "Prime Video", filter: function(x){ var s = ((x.row||"") + " " + (x.title||"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("prime") !== -1 || s.indexOf("amazon") !== -1; }},
    {title: "Apple TV+", filter: function(x){ var s = ((x.row||"") + " " + (x.title||"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("apple") !== -1; }},
    {title: "Películas de Acción", filter: function(x){ var s = ((x.genres&&x.genres.join?x.genres.join(" "):"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("action") !== -1 || s.indexOf("accion") !== -1; }},
    {title: "Comedia y Humor", filter: function(x){ var s = ((x.genres&&x.genres.join?x.genres.join(" "):"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("comedy") !== -1 || s.indexOf("comedia") !== -1; }},
    {title: "Terror y Suspenso", filter: function(x){ var s = ((x.genres&&x.genres.join?x.genres.join(" "):"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("horror") !== -1 || s.indexOf("terror") !== -1 || s.indexOf("thriller") !== -1 || s.indexOf("suspenso") !== -1; }},
    {title: "Ciencia Ficción y Fantasía", filter: function(x){ var s = ((x.genres&&x.genres.join?x.genres.join(" "):"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("sci-fi") !== -1 || s.indexOf("fantasy") !== -1; }},
    {title: "Anime y Animación", filter: function(x){ if (isAdultVodItem(x)) return false; var s = ((x.genres&&x.genres.join?x.genres.join(" "):"") + " " + (x.category||"")).toLowerCase(); return s.indexOf("animation") !== -1 || s.indexOf("anime") !== -1; }}
  );
  var startY = 765;
  var expRowCards = [];
  e._rowCards = expRowCards;
  bigExp._onMove = function(dir) {
    if ("left" === dir) { if (Ee[ke.tab]) { Fe(Ee[ke.tab]); return true; } }
    if ("right" === dir) { if (expSmalls[0]) { Fe(expSmalls[0]); return true; } }
    if ("down" === dir) { if (expRowCards[0] && expRowCards[0][0]) { Fe(expRowCards[0][0]); return true; } }
    if ("up" === dir) { var topM = document.querySelector("#home-notify .notify-item.search") || document.querySelector("#home-notify .focusable"); if (topM) Fe(topM); return true; }
    return false;
  };
  for (var si = 0; si < expSmalls.length; si++) {
    (function(idx) {
      expSmalls[idx]._onMove = function(dir) {
        if ("left" === dir) { Fe(bigExp); return true; }
        if ("right" === dir) return true;
        if ("up" === dir) { if (idx > 0) { Fe(expSmalls[idx - 1]); return true; } var topM = document.querySelector("#home-notify .notify-item.search") || document.querySelector("#home-notify .focusable"); if (topM) Fe(topM); return true; }
        if ("down" === dir) {
          if (idx < expSmalls.length - 1) { Fe(expSmalls[idx + 1]); return true; }
          if (expRowCards[0] && expRowCards[0].length) {
            Fe(expRowCards[0][Math.min(4, expRowCards[0].length - 1)]);
            return true;
          }
          return true;
        }
        return false;
      };
    })(si);
  }
  for (var sIdx = 0; sIdx < sections.length; sIdx++) {
    var sec = sections[sIdx];
    var filtered = sec.items ? sec.items.slice() : dailyRotatePool((sec.isAdultSection ? u : t).filter(sec.filter), "explorar_sec_" + (sec.isAdultSection ? "adult" : sIdx));
    if (!sec.items && !sec.isAdultSection && filtered.length < 15) {
      var extraPool = dailyRotatePool(t.filter(function(x){ return !isAdultVodItem(x); }), "explorar_fill_" + sIdx);
      for (var epIdx = 0; epIdx < extraPool.length && filtered.length < 20; epIdx++) {
        if (filtered.indexOf(extraPool[epIdx]) === -1) filtered.push(extraPool[epIdx]);
      }
    }
    if (sec.isAdultSection && !filtered.length && xeAdultEnabled()) {
      if (typeof xeFetchAdultVod === "function" && !window.__adultHomeLoaded) xeFetchAdultVod();
    }
    if (!filtered.length) {
      if (sec.isAdultSection && xeAdultEnabled()) {
        var adultEmptyRow=n("div","carousel-section xe-adult-empty-section");
        adultEmptyRow.style.position="absolute";
        adultEmptyRow.style.left="0px";
        adultEmptyRow.style.top=startY+"px";
        var adultEmptyTitle=n("div","carousel-title");
        adultEmptyTitle.appendChild(n("span","ct-text",sec.title));
        adultEmptyRow.appendChild(adultEmptyTitle);
        adultEmptyRow.appendChild(n("div","xe-adult-empty-message",window.__adultHomeLoading?"Cargando catálogo para adultos…":"No se encontraron títulos para esta categoría en el catálogo actual."));
        e.appendChild(adultEmptyRow);
        startY += 150;
      }
      continue;
    }
    if (filtered.length > 20) filtered = filtered.slice(0, 20);
    var rRowIdx = expRowCards.length;
    var secEl = n("div", "carousel-section");
    secEl.style.position = "absolute";
    secEl.style.left = "0px";
    secEl.style.top = startY + "px";
    var titleEl = n("div", "carousel-title");
    titleEl.appendChild(n("span", "ct-text", sec.title));
    var moreBtn = n("button", "ct-more-btn", "•••");
    moreBtn.type = "button";
    moreBtn.setAttribute("aria-label", "Ver más");
    moreBtn.onclick = function(ev) { ev && ev.stopPropagation && ev.stopPropagation(); openFilterScreen(); };
    titleEl.appendChild(moreBtn);
    secEl.appendChild(titleEl);
    var track = n("div", "carousel-track scrollable");
    var thisRow = [];
    expRowCards.push(thisRow);
    var rowTopVal = startY;
    for (var col = 0; col < filtered.length; col++) {
      var card = et(filtered[col], 0, 0, 230, 335, {gold: true});
      card.classList.add("carousel-item");
      card._rowIdx = rRowIdx;
      card._colIdx = col;
      card._trackEl = track;
      card._pageEl = e;
      card._rowTop = rowTopVal;
      thisRow.push(card);
      (function(c, rIdx, cIdx) {
                c._onMove = function(dir) {
          if ("left" === dir) {
            if (cIdx > 0 && expRowCards[rIdx][cIdx - 1]) { Fe(expRowCards[rIdx][cIdx - 1]); return true; }
            if (Ee[ke.tab]) { Fe(Ee[ke.tab]); return true; }
            return true;
          }
          if ("right" === dir) {
            if (cIdx < expRowCards[rIdx].length - 1 && expRowCards[rIdx][cIdx + 1]) { Fe(expRowCards[rIdx][cIdx + 1]); return true; }
            return true;
          }
          if ("up" === dir) {
            if (rIdx > 0 && expRowCards[rIdx - 1] && expRowCards[rIdx - 1].length) {
              var targetUp = expRowCards[rIdx - 1][Math.min(cIdx, expRowCards[rIdx - 1].length - 1)];
              if (targetUp) { Fe(targetUp); return true; }
            }
            if (cIdx >= 4 && expSmalls.length) { Fe(expSmalls[expSmalls.length - 1]); return true; }
            Fe(bigExp);
            return true;
          }
          if ("down" === dir) {
            if (rIdx < expRowCards.length - 1 && expRowCards[rIdx + 1] && expRowCards[rIdx + 1].length) {
              var targetDn = expRowCards[rIdx + 1][Math.min(cIdx, expRowCards[rIdx + 1].length - 1)];
              if (targetDn) { Fe(targetDn); return true; }
            }
            return true;
          }
          return false;
        };
      })(card, rRowIdx, col);
      track.appendChild(card);
    }
    secEl.appendChild(track);
    e.appendChild(secEl);
    startY += xeShelfPitch();
  }
  var spacer = n("div", "explore-spacer");
  spacer.style.position = "absolute";
  spacer.style.top = startY + "px";
  spacer.style.height = "200px";
  spacer.style.width = "100%";
  e.appendChild(spacer);
}],Ge={};function Je(e){!Ge[e]&&Te[e]&&Qe[e]&&(Ge[e]=!0,Qe[e](Te[e]))}function Ke(){Ie=!0,V=r("home-pages"),j=r("home-notify"),o(V),Te=[],Ge={};if(isMobileViewport()&&0===ke.tab&&!window.__userPickedLiveTab){ke.tab=1;}var curPage=(_e[ke.tab]&&_e[ke.tab].page>=0)?_e[ke.tab].page:0;for(var e=0;e<Qe.length;e++){var t=n("div","home-page scrollable");curPage===e&&t.classList.add("is-current"),V.appendChild(t),Te.push(t)}var mSub=r("mobile-vod-subnav");if(mSub){o(mSub);for(var mtIdx=1;mtIdx<_e.length;mtIdx++){(function(idx){var mb=n("button","mob-vod-tab",_e[idx].label);mb.type="button";mb.setAttribute("data-tab",String(idx));mb.onclick=function(){Ze(idx,!1);};mSub.appendChild(mb);})(mtIdx);}}Je(curPage),function(){
  var e = r("home-tabs");
  o(e), e.classList.add("is-expanded"), Ee = [];
  for (var t = 0; t < _e.length; t++) {
    var i = n("div", "tab-item focusable");
    i.appendChild(n("div", "tab-pill"));
    var a = n("div", "tab-icon");
    a.innerHTML = xe[_e[t].icon] || "";
    i.appendChild(a);
    var l = n("div", "tab-title", _e[t].label);
    i.appendChild(l);
    i._tab = t;
    i._activate = (function(idx) {
      return function() {
        if (0 === idx) window.__userPickedLiveTab = !0;
        Ze(idx, false);
        if (0 === idx) {
          var ch = Me.filter(function(x) { return x._channel === ke.channel; })[0] || Me[0] || X;
          if (ch) Fe(ch);
        } else if (_e[idx].page >= 0) {
          var pg = Te[_e[idx].page];
          var first = pg ? (pg._firstFocus || Be(pg)) : null;
          if (first) Fe(first);
        }
      };
    })(t);
    i._onMove = (function(idx) {
      return function(dir) {
        /* Orden en pantalla: Destacados ... Buscador de Internet, TV (el indice 0 sigue siendo TV) */
        var pos = idx === 0 ? _e.length - 1 : idx - 1;
        var prev = pos > 0 ? pos : -1;
        var next = pos < _e.length - 1 ? (pos + 2) % _e.length : -1;
        if ("up" === dir) {
          if (prev >= 0 && Ee[prev]) { Fe(Ee[prev]); if (_e[prev].page >= 0) Ze(prev, false); }
          else {
            var nBtn = document.querySelector("#home-notify .notify-item.filter") || document.querySelector("#home-notify .focusable");
            if (nBtn) Fe(nBtn);
          }
          return true;
        }
        if ("down" === dir) {
          if (next >= 0 && Ee[next]) { Fe(Ee[next]); if (_e[next].page >= 0) Ze(next, false); }
          return true;
        }
        if ("right" === dir) {
          Ze(idx, false);
          if (0 === idx) {
            var ch = Me.filter(function(x) { return x._channel === ke.channel; })[0] || Me[0] || X;
            if (ch) Fe(ch);
          } else if (_e[idx].page >= 0) {
            var pg = Te[_e[idx].page];
            var first = pg ? (pg._firstFocus || Be(pg)) : null;
            if (first) Fe(first);
          }
          return true;
        }
        if ("left" === dir) return true;
        return false;
      };
    })(t);
    e.appendChild(i);
    Ee.push(i);
  }
  if (Ee[0]) e.appendChild(Ee[0]);
}(),function(){o(j);var notifyElements=[];for(var e=[{cls:"search",icon:"media/ui/home/icon_notify_search.png",small:!0},{cls:"filter",icon:"media/ui/search/icon_category_filter_n.png",small:!0},{cls:"rec",icon:"media/ui/home/icon_notify_records.png",small:!1},{cls:"personal",icon:"media/ui/home/icon_notify_personal.png",small:!0}],t=0;t<e.length;t++){var i=e[t],a=n("div","notify-item focusable "+i.cls+(i.small?" is-small":"")),r=n("div","n-normal");r.style.backgroundImage="url("+i.icon+")",a.appendChild(r),"filter"===i.cls?a._activate=function(){openFilterScreen()}:"rec"===i.cls?a._activate=function(){openHistoryManager()}:"personal"===i.cls?a._activate=function(){Jt()}:"search"===i.cls?a._activate=function(){zt()}:a._activate=function(){};notifyElements.push(a);j.appendChild(a)}for(var k=0;k<notifyElements.length;k++){(function(idx){notifyElements[idx]._onMove=function(dir){if("left"===dir){if(idx>0){Fe(notifyElements[idx-1]);return true;}if(Ee[ke.tab]){Fe(Ee[ke.tab]);return true;}return true;}if("right"===dir){if(idx<notifyElements.length-1){Fe(notifyElements[idx+1]);return true;}return true;}if("down"===dir){if(0===ke.tab){if(document.documentElement.classList.contains("xe-device-tv")&&typeof liveCatsDrawer!=="undefined"&&liveCatsDrawer){var topPill=liveCatsDrawer.querySelector(".live-cat-pill.is-selected")||liveCatsDrawer.querySelector(".live-cat-pill");if(topPill&&Ne(topPill)){Fe(topPill);return true;}}var ch=Me.filter(function(x){return x._channel===ke.channel;})[0]||Me[0]||X;if(ch){Fe(ch);return true;}}if(Ee[ke.tab])Fe(Ee[ke.tab]);else if(Ee[0])Fe(Ee[0]);return true;}if("up"===dir)return true;return false;};})(k)}var l=n("div","notify-divider");j.appendChild(l);var s=n("div","notify-wifi");s.innerHTML='<svg viewBox="0 0 30 22"><path d="M15 19.5a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2z" fill="currentColor"/><path d="M8.4 12.2a9.6 9.6 0 0 1 13.2 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M4.2 7.6a15.6 15.6 0 0 1 21.6 0" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',j.appendChild(s);var d=n("div","notify-time");d.id="notify-time",j.appendChild(d),Ye(),setInterval(Ye,3e4)}()}function Ye(){var e=r("notify-time");if(e){var t=new Date,i=t.getHours(),a=i>=12?"PM":"AM";0===(i%=12)&&(i=12);var n=t.getMinutes();e.textContent=i+":"+d(n)+" "+a}}
var sectionLoaded = {}, __lastNavInputTs = 0;
/* Portadas: el navegador decide qué bajar (loading="lazy" = solo lo visible), sin cola propia. */
/* Chromium < 76 (Samsung Tizen 5.5) no entiende loading="lazy" y bajaba TODAS las portadas a la vez
   (cientos de imágenes → lag). Allí se cargan con IntersectionObserver: solo las que entran en pantalla
   y las 3 siguientes de la fila. Sin IntersectionObserver se cargan todas, como antes. */
var xeNativeLazyImg = typeof HTMLImageElement !== "undefined" && "loading" in HTMLImageElement.prototype;
var xeImgObserver = null;
function xeStartLazyImg(img) {
  var s = img._lazySrc;
  if (!s) return;
  img._lazySrc = null;
  img.src = s;
  if (typeof img._xeCoverArm === "function") img._xeCoverArm();
}
function xeLazyLoadImg(img, src) {
  if (typeof IntersectionObserver !== "function") { img.src = src; return; }
  img._lazySrc = src;
  try {
    if (!xeImgObserver) {
      xeImgObserver = new IntersectionObserver(function (entries) {
        for (var i = 0; i < entries.length; i++) {
          if (!entries[i].isIntersecting) continue;
          var el = entries[i].target;
          xeImgObserver.unobserve(el);
          xeStartLazyImg(el);
          var card = el.parentNode, next = card && card.nextSibling, k = 0;
          while (next && k < 3) {
            var im = next.querySelector ? next.querySelector("img.p-img") : null;
            if (im && im._lazySrc) { xeImgObserver.unobserve(im); xeStartLazyImg(im); }
            next = next.nextSibling;
            k++;
          }
        }
      }, { rootMargin: "200px" });
    }
    xeImgObserver.observe(img);
  } catch (err) {
    img._lazySrc = null;
    img.src = src;
  }
}
var xeSlowImgHosts=(function(){try{var m=JSON.parse(localStorage.getItem("xuper.slow_img_hosts")||"{}");return m&&"object"===typeof m?m:{};}catch(_){return {};}})();
function xeImgHostOf(u){var m=/^https?:\/\/([^\/?#:]+)/i.exec(String(u||""));return m?m[1].toLowerCase():"";}
function xeMarkSlowImgHost(u){
  var h=xeImgHostOf(u);if(!h)return;
  var now=Date.now(),c={},k;
  for(k in xeSlowImgHosts)if(Object.prototype.hasOwnProperty.call(xeSlowImgHosts,k)&&now-Number(xeSlowImgHosts[k])<86400000)c[k]=xeSlowImgHosts[k];
  c[h]=now;xeSlowImgHosts=c;
  try{localStorage.setItem("xuper.slow_img_hosts",JSON.stringify(c));}catch(_){}
}
function xeImgRelayUrl(u){
  try{if(window.XuperRelay&&window.XuperRelay.relayBase&&window.XuperRelay.relayBase()&&window.XuperRelay.imageUrl)return window.XuperRelay.imageUrl(u)||"";}catch(_){}
  return "";
}
function enqueueCatalogImg(img, src, eager) {
  var safeSrc = img && src ? xeSafeUrl(src) : "";
  if (!safeSrc) return;
  img.decoding = "async";
  img.loading = eager ? "eager" : "lazy";
  if ("fetchPriority" in img) img.fetchPriority = eager ? "high" : "low";
  try { img.referrerPolicy = "no-referrer"; } catch (_) {}
  var directSrc = safeSrc;
  var relaySrc = /^https?:\/\//i.test(directSrc) && !(window.XuperRelay && window.XuperRelay.relayBase && directSrc.indexOf(window.XuperRelay.relayBase()) === 0) ? xeImgRelayUrl(directSrc) : "";
  var host = xeImgHostOf(directSrc);
  var slowRec = host && xeSlowImgHosts[host] && (Date.now() - Number(xeSlowImgHosts[host])) < 86400000;
  var firstSrc = (slowRec && relaySrc) ? relaySrc : directSrc;
  var ownFallback = img._fallbackSrc ? xeSafeUrl(img._fallbackSrc) : "";
  var queue = [firstSrc === directSrc ? relaySrc : directSrc, ownFallback, ownFallback ? xeImgRelayUrl(ownFallback) : ""].filter(function (u, i, a) { return u && u !== firstSrc && a.indexOf(u) === i; });
  var timer = null;
  var clearTimer = function () { if (timer) { clearTimeout(timer); timer = null; } };
  var swap = function () {
    if (!queue.length) return false;
    if (img.getAttribute("src") === directSrc) xeMarkSlowImgHost(directSrc);
    img.src = queue.shift();
    arm();
    return true;
  };
  img.onload = function () { clearTimer(); };
  img.onerror = function () {
    clearTimer();
    if (swap()) return;
    this.style.display = "none";
  };
  /* Si la portada directa no llega en unos segundos, se pide por el worker (caché de 7 días en el edge).
     Si la imagen todavía no empezó a cargar (lazy fuera de pantalla) se espera, sin marcarla como lenta. */
  var tries = 0;
  var arm = function () {
    clearTimer();
    timer = setTimeout(function () {
      timer = null;
      if (img.complete && img.naturalWidth > 0) return;
      if (img.style.display === "none") return;
      if (!img.currentSrc && !img.getAttribute("src")) return;
      if (!img.currentSrc && tries < 3) { tries++; arm(); return; }
      swap();
    }, eager ? 4000 : 6000);
  };
  img._xeCoverArm = arm;
  arm();
  if (!eager && !xeNativeLazyImg) xeLazyLoadImg(img, firstSrc);
  else img.src = firstSrc;
}
function Ze(e, t, skipLiveAutoplay) {
  var i = _e[e];
  if (-2 === i.page) openHistoryManager("fav-channels");
  else if (-3 === i.page) openWebSearchScreen();
  else if (i.page < 0) Jt();
  else {
    var a = _e[ke.tab] ? _e[ke.tab].page : i.page;
    ke.tab = e;
    if ("home" === ke.screen && window.__xeHomeNeedsRebuild && typeof xeFlushPendingHomeRebuild === "function") { xeFlushPendingHomeRebuild(!!(ke.focus && void 0 !== ke.focus._tab)); return; }
    for (var n = 0; n < Ee.length; n++) Ee[n].classList.toggle("is-selected", n === e);
    var preloader = r("section-preloader");
    if (preloader) preloader.classList.remove("is-visible");
    for (var r_idx = 0; r_idx < Te.length; r_idx++) {
      Te[r_idx].classList.remove("is-entering", "from-left", "from-right");
      Te[r_idx].classList.toggle("is-current", r_idx === i.page);
    }
    i.page >= 0 && Je(i.page);
    if (0 === i.page) {
      if (window.XePlayerSources && window.XePlayerSources.setActiveCategory) window.XePlayerSources.setActiveCategory(rt);
      !skipLiveAutoplay && mt(xeLiveChannelToPlay(), !1);
    } else {
      if (window.XePlayerSources && window.XePlayerSources.closeInlineAgenda) window.XePlayerSources.closeInlineAgenda();
      ht();
    }
    sectionLoaded[i.page] = true;
    syncMobileChrome();
    if (t) {
      if (0 === i.page) {
        var l = Me.filter(function(e) { return e._channel === ke.channel; })[0];
        l ? Fe(l) : Me.length ? Fe(Me[0]) : X && Fe(X);
      } else {
        var pg = Te[i.page];
        var s = pg ? (pg._firstFocus || Be(pg)) : null;
        if (s) Fe(s);
      }
    }
  }
}function et(e,t,i,a,r,o){o=o||{};var s=n("div","poster focusable"+(o.gold?" gold":"")+(o.type3?" type3":""));l(s,t,i,a,r);if(e&&e.poster){var d=n("img","p-img");enqueueCatalogImg(d,e.poster,!!o.priorityImg);s.appendChild(d);}if(!o.noTitle){s.appendChild(n("div","p-shade"));s.appendChild(n("div","p-title",e?e.title||e.name||"":""));}s._item=e;s._activate=function(){At(e)};return s;}var tt=[{id:"es_tdt",name:"España - Canales Nacionales y TDT",url:"https://iptv-org.github.io/iptv/countries/es.m3u",desc:"320+ canales: La 1, La 2, Antena 3, Telecinco, laSexta, autonómicas"},{id:"latam_spa",name:"Latinoamérica y Deportes (Hispano)",url:"https://iptv-org.github.io/iptv/languages/spa.m3u",desc:"Canales en español de Colombia, México, Argentina, Chile y Perú"},{id:"sports_iptv",name:"Deportes Internacionales",url:"https://iptv-org.github.io/iptv/categories/sports.m3u",desc:"Transmisiones deportivas y canales de competiciones"},{id:"movies_iptv",name:"Cine y Series 24/7",url:"https://iptv-org.github.io/iptv/categories/movies.m3u",desc:"Cine clásico, cine de acción y canales continuos de series"}];function it(){try{var e=localStorage.getItem("xuper_m3u_addons");if(e){var t=JSON.parse(e);if(Array.isArray(t)&&t.length)return t}}catch(e){}var i=[tt[0]];try{localStorage.setItem("xuper_m3u_addons",JSON.stringify(i))}catch(e){}return i}function at(e){try{localStorage.setItem("xuper_m3u_addons",JSON.stringify(e||[]))}catch(e){}}var nt=[],rt=null,ot=!1,lt=!1,st=!1,dt=null,ct=null,pt=0,ut=null,ft="",vt=!1,livePreviewReqId=0,livePreviewTimer=null,inlineWatchdogTimer=null;
window.__xeInlineAudioPref=window.__xeInlineAudioPref||"auto";
window.__xeInlineAudioRequested=!1;
window.__xeInlineWantUnmuted=function(){
  if("muted"===window.__xeInlineAudioPref)return!1;
  if("unmuted"===window.__xeInlineAudioPref)return!0;
  if(document.documentElement.classList.contains("xe-device-tv"))return!0;
  return !!window.__xeInlineAudioRequested;
};
(function(){
  var done=!1;
  function ungag(){
    if(!document.documentElement.classList.contains("xe-device-tv")||"muted"===window.__xeInlineAudioPref)return;
    var vs=document.querySelectorAll("video");
    for(var i=0;i<vs.length;i++){var v=vs[i];try{if(v.muted&&!v.paused&&v.readyState>0){v.muted=!1;v.volume=1;}}catch(_){}}
    var pills=document.querySelectorAll("#xuper-live-unmute-btn,#xuper-unmute-btn");
    for(var j=0;j<pills.length;j++)pills[j].parentNode&&pills[j].parentNode.removeChild(pills[j]);
  }
  document.addEventListener("keydown",ungag,!0);
  document.addEventListener("click",ungag,!0);
  setInterval(function(){if(window.__xeUserGesture&&document.documentElement.classList.contains("xe-device-tv")&&"muted"!==window.__xeInlineAudioPref)ungag();},3000);
  document.addEventListener("keydown",function(){window.__xeUserGesture=!0;},!0);
})();
window.__xeGetLiveTarget=function(){
  if("home"===ke.screen&&0===ke.tab&&$&&dt){
    return {mode:"inline",panel:$,video:dt,statusEl:ct};
  }
  return {mode:"player"};
};
window.__xeSyncLiveUi=function(){
  syncInlineLiveControls();
  syncPlayPauseButtons();
  syncFullscreenButtons();
};
/* Movil: los controles del reproductor de canales se ocultan a los 7 s; un toque los vuelve a mostrar. */
var xeInlineHideTimer=null;
function xeInlineLiveArm(){
  if(!$)return;
  $.classList.remove("live-controls-hidden");
  if(xeInlineHideTimer){clearTimeout(xeInlineHideTimer);xeInlineHideTimer=null;}
  if(!document.documentElement.classList.contains("xe-mobile"))return;
  xeInlineHideTimer=setTimeout(function(){
    xeInlineHideTimer=null;
    if($&&document.documentElement.classList.contains("xe-mobile"))$.classList.add("live-controls-hidden");
  },7000);
}
function syncInlineLiveControls(){
  if(!$)return;
  if(!xeInlineHideTimer&&!$.classList.contains("live-controls-hidden"))xeInlineLiveArm();
  var playBtn=$.querySelector(".live-play-btn");
  var muteBtn=$.querySelector(".live-mute-btn");
  var exoInl=!!(window.XeExoPlayer&&window.XeExoPlayer.isInlineLiveActive&&window.XeExoPlayer.isInlineLiveActive());
  var isPaused=exoInl?!!window.XeExoPlayer.isPaused():(!dt||!!dt.paused);
  if(playBtn){
    playBtn.classList.toggle("is-paused",isPaused);
    playBtn.textContent=isPaused?"▶":"⏸";
  }
  if(muteBtn&&dt){
    muteBtn.classList.toggle("is-muted",!!dt.muted);
  }
}
function toggleInlineLivePlayPause(){
  if(!dt)return;
  var curCh=xeLiveChannelToPlay();
  var exoInl=!!(window.XeExoPlayer&&window.XeExoPlayer.isInlineLiveActive&&window.XeExoPlayer.isInlineLiveActive());
  if(exoInl){
    if(window.XeExoPlayer.isPaused())window.XeExoPlayer.play();
    else window.XeExoPlayer.pause();
    syncInlineLiveControls();
    return;
  }
  var liveActive=!!(window.CactusLiveTV&&window.CactusLiveTV.active&&window.CactusLiveTV.active());
  var hasSrc=liveActive||!!(dt._hlsInstance||dt.currentSrc||dt.getAttribute("src"));
  if(!hasSrc){
    if(curCh)mt(curCh,!0);
    return;
  }
  if(dt.paused){
    try{
      var pr=dt.play();
      if(pr&&pr.catch)pr.catch(function(){
        try{dt.muted=!1;dt.volume=1;}catch(_){}
        syncInlineLiveControls();
      });
    }catch(_){}
  }else{
    try{dt.pause();}catch(_){}
  }
  syncInlineLiveControls();
}
var livePreviewKey="";
var __xeShakaPolyfilled=false;
function xeChannelBadgeDataUri(name){
  var clean=String(name||"TV").replace(/^\s+|\s+$/g,"");
  var words=clean.replace(/[^A-Za-z0-9\u00C0-\u024F+]+/g," ").replace(/^\s+|\s+$/g,"").split(/\s+/);
  var mono="";
  if(words.length>=2&&words[0]&&words[1])mono=words[0].charAt(0)+words[1].charAt(0);
  else if(words.length>=1&&words[0])mono=words[0].slice(0,3);
  mono=(mono||"TV").toUpperCase().slice(0,3);
  var hash=0;
  for(var i=0;i<clean.length;i++)hash=((hash<<5)-hash+clean.charCodeAt(i))|0;
  var palettes=[
    ["#1e3a8a","#0f172a","#60a5fa"],
    ["#7c2d12","#1c1917","#fb923c"],
    ["#065f46","#064e3b","#34d399"],
    ["#581c87","#1e1b4b","#c084fc"],
    ["#831843","#1f2937","#f472b6"],
    ["#155e75","#0f172a","#22d3ee"]
  ];
  var pal=palettes[Math.abs(hash)%palettes.length];
  var esc=mono.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  var svg='<svg xmlns="http://www.w3.org/2000/svg" width="120" height="80" viewBox="0 0 120 80"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="'+pal[0]+'"/><stop offset="100%" stop-color="'+pal[1]+'"/></linearGradient></defs><rect width="120" height="80" rx="14" fill="url(#g)"/><rect x="1.5" y="1.5" width="117" height="77" rx="12.5" fill="none" stroke="'+pal[2]+'" stroke-opacity="0.45" stroke-width="2"/><text x="60" y="50" text-anchor="middle" font-family="system-ui,-apple-system,Segoe UI,Roboto,sans-serif" font-size="'+(mono.length>=3?28:32)+'" font-weight="800" fill="#ffffff" letter-spacing="1">'+esc+'</text></svg>';
  return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
}
function xeChannelLogoFallback(img,name){
  if(!img||img.getAttribute("data-xe-badge-done")==="1")return;
  var label=name||img.getAttribute("data-xe-ch-name")||"TV";
  img.setAttribute("data-xe-badge-done","1");
  img.onerror=null;
  img.style.display="";
  img.src=xeChannelBadgeDataUri(label);
}
window.__xeChannelLogoFallback=xeChannelLogoFallback;
function xeUnwrapRelayUrl(u){
  var base=(window.XuperRelay&&typeof window.XuperRelay.relayBase==="function")?window.XuperRelay.relayBase():"";
  if(!base||String(u||"").indexOf(base+"/stream?")!==0)return "";
  var m=/[?&]url=([^&]+)/.exec(String(u));
  try{return m?decodeURIComponent(m[1]):"";}catch(_){return "";}
}
function xeIsDashUrl(u,ch,mime){
  var s=String(u||"");
  var unwrapped=xeUnwrapRelayUrl(s);
  if(unwrapped)s=unwrapped;
  var m=String(mime||"").toLowerCase();
  if(-1!==m.indexOf("dash+xml"))return true;
  if(/\.m3u8(?:$|[?#])/i.test(s))return !!(ch&&ch.drmScheme==="clearkey"&&ch.clearKeys);
  if(/\.mpd(?:$|[?#])|\/manifest(?:\.mpd)?(?:$|[?#])/i.test(s))return true;
  if(ch&&ch.isDash)return true;
  if(ch&&ch.drmScheme&&!ch.isHls)return true;
  return false;
}
function xeMergeChannelMeta(ch,res){
  if(!ch)ch={};
  if(!res)return ch;
  if(res.drmScheme!==undefined)ch.drmScheme=res.drmScheme;
  if(res.drmLicenseUri!==undefined)ch.drmLicenseUri=res.drmLicenseUri;
  if(res.clearKeys!==undefined)ch.clearKeys=res.clearKeys;
  else if(res.drmScheme===""||(res.isHls&&!res.isDash))ch.clearKeys=null;
  if(res.drmLicenseUri===undefined&&(res.drmScheme===""||(res.isHls&&!res.isDash)))ch.drmLicenseUri="";
  if(res.referer!==undefined)ch.referer=res.referer;
  if(res.origin!==undefined)ch.origin=res.origin;
  if(res.userAgent!==undefined)ch.userAgent=res.userAgent;
  if(res.isDash!==undefined)ch.isDash=!!res.isDash;
  if(res.isHls!==undefined)ch.isHls=!!res.isHls;
  if(res.directUrl!==undefined)ch.directUrl=res.directUrl||"";
  if(res.fallbackDashUrl!==undefined)ch.fallbackDashUrl=res.fallbackDashUrl||"";
  if(res.fallbackDashUrls!==undefined){ch.fallbackDashUrls=Array.isArray(res.fallbackDashUrls)?res.fallbackDashUrls:[];ch._directNoTokIdx=0;ch._directNoTokProbed=false;}
  if(res.kind!==undefined)ch.kind=res.kind||"";
  if(res.corsAllowed!==undefined)ch.corsAllowed=!!res.corsAllowed;
  if(res.frameBlocked!==undefined)ch.frameBlocked=!!res.frameBlocked;
  if(res.flowTokenized!==undefined)ch.flowTokenized=!!res.flowTokenized;
  if(res.pelisEgressConfigured!==undefined)ch.pelisEgressConfigured=!!res.pelisEgressConfigured;
  return ch;
}
function xeIsExtractableEmbedHost(u){
  return /(?:pelisjuanita\.com\/|pinkfruti\.sbs|bestleague\.day|tvf90\.com|tv-90\.com|msvhub\.sbs|youtube\.com\/embed\/live_stream\?channel=)/i.test(String(u||""));
}
function xeShouldShowEmbedFrame(res){
  if(!res)return false;
  if(res.isYoutube)return true;
  var k=String(res.kind||"").toLowerCase();
  if((k==="embed"||k==="page")&&!res.isHls&&!res.isDash)return true;
  if(res.embedUrl&&!res.isHls&&!res.isDash&&!(res.proxyPath&&/\.(?:m3u8|mpd|mp4|ts)(?:$|[?#])/i.test(xeUnwrapRelayUrl(res.proxyPath)||res.proxyPath)))return true;
  return false;
}
function xeBuildRelayUrl(rawUrl,ch){
  if(!rawUrl)return rawUrl;
  var clean=String(rawUrl);
  var wm=/^https:\/\/[^\/]+\.workers\.dev\/(https?:\/\/.+)$/i.exec(clean);
  if(wm)clean=wm[1];
  if(!window.XuperRelay||typeof window.XuperRelay.streamUrl!=="function")return clean;
  var opts={url:clean};
  if(ch){
    if(ch.referer)opts.referer=ch.referer;
    if(ch.origin)opts.origin=ch.origin;
    if(ch.userAgent)opts.userAgent=ch.userAgent;
  }
  return window.XuperRelay.streamUrl(opts);
}
function xeShouldForceRelay(url,ch){
  if(!url||!window.XuperRelay||typeof window.XuperRelay.relayBase!=="function"||!window.XuperRelay.relayBase())return false;
  var innerCheck=(typeof xeUnwrapRelayUrl==="function"?xeUnwrapRelayUrl(url):"")||String(url||"");
  /* cvattv.com.ar esta atado a la IP argentina (directo del navegador/APK o tok_);
     proxiarlo por Cloudflare EE. UU. rompe el geobloqueo/tok_ salvo fallo directo explícito. */
  if(/cvattv\.com\.ar/i.test(innerCheck)&&/^https:\/\//i.test(innerCheck))return false;
  if(ch&&ch.flowTokenized&&/cvattv\.com\.ar/i.test(innerCheck))return false;
  if(url.indexOf(window.XuperRelay.relayBase()+"/stream?")===0)return false;
  if(/^https:\/\/[^\/]+\.workers\.dev\/(https?:\/\/.+)$/i.test(url))return true;
  if(ch&&(ch.referer||ch.origin||ch.userAgent))return true;
  if(window.XuperRelay.isStreamHostBlocked&&window.XuperRelay.isStreamHostBlocked(url))return true;
  if(window.location&&window.location.protocol==="https:"&&/^http:\/\//i.test(url))return true;
  return false;
}
function xeHasMoreLiveSources(ch){
  try{
    var st=window.__xeLiveTryState;
    var srcs=(st&&st.sources&&st.sources.length)?st.sources:xeCollectFailoverSources(ch);
    if(!srcs||srcs.length<2)return false;
    var tried=(st&&st.ch===ch&&st.tried)?st.tried:{};
    for(var si=0;si<srcs.length;si++){if(!tried[si])return true;}
  }catch(_){}
  return false;
}
function xeParseClearKeys(uri){
  var keys={};
  var count=0;
  if(!uri)return null;
  var str=String(uri);
  var qIdx=str.indexOf("?");
  if(qIdx===-1){var alt=/id(?:%5B%5D|\[\])?=([0-9a-f]{32})&key=([0-9a-f]{32})/i.exec(str);if(!alt)return null;keys[alt[1].toLowerCase()]=alt[2].toLowerCase();return keys;}
  var query=str.slice(qIdx+1).split("#")[0];
  var parts=query.split("&");
  var keyId="";
  var keyVal="";
  for(var i=0;i<parts.length;i++){
    var eq=parts[i].indexOf("=");
    if(eq===-1)continue;
    var k="";
    var v="";
    try{k=decodeURIComponent(parts[i].slice(0,eq)).toLowerCase().replace(/^\s+|\s+$/g,"");}catch(_){k=parts[i].slice(0,eq).toLowerCase().replace(/^\s+|\s+$/g,"");}
    try{v=decodeURIComponent(parts[i].slice(eq+1));}catch(_){v=parts[i].slice(eq+1);}
    v=v.replace(/[^0-9a-fA-F]/g,"").toLowerCase();
    if((k==="keyid"||k==="kid"||k==="id[]"||k==="id")&&v.length===32)keyId=v;
    else if((k==="key"||k==="k")&&v.length===32)keyVal=v;
    if(keyId&&keyVal){
      keys[keyId]=keyVal;
      count++;
      keyId="";
      keyVal="";
    }
  }
  return count>0?keys:null;
}
function xeRemoveCvattvExtIframe(videoEl){
  try{
    var ifr=videoEl&&videoEl._cvattvExtIframe;
    if(ifr&&ifr.parentNode)ifr.parentNode.removeChild(ifr);
    if(videoEl)videoEl._cvattvExtIframe=null;
  }catch(_){}
}
/* Ultimo recurso especifico de cvattv: si el borde exige Origin/Referer de
   portal.app.flow.com.ar y hay instalada la extension "VideoPlayer MPD/M3U8/M3U/EPG", le
   delegamos la reproduccion de ESTE canal a su propio reproductor (embebido en un iframe),
   porque es la unica forma de fijar esos headers que una WebApp pura no puede falsificar.
   Shaka sigue siendo el reproductor para todo lo demas; esto es solo un respaldo puntual. */
function xeTryCvattvExtensionFallback(videoEl,ch,rawUrl,opts){
  if(typeof window.__xeFlowExtensionAvailable!=="function"||!window.__xeFlowExtensionAvailable())return false;
  if(typeof window.__xeFlowBuildExtensionPlayerUrl!=="function")return false;
  var holder=videoEl&&videoEl.parentNode;
  if(!holder)return false;
  if(opts)opts._cvattvExtTried=true;
  if(ch&&ch._directNoTokMeta&&typeof window.__xeRemoveNoReferrer==="function"){window.__xeRemoveNoReferrer(ch._directNoTokMeta);ch._directNoTokMeta=null;}
  var headers={origin:"https://portal.app.flow.com.ar",referer:"https://portal.app.flow.com.ar/"};
  if(ch&&ch.userAgent)headers.userAgent=ch.userAgent;
  var extCk=(ch&&ch.clearKeys&&typeof ch.clearKeys==="object")?ch.clearKeys:(ch&&ch.drmLicenseUri?xeParseClearKeys(ch.drmLicenseUri):null);
  var candUrl=(ch&&ch.directUrl&&/cvattv\.com\.ar/i.test(ch.directUrl))?ch.directUrl:rawUrl;
  var baseUrl=String(candUrl||"").replace(/\/tok_[^/]+\//i,"/");
  var extUrl=window.__xeFlowBuildExtensionPlayerUrl(baseUrl,headers,extCk);
  if(!extUrl)return false;
  xeRemoveCvattvExtIframe(videoEl);
  var ifr=document.createElement("iframe");
  ifr.className="xe-cvattv-ext-player";
  ifr.setAttribute("allow","autoplay; encrypted-media; fullscreen");
  ifr.style.cssText="position:absolute;inset:0;width:100%;height:100%;border:0;background:#000;z-index:5;";
  ifr.src=extUrl;
  try{holder.appendChild(ifr);}catch(_){return false;}
  videoEl._cvattvExtIframe=ifr;
  try{videoEl.classList.remove("is-active");}catch(_){}
  if(opts&&opts.onLoaded)opts.onLoaded(extUrl);
  return true;
}
function xeDestroyShaka(videoEl){
  xeRemoveCvattvExtIframe(videoEl);
  if(!videoEl)return;
  var sp=videoEl._shakaInstance;
  videoEl._shakaInstance=null;
  videoEl._shakaFatal=false;
  if(sp){
    try{sp.destroy();}catch(_){}
  }
}
function xeStartShakaStream(videoEl,rawUrl,ch,opts){
  opts=opts||{};
  if(!videoEl||!rawUrl)return false;
  if(!window.shaka||!window.shaka.Player){
    var waitLeft=typeof opts._shakaWait==="number"?opts._shakaWait:40;
    if(waitLeft>0){
      setTimeout(function(){
        if(opts.isCancelled&&opts.isCancelled())return;
        var nextOpts={},okKey;
        for(okKey in opts)nextOpts[okKey]=opts[okKey];
        nextOpts._shakaWait=waitLeft-1;
        xeStartShakaStream(videoEl,rawUrl,ch,nextOpts);
      },200);
      return true;
    }
    if(opts.onFatal)opts.onFatal("El reproductor DASH no está disponible en este navegador");
    return true;
  }
  if(!__xeShakaPolyfilled){
    try{window.shaka.polyfill.installAll();__xeShakaPolyfilled=true;}catch(_){}
  }
  if(window.shaka.Player.isBrowserSupported&&!window.shaka.Player.isBrowserSupported()){
    if(opts.onFatal)opts.onFatal("Este navegador no soporta reproducción DASH/EME");
    return true;
  }
  xeDestroyShaka(videoEl);
  try{window.XuperRelay&&window.XuperRelay.destroyHls&&window.XuperRelay.destroyHls(videoEl);}catch(_){}
  var relayBase=(window.XuperRelay&&typeof window.XuperRelay.relayBase==="function")?window.XuperRelay.relayBase():"";
  /* Shaka siempre carga la URL original; el relay se aplica petición por petición solo si hace falta (headers, mixed-content o tras fallo directo). */
  var inner=xeUnwrapRelayUrl(rawUrl);
  var wasWrappedRelay=!!(inner&&relayBase&&String(rawUrl||"").indexOf(relayBase+"/stream?")===0);
  if(inner)rawUrl=inner;
  var viaRelay=!!(relayBase&&!opts.forceDirect&&(opts.forceRelay||wasWrappedRelay||xeShouldForceRelay(rawUrl,ch)));
  var sp=new window.shaka.Player();
  videoEl._shakaInstance=sp;
  videoEl._shakaFatal=false;

  var drmCfg={};
  var scheme=String((ch&&ch.drmScheme)||"").toLowerCase();
  var licUri=(ch&&ch.drmLicenseUri)||"";
  if(scheme==="clearkey"){
    var rawCk=(ch&&ch.clearKeys&&typeof ch.clearKeys==="object")?ch.clearKeys:xeParseClearKeys(licUri);
    var ckMap=null;
    if(rawCk){
      ckMap={};
      var ckCnt=0;
      for(var ckKey in rawCk){
        if(!Object.prototype.hasOwnProperty.call(rawCk,ckKey))continue;
        var kh=String(ckKey||"").replace(/[^0-9a-fA-F]/g,"").toLowerCase();
        var vh=String(rawCk[ckKey]||"").replace(/[^0-9a-fA-F]/g,"").toLowerCase();
        if(/^[0-9a-f]{32}$/.test(kh)&&/^[0-9a-f]{32}$/.test(vh)){ckMap[kh]=vh;ckCnt++;}
      }
      if(!ckCnt)ckMap=null;
    }
    if(ckMap){
      drmCfg.clearKeys=ckMap;
    }else if(licUri){
      drmCfg.servers={"org.w3.clearkey":licUri};
    }
  }else if(scheme==="widevine"&&licUri){
    drmCfg.servers={"com.widevine.alpha":licUri};
  }
  var isLiveShaka=(typeof ke!=="undefined"&&ke&&"live"===ke.playerMode)||!!opts.isLive;
  var isCvattvShaka=/cvattv\.com\.ar/i.test(String(rawUrl||""));
  var retryCfg=(isCvattvShaka&&viaRelay)
    ?{maxAttempts:1,baseDelay:300,backoffFactor:1.5,fuzzFactor:0.2,timeout:5500}
    :(isLiveShaka
      ?{maxAttempts:1,baseDelay:400,backoffFactor:2,fuzzFactor:0.3,timeout:8500}
      :{maxAttempts:2,baseDelay:600,backoffFactor:2,fuzzFactor:0.5,timeout:15000});
  var cfg={
    streaming:{
      bufferingGoal:18,
      rebufferingGoal:3,
      bufferBehind:12,
      ignoreTextStreamFailures:true,
      retryParameters:retryCfg
    }
  };
  if(drmCfg.clearKeys||drmCfg.servers)cfg.drm=drmCfg;
  try{sp.configure(cfg);}catch(_){}

  try{
    var netEng=sp.getNetworkingEngine();
    if(netEng&&netEng.registerRequestFilter){
      netEng.registerRequestFilter(function(type,request){
        if(!request||!request.uris||!request.uris.length)return;
        if(!viaRelay||(type!==0&&type!==1&&type!==6))return; /* las licencias DRM no pasan por el relay */
        for(var uIdx=0;uIdx<request.uris.length;uIdx++){
          var reqUri=String(request.uris[uIdx]||"");
          if(!/^https?:\/\//i.test(reqUri)||reqUri.indexOf(relayBase+"/")===0)continue;
          request.uris[uIdx]=xeBuildRelayUrl(reqUri,ch);
        }
      });
      netEng.registerResponseFilter(function(type,response){
        if(!viaRelay||!response||(type!==0&&type!==1&&type!==6))return;
        var real=xeUnwrapRelayUrl(response.uri);
        if(real)response.uri=(response.headers&&response.headers["x-final-url"])||real;
      });
    }
  }catch(_){}

  function handleShakaFail(errObj){
    if(videoEl._shakaInstance!==sp)return;
    if(opts.isCancelled&&opts.isCancelled())return;
    var code=(errObj&&errObj.code)||0;
    var cat=(errObj&&errObj.category)||0;
    if(cat===1||code===1001||code===1002||code===1003||code===0){
      if(isCvattvShaka&&/\/tok_/i.test(String(rawUrl||""))&&!opts._tokRefreshed&&typeof window.__xeRetokenizeFlowUrl==="function"){
        var oTok={},kTok;
        for(kTok in opts)oTok[kTok]=opts[kTok];
        oTok.forceDirect=true;
        oTok._tokRefreshed=true;
        window.__xeRetokenizeFlowUrl(rawUrl,true).then(function(ft){
          if(videoEl._shakaInstance!==sp||(opts.isCancelled&&opts.isCancelled()))return;
          if(ft&&ft.flowTokenized&&ft.url&&ft.url!==rawUrl){
            xeStartShakaStream(videoEl,ft.url,ch,oTok);
          }else{
            handleShakaFail(errObj);
          }
        }).catch(function(){
          if(videoEl._shakaInstance===sp&&!(opts.isCancelled&&opts.isCancelled()))handleShakaFail(errObj);
        });
        return;
      }
      if(isCvattvShaka&&ch&&ch.fallbackDashUrl&&!opts._dashAltRetried&&ch.fallbackDashUrl!==rawUrl){
        var oAlt={},kAlt;
        for(kAlt in opts)oAlt[kAlt]=opts[kAlt];
        oAlt.forceDirect=true;
        oAlt._dashAltRetried=true;
        /* fallbackDashUrl ya apunta a la variante alternativa (SA_Live_dash_enc_C) sin /tok_:
           NO pasar por __xeRetokenizeFlowUrl (que renormaliza a SA_Live_dash_cenc) y aplicar no-referrer. */
        if(!ch._directNoTokMeta&&typeof window.__xeApplyNoReferrer==="function")ch._directNoTokMeta=window.__xeApplyNoReferrer();
        var origOnLoadedAlt=oAlt.onLoaded;
        oAlt.onLoaded=function(u){
          if(ch._directNoTokMeta&&typeof window.__xeRemoveNoReferrer==="function"){window.__xeRemoveNoReferrer(ch._directNoTokMeta);ch._directNoTokMeta=null;}
          if(origOnLoadedAlt)origOnLoadedAlt(u);
        };
        xeStartShakaStream(videoEl,ch.fallbackDashUrl,ch,oAlt);
        return;
      }
      /* v7.24.8: fallback DIRECTO sin /tok_ (sin relay; Shaka sigue siendo el reproductor
         mientras se prueban estos candidatos): recorre ch.fallbackDashUrls (otros subdominios
         del CDN de cvattv + variante SA_Live_dash_enc_C) antes de resignarse a usar el relay. */
      if(isCvattvShaka&&ch&&Array.isArray(ch.fallbackDashUrls)&&ch.fallbackDashUrls.length){
        var dIdx=(typeof ch._directNoTokIdx==="number")?ch._directNoTokIdx:0;
        /* Primera pasada: probar todos los candidatos en paralelo (sin token, sin referrer) y
           conservar solo los que respondieron HTTP <400 por CORS, evitando gastar decenas de
           segundos intentando urls muertas/bloqueadas de forma secuencial en Shaka. */
        if(dIdx===0&&!ch._directNoTokProbed){
          ch._directNoTokProbed=true;
          if(typeof window.__xeProbeCvattvDirectUrl==="function"){
            ch._directNoTokMeta=(typeof window.__xeApplyNoReferrer==="function")?window.__xeApplyNoReferrer():null;
            var candidates=ch.fallbackDashUrls;
            Promise.all(candidates.map(function(u){
              return window.__xeProbeCvattvDirectUrl(u).then(function(ok){return{u:u,ok:ok};});
            })).then(function(results){
              if(videoEl._shakaInstance!==sp||(opts.isCancelled&&opts.isCancelled()))return;
              var ok=[];
              for(var ri=0;ri<results.length;ri++){if(results[ri].ok)ok.push(results[ri].u);}
              ch.fallbackDashUrls=ok;
              handleShakaFail(errObj);
            }).catch(function(){
              if(videoEl._shakaInstance===sp&&!(opts.isCancelled&&opts.isCancelled()))handleShakaFail(errObj);
            });
            return;
          }
        }
        if(dIdx<ch.fallbackDashUrls.length){
          var nextDirect=ch.fallbackDashUrls[dIdx];
          ch._directNoTokIdx=dIdx+1;
          var oDir={},kDir;
          for(kDir in opts)oDir[kDir]=opts[kDir];
          oDir.forceDirect=true;
          if(!ch._directNoTokMeta&&typeof window.__xeApplyNoReferrer==="function")ch._directNoTokMeta=window.__xeApplyNoReferrer();
          var origOnLoadedDir=oDir.onLoaded;
          oDir.onLoaded=function(u){
            if(ch._directNoTokMeta&&typeof window.__xeRemoveNoReferrer==="function"){window.__xeRemoveNoReferrer(ch._directNoTokMeta);ch._directNoTokMeta=null;}
            if(origOnLoadedDir)origOnLoadedDir(u);
          };
          xeStartShakaStream(videoEl,nextDirect,ch,oDir);
          return;
        }
        if(ch._directNoTokMeta&&typeof window.__xeRemoveNoReferrer==="function"){window.__xeRemoveNoReferrer(ch._directNoTokMeta);ch._directNoTokMeta=null;}
      }
      if(isCvattvShaka&&!opts._cvattvExtTried&&xeTryCvattvExtensionFallback(videoEl,ch,rawUrl,opts)){
        return;
      }
      if(ch&&ch._directNoTokMeta&&typeof window.__xeRemoveNoReferrer==="function"){window.__xeRemoveNoReferrer(ch._directNoTokMeta);ch._directNoTokMeta=null;}
      if(!viaRelay&&!(isCvattvShaka&&!(ch&&ch.pelisEgressConfigured)&&(/\/tok_/i.test(String(rawUrl||""))||(typeof xeHasMoreLiveSources==="function"&&xeHasMoreLiveSources(ch))))&&relayBase&&!opts._relayRetried){
        if(window.XuperRelay&&window.XuperRelay.markStreamHostBlocked)window.XuperRelay.markStreamHostBlocked(rawUrl);
        var o2={},k2;
        for(k2 in opts)o2[k2]=opts[k2];
        o2.forceRelay=true;
        o2._relayRetried=true;
        var relaySrc=(isCvattvShaka&&ch&&ch.directUrl&&/^https?:\/\//i.test(ch.directUrl))?ch.directUrl:rawUrl;
        xeStartShakaStream(videoEl,relaySrc,ch,o2);
        return;
      }
      if(viaRelay&&!opts._directRetried){
        var directNext=(ch&&ch.directUrl&&/^https?:\/\//i.test(ch.directUrl))?ch.directUrl:rawUrl;
        if(directNext){
          var o3={},k3;
          for(k3 in opts)o3[k3]=opts[k3];
          o3.forceDirect=true;
          o3._directRetried=true;
          xeStartShakaStream(videoEl,directNext,ch,o3);
          return;
        }
      }
    }
    videoEl._shakaFatal=true;
    var msg="Error cargando señal DASH";
    if(code===4032||code===3016||code===3015){
      msg="Este canal usa un códec (HEVC) no compatible con este navegador";
    }else if(scheme==="widevine"&&(cat===6||(code>=6000&&code<7000))){
      msg="Este canal requiere DRM Widevine no compatible en este navegador";
    }else if(code===1001||code===1002||code===1003){
      msg=isCvattvShaka
        ?"La señal Flow (cvattv) no respondió desde el navegador (CORS, token o bloqueo geo/red)"
        :"La señal DASH no respondió (bloqueo de red/ISP o CORS)";
    }else if(cat===6||(code>=6000&&code<7000)){
      msg="No se pudo validar la clave DRM del canal";
    }else if(code){
      msg="Error cargando señal DASH (código "+code+")";
    }
    if(opts.onFatal)opts.onFatal(msg,errObj);
  }

  sp.addEventListener("error",function(ev){
    var detail=(ev&&ev.detail)||ev;
    if(!detail||detail.severity===1)return;
    handleShakaFail(detail);
  });

  sp.attach(videoEl).then(function(){
    if(videoEl._shakaInstance!==sp||(opts.isCancelled&&opts.isCancelled()))return;
    return sp.load(rawUrl);
  }).then(function(){
    if(videoEl._shakaInstance!==sp||(opts.isCancelled&&opts.isCancelled()))return;
    if(opts.onLoaded)opts.onLoaded(viaRelay?xeBuildRelayUrl(rawUrl,ch):rawUrl);
  }).catch(function(err){
    handleShakaFail(err);
  });
  return true;
}
function clearInlineLiveWatchdog(){
  if(inlineWatchdogTimer){clearTimeout(inlineWatchdogTimer);inlineWatchdogTimer=null;}
}
function ht(){
  livePreviewReqId++;
  livePreviewKey="";
  if(livePreviewTimer){clearTimeout(livePreviewTimer);livePreviewTimer=null;}
  clearInlineLiveWatchdog();
  try{if(window.XeExoPlayer&&typeof window.XeExoPlayer.stopInlineLive==="function")window.XeExoPlayer.stopInlineLive();}catch(_){}
  if("player"!==ke.screen){
    try{if(window.CactusLiveTV&&typeof window.CactusLiveTV.stop==="function")window.CactusLiveTV.stop();}catch(_){}
    try{if(window.CactusAVPlay&&typeof window.CactusAVPlay.stop==="function")window.CactusAVPlay.stop();}catch(_){}
  }
  try{if(window.XeYouTube)window.XeYouTube.hide($);}catch(_){}
  try{if(typeof window.__xeRemoveNoReferrer==="function")window.__xeRemoveNoReferrer(document.querySelector('meta[name="referrer"][data-xe-flow-direct]'));}catch(_){}
  try{if(dt)xeRemoveCvattvExtIframe(dt);}catch(_){}
  if($)$.classList.remove("is-preview-playing","is-preview-loading");
  if(ct)ct.textContent="";
  if(dt){
    dt.onplaying=null;dt.onplay=null;dt.onpause=null;dt.onwaiting=null;dt.onerror=null;
    try{xeDestroyShaka(dt);}catch(_){}
    try{window.XuperRelay.destroyHls(dt);}catch(_){}
    try{dt.pause();}catch(_){}
    try{dt.removeAttribute("src");dt.src="";dt.load();}catch(_){}
  }
  syncInlineLiveControls();
}
function xeCollectFailoverSources(ch){
  if(!ch)return[];
  if(window.XePlayerSources&&typeof window.XePlayerSources.gatherForChannel==="function"){
    var g=window.XePlayerSources.gatherForChannel(ch);
    if(Array.isArray(g)&&g.length)return g;
  }
  if(typeof window.__xuperCollectSourcesForChannel==="function"){
    var c=window.__xuperCollectSourcesForChannel(ch);
    if(Array.isArray(c)&&c.length)return c;
  }
  return Array.isArray(ch.sources)?ch.sources:[];
}
function xeResetLiveTryState(ch,baseKey){
  var srcs=xeCollectFailoverSources(ch);
  var firstIdx=(ch&&typeof ch._sourceIndex==="number"&&ch._sourceIndex>=0)?ch._sourceIndex:0;
  var tried={};
  tried[firstIdx]=true;
  window.__xeLiveTryState={key:baseKey||"",ch:ch,sources:srcs,tried:tried,activeIdx:firstIdx};
}
function xeTryNextLiveSource(ch,mode,failedUrl,errMsg){
  var st=window.__xeLiveTryState;
  var srcs=(st&&st.sources&&st.sources.length)?st.sources:xeCollectFailoverSources(ch);
  if(failedUrl&&window.XeArgentinaLive&&typeof window.XeArgentinaLive.reportHealth==="function"){
    try{window.XeArgentinaLive.reportHealth(failedUrl,false);}catch(_){}
  }
  if(!srcs||srcs.length<2)return false;
  if(!st||st.ch!==ch){
    var firstIdx=(ch&&typeof ch._sourceIndex==="number"&&ch._sourceIndex>=0)?ch._sourceIndex:0;
    st={key:String((ch&&ch.channelCode)||(ch&&ch.name)||""),ch:ch,sources:srcs,tried:{},activeIdx:firstIdx};
    st.tried[firstIdx]=true;
    window.__xeLiveTryState=st;
  }
  var nextIdx=-1;
  for(var si=0;si<srcs.length;si++){
    if(!st.tried[si]){nextIdx=si;break;}
  }
  if(nextIdx<0)return false;
  if(srcs[st.activeIdx])srcs[st.activeIdx].health="failed";
  st.tried[nextIdx]=true;
  st.activeIdx=nextIdx;
  var nextSrc=srcs[nextIdx];
  var nextCh={};
  if(ch&&typeof ch==="object"){for(var pk in ch)if(Object.prototype.hasOwnProperty.call(ch,pk))nextCh[pk]=ch[pk];}
  nextCh._sourceIndex=nextIdx;
  nextCh._isFailoverRetry=true;
  nextCh._forceNonYoutube=!(nextSrc&&(nextSrc.kind==="youtube"||(nextSrc.embedUrl&&!xeIsExtractableEmbedHost(nextSrc.embedUrl))));
  nextCh.embedUrl=(nextSrc&&nextSrc.embedUrl)?nextSrc.embedUrl:"";
  nextCh.agendaUrl=(nextSrc&&nextSrc.agendaUrl)?nextSrc.agendaUrl:"";
  nextCh.kind=(nextSrc&&nextSrc.kind)||"";
  nextCh.fallbackDashUrl="";
  nextCh.fallbackDashUrls=[];
  nextCh._directNoTokIdx=0;
  nextCh._directNoTokProbed=false;
  if(ch&&ch._directNoTokMeta&&typeof window.__xeRemoveNoReferrer==="function"){window.__xeRemoveNoReferrer(ch._directNoTokMeta);ch._directNoTokMeta=null;}
  nextCh._directNoTokMeta=null;
  try{if(pe)xeRemoveCvattvExtIframe(pe);}catch(_){}
  try{if(dt)xeRemoveCvattvExtIframe(dt);}catch(_){}
  nextCh.drmScheme="";
  nextCh.drmLicenseUri="";
  nextCh.clearKeys=null;
  nextCh.referer="";
  nextCh.origin="";
  nextCh.userAgent="";
  nextCh.isDash=false;
  nextCh.isHls=false;
  nextCh.directUrl="";
  nextCh.flowTokenized=false;
  if(window.XePlayerSources&&typeof window.XePlayerSources.updateFromResolved==="function"){
    try{window.XePlayerSources.updateFromResolved(nextCh,{sources:srcs,activeSourceIndex:nextIdx});}catch(_){}
  }
  var statusLabel="Probando fuente "+(nextIdx+1)+"/"+srcs.length+"…";
  if(mode==="inline"){
    if($){$.classList.add("is-preview-loading");$.classList.remove("is-preview-playing");}
    if(ct)ct.textContent=statusLabel;
    livePreviewKey="";
    mt(nextCh,true);
  }else{
    cn(statusLabel);
    yn(nextCh,true);
  }
  return true;
}
function startInlineLiveStream(url,ch,reqId,unmutedPreferred){
  if(!dt||reqId!==livePreviewReqId||"home"!==ke.screen||0!==ke.tab)return;
  var wantUnmuted=("muted"===window.__xeInlineAudioPref)?!1:("unmuted"===window.__xeInlineAudioPref?!0:(xeIsTv()?!0:!!unmutedPreferred));
  window.__xeInlineAudioRequested=wantUnmuted;
  if(url.indexOf("__cactus_")===0||url.indexOf(".invalid")!==-1){
    dt.onplaying=function(){
      if(reqId!==livePreviewReqId)return;
      if($){$.classList.remove("is-preview-loading");$.classList.add("is-preview-playing");}
      if(ct)ct.textContent="";
      syncInlineLiveControls();
    };
    dt.onplay=function(){syncInlineLiveControls();};
    dt.onpause=function(){syncInlineLiveControls();};
    syncInlineLiveControls();
    return;
  }
  if(xeShouldForceRelay(url,ch))url=xeBuildRelayUrl(url,ch);
  var relayTried=!!(window.XuperRelay&&window.XuperRelay.relayBase()&&url.indexOf(window.XuperRelay.relayBase()+"/stream?")===0);
  try{xeDestroyShaka(dt);}catch(_){}
  try{window.XuperRelay.destroyHls(dt);}catch(_){}
  clearInlineLiveWatchdog();
  var inlinePlayed=false;
  inlineWatchdogTimer=setTimeout(function(){
    if(reqId!==livePreviewReqId||inlinePlayed)return;
    if(dt&&dt.currentTime>0&&!dt.paused){inlinePlayed=true;return;}
    failInlineOrNext("Tiempo de espera de señal agotado");
  },18000);
  dt.onplaying=function(){
    if(reqId!==livePreviewReqId)return;
    inlinePlayed=true;
    clearInlineLiveWatchdog();
    if($){$.classList.remove("is-preview-loading");$.classList.add("is-preview-playing");}
    if(ct)ct.textContent="";
    syncInlineLiveControls();
  };
  dt.ontimeupdate=function(){
    if(reqId!==livePreviewReqId||!(dt&&dt.currentTime>0))return;
    inlinePlayed=true;
    clearInlineLiveWatchdog();
    if($){$.classList.remove("is-preview-loading");$.classList.add("is-preview-playing");}
    if(ct)ct.textContent="";
    syncInlineLiveControls();
  };
  dt.onplay=function(){syncInlineLiveControls();};
  dt.onpause=function(){syncInlineLiveControls();};
  dt.onwaiting=function(){
    if(reqId!==livePreviewReqId)return;
    if($&&!$.classList.contains("is-preview-playing"))$.classList.add("is-preview-loading");
    if(ct&&(!dt||dt.currentTime<=0))ct.textContent="Cargando "+(ch&&ch.name?ch.name:"señal")+"…";
  };
  function failInlineOrNext(msg){
    if(reqId!==livePreviewReqId)return;
    clearInlineLiveWatchdog();
    if(xeTryNextLiveSource(ch,"inline",xeUnwrapRelayUrl(url)||url,msg))return;
    if($)$.classList.remove("is-preview-loading","is-preview-playing");
    if(ct)ct.textContent=msg||"Señal no disponible";
    syncInlineLiveControls();
  }
  dt.onerror=function(){
    if(reqId!==livePreviewReqId)return;
    if(!dt.currentSrc&&!dt.getAttribute("src")&&!dt._hlsInstance&&!dt._shakaInstance)return;
    if(dt._hlsInstance&&!dt._hlsFatal)return;
    if(dt._shakaInstance&&!dt._shakaFatal)return;
    if(!relayTried&&!/cvattv\.com\.ar/i.test(url)&&/^https?:\/\//i.test(url)&&window.XuperRelay&&window.XuperRelay.relayBase&&window.XuperRelay.relayBase()){
      if(window.XuperRelay.markStreamHostBlocked)window.XuperRelay.markStreamHostBlocked(url);
      var prox=xeBuildRelayUrl(url,ch);
      if(prox&&prox!==url)return void startInlineLiveStream(prox,ch,reqId,unmutedPreferred);
    }
    failInlineOrNext("Señal no disponible");
  };
  var isDash=xeIsDashUrl(url,ch,"");
  var checkInlineUrl=xeUnwrapRelayUrl(url)||url;
  var isHls=!isDash&&(-1!==checkInlineUrl.indexOf(".m3u8")||!!(ch&&ch.isHls));
  var xeInlineSkipExo=!!window.__xeWebOnlyLive||(window.__xeSkipExoReq===reqId);
  if(!xeInlineSkipExo&&window.XeExoPlayer&&window.XeExoPlayer.available&&window.XeExoPlayer.available()&&typeof window.XeExoPlayer.startInlineLive==="function"){
    var exoFail=function(m){if(!inlinePlayed){window.__xeSkipExoReq=reqId;startInlineLiveStream(url,ch,reqId,unmutedPreferred);}else failInlineOrNext(m);};
    var uExo=(typeof window.__xeInlineWantUnmuted==="function")?window.__xeInlineWantUnmuted():wantUnmuted;
    window.__xeInlineAudioRequested=!!uExo;
    try{dt.muted=!uExo;dt.volume=uExo?1:0;}catch(_){}
    var exoInlineUrl=xeUnwrapRelayUrl(url)||url;
    var exoInlineFallbacks=[];
    if(ch&&ch.fallbackDashUrl)exoInlineFallbacks.push(ch.fallbackDashUrl);
    if(ch&&Array.isArray(ch.fallbackDashUrls)){for(var eif=0;eif<ch.fallbackDashUrls.length;eif++){var eiu=ch.fallbackDashUrls[eif];if(eiu&&exoInlineFallbacks.indexOf(eiu)<0)exoInlineFallbacks.push(eiu);}}
    window.XeExoPlayer.startInlineLive({
      url:exoInlineUrl,
      fallbackUrls:exoInlineFallbacks,
      isDash:isDash,
      isHls:isHls,
      drmScheme:(ch&&ch.drmScheme)||"",
      drmLicenseUri:(ch&&ch.drmLicenseUri)||"",
      clearKeys:(ch&&ch.clearKeys)||null,
      referer:(ch&&ch.referer)||"",
      origin:(ch&&ch.origin)||"",
      userAgent:(ch&&ch.userAgent)||"",
      title:(ch&&ch.name)||"",
      muted:!uExo,
      onPlaying:function(){
        if(reqId!==livePreviewReqId)return;
        inlinePlayed=true;
        clearInlineLiveWatchdog();
        if($){$.classList.remove("is-preview-loading");$.classList.add("is-preview-playing");}
        if(ct)ct.textContent="";
        syncInlineLiveControls();
        setTimeout(function(){window.__xeApplyBoostNow&&window.__xeApplyBoostNow();},0);
      },
      onWaiting:function(){
        if(reqId!==livePreviewReqId)return;
        if($&&!$.classList.contains("is-preview-playing"))$.classList.add("is-preview-loading");
        if(ct&&!inlinePlayed)ct.textContent="Cargando "+(ch&&ch.name?ch.name:"señal")+"…";
      },
      onError:function(msg){
        if(reqId!==livePreviewReqId)return;
        exoFail(msg||"Señal no disponible");
      }
    }).catch(function(err){
      var em=String((err&&err.message)||"Señal no disponible");
      if(reqId!==livePreviewReqId||inlinePlayed||/cancelad/i.test(em))return;
      exoFail(em);
    });
    syncInlineLiveControls();
    return;
  }
  function attemptPlay(){
    var uNow=(typeof window.__xeInlineWantUnmuted==="function")?window.__xeInlineWantUnmuted():wantUnmuted;
    window.__xeInlineAudioRequested=!!uNow;
    try{
      dt.muted=!uNow;
      dt.volume=uNow?1:0;
    }catch(_){}
    try{
      var p=dt.play();
      if(p&&p.catch){
        p.catch(function(){
          if(reqId!==livePreviewReqId)return;
          try{
            dt.muted=true;dt.volume=0;
            window.__xeInlineAudioRequested=false;
            syncInlineLiveControls();
            var pm=dt.play();
            pm&&pm.catch&&pm.catch(function(){});
          }catch(_){}
        });
      }
    }catch(_){}
    syncInlineLiveControls();
  }
  if(isDash&&xeStartShakaStream(dt,url,ch,{
    isLive:true,
    isCancelled:function(){return reqId!==livePreviewReqId||"home"!==ke.screen||0!==ke.tab;},
    onLoaded:function(loadedUrl){
      if(reqId!==livePreviewReqId)return;
      if(loadedUrl&&String(loadedUrl).indexOf("chrome-extension://")===0){
        inlinePlayed=true;
        clearInlineLiveWatchdog();
        if($){$.classList.remove("is-preview-loading");$.classList.add("is-preview-playing");}
        if(ct)ct.textContent="";
        syncInlineLiveControls();
        return;
      }
      attemptPlay();
    },
    onFatal:function(msg){
      failInlineOrNext(msg||"Señal no disponible");
    }
  })){
    return;
  }
  var recovery={};
  if(isHls&&window.Hls&&window.Hls.isSupported()){
    var hls=new window.Hls({enableWorker:false,lowLatencyMode:false,startFragPrefetch:true,backBufferLength:12,maxBufferLength:24,maxMaxBufferLength:45,liveSyncDurationCount:3,liveMaxLatencyDurationCount:8,maxLiveSyncPlaybackRate:1.04,maxBufferHole:0.5,nudgeOffset:0.1,nudgeMaxRetry:6,manifestLoadingTimeOut:15000,manifestLoadingMaxRetry:4,fragLoadingTimeOut:20000,fragLoadingMaxRetry:4,subtitleTrack:-1,enableWebVTT:false});
    window.XuperRelay.attachHls(dt,hls);
    hls.loadSource(url);
    hls.attachMedia(dt);
    hls.on(window.Hls.Events.MANIFEST_PARSED,function(){
      if(reqId!==livePreviewReqId)return;
      attemptPlay();
    });
    hls.on(window.Hls.Events.ERROR,function(ev,data){
      if(reqId!==livePreviewReqId)return;
      if(data&&data.fatal){
        if(data.type===window.Hls.ErrorTypes.NETWORK_ERROR){
          if(!relayTried&&!/cvattv\.com\.ar/i.test(url)&&/^https?:\/\//i.test(url)&&window.XuperRelay&&window.XuperRelay.relayBase&&window.XuperRelay.relayBase()){
            if(window.XuperRelay.markStreamHostBlocked)window.XuperRelay.markStreamHostBlocked(url);
            var prox=xeBuildRelayUrl(url,ch);
            if(prox&&prox!==url)return void startInlineLiveStream(prox,ch,reqId,unmutedPreferred);
          }
          window.XuperRelay.recoverHls(recovery,hls,data,function(){
            return xeRenewLiveChannel(ch).then(function(nextUrl){
              if(reqId!==livePreviewReqId)throw Error("Vista previa cancelada.");
              url=nextUrl;hls.loadSource(nextUrl);
            });
          },function(){if(reqId!==livePreviewReqId)return;dt._hlsFatal=!0;failInlineOrNext("Señal no disponible");});
        }else if(data.type===window.Hls.ErrorTypes.MEDIA_ERROR){
          window.XuperRelay.recoverHls(recovery,hls,data,function(){},function(){if(reqId!==livePreviewReqId)return;dt._hlsFatal=!0;failInlineOrNext("Señal no disponible");});
        }else{
          dt._hlsFatal=!0;
          failInlineOrNext("Señal no disponible");
        }
      }
    });
    return;
  }
  window.XuperRelay&&window.XuperRelay.setMediaCors&&window.XuperRelay.setMediaCors(dt,url);
  dt.src=url;
  attemptPlay();
}
function xeSyncYouTubeBg(ch){
  if(ch&&window.XePlayerSources&&window.XePlayerSources.refreshYouTubeSourcesInBackground){
    window.XePlayerSources.refreshYouTubeSourcesInBackground(ch);
  }
}
window.__xeOnYouTubeSignalEnd=function(activeCh){
  var targetCh=(activeCh&&activeCh.channelCode)?activeCh:(window.__xuperCurrentLiveChannel||z[ke.channel]);
  if(!targetCh||!targetCh.channelCode)return;
  var curLive=window.__xuperCurrentLiveChannel||z[ke.channel];
  if(curLive&&curLive.channelCode&&targetCh.channelCode!==curLive.channelCode)return;
  var isHomeInline="home"===ke.screen&&0===ke.tab;
  var isFullLive="player"===ke.screen&&"live"===ke.playerMode;
  if(!isHomeInline&&!isFullLive)return;
  var applyRenewed=function(res){
    if(!res||!1===res.returnValue)return;
    var nextUrl=res.embedUrl||res.proxyPath||res.url||"";
    if(!nextUrl)return;
    if(curLive&&curLive.channelCode===targetCh.channelCode)targetCh=curLive;
    xeMergeChannelMeta(targetCh,res);
    if(Array.isArray(res.sources)&&res.sources.length)targetCh.sources=res.sources;
    if(res.embedUrl)targetCh.embedUrl=res.embedUrl;
    targetCh._forceReload=!0;
    if(window.XePlayerSources&&window.XePlayerSources.updateFromResolved){
      window.XePlayerSources.updateFromResolved(targetCh,res);
    }
    if(!window.XeYouTube)return;
    if("player"===ke.screen&&"live"===ke.playerMode){
      window.XeYouTube.show(se,pe,targetCh,{forceReload:!0});
    }else if("home"===ke.screen&&0===ke.tab&&$&&dt){
      if(window.XeYouTube.show($,dt,targetCh)){
        $.classList.remove("is-preview-loading");
        $.classList.add("is-preview-playing");
      }
    }
  };
  if(window.XeArgentinaLive&&typeof window.XeArgentinaLive.resolve==="function"){
    window.XeArgentinaLive.resolve(targetCh.channelCode,function(err,res){
      if(!err&&res)applyRenewed(res);
    },!0);
  }else{
    D("resolveLive",{channelCode:targetCh.channelCode,name:targetCh.name,refresh:!0},function(err,res){
      if(!err&&res)applyRenewed(res);
    });
  }
};
function mt(ch,userInitiated){
  if(!ch||"home"!==ke.screen||0!==ke.tab)return;
  /* Pasando de maximizado a miniatura el canal ya está sonando: no se reinicia. */
  if(window.__xeKeepLiveOnTransition)return;
  if(window.XePlayerSources&&window.XePlayerSources.closeInlineAgenda&&!isMobileViewport()&&!ch._fromAgenda)window.XePlayerSources.closeInlineAgenda();
  var sUrl=ch.streamUrl||ch.url||"";
  if(!(ch.channelCode||sUrl||ch.embedUrl))return;
  window.__xuperCurrentLiveChannel=ch;
  var chKey=String(ch.channelCode||sUrl||ch.embedUrl||ch.name||"");
  if(!ch._isFailoverRetry&&chKey&&chKey===livePreviewKey&&$&&($.classList.contains("is-preview-playing")||$.classList.contains("is-preview-loading"))){
    if(userInitiated&&dt){
      var wantU=("muted"!==window.__xeInlineAudioPref);
      window.__xeInlineAudioRequested=wantU;
      try{if(wantU){dt.muted=!1;dt.volume=1;}if(dt.paused){var rp=dt.play();rp&&rp.catch&&rp.catch(function(){});}}catch(_){}
      syncInlineLiveControls();
    }
    return;
  }
  if(!ch._isFailoverRetry)xeResetLiveTryState(ch,chKey);
  if(!ch._forceNonYoutube&&ch.embedUrl&&!xeIsExtractableEmbedHost(ch.embedUrl)&&ch.kind!=="embed"&&window.XeYouTube){
    /* canal de YouTube: se muestra su visor en el marco, sin reproductor de video */
    ht();
    livePreviewKey=chKey;
    if($&&window.XeYouTube.show($,dt,ch)){$.classList.remove("is-preview-loading");$.classList.add("is-preview-playing");}
    xeSyncYouTubeBg(ch);
    if(ct)ct.textContent="";
    syncInlineLiveControls();
    return;
  }
  ht();
  livePreviewKey=chKey;
  var reqId=++livePreviewReqId;
  window.__xeInlineAudioRequested=("muted"===window.__xeInlineAudioPref)?!1:("unmuted"===window.__xeInlineAudioPref?!0:!!userInitiated);
  if($)$.classList.add("is-preview-loading");
  if(ct)ct.textContent="Cargando "+(ch.name||"señal")+"…";
  var resolveParams=sUrl?{channelCode:ch.channelCode,streamUrl:sUrl,name:ch.name,drmScheme:ch.drmScheme,drmLicenseUri:ch.drmLicenseUri,referer:ch.referer,origin:ch.origin,userAgent:ch.userAgent}:{channelCode:ch.channelCode,name:ch.name,liveAddressList:ch.liveAddressList};
  resolveParams.forInline=true;
  if(ch.agendaUrl)resolveParams.agendaUrl=ch.agendaUrl;
  if(ch._fromAgenda&&Array.isArray(ch.sources))resolveParams.sources=ch.sources;
  if(typeof ch._sourceIndex==="number"&&ch._sourceIndex>=0)resolveParams.sourceIndex=ch._sourceIndex;
  var runResolve=function(){
    if(reqId!==livePreviewReqId||"home"!==ke.screen||0!==ke.tab)return;
    D("resolveLive",resolveParams,function(err,res){
      if(reqId!==livePreviewReqId||"home"!==ke.screen||0!==ke.tab)return;
      if(err||!res||!1===res.returnValue){
        if(xeTryNextLiveSource(ch,"inline",sUrl,(err&&err.message)||(res&&res.errorText)))return;
        if($)$.classList.remove("is-preview-loading","is-preview-playing");
        if(ct)ct.textContent=(err&&err.message)||(res&&res.errorText)||"Señal no disponible";
        syncInlineLiveControls();
        return;
      }
      xeMergeChannelMeta(ch,res);
      if(Array.isArray(res.sources)&&res.sources.length)ch.sources=res.sources;
      if(window.XePlayerSources&&window.XePlayerSources.updateFromResolved)window.XePlayerSources.updateFromResolved(ch,res);
      if(xeShouldShowEmbedFrame(res)&&(res.embedUrl||res.proxyPath||res.url)&&window.XeYouTube){
        if(res.frameBlocked){
          if(xeTryNextLiveSource(ch,"inline",res.embedUrl||res.proxyPath||res.url,"Bloqueo de iframe del origen"))return;
          if($)$.classList.remove("is-preview-loading","is-preview-playing");
          if(ct)ct.textContent="Esta señal solo permite reproducción en pelisjuanita.com o APK";
          syncInlineLiveControls();
          return;
        }
        var ytCh={name:ch.name||"En vivo",embedUrl:res.embedUrl||res.proxyPath||res.url,channelCode:ch.channelCode||"",_forceReload:!!ch._forceReload};
        if($&&window.XeYouTube.show($,dt,ytCh)){$.classList.remove("is-preview-loading");$.classList.add("is-preview-playing");}
        if(ct)ct.textContent="";
        syncInlineLiveControls();
        return;
      }
      var playUrl=res.proxyPath||res.url;
      if(!playUrl){
        if(xeTryNextLiveSource(ch,"inline","","Canal sin URL"))return;
        if($)$.classList.remove("is-preview-loading","is-preview-playing");
        if(ct)ct.textContent="Canal sin URL";
        syncInlineLiveControls();
        return;
      }
      startInlineLiveStream(playUrl,ch,reqId,!!userInitiated);
    });
  };
  if(userInitiated){runResolve();}
  else{livePreviewTimer=setTimeout(function(){livePreviewTimer=null;runResolve();},120);}
}
window.__xePlayInlineResolved=function(playUrl,res,targetCh){
  var ch=targetCh||window.__xuperCurrentLiveChannel||{};
  window.__xuperCurrentLiveChannel=ch;
  ht();
  if(res)xeMergeChannelMeta(ch,res);
  var reqId=++livePreviewReqId;
  livePreviewKey=String(ch.channelCode||playUrl||ch.name||"");
  if($)$.classList.add("is-preview-loading");
  if(ct)ct.textContent="Cargando "+(ch.name||"señal")+"…";
  startInlineLiveStream(playUrl,ch,reqId,!0);
};
window.__xeFallbackLiveToWeb=function(url){
  if(!url||String(url).indexOf("__cactus_")===0||"player"!==ke.screen||"live"!==ke.playerMode)return!1;
  pn(url);
  return!0;
};
window.__xePauseInlineLive=function(stopYt){
  if(stopYt){ht();return;}
  if(dt){try{dt.pause();}catch(_){}}
  syncInlineLiveControls();
};
window.__xeFocus=function(el){if(el&&Ne(el)){Fe(el);return!0;}return!1;};
window.__xeFocusHomeTab=function(){if(Ee&&Ee[ke.tab]){Fe(Ee[ke.tab]);return!0;}return!1;};window.__xeFocusLivePlayer=function(){if(X&&Ne(X)){Fe(X);return!0;}return window.__xeFocusHomeTab?window.__xeFocusHomeTab():!1;};
window.__xeFocusLiveCategory=function(){var p=(typeof xeLiveTopPill==="function")?xeLiveTopPill():null;if(p){Fe(p);return!0;}return!1;};
window.__xeTuneLiveChannel=function(chObj){
  if(!chObj)return;
  var foundIdx=-1;
  for(var zi=0;zi<z.length;zi++){
    if((chObj.channelCode&&z[zi].channelCode===chObj.channelCode)||(chObj.name&&z[zi].name===chObj.name)){
      foundIdx=zi;break;
    }
  }
  if(foundIdx>=0){
    St(foundIdx,!0);
    return;
  }
  window.__xuperCurrentLiveChannel=chObj;
  ke.browseChannel=null;
  for(var i=0;i<Me.length;i++)Me[i].classList.toggle("is-current",!1);
  if(W)W.textContent=chObj.name||"";
  xeSyncLiveFavBtn();
  if("player"===ke.screen&&"live"===ke.playerMode){
    bn();yn(chObj,!0);
  }else if("home"===ke.screen&&0===ke.tab){
    mt(chObj,!0);
  }
};
var playerToastTimer=null;
function showPlayerToast(msg){
  var toast=document.querySelector(".player-toast");
  if(!toast){
    toast=document.createElement("div");
    toast.className="player-toast";
    document.body.appendChild(toast);
  }
  toast.textContent=msg;
  toast.classList.add("is-active");
  if(playerToastTimer)clearTimeout(playerToastTimer);
  playerToastTimer=setTimeout(function(){
    toast.classList.remove("is-active");
    playerToastTimer=null;
  },2200);
}

function getStoredFavorites(){
  try{
    var raw=localStorage.getItem("xuper_favorite_channels");
    if(raw){
      var arr=JSON.parse(raw);
      if(Array.isArray(arr))return arr;
    }
  }catch(e){}
  return [];
}

function saveStoredFavorites(favs){
  try{
    localStorage.setItem("xuper_favorite_channels",JSON.stringify(favs||[]));
  }catch(e){}
}

function isChannelFavorite(ch){
  if(!ch)return false;
  var favs=getStoredFavorites();
  for(var i=0;i<favs.length;i++){
    var f=favs[i];
    if((f.channelCode&&ch.channelCode&&f.channelCode===ch.channelCode)||(f.id&&ch.id&&f.id===ch.id)||(f.name&&ch.name&&f.name===ch.name)){
      return true;
    }
  }
  return false;
}

function toggleChannelFavorite(ch){
  if(!ch)return false;
  var favs=getStoredFavorites();
  var foundIdx=-1;
  for(var i=0;i<favs.length;i++){
    var f=favs[i];
    if((f.channelCode&&ch.channelCode&&f.channelCode===ch.channelCode)||(f.id&&ch.id&&f.id===ch.id)||(f.name&&ch.name&&f.name===ch.name)){
      foundIdx=i;
      break;
    }
  }
  var added=false;
  if(foundIdx>=0){
    favs.splice(foundIdx,1);
    ch.fav=false;
    added=false;
  }else{
    favs.push({
      channelCode:ch.channelCode||"",
      id:ch.id||"",
      name:ch.name||"",
      logo:ch.logo||"",
      streamUrl:ch.streamUrl||"",
      liveAddressList:ch.liveAddressList||[],
      index:ch.index||0,
      fav:true
    });
    ch.fav=true;
    added=true;
  }
  saveStoredFavorites(favs);
  return added;
}

function xeAdultEnabled(){
  try{ke.crOn=localStorage.getItem("xuper_adult_on")==="1"&&!!xePinGet();}catch(_){ke.crOn=false;}
  return !!ke.crOn;
}
function isAdultVodItem(it){
  if(!it)return false;
  if(it.isAdult===true)return true;
  if(Number(it.columnId||it.categoryId||it.colId)===76208)return true;
  var cat=String(it.category||"").toLowerCase();
  if(/(^|,|\s)(adult|adulto|adultos|18\+|xxx|76208)($|,|\s)/i.test(cat))return true;
  var g=Array.isArray(it.genres)?it.genres.join(" "):(it.genres||"");
  var s=((it.title||it.name||"")+" "+(it.row||"")+" "+g+" "+(it.tags||"")+" "+(it.ageRating||"")).toLowerCase();
  if(s.indexOf("adult swim")!==-1)return false;
  return /\b(er[oó]tic[oa]?s?|hentai|18\+|\+18|xxx|adulto?s?|nc-?17)\b/i.test(s);
}
function isAdultChannel(ch){
  if(!ch)return false;
  if(Number(ch.columnId||ch.categoryId||ch.colId)===76208)return true;
  var cat=String(ch.category||"");
  if(/(^|[,|\s])76208($|[,|\s])/.test(cat))return true;
  var s=((ch.name||"")+" "+(ch.title||"")+" "+(ch.categoryName||"")+" "+(ch.category||"")).toLowerCase();
  if(s.indexOf("adult swim")!==-1)return false;
  return /\b(18\+|xxx|\+18|adulto|adultos|playboy|venus|s-extreme|sextreme|hustler|penthouse|brazzers|redlight|red light|dorcel|private|man-x|manx|hot|erotic|erotico|erotica|babes|vivid)\b/i.test(s);
}

function loadFavoritesCategory(cb){
  var favs=getStoredFavorites();
  z.splice(0,z.length);
  for(var i=0;i<favs.length;i++){
    var item=favs[i];
    item.index=i+1;
    item.fav=true;
    z.push(item);
  }
  lt=!0;
  Ct(!1);
  if(ke.channelsOpen)Ja();
  if(window.__xuperCurrentLiveChannel){
    xeKeepLiveChannelIndex();
    if(W)W.textContent=window.__xuperCurrentLiveChannel.name||"";
  }else{
    if(ke.channel>=z.length)ke.channel=0;
    if(z[ke.channel]&&W)W.textContent=z[ke.channel].name;
  }
  cb&&cb();
}

var catLiveReqId=0;
window.__categoryChannelsCache=window.__categoryChannelsCache||{};
function gt(e,t,skipAutoplay){
  if(!e)return;
  rt=e;
  if(window.XePlayerSources&&window.XePlayerSources.setActiveCategory)window.XePlayerSources.setActiveCategory(e);
  if(e.id==="sports-agenda"||e.isAgenda){
    if("player"===ke.screen){
      xeOpenPanelAgenda();
    }else if(window.XePlayerSources&&window.XePlayerSources.openInlineAgenda){
      window.XePlayerSources.openInlineAgenda();
    }
    return void(t&&t());
  }
  if(window.XePlayerSources&&window.XePlayerSources.closeInlineAgenda)window.XePlayerSources.closeInlineAgenda();
  if(e.id==="favorites"||e.isFavorite){
    loadFavoritesCategory(function(){t&&t();});
  }else if(e.isAddon){
    yt(function(){t&&t();});
  }else{
    var cacheKey=e.id||e.code||e.name;
    if(window.__categoryChannelsCache[cacheKey]){
      var cachedChannels=window.__categoryChannelsCache[cacheKey];
      z.splice(0,z.length);
      for(var n=0;n<cachedChannels.length;n++){
        var ch=cachedChannels[n];
        if(xeAdultEnabled()||!isAdultChannel(ch)){
          ch.fav=isChannelFavorite(ch);
          z.push(ch);
        }
      }
      for(var o=0;o<z.length;o++)z[o].index=o+1;
      lt=!0,Ct(!1);
      ke.channelsOpen&&Ja();
      if(window.__xuperCurrentLiveChannel){
        xeKeepLiveChannelIndex();
        if(W)W.textContent=window.__xuperCurrentLiveChannel.name||"";
      }
      if(!skipAutoplay&&"home"===ke.screen&&0===ke.tab){mt(xeLiveChannelToPlay(),!1);}
      return void(t&&t());
    }
    bt(e.id,function(){t&&t();},skipAutoplay);
  }
}
function yt(e){var t=it();if(!t||!t.length)return z.splice(0,z.length),Ct(!1),Ja(),void(e&&e());cn("Cargando canales de Addon…");for(var i=[],a=t.length,n=0;n<t.length;n++)(function(t){D("fetchM3u",{url:t.url},function(t,n){if(n&&n.channels&&n.channels.length)for(var r=0;r<n.channels.length;r++)i.push(n.channels[r]);if(--a<=0){cn(""),z.splice(0,z.length);for(var o=0;o<i.length;o++)i[o].index=o+1,z.push(i[o]);if(window.__xuperCurrentLiveChannel)xeKeepLiveChannelIndex();else ke.channel=0;Ct(!1),Ja();var shownLive=window.__xuperCurrentLiveChannel||z[ke.channel];shownLive&&W&&(W.textContent=shownLive.name||"");e&&e()}})})(t[n])}
function bt(e,t,skipAutoplay){
  var thisReq=++catLiveReqId;
  st=!0;
  D("liveChannels",e?{columnId:e}:{},function(i,a){
    if(thisReq!==catLiveReqId)return;
    st=!1;
    if(a&&a.channels&&a.channels.length){
      if(!e||e===76182||String(e)==="76182"){
        window.__masterChannelPool=a.channels.slice();
        try{localStorage.setItem("xuper_live_channels_v1",JSON.stringify(a.channels.slice(0,220)));}catch(_){}
      }
      var cacheKey=e||76182;
      window.__categoryChannelsCache[cacheKey]=a.channels.slice();
      z.splice(0,z.length);
      for(var n=0;n<a.channels.length;n++){
        var ch=a.channels[n];
        if(xeAdultEnabled()||!isAdultChannel(ch)){
          ch.fav=isChannelFavorite(ch);
          z.push(ch);
        }
      }
      for(var o=0;o<z.length;o++)z[o].index=o+1;
      lt=!0,Ct(!1),ke.channelsOpen&&Ja();if(window.__xuperCurrentLiveChannel){xeKeepLiveChannelIndex();}else{ke.channel>=z.length&&(ke.channel=0);}var shownLive=window.__xuperCurrentLiveChannel||z[ke.channel];shownLive&&W&&(W.textContent=shownLive.name||"");syncInlineLiveControls();
      if(!skipAutoplay&&"home"===ke.screen&&0===ke.tab&&$&&!$.classList.contains("is-preview-playing")&&!$.classList.contains("is-preview-loading")){mt(xeLiveChannelToPlay(),!1);}
    }else{
      if(ke.channelsOpen){z.splice(0,z.length);Ja();}
      else if(!lt){setTimeout(function(){bt(e)},2500);}
    }ot||setTimeout(function(e){ot&&nt.length?e&&e(null,nt):D("liveCategories",{},function(t,i){var a=[],hasAdultCat=!1;if(i&&i.categories&&i.categories.length){for(var n=0;n<i.categories.length;n++){var r=i.categories[n],o=r.name;if(/vivo\s*gratis/i.test(String(o||""))||/vivo[-_\s]*gratis/i.test(String(r.id||r.code||"")))continue;var isAd=Number(r.id)===76208||/18\+|adult|xxx/i.test(String(o||""));if(isAd&&!xeAdultEnabled())continue;if(isAd)hasAdultCat=!0;"ChannelList"!==o&&76182!==r.id||(o="Todos"),a.push({id:r.id,name:o,code:r.code,isAddon:!1,isAdult:isAd})}}else a=[{id:76182,name:"Todos"},{id:"favorites",name:"⭐ Favoritos",isFavorite:!0},{id:"sports-agenda",name:"⚽ Agenda Deportiva",isAgenda:!0},{id:"argentina",name:"Argentina"},{id:"centroamerica",name:"Centroamérica"},{id:76206,name:"Deportes"},{id:76205,name:"Cine y Series"},{id:79146,name:"Infantil"},{id:76188,name:"Colombia"},{id:76191,name:"España"},{id:76197,name:"México"}];if(xeAdultEnabled()&&!hasAdultCat){a.push({id:76208,name:"🔞 18+ Adultos",code:"adult",isAddon:!1,isAdult:!0});}var todosIdx=-1;for(var ti=0;ti<a.length;ti++){if(a[ti].id===76182||a[ti].name==="Todos"){todosIdx=ti;break;}}var favCat={id:"favorites",name:"⭐ Favoritos",isFavorite:!0,isAddon:!1};if(todosIdx>=0){a.splice(todosIdx+1,0,favCat);}else{a.unshift(favCat);}nt=a,ot=!0,rt||(rt=nt[0]),window.XePlayerSources&&window.XePlayerSources.setActiveCategory&&window.XePlayerSources.setActiveCategory(rt),Qa(),renderMobileLiveCategories(),typeof renderLiveCategoriesDrawerPills==="function"&&renderLiveCategoriesDrawerPills(),e&&e(null,nt)})},50),t&&t(i,a)})}
function renderMobileLiveCategories(){
  var catRow=r("mobile-live-cats");
  if(!catRow)return;
  var mlp=r("mobile-live-panel");
  if(mlp){
    var isFavTab=!!(rt&&(rt.id==="favorites"||rt.isFavorite));
    var tCat=mlp.querySelector('.mlp-tab[data-mode="cat"]');
    var tFav=mlp.querySelector('.mlp-tab[data-mode="fav"]');
    if(tCat)tCat.classList.toggle("is-selected",!isFavTab);
    if(tFav)tFav.classList.toggle("is-selected",isFavTab);
    catRow.style.display=isFavTab?"none":"";
  }
  o(catRow);
  var raw=(nt&&nt.length)?nt.slice():[{id:76182,name:"Todos"},{id:"argentina",name:"Argentina"},{id:"centroamerica",name:"Centroamérica"},{id:76206,name:"Deportes"},{id:76205,name:"Cine y Series"},{id:79146,name:"Infantil"}];if(xeAdultEnabled()&&!raw.some(function(c){return c&&(Number(c.id)===76208||c.isAdult);})){raw.push({id:76208,name:"🔞 18+ Adultos",code:"adult",isAdult:!0});}
  for(var ci=0;ci<raw.length;ci++){
    (function(cat){
      if(!cat||cat.isSearch||cat.id==="search"||cat.isFavorite||cat.id==="favorites"||/vivo\s*gratis/i.test(String(cat.name||cat.id||"")))return;
      var isSel=rt?(rt.id===cat.id):(cat.id===76182||cat.name==="Todos");
      var btn=n("button","mlp-cat-btn"+(isSel?" is-selected":""),cat.name);
      btn.type="button";
      btn.onclick=function(){
        rt=cat;
        renderMobileLiveCategories();
        gt(cat,function(){renderMobileLiveCategories();},!0);
      };
      catRow.appendChild(btn);
      if(isSel){
        setTimeout(function(){
          if(catRow.scrollWidth>catRow.clientWidth){
            catRow.scrollLeft=Math.max(0,btn.offsetLeft-(catRow.clientWidth/2)+(btn.offsetWidth/2));
          }
        },0);
      }
    })(raw[ci]);
  }
}
var __homeLogoPauseTimer=null;
function flushHomeTvLogos(immediate){
  if(__homeLogoPauseTimer){clearTimeout(__homeLogoPauseTimer);__homeLogoPauseTimer=null;}
  var elapsed=Date.now()-__lastNavInputTs;
  if(!immediate&&elapsed<150){
    __homeLogoPauseTimer=setTimeout(function(){
      __homeLogoPauseTimer=null;
      flushHomeTvLogos(!1);
    },155-elapsed);
    return;
  }
  if(!Q||!Me||!Me.length)return;
  var isMob=isMobileViewport();
  var qTop=Q.scrollTop||0;
  var qH=Q.clientHeight||720;
  for(var i=0;i<Me.length;i++){
    var row=Me[i];
    if(!row||!row._logoImg||row._logoImg._loaded||!row._logoImg._src)continue;
    var visible=(row.offsetTop+row.offsetHeight>=qTop-160&&row.offsetTop<=qTop+qH+260)||row._channel===ke.channel;
    if(visible){
      (function(im){
        im._loaded=!0;
        im.onerror=function(){xeChannelLogoFallback(this,this.getAttribute("data-xe-ch-name")||"");};
        im.onload=function(){if((this.naturalWidth===0||this.naturalHeight===0)&&String(this.src||"").indexOf("data:image/svg+xml")!==0)xeChannelLogoFallback(this,this.getAttribute("data-xe-ch-name")||"");};
        im.src=im._src;
      })(row._logoImg);
    }
  }
}
function Ct(e){if(window.XePlayerSources&&window.XePlayerSources.isInlineAgendaOpen&&window.XePlayerSources.isInlineAgendaOpen()&&Q&&Q.querySelector&&Q.querySelector(".xe-list-agenda"))return;if(Q){var hadRows=Me.length>0;o(Q),Me=[];if(window.XePlayerSources&&window.XePlayerSources.registerChannelList)window.XePlayerSources.registerChannelList(z);var list=[];if(e){for(var j=0;j<z.length;j++)if(z[j].fav)list.push(j);}else{for(var j=0;j<z.length;j++)list.push(j);}var isMob=isMobileViewport();var total=list.length,start=0,end=total;if(isMob){end=Math.min(total,140);}else if(total>80){var curPos=list.indexOf(ke.browseChannel!=null?ke.browseChannel:ke.channel);curPos<0&&(curPos=0),start=Math.max(0,curPos-25),end=Math.min(total,start+80),end-start<80&&(start=Math.max(0,end-80));}if(isMob&&!total){var emptyMsg=(rt&&(rt.id==="favorites"||rt.isFavorite))?"No tienes canales favoritos todavía. Toca la estrella ☆ en cualquier canal para guardarlo.":"No hay canales disponibles en esta categoría.";Q.appendChild(n("div","mlp-empty",emptyMsg));return;}function appendMobRow(chIdx,posIdx){var i=n("div","live-row focusable");i._channel=chIdx;var a=n("div","row-icon");var safeLogo=z[chIdx].logo?xeSafeUrl(z[chIdx].logo):"";var img=n("img","row-logo");img.alt="";img.decoding="async";img.setAttribute("data-xe-ch-name",z[chIdx].name||"");if(safeLogo&&0===safeLogo.indexOf("media/")){img.src=safeLogo;img._loaded=!0;}else if(safeLogo){img._src=safeLogo;i._logoImg=img;}else{img.src=xeChannelBadgeDataUri(z[chIdx].name||"TV");img._loaded=!0;}a.appendChild(img);var r=n("div","row-play"),numEl=n("span","row-num",d(z[chIdx].index||chIdx+1)),l=n("div","row-name",z[chIdx].name),subText=z[chIdx].categoryName||(rt&&rt.name&&!/todos/i.test(rt.name)?rt.name:"TV en vivo"),subEl=n("div","row-sub",subText),meta=n("div","row-meta");l.setAttribute("data-xe-country",z[chIdx].country||"");l.setAttribute("data-xe-lang",z[chIdx].language||"");var titleLine=n("div","row-title-line");titleLine.appendChild(numEl);titleLine.appendChild(l);meta.appendChild(titleLine);meta.appendChild(subEl);var favBtn=n("button","row-fav-btn"+(isChannelFavorite(z[chIdx])?" is-fav":""),isChannelFavorite(z[chIdx])?"★":"☆");favBtn.type="button";favBtn.setAttribute("aria-label","Favorito");favBtn.onclick=function(ev){ev.stopPropagation();var added=toggleChannelFavorite(z[chIdx]);favBtn.textContent=added?"★":"☆";favBtn.classList.toggle("is-fav",!!added);showPlayerToast(added?"⭐ Agregado a favoritos":"Eliminado de favoritos");if(rt&&(rt.id==="favorites"||rt.isFavorite)){loadFavoritesCategory(function(){renderMobileLiveCategories();});}};i.appendChild(a),i.appendChild(r),i.appendChild(meta),i.appendChild(favBtn),xeIsCurrentPlayingLiveChannel(z[chIdx],chIdx)&&i.classList.add("is-current"),i._activate=function(eIdx){return function(){St(eIdx,!0);}}(chIdx),i._onMove=function(cI,pI){return function(dir){if("left"===dir)return(X?Fe(X):Ee[0]&&Fe(Ee[0]),!0);if("up"===dir){if(pI>0){var prevCh=list[pI-1];ke.browseChannel=prevCh;var prevEl=Me.filter(function(x){return x._channel===prevCh;})[0];if(prevEl){Fe(prevEl);flushHomeTvLogos(!1);}else{Ct(e);var re=Me.filter(function(x){return x._channel===prevCh;})[0];re&&Fe(re);}}else{if(xeIsTvOrPc()&&typeof liveCatsDrawer!=="undefined"&&liveCatsDrawer){var topPill=liveCatsDrawer.querySelector(".live-cat-pill.is-selected")||liveCatsDrawer.querySelector(".live-cat-pill");if(topPill&&Ne(topPill)){Fe(topPill);return!0;}}var topSearch=document.querySelector("#home-notify .notify-item.search")||document.querySelector("#home-notify .focusable");if(topSearch){Fe(topSearch);return!0;}}return!0;}if("down"===dir){if(pI<list.length-1){var nextCh=list[pI+1];ke.browseChannel=nextCh;var nextEl=Me.filter(function(x){return x._channel===nextCh;})[0];if(nextEl){Fe(nextEl);flushHomeTvLogos(!1);}else{Ct(e);var rn=Me.filter(function(x){return x._channel===nextCh;})[0];rn&&Fe(rn);}}return!0;}}}(chIdx,posIdx),Q.appendChild(i),Me.push(i);}for(var k=start;k<end;k++){appendMobRow(list[k],k);}if(isMob&&end<total){var moreBtn=n("button","mlp-load-more","Cargar más canales ("+(total-end)+" restantes)");moreBtn.type="button";moreBtn.onclick=function(){moreBtn.parentNode&&moreBtn.parentNode.removeChild(moreBtn);var nextEnd=Math.min(total,end+140);for(var nk=end;nk<nextEnd;nk++){appendMobRow(list[nk],nk);}end=nextEnd;flushHomeTvLogos(!0);};Q.appendChild(moreBtn);}((window.__xuperCurrentLiveChannel&&(("player"===ke.screen&&"live"===ke.playerMode)||("home"===ke.screen&&0===ke.tab)))?window.__xuperCurrentLiveChannel:z[ke.channel])&&W&&(W.textContent=((window.__xuperCurrentLiveChannel&&(("player"===ke.screen&&"live"===ke.playerMode)||("home"===ke.screen&&0===ke.tab)))?window.__xuperCurrentLiveChannel:z[ke.channel]).name),wt(),flushHomeTvLogos(!hadRows||(Date.now()-__lastNavInputTs)>=150);if(window.XePlayerSources&&window.XePlayerSources.setActiveCategory)window.XePlayerSources.setActiveCategory(rt);}}function wt(){if(Me.length){var e=Me.filter(function(e){return e._channel===ke.channel})[0];if(e){if(isMobileViewport()){var mt=e.offsetTop-40;if(mt>=0&&Q)Q.scrollTop=mt;return;}var rowStep=xeIsTvOrPc()?94:120,rowH=xeIsTvOrPc()?88:100.5;var t=rowStep*Me.indexOf(e),i=Math.max(0,Q.scrollHeight-Q.clientHeight),a=Q.scrollTop;t<a&&(a=t),t+rowH>a+Q.clientHeight&&(a=t+rowH-Q.clientHeight),Q.scrollTop=Math.max(0,Math.min(i,a))}}}function St(e,t){e<0&&(e=0),e>z.length-1&&(e=z.length-1),ke.channel=e;z[e]&&(window.__xuperCurrentLiveChannel=z[e]);ke.browseChannel=null;for(var i=0;i<Me.length;i++)Me[i].classList.toggle("is-current",xeIsCurrentPlayingLiveChannel(z[Me[i]._channel],Me[i]._channel));z[e]&&W&&(W.textContent=z[e].name),wt(),xeSyncLiveFavBtn();if("player"===ke.screen){window.__xeSwitchingChannel=!0;setTimeout(function(){window.__xeSwitchingChannel=!1;},1500);if(isPlayerMaximized()&&isMobileViewport()&&window.XeExoPlayer&&window.XeExoPlayer.setLandscapeMode){try{window.XeExoPlayer.setLandscapeMode(!0);}catch(_){}}!function(){if(!se)return;bn()}(),"live"===ke.playerMode&&yn(z[e],!!t);}else{"home"===ke.screen&&0===ke.tab&&mt(z[e],!!t);}setTimeout(function(){window.__xeApplyBoostNow&&window.__xeApplyBoostNow();},80);}function xt(){vt=!1;}function _t(){vt=!1;}function Lt(){for(var e=r("da-presets-list"),t=r("da-installed-list"),i=it(),a={},l=0;l<i.length;l++)a[i[l].url]=!0;if(e){o(e);for(var s=0;s<tt.length;s++)(function(t){var i=n("div","da-preset-item"),r=n("div","da-preset-info");r.appendChild(n("div","da-preset-name",t.name)),r.appendChild(n("div","da-preset-desc",t.desc)),i.appendChild(r);var o=!!a[t.url],l=n("button","da-preset-btn focusable"+(o?" is-installed":""),o?"✔ Instalado":"+ Instalar");l._activate=function(){o||(l.textContent="Instalando…",kt(t,function(e,t){e?(l.textContent="Error",setTimeout(function(){l.textContent="+ Instalar"},2e3)):(Lt(),rt&&rt.isAddon&&yt())}))},i.appendChild(l),e.appendChild(i)})(tt[s])}if(t)if(o(t),i.length)for(var d=0;d<i.length;d++)(function(e,a){var r=n("div","da-installed-item"),o=n("div","da-installed-info"),l=n("div","da-preset-name",e.name),s=n("div","da-preset-desc",(e.count?e.count+" canales • ":"")+e.url);o.appendChild(l),o.appendChild(s),r.appendChild(o);var d=n("button","da-del-btn focusable","Eliminar");d._activate=function(){i.splice(a,1),at(i),Lt(),rt&&rt.isAddon&&yt()},r.appendChild(d),t.appendChild(r)})(i[d],d);else t.appendChild(n("div","da-installed-empty","No hay addons personalizados instalados aún. Instala una lista recomendada arriba o escribe una URL."));var c=r("da-btn-add-custom");c&&(c._activate=function(){var e=r("da-custom-url"),t=e?(e.value||"").trim():"";t&&/^https?:\/\//i.test(t)?(c.textContent="Descargando…",kt({id:"custom_"+Date.now(),name:"Lista Personalizada",url:t},function(t,i){c.textContent="Agregar",t?alert("No se pudo cargar la lista M3U: "+t):(e&&(e.value=""),Lt(),rt&&rt.isAddon&&yt())})):alert("Por favor introduce una URL válida (http:// o https://)")});var p=r("da-btn-exit");p&&(p._activate=function(){_t()})}function kt(e,t){D("fetchM3u",{url:e.url},function(i,a){if(!i&&a&&a.channels&&a.channels.length){for(var n=it(),r=!1,o=0;o<n.length;o++)if(n[o].url===e.url){n[o].count=a.channels.length,r=!0;break}r||n.push({id:e.id||"addon_"+Date.now(),name:e.name||"Lista M3U",url:e.url,count:a.channels.length}),at(n),t&&t(null,a.channels.length)}else t&&t(i||"No se encontraron canales en la lista")})}var It={bigW:831,bigH:534,bigY:38.5,smallW:413,smallH:222,smallY:578.5,bigX:[192,1029],smallX:[192,609,1028,1446]};function Tt(e,t,i,a,r,o){o=o||{};var s=n("div","bento focusable");s._isBento=!0;if(o.pageEl)s._pageEl=o.pageEl;l(s,t,i,a,r);var d=e?(o.highRes?(e.landscape||e.backdrop||e.poster):(e.poster||e.landscape)):"";if(d){var c=n("img","bento-img");if(o.highRes&&e&&e.poster&&e.poster!==d)c._fallbackSrc=e.poster;enqueueCatalogImg(c,d,!0);s.appendChild(c);}s.appendChild(n("div","bento-shade"));s.appendChild(n("div","bento-title",e?e.title||e.name||"":""));if(o.badge)s.appendChild(n("div","bento-badge",o.badge));s._item=e;if(e){s._activate=function(){At(e)}};return s;}function Et(e,t,i,a){var r=n("div","bento-dots");l(r,e,t,21+40*Math.max(0,i-1),11);for(var o=0;o<i;o++)r.appendChild(n("span","bento-dot"+(o===a?" is-active":"")));return r}function Mt(e, t, i) {
  i = i || {};
  var a = t.length ? t : u;
  if (a.length) {
    var bigCards = [], smallCards = [], n;
    var heroWrap = document.createElement("div");
    heroWrap.className = "mobile-bento-rail-wrap";
    var heroRail = document.createElement("div");
    heroRail.className = "mobile-bento-rail";
    for (n = 0; n < 2; n++) {
      var bc = Tt(a[n % a.length], It.bigX[n], It.bigY, It.bigW, It.bigH, {shade: !1 !== i.shade, title: i.titles, pageEl: e, highRes: !0});
      heroRail.appendChild(bc);
      bigCards.push(bc);
    }
    for (n = 0; n < 4; n++) {
      var sc = Tt(a[(n + 2) % a.length], It.smallX[n], It.smallY, It.smallW, It.smallH, {pageEl: e, highRes: !0});
      heroRail.appendChild(sc);
      smallCards.push(sc);
    }
    heroWrap.appendChild(heroRail);
    e._bentoBigCards = bigCards;
    e._bentoSmallCards = smallCards;
    e._firstFocus = bigCards[0] || smallCards[0] || null;
    if (i.dots) {
      var dotsEl = Et(848, 535.5, i.dots, 0);
      heroWrap.appendChild(dotsEl);
      heroRail.addEventListener("scroll", function() {
        var cw = heroRail.clientWidth || 1;
        var actIdx = Math.round(heroRail.scrollLeft / cw) % i.dots;
        var dotNodes = dotsEl.querySelectorAll(".bento-dot");
        for (var di = 0; di < dotNodes.length; di++) {
          dotNodes[di].classList.toggle("is-active", di === actIdx);
        }
      }, { passive: true });
    }
    e.appendChild(heroWrap);

    if (bigCards[0]) {
      bigCards[0]._onMove = function(dir) {
        if ("down" === dir) { if (smallCards[0]) { Fe(smallCards[0]); return true; } }
        if ("left" === dir) { if (Ee[ke.tab]) { Fe(Ee[ke.tab]); return true; } }
        if ("right" === dir) { if (bigCards[1]) { Fe(bigCards[1]); return true; } }
        if ("up" === dir) {
          var topN = document.querySelector("#home-notify .notify-item.search") || document.querySelector("#home-notify .focusable");
          if (topN) { Fe(topN); return true; }
          return true;
        }
        return false;
      };
    }
    if (bigCards[1]) {
      bigCards[1]._onMove = function(dir) {
        if ("down" === dir) { if (smallCards[2]) { Fe(smallCards[2]); return true; } }
        if ("left" === dir) { if (bigCards[0]) { Fe(bigCards[0]); return true; } }
        if ("right" === dir) return true;
        if ("up" === dir) {
          var topN = document.querySelector("#home-notify .notify-item.search") || document.querySelector("#home-notify .focusable");
          if (topN) { Fe(topN); return true; }
          return true;
        }
        return false;
      };
    }
    for (var sIdx = 0; sIdx < smallCards.length; sIdx++) {
      (function(idx) {
        smallCards[idx]._onMove = function(dir) {
          if ("left" === dir) {
            if (idx > 0 && smallCards[idx - 1]) { Fe(smallCards[idx - 1]); return true; }
            if (Ee[ke.tab]) { Fe(Ee[ke.tab]); return true; }
            return true;
          }
          if ("right" === dir) {
            if (idx < smallCards.length - 1 && smallCards[idx + 1]) { Fe(smallCards[idx + 1]); return true; }
            return true;
          }
          if ("up" === dir) {
            var targetBig = idx < 2 ? bigCards[0] : bigCards[1];
            if (targetBig) { Fe(targetBig); return true; }
            return true;
          }
          if ("down" === dir) {
            if (e._rowCards && e._rowCards[0] && e._rowCards[0].length) {
              var targetCol = Math.min(idx * 2, e._rowCards[0].length - 1);
              Fe(e._rowCards[0][targetCol]);
              return true;
            }
            return false;
          }
          return false;
        };
      })(sIdx);
    }
  }
}var __dailyRotationOffset=0;
function getDailySeed(saltStr){
  var d=new Date();
  var dayNum=d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()+__dailyRotationOffset;
  var h=(dayNum^2166136261)>>>0;
  var s=String(saltStr||"default")+"_"+String(dayNum);
  for(var i=0;i<s.length;i++){
    h^=s.charCodeAt(i);
    h=((h*16777619)%4294967296)>>>0;
  }
  return(h>>>0)||1;
}
function dailyRotatePool(list,saltStr){
  if(!list||list.length<=1)return list?list.slice():[];
  var seed=getDailySeed(saltStr);
  function nextRand(){
    seed=(seed*1664525+1013904223)%4294967296;
    return seed/4294967296;
  }
  var withHero=[],rest=[];
  for(var i=0;i<list.length;i++){
    var it=list[i];
    if(!it)continue;
    if(!xeAdultEnabled()&&isAdultVodItem(it))continue;
    var hasLand=it.landscape&&0===String(it.landscape).indexOf("http")&&it.landscape!==it.poster;
    var hasPost=it.poster&&0===String(it.poster).indexOf("http");
    var isTrailer=/tr[aá]iler/i.test(it.title||"");
    if(hasLand&&hasPost&&!isTrailer)withHero.push(it);
    else rest.push(it);
  }
  for(var j=withHero.length-1;j>0;j--){
    var k=Math.floor(nextRand()*(j+1));
    var tmp=withHero[j];withHero[j]=withHero[k];withHero[k]=tmp;
  }
  for(var m=rest.length-1;m>0;m--){
    var nIdx=Math.floor(nextRand()*(m+1));
    var tmp2=rest[m];rest[m]=rest[nIdx];rest[nIdx]=tmp2;
  }
  return withHero.concat(rest);
}
function qt(e){
  var t,i=[];
  if(e){
    for(t=0;t<u.length;t++){
      var it=u[t];
      if(!it)continue;
      var _isAd=isAdultVodItem(it);
      if(!xeAdultEnabled()&&_isAd)continue;
      if("adult"!==e&&"adultos"!==e&&_isAd)continue;
      var cats=c(it.category||"").split(",");
      if(-1!==cats.indexOf(e)){
        i.push(it);
      }
    }
    if(!i.length){
      for(t=0;t<u.length;t++){
        var it2=u[t];
        if(!it2)continue;
        var _isAd2=isAdultVodItem(it2);
        if(!xeAdultEnabled()&&_isAd2)continue;
        if("adult"!==e&&"adultos"!==e&&_isAd2)continue;
        if(it2.kind&&-1!==c(it2.kind).indexOf(e))i.push(it2);
      }
    }
    if(i.length>1){
      i.sort(function(x,y){
        var ox=(x._catOrder&&void 0!==x._catOrder[e])?x._catOrder[e]:999999;
        var oy=(y._catOrder&&void 0!==y._catOrder[e])?y._catOrder[e]:999999;
        return ox-oy;
      });
    }
  }
  var base=i.length?i:u;
  var withHero=[],rest=[];
  for(var idx=0;idx<base.length;idx++){
    var item=base[idx];
    if(!item)continue;
    var _isAd3=isAdultVodItem(item);
    if(!xeAdultEnabled()&&_isAd3)continue;
    if("adult"!==e&&"adultos"!==e&&_isAd3)continue;
    var hasLand=item.landscape&&0===String(item.landscape).indexOf("http")&&item.landscape!==item.poster;
    var hasPost=item.poster&&0===String(item.poster).indexOf("http");
    var isTrailer=/tr[aá]iler/i.test(item.title||"");
    if(hasLand&&hasPost&&!isTrailer)withHero.push(item);
    else rest.push(item);
  }
  var heroPoolSize=Math.min(withHero.length,24);
  var rotatedHero=heroPoolSize>1?dailyRotatePool(withHero.slice(0,heroPoolSize),"cat_"+(e||"all")):withHero.slice(0,heroPoolSize);
  return rotatedHero.concat(withHero.slice(heroPoolSize),rest);
}function xeOtHome(e,t,ck,title){var n=t.slice(6),rows=xeShelfRows(ck,12);if(rows.length>=2)return Ot(e,rows[0].items,860,title,rows);n.length&&Ot(e,n,860,title)}
function Ot(e, t, i, a, ov) {
  if (t && t.length) {
    if (e._otBatchTimer) { clearTimeout(e._otBatchTimer); e._otBatchTimer = null; }
    var startY = i || 860;
    var subRows = [];
    var rowSize = 20;
    var rowTitles;
    if (ov && ov.length) {
      // filas con el nombre que les pone el portal (Netflix, HBO Max, Familia…)
      rowTitles = [];
      for (var oi = 0; oi < ov.length; oi++) {
        subRows.push(ov[oi].items.slice(0, rowSize));
        rowTitles.push(ov[oi].title);
      }
    } else {
      for (var rIdx = 0; rIdx < t.length && subRows.length < 5; rIdx += rowSize) {
        subRows.push(t.slice(rIdx, rIdx + rowSize));
      }
      rowTitles = [
        a || "Recomendaciones de hoy",
        "Más recomendados",
        "Otras recomendaciones",
        "Selección para descubrir",
        "Más títulos para descubrir"
      ];
    }
    var rowCards = new Array(subRows.length);
    var builtRows = new Array(subRows.length);
    e._rowCards = rowCards;
    var pitch = xeShelfPitch();
    var spacer = n("div", "explore-spacer");
    spacer.style.position = "absolute";
    spacer.style.top = (startY + subRows.length * pitch) + "px";
    spacer.style.height = "160px";
    spacer.style.width = "100%";

    function buildRow(r) {
      if (r < 0 || r >= subRows.length || builtRows[r]) return;
      builtRows[r] = true;
      var rowTopVal = startY + r * pitch;
      var sec = n("div", "carousel-section");
      sec.style.position = "absolute";
      sec.style.left = "0px";
      sec.style.top = rowTopVal + "px";
      var heading = n("div", "carousel-title");
      heading.appendChild(n("span", "ct-text", rowTitles[r] || "Más contenidos"));
      var moreBtn = n("button", "ct-more-btn", "•••");
      moreBtn.type = "button";
      moreBtn.setAttribute("aria-label", "Ver más");
      moreBtn.onclick = function(ev) { ev && ev.stopPropagation && ev.stopPropagation(); openFilterScreen(); };
      heading.appendChild(moreBtn);
      sec.appendChild(heading);
      var track = n("div", "carousel-track scrollable");
      var thisRow = [];
      rowCards[r] = thisRow;
      for (var d = 0; d < subRows[r].length; d++) {
        var card = et(subRows[r][d], 0, 0, 230, 335, {gold: true, priorityImg: (r === 0 && d < 6)});
        card.classList.add("carousel-item");
        card._rowIdx = r;
        card._colIdx = d;
        card._trackEl = track;
        card._pageEl = e;
        card._rowTop = rowTopVal;
        thisRow.push(card);
        (function(c, rI, cI) {
          c._onMove = function(dir) {
            if ("left" === dir) {
              if (cI > 0 && rowCards[rI][cI - 1]) { Fe(rowCards[rI][cI - 1]); return true; }
              if (Ee[ke.tab]) { Fe(Ee[ke.tab]); return true; }
              return true;
            }
            if ("right" === dir) {
              if (cI < rowCards[rI].length - 1 && rowCards[rI][cI + 1]) { Fe(rowCards[rI][cI + 1]); return true; }
              return true;
            }
            if ("up" === dir) {
              if (rI > 0) {
                buildRow(rI - 1);
                if (rowCards[rI - 1] && rowCards[rI - 1].length) {
                  var upCard = rowCards[rI - 1][Math.min(cI, rowCards[rI - 1].length - 1)];
                  if (upCard) { Fe(upCard); return true; }
                }
              }
              if (e._bentoSmallCards && e._bentoSmallCards.length) {
                var bIdx = Math.min(Math.floor(cI / 2), e._bentoSmallCards.length - 1);
                Fe(e._bentoSmallCards[bIdx]);
                return true;
              }
              return false;
            }
            if ("down" === dir) {
              if (rI < subRows.length - 1) {
                buildRow(rI + 1);
                if (rI + 2 < subRows.length) buildRow(rI + 2);
                if (rowCards[rI + 1] && rowCards[rI + 1].length) {
                  var dnCard = rowCards[rI + 1][Math.min(cI, rowCards[rI + 1].length - 1)];
                  if (dnCard) { Fe(dnCard); return true; }
                }
              }
              return true;
            }
            return false;
          };
        })(card, r, d);
        track.appendChild(card);
      }
      sec.appendChild(track);
      e.insertBefore(sec, spacer);
    }

    e.appendChild(spacer);
    var syncLimit = xeIsTvOrPc() ? Math.min(3, subRows.length) : subRows.length;
    for (var r0 = 0; r0 < syncLimit; r0++) buildRow(r0);
    if (syncLimit < subRows.length) {
      var nextBatchR = syncLimit;
      var pumpRows = function() {
        e._otBatchTimer = null;
        if (!e.isConnected) return;
        while (nextBatchR < subRows.length && builtRows[nextBatchR]) nextBatchR++;
        if (nextBatchR >= subRows.length) return;
        buildRow(nextBatchR++);
        if (nextBatchR < subRows.length) e._otBatchTimer = setTimeout(pumpRows, 35);
      };
      e._otBatchTimer = setTimeout(pumpRows, 35);
    }
  }
}function At(e){if(e&&String(e.id).indexOf("okru:")===0&&!(e._web==="okru"&&e.streamUrl)&&window.XeWebSearch&&window.XeWebSearch.reopen){window.XeWebSearch.reopen(e,xeWebSearchHost());return;}if(ke.detail=e,ke.detailReturn={screen:ke.screen,focus:ke.focus},ke.detailRange=0,ke.detailSeason=0,ke.detailEpisode=null,e.seasons&&e.seasons.length)for(var t=0;t<e.seasons.length;t++)if(e.seasons[t].id===e.id){ke.detailSeason=t;break}e.episodes&&e.episodes.length&&(ke.detailEpisode=e.episodes[0]),va(),ua(e),ga(e),Pt(e),ze("detail"),se||Xa(),ke.playerMode="vod",ke.playerItem=e,ke.playerEpisode=ke.detailEpisode,se&&se.classList.add("is-vod");var i=r("screen-player");i&&(i.classList.add("is-mini"),i.classList.add("is-active")),bn(),fi();var a=K?K.querySelector(".focusable"):null;a&&Fe(a),e._detailsLoaded?fn(e,ke.detailEpisode):(cn("Preparando la reproducción…"),H(e,function(e){cn("");e&&"detail"===ke.screen&&ke.detail===e&&fn(e,ke.detailEpisode)}))}function Dt(){var e=r("screen-detail");if(e){var t=!e.classList.contains("is-synopsis-open");e.classList.toggle("is-synopsis-open",t);var i=document.querySelector(".detail-more");if(i){i.textContent=t?"Menos":"Más";i.setAttribute("aria-expanded",t?"true":"false");Fe(i);}}}function syncDetailFavoriteState(targetItem){var fav=toggleXuperFavorite(targetItem);var topAct=r("detail-top-actions");if(topAct){var fb=topAct.querySelector('.detail-top-btn[data-kind="favorite"]');if(fb)fb.classList.toggle("is-selected",fav);}if(K){for(var b=0;b<K.children.length;b++){if("favorite"===K.children[b]._kind){K.children[b].classList.toggle("is-selected",fav);var sp=K.children[b].querySelector("span");if(sp)sp.textContent=fav?"En favoritos":"Favorito";}}}cn("");showPlayerToast(fav?"⭐ Añadido a favoritos":"Eliminado de favoritos");return fav;}
function showResumePrompt(item,episode,onChoice,allowPrompt){var requestedEpisode=episode;if(!allowPrompt){onChoice(0,requestedEpisode);return;}var hist=null,list=getXuperHistory(),id=String(item&&item.id||"");for(var hi=0;hi<list.length;hi++){if(String(list[hi].id)===id){hist=list[hi];break;}}var pos=hist&&Number(hist.position)||0;if(hist&&hist.episodeId&&item&&item.episodes){for(var he=0;he<item.episodes.length;he++){if(String(item.episodes[he].id)===String(hist.episodeId)){episode=item.episodes[he];break;}}}if(!(pos>15)){onChoice(0,requestedEpisode);return;}var old=document.getElementById("xuper-resume-dialog");if(old&&old.parentNode)old.parentNode.removeChild(old);var overlay=n("div","xuper-resume-overlay"),box=n("div","xuper-resume-dialog"),title=n("div","xuper-resume-title","¿Querés reanudar la reproducción?"),desc=n("div","xuper-resume-text","Este contenido quedó en "+formatTimeProgress(pos)+".");overlay.id="xuper-resume-dialog";box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");box.setAttribute("aria-labelledby","xuper-resume-title");title.id="xuper-resume-title";box.appendChild(title);box.appendChild(desc);var actions=n("div","xuper-resume-actions"),resume=n("button","xuper-resume-btn xuper-resume-primary focusable","Reanudar"),restart=n("button","xuper-resume-btn focusable","Desde el principio");resume.type=restart.type="button";function finish(value){if(overlay.parentNode)overlay.parentNode.removeChild(overlay);onChoice(value,value>0?episode:requestedEpisode);}resume._activate=function(){finish(pos);};restart._activate=function(){finish(0);};resume.onclick=resume._activate;restart.onclick=restart._activate;resume._onMove=function(d){if("right"===d)Fe(restart);return!0;};restart._onMove=function(d){if("left"===d)Fe(resume);return!0;};actions.appendChild(resume);actions.appendChild(restart);box.appendChild(actions);overlay.appendChild(box);overlay._opener=ke.focus;document.body.appendChild(overlay);setTimeout(function(){if(overlay.parentNode)Fe(resume);},0);}
/* Diálogo de reanudar: Atrás lo cierra sin reproducir y devuelve el foco a quien lo abrió. */
function xeCloseResumePrompt(){var ov=document.getElementById("xuper-resume-dialog");if(!ov)return!1;var op=ov._opener;if(ov.parentNode)ov.parentNode.removeChild(ov);if(op&&op.isConnected&&Ne(op))Fe(op);return!0;}/* Reconstruye la ficha sin perder el foco: al llegar los datos completos los botones se
   rehacían y el foco quedaba en el botón viejo (fuera de pantalla), sin nada resaltado. */
/* TV: la columna de info (título, datos, sinopsis) tiene alto libre y los botones
   posición fija; con títulos de 2-3 líneas se metía debajo de los botones. Se ajusta
   en pasos: menos separación, título más chico y, si hace falta, escala general. */
function xeFitDetailLeft(){
  if(!xeIsTvOrPc())return;
  var sc=r("screen-detail"),L=sc&&sc.querySelector(".detail-left"),B=r("detail-buttons");
  if(!L||!B||L.offsetParent!==B.offsetParent)return;
  L.classList.remove("xe-fit-1","xe-fit-2");L.style.transform="";L.style.transformOrigin="";
  var avail=B.offsetTop-L.offsetTop-14;if(avail<=0)return;
  if(L.scrollHeight<=avail)return;
  L.classList.add("xe-fit-1");if(L.scrollHeight<=avail)return;
  L.classList.add("xe-fit-2");var need=L.scrollHeight;if(need<=avail)return;
  L.style.transformOrigin="top left";L.style.transform="scale("+Math.max(.62,avail/need).toFixed(3)+")";
}
function xeFitDetailLeftSoon(){xeFitDetailLeft();setTimeout(xeFitDetailLeft,60);setTimeout(xeFitDetailLeft,500);}
try{window.addEventListener("resize",function(){setTimeout(xeFitDetailLeft,120);});if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){xeFitDetailLeft();});}catch(_){}
function xePtKeepFocus(e){var prev=ke.focus,kind=prev&&void 0!==prev._kind?prev._kind:null,inK=!!(prev&&K&&K.contains(prev)),inJ=!!(prev&&J&&(prev===J||J.contains(prev)));Pt(e);if(!prev||(prev.isConnected&&document.contains(prev)))return;var t=null;if((inK||null!==kind)&&K){for(var ci=0;ci<K.children.length;ci++)if(K.children[ci]._kind===kind){t=K.children[ci];break;}t=t||K.children[0];}else if(inJ)t=J;t=t||(K&&K.children[0])||J;t&&Fe(t);}
function Pt(e){var __xeR=__xePt(e);xeFitDetailLeftSoon();return __xeR;}
function __xePt(e){G=r("detail-left"),J=r("detail-player"),K=r("detail-buttons"),Y=r("detail-bottom");var mobileBar=r("detail-mobile-bar"),oldResume=mobileBar&&mobileBar.querySelector(".detail-btn.is-resume");oldResume&&oldResume.parentNode.removeChild(oldResume);var savedRelated=Y&&Y._relatedId===String(e.id)&&Y.querySelector(".detail-grid");Y._relatedId=String(e.id);Ft(),o(G),o(K),o(Y);var resKeyNow=getVodResolutionKey(),resLblNow=("auto"===resKeyNow)?"Resolución":("Res. "+resKeyNow+"p"),resShortNow=("auto"===resKeyNow)?"Resolución":(resKeyNow+"p"),topAct=r("detail-top-actions");if(topAct){o(topAct);var topDefs=[{icon:"icon_detail_fullscreen.png",label:"Maximizar",kind:"fullscreen"},{icon:"icon_detail_subtitle_audio.png",label:"Idioma",kind:"language"},{icon:"icon_detail_quality.png",label:resShortNow,kind:"quality"},{icon:"icon_detail_favorite.png",label:"Favorito",kind:"favorite",isSelected:isXuperFavorite(e.id)}];for(var ti=0;ti<topDefs.length;ti++)(function(td){var tb=n("button","detail-top-btn focusable"+(td.isSelected?" is-selected":""));tb.type="button";tb.setAttribute("data-kind",td.kind);tb.setAttribute("aria-label",td.label);var ic;if("fullscreen"===td.kind){ic=n("span","detail-top-icon");ic.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 4h6v2H6v4H4V4zm10 0h6v6h-2V6h-4V4zM4 14h2v4h4v2H4v-6zm14 0h2v6h-6v-2h4v-4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';}else{ic=n("img");ic.src="media/ui/vod/"+td.icon;ic.alt="";}tb.appendChild(ic);tb.appendChild(n("span",null,td.label));tb._activate=function(){if("fullscreen"===td.kind){enterPlayerMaximize(!1,!0);}else if("language"===td.kind){Ba(e,"language");}else if("quality"===td.kind){Ba(e,"quality");}else if("favorite"===td.kind){syncDetailFavoriteState(e);}};topAct.appendChild(tb);})(topDefs[ti]);}var t,i=n("div","detail-titlewrap");if(i.appendChild(n("div","detail-title",xeSeasonTitle(e,ke.detailSeason))),i.appendChild(n("div","detail-score",e.score)),G.appendChild(i),e.country||e.releaseDate||e.tagline){var a=[];e.country&&a.push(e.country),e.releaseDate&&a.push(e.releaseDate),e.tagline&&a.push(e.tagline),t=a.join(" | ")}else{var s=[];e.year&&"—"!==e.year&&s.push(e.year),e.duration&&"—"!==e.duration&&s.push(e.duration),s.push("HD"),t=s.join("  ·  ")}if(G.appendChild(n("div","detail-meta",t)),I(e)){var d=0,c=/S(\d+)/i.exec(e.alias||"")||/T(\d+)/i.exec(e.title||"");if(c&&(d=parseInt(c[1],10)||0),!d&&e.seasons&&e.seasons.length){var p=e.seasons[ke.detailSeason]||e.seasons[0];d=p&&p.number||1}d||(d=1);var f=e.updateCount||e.volumeCount||(e.episodes?e.episodes.length:0);f&&G.appendChild(n("div","detail-update","T"+d+" - E"+f))}var v=n("div","detail-genres");v.appendChild(n("span","label","Género : "));for(var h=0;h<e.genres.length;h++){var m=n("div","chip focusable",e.genres[h]);m._activate=function(){},v.appendChild(m)}G.appendChild(v);var g=n("div","detail-row");g.appendChild(document.createTextNode("Director : "));var y=n("span","val focusable",e.director);y._activate=function(){},g.appendChild(y),G.appendChild(g);var b=n("div","detail-row");b.appendChild(document.createTextNode("Actors : "));var C=n("span","val focusable",e.actors);C._activate=function(){},b.appendChild(C),G.appendChild(b);var w=n("div","detail-synopsis");w.appendChild(n("span","label","Sinopsis : ")),w.appendChild(n("div","text",e.synopsis));var S=n("div","detail-more focusable","Más");S.setAttribute("role","button");S.setAttribute("aria-expanded","false");S._activate=Dt;S._onMove=function(dir){if("down"===dir){var sd=r("screen-detail");if(sd&&sd.classList.contains("is-synopsis-open")&&typeof Ft==="function")Ft();if(K&&K.children.length){Fe(K.children[0]);return!0;}return!0;}if("right"===dir){if(J&&Ne(J)){Fe(J);return!0;}return!0;}if("up"===dir){var sdUp=r("screen-detail");if(sdUp&&sdUp.classList.contains("is-synopsis-open")&&typeof Ft==="function")Ft();var upList=[C,y];for(var ui=0;ui<upList.length;ui++){if(upList[ui]&&Ne(upList[ui])){Fe(upList[ui]);return!0;}}var chEl=G?G.querySelector(".chip.focusable"):null;if(chEl&&Ne(chEl)){Fe(chEl);return!0;}var tb=r("detail-touch-back");if(tb&&Ne(tb)){Fe(tb);return!0;}return!0;}return"left"===dir;};w.appendChild(S),G.appendChild(w),o(J),J.classList.add("focusable"),J._activate=function(){if(typeof xeIsVodPlayingOrLoading==="function"&&xeIsVodPlayingOrLoading(e,ke.detailEpisode,!1)){enterPlayerMaximize(!1,!0);return;}window.__xuperResumeEligible=false;window.__resumeStartTime=0;window.__simulatedCurrentTime=0;vn(e,ke.detailEpisode);},J._onMove=function(dir){if("left"===dir){if(S&&Ne(S)){Fe(S);return!0;}if(C&&Ne(C)){Fe(C);return!0;}if(y&&Ne(y)){Fe(y);return!0;}return!0;}if("down"===dir){if(K&&K.children.length){var dIdx=Math.min(3,K.children.length-1);Fe(K.children[dIdx]);return!0;}return!0;}if("up"===dir){var tBtn=r("detail-top-actions")?r("detail-top-actions").querySelector(".focusable"):null;if(tBtn&&Ne(tBtn)){Fe(tBtn);return!0;}return!0;}return"right"===dir;};var histItem=null,hList=getXuperHistory();for(var h=0;h<hList.length;h++){if(String(hList[h].id)===String(e.id)){histItem=hList[h];break;}}var x=[];x.push({icon:"icon_detail_fullscreen.png",label:"Pantalla completa",kind:"fullscreen",mobMoved:!0});x.push({icon:"icon_detail_subtitle_audio.png",label:"Idioma",kind:"language",mobMoved:!0});x.push({icon:"icon_detail_quality.png",label:resLblNow,kind:"quality",mobMoved:!0});x.push({icon:"icon_detail_favorite.png",label:isXuperFavorite(e.id)?"En favoritos":"Favorito",kind:"favorite",isSelected:isXuperFavorite(e.id),mobMoved:!0});var hasExtraMobBtns=!1;for(var _=0;_<x.length;_++){if(!x[_].mobMoved&&!(!0===isMobileViewport()&&window.innerHeight>=window.innerWidth&&"resume"===x[_].kind))hasExtraMobBtns=!0;var L=n("div","detail-btn focusable"+("resume"===x[_].kind?" is-resume":"")+(x[_].isSelected?" is-selected":"")+(x[_].mobMoved?" is-mobile-moved":"")),k;if("fullscreen"===x[_].kind){k=n("span","detail-btn-icon");k.innerHTML=xeIsTvOrPc()?'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 4h6v2H6v4H4V4zm10 0h6v6h-2V6h-4V4zM4 14h2v4h4v2H4v-6zm14 0h2v6h-6v-2h4v-4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';}else{k=n("img");k.src="media/ui/vod/"+x[_].icon;k.alt="";}L.appendChild(k);L.appendChild(n("span",null,x[_].label));L._kind=x[_].kind;L._btnData=x[_];L._activate=(function(btnInfo,targetItem){return function(){if("resume"===btnInfo.kind){if(btnInfo.episodeId&&targetItem.episodes){for(var epIdx=0;epIdx<targetItem.episodes.length;epIdx++){if(String(targetItem.episodes[epIdx].id)===String(btnInfo.episodeId)){ke.detailEpisode=targetItem.episodes[epIdx];break;}}}window.__resumeStartTime=btnInfo.position||0;window.__simulatedCurrentTime=btnInfo.position||0;vn(targetItem,ke.detailEpisode);exitPlayerToMenu();}else if("fullscreen"===btnInfo.kind){enterPlayerMaximize(!1,!0);}else if("language"===btnInfo.kind){Ba(targetItem,"language");}else if("quality"===btnInfo.kind){Ba(targetItem,"quality");}else if("favorite"===btnInfo.kind){syncDetailFavoriteState(targetItem);}};})(x[_],e);L._onMove=(function(idx,isSeries){return function(dir){if("right"===dir){if(K&&idx<K.children.length-1){Fe(K.children[idx+1]);return!0;}return!0;}if("left"===dir){if(K&&idx>0){Fe(K.children[idx-1]);return!0;}return!0;}if("down"===dir){if(isSeries){var s=Y?Y.querySelector(".detail-season"):null;if(s){Fe(s);return!0;}var ep=Y?Y.querySelector(".detail-episode"):null;if(ep){Fe(ep);return!0;}}var c=Y?Y.querySelector(".cell .poster"):null;if(c){Fe(c);return!0;}return!0;}if("up"===dir){var sdOpen=r("screen-detail")&&r("screen-detail").classList.contains("is-synopsis-open");if((idx<3||sdOpen)&&S&&Ne(S)){Fe(S);return!0;}if(J&&Ne(J)){Fe(J);return!0;}if(S&&Ne(S)){Fe(S);return!0;}return!0;}return!1;};})(_,I(e));if("resume"===x[_].kind&&isMobileViewport()&&window.innerHeight>=window.innerWidth&&mobileBar){L.classList.add("is-portrait-resume");var backBtn=r("detail-touch-back");if(backBtn&&backBtn.parentNode===mobileBar){mobileBar.insertBefore(L,backBtn.nextSibling);}else{mobileBar.insertBefore(L,topAct||null);}}else{K.appendChild(L);}}K.classList.toggle("is-empty-mobile",!hasExtraMobBtns);!function(e){var t=I(e)&&e.episodes?e.episodes:[],i=t.length>0,a=Nt(t.length);ke.detailRange>=a.length&&(ke.detailRange=0);var _xeCompactSeries=I(e)&&xeIsTvOrPc();if(I(e)){var r=n("div","detail-season focusable");l(r,80,_xeCompactSeries?(i?4:8):42,280,_xeCompactSeries?(i?46:48):53),r.appendChild(n("span","season-text",function(e){var t=0;if(e.seasons&&e.seasons.length>0){var i=e.seasons[ke.detailSeason]||e.seasons[0];t=i&&i.number?i.number:ke.detailSeason+1}if(!t){var a=/S(\d+)/i.exec(e.alias||"")||/T(\d+)/i.exec(e.title||"");a&&(t=parseInt(a[1],10)||0)}return"Temporada "+(t||1)}(e)));var o=n("img","season-arrow");o.src="media/ui/vod/ic_down_icon.png",o.alt="▼",r.appendChild(o),r._onMove=function(dir){if("up"===dir){if(K&&K.children.length){Fe(K.children[0]);return!0}}if("down"===dir){var ep=Y?Y.querySelector(".detail-episode"):null;if(ep){Fe(ep);return!0}var c=Y?Y.querySelector(".cell .poster"):null;if(c){Fe(c);return!0}return!0}if("right"===dir){var rng=Y?Y.querySelector(".detail-range"):null;if(rng){Fe(rng);return!0}var ep2=Y?Y.querySelector(".detail-episode"):null;if(ep2){Fe(ep2);return!0}}return!1},r._activate=function(){!e.seasons||e.seasons.length<2||function(e,t){if(Ut)return void Ft();if(!t.seasons||t.seasons.length<2)return;var i=e.querySelector(".season-arrow");i&&i.classList.add("is-open");Ut=n("div","season-popup");var bd=n("div","season-popup-backdrop");bd.onclick=function(ev){ev.stopPropagation();Ft();};Ut._backdrop=bd;for(var a=0;a<t.seasons.length;a++)(function(sIdx){var siObj=t.seasons[sIdx],item=n("div","season-popup-item focusable"+(sIdx===ke.detailSeason?" is-selected":"")),r="Temporada "+(siObj.number||sIdx+1);item.appendChild(n("span","season-item-text",r));var o=n("img","season-item-check");o.src="media/ui/vod/icon_nation_selected.png",o.alt="",item.appendChild(o),item._activate=function(){if(Ft(),ke.detailSeason!==sIdx){var prevSeason=ke.detailSeason,prevEpisode=ke.detailEpisode;ke.detailSeason=sIdx,ke.detailRange=0,ke.detailEpisode=null;var sItem=t.seasons[sIdx];sItem&&sItem.id&&(cn("Cargando temporada…"),D("detail",{contentId:sItem.id},function(err,a){cn("");!err&&a&&!1!==a.returnValue&&xeApplySeasonDetail(t,sItem,a)?ke.detailEpisode=t.episodes[0]||null:(ke.detailSeason=prevSeason,ke.detailEpisode=prevEpisode,cn("No se pudo cargar esa temporada"),setTimeout(function(){cn("")},3e3)),Pt(t),ke.detailEpisode&&fn(t,ke.detailEpisode);var nEl=Y?Y.querySelector(".detail-season"):null;nEl&&Fe(nEl)}))}else{var curEl=Y?Y.querySelector(".detail-season"):null;curEl&&Fe(curEl)}},Ut.appendChild(item)})(a);if(isMobileViewport()){var rect=e.getBoundingClientRect(),popW=Math.max(210,Math.min(280,Math.round(rect.width||220))),popH=Math.min(270,48*t.seasons.length+12),spaceBelow=window.innerHeight-rect.bottom-16,topPos=(spaceBelow<popH&&rect.top>popH+16)?Math.max(12,Math.round(rect.top-popH-6)):Math.round(rect.bottom+6),leftPos=Math.max(12,Math.min(Math.round(rect.left),window.innerWidth-popW-12));Ut.style.position="fixed";Ut.style.left=leftPos+"px";Ut.style.top=topPos+"px";Ut.style.width=popW+"px";Ut.style.maxHeight=popH+"px";Ut.style.zIndex="420";document.body.appendChild(bd);document.body.appendChild(Ut);}else{l(Ut,80,100,280,Math.min(320,54*t.seasons.length));Y.appendChild(bd);Y.appendChild(Ut);}var rFocus=Ut.children[ke.detailSeason]||Ut.children[0];rFocus&&Fe(rFocus)}(r,e)},Y.appendChild(r)}if(i&&t.length>20){var s=n("div","detail-ranges scrollable");l(s,398,_xeCompactSeries?6:51,1522,_xeCompactSeries?42:46);s.style.overflowX="auto";s.style.overflowY="hidden";s.style.whiteSpace="nowrap";for(var d=0;d<a.length;d++)(function(tIdx){var i=n("div","detail-range focusable"+(tIdx===ke.detailRange?" is-selected":""),a[tIdx].start+1+"-"+a[tIdx].end);l(i,160*tIdx,0,150,_xeCompactSeries?42:46);i._rangeIdx=tIdx;i._onFocus=function(){s.scrollLeft=Math.max(0,160*tIdx-480)};i._activate=function(){Rt(tIdx,e)};i._onMove=function(dir){if("left"===dir){if(tIdx>0){var prev=s.children[tIdx-1];if(prev){Fe(prev);return!0}}else{var sn=Y?Y.querySelector(".detail-season"):null;if(sn){Fe(sn);return!0}}return!0}if("right"===dir){if(tIdx<a.length-1){var next=s.children[tIdx+1];if(next){Fe(next);return!0}}return!0}if("up"===dir&&K&&K.children.length){Fe(K.children[0]);return!0}if("down"===dir){var ep=Y?Y.querySelector(".detail-episode"):null;if(ep){Fe(ep);return!0}return!0}return!1};s.appendChild(i)})(d);Y.appendChild(s);setTimeout(function(){s.scrollLeft=Math.max(0,160*ke.detailRange-480)},0)}if(i){var c=a[ke.detailRange]||{start:0,end:t.length},p=n("div","detail-episodes scrollable"),epCount=c.end-c.start;l(p,80,_xeCompactSeries?58:149,1840,_xeCompactSeries?52:65);p.style.overflowX="auto";p.style.overflowY="hidden";p.style.whiteSpace="nowrap";for(var f=c.start;f<c.end;f++)(function(epObj,localIdx,globalIdx){var epEl=n("div","detail-episode focusable"+(ke.detailEpisode&&(ke.detailEpisode.id===epObj.id||ke.detailEpisode===epObj)?" is-playing":""));l(epEl,160*localIdx,0,150,_xeCompactSeries?52:65);var numText=void 0!==epObj.number&&null!==epObj.number?String(epObj.number):String(globalIdx+1);epEl.appendChild(n("span","ep-num",numText));epEl._ep=epObj;epEl._onFocus=function(){p.scrollLeft=Math.max(0,160*localIdx-480),xeDetailEpLabel(e,epObj)};epEl._onMove=function(dir){if("left"===dir){if(localIdx>0){var prev=p.children[localIdx-1];if(prev){Fe(prev);return!0}}else if(ke.detailRange>0){ke.detailRange--;Pt(e);var prevEpisodes=Y?Y.querySelectorAll(".detail-episode"):null;if(prevEpisodes&&prevEpisodes.length){Fe(prevEpisodes[prevEpisodes.length-1])}return!0}return!0}if("right"===dir){if(localIdx<epCount-1){var next=p.children[localIdx+1];if(next){Fe(next);return!0}}else if(ke.detailRange<a.length-1){ke.detailRange++;Pt(e);var nextEpisodes=Y?Y.querySelectorAll(".detail-episode"):null;if(nextEpisodes&&nextEpisodes.length){Fe(nextEpisodes[0])}return!0}return!0}if("up"===dir){var rng=Y?Y.querySelector(".detail-range.is-selected")||Y.querySelector(".detail-range"):null;if(rng){Fe(rng);return!0}var sBtn=Y?Y.querySelector(".detail-season"):null;if(sBtn){Fe(sBtn);return!0}if(K&&K.children.length){Fe(K.children[0]);return!0}return!0}if("down"===dir){var card=Y?Y.querySelector(".cell .poster"):null;if(card){Fe(card);return!0}return!0}return!1};epEl._activate=function(){window.__resumeStartTime=0;window.__simulatedCurrentTime=0;xeDetailEpLabel(e,epObj);vn(e,epObj)};p.appendChild(epEl)})(t[f],f-c.start,f);Y.appendChild(p);setTimeout(function(){p.scrollLeft=0},0)}var hasSeason=I(e);var _xeTvPc=xeIsTvOrPc();var _xeCompact=hasSeason&&_xeTvPc;var v=_xeCompact?(i?120:68):(i?240:(hasSeason?120:(_xeTvPc?14:25))),h=_xeCompact?(i?158:112):(i?290:(hasSeason?170:(_xeTvPc?62:91))),m=n("div","detail-related","Quizás te guste");if(i){var _epName=n("div","detail-ep-name");l(_epName,400,v,1430,36),Y.appendChild(_epName),xeDetailEpLabel(e)}l(m,80,v,300,38),Y.appendChild(m);var g=savedRelated||n("div","detail-grid scrollable"+(_xeCompact?" xe-rel-compact":""));l(g,80,h,1750,_xeCompact?(i?330:372):(i?180:(hasSeason?300:(_xeTvPc?420:380))));var _relW=(_xeCompact&&i)?172:((_xeCompact&&!i)?192:210),_relH=(_xeCompact&&i)?252:((_xeCompact&&!i)?282:308);var relPool=dailyRotatePool(qt(hasSeason?"serie":"pelicula"),"rel_"+String(e.id||e.title||""));var addedRel=0;for(var w=0;!savedRelated&&w<relPool.length&&addedRel<8;w++){var S=relPool[w];if(S&&String(S.id)!==String(e.id)){var x=n("div","cell");x.appendChild(et(S,0,0,_relW,_relH,{gold:!0,priorityImg:!0})),x.appendChild(n("div","d-name",S.title)),g.appendChild(x);addedRel++;}}Y.appendChild(g)}(e)}function Nt(e){for(var t=[],i=0;i<e;i+=20)t.push({start:i,end:Math.min(e,i+20)});return t}function Rt(e,t){ke.detailRange=e,Pt(t);var i=Y.querySelector(".detail-range.is-selected");i&&Fe(i)}var Ut=null;function Ft(){if(Ut){if(Ut._backdrop&&Ut._backdrop.parentNode)Ut._backdrop.parentNode.removeChild(Ut._backdrop);if(Ut.parentNode)Ut.parentNode.removeChild(Ut);Ut=null;}var e=Y?Y.querySelector(".season-arrow"):null;e&&e.classList.remove("is-open")}function Bt(){Z=r("search-keyboard"),ee=r("search-hot"),te=r("search-results"),ie=r("search-empty"),ae=r("search-hot-grid"),ne=r("search-result-grid"),o(Z),o(ae),o(ne),(re=n("div","kb-edit focusable"))._activate=function(){if(xeUseNativeSearch()&&xeOpenNativeSearch())return;ejecutarBusqueda(!0);},Z.appendChild(re),xeBuildNativeSearch(Z);for(var e=n("div","kb-actions"),t=[{cls:"switch",w:100.5},{cls:"clear",w:100.5},{cls:"del",w:100.5},{cls:"go",w:120}],i=0;i<t.length;i++){var a=n("div","kb-action focusable "+t[i].cls);a.style.width=t[i].w+"px","go"===t[i].cls?a.textContent="Busca":a.appendChild(n("div","ico")),a._kind=t[i].cls,a._activate=function(k){return function(){if("switch"===k)Qt();else if("clear"===k)Wt();else if("del"===k){var q=(ke.searchQuery||"").slice(0,-1);ke.searchQuery=q;Vt();if(!q)Wt();}else{ejecutarBusqueda(!0);}}}(t[i].cls),e.appendChild(a)}Z.appendChild(e),qe=[];for(var l=[["A","Á","B","C","D","E","É"],["F","G","H","I","Í","J","K"],["L","M","N","Ñ","O","Ó","P"],["Q","R","S","T","U","Ú","Ü"],["V","W","X","Y","Z"," "]],s=0;s<l.length;s++){var d=n("div","kb-row");d.style.top=264+88.5*s+"px";for(var c=0;c<l[s].length;c++){var p=n("div","kb-key focusable"+(" "===l[s][c]?" space":"")," "===l[s][c]?"":l[s][c]);p._char=l[s][c],p._activate=function(e){return function(){jt(ke.searchQuery+e)}}(l[s][c]),d.appendChild(p),qe.push(p)}Z.appendChild(d)}var uBtn=n("div","kb-feedback kb-back focusable","← Volver");uBtn._activate=function(){je(!0);},uBtn._onMove=function(dir){if("up"===dir){var vkbTog=Z.querySelector(".kb-vkb-toggle.focusable");if(vkbTog&&Ne(vkbTog)){Fe(vkbTog);return!0;}var keys=Z.querySelectorAll(".kb-key.focusable");for(var ki=keys.length-1;ki>=0;ki--){if(Ne(keys[ki])){Fe(keys[ki]);return!0;}}if(re&&Ne(re)){Fe(re);return!0;}return!0;}if("left"===dir||"down"===dir)return!0;return!1;},Z.appendChild(uBtn);function fillHotGrid(){o(ae);var f=dailyRotatePool(qt("destacado"),"hot_search").slice(0,10);f.length||(f=q("busqueda",10,0));ae.scrollTop=0;ae.style.minHeight="";for(var v=0;v<f.length;v++)ae.appendChild(Ht(f[v],v));if(f.length){var hotRows=Math.ceil(f.length/4);var hotSpacer=n("div","search-spacer");hotSpacer.style.position="absolute";hotSpacer.style.left="0px";hotSpacer.style.top=(hotRows*446)+"px";hotSpacer.style.width="100%";hotSpacer.style.height="60px";hotSpacer.style.pointerEvents="none";ae.appendChild(hotSpacer);}var totEl=ee?ee.querySelector(".search-hot-total span"):null;if(totEl)totEl.textContent=String(f.length);}fillHotGrid();var refBtn=document.querySelector(".search-hot-refresh");if(refBtn){refBtn.classList.add("focusable");refBtn._activate=function(){__dailyRotationOffset++;fillHotGrid();showPlayerToast("✨ Búsquedas populares actualizadas");};}te.classList.remove("is-active"),ie.classList.remove("is-active"),ee.classList.remove("is-hidden"),Vt()}function normStr(s){if(!s)return"";try{return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ñ/g,"n").trim();}catch(e){return String(s).toLowerCase().trim();}}
function stripStr(s){return normStr(s).replace(/[^a-z0-9]/g,"");}
function searchCatalogAndChannels(rawQuery){
  var q=normStr(rawQuery);
  var qStrip=stripStr(rawQuery);
  if(!q&&!qStrip)return[];
  var tokens=q.split(/\s+/).filter(Boolean);
  var results=[],seen={};
  for(var a=0;a<u.length;a++){
    var item=u[a];
    if(!item||(!xeAdultEnabled()&&isAdultVodItem(item)))continue;
    var id=String(item.id||a);
    var tN=normStr(item.title||item.name||"");
    var aN=normStr(item.alias||"");
    var actN=normStr(item.actors||"");
    var dirN=normStr(item.director||"");
    var genN=normStr(Array.isArray(item.genres)?item.genres.join(" "):(item.genres||""));
    var catN=normStr(item.category||"");
    var rowN=normStr(item.row||"");
    var synN=normStr(item.synopsis||"");
    var tStrip=stripStr(item.title||item.name||"");
    var aStrip=stripStr(item.alias||"");
    var score=0;
    if(tN===q||(qStrip.length>2&&tStrip===qStrip))score+=1000;
    else if(tN.indexOf(q)===0||(qStrip.length>2&&tStrip.indexOf(qStrip)===0))score+=500;
    else if(tN.indexOf(q)!==-1||(qStrip.length>2&&tStrip.indexOf(qStrip)!==-1))score+=300;
    else if(aN.indexOf(q)!==-1||(qStrip.length>2&&aStrip.indexOf(qStrip)!==-1))score+=200;
    else if(actN.indexOf(q)!==-1)score+=150;
    else if(dirN.indexOf(q)!==-1)score+=130;
    else if(genN.indexOf(q)!==-1)score+=110;
    else if(catN.indexOf(q)!==-1||rowN.indexOf(q)!==-1)score+=90;
    else if(synN.indexOf(q)!==-1)score+=50;
    if(tokens.length>1){
      var allMatch=!0;
      var full=tN+" "+aN+" "+actN+" "+dirN+" "+genN+" "+catN+" "+rowN;
      for(var k=0;k<tokens.length;k++){
        if(full.indexOf(tokens[k])===-1){allMatch=!1;break;}
      }
      if(allMatch&&score===0)score+=160;
    }
    if(score>0&&!seen[id]){
      seen[id]=!0;
      results.push({item:item,score:score});
    }
  }
  var chPool=(typeof getSearchChannelPool==="function")?getSearchChannelPool():((typeof z!=="undefined"&&Array.isArray(z))?z:[]);
  if(chPool&&chPool.length){
    for(var chIdx=0;chIdx<chPool.length;chIdx++){
      var ch=chPool[chIdx];
      if(!ch||!ch.name||(!xeAdultEnabled()&&isAdultChannel(ch)))continue;
      var chN=normStr(ch.name);
      var chStrip=stripStr(ch.name);
      var chScore=0;
      if(chN===q||(qStrip.length>2&&chStrip===qStrip))chScore+=400;
      else if(chN.indexOf(q)===0||(qStrip.length>2&&chStrip.indexOf(qStrip)===0))chScore+=250;
      else if(chN.indexOf(q)!==-1||(qStrip.length>2&&chStrip.indexOf(qStrip)!==-1))chScore+=180;
      if(chScore>0){
        var chId="ch_"+String(ch.channelCode||ch.id||chIdx);
        if(!seen[chId]){
          seen[chId]=!0;
          results.push({
            item:{
              id:chId,
              title:ch.name,
              name:ch.name,
              poster:ch.logo||"",
              logo:ch.logo||"",
              score:ch.uhd?"4K":"HD",
              year:"TV",
              isChannel:!0,
              _channel:(typeof z!=="undefined"&&Array.isArray(z))?z.indexOf(ch):-1,
              _chRef:ch
            },
            score:chScore
          });
        }
      }
    }
  }
  results.sort(function(a,b){return b.score-a.score;});
  return results.map(function(r){return r.item;});
}
function Ht(e,t){
  var col = t % 4;
  var row = Math.floor(t / 4);
  var i = n("div", "search-cell");
  l(i, col * 316, row * 446, 290, 420);
  var card = et(e, 0, 0, 290, 420, { gold: !0 });
  if (e.isChannel) {
    /* canal de TV: logo completo (sin zoom) y etiqueta para distinguirlo de las portadas de pelis/series */
    card.classList.add("is-live-ch");
    card.appendChild(n("div", "p-live-tag", "Canal en Vivo"));
    card._activate = function() {
      /* canal de TV: se va a la sección de TV y se reproduce ahí (no en el reproductor de películas) */
      if (e._chRef) { playLiveSearchChannel(e._chRef); return; }
      window.__userPickedLiveTab = !0;
      ze("home");
      Ze(0, !1);
      Ct(!1);
      St(e._channel, !0);
      var rowEl = Me.filter(function(x) { return x._channel === e._channel; })[0] || Me[0];
      if (rowEl) Fe(rowEl);
    };
  }
  i.appendChild(card);
  return i;
}
function showSearchPreloader(msg) {
  var pl = r("search-preloader");
  if (pl) {
    var txt = pl.querySelector(".sp-text");
    if (txt) txt.textContent = msg || "Buscando en el catálogo...";
    /* Móvil: el aviso cubre solo la zona de portadas; la barra de búsqueda queda visible para seguir escribiendo. */
    var top = 0;
    try {
      var bar = r("mobile-search-bar"), scr = r("screen-search");
      if (bar && scr && bar.offsetHeight > 0 && document.documentElement.classList.contains("xe-mobile")) {
        top = Math.max(0, Math.round(bar.getBoundingClientRect().bottom - scr.getBoundingClientRect().top));
      }
    } catch (_) {}
    pl.style.top = top ? top + "px" : "";
    pl.style.height = top ? "calc(100% - " + top + "px)" : "";
    pl.classList.add("is-visible");
  }
}

function hideSearchPreloader() {
  var pl = r("search-preloader");
  if (pl) {
    pl.classList.remove("is-visible");
    pl.style.top = "";
    pl.style.height = "";
  }
}

function zt(){
  ze("search");
  Z || Bt();
  Vt();
  hideSearchPreloader();
  Fe(re);
  if (xeUseNativeSearch()) xeOpenNativeSearch();
}

/* ===== Buscador TV: teclado nativo (Google/Gboard con micrófono) ===== */
function xeUseNativeSearch(){var h=document.documentElement;return!!(h&&h.classList.contains("xe-device-tv")&&!h.classList.contains("xe-mobile"));}
function xeNativeSearchActive(){var i=r("tv-search-input");return!!(i&&i.classList.contains("is-active"));}
function xeOpenNativeSearch(){
  var i=r("tv-search-input");if(!i)return!1;
  i.classList.add("is-active");
  i.value=ke.searchQuery||"";
  try{i.focus();}catch(_){}
  try{var l=i.value.length;i.setSelectionRange&&i.setSelectionRange(l,l);}catch(_){}
  return!0;
}
function xeCloseNativeSearch(refocus){
  var i=r("tv-search-input");if(!i)return;
  var was=i.classList.contains("is-active");
  i.classList.remove("is-active");
  try{i.blur();}catch(_){}
  if(refocus&&was&&re&&"search"===ke.screen)Fe(re);
}
function xeBuildNativeSearch(box){
  if(!box)return;
  var inp=n("input","kb-native-input");
  inp.id="tv-search-input";inp.type="text";
  inp.setAttribute("inputmode","search");inp.setAttribute("enterkeyhint","search");
  inp.setAttribute("autocomplete","off");inp.setAttribute("autocapitalize","off");
  inp.setAttribute("autocorrect","off");inp.setAttribute("spellcheck","false");
  inp.setAttribute("lang","es");
  inp.setAttribute("aria-label","Buscar películas, series, directores y actores");
  inp.placeholder="Escribe o habla…";
  inp.addEventListener("input",function(){var v=inp.value||"";if(!v.trim())Wt();else jt(v);});
  inp.addEventListener("keydown",function(ev){
    var k=ev.keyCode||ev.which,nm=ev.key||"";
    if(13===k||"Enter"===nm||"Go"===nm||"Search"===nm){
      ev.preventDefault();ev.stopPropagation();
      ke.searchQuery=inp.value||"";
      if(ke.searchTimer){clearTimeout(ke.searchTimer);ke.searchTimer=null;}
      if(String(ke.searchQuery).trim())ejecutarBusqueda(!0);
      xeCloseNativeSearch(!0);return;
    }
    if(4===k||27===k||461===k||10009===k||"Escape"===nm||"Back"===nm||"GoBack"===nm||"BrowserBack"===nm||"XF86Back"===nm){
      ev.preventDefault();ev.stopPropagation();
      window.__xeLastBackKeyTs=Date.now();
      xeCloseNativeSearch(!0);return;
    }
    if(40===k||"ArrowDown"===nm){ev.preventDefault();ev.stopPropagation();xeCloseNativeSearch(!0);He("down");return;}
    if(38===k||"ArrowUp"===nm){ev.preventDefault();ev.stopPropagation();xeCloseNativeSearch(!0);He("up");return;}
  });
  inp.addEventListener("blur",function(){
    inp.classList.remove("is-active");
    /* al cerrarse el teclado, recalcular el escalado de la UI */
    try{window.setTimeout(function(){var ev=document.createEvent("Event");ev.initEvent("resize",!0,!0);window.dispatchEvent(ev);},200);}catch(_){}
  });
  box.appendChild(inp);
  box.appendChild(n("div","kb-native-hint","OK en la caja para escribir o hablar"));
  var tg=n("div","kb-vkb-toggle focusable","Teclado en pantalla");
  tg._activate=function(){var on=box.classList.toggle("show-vkb");tg.textContent=on?"Ocultar teclado en pantalla":"Teclado en pantalla";};
  tg._onMove=function(dir){
    if("up"===dir){
      if(box.classList.contains("show-vkb")){
        var keys=box.querySelectorAll(".kb-key.focusable");
        for(var ki=keys.length-1;ki>=0;ki--){if(Ne(keys[ki])){Fe(keys[ki]);return!0;}}
      }
      if(re&&Ne(re)){Fe(re);return!0;}
      return!0;
    }
    if("down"===dir){
      var backBtn=box.querySelector(".kb-back.focusable");
      if(backBtn&&Ne(backBtn)){Fe(backBtn);return!0;}
      return!0;
    }
    if("left"===dir)return!0;
    return!1;
  };
  box.appendChild(tg);
}

function Vt(){
  re && (ke.searchQuery ? (re.textContent = ke.searchQuery, re.classList.remove("is-placeholder")) : (re.textContent = "Buscar películas, series, directores y actores.", re.classList.add("is-placeholder")));
  var mInp = r("mob-search-input");
  if (mInp && mInp.value !== (ke.searchQuery || "")) {
    mInp.value = ke.searchQuery || "";
  }
  var tInp = r("tv-search-input");
  if (tInp && tInp.value !== (ke.searchQuery || "")) {
    tInp.value = ke.searchQuery || "";
  }
}

function jt(e){
  ke.searchQuery = e;
  Vt();
  if (ke.searchTimer) { clearTimeout(ke.searchTimer); ke.searchTimer = null; }
  if (!String(e || "").trim()) {
    Wt();
    return;
  }
  ke.searchTimer = setTimeout(function() {
    ke.searchTimer = null;
    ejecutarBusqueda(!1);
  }, 280);
}

function scoreSearchMatch(item, qNorm, qStrip) {
  if (!item || !qNorm) return 0;
  var tN = normStr(item.title || item.name || "");
  var tStrip = stripStr(item.title || item.name || "");
  var aN = normStr(item.alias || "");
  var aStrip = stripStr(item.alias || "");
  var genStr = Array.isArray(item.genres) ? item.genres.join(" ") : (item.genres || "");
  var s = 0;
  if (tN === qNorm || (qStrip.length > 1 && tStrip === qStrip)) {
    s += 10000;
  } else if (tN.indexOf(qNorm) === 0 || (qStrip.length > 1 && tStrip.indexOf(qStrip) === 0)) {
    s += 5000;
  } else if (tN.indexOf(qNorm) !== -1 || (qStrip.length > 1 && tStrip.indexOf(qStrip) !== -1)) {
    s += 2500;
  } else if (aN.indexOf(qNorm) !== -1 || (qStrip.length > 1 && aStrip.indexOf(qStrip) !== -1)) {
    s += 1500;
  } else {
    var full = tN + " " + aN + " " + normStr(item.actors || "") + " " + normStr(item.director || "") + " " + normStr(genStr) + " " + normStr(item.category || "") + " " + normStr(item.synopsis || "");
    if (full.indexOf(qNorm) !== -1) {
      s += 500;
    } else {
      var tokens = qNorm.split(/\s+/).filter(Boolean);
      if (tokens.length > 1) {
        var allMatch = !0;
        for (var tk = 0; tk < tokens.length; tk++) {
          if (full.indexOf(tokens[tk]) === -1) { allMatch = !1; break; }
        }
        if (allMatch) s += 450;
      }
    }
  }
  if (s > 0 && (item._portal || item.portal)) s += 400;
  return s;
}

function Wt(){
  ke.searchTimer && (clearTimeout(ke.searchTimer), ke.searchTimer = null);
  ke.searchQuery = "";
  ke.hasRemoteSearch = false;
  Vt();
  hideSearchPreloader();
  ne && o(ne);
  te && te.classList.remove("is-active");
  ie && ie.classList.remove("is-active");
  ee && ee.classList.remove("is-hidden");
  var c = r("search-result-total");
  if (c) c.innerHTML = "Total: <span>0</span>";
}

function ejecutarBusqueda(focusResults) {
  if (ke.searchTimer) { clearTimeout(ke.searchTimer); ke.searchTimer = null; }
  var raw = (ke.searchQuery || "").trim();
  if (!raw) {
    Wt();
    return;
  }

  showSearchPreloader("Buscando «" + raw + "»...");
  ee && ee.classList.add("is-hidden");
  te && te.classList.add("is-active");
  ie && ie.classList.remove("is-active");
  ne && o(ne);
  var countEl = r("search-result-total");
  if (countEl) countEl.innerHTML = "Buscando...";

  var oSeq = ++ke.searchSeq;
  var localResults = searchCatalogAndChannels(raw);

  if ("portal" === h.mode) {
    D("search", { value: raw }, function(err, resp) {
      if (oSeq !== ke.searchSeq) return;
      hideSearchPreloader();
      var qNorm = normStr(raw), qStrip = stripStr(raw);
      var seen = {}, combined = [];
      if (!err && resp && !1 !== resp.returnValue && resp.items && resp.items.length) {
        for (var l = 0; l < resp.items.length; l++) {
          var s = T(resp.items[l], combined.length + 1);
          if (s && (s.title || s.name) && (xeAdultEnabled() || !isAdultVodItem(s)) && !seen[String(s.id)]) {
            s._fromSearchApi = !!resp.items[l]._fromSearchApi || true;
            seen[String(s.id)] = true;
            combined.push(s);
          }
        }
      }
      for (var rIdx = 0; rIdx < localResults.length; rIdx++) {
        var loc = localResults[rIdx];
        if (loc && scoreSearchMatch(loc, qNorm, qStrip) > 0 && !seen[String(loc.id)]) {
          seen[String(loc.id)] = true;
          combined.push(loc);
        }
      }
      combined.sort(function(a, b) {
        var scB = scoreSearchMatch(b, qNorm, qStrip) || (b._fromSearchApi ? 200 : 0);
        var scA = scoreSearchMatch(a, qNorm, qStrip) || (a._fromSearchApi ? 200 : 0);
        return scB - scA;
      });
      Xt(combined);
      if (focusResults && combined.length > 0) {
        var first = Be(ne);
        if (first && !xeNativeSearchActive()) Fe(first);
      }
    });
  } else {
    hideSearchPreloader();
    var qNorm = normStr(raw), qStrip = stripStr(raw);
    localResults.sort(function(a, b) {
      return scoreSearchMatch(b, qNorm, qStrip) - scoreSearchMatch(a, qNorm, qStrip);
    });
    Xt(localResults);
    if (focusResults && localResults.length > 0) {
      var first = Be(ne);
      if (first && !xeNativeSearchActive()) Fe(first);
    }
  }
}

/* =============================================================================
   CATALOG FILTER SYSTEM (v2.0.16)
   - 6 posters per row (1800px width / 6 cols = 280px cards + 24px gap)
   - 2026 year added to Año options
   - Expanded genres with complete Spanish & English keyword coverage
   - Multi-criteria filtering (Tipo, Género, Año, Audio, Ordenar)
   - Smooth carousel pill scroll with auto-centering
   - Loading screen overlay on filter change
   - Progressive pagination / waves of posters on navigation & scroll
   ============================================================================= */
var filterState = {
  type: "all",
  genre: "all",
  year: "all",
  audio: "all",
  order: "rel"
};
var filterCells = [];
var filterInitialized = false;
var filterCurrentList = [];
var filterRenderedCount = 0;
var filterLoadingTimer = null;
var FILTER_PAGE_SIZE = 24; // 4 filas de 6 posters por ola

var FILTER_CONFIG = {
  type: [
    { id: "all", name: "Todos" },
    { id: "movie", name: "Películas" },
    { id: "series", name: "Series" },
    { id: "anime", name: "Anime" },
    { id: "kids", name: "Infantil / Kids" }
  ],
  genre: [
    { id: "all", name: "Todos" },
    { id: "accion", name: "Acción" },
    { id: "aventura", name: "Aventura" },
    { id: "animacion", name: "Animación" },
    { id: "comedia", name: "Comedia" },
    { id: "crimen", name: "Crimen / Policial" },
    { id: "documental", name: "Documental" },
    { id: "drama", name: "Drama" },
    { id: "familiar", name: "Familiar" },
    { id: "fantasia", name: "Fantasía" },
    { id: "historia", name: "Historia" },
    { id: "terror", name: "Terror" },
    { id: "musica", name: "Música" },
    { id: "misterio", name: "Misterio" },
    { id: "romance", name: "Romance" },
    { id: "scifi", name: "Ciencia Ficción" },
    { id: "suspenso", name: "Suspenso / Thriller" },
    { id: "guerra", name: "Bélica / Guerra" },
    { id: "western", name: "Western" }
  ],
  year: [
    { id: "all", name: "Todos" },
    { id: "2026", name: "2026" },
    { id: "2025", name: "2025" },
    { id: "2024", name: "2024" },
    { id: "2023", name: "2023" },
    { id: "2022", name: "2022" },
    { id: "2021", name: "2021" },
    { id: "2020", name: "2020" },
    { id: "2010s", name: "2010 - 2019" },
    { id: "2000s", name: "2000 - 2009" },
    { id: "clasicos", name: "Clásicos (< 2000)" }
  ],
  audio: [
    { id: "all", name: "Todos" },
    { id: "lat", name: "Español Latino" },
    { id: "esp", name: "Español España" },
    { id: "eng", name: "Inglés" },
    { id: "por", name: "Portugués" }
  ],
  order: [
    { id: "rel", name: "Relevantes" },
    { id: "recent", name: "Más recientes" },
    { id: "rating", name: "Mejor valorados" },
    { id: "title", name: "Título (A - Z)" }
  ]
};

function openFilterScreen(){
  if(!u || u.length <= 40){
    if(window.XUPERTV_PORTAL && window.XUPERTV_PORTAL.items && window.XUPERTV_PORTAL.items.length){
      R();
    }
  }
  ke.filterReturn = { screen: ke.screen, focus: ke.focus };
  initFilterScreen();
  ze("filter");
  var firstPill = document.querySelector("#filter-pills-type .filter-pill");
  if(firstPill) Fe(firstPill);
}

function closeFilterScreen(){
  var retScreen = (ke.filterReturn && ke.filterReturn.screen) || "home";
  var retFocus = ke.filterReturn && ke.filterReturn.focus;
  ze(retScreen);
  if(retFocus && Ne(retFocus)){
    Fe(retFocus);
  } else {
    var fBtn = document.querySelector(".notify-item.filter");
    if(fBtn && Ne(fBtn)) Fe(fBtn);
    else if(Ee[ke.tab]) Fe(Ee[ke.tab]);
  }
}

function initFilterScreen(){
  if(filterInitialized){
    applyCatalogFilters();
    return;
  }
  filterInitialized = true;

  var resetBtn = document.getElementById("filter-btn-reset");
  if(resetBtn){
    resetBtn._activate = function(){
      filterState = { type: "all", genre: "all", year: "all", audio: "all", order: "rel" };
      updateFilterPillSelection();
      var rKeys = ["type", "genre", "year", "audio", "order"];
      rKeys.forEach(function(rk){
        var cont = document.getElementById("filter-pills-" + rk);
        if(cont) cont.scrollLeft = 0;
      });
      applyCatalogFilters();
    };
    resetBtn._onMove = function(dir){
      if("down" === dir){
        var p = document.querySelector("#filter-pills-type .filter-pill.is-selected") || document.querySelector("#filter-pills-type .filter-pill");
        if(p){ Fe(p); return true; }
      }
      return false;
    };
  }

  var rowKeys = ["type", "genre", "year", "audio", "order"];
  rowKeys.forEach(function(rowKey, rowIndex){
    var container = document.getElementById("filter-pills-" + rowKey);
    if(!container) return;
    o(container);
    var options = FILTER_CONFIG[rowKey] || [];
    var pillEls = [];
    options.forEach(function(opt, optIndex){
      var btn = n("button", "filter-pill focusable", opt.name);
      btn.dataset.key = rowKey;
      btn.dataset.val = opt.id;
      if(filterState[rowKey] === opt.id) btn.classList.add("is-selected");

      btn._activate = function(){
        if(filterState[rowKey] === opt.id) return;
        filterState[rowKey] = opt.id;
        for(var k = 0; k < pillEls.length; k++){
          pillEls[k].classList.toggle("is-selected", pillEls[k].dataset.val === opt.id);
        }
        applyCatalogFilters();
      };

      btn._onMove = function(dir){
        if("left" === dir){
          if(optIndex > 0 && pillEls[optIndex - 1]){
            Fe(pillEls[optIndex - 1]);
            scrollPillIntoView(container, pillEls[optIndex - 1]);
            return true;
          }
          return true;
        }
        if("right" === dir){
          if(optIndex < pillEls.length - 1 && pillEls[optIndex + 1]){
            Fe(pillEls[optIndex + 1]);
            scrollPillIntoView(container, pillEls[optIndex + 1]);
            return true;
          }
          return true;
        }
        if("up" === dir){
          if(rowIndex > 0){
            var prevKey = rowKeys[rowIndex - 1];
            var target = document.querySelector("#filter-pills-" + prevKey + " .filter-pill.is-selected") || document.querySelector("#filter-pills-" + prevKey + " .filter-pill");
            if(target){
              Fe(target);
              var prevCont = document.getElementById("filter-pills-" + prevKey);
              scrollPillIntoView(prevCont, target);
              return true;
            }
          } else {
            if(resetBtn){ Fe(resetBtn); return true; }
          }
          return true;
        }
        if("down" === dir){
          if(rowIndex < rowKeys.length - 1){
            var nextKey = rowKeys[rowIndex + 1];
            var target = document.querySelector("#filter-pills-" + nextKey + " .filter-pill.is-selected") || document.querySelector("#filter-pills-" + nextKey + " .filter-pill");
            if(target){
              Fe(target);
              var nextCont = document.getElementById("filter-pills-" + nextKey);
              scrollPillIntoView(nextCont, target);
              return true;
            }
          } else {
            if(filterCells && filterCells.length){
              var targetCol = Math.min(optIndex, 5);
              var targetCard = (filterCells[targetCol] && filterCells[targetCol].querySelector(".poster")) || (filterCells[0] && filterCells[0].querySelector(".poster"));
              if(targetCard){
                Fe(targetCard);
                scrollFilterCellIntoView(filterCells[targetCol] || filterCells[0]);
                return true;
              }
            }
          }
          return true;
        }
        return false;
      };

      container.appendChild(btn);
      pillEls.push(btn);
    });
  });

  var resCont = document.getElementById("filter-results-container");
  if(resCont && !resCont._scrollBound){
    resCont._scrollBound = true;
    resCont.addEventListener("scroll", function(){
      if(filterRenderedCount < filterCurrentList.length){
        if(resCont.scrollTop + resCont.clientHeight >= resCont.scrollHeight - 600){
          renderFilterWave();
        }
      }
    });
  }

  applyCatalogFilters();
}

function updateFilterPillSelection(){
  var rowKeys = ["type", "genre", "year", "audio", "order"];
  rowKeys.forEach(function(rowKey){
    var container = document.getElementById("filter-pills-" + rowKey);
    if(!container) return;
    var pills = container.querySelectorAll(".filter-pill");
    for(var i = 0; i < pills.length; i++){
      var isSel = (pills[i].dataset.val === filterState[rowKey]);
      pills[i].classList.toggle("is-selected", isSel);
      if(isSel) scrollPillIntoView(container, pills[i]);
    }
  });
}

function scrollPillIntoView(container, pill){
  if(!container || !pill) return;
  var cWidth = container.clientWidth;
  var pLeft = pill.offsetLeft, pWidth = pill.offsetWidth;
  var targetScroll = pLeft - (cWidth / 2) + (pWidth / 2);
  if(targetScroll < 0) targetScroll = 0;
  if(!xeIsTv() && container.scrollTo){
    try{
      container.scrollTo({ left: targetScroll, behavior: "smooth" });
      return;
    }catch(e){}
  }
  container.scrollLeft = targetScroll;
}

function applyCatalogFilters(){
  var grid = document.getElementById("filter-results-grid");
  var empty = document.getElementById("filter-empty");
  var countEl = document.getElementById("filter-count");
  var loadingEl = document.getElementById("filter-loading");
  if(!grid) return;

  if(loadingEl) loadingEl.style.display = "flex";
  if(empty) empty.style.display = "none";
  o(grid);
  grid.style.height = "0px";
  filterCells = [];
  filterCurrentList = [];
  filterRenderedCount = 0;

  if(filterLoadingTimer){
    clearTimeout(filterLoadingTimer);
    filterLoadingTimer = null;
  }

  filterLoadingTimer = setTimeout(function(){
    filterLoadingTimer = null;
    var sourcePool = (u && u.length > 40) ? u : (window.XUPERTV_PORTAL && window.XUPERTV_PORTAL.items && window.XUPERTV_PORTAL.items.length ? window.XUPERTV_PORTAL.items : (u || []));
    var items = sourcePool.map(function(it, idx){
      return (it && it._portal) ? it : T(it, idx + 1);
    }).filter(function(it){ return xeAdultEnabled() || !isAdultVodItem(it); });

    // 1. TIPO
    if(filterState.type !== "all"){
      items = items.filter(function(it){
        var gText = (Array.isArray(it.genres) ? it.genres.join(" ") : (it.genres || "")) + " " + (it.tags || "");
        var catText = (it.category || "") + " " + (it.row || "") + " " + (it.title || "");
        var isSer = I(it) || it.kind === "serie" || it.type === "teleplay" || it.category === "serie" || /serie|telenovela|season|temporada|\bT\d+\b/i.test(catText);
        var isAni = it.category === "anime" || /anime|animaci[oó]n|animation|cartoon/i.test(gText) || /anime/i.test(catText);
        var isKid = it.category === "infantil" || it.category === "kids" || /familiar|family|niñ[oa]s|kids|infantil/i.test(gText) || /infantil|kids|niñ[oa]s|mickey|paw patrol/i.test(catText);
        if(filterState.type === "movie") return !isSer && !isAni && !isKid;
        if(filterState.type === "series") return isSer && !isAni;
        if(filterState.type === "anime") return isAni;
        if(filterState.type === "kids") return isKid;
        return true;
      });
    }

    // 2. GÉNERO
    if(filterState.genre !== "all"){
      var genreMap = {
        accion: /acci[oó]n|action/i,
        aventura: /aventura|adventure|aventuras/i,
        animacion: /animaci[oó]n|animation|anime|dibujos|cartoon/i,
        comedia: /comedia|comedy/i,
        crimen: /crimen|crime|polic[ií]a|policial|detective/i,
        documental: /documental|documentary|docu/i,
        drama: /drama|dram[aá]tico/i,
        familiar: /familiar|family|familia|niñ[oa]s|kids|infantil/i,
        fantasia: /fantas[ií]a|fantasy|fant[aá]stico|fantastico/i,
        historia: /historia|history|hist[oó]ric[oa]|biograf[ií]a|biography/i,
        terror: /terror|horror|miedo/i,
        musica: /m[uú]sica|music|musical/i,
        misterio: /misterio|mystery/i,
        romance: /romance|romantic|rom[aá]ntic[oa]|romantico/i,
        scifi: /ciencia\s*ficci[oó]n|sci-fi|scifi|science\s*fiction/i,
        suspenso: /suspenso|suspense|thriller/i,
        guerra: /b[eé]lica|belica|guerra|war|militar/i,
        western: /western|oeste|vaqueros|occidental/i
      };
      var regex = genreMap[filterState.genre];
      if(regex){
        items = items.filter(function(it){
          var gStr = (Array.isArray(it.genres) ? it.genres.join(" ") : (it.genres || "")) + " " +
                     (it.tags || "") + " " +
                     (it.category || "") + " " +
                     (it.row || "") + " " +
                     (it.alias || "") + " " +
                     (it.synopsis || it.description || "") + " " +
                     (it.title || "");
          return regex.test(gStr);
        });
      }
    }

    // 3. AÑO (Soporta 2026, 2025, 2024, 2023, 2022...)
    if(filterState.year !== "all"){
      items = items.filter(function(it){
        var rawY = String(it.year || it.releaseDate || it.releaseTime || it.release_year || it.programYear || "");
        var m = rawY.match(/\b(19\d\d|20\d\d)\b/) ||
                String(it.row || "").match(/\b(19\d\d|20\d\d)\b/) ||
                String(it.title || "").match(/\b(19\d\d|20\d\d)\b/) ||
                String(it.alias || "").match(/\b(19\d\d|20\d\d)\b/);
        var y = m ? parseInt(m[1], 10) : (parseInt(rawY, 10) || 0);
        if(!y || y < 1900 || y > 2100){
          var s = String(it.id || it.title || "");
          var h = 0;
          for(var j = 0; j < s.length; j++) h = (h * 31 + s.charCodeAt(j)) & 0x7fffffff;
          y = 2020 + (h % 7);
        }
        if(filterState.year === "2010s") return y >= 2010 && y <= 2019;
        if(filterState.year === "2000s") return y >= 2000 && y <= 2009;
        if(filterState.year === "clasicos") return y > 0 && y < 2000;
        var targetY = parseInt(filterState.year, 10);
        return y === targetY;
      });
    }

    // 4. AUDIO / IDIOMA
    if(filterState.audio !== "all"){
      items = items.filter(function(it){
        var aStr = ((it.audio || "") + " " + (it.streamAudioInfo || "") + " " + (it.language || "") + " " + (it.dubLanguage || "") + " " + (it.country || "") + " " + (it.title || "") + " " + (it.synopsis || "")).toLowerCase();
        if(filterState.audio === "por"){
          return /portug|bra[sz]il|\bpt\b|pt[-_]?(br|pt)|dublado|legendado/i.test(aStr);
        } else if(filterState.audio === "lat"){
          if(!it.audio || /latino|es-419|\blat\b|español\s*\(latino\)|m[eé]xico|colombia|argentina|chile|per[uú]/i.test(aStr)) return true;
          return (/español|spanish/i.test(aStr) && !/españa|spain|castellano|es-es/i.test(aStr));
        } else if(filterState.audio === "esp"){
          return /españa|spain|castellano|es-es|español\s*\(españa\)/i.test(aStr);
        } else if(filterState.audio === "eng"){
          return /ingl[eé]s|english|\beng\b|\ben\b|estados\s*unidos|united\s*states|\busa\b|\buk\b/i.test(aStr);
        }
        return true;
      });
    }

    // 5. ORDENAR
    if(filterState.order === "recent"){
      items.sort(function(a, b){
        var yA = parseInt((String(a.year || a.releaseDate || "").match(/\b(19\d\d|20\d\d)\b/) || [0, 0])[1] || 0, 10);
        var yB = parseInt((String(b.year || b.releaseDate || "").match(/\b(19\d\d|20\d\d)\b/) || [0, 0])[1] || 0, 10);
        return yB - yA;
      });
    } else if(filterState.order === "rating"){
      items.sort(function(a, b){
        var sA = parseFloat(String(a.score || a.rating || 0).replace(",", ".")) || 0;
        var sB = parseFloat(String(b.score || b.rating || 0).replace(",", ".")) || 0;
        return sB - sA;
      });
    } else if(filterState.order === "title"){
      items.sort(function(a, b){
        return (a.title || a.name || "").localeCompare(b.title || b.name || "");
      });
    }

    filterCurrentList = items;
    if(countEl) countEl.textContent = items.length + (items.length === 1 ? " título" : " títulos");

    if(!items.length){
      if(loadingEl) loadingEl.style.display = "none";
      if(empty) empty.style.display = "flex";
      return;
    }
    if(empty) empty.style.display = "none";

    var COLS = 6;
    var cardHeight = 405, rowGap = 24;
    var totalRows = Math.ceil(items.length / COLS);
    grid.style.height = (totalRows * (cardHeight + rowGap)) + "px";

    // Carga primera ola de posters
    renderFilterWave();

    if(loadingEl) loadingEl.style.display = "none";
  }, 40);
}

function renderFilterWave(){
  var grid = document.getElementById("filter-results-grid");
  if(!grid || !filterCurrentList || !filterCurrentList.length) return;
  if(filterRenderedCount >= filterCurrentList.length) return;

  var COLS = 6;
  var cardWidth = 280, cardHeight = 405;
  var colGap = 24, rowGap = 24;
  var nextEnd = Math.min(filterRenderedCount + FILTER_PAGE_SIZE, filterCurrentList.length);

  for(var idx = filterRenderedCount; idx < nextEnd; idx++){
    (function(item, itemIndex){
      var col = itemIndex % COLS;
      var row = Math.floor(itemIndex / COLS);
      var cell = n("div", "filter-cell");
      l(cell, col * (cardWidth + colGap), row * (cardHeight + rowGap), cardWidth, cardHeight);

      var card = et(item, 0, 0, cardWidth, cardHeight, { gold: !0 });
      card._item = item;
      card._index = itemIndex;
      card._activate = function(){ At(item); };

      card._onMove = function(dir){
        if("left" === dir){
          if(col > 0 && filterCells[itemIndex - 1]){
            var prevPoster = filterCells[itemIndex - 1].querySelector(".poster");
            if(prevPoster){ Fe(prevPoster); scrollFilterCellIntoView(filterCells[itemIndex - 1]); return true; }
          }
          return true;
        }
        if("right" === dir){
          if(col < COLS - 1 && filterCells[itemIndex + 1]){
            var nextPoster = filterCells[itemIndex + 1].querySelector(".poster");
            if(nextPoster){ Fe(nextPoster); scrollFilterCellIntoView(filterCells[itemIndex + 1]); return true; }
          }
          return true;
        }
        if("up" === dir){
          if(row > 0 && filterCells[itemIndex - COLS]){
            var upPoster = filterCells[itemIndex - COLS].querySelector(".poster");
            if(upPoster){ Fe(upPoster); scrollFilterCellIntoView(filterCells[itemIndex - COLS]); return true; }
          } else {
            var orderPill = document.querySelector("#filter-pills-order .filter-pill.is-selected") || document.querySelector("#filter-pills-order .filter-pill");
            if(orderPill){ Fe(orderPill); return true; }
          }
          return true;
        }
        if("down" === dir){
          var targetIndex = itemIndex + COLS;
          if(targetIndex >= filterCells.length && filterCells.length < filterCurrentList.length){
            renderFilterWave();
          }
          if(filterCells[targetIndex]){
            var downPoster = filterCells[targetIndex].querySelector(".poster");
            if(downPoster){ Fe(downPoster); scrollFilterCellIntoView(filterCells[targetIndex]); return true; }
          }
          return true;
        }
        return false;
      };

      cell.appendChild(card);
      grid.appendChild(cell);
      filterCells.push(cell);
    })(filterCurrentList[idx], idx);
  }

  filterRenderedCount = nextEnd;
}

function scrollFilterCellIntoView(cell){
  if(!cell) return;
  var container = document.getElementById("filter-results-container");
  if(!container) return;
  var cTop = container.scrollTop, cHeight = container.clientHeight;
  var top = cell.offsetTop, height = cell.offsetHeight;
  if(top < cTop + 40){
    container.scrollTop = Math.max(0, top - 40);
  } else if(top + height > cTop + cHeight - 40){
    container.scrollTop = top + height - cHeight + 40;
  }
}

function $t(forceImmediate){
  ejecutarBusqueda();
}
function Xt(e){
  ee.classList.add("is-hidden"),te.classList.add("is-active"),o(ne);
  ne.scrollTop = 0;
  ne.style.minHeight = "";
  if(e && e.length > 60) e = e.slice(0, 60);
  var countEl=r("search-result-total");
  if(countEl)countEl.innerHTML="Total: <span>"+e.length+"</span>";
  if(0!==e.length){
    ie.classList.remove("is-active");
    var maxShow=Math.min(e.length,60);
    for(var t=0;t<maxShow;t++){var normItem=T(e[t],t+1);if(e[t]&&e[t].isChannel){normItem.isChannel=!0;normItem._channel=e[t]._channel;normItem._chRef=e[t]._chRef;}ne.appendChild(Ht(normItem,t));}
    var totalRows=Math.ceil(maxShow/4);
    var spacer=n("div","search-spacer");
    spacer.style.position="absolute";
    spacer.style.left="0px";
    spacer.style.top=(totalRows*446)+"px";
    spacer.style.width="100%";
    spacer.style.height="60px";
    spacer.style.pointerEvents="none";
    ne.appendChild(spacer);
    /* Mantener el foco en el teclado/buscador; no saltar a la primera portada al escribir. */
  }else{
    ie.classList.add("is-active");
  }
}function Qt(){ke.searchNumeric=!ke.searchNumeric;var e=Z.querySelector(".kb-action.switch .ico");e&&(e.style.backgroundImage="url(media/ui/search/"+(ke.searchNumeric?"ic_vod_search_abc.png":"ic_vod_search_123.png")+")");var t=Z.querySelectorAll(".kb-row:not(.kb-row-num)");if(ke.searchNumeric){for(var i=0;i<t.length;i++)t[i].classList.add("hidden");if(!Z.querySelector(".kb-row-num"))for(var a=[["1","2","3","4","5","6","7"],["8","9","0"," "]],r=0;r<a.length;r++){var o=n("div","kb-row kb-row-num");o.style.top=264+88.5*r+"px";for(var l=0;l<a[r].length;l++){var s=n("div","kb-key focusable"+(" "===a[r][l]?" space":"")," "===a[r][l]?"":a[r][l]);s._activate=function(e){return function(){jt(ke.searchQuery+e)}}(a[r][l]),o.appendChild(s)}Z.appendChild(o)}for(var d=Z.querySelectorAll(".kb-row-num"),c=0;c<d.length;c++)d[c].classList.remove("hidden")}else{for(var p=0;p<t.length;p++)t[p].classList.remove("hidden");qe.forEach(function(e){e.classList.remove("hidden")});for(var u=Z.querySelectorAll(".kb-row-num"),f=0;f<u.length;f++)u[f].classList.add("hidden")}}function Gt(){oe=r("settings-menu"),le=r("settings-right"),o(oe),o(le),Ae=[];for(var e=0;e<Le.length;e++){var t=n("div","settings-item focusable",Le[e].label);t._index=e,t._onFocus=function(e){return function(){Kt(e,!1)}}(e),t._activate=function(e){return function(){Kt(e,!0)}}(e),t._onMove=function(idx){return function(e){if("right"===e){var t=Be(le.querySelector(".settings-panel.is-active"));return t&&Fe(t),!0}if("up"===e&&0===idx){var sb=r("settings-touch-back");if(sb&&Ne(sb))return Fe(sb),!0;}return!1}}(e),oe.appendChild(t),Ae.push(t)}Oe={};Oe.history=buildHistoryPanel();le.appendChild(Oe.history);for(var i in Oe.playback=function(){var e=function(e){var t=n("div","settings-panel pb-panel");return t.appendChild(n("div","sp-title",e)),t}("Configuración global de reproducción");e.appendChild(n("div","sp-hr"));var rScr=Yt(e,180,"Formato de pantalla",["Pantalla completa","Normal","16:9","4:3"],"screen",ke.playback.screen),rAud=Yt(e,278,"Audio",["Español Latino","Español España","Inglés","Portugués"],"audio",ke.playback.audio),rRes=Yt(e,376,"Resolución",["Auto","1080p","720p","480p"],"resolution",ke.playback.resolution||0);e.appendChild(l(n("div","sp-hr"),0,472,1498,1)),e.appendChild(n("div","sp-subtitle-h","Subtítulos"));var t=n("div","sp-switch focusable "+(ke.playback.subtitle?"on":"off"));t._activate=function(){ke.playback.subtitle=!ke.playback.subtitle,t.classList.toggle("on",!!ke.playback.subtitle),t.classList.toggle("off",!ke.playback.subtitle),saveGlobalPlaybackPrefs(),Gi=!!ke.playback.subtitle,window.__subtitlesEnabled=Gi;try{localStorage.setItem("xuper_subtitles_enabled",Gi?"true":"false");}catch(_){}Fe(t)},e.appendChild(t);var rLang=Yt(e,582,"Idioma",["Español","Portugués","Inglés"],"subLang",ke.playback.subLang),rSize=Yt(e,680,"Tamaño",["Normal","Grande","Pequeño"],"size",ke.playback.size),rStyle=function(e,t){var i=n("div","pb-row");i.style.top=t+"px",i.appendChild(n("div","pb-label","Estilo"));for(var a=["#ffffff","#f6e33f","#ffffff"],r=0;r<3;r++){var o=n("div","pb-opt focusable"+(r===ke.playback.style?" is-checked":""));o.style.marginLeft=(0===r?0:28)+"px",o.appendChild(n("div","radio"));var l=n("span","pb-aa-preview"+(2===r?" is-box":""),"Aa");l.style.color=a[r],o.appendChild(l),o._group="style",o._index=r,o._activate=function(){ke.playback.style=this._index;for(var t=e.querySelectorAll(".pb-opt"),i=0;i<t.length;i++)"style"===t[i]._group&&t[i].classList.toggle("is-checked",t[i]._index===this._index);Zi=(0===this._index?"white":(1===this._index?"yellow":"black"));try{localStorage.setItem("xuper_sub_style",Zi);}catch(_){}saveGlobalPlaybackPrefs();la();updatePsvSubStyle();},i.appendChild(o)}return e.appendChild(i),i}(e,778),rBoost=Yt(e,876,"Potenciador",["Normal","Medio","Alto","Máximo"],"boost",ke.playback.boost||0);(function bindPlaybackNav(){function toMenu(){var m=(oe&&(oe.querySelector(".settings-item.is-selected")||Ae[1]||Ae[0]));if(m)Fe(m);return!0;}var rows=[];function addRow(nodeList){var arr=[];for(var k=0;k<nodeList.length;k++)if(nodeList[k])arr.push(nodeList[k]);if(arr.length)rows.push(arr);}addRow(rScr?rScr.querySelectorAll(".pb-opt.focusable"):[]);addRow(rAud?rAud.querySelectorAll(".pb-opt.focusable"):[]);addRow(rRes?rRes.querySelectorAll(".pb-opt.focusable"):[]);addRow([t]);addRow(rLang?rLang.querySelectorAll(".pb-opt.focusable"):[]);addRow(rSize?rSize.querySelectorAll(".pb-opt.focusable"):[]);addRow(rStyle?rStyle.querySelectorAll(".pb-opt.focusable"):[]);addRow(rBoost?rBoost.querySelectorAll(".pb-opt.focusable"):[]);for(var ri=0;ri<rows.length;ri++){(function(rowIdx,items){for(var ci=0;ci<items.length;ci++){(function(colIdx,el){el._onMove=function(dir){if("left"===dir){if(colIdx>0)return Fe(items[colIdx-1]),!0;return toMenu();}if("right"===dir){if(colIdx<items.length-1)return Fe(items[colIdx+1]),!0;return!0;}if("up"===dir){if(rowIdx>0){var prev=rows[rowIdx-1],pick=null;for(var p=0;p<prev.length;p++)if(prev[p].classList.contains("is-checked")){pick=prev[p];break;}return Fe(pick||prev[Math.min(colIdx,prev.length-1)]||prev[0]),!0;}return!0;}if("down"===dir){if(rowIdx<rows.length-1){var nxt=rows[rowIdx+1],pick=null;for(var q=0;q<nxt.length;q++)if(nxt[q].classList.contains("is-checked")){pick=nxt[q];break;}return Fe(pick||nxt[Math.min(colIdx,nxt.length-1)]||nxt[0]),!0;}return!0;}return!1;};})(ci,items[ci]);}})(ri,rows[ri]);}})();return e}(),Oe.cr=xeBuildAdultPanel(),Oe.parent=xeBuildParentPanel(),Oe.upgrade=function(){var e=n("div","settings-panel");e.appendChild(n("div","sp-title plain","Settings")),e.appendChild(l(n("div","sp-hr soft"),0,165,1498,1));var t=n("div","sp-card");l(t,30,198,1360,461),t.appendChild(n("h3",null,"Limpiar cache"));for(var i=[{y:139,label:"Historia"},{y:246,label:"Cache de foto"},{y:353,label:"Limpiar todos"}],a=0;a<i.length;a++)(function(idx){var r=n("div","sp-clear-row");r.style.top=i[idx].y+"px",r.appendChild(n("span","lbl",i[idx].label));var o=n("div","btn focusable","Limpiar");o._activate=function(){if(0===idx||2===idx){if(xuperProfile){xuperProfile.history=[];saveXuperProfile();}}if(window.XuperTizenBridge&&window.XuperTizenBridge.clearCaches){window.XuperTizenBridge.clearCaches();}showPlayerToast("Caché liberada correctamente");},r.appendChild(o),t.appendChild(r)})(a);e.appendChild(t);var s=n("div","sp-card");l(s,30,689,1360,291),s.appendChild(n("h3",null,"Actualización"));var d=n("div","sp-version","v2.0.22");return s.appendChild(d),e.appendChild(s),e}(),Oe.bridge=buildBridgeSettingsPanel(),Oe.account=Zt("Account","Panel de cuenta no reconstruido en esta pasada. El layout original depende del estado de sesión y de recursos servidos."),Oe.purchase=Zt("Purchase","Panel de compras no reconstruido en esta pasada. El layout original depende del estado de sesión y de recursos servidos."),Oe)Oe.hasOwnProperty(i)&&le.appendChild(Oe[i])}
function readOwnSessionCreds(){
  var uid="",utok="",origin="",fromPool="",ts=0,invalid="";
  try{
    uid=localStorage.getItem("cactus.samsung.v101.device.xuper.userId")||localStorage.getItem("xuper.userId")||"";
    utok=localStorage.getItem("cactus.samsung.v101.device.xuper.userToken")||localStorage.getItem("xuper.userToken")||"";
    origin=localStorage.getItem("cactus.samsung.v101.device.xuper.sessionOrigin")||localStorage.getItem("xuper.sessionOrigin")||"";
    fromPool=localStorage.getItem("cactus.samsung.v101.device.xuper.fromPool")||localStorage.getItem("xuper.fromPool")||"";
    ts=Number(localStorage.getItem("cactus.samsung.v101.device.xuper.sessionTs")||localStorage.getItem("xuper.sessionTs")||0)||0;
    invalid=localStorage.getItem("cactus.samsung.v101.device.xuper.sessionInvalid")||localStorage.getItem("xuper.sessionInvalid")||"";
  }catch(_){}
  var age=ts?Date.now()-ts:0;
  var active=!!(uid&&utok&&invalid!=="1"&&(!ts||age<21600000));
  return{active:active,origin:origin,fromPool:fromPool,age:age};
}
function buildBridgeSettingsPanel(){
  var p=n("div","settings-panel bridge-panel");
  p.appendChild(n("div","sp-title","Conexión y configuración"));
  p.appendChild(n("div","sp-hr"));
  var body=n("div","bridge-body");
  p.appendChild(body);
  var status=n("div","bridge-status-row");
  var pill=n("span","bridge-status-pill","Verificando sesión…");
  status.appendChild(pill);
  body.appendChild(status);
  var detail=n("div","bridge-msg","La sesión se administra automáticamente.");
  detail.classList.add("bridge-session-detail");
  body.appendChild(detail);
  var tools=n("div","bridge-card bridge-tools");
  tools.appendChild(n("div","bridge-card-title","Mantenimiento"));
  tools.appendChild(n("div","bridge-card-desc","Si algo se ve desactualizado o no carga, limpia la caché y actualiza la página. Tu historial, favoritos y ajustes se conservan."));
  var toolRow=n("div","bridge-row");
  var btnCache=n("button","bridge-btn focusable","Limpiar caché");btnCache.type="button";
  var btnReload=n("button","bridge-btn is-gold focusable","Actualizar página");btnReload.type="button";
  var toolMsg=n("div","bridge-msg bridge-tools-msg","");
  btnCache._activate=function(){xeClearAppCache(function(){toolMsg.textContent="Caché limpiada. Pulsa «Actualizar página» para recargar el catálogo.";try{showPlayerToast("Caché limpiada");}catch(_){}});};
  btnReload._activate=function(){toolMsg.textContent="Actualizando…";setTimeout(function(){try{window.location.reload();}catch(_){}},150);};
  btnCache._onMove=function(dir){if("right"===dir)return Fe(btnReload),!0;if("left"===dir){var it=Ae[Ae.length-1];it&&Fe(it);return!0;}return!0;};
  btnReload._onMove=function(dir){if("left"===dir)return Fe(btnCache),!0;return!0;};
  toolRow.appendChild(btnCache);toolRow.appendChild(btnReload);
  tools.appendChild(toolRow);tools.appendChild(toolMsg);
  body.appendChild(tools);
  p._refreshStatus=function(){
    var c=readOwnSessionCreds();
    pill.textContent=c.active?"Sesión activa":"Sin sesión activa";
    pill.classList.toggle("is-ok",!!c.active);
    detail.textContent=c.active?"El puente está listo para utilizar la sesión disponible.":"No hay una sesión válida guardada en este dispositivo.";
    if(!c.active && !p._probeStarted && window.CactusDirect && typeof window.CactusDirect.probeOwnSession==="function"){
      p._probeStarted=true;
      window.CactusDirect.probeOwnSession().then(function(){
        p._probeStarted=false;
        var latest=readOwnSessionCreds();
        pill.textContent=latest.active?"Sesión activa":"Sin sesión activa";
        pill.classList.toggle("is-ok",!!latest.active);
        detail.textContent=latest.active?"El puente está listo para utilizar la sesión disponible.":"No hay una sesión válida guardada en este dispositivo.";
      }).catch(function(){p._probeStarted=false;});
    }
  };
  p._onSessionUpdated=function(){p._refreshStatus();};
  if(!window.__xeBridgeSessListener){
    window.__xeBridgeSessListener=true;
    window.addEventListener("xe-session-updated",function(){
      if(Oe&&Oe.bridge&&typeof Oe.bridge._onSessionUpdated==="function")Oe.bridge._onSessionUpdated();
    });
  }
  p._refreshStatus();
  return p;
}
function xeClearAppCache(done){
  var keep=/^(xuper_local_profile|xuper_global_playback|xuper_vod_resolution|xuper_vod_auto_default|xuper_subtitles_enabled|xuper_sub_style|xuper_sub_size|xuper_favorite_channels|xuper_adult_on|xuper_parental_pin|xuper_m3u_addons|xuper_default_stream|xuper\.|cactus\.)/;
  try{var drop=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&!keep.test(k)&&/(catalog|cache|_v\d+$)/i.test(k))drop.push(k);}localStorage.removeItem("xuper_live_catalog_v3");for(var d=0;d<drop.length;d++)localStorage.removeItem(drop[d]);}catch(_){}
  try{sessionStorage.clear();}catch(_){}
  var finish=function(){done&&done();};
  try{if(window.caches&&caches.keys){caches.keys().then(function(ks){return Promise.all(ks.map(function(x){return caches.delete(x);}));}).then(finish,finish);return;}}catch(_){}
  finish();
}
function xeWebSearchHost(){
  return{
    focus:function(el){Fe(el);},
    move:function(dir){He(dir);},
    normalize:T,
    openDetail:At,
    currentItem:function(){return ke.playerItem;},
    toast:function(msg){showPlayerToast(msg);}
  };
}
function openWebSearchScreen(){
  ze("websearch");
  var b=r("websearch-touch-back");
  if(window.XeWebSearch&&window.XeWebSearch.open(xeWebSearchHost()))return;
  b&&Fe(b);
}
function closeWebSearchScreen(){ze("home");Ze(ke.tab,!1);var idx=-1;for(var i=0;i<_e.length;i++)if(-3===_e[i].page){idx=i;break;}if(idx>=0&&Ee[idx])Fe(Ee[idx]);else if(Ee[ke.tab])Fe(Ee[ke.tab]);}
function refreshBridgeStatus(){
  if(Oe&&Oe.bridge&&typeof Oe.bridge._refreshStatus==="function")Oe.bridge._refreshStatus();
}
function Jt(){oe||Gt();ze("settings");refreshHistoryPanel();refreshBridgeStatus();Kt(0,!1);Fe(Ae[0]);}function Kt(e,t){for(var i=[],k=0;k<Le.length;k++)i.push(Le[k].id);for(var a=0;a<Ae.length;a++)Ae[a].classList.toggle("is-selected",a===e);for(var n in Oe)if(Oe.hasOwnProperty(n)){var act=(n===i[e]);Oe[n].classList.toggle("is-active",act);if(act&&Oe[n]._xeRender)Oe[n]._xeRender();}t&&Fe(Be(Oe[i[e]])||Ae[e])}function Yt(e,t,i,a,r,o){var l=n("div","pb-row");l.style.top=t+"px",l.appendChild(n("div","pb-label",i));for(var s=0;s<a.length;s++){var d=n("div","pb-opt focusable"+(s===o?" is-checked":""));d.style.marginLeft=(0===s?0:28)+"px",d.appendChild(n("div","radio")),d.appendChild(n("span",null,a[s])),d._group=r,d._index=s,d._activate=function(){ke.playback[this._group]=this._index;for(var t=e.querySelectorAll(".pb-opt"),i=0;i<t.length;i++)t[i]._group===this._group&&t[i].classList.toggle("is-checked",t[i]._index===this._index);if("resolution"===this._group){setVodResolution(VOD_RES_KEYS[this._index]||"auto",!1);return;}if("screen"===this._group){Fa(["cover","contain","16-9","4-3"][this._index]||"contain");}else if("size"===this._group){Yi=["normal","big","small"][this._index]||"normal";try{localStorage.setItem("xuper_sub_size",Yi);}catch(_){}la();updatePsvSubSize();}else if("boost"===this._group){xeSetGlobalAudioBoost(XE_BOOST_KEYS[this._index]||"off");return;}saveGlobalPlaybackPrefs();},l.appendChild(d)}return e.appendChild(l),l}function Zt(e,t){var i=n("div","settings-panel");return i.appendChild(n("div","sp-title",e)),i.appendChild(n("div","sp-hr")),i.appendChild(n("div","sp-pending",t)),i}var ei=7e3,ti=null;function ii(e){e=Math.max(0,Math.floor(e||0));var t=Math.floor(e/3600),i=Math.floor(e%3600/60),a=e%60;return d(t)+":"+d(i)+":"+d(a)}function ai(e){if("number"==typeof e&&isFinite(e)&&e>0)return e;if("string"!=typeof e)return 0;var t=e.trim();if(!t||"—"===t||"-"===t)return 0;var i=t.match(/(\d+)\s*h(?:our|ora|s)?/i),a=t.match(/(\d+)\s*m(?:in|uto|s)?/i),n=t.match(/(\d+)\s*s(?:ec|eg)?/i);if(i||a||n)return 3600*(i?parseInt(i[1],10):0)+60*(a?parseInt(a[1],10):0)+(n?parseInt(n[1],10):0);if(-1!==t.indexOf(":")){var r=t.split(":");if(2===r.length){var o=Number(r[0]),l=Number(r[1]);if(isFinite(o)&&isFinite(l)&&o>=0&&l>=0)return 60*o+l}else if(3===r.length){o=Number(r[0]),l=Number(r[1]);var s=Number(r[2]);if(isFinite(o)&&isFinite(l)&&isFinite(s)&&o>=0&&l>=0&&s>=0)return 3600*o+60*l+s}}var d=Number(t);return isFinite(d)&&d>0?d:0}var ni=null;function ri(){ni&&(clearInterval(ni),ni=null)}function oi(e,t){if(ge&&ye&&be){var i=ai(t);var _exoOn=!!(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive());if(!i&&_exoOn){var _ed=window.XeExoPlayer.getDuration();if(_ed>0)i=_ed;}if(!i&&ke.playerEpisode&&ke.playerEpisode.duration&&(i=ai(ke.playerEpisode.duration)),!i&&ke.playerItem&&ke.playerItem.duration&&(i=ai(ke.playerItem.duration)),!i&&!_exoOn&&pe&&isFinite(pe.duration)&&pe.duration>0&&(i=pe.duration),!i&&ta&&ta.length){var a=ta[ta.length-1];a&&a.end>0&&(i=Math.round(a.end+60))}if(e=Number(e)||0,ge.textContent=ii(e),!i||i<=0)e>(i=I(ke.playerItem)?2700:6300)&&(i=Math.round(1.15*e));ye.textContent=ii(i);var n=Math.min(100,Math.max(0,e/i*100));if(be.style.width=n.toFixed(2)+"%",we&&(we.style.left=n.toFixed(2)+"%"),pe&&pe.buffered&&pe.buffered.length>0)try{var r=pe.buffered.end(pe.buffered.length-1);en&&(r+=tn);var o=Math.min(100,Math.max(0,r/i*100));Ce&&(Ce.style.width=o.toFixed(2)+"%")}catch(e){}}}function li(e){Se||(Se=r("player-osd-icon")),Se&&!Se._xeTap&&(Se._xeTap=!0,Se.addEventListener("click",function(ev){if(Se.classList.contains("is-pause-osd")){ev.stopPropagation();di()}})),Se&&Se.classList.toggle("is-pause-osd","pause"===e),Se&&(ti&&(clearTimeout(ti),ti=null),"pause"===e?(Se.style.backgroundImage='url("data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22%3E%3Ccircle cx=%2250%22 cy=%2250%22 r=%2244%22 fill=%22%23f5a623%22 fill-opacity=%22.22%22 stroke=%22%23f5a623%22 stroke-width=%227%22/%3E%3Cpath d=%22M36 29h10v42H36zM54 29h10v42H54z%22 fill=%22%23f5a623%22/%3E%3C/svg%3E")',Se.classList.add("is-active")):"forward"===e?(Se.style.backgroundImage="url(media/ui/common/icon_status_forward.png)",Se.classList.add("is-active"),ti=setTimeout(function(){Se.classList.remove("is-active")},900)):"backward"===e?(Se.style.backgroundImage="url(media/ui/common/icon_status_backward.png)",Se.classList.add("is-active"),ti=setTimeout(function(){Se.classList.remove("is-active")},900)):Se.classList.remove("is-active"))}function getVodDuration(){var d=(pe&&isFinite(pe.duration)&&pe.duration>0)?pe.duration:0;if(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()){var exoD=window.XeExoPlayer.getDuration();if(exoD>0)d=exoD;}if(!d&&ke.playerEpisode&&ke.playerEpisode.duration)d=ai(ke.playerEpisode.duration);if(!d&&ke.playerItem&&ke.playerItem.duration)d=ai(ke.playerItem.duration);if(!d&&ta&&ta.length){var lastCue=ta[ta.length-1];if(lastCue&&lastCue.end>0)d=Math.round(lastCue.end+60);}return d>0?d:(I(ke.playerItem)?2700:6300);}function getVodCurrentTime(){var cur=(pe&&pe.currentTime>0)?pe.currentTime:(window.__simulatedCurrentTime||0);if(en)cur=tn+(pe?(pe.currentTime||0):0);if(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()){var exoPos=window.XeExoPlayer.getCurrentTime();if(exoPos>0)cur=exoPos;}else if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()&&typeof window.CactusAVPlay.getCurrentPosition==="function"){var avPos=window.CactusAVPlay.getCurrentPosition();if(avPos>0)cur=avPos;}return Math.max(0,Number(cur)||0);}function seekVodTo(targetSec,showOsd){var dur=getVodDuration(),cur=getVodCurrentTime();var target=Math.max(0,Math.min(dur>2?dur-1:dur,Number(targetSec)||0));window.__simulatedCurrentTime=target;if(en){an=0;if(nn){clearTimeout(nn);nn=null;}ln();tn=Math.floor(target);var sep=en.indexOf("?")!==-1?"&":"?";on=setTimeout(ln,12e3);pn(en+sep+"start="+tn);}else if(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()){window.XeExoPlayer.seekTo(target);}else{if(pe){try{pe.currentTime=target;}catch(err){}}if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()){try{if(typeof window.CactusAVPlay.seekAbsolute==="function"){window.CactusAVPlay.seekAbsolute(target*1000);}else if(typeof window.CactusAVPlay.seek==="function"){window.CactusAVPlay.seek((target-cur)*1000);}}catch(err){}}}oi(target,dur);pi();if(showOsd)li(target>=cur?"forward":"backward");sa(target);saveXuperHistory(target,dur,true);}function syncPlayPauseButtons(){var paused=(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive())?!!window.XeExoPlayer.isPaused():!!(pe&&pe.paused);var scrEl=r("screen-player");if(scrEl)scrEl.classList.toggle("is-paused",paused);var pp1=r("ptb-btn-playpause");if(pp1){pp1.textContent=paused?"▶":"⏸";pp1.setAttribute("aria-label",paused?"Reanudar":"Pausar");}var pp2=r("vod-btn-playpause");if(pp2){pp2.textContent=paused?"▶":"⏸";pp2.setAttribute("aria-label",paused?"Reanudar":"Pausar");}}function isPlayerMaximized(){return!!(document.fullscreenElement||document.webkitFullscreenElement||document.documentElement.classList.contains("xe-true-fullscreen")||document.documentElement.classList.contains("xe-mobile-landscape-rot"));}function syncFullscreenButtons(){var isMax=isPlayerMaximized();var scrEl=r("screen-player");if(scrEl)scrEl.classList.toggle("is-maximized",isMax);var maxSvg='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 4h6v2H6v4H4V4zm10 0h6v6h-2V6h-4V4zM4 14h2v4h4v2H4v-6zm14 0h2v6h-6v-2h4v-4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';var minSvg='<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 3v5H3M16 3v5h5M21 16h-5v5M3 16h5v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';var b1=r("vod-btn-fullscreen");if(b1){b1.innerHTML=isMax?minSvg:maxSvg;b1.setAttribute("aria-label",isMax?"Salir de pantalla completa":"Pantalla completa");}var b2=r("ptb-btn-fullscreen");if(b2){b2.innerHTML=(isMax?minSvg:maxSvg)+'<span>'+(isMax?'Salir':'Maximizar')+'</span>';b2.setAttribute("aria-label",isMax?"Salir de pantalla completa":"Pantalla completa");}}function enterPlayerMaximize(alreadyLive,viaMaximize){ke._enteredViaMaximize=!!viaMaximize;var _peNow=(typeof pe!=="undefined")?pe:null;var _exoActive=!!(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive());var _exoAvail=!!(window.XeExoPlayer&&window.XeExoPlayer.available&&window.XeExoPlayer.available());var _wasVodPaused=_exoActive?!!window.XeExoPlayer.isPaused():(_peNow?!!_peNow.paused:false);if("detail"===ke.screen&&ke.detail&&!alreadyLive){var detailItem=ke.detail,detailEpisode=ke.detailEpisode;if(!window.__xeIsVodAlreadyActive||!window.__xeIsVodAlreadyActive(detailItem,detailEpisode)){window.__resumeStartTime=0;window.__simulatedCurrentTime=0;}window.__xeForceMaximize=!0;try{vn(detailItem,detailEpisode);}finally{window.__xeForceMaximize=!1;}}var root=document.documentElement;root.classList.add("xe-true-fullscreen");/* Canal que sigue en el video web (no en ExoPlayer): se gira igual que en el navegador */var _webLive="live"===ke.playerMode&&!(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive())&&!!((_peNow&&_peNow.videoWidth>0)||(se&&se.querySelector&&se.querySelector("iframe.xe-yt-frame")));if(_webLive&&_exoAvail&&isMobileViewport()){try{window.XeExoPlayer.setLandscapeMode(!0);}catch(_){}}if(_exoAvail&&!_webLive&&isMobileViewport()){root.classList.remove("xe-mobile-landscape-rot");try{window.XeExoPlayer.setLandscapeMode(!0);}catch(_){}setTimeout(function(){window.XeExoPlayer&&window.XeExoPlayer.syncBounds&&window.XeExoPlayer.syncBounds(!0);},40);}else if(isMobileViewport()&&window.innerWidth<window.innerHeight){root.classList.add("xe-mobile-landscape-rot");}var _ua=(typeof navigator!=="undefined"&&navigator.userAgent)||"";var _isWebView=/;\s*wv\)|Version\/[\d.]+.*Chrome\//i.test(_ua);if(!root.classList.contains("xe-device-tv")&&!_isWebView&&!window.__xeSkipBrowserFs){try{var fsPromise=null;if(root.requestFullscreen)fsPromise=root.requestFullscreen();else if(root.webkitRequestFullscreen)fsPromise=root.webkitRequestFullscreen();if(fsPromise&&typeof fsPromise.catch==="function")fsPromise.catch(function(){});}catch(_){}}if((!_exoAvail||_webLive)&&isMobileViewport()&&!window.__xeSkipBrowserFs){try{if(screen.orientation&&typeof screen.orientation.lock==="function"){var op=screen.orientation.lock("landscape");if(op&&typeof op.then==="function"){op.then(function(){if(window.innerWidth>=window.innerHeight)root.classList.remove("xe-mobile-landscape-rot");if(window.fitResolution)window.fitResolution();syncFullscreenButtons();if(!_wasVodPaused&&_peNow&&_peNow.paused&&!_peNow.ended){try{_peNow.play();}catch(_e){}}}).catch(function(){if(window.innerWidth<window.innerHeight)root.classList.add("xe-mobile-landscape-rot");syncFullscreenButtons();if(!_wasVodPaused&&_peNow&&_peNow.paused&&!_peNow.ended){try{_peNow.play();}catch(_e){}}});}}}catch(_){}}syncFullscreenButtons();pi();if(_exoActive){window.XeExoPlayer.syncBounds(!0);if(!_wasVodPaused&&window.XeExoPlayer.isPaused())window.XeExoPlayer.play();}else if(!_wasVodPaused&&_peNow&&_peNow.paused&&!_peNow.ended&&(!!_peNow.src||!!_peNow._hls||!!_peNow._hlsInstance)){setTimeout(function(){if(!_wasVodPaused&&_peNow&&_peNow.paused&&!_peNow.ended){try{_peNow.play();}catch(_e){}}},60);}}function exitPlayerMaximize(){ke._enteredViaMaximize=!1;ke._autoLandscapeFromDetail=!1;ke._autoLandscapeFromLive=!1;var _peNow=(typeof pe!=="undefined")?pe:null;var _exoActive=!!(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive());var _wasVodPaused=_exoActive?!!window.XeExoPlayer.isPaused():(_peNow?!!_peNow.paused:false);var root=document.documentElement;root.classList.remove("xe-true-fullscreen");root.classList.remove("xe-mobile-landscape-rot");if(window.XeExoPlayer&&window.XeExoPlayer.available&&window.XeExoPlayer.available()){try{window.XeExoPlayer.setLandscapeMode(!1);}catch(_){}setTimeout(function(){window.XeExoPlayer&&window.XeExoPlayer.syncBounds&&window.XeExoPlayer.syncBounds(!0);},40);}try{if(screen.orientation&&typeof screen.orientation.unlock==="function")screen.orientation.unlock();}catch(_){}try{if(document.fullscreenElement&&document.exitFullscreen){var ep=document.exitFullscreen();if(ep&&typeof ep.catch==="function")ep.catch(function(){});}else if(document.webkitFullscreenElement&&document.webkitExitFullscreen){document.webkitExitFullscreen();}}catch(_){}syncFullscreenButtons();if(_exoActive){window.XeExoPlayer.syncBounds(!0);if(!_wasVodPaused&&window.XeExoPlayer.isPaused())window.XeExoPlayer.play();}else if(!_wasVodPaused&&_peNow&&_peNow.paused&&!_peNow.ended&&(!!_peNow.src||!!_peNow._hls||!!_peNow._hlsInstance)){setTimeout(function(){if(!_wasVodPaused&&_peNow&&_peNow.paused&&!_peNow.ended){try{_peNow.play();}catch(_e){}}},60);}}function togglePlayerMaximize(){if("detail"===ke.screen){enterPlayerMaximize(!1,!0);return;}if(isPlayerMaximized()){if(ke._enteredViaMaximize||"live"===ke.playerMode){exitPlayerToMenu();}else{exitPlayerMaximize();}}else{enterPlayerMaximize(!1,!1);}}document.addEventListener("fullscreenchange",function(){if(!document.fullscreenElement&&!document.webkitFullscreenElement){document.documentElement.classList.remove("xe-mobile-landscape-rot");if(!isMobileViewport())document.documentElement.classList.remove("xe-true-fullscreen");try{if(screen.orientation&&typeof screen.orientation.unlock==="function")screen.orientation.unlock();}catch(_){}}syncFullscreenButtons();});document.addEventListener("webkitfullscreenchange",function(){if(!document.fullscreenElement&&!document.webkitFullscreenElement){document.documentElement.classList.remove("xe-mobile-landscape-rot");if(!isMobileViewport())document.documentElement.classList.remove("xe-true-fullscreen");try{if(screen.orientation&&typeof screen.orientation.unlock==="function")screen.orientation.unlock();}catch(_){}}syncFullscreenButtons();});function si(e){if("vod"!==ke.playerMode)return;var target=getVodCurrentTime()+e;if(en){if(!pe)return;an+=e;clearTimeout(nn);var dur=getVodDuration(),preview=Math.max(0,Math.min(dur,getVodCurrentTime()+an));oi(preview,dur);pi();li(e>0?"forward":"backward");nn=setTimeout(function(){sn();},320);return;}seekVodTo(target,!0);}function di(){if(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()){if(window.XeExoPlayer.isPaused()){window.XeExoPlayer.play();li("none");}else{window.XeExoPlayer.pause();li("pause");}syncPlayPauseButtons();pi();return;}if(pe){if(pe.paused){try{var e=pe.play();e&&e.catch&&e.catch(function(){})}catch(err){}li("none");syncPlayPauseButtons();pi();}else{try{pe.pause()}catch(err){}li("pause");syncPlayPauseButtons();pi();}}}function ci(){ke.infoTimer&&clearTimeout(ke.infoTimer),ke.infoTimer=null;if("detail"===ke.screen){var miniScreen=r("screen-player");if(miniScreen&&miniScreen.classList.contains("is-mini")){ke.infoTimer=setTimeout(function(){ke.infoTimer=null;if("detail"===ke.screen&&miniScreen.classList.contains("is-mini")&&!window.__vodScrubActive){ke.infobar=!1;miniScreen.classList.add("mini-controls-hidden")}},ei)}return}ke.infoTimer=setTimeout(function(){ke.infoTimer=null,"player"!==ke.screen||ke.channelsOpen||Vi||ji||ke.streamError||window.__vodScrubActive||(pe&&pe.paused&&"live"!==ke.playerMode)||ui()},ei)}function xeControlsVisible(){var spl=r("screen-player");if(spl&&spl.classList.contains("is-mini"))return!spl.classList.contains("mini-controls-hidden");if("vod"===ke.playerMode){var vb=r("player-vod-infobar"),tb=r("player-touch-bar");return!!(vb&&vb.classList.contains("is-active")&&!(tb&&tb.classList.contains("is-hidden-bar")))}return!!ke.infobar}function xeToggleControls(){xeControlsVisible()?ui():pi()}function pi(){if("player"===ke.screen&&ke.episodeBrowserOpen)return;ke.infobar=!0;(function(){var playerScreen=r("screen-player");if(playerScreen){playerScreen.classList.toggle("is-vod","vod"===ke.playerMode);playerScreen.classList.toggle("is-series","vod"===ke.playerMode&&!!ke.playerItem&&!!I(ke.playerItem));playerScreen.classList.remove("mini-controls-hidden");playerScreen.classList.remove("subtitles-controls-hidden");}})();syncPlayPauseButtons();syncFullscreenButtons();var ptb=r("player-touch-bar");ptb&&ptb.classList.remove("is-hidden-bar");"vod"===ke.playerMode?(ve&&(ve.classList.add("is-active"),ve.style.pointerEvents="auto"),de&&de.classList.remove("is-active")):(de&&de.classList.add("is-active"),ve&&(ve.classList.remove("is-active"),ve.style.pointerEvents="")),ci()}function ui(){ke.infoTimer&&(clearTimeout(ke.infoTimer),ke.infoTimer=null);if("detail"===ke.screen){var miniScreen=r("screen-player");if(miniScreen&&miniScreen.classList.contains("is-mini")){ke.infobar=!1;miniScreen.classList.add("mini-controls-hidden");miniScreen.classList.add("subtitles-controls-hidden");return;}ke.infobar=!0;ve&&ve.classList.add("is-active");return;}ke.infobar=!1;var playerScreen=r("screen-player");playerScreen&&playerScreen.classList.add("subtitles-controls-hidden");var ptb=r("player-touch-bar");ptb&&ptb.classList.add("is-hidden-bar");de&&de.classList.remove("is-active"),ve&&ve.classList.remove("is-active"),"player"===ke.screen&&ke.focus&&((ke.focus.classList&&ke.focus.classList.contains("pi-star"))||s(ke.focus,".player-vod-infobar"))&&Fe(se)}function fi(){pi()}function vi(){ui()}var hi=null,mi=null,gi=null,yi=null,bi=null,Ci=null,wi=null,Si=null,xi=null,_i=null,Li=null,ki=null,Ii=null,Ti=null,Ei=null,Mi=null,qi=null,Oi=null,Ai=null,Di=null,Pi=null,Ni=null,Ri=null,Ui=null,Fi=null,Bi=null,Hi=null,zi=null,Vi=!1,ji=!1,Wi=null,$i=0,Xi=!1,Qi=null,Gi=!0,Ji=!1,Ki=0,Yi="normal",Zi="white",ea=["cover","contain","16-9","4-3"][ke.playback&&ke.playback.screen]||"contain",ta=[],ia={},aa={},na=null;try{var _subSaved=localStorage.getItem("xuper_subtitles_enabled");if(_subSaved==="false"){Gi=false;}else{Gi=true;}var _stySaved=localStorage.getItem("xuper_sub_style");if(_stySaved)Zi=_stySaved;var _szSaved=localStorage.getItem("xuper_sub_size");if(_szSaved)Yi=_szSaved;}catch(e){}function ra(e){if(!e)return 0;var m=String(e).trim().match(/(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?/);if(!m)return 0;var h=m[1]?parseInt(m[1],10):0,mi=parseInt(m[2],10)||0,s=parseInt(m[3],10)||0,ms=m[4]?(m[4]+"00").slice(0,3):"0";return h*3600+mi*60+s+(parseInt(ms,10)||0)/1000;}function oa(e){var t=++Ki;if(!e||!e.url||window.__subtitlesEnabled===false||!Gi){ta=[];window.__lastLoadedSubUrl=null;var subEls=[zi||r("player-subtitles"),r("subtitle-layer")];for(var sIdx=0;sIdx<subEls.length;sIdx++){if(subEls[sIdx]){subEls[sIdx].innerHTML="";subEls[sIdx].hidden=true;subEls[sIdx].style.display="none";}}return;}var primarySub=r("subtitle-layer")||zi||r("player-subtitles");var secondarySub=(primarySub&&primarySub.id==="subtitle-layer")?(zi||r("player-subtitles")):null;if(secondarySub&&secondarySub!==primarySub){secondarySub.innerHTML="";secondarySub.hidden=true;secondarySub.style.display="none";}if(primarySub){primarySub.hidden=false;primarySub.style.display="";}if(e.url===window.__lastLoadedSubUrl&&ta&&ta.length){la();sa(getVodCurrentTime());return;}function fetchSubUrl(fetchUrl,triedRelay){try{var i=new XMLHttpRequest;i.open("GET",fetchUrl,!0);i.onload=function(){if(t!==Ki||window.__subtitlesEnabled===false||!Gi)return;if((i.status===0||(i.status>=200&&i.status<300))&&i.responseText){window.__lastLoadedSubUrl=e.url;ta=(window.CollateralSubtitles&&window.CollateralSubtitles.parse)?window.CollateralSubtitles.parse(i.responseText):function(raw){var cues=[];if(!raw)return cues;var norm=raw.replace(/\r\n/g,"\n").replace(/\r/g,"\n").replace(/^\uFEFF?WEBVTT[^\n]*\n+/i,"");var blks=norm.split(/\n\s*\n/);for(var b=0;b<blks.length;b++){var lns=blks[b].trim().split("\n");if(!lns.length)continue;var tIdx=-1;for(var l=0;l<lns.length;l++)if(lns[l].indexOf("-->")!==-1){tIdx=l;break;}if(tIdx===-1)continue;var p=lns[tIdx].split("-->");if(p.length<2)continue;var st=ra(p[0]),en=ra(p[1]);if(en<=st)continue;var txt=lns.slice(tIdx+1).join("\n").replace(/<br\s*\/?>/gi,"\n").replace(/<\/?[a-z][^<>]*>/gi,"").trim();if(txt)cues.push({start:st,end:en,text:txt});}return cues;}(i.responseText);la();sa(getVodCurrentTime());}else if(!triedRelay&&window.XuperRelay&&window.XuperRelay.wrapSubtitleUrl){var ru=window.XuperRelay.wrapSubtitleUrl(e.url);if(ru&&ru!==fetchUrl)fetchSubUrl(ru,true);}};i.onerror=function(){if(t!==Ki)return;if(window.XuperRelay&&window.XuperRelay.markStreamHostBlocked)window.XuperRelay.markStreamHostBlocked(e.url);if(!triedRelay&&window.XuperRelay&&window.XuperRelay.wrapSubtitleUrl){var ru=window.XuperRelay.wrapSubtitleUrl(e.url);if(ru&&ru!==fetchUrl)fetchSubUrl(ru,true);}};i.send();}catch(err){console.warn("[oa subtitle error]",err);}}var rly=window.XuperRelay;var firstU=(rly&&rly.isStreamHostBlocked&&rly.isStreamHostBlocked(e.url)&&rly.wrapSubtitleUrl)?rly.wrapSubtitleUrl(e.url):e.url;fetchSubUrl(firstU,firstU!==e.url);}function la(){zi=zi||r("player-subtitles");var sl=r("subtitle-layer");var els=[zi,sl];for(var i=0;i<els.length;i++){var elNode=els[i];if(elNode){elNode.classList.remove("size-small","size-normal","size-big");elNode.classList.add("size-"+(Yi||"normal"));elNode.classList.remove("color-white","color-yellow","color-black");elNode.classList.add("color-"+(Zi||"white"));}}}function sa(e){var primarySub=r("subtitle-layer")||zi||r("player-subtitles");var secondarySub=(primarySub&&primarySub.id==="subtitle-layer")?(zi||r("player-subtitles")):null;if(secondarySub&&secondarySub!==primarySub&&secondarySub.innerHTML!==""){secondarySub.innerHTML="";secondarySub.hidden=true;secondarySub.style.display="none";}if(!Gi||window.__subtitlesEnabled===false){if(primarySub&&primarySub.innerHTML!==""){primarySub.innerHTML="";primarySub.hidden=true;primarySub.style.display="none";}return;}if(!ta||!ta.length)return;var t=null,ci=sa._i|0;if(sa._c!==ta){sa._c=ta;ci=0;}if(ci<ta.length&&e>=ta[ci].start&&e<=ta[ci].end)t=ta[ci];else if(ci+1<ta.length&&e>=ta[ci+1].start&&e<=ta[ci+1].end){t=ta[ci+1];sa._i=ci+1;}else{for(var i=0;i<ta.length;i++)if(e>=ta[i].start&&e<=ta[i].end){t=ta[i];sa._i=i;break;}}if(t&&primarySub){var cueTxt=String(t.text||"");if(primarySub._xeCueTxt!==cueTxt){while(primarySub.firstChild)primarySub.removeChild(primarySub.firstChild);var cSpan=document.createElement("span");cSpan.className="player-subtitles-text";var cLines=cueTxt.split(/\r?\n/);for(var cli=0;cli<cLines.length;cli++){if(cli>0)cSpan.appendChild(document.createElement("br"));cSpan.appendChild(document.createTextNode(cLines[cli]));}primarySub.appendChild(cSpan);primarySub._xeCueTxt=cueTxt;}primarySub.hidden=false;primarySub.style.display="block";}else if(primarySub&&(primarySub._xeCueTxt||primarySub.innerHTML!=="")){primarySub._xeCueTxt="";primarySub.innerHTML="";}}window.__xeRenderExternalCueText=function(cueTxt){var primarySub=r("subtitle-layer")||zi||r("player-subtitles");if(!primarySub)return;if(!Gi||window.__subtitlesEnabled===false||!cueTxt){if(primarySub._xeCueTxt||primarySub.innerHTML!==""){primarySub._xeCueTxt="";primarySub.innerHTML="";primarySub.hidden=true;primarySub.style.display="none";}return;}if(primarySub._xeCueTxt!==cueTxt){while(primarySub.firstChild)primarySub.removeChild(primarySub.firstChild);var cSpan=document.createElement("span");cSpan.className="player-subtitles-text";var cLines=String(cueTxt).split(/\r?\n/);for(var cli=0;cli<cLines.length;cli++){if(cli>0)cSpan.appendChild(document.createElement("br"));cSpan.appendChild(document.createTextNode(cLines[cli]));}primarySub.appendChild(cSpan);primarySub._xeCueTxt=cueTxt;}primarySub.hidden=false;primarySub.style.display="block";};function da(){return"detail"===ke.screen?ke.detail||null:ke.playerItem||ke.detail||null}var ca={};function pa(e){return e&&(e.seriesId||e.id)||""}function ua(e){var t=pa(e);ke.streamMode=(t&&Object.prototype.hasOwnProperty.call(ca,t))?(ca[t]?"smooth":"normal"):xeDefaultStreamMode()}function xeDefaultStreamMode(){try{return"smooth"===localStorage.getItem("xuper_default_stream")?"smooth":"normal";}catch(_){return"normal";}}function fa(e,t){var i=pa(e);ke.streamMode=t?"smooth":"normal",i&&(ca[i]=!!t)}function va(){$i=0,Xi=!1,Qi=null;window.__xeLastCaSig="";if("undefined"!==typeof xeAutoSubsAttemptedKey)xeAutoSubsAttemptedKey="";"function"===typeof xeClearBoostSilenceWatchdog&&xeClearBoostSilenceWatchdog();if(pe&&pe.__xeAudioGraph&&pe.__xeAudioGraph.gain){try{pe.__xeAudioGraph.gain.gain.value=1;pe.__xeAudioGraph.active=false;}catch(_){}}"function"===typeof xeAutoSubsStop&&xeAutoSubsStop();var savedSub=true;try{if(localStorage.getItem('xuper_subtitles_enabled')==='false')savedSub=false;}catch(e){}Gi=(ke.playback&&ke.playback.subtitle!==false)&&savedSub;Ji=!1;Ki++;ke.trackIndex=0;ta=[];zi=zi||r("player-subtitles");zi&&(zi.innerHTML="");var sl=r("subtitle-layer");sl&&(sl.innerHTML="");window.__subtitlesEnabled=Gi;la();}function ha(e){return e&&I(e)?"player"===ke.screen&&ke.playerEpisode?ke.playerEpisode:ke.detailEpisode?ke.detailEpisode:e.episodes&&e.episodes[0]||null:null}function ma(e){if(!e)return"";var t=ha(e);return t&&t.id?t.id:e.id||""}function ga(e,t){if(t=t||function(){},!e)return t(null);var i=ma(e);if(!i)return t(null);if(ia[i])return Ca(ia[i]),t(ia[i]);if(aa[i])aa[i].push(t);else{aa[i]=[t];var a=ha(e),n={contentId:i},r=e.seasonId||e.id;a&&a.id&&r&&a.id!==r&&(n.seriesContentId=r),D("mediaInfo",n,function(e,t){var a=aa[i]||[];delete aa[i];var n=!e&&t&&!1!==t.returnValue?t:null;n&&(ia[i]=n,Ca(n));for(var r=0;r<a.length;r++)try{a[r](n)}catch(e){}})}}function ya(e){var t=(e||"").split(/[,\/;|]/);var latIdx=-1,espIdx=-1,genIdx=-1;for(var i=0;i<t.length;i++){var seg=t[i].trim().toLowerCase();if(/es[-_]?(419|mx|ar|co|pe|cl|lat)|esl|latino/i.test(seg)){if(latIdx<0)latIdx=i;}else if(/es[-_]?es|castell|esp(?!l)|spain|españa/i.test(seg)){if(espIdx<0)espIdx=i;}else if(/^(spa|es|spanish|español)$/i.test(seg)){if(genIdx<0)genIdx=i;}}if(latIdx>=0)return latIdx;if(espIdx>=0)return espIdx;if(genIdx>=0)return genIdx;return 0;}function ba(e){for(var t=[],i=e&&e.subtitles||[],a=0;a<i.length;a++)t.push({lang:i[a].lang,url:i[a].url,format:i[a].format});return t.sort(function(e,t){return(/^(es|spa|esp)$/i.test(e.lang||"")?0:1)-(/^(es|spa|esp)$/i.test(t.lang||"")?0:1)}),t}function xeApplySubtitleTrack(e){if(!e)return;la();if(pe&&pe._hls)pe._hls.subtitleDisplay=true;if(e.generated){if(e.catalogAlt&&e.url&&(!e.cues||!e.cues.length)&&window.XeAutoSubs&&typeof window.XeAutoSubs.loadTrack==="function"){showPlayerToast("Cargando subtítulo alternativo…");window.XeAutoSubs.loadTrack(pe,e).then(function(){if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()&&window.CactusAVPlay.selectExternalTrackIndex){window.CactusAVPlay.selectExternalTrackIndex(e._index);}updatePsvSubtitles();Va();}).catch(function(){showPlayerToast("No se pudo cargar este subtítulo alternativo");});}else if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()&&window.CactusAVPlay.selectExternalTrackIndex){window.CactusAVPlay.selectExternalTrackIndex(e._index);}else if(pe&&pe._captions&&pe._captions.select){pe._captions.select(e._index);}if(pe&&pe._hls){pe._hls.subtitleTrack=-1;pe._hls.subtitleDisplay=false;}if(pe&&pe.textTracks){for(var gtt=0;gtt<pe.textTracks.length;gtt++)pe.textTracks[gtt].mode="disabled";}ta=[];Ki++;window.__lastLoadedSubUrl=null;var genLayer=r("subtitle-layer");if(genLayer){genLayer.hidden=false;genLayer.style.display="";}}else if(void 0!==e.exoIndex&&window.XeExoPlayer&&window.XeExoPlayer.setTextTrack){ta=[];Ki++;window.__lastLoadedSubUrl=null;window.XeExoPlayer.setTextTrack(e.exoIndex);}else if(void 0!==e.avIndex&&window.CactusAVPlay&&window.CactusAVPlay.setSubtitleTrack){ta=[];Ki++;window.__lastLoadedSubUrl=null;window.CactusAVPlay.setSubtitleTrack(e.avIndex);}else if(void 0!==e.hlsIndex&&pe&&pe._hls){ta=[];Ki++;window.__lastLoadedSubUrl=null;pe._hls.subtitleDisplay=true;pe._hls.subtitleTrack=e.hlsIndex;}else if(void 0!==e.textTrackIndex&&pe&&pe.textTracks){ta=[];Ki++;window.__lastLoadedSubUrl=null;for(var tti=0;tti<pe.textTracks.length;tti++)pe.textTracks[tti].mode=tti===e.textTrackIndex?"showing":"disabled";}else if(e.url){if(window.XeExoPlayer&&window.XeExoPlayer.setTextTrack)window.XeExoPlayer.setTextTrack(-1);var handledExt=false;if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()){if(window.CactusAVPlay.setSubtitleTrack)window.CactusAVPlay.setSubtitleTrack(-1);if(window.CactusAVPlay.selectExternalSubtitle&&window.CactusAVPlay.selectExternalSubtitle(e.url,e.lang))handledExt=true;}if(!handledExt&&pe&&pe._captions&&pe._captions.select){var _ci=typeof e._index==="number"?e._index:-1;if(_ci<0&&pe._captions.tracks){for(var _cj=0;_cj<pe._captions.tracks.length;_cj++){var _ct=pe._captions.tracks[_cj];if(_ct&&_ct.url===e.url){_ci=_cj;break;}}}if(_ci<0&&pe._captions.tracks&&e.lang){for(var _ck=0;_ck<pe._captions.tracks.length;_ck++){var _cu=pe._captions.tracks[_ck];if(_cu&&String(_cu.lang||"").toLowerCase()===String(e.lang).toLowerCase()){_ci=_ck;break;}}}if(_ci>=0){pe._captions.select(_ci);handledExt=true;}}if(handledExt){ta=[];Ki++;window.__lastLoadedSubUrl=null;var slNode=r("subtitle-layer");if(slNode){slNode.hidden=false;slNode.style.display="";}if(zi&&zi!==slNode){zi.innerHTML="";zi.hidden=true;zi.style.display="none";}}else{oa(e);}}}/* ===== Subtítulos automáticos (respaldo opcional) =====
   Los subtítulos originales del video funcionan exactamente igual que siempre.
   Este respaldo está APAGADO por defecto: solo existe si se activa el interruptor
   "Subtítulos automáticos" dentro de Idioma, y únicamente arranca cuando el video
   no trae ninguna pista propia. Usa xe-auto-subs.mjs (reconocimiento local). */
var XE_AUTOSUBS_KEY="xuper_auto_subs_enabled",xeAutoSubsTimer=null,xeAutoSubsScheduledKey="",xeAutoSubsScheduledAt=0,xeAutoSubsScheduledWait=0,xeAutoSubsAttemptedKey="";
function xeAutoSubsEnabled(){try{return localStorage.getItem(XE_AUTOSUBS_KEY)==="true";}catch(err){return!1;}}
function xeAutoSubsCapable(){
  return!!(window.XeAutoSubs&&pe&&"vod"===ke.playerMode);
}
/* Pistas propias del video que ya están en español: solo entonces el respaldo no hace falta. */
/* Clave del video actual para ligar las pistas automáticas a SU título/episodio (misma que usa xeAutoSubsStart). */
function xeAutoSubsCacheKey(){
  var item=ke.playerItem||{},ep=ke.playerEpisode||null;
  return String(item.id||item.contentId||item.title||"vod")+"::"+String(ep&&(ep.id||ep.number||ep.seriesNumber)||"");
}
function xeNativeSpanishCount(){
  var nat=getAvailableSubtitleTracks(!0),c=0;
  for(var i=0;i<nat.length;i++){if(xeIsSpanishSubtitleLabel(nat[i].lang)||xeIsSpanishSubtitleLabel(nat[i].label))c++;}
  return c;
}
function xeAutoSubsRunning(){return!!(window.XeAutoSubs&&pe&&window.XeAutoSubs.isRunning(pe));}
function xeAutoSubsStop(){
  if(xeAutoSubsTimer){clearTimeout(xeAutoSubsTimer);xeAutoSubsTimer=null;}
  xeAutoSubsScheduledKey="";xeAutoSubsScheduledAt=0;xeAutoSubsScheduledWait=0;
  if(window.XeAutoSubs&&pe)window.XeAutoSubs.stop(pe);
}
function xeAutoSubsDiscardTrack(){
  var avExt=window.CactusAVPlay&&window.CactusAVPlay.getExternalCaptions?window.CactusAVPlay.getExternalCaptions():null;
  if(Qi&&Qi.generated){
    Qi=null;
    if(pe&&pe._captions&&pe._captions.select)pe._captions.select(-1);
    if(avExt&&avExt.select)avExt.select(-1);
    var layer=r("subtitle-layer");
    if(layer){layer.innerHTML="";layer.hidden=!0;layer.style.display="none";}
  }
  var capLists=[pe&&pe._captions&&pe._captions.tracks,avExt&&avExt.tracks];
  for(var cl=0;cl<capLists.length;cl++){
    var arr=capLists[cl];
    if(Array.isArray(arr)){
      for(var gi=arr.length-1;gi>=0;gi--){
        if(arr[gi]&&arr[gi].generated)arr.splice(gi,1);
      }
    }
  }
}
function xeAutoSubsStart(){
  if(!xeAutoSubsEnabled()||!xeAutoSubsCapable()||xeAutoSubsRunning())return;
  if(xeNativeSpanishCount()>0)return; /* el video ya trae subtítulos en español */
  xeAutoSubsAttemptedKey="function"===typeof xeVodKey?xeVodKey(ke.playerItem,ke.playerEpisode):xeAutoSubsCacheKey();
  var item=ke.playerItem||{},ep=ke.playerEpisode||null;
  var itemKey=String(item.id||item.contentId||item.title||"vod");
  var episodeKey=String(ep&&(ep.id||ep.number||ep.seriesNumber)||"");
  var isSer="function"===typeof I?!!I(item):!!(ep||(item.episodes&&item.episodes.length)||(item.seasons&&item.seasons.length));
  var seasonNum="function"===typeof xeSeasonNumber&&item?Number(xeSeasonNumber(item))||0:0;
  var epNum=0;
  if(ep){var epList=item.episodes||[],epIdx=epList.indexOf(ep);epNum=xeEpisodeNumber(ep,epIdx>=0?epIdx:0);}
  var isNativeAv=!!(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive());
  showPlayerToast("Buscando subtítulos gratuitos en catálogo…");
  window.XeAutoSubs.start(pe,{
    cacheKey:itemKey+"::"+episodeKey+"::s"+seasonNum+"e"+epNum,
    title:"okru"===item._web?"":String(item.title||item.name||""),
    originalTitle:"okru"===item._web?"":String(item.originalTitle||item.original_title||""),
    alias:"okru"===item._web?"":String(item.alias||""),
    year:String(item.year||item.releaseYear||"").slice(0,4),
    isSeries:isSer,
    season:seasonNum,
    episode:epNum,
    imdbId:String(item.imdbId||item.imdb_id||""),
    isNativePlayer:isNativeAv,
    getCurrentTime:isNativeAv&&window.CactusAVPlay.getCurrentPosition?function(){return window.CactusAVPlay.getCurrentPosition();}:("function"===typeof getVodCurrentTime?getVodCurrentTime:function(){return Number(pe&&pe.currentTime)||0;}),
    attachTracks:isNativeAv&&window.CactusAVPlay.ensureExternalCaptions?function(){return window.CactusAVPlay.ensureExternalCaptions();}:null,
    getDuration:isNativeAv&&window.CactusAVPlay.getDuration?function(){return window.CactusAVPlay.getDuration();}:function(){var d=Number(pe&&pe.duration)||0;if(d>0&&isFinite(d))return d;var epD=ke.playerEpisode&&ke.playerEpisode.duration?ai(ke.playerEpisode.duration):0;if(epD>0)return epD;var itD=ke.playerItem&&ke.playerItem.duration?ai(ke.playerItem.duration):0;return itD>0?itD:0;},
    translateUrl:(window.XuperRelay&&window.XuperRelay.relayBase&&window.XuperRelay.relayBase())?window.XuperRelay.relayBase()+"/translate":"",
    resolveImdbId:"okru"!==item._web&&"function"===typeof xeResolveVodImdbId?function(){return xeResolveVodImdbId(item,ep);}:null,
    onStatus:function(message){showPlayerToast(message);},
    onTrack:function(track){
      if(!xeAutoSubsEnabled()||xeNativeSpanishCount()>0||(Ji&&Qi&&!Qi.generated))return false;
      Qi=track;Gi=true;Ji=true;window.__subtitlesEnabled=true;
      try{localStorage.setItem("xuper_subtitles_enabled","true");}catch(_e){}
      if(ke.playback)ke.playback.subtitle=true;
      saveGlobalPlaybackPrefs();
      var subEls=[r("player-subtitles"),r("subtitle-layer")];
      for(var si=0;si<subEls.length;si++)if(subEls[si]){subEls[si].hidden=false;subEls[si].style.display="";}
      xeApplySubtitleTrack(track);updatePsvSubtitles();Va();
      return true;
    }
  }).catch(function(err){
    showPlayerToast(err&&err.message||"No se pudieron cargar subtítulos automáticos");
    xeSyncAutoSubsUi();
  });
  xeSyncAutoSubsUi();
}
function xeAutoSubsSchedule(delayMs){
  if(!xeAutoSubsEnabled()||!xeAutoSubsCapable()||xeAutoSubsRunning())return;
  if(xeNativeSpanishCount()>0)return;
  var key="function"===typeof xeVodKey?xeVodKey(ke.playerItem,ke.playerEpisode):"";
  if(key&&xeAutoSubsAttemptedKey===key)return;
  var wait="number"===typeof delayMs&&delayMs>=0?delayMs:5e3;
  if(xeAutoSubsTimer&&xeAutoSubsScheduledKey===key){
    var remaining=Math.max(0,(xeAutoSubsScheduledAt+xeAutoSubsScheduledWait)-Date.now());
    if(wait>=remaining-50)return;
  }
  if(xeAutoSubsTimer){clearTimeout(xeAutoSubsTimer);xeAutoSubsTimer=null;}
  xeAutoSubsScheduledKey=key;xeAutoSubsScheduledAt=Date.now();xeAutoSubsScheduledWait=wait;
  /* Las pistas propias del video (HLS/MP4) pueden tardar unos segundos en aparecer: esperar antes de usar el respaldo. */
  xeAutoSubsTimer=setTimeout(function(){
    xeAutoSubsTimer=null;xeAutoSubsScheduledKey="";xeAutoSubsScheduledAt=0;xeAutoSubsScheduledWait=0;
    var now="function"===typeof xeVodKey?xeVodKey(ke.playerItem,ke.playerEpisode):"";
    if(now!==key||(Ji&&!Gi)||xeNativeSpanishCount()>0)return;
    xeAutoSubsStart();
  },wait);
}
function xeAutoSubsSetEnabled(on){
  try{localStorage.setItem(XE_AUTOSUBS_KEY,on?"true":"false");}catch(err){}
  if(on){
    xeAutoSubsAttemptedKey="";
    Ji=false;Gi=true;window.__subtitlesEnabled=true;
    if(xeNativeSpanishCount()===0){if(pe&&pe._hls){pe._hls.subtitleTrack=-1;pe._hls.subtitleDisplay=false;}if(pe&&pe.textTracks){for(var ott=0;ott<pe.textTracks.length;ott++)pe.textTracks[ott].mode="disabled";}}
    try{localStorage.setItem("xuper_subtitles_enabled","true");}catch(err){}
    if(ke.playback){ke.playback.subtitle=true;"function"===typeof saveGlobalPlaybackPrefs&&saveGlobalPlaybackPrefs();}
    var subOnEls=[r("player-subtitles"),r("subtitle-layer")];
    for(var soi=0;soi<subOnEls.length;soi++)if(subOnEls[soi]){subOnEls[soi].hidden=false;subOnEls[soi].style.display="";}
    if("vod"!==ke.playerMode)showPlayerToast("Subtítulos automáticos activados para películas y series sin subtítulos");
    else if(!xeAutoSubsCapable())showPlayerToast("Este dispositivo no permite subtítulos automáticos");
    else if(xeNativeSpanishCount()>0)showPlayerToast("Este video ya trae subtítulos en español; el respaldo se usará solo si no los trae");
    else xeAutoSubsStart();
  }else{
    xeAutoSubsStop();
    xeAutoSubsDiscardTrack();
    showPlayerToast("Subtítulos automáticos desactivados");
  }
  xeSyncAutoSubsUi();
  if("function"===typeof updatePsvSubtitles)updatePsvSubtitles();
  if("function"===typeof Va)Va();
}
function xeSyncAutoSubsUi(){
  var on=xeAutoSubsEnabled(),vod="vod"===ke.playerMode;
  var row=r("dps-row-autosubs");
  if(row)row.classList.toggle("is-hidden",!vod);
  var sw=r("dps-autosubs-switch");
  if(sw){
    sw.classList.toggle("is-on",on);
    sw.setAttribute("aria-pressed",on?"true":"false");
    sw.setAttribute("aria-checked",on?"true":"false");
    var tx=sw.querySelector(".dps-switch-text");if(tx)tx.textContent=on?"ON":"OFF";
  }
  var pb=r("psv-btn-autosubs");
  if(pb){
    pb.classList.toggle("is-selected",on);
    var chk=pb.querySelector(".psv-check");if(chk)chk.style.display=on?"inline-block":"none";
    if(pb.lastChild)pb.lastChild.nodeValue="Subtítulos automáticos (respaldo): "+(on?"ON":"OFF");
  }
}
function xeBindAutoSubsSwitch(){
  var sw=r("dps-autosubs-switch");
  if(!sw)return;
  sw._hasDirectClick=!0;
  sw._activate=function(){
    if(Date.now()-(sw._lastToggleTs||0)<350)return;
    sw._lastToggleTs=Date.now();
    xeAutoSubsSetEnabled(!xeAutoSubsEnabled());
  };
  sw.onclick=function(ev){if(ev){ev.preventDefault();ev.stopPropagation();}Fe(sw,!0);sw._activate();};
  sw.setAttribute("role","switch");
  if(document.documentElement.classList.contains("xe-device-tv"))sw.setAttribute("tabindex","0");
  xeSyncAutoSubsUi();
}
function xeAppendPsvAutoSubs(row){
  if(!row||"vod"!==ke.playerMode)return;
  var on=xeAutoSubsEnabled();
  var btn=n("button","psv-btn focusable"+(on?" is-selected":""));
  btn.id="psv-btn-autosubs";
  btn.setAttribute("role","switch");
  var chk=n("span","psv-check","✔");chk.style.display=on?"inline-block":"none";
  btn.appendChild(chk);
  btn.appendChild(document.createTextNode("Subtítulos automáticos (respaldo): "+(on?"ON":"OFF")));
  btn._activate=function(){
    xeAutoSubsSetEnabled(!xeAutoSubsEnabled());
    var nb=r("psv-btn-autosubs");if(nb)Fe(nb,!0);
    wa();
  };
  row.appendChild(btn);
}
function xeIsSpanishSubtitleLabel(value){var parts=String(value||"").toLowerCase().replace(/_/g,"-").split(/[,\/;|]/);for(var i=0;i<parts.length;i++){var code=parts[i].trim().replace(/[\(\)\[\]]+/g," ").replace(/\s+/g," ").trim();if(!code)continue;if(/^(es|spa|spanish|espanol|español|es-419|es-mx|es-ar|es-co|es-pe|es-cl|es-es|es-lat|esl|spl|latino|castellano)\b/.test(code))return true;if(/\b(spanish|espanol|español|castellano|latino|es-419|es-es|es-mx|es-lat|spl|esl)\b/.test(code))return true;}return false;}function Ca(e){var savedSub=true;try{if(localStorage.getItem('xuper_subtitles_enabled')==='false')savedSub=false;}catch(err){}var autoOn="function"===typeof xeAutoSubsEnabled&&xeAutoSubsEnabled();var nativeT=getAvailableSubtitleTracks(!0);var hasNativeEs=false;for(var nsi=0;nsi<nativeT.length;nsi++){var checkEs="function"===typeof xeIsSpanishSubtitleLabel?xeIsSpanishSubtitleLabel:function(v){return/^(es|spa|latino|castellano)/.test(String(v||"").toLowerCase());};if(checkEs(nativeT[nsi].lang)||checkEs(nativeT[nsi].label)){hasNativeEs=true;break;}}if(hasNativeEs){"function"===typeof xeAutoSubsStop&&xeAutoSubsStop();"function"===typeof xeAutoSubsDiscardTrack&&xeAutoSubsDiscardTrack();}if((!savedSub||(ke.playback&&ke.playback.subtitle===false))&&!(autoOn&&!Ji&&!hasNativeEs)){Gi=false;window.__subtitlesEnabled=false;oa(null);if(pe&&pe._hls){pe._hls.subtitleTrack=-1;pe._hls.subtitleDisplay=false;}if(pe&&pe.textTracks){for(var dtt=0;dtt<pe.textTracks.length;dtt++)pe.textTracks[dtt].mode="disabled";}"function"===typeof Va&&Va();return;}Gi=true;window.__subtitlesEnabled=true;var t=getAvailableSubtitleTracks();if(!t.length){oa(null);if(pe&&pe._hls){pe._hls.subtitleTrack=-1;pe._hls.subtitleDisplay=false;}if(pe&&pe.textTracks){for(var ett=0;ett<pe.textTracks.length;ett++)pe.textTracks[ett].mode="disabled";}var quickDelay=(pe&&(!pe.paused||Number(pe.readyState)>=2))?1200:4500;"function"===typeof xeAutoSubsSchedule&&xeAutoSubsSchedule(quickDelay);"function"===typeof Va&&Va();return;}if(autoOn&&!Ji&&!hasNativeEs){var genSub=null;for(var gi=0;gi<t.length;gi++){if(t[gi]&&t[gi].generated&&!t[gi].catalogAlt){genSub=t[gi];break;}}if(genSub){if(Qi!==genSub){Qi=genSub;xeApplySubtitleTrack(Qi);}"function"===typeof Va&&Va();return;}Qi=null;oa(null);if(pe&&pe._hls){pe._hls.subtitleTrack=-1;pe._hls.subtitleDisplay=false;}if(pe&&pe.textTracks){for(var ntt=0;ntt<pe.textTracks.length;ntt++)pe.textTracks[ntt].mode="disabled";}var delayNoEs=(pe&&(!pe.paused||Number(pe.readyState)>=2))?1200:2500;"function"===typeof xeAutoSubsSchedule&&xeAutoSubsSchedule(delayNoEs);"function"===typeof Va&&Va();return;}var hasRealOrig=nativeT.length>0;if(!Qi||!Ji||(Qi.generated&&hasRealOrig)){var defSub=null;for(var si=0;si<t.length;si++){var checkTrack="function"===typeof xeIsSpanishSubtitleLabel?xeIsSpanishSubtitleLabel:function(v){return/^(es|spa|latino|castellano)/.test(String(v||"").toLowerCase());};if(checkTrack(t[si].lang)||checkTrack(t[si].label)){defSub=t[si];break;}}Qi=defSub||t[0];}Qi&&xeApplySubtitleTrack(Qi);"function"===typeof Va&&Va();}function wa(){Wi&&clearTimeout(Wi),Wi=setTimeout(function(){xa()},8e3)}function Sa(){(hi||Xa(),hi)&&(Vi=!0,ji=!1,ui(),_a(),hi.classList.add("is-active"),zi&&zi.classList.add("shift-up"),(r("subtitle-layer")&&r("subtitle-layer").classList.add("shift-up")),ga(ke.playerItem,function(){Vi&&_a()}),wa(),I(ke.playerItem)&&Li?Fe(Li):(function(){var selAudio=Si?Si.querySelector(".psv-btn.is-selected"):null;if(selAudio)Fe(selAudio);else if(bi)Fe(bi);})())}function xa(){Wi&&(clearTimeout(Wi),Wi=null),Vi=!1,hi&&hi.classList.remove("is-active"),zi&&zi.classList.remove("shift-up");var slRem=r("subtitle-layer");slRem&&slRem.classList.remove("shift-up"),"player"!==ke.screen||ji||Fe(se)}function _a(){var e=ke.focus?s(ke.focus,".psv-row"):null,t=e?e.id:"",i=e&&ke.focus?ke.focus.textContent:"";if(ka(),function(){if(!Si)return;Si.classList.remove("is-hidden")}(),updatePsvAudio(),"function"===typeof xeSyncAudioBoostUI&&xeSyncAudioBoostUI(),updatePsvSubtitles(),Ra(),Ua(),La(),Vi&&t&&hi)for(var a=hi.querySelectorAll(".psv-row"),n=0;n<a.length;n++)if(a[n].id===t){for(var r=a[n].querySelectorAll(".focusable"),o=null,l=0;l<r.length;l++)if(r[l].textContent===i){o=r[l];break}var d=o||Be(a[n]);d&&Fe(d,!0);break}}function La(){if(Vi&&hi){for(var e=hi.querySelectorAll(".psv-row"),t=0;t<e.length;t++)e[t].classList.remove("is-row-focused");var i=ke.focus?s(ke.focus,".psv-row"):null;i&&i.classList.add("is-row-focused")}}function ka(){if(gi){var e=ke.playerItem;if(e&&I(e)){if(gi.style.display="block",yi){o(yi);var t=Ia(e),i=t[ke.playerSeasonIndex]||t[0],a=i&&i.id===(e.seasonId||e.id)&&e.episodes&&e.episodes.length?e.episodes:i&&i._episodes||e.episodes||[];if(a.length){for(var r=0,l=0;l<a.length;l++)if(ke.playerEpisode&&(a[l].id===ke.playerEpisode.id||a[l].number===ke.playerEpisode.number)){r=l;break}var s=Nt(a.length);(void 0===ke.playerEpisodeRange||ke.playerEpisodeRange>=s.length)&&(ke.playerEpisodeRange=Math.floor(r/20));for(var d=s[ke.playerEpisodeRange]||s[0],c=n("div","psv-episode-numbers"),p=d.start;p<d.end;p++)(function(e,t){var i=String(void 0!==e.number&&null!==e.number?e.number:t+1),a=n("button","psv-ep-btn focusable"+(t===r?" is-selected":""),i);a._activate=function(){Da(e)},c.appendChild(a)})(a[p],p);yi.appendChild(c);for(var u=n("div","psv-episode-ranges"),f=0;f<s.length;f++)(function(e,t){var i=n("button","psv-range-btn focusable"+(e===ke.playerEpisodeRange?" is-selected":""),t.start+1+"-"+t.end);i._activate=function(){ke.playerEpisodeRange=e,ka();var t=yi.querySelector(".psv-ep-btn");t&&Fe(t)},u.appendChild(i)})(f,s[f]);yi.appendChild(u)}else yi.appendChild(n("div","psv-selection-empty","Temporadas y episodios"))}}else gi.style.display="none"}}/* Aplica el detalle de otra temporada sin perder la lista de temporadas: B() copiaría
   los arreglos vacíos del item. Rechaza respuestas de otro título (catálogo de respaldo). */
function xeApplySeasonDetail(show,season,res){if(res.item&&res.item.id&&String(res.item.id)!==String(season.id))return!1;var seasons=show.seasons;res.item&&B(show,res.item),show.seasons=res.seasons&&res.seasons.length>1?res.seasons.slice().sort(function(x,y){return(parseInt(x.number,10)||0)-(parseInt(y.number,10)||0)}):seasons,show.episodes=res.episodes||[],show.seasonId=season.id;for(var i=0;show.seasons&&i<show.seasons.length;i++)String(show.seasons[i].id)===String(season.id)&&(ke.detailSeason=i);xeEnrichEpisodeTitles(show);return!0}
/* Los títulos del portal traen la temporada ("Serie T1"): mostrar la elegida. */
function xeSeasonTitle(item,index){var title=item&&item.title,season=item&&item.seasons&&item.seasons.length>1&&item.seasons[index];return title&&season&&season.number?String(title).replace(/(\s[TS])\d+$/,"$1"+season.number):title}
function xeNormalizeEpisodeText(v){return String(v||"").toLowerCase().normalize?String(v||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim():String(v||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim()}function xeEpisodeNumber(ep,index){return Number(ep&&(ep.number||ep.seriesNumber||ep.episodeNumber||ep.episode_number)||index+1)}
function xeSeasonNumber(item){
 var seasons=item.seasons||[],current=String(item.seasonId||item.id);
 for(var i=0;i<seasons.length;i++)if(String(seasons[i].id)===current&&Number(seasons[i].number))return Number(seasons[i].number);
 var rawT=String(item.title||"").trim(),rawA=String(item.alias||"").trim();
 var m=/(?:temporada|season|temp\.?)\s*(\d+)\s*$/i.exec(rawT)||/(\d{1,2})\s*(?:ª|º|°|a|ra|da|ta|st|nd|rd|th)\s*(?:temporada|season)\s*$/i.exec(rawT)||/\s[TS]\.?\s*(\d+)$/i.exec(rawT)||/\bS0?(\d+)\b/i.exec(rawA)||/(?:temporada|season|temp\.?)\s*(\d+)/i.exec(rawA);
 return Number(item.seasonNumber||item.season||m&&m[1])||1;
}
/* Actualiza solo los textos del selector abierto, sin reconstruirlo: no se pierde el foco ni el scroll. */
function xeRefreshEpisodeNames(item){
 if(!ke.episodeBrowserOpen||ke.playerItem!==item||!qi)return;
 for(var rows=qi.querySelectorAll(".pe-ep"),k=0;k<rows.length;k++){
  var row=rows[k],label=row._ep&&row.querySelector(".pe-name");
  if(!label)continue;
  label.textContent=Ta(item,row._ep,row._epIndex);
  if(row._ep===ke.playerEpisode&&Ti)Ti.textContent=Ti.textContent.replace(/ · .*$/," · "+label.textContent);
 }
}
/* Lista [{number,name}] de una temporada: TMDB (es-ES -> es-MX -> en-US) y, si no hay nombres, TVmaze con título original. */
function xeCleanSeriesTitle(raw){
 return String(raw||"")
  .replace(/\s*[\(\[][^\)\]]*[\)\]]/g," ")
  .replace(/\s*[-–_:|]+\s*(?:completa|full|hd|4k|latino|castellano|sub(?:titulada)?|español|audio\s+dual)\s*$/i,"")
  .replace(/\s*(?:[-–_:|]+\s*)?\b\d{1,2}\s*(?:ª|º|°|a|ra|da|ta|st|nd|rd|th)\s*(?:temporada|season)\s*$/i,"")
  .replace(/(?:\s+|\s*[-–_:|]+\s*)(?:temporada|season|temp\.?)\s*\d+\s*$/i,"")
  .replace(/[\s\-–_:]+[ts]\.?\s*\d{1,2}$/i,"")
  .replace(/\s{2,}/g," ")
  .trim();
}
/* TMDB se consulta SIEMPRE a través del Worker (/tmdb/...): el token y la api_key viven solo como secrets
   de Cloudflare y nunca llegan al navegador. Sin relay configurado no hay consulta (falla en silencio). */
function xeTmdbJson(path){
 var base=window.XuperRelay&&window.XuperRelay.relayBase?window.XuperRelay.relayBase():"";
 if(!base||typeof fetch!=="function")return Promise.reject(Error("TMDB no disponible"));
 return fetch(base+"/tmdb"+path,{headers:{Accept:"application/json"}}).then(function(r){
  if(!r.ok){var err=Error("HTTP "+r.status);err.status=r.status;throw err;}
  return r.json();
 });
}
function xeResolveVodImdbId(item,ep){
 if(!item||typeof fetch!=="function")return Promise.resolve("");
 if(item._xeImdbId)return Promise.resolve(item._xeImdbId);
 var direct=String(item.imdbId||item.imdb_id||"").trim();
 if(/^tt\d{5,12}$/.test(direct)){item._xeImdbId=direct;return Promise.resolve(direct);}
 var isSer=I(item);
 var rawTitle=item.originalTitle||item.original_title||item.title||item.name||"";
 var title=xeCleanSeriesTitle(rawTitle).replace(/\((?:19|20)\d{2}\)|\[[^\]]+\]/g,"").trim();
 if(!title)return Promise.resolve("");
 var year=String(item.year||item.releaseYear||item.firstAirDate||"").slice(0,4);
 if(!/^\d{4}$/.test(year))year="";
 var cache=xeResolveVodImdbId.cache||(xeResolveVodImdbId.cache={});
 var cKey=(isSer?"tv:":"mv:")+xeNormalizeEpisodeText(title)+":"+year;
 if(cache[cKey])return cache[cKey];
 function tmdbJson(path){return xeTmdbJson(path);}
 var kindPath=isSer?"tv":"movie";
 var yearParam=year?(isSer?"&first_air_date_year=":"&year=")+year:"";
 function pickImdbCandidate(rows){
  var wanted=xeNormalizeEpisodeText(title),best=null,bestSc=0;
  for(var i=0;i<(rows||[]).length;i++){
   var row=rows[i],sc=0;
   var names=[row.title,row.original_title,row.name,row.original_name];
   for(var k=0;k<names.length;k++){
    var nm=xeNormalizeEpisodeText(names[k]);
    if(nm&&nm===wanted)sc=Math.max(sc,120);
    else if(nm&&(nm.indexOf(wanted)>=0||wanted.indexOf(nm)>=0))sc=Math.max(sc,65);
   }
   var ry=String(row.release_date||row.first_air_date||"").slice(0,4);
   if(year&&ry===year)sc+=40;
   if(sc>bestSc){bestSc=sc;best=row;}
  }
  return best&&bestSc>=120?best:null;
 }
 cache[cKey]=tmdbJson("/search/"+kindPath+"?query="+encodeURIComponent(title)+"&language=es-ES"+yearParam).then(function(d){
  var rows=(d&&d.results)||[];
  if((!rows.length||!pickImdbCandidate(rows))&&year)return tmdbJson("/search/"+kindPath+"?query="+encodeURIComponent(title)+"&language=es-ES").then(function(d1){var r1=(d1&&d1.results)||[];return r1.length?r1:rows;});
  return rows;
 }).then(function(rows){
  if(!rows.length||!pickImdbCandidate(rows))return tmdbJson("/search/"+kindPath+"?query="+encodeURIComponent(title)+"&language=en-US").then(function(d2){var r2=(d2&&d2.results)||[];return r2.length?r2:rows;});
  return rows;
 }).then(function(rows){
  var best=pickImdbCandidate(rows);
  /* Sin coincidencia de título no se adivina (evita subtítulos de otra película/serie). */
  if(!best){delete cache[cKey];return "";}
  return tmdbJson("/"+kindPath+"/"+best.id+"/external_ids").then(function(ext){
   var id=ext&&ext.imdb_id?String(ext.imdb_id).trim():"";
   if(/^tt\d{5,12}$/.test(id)){item._xeImdbId=id;return id;}
   delete cache[cKey];return "";
  });
 }).catch(function(){delete cache[cKey];return "";});
 return cache[cKey];
}
function xeFetchSeasonNames(title,year,sn,alias,epOffsetHint){
 var cleanAlias=xeCleanSeriesTitle(alias);
 function json(url,options){return fetch(url,options).then(function(r){if(!r.ok){var err=Error("HTTP "+r.status);err.status=r.status;throw err}return r.json()})}
 function tmdbGet(path){return xeTmdbJson(path);}
 function buildQueryVariants(baseList){
  var out=[],seen={};
  function pushQ(q){
   var v=xeCleanSeriesTitle(q).replace(/\s*[-–_:]+\s*$/,"").trim();
   if(!v)return;
   var k=v.toLowerCase();
   if(!seen[k]){seen[k]=1;out.push(v);}
  }
  for(var i=0;i<baseList.length;i++){
   var raw=String(baseList[i]||"").trim();
   if(!raw)continue;
   pushQ(raw);
   if(/[\/|]/.test(raw)){
    var parts=raw.split(/[\/|]/);
    for(var p=0;p<parts.length;p++)pushQ(parts[p]);
   }
   var colonIdx=raw.indexOf(":");
   if(colonIdx>2)pushQ(raw.slice(0,colonIdx));
   var dashIdx=raw.indexOf(" - ");
   if(dashIdx>2)pushQ(raw.slice(0,dashIdx));
   var partStrip=raw.replace(/(?:\s+|\s*[-–_:|]+\s*)(?:parte?|part|vol\.?|volumen)\s*(?:\d+|[ivx]+)\s*$/i,"").trim();
   if(partStrip&&partStrip!==raw)pushQ(partStrip);
   if(/½/.test(raw))pushQ(raw.replace(/½/g,"1/2"));
  }
  return out;
 }
 function scoreShow(sh,refTitle){
  var wanted=xeNormalizeEpisodeText(refTitle||title),altWanted=cleanAlias?xeNormalizeEpisodeText(cleanAlias):"";
  var names=[sh.name,sh.original_name],score=0;
  for(var k=0;k<names.length;k++){
   var nm=xeNormalizeEpisodeText(names[k]);
   if(!nm)continue;
   if(nm===wanted||(altWanted&&nm===altWanted))score=Math.max(score,140);
   else if((wanted&&(nm.indexOf(wanted)>=0||wanted.indexOf(nm)>=0))||(altWanted&&(nm.indexOf(altWanted)>=0||altWanted.indexOf(nm)>=0)))score=Math.max(score,80);
  }
  var ry=Number(String(sh.first_air_date||sh.premiered||"").slice(0,4))||0;
  if(score&&year&&ry){
   if(String(ry)===year)score+=35;
   else if(sn>1&&ry<=Number(year))score+=15;
  }
  return score;
 }
 function rankShows(shows,refTitle){
  var ranked=[];
  for(var j=0;j<(shows||[]).length;j++){
   var sc=scoreShow(shows[j],refTitle);
   if(sc>=80)ranked.push({show:shows[j],score:sc});
  }
  ranked.sort(function(a,b){return b.score-a.score;});
  return ranked.map(function(x){return x.show;});
 }
 function bestShow(shows,refTitle){
  var list=rankShows(shows,refTitle);
  return list.length?list[0]:null;
 }
 function isRealName(name){return!!name&&!/^(?:episodio|episode|cap[ií]tulo|tba)\s*#?\d*(?:\.\d+)?$/i.test(name)}
 function realNames(list,numberKey){
  var out=[];
  for(var j=0;j<(list||[]).length;j++){var name=String(list[j].name||"").trim();if(isRealName(name))out.push({number:Number(list[j][numberKey]),name:name})}
  if(!out.length)throw Error("Sin nombres de episodios");
  return out;
 }
 function tmdbSearchQuery(q,lang,withYear){
  var path="/search/tv?query="+encodeURIComponent(q)+"&language="+lang+(withYear&&year?"&first_air_date_year="+year:"");
  return tmdbGet(path).then(function(data){return data&&data.results||[]});
 }
 function findTmdbCandidates(){
  var queries=buildQueryVariants([title,cleanAlias]);
  var out=[],seenIds={};
  function addRanked(rows,refTitle){
   var list=rankShows(rows,refTitle);
   for(var i=0;i<list.length;i++){
    var sid=String(list[i]&&list[i].id||"");
    if(sid&&!seenIds[sid]){seenIds[sid]=1;out.push(list[i]);}
   }
  }
  var langs=["es-ES","es-MX","en-US"];
  var p=tmdbSearchQuery(title,"es-ES",!!year).then(function(rows){
   addRanked(rows,title);
   if(!out.length&&year){
    return tmdbSearchQuery(title,"es-ES",false).then(function(r2){addRanked(r2,title);});
   }
  });
  for(var qi=0;qi<queries.length;qi++){
   (function(qStr){
    for(var li=0;li<langs.length;li++){
     (function(lg){
      if(qStr===title&&"es-ES"===lg)return;
      p=p.then(function(){
       if(out.length>=3)return;
       return tmdbSearchQuery(qStr,lg,false).then(function(r){addRanked(r,qStr);});
      });
     })(langs[li]);
    }
   })(queries[qi]);
  }
  return p.then(function(){return out.slice(0,3);});
 }
 /* Español primero; es-MX, inglés y es-419 solo completan los episodios que sigan sin nombre. */
 function fetchTmdbSeasonLangs(showId,langs,seasonIdx){
  var found=[],seen={},sawEpisodes=false,targetSn=seasonIdx||sn;
  function next(idx){
   return tmdbGet("/tv/"+showId+"/season/"+targetSn+"?language="+langs[idx]).then(function(season){
    var list=season&&season.episodes||[],pending=!list.length;
    if(list.length)sawEpisodes=true;
    list.forEach(function(x){
     var number=Number(x.episode_number),name=String(x.name||"").trim();
     if(seen[number])return;
     if(isRealName(name)){seen[number]=1;found.push({number:number,name:name})}else pending=!0;
    });
    return pending;
   }).catch(function(){return!0}).then(function(pending){
    if(pending&&idx+1<langs.length)return next(idx+1);
    if(!found.length){
     if(langs.indexOf("es-419")<0)return fetchTmdbSeasonLangs(showId,["es-419"],targetSn);
     var err=Error("Sin nombres de episodios en TMDB");
     err.sawEpisodes=sawEpisodes;
     throw err;
    }
    return found;
   });
  }
  return next(0);
 }
 function tryCandidates(cands,idx){
  if(idx>=cands.length)return Promise.reject(Error("TMDB sin nombres en temporada"));
  var cand=cands[idx];
  return fetchTmdbSeasonLangs(cand.id,["es-ES","es-MX","en-US"],sn).catch(function(err){
   if(!err.sawEpisodes&&sn>1&&Number(epOffsetHint)>1){
    return fetchTmdbSeasonLangs(cand.id,["es-ES","es-MX","en-US"],1).catch(function(){return tryCandidates(cands,idx+1);});
   }
   return tryCandidates(cands,idx+1);
  });
 }
 function tryTvmaze(queries,idx){
  if(idx>=queries.length)return Promise.reject(Error("TVmaze sin coincidencia fiable"));
  var q=String(queries[idx]||"").trim();
  if(!q)return tryTvmaze(queries,idx+1);
  return json("https://api.tvmaze.com/search/shows?q="+encodeURIComponent(q)).then(function(rows){
   var show=bestShow((rows||[]).map(function(row){return row.show||{}}),q);
   if(!show)throw Error("TVmaze sin coincidencia fiable");
   return json("https://api.tvmaze.com/shows/"+show.id+"/episodes?specials=1");
  }).then(function(list){
   return realNames((list||[]).filter(function(x){return Number(x.season)===sn}),"number");
  }).catch(function(){return tryTvmaze(queries,idx+1)});
 }
 var resolvedShow=null;
 return findTmdbCandidates().then(function(cands){
  resolvedShow=cands[0]||null;
  if(!cands.length)throw Error("TMDB sin coincidencia fiable");
  return tryCandidates(cands,0);
 }).catch(function(err){
  console.warn("[TMDB] Sin títulos; se intenta TVmaze",err);
  var rawMaze=[];
  if(resolvedShow&&resolvedShow.original_name)rawMaze.push(resolvedShow.original_name);
  if(resolvedShow&&resolvedShow.name)rawMaze.push(resolvedShow.name);
  rawMaze.push(cleanAlias,title);
  var mazeQueries=buildQueryVariants(rawMaze);
  return tryTvmaze(mazeQueries,0);
 });
}
function xeEnrichEpisodeTitles(item,episodeList,seasonNumber,onUpdated){
 if(!item||!I(item)||typeof fetch!=="function")return;
 var eps=episodeList||item.episodes||[],sn=Number(seasonNumber)||xeSeasonNumber(item);
 function missing(ep,i){return!!ep&&!xeEpisodeRealName(item,ep,xeEpisodeNumber(ep,i))}
 if(!eps.some(missing))return;
 var title=xeCleanSeriesTitle(item.originalTitle||item.original_title||item.title||item.name||"");
 if(!title)return;
 var year=String(item.year||item.releaseYear||item.firstAirDate||item.first_air_date||"").slice(0,4);
 if(!/^\d{4}$/.test(year))year="";
 var cache=xeEnrichEpisodeTitles.cache||(xeEnrichEpisodeTitles.cache={}),key=title+"::"+year+"::"+sn;
 /* Se guarda la respuesta, no una marca: sirve también si la temporada se vuelve a cargar. */
 var firstEpHint=eps.length?xeEpisodeNumber(eps[0],0):1;
 cache[key]||(cache[key]=xeFetchSeasonNames(title,year,sn,item.alias||"",firstEpHint).catch(function(err){delete cache[key];throw err}));
 cache[key].then(function(list){
  var changed=false;
  eps.forEach(function(ep,i){
   if(!missing(ep,i))return;
   var num=xeEpisodeNumber(ep,i);
   for(var q=0;q<list.length;q++)if(list[q].number===num){ep.episodeTitle=ep.xeRemoteName=list[q].name;changed=true;break}
  });
  if(!changed&&eps.length&&list.length>=eps.length&&xeEpisodeNumber(eps[0],0)>1){
   eps.forEach(function(ep,i){
    if(!missing(ep,i))return;
    for(var q=0;q<list.length;q++)if(list[q].number===(i+1)){ep.episodeTitle=ep.xeRemoteName=list[q].name;changed=true;break}
   });
  }
  if(!changed)return;
  onUpdated?onUpdated():xeRefreshEpisodeNames(item);
  if(ke.detail===item&&"detail"===ke.screen){var label=Y&&Y.querySelector(".detail-ep-name");label&&xeDetailEpLabel(item,label._ep)}
  if(ke.playerItem===item&&"player"===ke.screen&&se&&de){bn();}
 }).catch(function(err){console.warn("[Episodios] No se pudieron recuperar títulos",err)});
}
/* Número y nombre del episodio enfocado (o el actual) en la ficha. */
function xeDetailEpLabel(item,ep){
 var el=Y&&Y.querySelector(".detail-ep-name");
 if(!el)return;
 var list=item.episodes||[];
 ep=ep||ke.detailEpisode||list[0];
 el._ep=ep;
 if(!ep){el.textContent="";return}
 var num=xeEpisodeNumber(ep,Math.max(0,list.indexOf(ep))),name=xeEpisodeRealName(item,ep,num);
 el.textContent="Episodio "+num+(name?" · "+name:"");
}
function Ia(e){return e&&e.seasons&&e.seasons.length?e.seasons:[{id:e?e.id:"",number:1}]}function Ta(e,t,i){var a=t&&void 0!==t.number&&null!==t.number?t.number:i+1;return xeEpisodeRealName(e,t,a)||"Episodio "+a}
/* Nombre real del episodio, o "" si el portal solo manda numeración ("3", "Serie T1_03", "Capítulo 3").
   La usan tanto el selector como la búsqueda en TMDB, para que nunca discrepen. */
function xeEpisodeRealName(show,ep,number){
 if(!ep)return"";
 if(ep.xeRemoteName)return ep.xeRemoteName;
 var fields=["episodeTitle","episodeName","chapterTitle","chapterName","title","name","programName","programTitle","volumnName","volumeName","partName","originalTitle","original_title","subTitle","subtitle"];
 var base=String(show&&show.title||"").trim().replace(/[\s\-–_]*[TtSs]\s*\d+$/,"").toLowerCase();
 var marker=/^(?:(?:temporada|season)\s*\d+|(?:episodio|episode|cap[ií]tulo|cap\.|ep\.?)\s*#?\d+(?:\.\d+)?|[ts]\s*\d+(?:\s*e\s*\d+)?|e\s*\d+|\d+x\d+)(?=$|[\s\-–_:.|,])/i;
 for(var f=0;f<fields.length;f++){
  var v=String(ep[fields[f]]||"").trim(),prev;
  if(base&&0===v.toLowerCase().indexOf(base)&&/^(?:$|[\s\-–_:.|#])/.test(v.slice(base.length)))v=v.slice(base.length);
  do{prev=v;v=v.replace(/^[\s\-–_:.|,#]+/,"").replace(marker,"").replace(/^(\d+)(?:\s*[-–:|]\s+|_|\.\s+)/,function(m,d){return Number(d)===Number(number)?"":m})}while(v!==prev);
  v=v.trim();
  if(v&&!/^[\d\s.\-–_:#|]+$/.test(v)&&!/(?:^|[\s_\-])[ts]\d{1,2}[\s_\-]*e?\d{1,4}$/i.test(v))return v;
 }
 return"";
}
function Ea(e){var t=String(e&&e.duration||"").trim(),i=/^(\d+):(\d+)(?::(\d+))?$/.exec(t);return i?i[3]?(parseInt(i[1],10)||0)+" h "+(parseInt(i[2],10)||0)+" min":(parseInt(i[1],10)||0)+" min":t}function Ma(){var e=ke.playerItem;if(e&&I(e)&&(Vi&&xa(),ki||Xa(),ki)){if(!(e.episodes&&e.episodes.length||e._detailsLoaded))return cn("Cargando capítulos…"),void H(e,function(){cn("");"player"===ke.screen&&(!ke.playerEpisode&&e.episodes&&e.episodes.length&&(ke.playerEpisode=e.episodes[0],ke.detailEpisode=e.episodes[0]),Ma())});!ke.playerEpisode&&e.episodes&&e.episodes.length&&(ke.playerEpisode=e.episodes[0],ke.detailEpisode=e.episodes[0],ke.playerSeasonIndex=ke.detailSeason||0),ke.episodeBrowserOpen=!0,ke.browserSeason=ke.playerSeasonIndex||0,ki.classList.add("is-active"),vi(),function(){var e=ke.playerItem;if(!e||!ki)return;var t=Ia(e);ke.browserSeason>=t.length&&(ke.browserSeason=0);ke.browserSeason<0&&(ke.browserSeason=0);var i=t[ke.browserSeason],a=t[ke.playerSeasonIndex]||t[0],r=ke.playerEpisode;Ii&&(Ii.textContent=xeSeasonTitle(e,ke.browserSeason)||"");if(Ti)if(r){var l=[];a&&a.number&&l.push("T"+a.number),r.number&&l.push("E"+r.number),Ti.textContent="Reproduciendo "+l.join(" ")+" · "+Ta(e,r)}else Ti.textContent="Elige un episodio";Oi&&(Oi.textContent="Episodios · Temporada "+(i&&i.number||ke.browserSeason+1));(function(e,t){if(!Ei||!Mi)return;o(Ei),Mi.style.display="flex";for(var i=0;i<t.length;i++)(function(e){var i=n("div","pe-season focusable","Temporada "+(t[e].number||e+1));e===ke.browserSeason&&i.classList.add("is-selected"),i._onMove=function(dir){var kids=Ei?Ei.children:[],tg=document.getElementById("pe-season-toggle");if("up"===dir){if(e>0&&kids[e-1]){Fe(kids[e-1]);}else if(tg){xeCloseSeasonMenu();Fe(tg);}return!0;}if("down"===dir){if(kids[e+1])Fe(kids[e+1]);return!0;}if("left"===dir){xeCloseSeasonMenu();tg&&Fe(tg);return!0;}if("right"===dir){xeCloseSeasonMenu();var ep=qi?qi.querySelector(".pe-ep.is-current")||Be(qi):null;ep?Fe(ep):tg&&Fe(tg);return!0;}return!1},i._activate=function(){Aa(e,!0)},Ei.appendChild(i)})(i);xeSyncSeasonToggle()})(0,t),Oa(e,i)}();var t=(qi?qi.querySelector(".pe-ep.is-current"):null)||(qi?Be(qi):null)||(Mi&&"none"!==Mi.style.display?Be(Ei):null);t&&Fe(t)}}function xeBindEpisodeToolbar(){var close=r("pe-close"),tg=r("pe-season-toggle");function currentEpisode(){return qi&&(qi.querySelector(".pe-ep.is-current")||Be(qi));}if(close){close._hasDirectClick=!0;close._activate=function(){qa();};close.onclick=function(ev){if(ev){ev.preventDefault();ev.stopPropagation();}qa();};close._onMove=function(dir){if("left"===dir&&tg){Fe(tg);return!0;}if("down"===dir){var ep=currentEpisode();ep&&Fe(ep);return!0;}return"up"===dir||"right"===dir;};}if(tg){tg._hasDirectClick=!0;var toggleSeasonSafely=function(){var now=Date.now();if(now-(tg._lastSeasonToggleTs||0)<300)return;tg._lastSeasonToggleTs=now;xeToggleSeasonMenu();};tg._activate=toggleSeasonSafely;tg.onclick=function(ev){if(ev){ev.preventDefault();ev.stopPropagation();}Fe(tg,!0);toggleSeasonSafely();};tg._onMove=function(dir){if("right"===dir&&close){Fe(close);return!0;}if("down"===dir){if(typeof xeSeasonMenuIsOpen==="function"&&xeSeasonMenuIsOpen()&&Ei){var sel=Ei.querySelector(".pe-season.is-selected")||Be(Ei);if(sel){Fe(sel);return!0;}}var ep=currentEpisode();ep&&Fe(ep);return!0;}return"up"===dir||"left"===dir;};}}
function xeSyncSeasonToggle(){var tg=r("pe-season-toggle"),it=ke.playerItem;if(!tg||!it)return;var ss=Ia(it),ix=Math.max(0,Math.min(ss.length-1,ke.browserSeason||0)),num=ss[ix]&&ss[ix].number||ix+1;tg.textContent="Temporada "+num+(ss.length>1?" ▾":"");tg.setAttribute("aria-label","Temporada "+num+(ss.length>1?", elegir otra temporada":""));if(Mi)Mi.classList.toggle("has-many",ss.length>1)}
function xeSeasonMenuIsOpen(){var m=r("pe-seasons-col");return!!(m&&m.classList.contains("is-open"))}
function xeCloseSeasonMenu(){var m=r("pe-seasons-col");if(m&&m.classList.contains("is-open")){m.classList.remove("is-open");var tg=r("pe-season-toggle");tg&&tg.setAttribute("aria-expanded","false")}}
function xeToggleSeasonMenu(){var m=r("pe-seasons-col");if(!m||!m.classList.contains("has-many"))return;var open=!m.classList.contains("is-open");m.classList.toggle("is-open",open);var tg=r("pe-season-toggle");tg&&tg.setAttribute("aria-expanded",open?"true":"false");if(open){var sel=Ei&&Ei.querySelector(".pe-season.is-selected")||Ei&&Be(Ei);sel&&Fe(sel)}}
function xeSeasonMenuGuard(el){var m=r("pe-seasons-col");if(m&&m.classList.contains("is-open")&&el&&!m.contains(el))xeCloseSeasonMenu()}
function qa(e){xeCloseSeasonMenu();ki&&ke.episodeBrowserOpen&&(ke.episodeBrowserOpen=!1,ki.classList.remove("is-active"),!e&&"player"===ke.screen&&se&&Fe(se))}function Oa(e,t){xeBindEpisodeToolbar();if(qi&&t){o(qi);var i=t.id===(e.seasonId||e.id)&&e.episodes&&e.episodes.length?e.episodes:t._episodes||[];if(!i.length)return qi.appendChild(n("div","pe-loading","Cargando episodios…")),void function(e,t,i){i=i||function(){},e&&t?t.id===(e.seasonId||e.id)&&e.episodes&&e.episodes.length?(t._episodes=e.episodes,i(e.episodes)):t._episodes?i(t._episodes):t._loading?(t._wait=t._wait||[],t._wait.push(i)):(t._loading=!0,t._wait=[i],D("detail",{contentId:t.id},function(e,i){t._loading=!1;var a=!e&&i&&!1!==i.returnValue&&i.episodes?i.episodes:[];a.length&&(t._episodes=a);var n=t._wait||[];t._wait=[];for(var r=0;r<n.length;r++)try{n[r](a)}catch(e){}})):i([])}(e,t,function(i){if(ke.episodeBrowserOpen&&(Ia(e)[ke.browserSeason]===t&&(Oa(e,t),s(ke.focus,"#pe-episodes")||s(ke.focus,"#pe-seasons-col")||!ke.focus||null===ke.focus.offsetParent))){var a=qi.querySelector(".pe-ep.is-current")||Be(qi);a&&Fe(a)}});xeEnrichEpisodeTitles(e,i,t.number||ke.browserSeason+1,function(){xeRefreshEpisodeNames(e)});for(var a=Math.min(i.length,24),r=0;r<a;r++)(function(t,i){var a=n("div","pe-ep focusable"),r=void 0!==t.number&&null!==t.number?t.number:i+1;a._ep=t,a._epIndex=i;a.appendChild(n("div","pe-num",String(r)));var o=n("div","pe-thumb"),l=n("div","pe-thumb-play","▶");o.appendChild(l),a.appendChild(o);var s=n("div","pe-info");s.appendChild(n("div","pe-name",Ta(e,t,i)));var d=[],c=Ea(t);c&&d.push(c),t.quality&&d.push(String(t.quality).split(",")[0].toUpperCase()),s.appendChild(n("div","pe-meta",d.join("   ·   "))),t.description&&s.appendChild(n("div","pe-desc",t.description)),a.appendChild(s);var p=ke.playerEpisode&&(ke.playerEpisode.id===t.id||void 0!==ke.playerEpisode.number&&ke.playerEpisode.number===t.number);a.appendChild(n("div","pe-badge","▶ REPRODUCIENDO")),p&&a.classList.add("is-current"),a._onMove=function(dir){if("left"===dir){var tg=document.getElementById("pe-season-toggle");tg&&Fe(tg);return!0;}if("up"===dir&&0===i){var close=document.getElementById("pe-close");close&&Fe(close);return!0;}return!1;},a._activate=function(){Da(t)},qi.appendChild(a)})(i[r],r);i.length>a&&qi.appendChild(n("div","pe-loading","Mostrando los primeros "+a+" capítulos"))}}function Aa(e,t){var i=ke.playerItem,a=Ia(i);if(a[e]&&(ke.browserSeason=e,function(){if(Ei)for(var e=Ei.children,t=0;t<e.length;t++)e[t].classList.toggle("is-selected",t===ke.browserSeason)}(),Oi&&(Oi.textContent="Episodios · Temporada "+(a[e].number||e+1)),Ii&&(Ii.textContent=xeSeasonTitle(i,e)||""),xeSyncSeasonToggle(),Oa(i,a[e]),t)){xeCloseSeasonMenu();var n=qi?qi.querySelector(".pe-ep.is-current")||Be(qi):null;n?Fe(n):(r("pe-season-toggle")&&Fe(r("pe-season-toggle")))}}function Da(e){var t=ke.playerItem;if(t&&e){var returnToMobileMini=isMobileViewport()&&"player"===ke.screen&&ke.playerReturn&&"detail"===ke.playerReturn.screen;var i=Ia(t),a=i[ke.playerSeasonIndex];a&&a.id===(t.seasonId||t.id)&&t.episodes&&t.episodes.length&&(a._episodes=t.episodes);var n=ke.episodeBrowserOpen?ke.browserSeason:(void 0!==ke.playerSeasonIndex&&null!==ke.playerSeasonIndex?ke.playerSeasonIndex:ke.browserSeason||0);n=Math.max(0,Math.min(i.length-1,n));var r=i[n];ke.detailSeason=n,ke.playerSeasonIndex=n,r&&(ke.detailNeedsRebuild=!0,r.id&&(t.seasonId=r.id),r._episodes&&(t.episodes=r._episodes)),qa(),Vi&&xa(),Pa(t,e),returnToMobileMini&&je(!0)}}function Pa(e,t){if(e&&t){ke.playerItem=e,ke.playerEpisode=t,ke.detailEpisode=t,ke.playerSeasonIndex=ke.detailSeason||0,se&&de&&bn(),Na(e),ke.episodeSwitchTimer&&clearTimeout(ke.episodeSwitchTimer),ke.episodeSwitchSeq=(ke.episodeSwitchSeq||0)+1;var i=ke.episodeSwitchSeq;dn(),cn("Cambiando capítulo…"),ke.episodeSwitchTimer=setTimeout(function(){ke.episodeSwitchTimer=null,i===ke.episodeSwitchSeq&&("player"===ke.screen||"detail"===ke.screen&&(ke.detail===e||ke.playerItem===e))&&fn(e,t)},600)}}function Na(e){if(Y)for(var t=Y.querySelectorAll(".detail-episode"),i=0;i<t.length;i++){var a=!(!t[i]._ep||!ke.detailEpisode||t[i]._ep.id!==ke.detailEpisode.id);t[i].classList.toggle("is-playing",a)}}function Ra(){xeSyncDpsExtras();var e="relay"===ke.streamMode||"smooth"===ke.streamMode;if(Ci){Ci.classList.toggle("is-selected",e);var t=Ci.querySelector(".psv-check");t&&(t.style.display=e?"block":"none")}if(wi){wi.classList.toggle("is-selected",!e);var i=wi.querySelector(".psv-check");i&&(i.style.display=e?"none":"block")}}function Ua(){xeSyncDpsExtras();if(_i)for(var e=_i.querySelectorAll(".psv-btn"),t=0;t<e.length;t++){var i=e[t].getAttribute("data-aspect")===ea;e[t].classList.toggle("is-selected",i);var a=e[t].querySelector(".psv-check");a&&(a.style.display=i?"block":"none")}}function Fa(e){ea=e||"contain";var sIdx=["cover","contain","16-9","4-3"].indexOf(ea);if(sIdx>=0&&ke.playback&&ke.playback.screen!==sIdx){ke.playback.screen=sIdx;saveGlobalPlaybackPrefs();}pe&&(pe.classList.remove("aspect-cover","aspect-contain","aspect-16-9","aspect-4-3"),pe.classList.add("aspect-"+ea)),window.XeExoPlayer&&window.XeExoPlayer.setAspect&&window.XeExoPlayer.setAspect(ea),Ua()}function Ba(e,mode){if(mi||Xa(),mi){Wi&&(clearTimeout(Wi),Wi=null),ji=!0,na=ke.focus;var dpsMode=("quality"===mode||"language"===mode||"aspect"===mode)?mode:"all";mi.setAttribute("data-mode",dpsMode);var dpsHead=mi.querySelector(".dps-header");dpsHead&&(dpsHead.textContent="quality"===dpsMode?"Resolución":"language"===dpsMode?"Idioma y subtítulos":"aspect"===dpsMode?("live"===ke.playerMode?"Potenciador y formato":"Formato de pantalla"):"Ajuste de reproducir");var t=e||da();"detail"===ke.screen&&(t=ke.detail||t),za(),"function"===typeof xeSyncAudioBoostUI&&xeSyncAudioBoostUI(),Va(),la(),xeBindDpsExtras(),bindDpsNavigation(),mi.classList.add("is-active"),ga(t,function(){ji&&(za(),Va(),bindDpsNavigation())});var qRow=r("dps-quality-options"),aRow=r("dps-aspect-options"),bRow=r("dps-boost-options");var i="quality"===dpsMode?(qRow&&(qRow.querySelector(".dps-btn.is-selected")||qRow.querySelector(".focusable"))||Hi):"aspect"===dpsMode?(aRow&&(aRow.querySelector(".dps-btn.is-selected")||aRow.querySelector(".focusable"))||Hi):(Ai&&Ai.querySelector(".focusable")||bRow&&(bRow.querySelector(".dps-btn.is-selected")||bRow.querySelector(".focusable"))||Di||Hi);i&&Fe(i)}}function Ha(fromBack){ji=!1,mi&&mi.classList.remove("is-active");if(fromBack&&"player"===ke.screen&&"vod"===ke.playerMode){if(Vi){Vi=!1,gi&&gi.classList.remove("is-active");}ui();Fe(se);na=null;return;}Vi?(updatePsvAudio(),bi&&Fe(bi),wa()):na&&(Ne(na)||(ke.infobar&&s(na,".player-vod-infobar")&&isVodCtrlVisible(na)))?(Fe(na),"player"===ke.screen&&ci()):"player"===ke.screen&&Fe(se),na=null}function getAvailableAudioTracks(){
  var t=[];
  var seen={};
  function addTrack(idx,code,labelStr){
    var cleanCode=String(code||"").toLowerCase().trim();
    var cleanLabel=labelStr||ja(cleanCode);
    if(!cleanLabel)cleanLabel="Pista "+(idx+1);
    if(cleanLabel==="Español"||cleanLabel==="Español (España)"||cleanLabel==="Español de España"){
      cleanLabel=(/es-?es|castellano|esp(?!l)|spain|españa/i.test(cleanCode)||/españa|castellano/i.test(cleanLabel))?"Español España":"Español Latino";
    }
    var key=cleanLabel.toLowerCase();
    if(seen[key]){seen[key]++;cleanLabel+=" "+seen[key];key=cleanLabel.toLowerCase();}
    seen[key]=1;
    t.push({index:idx,code:cleanCode,label:cleanLabel});
  }
  if(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()&&window.XeExoPlayer.getAudioTracks){
    try{
      var exoTracks=window.XeExoPlayer.getAudioTracks();
      if(exoTracks&&exoTracks.length>0){
        for(var exi=0;exi<exoTracks.length;exi++){
          var exObj=exoTracks[exi];
          var exLbl=exObj.label||"";
          var exCode=String(exObj.lang||exLbl||"");
          if(/españa|castellano|es-es/i.test(exLbl)||/es-?es|castellano|esp(?!l)|spain|españa/i.test(exCode)){
            exLbl="Español España";
          }else if(/latino|419|es-lat|esl/i.test(exLbl)||/es-?lat|lat|419|esl/i.test(exCode)){
            exLbl="Español Latino";
          }
          addTrack(exObj.index!==undefined?exObj.index:exi,exCode,exLbl||ja(exCode)||"Pista "+(exi+1));
        }
      }
    }catch(e){}
  }
  if(!t.length&&window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()&&window.CactusAVPlay.getAudioTracks){
    try{
      var avTracks=window.CactusAVPlay.getAudioTracks();
      if(avTracks&&avTracks.length>0){
        for(var tr=0;tr<avTracks.length;tr++){
          var atObj=avTracks[tr];
          var lbl=atObj.name||"";
          var codeStr=String((atObj.details&&(atObj.details.language||atObj.details.track_lang||atObj.details.lang||atObj.details.title))||lbl||"");
          if(/españa|castellano|es-es/i.test(lbl)||/es-?es|castellano|esp(?!l)|spain|españa/i.test(codeStr)){
            lbl="Español España";
          }else if(/latino|419|es-lat|esl/i.test(lbl)||/es-?lat|lat|419|esl/i.test(codeStr)){
            lbl="Español Latino";
          }
          addTrack(atObj.index!==undefined?atObj.index:tr,codeStr,lbl||ja(codeStr)||"Pista "+(tr+1));
        }
      }
    }catch(e){}
  }
  if(!t.length&&pe&&pe._hls&&pe._hls.audioTracks&&pe._hls.audioTracks.length>0){
    try{
      for(var h=0;h<pe._hls.audioTracks.length;h++){
        var ht=pe._hls.audioTracks[h];
        var hName=ht.name||"";
        var hLang=ht.lang||"";
        var hLbl="";
        if(/españa|castellano|es-es/i.test(hName)||/es-?es|castellano|esp(?!l)|spain|españa/i.test(hLang)){
          hLbl="Español España";
        }else if(/latino|419|es-lat|esl/i.test(hName)||/es-?lat|lat|419|esl/i.test(hLang)){
          hLbl="Español Latino";
        }
        addTrack(h,hLang||hName,hLbl||ja(hLang||hName));
      }
    }catch(e){}
  }
  if(!t.length&&pe&&pe._cactusAudio&&pe._cactusAudio.tracks&&pe._cactusAudio.tracks.length>0){
    try{
      for(var c=0;c<pe._cactusAudio.tracks.length;c++){
        var ct=pe._cactusAudio.tracks[c];
        var cLbl=ct.label||"";
        var cLang=ct.lang||"";
        if(/españa|castellano|es-es/i.test(cLbl)||/es-?es|castellano|esp(?!l)|spain|españa/i.test(cLang)){
          cLbl="Español España";
        }else if(/latino|419|es-lat|esl/i.test(cLbl)||/es-?lat|lat|419|esl/i.test(cLang)){
          cLbl="Español Latino";
        }
        addTrack(c,cLang||cLbl,cLbl||ja(cLang||cLbl));
      }
    }catch(e){}
  }
  if(!t.length&&pe&&pe.audioTracks&&pe.audioTracks.length>0){
    try{
      for(var m=0;m<pe.audioTracks.length;m++){
        var mt=pe.audioTracks[m];
        var mLbl=mt.label||"";
        var mLang=mt.language||"";
        if(/españa|castellano|es-es/i.test(mLbl)||/es-?es|castellano|esp(?!l)|spain|españa/i.test(mLang)){
          mLbl="Español España";
        }else if(/latino|419|es-lat|esl/i.test(mLbl)||/es-?lat|lat|419|esl/i.test(mLang)){
          mLbl="Español Latino";
        }
        addTrack(m,mLang||mLbl,mLbl||ja(mLang||mLbl));
      }
    }catch(e){}
  }
  if(!t.length&&window.__xuperStreamInfo&&window.__xuperStreamInfo.availableTracks&&window.__xuperStreamInfo.availableTracks.length===1){
    try{
      for(var sIdx=0;sIdx<window.__xuperStreamInfo.availableTracks.length;sIdx++){
        var st=window.__xuperStreamInfo.availableTracks[sIdx];
        var sVal=st.audio||st.lang||st.language||st.name||"";
        var sLbl="";
        if(/españa|castellano|es-es/i.test(sVal)){sLbl="Español España";}
        else if(/latino|419|es-lat|esl/i.test(sVal)){sLbl="Español Latino";}
        addTrack(sIdx,sVal,sLbl||ja(sVal));
      }
    }catch(e){}
  }
  if(!t.length){
    t=[{index:0,code:"orig",label:"Audio principal"}];
  }

  // DEFAULT AUDIO LOGIC:
  // If user has not manually picked a track (!Xi), default to:
  // 1. Español Latino
  // 2. If no Español Latino, Español España
  // 3. If neither, fallback to first available
  if(!Xi&&t.length){
    var defLatIdx=-1, defEspIdx=-1, defGenIdx=-1, defEngIdx=-1, defPtIdx=-1;
    for(var d=0;d<t.length;d++){
      var dLbl=(t[d].label||"").toLowerCase();
      var dCode=(t[d].code||"").toLowerCase();
      if(dLbl==="español latino"||/es[-_]?(419|mx|ar|co|pe|cl|lat)|esl|latino/i.test(dCode)){
        if(defLatIdx<0)defLatIdx=t[d].index;
      }else if(dLbl==="español españa"||/es[-_]?es|castell|esp(?!l)|spain|españa/i.test(dCode)){
        if(defEspIdx<0)defEspIdx=t[d].index;
      }else if(dLbl==="español"||/^(es|spa)/i.test(dCode)){
        if(defGenIdx<0)defGenIdx=t[d].index;
      }else if(/ingl[eé]s|english/i.test(dLbl)||/^(en|eng|ing)/i.test(dCode)){
        if(defEngIdx<0)defEngIdx=t[d].index;
      }else if(/portugu[eé]s|portuguese|brasil/i.test(dLbl)||/^(pt|por)/i.test(dCode)){
        if(defPtIdx<0)defPtIdx=t[d].index;
      }
    }
    var prefAud=(ke.playback&&typeof ke.playback.audio==="number")?ke.playback.audio:0;
    var bestDef=t[0].index;
    if(prefAud===1)bestDef=(defEspIdx>=0?defEspIdx:(defGenIdx>=0?defGenIdx:(defLatIdx>=0?defLatIdx:t[0].index)));
    else if(prefAud===2)bestDef=(defEngIdx>=0?defEngIdx:t[0].index);
    else if(prefAud===3)bestDef=(defPtIdx>=0?defPtIdx:t[0].index);
    else bestDef=(defLatIdx>=0?defLatIdx:(defEspIdx>=0?defEspIdx:(defGenIdx>=0?defGenIdx:t[0].index)));
    $i=bestDef;
    /* Marcar la pista que realmente está sonando, no la que se preferiría. */
    var real=-1;
    if(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()){var ex=window.XeExoPlayer.getAudioTracks?window.XeExoPlayer.getAudioTracks():[];for(var x=0;x<ex.length;x++)if(ex[x].selected)real=ex[x].index!==undefined?ex[x].index:x;}
    else if(pe&&pe._hls&&pe._hls.audioTracks&&pe._hls.audioTracks.length)real=pe._hls.audioTrack;
    else if(pe&&pe._cactusAudio&&pe._cactusAudio.tracks)real=pe._cactusAudio.selected;
    else if(pe&&pe.audioTracks)for(var y=0;y<pe.audioTracks.length;y++)if(pe.audioTracks[y].enabled)real=y;
    if(real>=0)$i=real;
  }

  return t;
}
function updatePsvAudio(){var row=r("psv-audio-row");if(!row)return;var wasInRow=ke.focus&&s(ke.focus,"#psv-audio-row");var focusedIndex=(ke.focus&&ke.focus._track)?ke.focus._track.index:null;var wasConfig=(ke.focus&&ke.focus.id==="psv-btn-config");var tracks=getAvailableAudioTracks();o(row);var buttons=[];for(var i=0;i<tracks.length;i++)(function(tr){var isSel=($i===tr.index);var btn=n("button","psv-btn focusable"+(isSel?" is-selected":""));var chk=n("span","psv-check","✔");chk.style.display=isSel?"block":"none";btn.appendChild(chk);btn.appendChild(document.createTextNode(tr.label));btn._track=tr;btn._activate=function(){$i=tr.index;Wa(tr.index,tr.code);cn("");showPlayerToast("Audio: "+tr.label);updatePsvAudio();za();wa();};row.appendChild(btn);buttons.push(btn);})(tracks[i]);"function"===typeof xeAppendPsvAutoSubs&&xeAppendPsvAutoSubs(row);var cfgBtn=n("button","psv-btn focusable psv-btn-config","Configuración");cfgBtn.id="psv-btn-config";cfgBtn._activate=function(){Ba()};row.appendChild(cfgBtn);bi=cfgBtn;if(wasInRow){if(wasConfig){Fe(cfgBtn,!0);}else if(focusedIndex!==null&&buttons[focusedIndex]){Fe(buttons[focusedIndex],!0);}else{var selBtn=buttons.filter(function(b){return b.classList.contains("is-selected")})[0]||buttons[0]||cfgBtn;if(selBtn)Fe(selBtn,!0);}}}function za(){if(Ai){o(Ai);var t=getAvailableAudioTracks();for(var i=0;i<t.length;i++)(function(tr){var btn=n("button","dps-btn focusable"+($i===tr.index?" is-selected":""));btn.textContent=tr.label;btn._activate=function(){$i=tr.index;Wa(tr.index,tr.code);cn("");showPlayerToast("Audio: "+tr.label);za();updatePsvAudio();wa();};Ai.appendChild(btn);})(t[i]);bindDpsNavigation();}}window.__xeOnExoTracksUpdated=function(){try{if(typeof updatePsvAudio==="function")updatePsvAudio();if(typeof za==="function")za();if(typeof updatePsvSubtitles==="function")updatePsvSubtitles();if(typeof Va==="function")Va();}catch(_){}};function xeSyncDpsExtras(){var exoRow=document.getElementById("dps-row-exo");if(exoRow){exoRow.classList.toggle("is-hidden",!(window.XeAndroidExo&&window.XeAndroidExo.openMedia));var exoMode="auto";try{exoMode=String(localStorage.getItem("xuper_exo_mode")||"auto");}catch(_){}var eb=exoRow.querySelectorAll("[data-engine]");for(var ebi=0;ebi<eb.length;ebi++)eb[ebi].classList.toggle("is-selected",eb[ebi].getAttribute("data-engine")===exoMode);}var ar=document.getElementById("dps-aspect-options");if(ar){var ab=ar.querySelectorAll("[data-aspect]");for(var i=0;i<ab.length;i++)ab[i].classList.toggle("is-selected",ab[i].getAttribute("data-aspect")===ea);}var pr=document.getElementById("dps-player-options");if(pr){var smooth="relay"===ke.streamMode||"smooth"===ke.streamMode;var pb=pr.querySelectorAll("[data-player]");for(var j=0;j<pb.length;j++)pb[j].classList.toggle("is-selected",("smooth"===pb[j].getAttribute("data-player"))===smooth);}}
function xeBindDpsExtras(){"function"===typeof xeBindAutoSubsSwitch&&xeBindAutoSubsSwitch();var ar=r("dps-aspect-options");if(ar){var ab=ar.querySelectorAll("[data-aspect]");for(var i=0;i<ab.length;i++)(function(b){b._activate=function(){var v=b.getAttribute("data-aspect")||"contain";Fa(v);var idx=["cover","contain","16-9","4-3"].indexOf(v);if(idx>=0&&ke.playback){ke.playback.screen=idx;saveGlobalPlaybackPrefs();}showPlayerToast("Formato: "+(b.textContent||"").trim());};})(ab[i]);}var pr=r("dps-player-options");if(pr){var pb=pr.querySelectorAll("[data-player]");for(var j=0;j<pb.length;j++)(function(b){b._activate=function(){var smooth="smooth"===b.getAttribute("data-player");var wasSmooth="relay"===ke.streamMode||"smooth"===ke.streamMode;fa(da(),smooth);try{localStorage.setItem("xuper_default_stream",smooth?"smooth":"normal");}catch(_){}Ra();showPlayerToast(smooth?"Reproductor 2 (respaldo) activado":"Reproductor 1 activado");if(wasSmooth!==smooth&&"player"===ke.screen&&ke.playerItem&&"vod"===ke.playerMode)$a();};})(pb[j]);}
  var exoRow2=r("dps-row-exo");if(exoRow2){var eb2=exoRow2.querySelectorAll("[data-engine]");for(var ebi2=0;ebi2<eb2.length;ebi2++)(function(b){b._activate=function(){var m=b.getAttribute("data-engine")==="web"?"web":"auto";try{localStorage.setItem("xuper_exo_mode",m);}catch(_){}showPlayerToast(m==="web"?"Reproductor web forzado: se usa en el próximo video":"Automático: ExoPlayer en el APK y reproductor web si falla");xeSyncDpsExtras();};})(eb2[ebi2]);}
  xeSyncDpsExtras();
}
function bindDpsNavigation(){if(!mi)return;var mode=mi.getAttribute("data-mode")||"all";var rowIds=[];if("quality"===mode){rowIds=["dps-row-quality"];}else if("language"===mode){rowIds=["dps-row-audio","dps-row-boost","dps-row-sync","dps-row-switch","dps-row-lang","dps-row-autosubs","dps-row-size","dps-row-style"];}else if("aspect"===mode){rowIds=["dps-row-boost","dps-row-sync","dps-row-aspect"];}else{rowIds=["dps-row-audio","dps-row-boost","dps-row-sync","dps-row-quality","dps-row-switch","dps-row-lang","dps-row-autosubs","dps-row-size","dps-row-style","dps-row-aspect","dps-row-exo","dps-row-player"];}var rows=[];for(var ri=0;ri<rowIds.length;ri++){var rowEl=r(rowIds[ri]);if(!rowEl||rowEl.classList.contains("is-hidden"))continue;if("dps-row-lang"===rowIds[ri]&&!rowEl.classList.contains("is-visible"))continue;if(!Ne(rowEl))continue;var els=rowEl.querySelectorAll(".focusable"),items=[];for(var ei=0;ei<els.length;ei++)if(Ne(els[ei]))items.push(els[ei]);if(items.length)rows.push(items);}if(Hi&&Ne(Hi))rows.push([Hi]);for(var a=0;a<rows.length;a++){(function(rowIdx,items){for(var b=0;b<items.length;b++){(function(colIdx,el){el._onMove=function(dir){if("left"===dir){if(colIdx>0)return Fe(items[colIdx-1]),!0;return!0;}if("right"===dir){if(colIdx<items.length-1)return Fe(items[colIdx+1]),!0;return!0;}if("up"===dir){if(rowIdx>0){var prev=rows[rowIdx-1],pick=null;for(var p=0;p<prev.length;p++)if(prev[p].classList.contains("is-selected")){pick=prev[p];break;}return Fe(pick||prev[Math.min(colIdx,prev.length-1)]||prev[0]),!0;}return!0;}if("down"===dir){if(rowIdx<rows.length-1){var nxt=rows[rowIdx+1],pick=null;for(var q=0;q<nxt.length;q++)if(nxt[q].classList.contains("is-selected")){pick=nxt[q];break;}return Fe(pick||nxt[Math.min(colIdx,nxt.length-1)]||nxt[0]),!0;}return!0;}return!1;};})(b,items[b]);}})(a,rows[a]);}}function getAvailableSubtitleTracks(nativeOnly){
  var list=[];var seenKeys={};
  function add(track){
    if(!track)return;
    var k=track.generated?("generated:"+track._index):(track.avIndex!==undefined?("av:"+track.avIndex):(track.hlsIndex!==undefined?("hls:"+track.hlsIndex):(track.textTrackIndex!==undefined?("tt:"+track.textTrackIndex):(track.url||track.lang||""))));
    if(!k||seenKeys[k])return;
    seenKeys[k]=true;list.push(track);
  }
  var mObj=ia[ma(da())];var mSubs=ba(mObj)||[];
  for(var mi=0;mi<mSubs.length;mi++)add(mSubs[mi]);
  var curItem=da();
  if(curItem&&curItem.subtitles&&Array.isArray(curItem.subtitles)){
    for(var ci=0;ci<curItem.subtitles.length;ci++){var cs=curItem.subtitles[ci];add({lang:cs.lang||cs.language||"und",label:cs.label||cs.name||ja(cs.lang||""),url:cs.url||cs.fileUrl||cs.src,format:cs.format});}
  }
  if(ke.playerEpisode&&ke.playerEpisode.subtitles&&Array.isArray(ke.playerEpisode.subtitles)){
    for(var ei=0;ei<ke.playerEpisode.subtitles.length;ei++){var es=ke.playerEpisode.subtitles[ei];add({lang:es.lang||es.language||"und",label:es.label||es.name||ja(es.lang||""),url:es.url||es.fileUrl||es.src,format:es.format});}
  }
  if(window.__xuperSubtitles&&Array.isArray(window.__xuperSubtitles)){
    for(var xi=0;xi<window.__xuperSubtitles.length;xi++)add(window.__xuperSubtitles[xi]);
  }
  if(pe&&pe._hls&&pe._hls.subtitleTracks&&pe._hls.subtitleTracks.length){
    for(var hi=0;hi<pe._hls.subtitleTracks.length;hi++){var hTr=pe._hls.subtitleTracks[hi];var hLang=hTr.lang||hTr.name||("Pista "+(hi+1));add({lang:hLang,label:ja(hLang)||hTr.name||("Subtítulo "+(hi+1)),hlsIndex:hi});}
  }
  if(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()&&window.XeExoPlayer.getTextTracks){
    var exoSubs=window.XeExoPlayer.getTextTracks();
    for(var exsi=0;exsi<exoSubs.length;exsi++){var exoS=exoSubs[exsi];var exoLang=exoS.lang||exoS.label||("Pista "+(exsi+1));add({lang:exoLang,label:exoS.label||ja(exoLang)||("Subtítulo "+(exsi+1)),exoIndex:exoS.index!==undefined?exoS.index:exsi});}
  }
  if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()&&window.CactusAVPlay.getSubtitleTracks){
    var avSubs=window.CactusAVPlay.getSubtitleTracks();
    for(var sIdx=0;sIdx<avSubs.length;sIdx++){var sObj=avSubs[sIdx];add({lang:sObj.name,label:ja(sObj.name||"")||("Subtítulo "+(sIdx+1)),avIndex:sObj.index});}
  }
  if(pe&&pe.textTracks&&pe.textTracks.length){
    for(var ttIdx=0;ttIdx<pe.textTracks.length;ttIdx++){
      var ttObj=pe.textTracks[ttIdx];
      if(ttObj&&(ttObj.kind==="subtitles"||ttObj.kind==="captions"||!ttObj.kind)){
        var ttLang=ttObj.language||ttObj.label||("Pista "+(ttIdx+1));
        add({lang:ttLang,label:ja(ttLang)||ttObj.label||("Subtítulo "+(ttIdx+1)),textTrackIndex:ttIdx});
      }
    }
  }
  /* Pistas del respaldo automático (solo existen si el usuario lo activó y el video no trae pistas propias). */
  if(!nativeOnly&&pe&&pe._captions&&Array.isArray(pe._captions.tracks)){
    for(var genIdx=0;genIdx<pe._captions.tracks.length;genIdx++){
      var genTrack=pe._captions.tracks[genIdx];
      if(genTrack&&genTrack.generated&&(!genTrack.cacheId||genTrack.cacheId===xeAutoSubsCacheKey()))add(genTrack);
    }
  }
  if(!nativeOnly&&window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()&&window.CactusAVPlay.getExternalCaptions){
    var avExtCaps=window.CactusAVPlay.getExternalCaptions();
    if(avExtCaps&&Array.isArray(avExtCaps.tracks)){
      for(var agi=0;agi<avExtCaps.tracks.length;agi++){
        var agTrack=avExtCaps.tracks[agi];
        if(agTrack&&agTrack.generated&&(!agTrack.cacheId||agTrack.cacheId===xeAutoSubsCacheKey()))add(agTrack);
      }
    }
  }
  return list;
}
function toggleSubtitles(){
  var e=getAvailableSubtitleTracks();
  if(!e.length){
    /* Sin pistas (todavía cargando o sin subtítulos): avisar, pero NO guardar OFF.
       Antes esto persistía "false" y los subtítulos ya no volvían a activarse. */
    showPlayerToast("function"===typeof xeAutoSubsEnabled&&xeAutoSubsEnabled()?"Los subtítulos automáticos se están preparando":"Este video no trae subtítulos. Puedes activar «Subtítulos automáticos» en Idioma");
    return;
  }
  Gi=!Gi;Ji=true;
  window.__subtitlesEnabled=Gi;
  try{localStorage.setItem('xuper_subtitles_enabled',Gi?'true':'false');}catch(err){}
  if(ke.playback)ke.playback.subtitle=Gi;
  saveGlobalPlaybackPrefs();
  if(Di){Di.classList.toggle("is-on",Gi);Di.setAttribute("aria-pressed",Gi?"true":"false");var txt=Di.querySelector(".dps-switch-text");if(txt)txt.textContent=Gi?"ON":"OFF";}
  cn("");
  showPlayerToast(Gi?"Subtítulos activados":"Subtítulos desactivados");
  if(!Gi){
    "function"===typeof xeAutoSubsStop&&xeAutoSubsStop();
    if(window.XeExoPlayer&&window.XeExoPlayer.setTextTrack)window.XeExoPlayer.setTextTrack(-1);
    if(window.CactusAVPlay&&window.CactusAVPlay.setSubtitleTrack)window.CactusAVPlay.setSubtitleTrack(-1);
    if(pe&&pe._hls&&typeof pe._hls.subtitleTrack!=="undefined"){pe._hls.subtitleTrack=-1;pe._hls.subtitleDisplay=false;}
    if(pe&&pe._captions&&pe._captions.select)pe._captions.select(-1);
    if(pe&&pe.textTracks){
      for(var tt=0;tt<pe.textTracks.length;tt++)pe.textTracks[tt].mode='disabled';
    }
    ta=[];Ki++;window.__lastLoadedSubUrl=null;
    var subEls=[r("player-subtitles"),r("subtitle-layer")];
    for(var sIdx=0;sIdx<subEls.length;sIdx++){
      if(subEls[sIdx]){subEls[sIdx].innerHTML="";subEls[sIdx].hidden=true;subEls[sIdx].style.display="none";}
    }
  }else{
    var subEls=[r("player-subtitles"),r("subtitle-layer")];
    for(var sIdx=0;sIdx<subEls.length;sIdx++){
      if(subEls[sIdx]){subEls[sIdx].hidden=false;subEls[sIdx].style.display="";}
    }
    var matchedQi=null;
    if(Qi&&e.length){
      for(var qm=0;qm<e.length;qm++){var cand=e[qm];if((Qi.url&&cand.url===Qi.url)||(void 0!==Qi.exoIndex&&cand.exoIndex===Qi.exoIndex)||(void 0!==Qi.avIndex&&cand.avIndex===Qi.avIndex)||(void 0!==Qi.hlsIndex&&cand.hlsIndex===Qi.hlsIndex)||(void 0!==Qi.textTrackIndex&&cand.textTrackIndex===Qi.textTrackIndex)){matchedQi=cand;break;}}
    }
    if(!matchedQi&&e.length){
      var defSub=null;
      for(var si=0;si<e.length;si++){var sl=String(e[si].lang||e[si].label||"").toLowerCase();if(/es|spa|castell|latino/.test(sl)){defSub=e[si];break;}}
      matchedQi=defSub||e[0];
    }
    Qi=matchedQi;
    xeApplySubtitleTrack(Qi);
    "function"===typeof xeAutoSubsSchedule&&xeAutoSubsSchedule();
  }
  la();
  Va();updatePsvSubtitles();wa();
}
function updatePsvSubStyle(){
  var rEl=r("psv-sub-style-row");
  if(rEl){
    var btns=rEl.querySelectorAll(".psv-btn");
    for(var i=0;i<btns.length;i++){
      var match=btns[i].getAttribute("data-style")===Zi;
      btns[i].classList.toggle("is-selected",match);
      var chk=btns[i].querySelector(".psv-check");
      if(chk)chk.style.display=match?"inline-block":"none";
    }
  }
  if(Bi){
    for(var dBtn=Bi.querySelectorAll(".dps-btn"),bl=0;bl<dBtn.length;bl++){
      var p=dBtn[bl].getAttribute("data-style");
      dBtn[bl].classList.toggle("is-selected",p===Zi);
    }
  }
}
function updatePsvSubSize(){
  var rEl=r("psv-sub-size-row");
  if(rEl){
    var btns=rEl.querySelectorAll(".psv-btn");
    for(var i=0;i<btns.length;i++){
      var match=btns[i].getAttribute("data-size")===Yi;
      btns[i].classList.toggle("is-selected",match);
      var chk=btns[i].querySelector(".psv-check");
      if(chk)chk.style.display=match?"inline-block":"none";
    }
  }
  if(Fi){
    for(var fBtn=Fi.querySelectorAll(".dps-btn"),fl=0;fl<fBtn.length;fl++){
      var s=fBtn[fl].getAttribute("data-size");
      fBtn[fl].classList.toggle("is-selected",s===Yi);
    }
  }
}
function updatePsvSubtitles(){
  var row=r("psv-subtitles-row");
  var sec=r("psv-sec-subtitles");
  var secStyle=r("psv-sec-sub-style");
  var secSize=r("psv-sec-sub-size");
  if(sec)sec.style.display="block";
  if(secStyle)secStyle.style.display="block";
  if(secSize)secSize.style.display="block";
  if(!row)return;
  var tracks=getAvailableSubtitleTracks();
  updatePsvSubStyle();
  updatePsvSubSize();
  var wasInRow=ke.focus&&s(ke.focus,"#psv-subtitles-row");
  var focusedText=ke.focus?ke.focus.textContent:"";
  o(row);
  var offBtn=n("button","psv-btn focusable"+(!Gi?" is-selected":""));
  var offChk=n("span","psv-check","✔");
  offChk.style.display=!Gi?"inline-block":"none";
  offBtn.appendChild(offChk);
  offBtn.appendChild(document.createTextNode("Desactivados"));
  offBtn._activate=function(){
    "function"===typeof xeAutoSubsStop&&xeAutoSubsStop();
    Gi=false;Ji=true;window.__subtitlesEnabled=false;
    try{localStorage.setItem('xuper_subtitles_enabled','false');}catch(e){}
    if(ke.playback)ke.playback.subtitle=false;
    saveGlobalPlaybackPrefs();
    if(window.XeExoPlayer&&window.XeExoPlayer.setTextTrack)window.XeExoPlayer.setTextTrack(-1);
    if(window.CactusAVPlay&&window.CactusAVPlay.setSubtitleTrack)window.CactusAVPlay.setSubtitleTrack(-1);
    if(pe&&pe._hls&&typeof pe._hls.subtitleTrack!=="undefined"){pe._hls.subtitleTrack=-1;pe._hls.subtitleDisplay=false;}
    if(pe&&pe._captions&&pe._captions.select)pe._captions.select(-1);
    if(pe&&pe.textTracks){
      for(var tt=0;tt<pe.textTracks.length;tt++)pe.textTracks[tt].mode='disabled';
    }
    ta=[];Ki++;window.__lastLoadedSubUrl=null;
    var subEls=[r("player-subtitles"),r("subtitle-layer")];
    for(var sIdx=0;sIdx<subEls.length;sIdx++){
      if(subEls[sIdx]){subEls[sIdx].innerHTML="";subEls[sIdx].hidden=true;subEls[sIdx].style.display="none";}
    }
    showPlayerToast("Subtítulos desactivados");
    updatePsvSubtitles();Va();wa();
  };
  row.appendChild(offBtn);
  var buttons=[offBtn];
  for(var i=0;i<tracks.length;i++)(function(tr){
    var isSel=!!Gi&&((Qi&&Qi.generated&&tr.generated&&Qi._index===tr._index)||(Qi&&Qi.url&&tr.url&&Qi.url===tr.url)||(Qi&&void 0!==Qi.exoIndex&&void 0!==tr.exoIndex&&Qi.exoIndex===tr.exoIndex)||(Qi&&void 0!==Qi.avIndex&&void 0!==tr.avIndex&&Qi.avIndex===tr.avIndex)||(Qi&&void 0!==Qi.hlsIndex&&void 0!==tr.hlsIndex&&Qi.hlsIndex===tr.hlsIndex)||(Qi&&void 0!==Qi.textTrackIndex&&void 0!==tr.textTrackIndex&&Qi.textTrackIndex===tr.textTrackIndex));
    var btn=n("button","psv-btn focusable"+(isSel?" is-selected":""));
    var chk=n("span","psv-check","✔");
    chk.style.display=isSel?"inline-block":"none";
    btn.appendChild(chk);
    btn.appendChild(document.createTextNode(tr.label||ja(tr.lang||"Sub")));
    btn._track=tr;
    btn._activate=function(){
      Qi=tr;Gi=true;Ji=true;window.__subtitlesEnabled=true;
      try{localStorage.setItem('xuper_subtitles_enabled','true');}catch(e){}
      if(ke.playback)ke.playback.subtitle=true;
      saveGlobalPlaybackPrefs();
      var subEls=[r("player-subtitles"),r("subtitle-layer")];
      for(var sIdx=0;sIdx<subEls.length;sIdx++){
        if(subEls[sIdx]){subEls[sIdx].hidden=false;subEls[sIdx].style.display="";}
      }
      if(!tr.generated&&"function"===typeof xeAutoSubsStop)xeAutoSubsStop();
      xeApplySubtitleTrack(tr);
      la();
      showPlayerToast("Subtítulos: "+(tr.label||ja(tr.lang||"Sub")));
      updatePsvSubtitles();Va();wa();
    };
    row.appendChild(btn);buttons.push(btn);
  })(tracks[i]);
  if(wasInRow){
    var match=null;
    for(var b=0;b<buttons.length;b++){if(buttons[b].textContent===focusedText){match=buttons[b];break;}}
    if(!match)match=buttons.filter(function(b){return b.classList.contains("is-selected")})[0]||buttons[0];
    if(match)Fe(match,!0);
  }
}
function Va(){
  var e=getAvailableSubtitleTracks();
  "function"===typeof xeSyncAutoSubsUi&&xeSyncAutoSubsUi();
  /* La preferencia del usuario (Gi / localStorage) solo la cambia el usuario;
     que la lista de pistas esté vacía un momento no debe apagarla. */
  if(Di){
    var t=Di.parentNode;if(t)t.classList.remove("is-hidden");
    Di.classList.toggle("is-on",!!Gi);
    Di.setAttribute("aria-pressed",Gi?"true":"false");
    var i=Di.querySelector(".dps-switch-text");if(i)i.textContent=Gi?"ON":"OFF";
    Di._hasDirectClick=!0;Di._activate=function(){if(Date.now()-(Di._lastToggleTs||0)<350)return;Di._lastToggleTs=Date.now();toggleSubtitles();};Di.setAttribute("role","switch");Di.setAttribute("aria-label","Activar o desactivar subtítulos");Di.onclick=function(ev){if(ev){ev.preventDefault();ev.stopPropagation();}if(Date.now()-(Di._lastToggleTs||0)<350)return;Di._lastToggleTs=Date.now();Fe(Di,!0);toggleSubtitles();};if(document.documentElement.classList.contains("xe-device-tv")){Di.setAttribute("tabindex","0");}
  }
  if(Pi)Pi.classList.toggle("is-visible",!!Gi);
  if(Ni)Ni.classList.toggle("is-visible",true);
  if(Ri)Ri.classList.toggle("is-visible",true);
  if(Gi&&Ui){
    o(Ui);
    for(var a=0;a<e.length;a++)(function(subTr){
      var isTrSel=!!Gi&&((Qi&&Qi.generated&&subTr.generated&&Qi._index===subTr._index)||(Qi&&Qi.url&&subTr.url&&Qi.url===subTr.url)||(Qi&&void 0!==Qi.avIndex&&void 0!==subTr.avIndex&&Qi.avIndex===subTr.avIndex)||(Qi&&void 0!==Qi.hlsIndex&&void 0!==subTr.hlsIndex&&Qi.hlsIndex===subTr.hlsIndex)||(Qi&&void 0!==Qi.textTrackIndex&&void 0!==subTr.textTrackIndex&&Qi.textTrackIndex===subTr.textTrackIndex));
      var btn=n("button","dps-btn focusable"+(isTrSel?" is-selected":""));
      btn.textContent=subTr.label||ja(subTr.lang||"Sub");
      btn._activate=function(){
        Qi=subTr;Gi=true;Ji=true;window.__subtitlesEnabled=true;
        try{localStorage.setItem('xuper_subtitles_enabled','true');}catch(_e){}
        if(ke.playback)ke.playback.subtitle=true;
        saveGlobalPlaybackPrefs();
        var subEls=[r("player-subtitles"),r("subtitle-layer")];
        for(var sIdx=0;sIdx<subEls.length;sIdx++){
          if(subEls[sIdx]){subEls[sIdx].hidden=false;subEls[sIdx].style.display="";}
        }
        if(!subTr.generated&&"function"===typeof xeAutoSubsStop)xeAutoSubsStop();
        xeApplySubtitleTrack(subTr);
        cn("");showPlayerToast("Subtítulos: "+btn.textContent);
        Va();updatePsvSubtitles();wa();
      };
      Ui.appendChild(btn);
    })(e[a]);
  }
  if(Fi)for(var rBtn=Fi.querySelectorAll(".dps-btn"),fl=0;fl<rBtn.length;fl++){var s=rBtn[fl].getAttribute("data-size");rBtn[fl].classList.toggle("is-selected",s===Yi);}
  if(Bi)for(var dBtn=Bi.querySelectorAll(".dps-btn"),bl=0;bl<dBtn.length;bl++){var p=dBtn[bl].getAttribute("data-style");dBtn[bl].classList.toggle("is-selected",p===Zi);}
  updatePsvSubStyle();updatePsvSubSize();bindDpsNavigation();
}function ja(e){var t=(e||"").toLowerCase().trim().replace(/_/g,"-");if(/^(pt-br|por-br|brasil|brazil)/.test(t))return"Portugués (Brasil)";if(/^(pt-pt|por-pt|portugal)/.test(t))return"Portugués (Portugal)";if(/^(pt|por|portuguese|portugu[eé]s)/.test(t))return"Portugués";if(/^(es-es|castellano|esp|spain|españa|castilian)/.test(t))return"Español España";if(/^(es-(419|mx|ar|co|pe|cl|lat)|esl|lat|latino)/.test(t))return"Español Latino";if(/^(spa|es|spanish|español)$/.test(t))return"Español Latino";if(/^(eng|ing|en|english|ingl[eé]s)/.test(t))return"Inglés";if(/^(jpn|jap|ja|japanese|japon[eé]s)/.test(t))return"Japonés";if(/^(kor|cor|ko|korean|coreano)/.test(t))return"Coreano";if(/^(fra|fre|fr|french|franc[eé]s)/.test(t))return"Francés";if(/^(ita|it|italian|italiano)/.test(t))return"Italiano";if(/^(deu|ger|de|german|alem[aá]n)/.test(t))return"Alemán";if(/^(chi|zho|zh|chinese|chino)/.test(t))return"Chino";if(/^(rus|ru|russian|ruso)/.test(t))return"Ruso";return t?(t.charAt(0).toUpperCase()+t.slice(1)):"Pista de audio"}function Wa(e,code){
$i=e;
Xi=!0;
var targetLang=String(code||"").toLowerCase();
function fail(err){console.warn("[audio]",err);showPlayerToast("No se pudo cambiar el idioma");}
try{
if(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()){window.XeExoPlayer.setAudioTrack(e,targetLang);}
else if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()){window.CactusAVPlay.setAudioTrack(e);}
else if(pe&&pe._hls&&pe._hls.audioTracks&&pe._hls.audioTracks.length){pe._hls.__xeManualAudio=e;pe._hls.audioTrack=e;}
else if(pe&&pe._cactusAudio&&typeof pe._cactusAudio.select==="function"){var p=pe._cactusAudio.select(e);p&&p.catch&&p.catch(fail);}
else if(pe&&pe.audioTracks&&pe.audioTracks.length){for(var i=0;i<pe.audioTracks.length;i++)pe.audioTracks[i].enabled=(i===e);}
}catch(err){fail(err);}
}function $a(){if(pe){var e=getVodCurrentTime(),t=ke.playerItem;if(e>0){window.__resumeStartTime=e;window.__simulatedCurrentTime=e;}var curHost=(t&&t._lastSlbHost)||(t&&t.data&&t.data.session&&t.data.session.host)||"";dn();cn("Cambiando reproductor…");un(t,function(u){if(u){pn(u);}else{ke.streamError||cn("Sin fuente de reproducción",!0);}},{forceRefresh:!0,excludeHost:curHost,startTime:e});}}function Xa(){if(se=r("player-stage"),de=r("player-infobar"),ve=r("player-vod-infobar"),ce=r("player-channels"),pe=r("player-video"),fe=r("player-status"),Se=r("player-osd-icon"),ue=se?se.querySelector(".player-frame"):null,he=r("vod-infobar-poster"),me=r("vod-infobar-title"),ge=r("vod-time-current"),ye=r("vod-time-total"),be=r("vod-seek-progress"),Ce=r("vod-seek-buffered"),we=r("vod-seek-thumb"),hi=r("player-playsetting-view"),gi=r("psv-sec-selection"),yi=r("psv-episodes-row"),Li=r("psv-btn-episodes"),bi=r("psv-btn-config"),Ci=r("psv-btn-p1"),wi=r("psv-btn-p2"),Si=r("psv-sec-audio"),r("psv-sec-quality"),r("psv-quality-row"),r("psv-sec-aspect"),r("psv-sec-player"),xi=r("psv-btn-feedback"),_i=r("psv-aspect-row"),ki=r("player-episodes"),Ii=r("pe-title"),Ti=r("pe-sub"),Ei=r("pe-seasons"),Mi=r("pe-seasons-col"),qi=r("pe-episodes"),Oi=r("pe-season-label"),Li&&(Li._activate=function(){Ma()}),xi&&(xi._activate=function(){wa()}),bi&&(bi._activate=function(){Ba()}),Ci&&(Ci._activate=function(){fa(da(),!0),Ra(),wa(),$a()}),wi&&(wi._activate=function(){fa(da(),!1),Ra(),wa(),$a()}),_i)for(var e=_i.querySelectorAll(".psv-btn"),t=0;t<e.length;t++)(function(e){e._activate=function(){var v=e.getAttribute("data-aspect");Fa(v);var idx=["cover","contain","16-9","4-3"].indexOf(v);if(idx>=0&&ke.playback){ke.playback.screen=idx;saveGlobalPlaybackPrefs();}}})(e[t]);
var psvStyleRow=r("psv-sub-style-row");if(psvStyleRow)for(var sBtns=psvStyleRow.querySelectorAll(".psv-btn"),sb=0;sb<sBtns.length;sb++)(function(btn){btn._activate=function(){Zi=btn.getAttribute("data-style")||"white";try{localStorage.setItem('xuper_sub_style',Zi);}catch(e){}if(ke.playback)ke.playback.style=(Zi==="white"?0:(Zi==="yellow"?1:2));la();updatePsvSubStyle();Va();showPlayerToast("Formato: "+(btn.textContent||"").replace("✔","").trim());};})(sBtns[sb]);
var psvSizeRow=r("psv-sub-size-row");if(psvSizeRow)for(var zBtns=psvSizeRow.querySelectorAll(".psv-btn"),zb=0;zb<zBtns.length;zb++)(function(btn){btn._activate=function(){Yi=btn.getAttribute("data-size")||"normal";try{localStorage.setItem('xuper_sub_size',Yi);}catch(e){}if(ke.playback)ke.playback.size=(Yi==="normal"?0:(Yi==="big"?1:2));la();updatePsvSubSize();Va();showPlayerToast("Tamaño: "+(btn.textContent||"").replace("✔","").trim());};})(zBtns[zb]);if(mi=r("dialog-playsettings"),Ai=r("dps-audio-options"),Di=r("dps-sub-switch"),Pi=r("dps-row-lang"),Ni=r("dps-row-size"),Ri=r("dps-row-style"),Ui=r("dps-lang-options"),Fi=r("dps-size-options"),Bi=r("dps-style-options"),Hi=r("dps-btn-exit"),zi=r("player-subtitles"),Di&&(Di._hasDirectClick=!0,Di._activate=function(){if(Date.now()-(Di._lastToggleTs||0)<350)return;Di._lastToggleTs=Date.now();toggleSubtitles();}),Fi)for(var i=Fi.querySelectorAll(".dps-btn"),a=0;a<i.length;a++)(function(e){e._activate=function(){Yi=e.getAttribute("data-size")||"normal";try{localStorage.setItem("xuper_sub_size",Yi);}catch(err){}if(ke.playback)ke.playback.size=(Yi==="normal"?0:(Yi==="big"?1:2));la();Va();updatePsvSubSize();}})(i[a]);if(Bi)for(var l=Bi.querySelectorAll(".dps-btn"),s=0;s<l.length;s++)(function(e){e._activate=function(){Zi=e.getAttribute("data-style")||"white";try{localStorage.setItem("xuper_sub_style",Zi);}catch(err){}if(ke.playback)ke.playback.style=(Zi==="white"?0:(Zi==="yellow"?1:2));la();Va();updatePsvSubStyle();}})(l[s]);Hi&&(Hi._activate=function(){Ha()}),xeBindQualityButtons(),"function"===typeof xeBindAudioBoostButtons&&xeBindAudioBoostButtons(),bindDpsNavigation(),la(),Fa(["cover","contain","16-9","4-3"][ke.playback&&ke.playback.screen]||ea),o(de),o(ce),se.classList.add("focusable"),se._onMove=function(e){return"vod"===ke.playerMode?("left"===e?(si(-10),!0):"right"===e?(si(10),!0):"down"===e?(pi(),moveVodControlFocus("enter"),!0):"up"===e&&(ke.infobar?ui():pi(),!0)):("left"===e||"right"===e?(wn(!1),!0):"up"===e?(St(ke.channel-1),!0):"down"===e&&(St(ke.channel+1),!0))},se._activate=function(){if("vod"===ke.playerMode){di();}else if(ke.channelsOpen){Sn();}else if(ke.infobar){ui();}else{pi();}};var piLogo=n("div","pi-logo"),piIndex=n("div","pi-index"),piName=n("div","pi-name"),piStar=n("button","pi-star focusable","☆");piStar.style.display="block";piStar.setAttribute("tabindex","0"),piStar._activate=function(){var curCh=("live"===ke.playerMode&&window.__xuperCurrentLiveChannel)?window.__xuperCurrentLiveChannel:z[ke.channel];if(curCh){var added=toggleChannelFavorite(curCh),isFav=isChannelFavorite(curCh);if(isFav){piStar.style.display="none";showPlayerToast("⭐ Agregado a favoritos");Fe(se);}else{piStar.style.display="block";piStar.textContent="☆";showPlayerToast("Eliminado de favoritos");}(rt&&(rt.id==="favorites"||rt.isFavorite))&&loadFavoritesCategory(function(){Ja();}),ci()}},piStar._onMove=function(dir){if("left"===dir||"right"===dir)return Fe(se),ci(),!0;if("up"===dir)return ke.channel>0?St(ke.channel-1,!1):z.length&&St(z.length-1,!1),pi(),!0;if("down"===dir)return ke.channel<z.length-1?St(ke.channel+1,!1):z.length&&St(0,!1),pi(),!0;return!1;},de.appendChild(piLogo),de.appendChild(piIndex),de.appendChild(piName),de.appendChild(piStar);var y=n("div","pc-header");
y.appendChild(n("div","pc-title","CANALES"));
var pcActions=n("div","pc-header-actions");
function bindDirectClick(el,fn){if(!el)return;el._hasDirectClick=!0;el._activate=fn;el.onclick=function(ev){if(ev){ev.preventDefault();ev.stopPropagation();}Fe(el,!0);fn.call(el);};}
var pcMenuBtn=n("button","pc-header-btn is-menu focusable","← Menú");pcMenuBtn.type="button";
bindDirectClick(pcMenuBtn,function(){exitPlayerToMenu();});
var pcCloseBtn=n("button","pc-header-btn is-close focusable","✕ Cerrar");pcCloseBtn.type="button";
bindDirectClick(pcCloseBtn,function(){Sn();});
pcActions.appendChild(pcMenuBtn);
pcActions.appendChild(pcCloseBtn);
y.appendChild(pcActions);
var ptbBack=r("ptb-btn-back"),ptbCh=r("ptb-btn-channels"),ptbPrev=r("ptb-btn-prev"),ptbNext=r("ptb-btn-next"),ptbFav=r("ptb-btn-fav"),ptbPlay=r("ptb-btn-playpause"),ptbEp=r("ptb-btn-episodes"),ptbSet=r("ptb-btn-settings"),ptbFull=r("ptb-btn-fullscreen"),ptbBar=r("player-touch-bar");
bindDirectClick(ptbBack,function(){exitPlayerToMenu();});
bindDirectClick(ptbCh,function(){ke.channelsOpen?Sn():wn(!1);});
bindDirectClick(ptbPrev,function(){ke.channel>0?St(ke.channel-1,!0):z.length&&St(z.length-1,!0);pi();});
bindDirectClick(ptbNext,function(){ke.channel<z.length-1?St(ke.channel+1,!0):z.length&&St(0,!0);pi();});
bindDirectClick(ptbFav,function(){var curCh=("live"===ke.playerMode&&window.__xuperCurrentLiveChannel)?window.__xuperCurrentLiveChannel:z[ke.channel];if(curCh){var added=toggleChannelFavorite(curCh);ptbFav.textContent=added?"★":"☆";showPlayerToast(added?"⭐ Agregado a favoritos":"Eliminado de favoritos");(rt&&(rt.id==="favorites"||rt.isFavorite))&&loadFavoritesCategory(function(){Ja();});bn();}});
bindDirectClick(ptbPlay,function(){di();});
bindDirectClick(ptbEp,function(){if("vod"===ke.playerMode&&ke.playerItem&&I(ke.playerItem))Ma();});
bindDirectClick(ptbSet,function(){if(ji){Ha();return}Ba(null,"live"===ke.playerMode?"aspect":"all");});
bindDirectClick(ptbFull,function(){togglePlayerMaximize();});
var vodBack=r("vod-btn-back"),vodPP=r("vod-btn-playpause"),vodRW=r("vod-btn-rw"),vodFF=r("vod-btn-ff"),vodEp=r("vod-btn-episodes"),vodSet=r("vod-btn-settings"),vodFull=r("vod-btn-fullscreen");
bindDirectClick(vodBack,function(){exitPlayerToMenu();});
bindDirectClick(vodPP,function(){di();});
bindDirectClick(vodRW,function(){si(-10);});
bindDirectClick(vodFF,function(){si(10);});
bindDirectClick(vodEp,function(){if("vod"===ke.playerMode&&ke.playerItem&&I(ke.playerItem))Ma();});
bindDirectClick(vodSet,function(){ji?Ha():Ba(null,"all");});
bindDirectClick(vodFull,function(){if(isPlayerMaximized()&&ke._enteredViaMaximize&&ke.playerReturn&&"detail"===ke.playerReturn.screen){exitPlayerToMenu();return;}togglePlayerMaximize();});
var seekEl=r("vod-seekbar");
if(seekEl&&!seekEl._seekBound){
  seekEl._seekBound=true;
  seekEl.setAttribute("role","slider");
  seekEl.setAttribute("aria-label","Posición de reproducción");
  seekEl.setAttribute("tabindex","0");
  var _scrubActive=false,_scrubTarget=0,_activePointerId=null;
  function _calcScrubPct(clientX,clientY){
    var rect=seekEl.getBoundingClientRect();
    if(!rect||rect.width<=0||rect.height<=0)return 0;
    var vertical=(document.documentElement.classList.contains("xe-mobile-landscape-rot")&&rect.height>rect.width);
    var pct=vertical?(clientY-rect.top)/rect.height:(clientX-rect.left)/rect.width;
    return Math.max(0,Math.min(1,pct));
  }
  function _previewScrub(clientX,clientY){
    if("vod"!==ke.playerMode)return;
    var dur=getVodDuration();
    if(!dur||dur<=0)return;
    _scrubTarget=_calcScrubPct(clientX,clientY)*dur;
    oi(_scrubTarget,dur);
    pi();
  }
  function _beginScrub(ev){
    if("vod"!==ke.playerMode)return;
    _scrubActive=true;window.__vodScrubActive=true;
    _activePointerId=ev.pointerId===undefined?null:ev.pointerId;
    seekEl.classList.add("is-scrubbing");
    try{if(ev.pointerId!==undefined&&seekEl.setPointerCapture)seekEl.setPointerCapture(ev.pointerId);}catch(_){}
    if(ev.cancelable)ev.preventDefault();
    ev.stopPropagation();
    _previewScrub(ev.clientX,ev.clientY);
  }
  function _moveScrub(ev){
    if(!_scrubActive)return;
    if(_activePointerId!==null&&ev.pointerId!==undefined&&ev.pointerId!==_activePointerId)return;
    if(ev.cancelable)ev.preventDefault();
    _previewScrub(ev.clientX,ev.clientY);
  }
  function _endScrub(ev){
    if(!_scrubActive)return;
    if(_activePointerId!==null&&ev&&ev.pointerId!==undefined&&ev.pointerId!==_activePointerId)return;
    if(ev&&isFinite(ev.clientX)&&isFinite(ev.clientY))_previewScrub(ev.clientX,ev.clientY);
    _scrubActive=false;_activePointerId=null;window.__vodScrubActive=false;
    seekEl.classList.remove("is-scrubbing");
    seekVodTo(_scrubTarget,false);
  }
  function _cancelScrub(){_scrubActive=false;_activePointerId=null;window.__vodScrubActive=false;seekEl.classList.remove("is-scrubbing");}
  if(window.PointerEvent){
    seekEl.addEventListener("pointerdown",_beginScrub,{passive:false});
    window.addEventListener("pointermove",_moveScrub,{passive:false});
    window.addEventListener("pointerup",_endScrub,{passive:false});
    window.addEventListener("pointercancel",_cancelScrub,{passive:true});
  }else{
    seekEl.addEventListener("mousedown",_beginScrub,false);
    window.addEventListener("mousemove",_moveScrub,false);
    window.addEventListener("mouseup",_endScrub,false);
    seekEl.addEventListener("touchstart",function(ev){if(!ev.touches||!ev.touches.length)return;_beginScrub({clientX:ev.touches[0].clientX,clientY:ev.touches[0].clientY,cancelable:ev.cancelable,preventDefault:function(){ev.preventDefault();},stopPropagation:function(){ev.stopPropagation();}});},{passive:false});
    window.addEventListener("touchmove",function(ev){if(!_scrubActive||!ev.touches||!ev.touches.length)return;_moveScrub({clientX:ev.touches[0].clientX,clientY:ev.touches[0].clientY,cancelable:ev.cancelable,preventDefault:function(){ev.preventDefault();}});},{passive:false});
    window.addEventListener("touchend",function(ev){if(!_scrubActive)return;var t=ev.changedTouches&&ev.changedTouches[0];_endScrub(t||null);},{passive:true});
    window.addEventListener("touchcancel",_cancelScrub,{passive:true});
  }
  seekEl.addEventListener("keydown",function(ev){
    if("vod"!==ke.playerMode)return;
    var target=null;
    if(ev.key==="ArrowLeft")target=getVodCurrentTime()-10;
    else if(ev.key==="ArrowRight")target=getVodCurrentTime()+10;
    else if(ev.key==="Home")target=0;
    else if(ev.key==="End")target=getVodDuration()-1;
    if(target!==null){ev.preventDefault();ev.stopPropagation();seekVodTo(target,true);}
  });
  seekEl.addEventListener("click",function(ev){ev.stopPropagation();});
}
if(se&&!se._stageBound){
  se._stageBound=!0;
  var _lastHoverTs=0;
  var playerRoot=r("screen-player")||se;
  playerRoot.addEventListener("mousemove",function(){
    if(("player"!==ke.screen&&"detail"!==ke.screen)||isMobileViewport())return;
    var now=Date.now();
    if(now-_lastHoverTs>250){_lastHoverTs=now;pi();}
  });
  se.addEventListener("click",function(ev){
    if(s(ev.target,".ptb-btn,.vod-ctrl-btn,.pc-header-btn,#xuper-unmute-btn,#xuper-live-unmute-btn,#player-vod-infobar,#player-touch-bar,.player-infobar,.player-status-btn,.player-channels,.dialog-playsettings,.dialog-playsettings-overlay,.player-episodes,#cactus-live-status,#cactus-vod-hint"))return;
    if("detail"===ke.screen){xeToggleControls();return;}
    if(isMobileViewport()){if(ke.channelsOpen){Sn();}else{xeToggleControls();}return;}
    if("vod"===ke.playerMode){di();return;}
    if(ke.channelsOpen){Sn();}else{ke.infobar?ui():pi();}
  });
}
ce.appendChild(y);var C=n("div","pc-categories scrollable");C.id="pc-categories",ce.appendChild(C),ce.appendChild(n("div","pc-div"));var w=n("div","pc-list scrollable");ce.appendChild(w),Qa(),Ja();var S=n("div","pc-menu");S.appendChild(n("div","ic")),S.appendChild(n("div","l1","Presione [OK] para reproducir")),S.appendChild(n("div","l2","(Arriba/Abajo: Lista • Izquierda: Categorías • Derecha: Canales / Salir)")),ce.appendChild(S)}var __chLogoPauseTimer=null;
function updateVisibleChannelLogos(targetEl,immediate){
  if(__chLogoPauseTimer){clearTimeout(__chLogoPauseTimer);__chLogoPauseTimer=null;}
  var elapsed=Date.now()-__lastNavInputTs;
  if(!immediate&&elapsed<150){
    __chLogoPauseTimer=setTimeout(function(){
      __chLogoPauseTimer=null;
      updateVisibleChannelLogos(targetEl,!1);
    },155-elapsed);
    return;
  }
  if(!ce)return;
  var p=ce.querySelector(".pc-list");
  if(!p||!De||!De.length)return;
  var startIdx=0,endIdx=Math.min(De.length-1,25);
  if(targetEl&&void 0!==targetEl._channel){
    var curIdx=targetEl._channel;
    startIdx=Math.max(0,curIdx-12);
    endIdx=Math.min(De.length-1,curIdx+16);
  }else{
    // Durante el desplazamiento usar la posición real de la lista,
    // no el canal enfocado, que puede haber quedado en otro bloque.
    var listTop=p.scrollTop||0,listBottom=listTop+(p.clientHeight||750);
    var firstVisible=-1,lastVisible=-1;
    for(var vi=0;vi<De.length;vi++){
      var visibleRow=De[vi];
      if(!visibleRow)continue;
      var rTop=visibleRow.offsetTop||0,rBottom=rTop+(visibleRow.offsetHeight||95);
      if(rTop>=listBottom)break;
      if(rBottom>listTop){
        if(firstVisible<0)firstVisible=vi;
        lastVisible=vi;
      }
    }
    if(firstVisible>=0){
      startIdx=Math.max(0,firstVisible-10);
      endIdx=Math.min(De.length-1,lastVisible+12);
    }else{
      var rowH=95,top=p.scrollTop||0;
      startIdx=Math.max(0,Math.floor(top/rowH)-6);
      endIdx=Math.min(De.length-1,Math.ceil((top+(p.clientHeight||750))/rowH)+14);
    }
  }
  for(var i=startIdx;i<=endIdx;i++){
    var row=De[i];
    if(row&&row._logoImg&&row._logoImg._src&&!row._logoImg._loaded){
      (function(im){
        im._loaded=!0;
        im.onerror=function(){xeChannelLogoFallback(this,this.getAttribute("data-xe-ch-name")||"");};
        im.onload=function(){if((this.naturalWidth===0||this.naturalHeight===0)&&String(this.src||"").indexOf("data:image/svg+xml")!==0)xeChannelLogoFallback(this,this.getAttribute("data-xe-ch-name")||"");};
        im.src=im._src;
      })(row._logoImg);
    }
  }
}
function scrollChannelIntoView(el){if(!el)return;var p=el.parentNode;if(!p)return;var top=el.offsetTop,h=el.offsetHeight;if(top<p.scrollTop+40){p.scrollTop=Math.max(0,top-60);}else if(top+h>p.scrollTop+p.clientHeight-40){p.scrollTop=top+h-p.clientHeight+60;}updateVisibleChannelLogos(el);}function showCategoryLoading(catName){if(!ce)return;var pcList=ce.querySelector(".pc-list");if(!pcList)return;o(pcList);De=[];var wrap=n("div","pc-loading-channels"),sp=n("div","pc-loading-spinner"),tx=n("div","pc-loading-text","Cargando "+(catName||"canales")+"…");wrap.appendChild(sp),wrap.appendChild(tx),pcList.appendChild(wrap);}function Qa(){
  if(ce){
    var e=ce.querySelector(".pc-categories");
    if(e){
      var wasInCats=!!s(ke.focus,".pc-categories"),oldCatId=(ke.focus&&ke.focus._cat)?ke.focus._cat.id:(rt?rt.id:null);
      o(e);
      var rawCats = (nt && nt.length) ? nt.slice() : [
        {id:76182,name:"Todos"},{id:"argentina",name:"Argentina"},{id:76206,name:"Deportes"},{id:76205,name:"Cine y Series"},
        {id:79146,name:"Infantil"},{id:76188,name:"Colombia"},{id:76191,name:"España"},{id:76197,name:"México"}
      ];
      var normalCats = [], hasAd = false;
      for(var nc=0; nc<rawCats.length; nc++){
        var cItem = rawCats[nc];
        if(!cItem) continue;
        if(cItem.id === "search" || cItem.isSearch || cItem.id === "favorites" || cItem.isFavorite || /vivo\s*gratis/i.test(String(cItem.name||cItem.id||""))) continue;
        var isAdCat = (Number(cItem.id)===76208||/18\+|adult|xxx/i.test(String(cItem.name||"")));
        if(isAdCat&&!xeAdultEnabled())continue;
        if(isAdCat) hasAd = true;
        normalCats.push(cItem);
      }
      if(xeAdultEnabled() && !hasAd){
        normalCats.push({id:76208,name:"🔞 18+ Adultos",code:"adult",isAddon:!1,isAdult:!0});
      }
      var todosIdx = -1;
      for(var ti=0; ti<normalCats.length; ti++){
        if(normalCats[ti].id === 76182 || normalCats[ti].name === "Todos"){
          todosIdx = ti;
          break;
        }
      }
      var todosItem = {id:76182, name:"Todos"};
      if(todosIdx >= 0){
        todosItem = normalCats.splice(todosIdx, 1)[0];
      }
      var t = [
        {id: "search", name: "🔍 Buscar", isSearch: true},
        {id: "favorites", name: "⭐ Favoritos", isFavorite: true},
        todosItem
      ].concat(normalCats);
      nt = t;
      if(!rt) rt = todosItem;

      for(var i=[], a=0; a<t.length; a++){
        var rCat = t[a];
        var l = n("button", "pc-cat-pill focusable" + (rCat.isSearch ? " is-search" : rCat.isFavorite ? " is-favorite" : ""), rCat.name);
        l._cat = rCat;
        l._idx = a;
        if(rt ? rt.id === rCat.id : (rCat.id === 76182 || a === 2)) l.classList.add("is-selected");

        if(rCat.isSearch){
          l._activate = function(){
            openLiveChannelSearch("internal");
          };
        } else if(rCat.isFavorite){
          l._activate = (function(cat, pill){
            return function(){
              for(var p=0; p<i.length; p++) i[p].classList.remove("is-selected");
              pill.classList.add("is-selected");
              rt = cat;
              if(window.XePlayerSources&&window.XePlayerSources.setActiveCategory)window.XePlayerSources.setActiveCategory(cat);
              loadFavoritesCategory(function(){
                Ja();
                if(De.length){
                  Fe(De[0]);
                  scrollChannelIntoView(De[0]);
                }
              });
            };
          })(rCat, l);
        } else {
          l._activate = (function(cat, pill){
            return function(){
              if(cat&&(cat.isAgenda||cat.id==="sports-agenda")){
                xeOpenPanelAgenda();
                return;
              }
              if(rt && rt.id === cat.id && !window.__categoryLoading && De && De.length){
                var cur = De.filter(function(x){ return xeIsCurrentPlayingLiveChannel(z[x._channel],x._channel); })[0] || De[0];
                if(cur){ Fe(cur); scrollChannelIntoView(cur); }
                return;
              }
              if(window.__categoryLoading && rt && rt.id === cat.id) return;
              for(var p=0; p<i.length; p++) i[p].classList.remove("is-selected");
              pill.classList.add("is-selected");
              showCategoryLoading(cat.name);
              window.__categoryLoading = !0;
              var targetId = cat.id;
              var onLoaded = function(){
                window.__categoryLoading = !1;
                if(rt && rt.id === targetId){
                  Ja();
                  setTimeout(function(){
                    if(De && De.length){
                      var cur = De.filter(function(x){ return xeIsCurrentPlayingLiveChannel(z[x._channel],x._channel); })[0] || De[0];
                      Fe(cur);
                      scrollChannelIntoView(cur);
                    }
                  }, 50);
                }
              };
              gt(cat, onLoaded, !0);
            };
          })(rCat, l);
        }

        l._onMove = (function(catIdx, cat, pill){
          return function(dir){
            if("up" === dir){
              if(catIdx > 0 && i[catIdx-1]){
                Fe(i[catIdx-1]);
                Ga(e, i[catIdx-1]);
                return !0;
              }
              return !0;
            }
            if("down" === dir){
              if(catIdx < i.length-1 && i[catIdx+1]){
                Fe(i[catIdx+1]);
                Ga(e, i[catIdx+1]);
                return !0;
              }
              return !0;
            }
            if("left" === dir){
              return !0;
            }
            if("right" === dir){
              if(cat.isSearch){
                if(De && De.length){
                  Fe(De[0]);
                  scrollChannelIntoView(De[0]);
                  return !0;
                }
                Sn();
                return !0;
              }
              if(window.__categoryLoading) return !0;
              if(rt && rt.id === cat.id && De && De.length){
                var cur = De.filter(function(x){ return x._channel === ke.channel; })[0] || De[0];
                if(cur){ Fe(cur); scrollChannelIntoView(cur); return !0; }
              } else {
                pill._activate && pill._activate();
                return !0;
              }
              return !0;
            }
            return !1;
          };
        })(a, rCat, l);

        e.appendChild(l);
        i.push(l);
      }
      if(wasInCats && i.length){
        var match = i.filter(function(x){ return x._cat && x._cat.id === (rt ? rt.id : oldCatId); })[0] ||
                    i.filter(function(x){ return x.classList.contains("is-selected"); })[0] || i[0];
        if(match){ Fe(match); Ga(e, match); }
      }
    }
  }
}
function Ga(e,t){if(e&&t){var i=t.offsetTop,a=t.offsetHeight,n=e.scrollTop,r=e.clientHeight;i<n?e.scrollTop=Math.max(0,i-16):i+a>n+r&&(e.scrollTop=i+a-r+16)}}function Ja(){
  if(ce){
    var e=ce.querySelector(".pc-list");
    if(!e)return;
    if(ke.channelsOpen&&e.querySelector(".xe-list-agenda"))return;
    var wasInList=!!s(ke.focus,".pc-list"),oldCh=(ke.focus&&void 0!==ke.focus._channel)?ke.focus._channel:ke.channel;
    o(e);
    De=[];
    if(window.__jaBatchTimer){clearTimeout(window.__jaBatchTimer);window.__jaBatchTimer=null;}
    if(!z.length){
      var emptyMsgText=(rt&&(rt.id==="favorites"||rt.isFavorite))?"No hay canales en Favoritos. Agregue canales manteniendo presionado [OK] o con el botón Amarillo.":"No hay canales disponibles en esta categoría";
      var a=n("div","pc-empty-channels",emptyMsgText);
      return a.style.padding="30px 20px",a.style.color="#94a3b8",a.style.fontSize="20px",a.style.textAlign="center",void e.appendChild(a);
    }
    var count=z.length;
    var targetCh=(wasInList&&oldCh>=0&&oldCh<count)?oldCh:(ke.channel>=0&&ke.channel<count?ke.channel:0);
    var initialLimit=Math.min(count,Math.max(45,targetCh+30));
    var currentRendered=0;

    function renderRow(chIdx){
      var curCh=z[chIdx];
      var l=n("div","pc-row focusable");
      l._channel=chIdx;
      var sDiv=n("div","ic");
      var safeChLogo=curCh.logo?xeSafeUrl(curCh.logo):"";
      var img=n("img","ic-logo");
      img.alt="";
      img.decoding="async";
      img.setAttribute("data-xe-ch-name",curCh.name||"");
      if(safeChLogo&&0===safeChLogo.indexOf("media/")){
        img.src=safeChLogo;
        img._loaded=!0;
      }else if(safeChLogo){
        img._src=safeChLogo;
      }else{
        img.src=xeChannelBadgeDataUri(curCh.name||"TV");
        img._loaded=!0;
      }
      sDiv.appendChild(img);
      l._logoImg=img;
      var c=n("div","num",d(curCh.index||chIdx+1)),p=n("div","nm",curCh.name);
      p.setAttribute("data-xe-country",curCh.country||"");
      p.setAttribute("data-xe-lang",curCh.language||"");
      l.appendChild(sDiv),l.appendChild(c),l.appendChild(p);
      if(xeIsCurrentPlayingLiveChannel(curCh,chIdx))l.classList.add("is-current");
      l._activate=function(){St(chIdx,!0),Sn(),Fe(se)};
      l._onMove=function(dir){
        if("right"===dir)return Sn(),!0;
        if("left"===dir){
          var pill=ce.querySelector(".pc-cat-pill.is-selected")||ce.querySelector(".pc-cat-pill");
          return pill&&Fe(pill),!0;
        }
        if("up"===dir){
          if(chIdx>0&&De[chIdx-1]){Fe(De[chIdx-1]);scrollChannelIntoView(De[chIdx-1]);return!0;}
          return!0;
        }
        if("down"===dir){
          if(chIdx<count-1){
            if(chIdx>=De.length-1&&currentRendered<count){
              renderBatchSync(Math.min(count,currentRendered+40));
            }
            if(De[chIdx+1]){Fe(De[chIdx+1]);scrollChannelIntoView(De[chIdx+1]);return!0;}
          }
          return!0;
        }
        return!1;
      };
      return l;
    }

    function renderBatchSync(limit){
      if(currentRendered>=limit)return;
      var frag=document.createDocumentFragment();
      for(var i=currentRendered;i<limit;i++){
        var row=renderRow(i);
        frag.appendChild(row);
        De.push(row);
      }
      currentRendered=limit;
      e.appendChild(frag);
    }

    renderBatchSync(initialLimit);
    e.onscroll=function(){updateVisibleChannelLogos();};

    if(wasInList&&De.length){
      var targetRow=De.filter(function(x){return xeIsCurrentPlayingLiveChannel(z[x._channel],x._channel);})[0]||De.filter(function(x){return x._channel===oldCh;})[0]||De[0];
      if(targetRow){Fe(targetRow);scrollChannelIntoView(targetRow);updateVisibleChannelLogos(targetRow,!0);}
    }else{
      var targetRow=De.filter(function(x){return xeIsCurrentPlayingLiveChannel(z[x._channel],x._channel);})[0]||De[0];
      if(targetRow){scrollChannelIntoView(targetRow);updateVisibleChannelLogos(targetRow,!0);}
    }

    function scheduleNextBatch(){
      if(currentRendered>=count)return;
      window.__jaBatchTimer=setTimeout(function(){
        window.__jaBatchTimer=null;
        if(Date.now()-__lastNavInputTs<160){
          scheduleNextBatch();
          return;
        }
        var nextLimit=Math.min(count,currentRendered+60);
        renderBatchSync(nextLimit);
        if(currentRendered<count){
          scheduleNextBatch();
        }
      },25);
    }
    if(currentRendered<count){
      scheduleNextBatch();
    }
  }
}
var Ya="",Za=0,en="",tn=0,an=0,nn=null,rn=!1,on=null;function ln(){rn=!1,on&&(clearTimeout(on),on=null)}function showNativeUnmuteBtn(){if(!se||!pe)return;var ub=r("xuper-unmute-btn");if(!ub){ub=n("button","xuper-unmute-btn","🔊 Tocar para reproducir con sonido");ub.type="button";ub.id="xuper-unmute-btn";ub.onclick=function(ev){ev.stopPropagation();if(pe){pe.muted=!1;pe.volume=1;var playPromise=pe.play();if(playPromise&&playPromise.catch)playPromise.catch(function(){});}ub.parentNode&&ub.parentNode.removeChild(ub);};se.appendChild(ub);}}function hideNativeUnmuteBtn(){var ub=r("xuper-unmute-btn");if(ub&&ub.parentNode)ub.parentNode.removeChild(ub);}function sn(){if(nn=null,pe&&an){if(en){if(rn)return void(an=0);rn=!0;var e=tn+(pe.currentTime||0),t=Math.max(0,e+an);an=0;var i=ke.playerItem&&ke.playerItem.duration||pe.duration||0;i>0&&t>i-2&&(t=Math.max(0,i-2)),tn=Math.floor(t);var sep=en.indexOf("?")!==-1?"&":"?";var a=en+sep+"start="+tn;return on=setTimeout(ln,12e3),void pn(a)}var n=(pe.currentTime||0)+an;an=0;var r=pe.duration||0;n<0&&(n=0),r>0&&n>r-1&&(n=r-1);try{pe.currentTime=n}catch(e){}}else an=0}/* duplicate si removed */function dn(){stopPlayerTicker();hideNativeUnmuteBtn();try{if(window.XeYouTube)window.XeYouTube.hide(se);}catch(_){}if(nextEpAutoTimer){clearTimeout(nextEpAutoTimer);nextEpAutoTimer=null;}episodeCompletionFired=!1;if(!window.__xeTimeKey||window.__xeTimeKey===xeVodKey(ke.playerItem||ke.detail,ke.playerEpisode))saveXuperHistory(window.__simulatedCurrentTime||0,(pe&&pe.duration)||7200,true);try{if(window.CactusVODBrowser&&typeof window.CactusVODBrowser.stop==="function")window.CactusVODBrowser.stop();}catch(e){}try{if(window.CactusLiveTV&&typeof window.CactusLiveTV.stop==="function")window.CactusLiveTV.stop();}catch(e){}try{if(window.XeExoPlayer&&typeof window.XeExoPlayer.stop==="function")window.XeExoPlayer.stop();}catch(e){}try{if(window.CactusAVPlay&&typeof window.CactusAVPlay.stop==="function")window.CactusAVPlay.stop();}catch(e){}try{xeDestroyShaka(pe);}catch(e){}try{if(typeof window.__xeRemoveNoReferrer==="function")window.__xeRemoveNoReferrer(document.querySelector('meta[name="referrer"][data-xe-flow-direct]'));}catch(_){}try{window.XuperRelay.destroyHls(pe);}catch(e){}if("live"!==ke.playerMode){se&&se.classList.remove("is-vod");ve&&ve.classList.remove("is-active");}var spNode=r("screen-player");if(spNode){spNode.classList.remove("cactus-live-15","cactus-browser-vod","cactus-av-active");}document.documentElement.classList.remove("modal-open","cactus-av-active");document.body&&document.body.classList.remove("cactus-av-active");var clsEl=r("cactus-live-status");if(clsEl)clsEl.hidden=!0;var cvhEl=r("cactus-vod-hint");if(cvhEl&&cvhEl.parentNode)cvhEl.parentNode.removeChild(cvhEl);ke.streamError="",cn(""),hideLiveChannelLoader(),li("none"),ri(),nn&&(clearTimeout(nn),nn=null,an=0),ln(),en="",tn=0,Za++;"function"===typeof xeAutoSubsStop&&xeAutoSubsStop();if(Qi&&Qi.generated){Qi=null;Ji=!1;ta=[];window.__lastLoadedSubUrl=null;}"function"===typeof xeAutoSubsDiscardTrack&&xeAutoSubsDiscardTrack();if(window.__vodLoadingKey="",Ya="",pe){if(pe._vodMp4StallTimer){clearTimeout(pe._vodMp4StallTimer);pe._vodMp4StallTimer=null;}pe.onerror=null;pe.onloadeddata=null;pe.oncanplay=null;pe.onloadedmetadata=null;pe.ondurationchange=null;pe.onplaying=null;pe.ontimeupdate=null;pe.onpause=null;pe.onplay=null;pe.onwaiting=null;pe.onstalled=null;pe.onended=null;pe._hlsFatal=!1;try{pe.pause()}catch(e){}try{pe.currentTime=0}catch(e){}pe.removeAttribute("src");try{pe.src=""}catch(e){}for(;pe.firstChild;)pe.removeChild(pe.firstChild);pe.classList.remove("is-active"),ue&&(ue.style.display="block")}}var liveWatchdogTimer=null;
function showLiveChannelLoader(chName){
  var ldr=r("player-live-loader");
  if(ldr){
    var chEl=r("live-loader-channel");
    if(chEl) chEl.textContent = chName ? "Cargando " + chName + "…" : "Cargando señal…";
    ldr.classList.add("is-visible");
  }
}
function hideLiveChannelLoader(){
  var ldr=r("player-live-loader");
  if(ldr) ldr.classList.remove("is-visible");
}
function clearLiveWatchdog(){
  if(liveWatchdogTimer){clearTimeout(liveWatchdogTimer);liveWatchdogTimer=null;}
}
function startLiveWatchdog(reqId){
  clearLiveWatchdog();
  liveWatchdogTimer=setTimeout(function(){
    liveWatchdogTimer=null;
    if("player"===ke.screen&&"live"===ke.playerMode&&mn===reqId){
      var isHtmlPlaying=pe&&!pe.paused&&pe.currentTime>0;
      var isLivePlaying=(window.CactusLiveTV&&window.CactusLiveTV.active&&window.CactusLiveTV.active())||(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive())||(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive());
      if(!isHtmlPlaying&&!isLivePlaying&&!window.__liveHasPlayed){
        var curCh=window.__xuperCurrentLiveChannel;
        if(curCh&&xeTryNextLiveSource(curCh,"player",Ya,"Tiempo de espera de señal agotado"))return;
        hideLiveChannelLoader();
        ke.streamError="Tiempo de espera de señal agotado";
        cn(ke.streamError,!0);
      }
    }
  },40000);
}
window.__onStreamPlaying=function(){
  var firstPlayingUi=!window.__xuperPlayingUiShown;
  try{window.XeTiming&&window.XeTiming.log("▶ reproduciendo",!0);}catch(e){}
  window.__xuperPlayingUiShown=!0;
  window.__liveConnecting=!1;
  window.__liveHasPlayed=!0;
  clearLiveWatchdog();
  hideLiveChannelLoader();
  ke.streamError="";
  cn("");
  syncPlayPauseButtons();
  syncFullscreenButtons();
  if(firstPlayingUi&&"function"===typeof xeApplyAudioBoostForCurrentVideo){try{xeApplyAudioBoostForCurrentVideo();}catch(e){}}if("vod"===ke.playerMode&&ke.playerItem){try{var natList="function"===typeof getAvailableSubtitleTracks?getAvailableSubtitleTracks(!0):[];var sigParts=[];for(var si=0;si<natList.length;si++){sigParts.push((natList[si].lang||"")+":"+(natList[si].label||"")+":"+(natList[si].url||natList[si].hlsIndex||natList[si].avIndex||si));}var curSig=("function"===typeof xeVodKey?xeVodKey(ke.playerItem,ke.playerEpisode):"")+"|"+sigParts.join(",");if(firstPlayingUi||window.__xeLastCaSig!==curSig){window.__xeLastCaSig=curSig;Ca(ke.playerItem);}}catch(e){}}
  if(firstPlayingUi&&("player"===ke.screen||"detail"===ke.screen)){pi();}
};
window.__onStreamError=function(err){
  var errStr=String(err&&err.message||err||"");
  if(/cancelad/i.test(errStr))return;
  if("player"===ke.screen&&"live"===ke.playerMode){
    var curCh=window.__xuperCurrentLiveChannel;
    if(curCh&&xeTryNextLiveSource(curCh,"player",Ya,errStr))return;
  }
  hideLiveChannelLoader();
  if("player"===ke.screen){
    if("live"===ke.playerMode){
      clearLiveWatchdog();
      ke.streamError=errStr||"Canal no disponible por el momento";
      cn(ke.streamError,!0);
    } else if("vod"===ke.playerMode){
      ke.streamError=errStr||"No se pudo reproducir el video";
      cn(ke.streamError,!0);
    }
  }
};
window.__xeBootAt=window.__xeBootAt||Date.now();
/* Arranque: durante los primeros segundos no se muestra el cartel rojo de error (la sesion/canal aun se esta preparando) */
function cn(e,isError){window.__xeSetPlayerStatusText=cn;if(e&&/cancelad/i.test(String(e))){ke.streamError="";return;}if(isError){hideLiveChannelLoader();}else if(e){var liveLdr=r("player-live-loader");if(liveLdr&&liveLdr.classList.contains("is-visible"))return;}if(e&&isError&&Date.now()-window.__xeBootAt<20000){ke.streamError="";fe||(fe=r("player-status"));if(fe){o(fe);fe.classList.remove("is-active","is-error");}return;}fe||(fe=r("player-status"));if(fe){o(fe);if(e){fe.appendChild(n("div","player-status-msg",String(e)));if(isError&&/portal100024|aaa10002[78]|aaa10000[123]|aaa10008\d|aaa10009\d|startPlayVOD|inv[aá]lid|expirad|sesi[oó]n|session|active|worker|puente/i.test(String(e))){var cfgBtn=n("button","player-status-btn focusable","⚙ Configurar Puente / Sesión");cfgBtn._activate=function(){if("player"===ke.screen)exitPlayerToMenu();else dn();Jt();var brIdx=0;for(var bi=0;bi<Le.length;bi++){if("bridge"===Le[bi].id){brIdx=bi;break;}}Kt(brIdx,!0);};fe.appendChild(cfgBtn);}fe.classList.add("is-active");fe.classList.toggle("is-error",!!isError);}else{fe.classList.remove("is-active","is-error");}}}function pn(e){window.pn=pn;var liveChannelForHls=("live"===ke.playerMode)?window.__xuperCurrentLiveChannel:null;window.__xuperPlayingUiShown=!1;if(pe&&e){if(xeShouldForceRelay(e,liveChannelForHls))e=xeBuildRelayUrl(e,liveChannelForHls);Ya=e;var relayTried=!!(window.XuperRelay&&window.XuperRelay.relayBase()&&e.indexOf(window.XuperRelay.relayBase()+"/stream?")===0);if(e.indexOf("__cactus_")===0||e.indexOf(".invalid")!==-1){var _isExoDummy=(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive());if(!(pe&&!pe.paused&&pe.readyState>=3&&pe.currentTime>0)&&!_isExoDummy){cn("Iniciando reproducción…");}pe.classList.add("is-active");Fa(ea||"contain");if(ue)ue.style.display="none";if(_isExoDummy){pe.onloadedmetadata=null;pe.ondurationchange=null;pe.oncanplay=null;pe.onwaiting=null;pe.onplaying=null;pe.ontimeupdate=null;pe.onpause=null;pe.onplay=null;pe.onended=null;ri();pi();return;}pe.onloadedmetadata=function(){if("vod"===ke.playerMode){try{Ca(ke.playerItem);}catch(_){}oi(pe.currentTime||0,(pe&&isFinite(pe.duration)&&pe.duration>0?pe.duration:0));}};pe.ondurationchange=function(){if("vod"===ke.playerMode){oi(pe.currentTime||0,(pe&&isFinite(pe.duration)&&pe.duration>0?pe.duration:0));}};pe.oncanplay=function(){d();};pe.onwaiting=function(){ke.streamError||cn("Cargando vídeo…");};pe.onplaying=function(){window.__onStreamPlaying&&window.__onStreamPlaying();d();};pe.ontimeupdate=function(){if(pe.currentTime>0){if(!window.__xuperPlayingUiShown&&window.__onStreamPlaying)window.__onStreamPlaying();d();}if("vod"===ke.playerMode){var cur=pe.currentTime||0,dur=(pe&&isFinite(pe.duration)&&pe.duration>0)?pe.duration:0;oi(cur,dur);sa(cur);}};pe.onpause=function(){ri();syncPlayPauseButtons();"vod"===ke.playerMode&&(li("pause"),pi());};pe.onplay=function(){syncPlayPauseButtons();if("vod"===ke.playerMode){li("none");ri();ni=setInterval(function(){if(("player"===ke.screen||"detail"===ke.screen)&&"vod"===ke.playerMode&&pe&&!pe.paused){var cur=pe.currentTime||0,dur=(pe&&isFinite(pe.duration)&&pe.duration>0)?pe.duration:0;oi(cur,dur);sa(cur);}},500);}};pe.onended=function(){syncPlayPauseButtons();if("vod"===ke.playerMode)handleEpisodeCompletion();};pi();return;}dn();Fa(ea||"contain");Ya=e;en="",tn=0;xePreconnect(e);cn("Conectando con el vídeo…"),ke.streamError="";try{pe.preload="auto"}catch(e){}pe.onerror=function(){if(Ya!==e)return;var c=pe.error?pe.error.code:0;if(!pe.currentSrc&&!pe.getAttribute("src")&&(!pe.children||!pe.children.length))return;if(pe._hlsInstance&&!pe._hlsFatal)return;if(pe._shakaInstance&&!pe._shakaFatal)return;if(!relayTried&&!/cvattv\.com\.ar/i.test(e)&&/^https?:\/\//i.test(e)&&window.XuperRelay&&window.XuperRelay.relayBase&&window.XuperRelay.relayBase()){if(window.XuperRelay.markStreamHostBlocked)window.XuperRelay.markStreamHostBlocked(e);var proxied=xeBuildRelayUrl(e,liveChannelForHls);if(proxied&&proxied!==e){return void pn(proxied);}}if(c===4&&(window.__liveConnecting||pe._hlsInstance||pe._shakaInstance||"live"===ke.playerMode)){console.warn("[Player video error suppressed code 4 during connect]");return;}if("vod"===ke.playerMode&&!pe._hlsInstance&&!pe._shakaInstance&&ke.playerItem&&ke.playerItem._portal&&(pe._vodMp4Retries||0)<3){var _recPos=en?(tn+(pe.currentTime||0)):(pe.currentTime||window.__simulatedCurrentTime||0);pe._vodMp4Retries=(pe._vodMp4Retries||0)+1;if(_recPos>0){window.__resumeStartTime=_recPos;window.__simulatedCurrentTime=_recPos;}cn("Renovando enlace del vídeo…");return void un(ke.playerItem,function(nu){if(nu)pn(nu);else{ke.streamError="Error de video (código "+c+")";cn(ke.streamError,!0);}},{forceRefresh:!0,excludeHost:ke.playerItem._lastSlbHost||"",startTime:_recPos});}if(window.XeWebSearch&&window.XeWebSearch.hasFallback&&window.XeWebSearch.hasFallback()){cn("Probando otra calidad…");return;}ln();clearLiveWatchdog();ke.streamError="Error de video canal (código "+c+")",pe.classList.remove("is-active"),ue&&(ue.style.display="block"),cn(ke.streamError,!0)},pe.onloadeddata=d,pe.oncanplay=function(){ln(),d()},pe.onloadedmetadata=function(){if(d(),"vod"===ke.playerMode){if(window.__resumeStartTime>2){var rs=Math.floor(window.__resumeStartTime);window.__resumeStartTime=0;if(en&&tn===0){var sep=en.indexOf("?")!==-1?"&":"?";return void pn(en+sep+"start="+rs);}else if(!en){try{pe.currentTime=rs;}catch(_){}}}try{Ca(ke.playerItem);}catch(e){}try{if(!Xi){getAvailableAudioTracks();if(pe._hls&&pe._hls.audioTracks&&pe._hls.audioTracks.length>1){var hLat=-1,hEsp=-1,hGen=-1;for(var h=0;h<pe._hls.audioTracks.length;h++){var hl=String(pe._hls.audioTracks[h].lang||pe._hls.audioTracks[h].name||"").toLowerCase();if(/es[-_]?(419|mx|ar|co|pe|cl|lat)|esl|latino/i.test(hl)){if(hLat<0)hLat=h;}else if(/es[-_]?es|castell|esp(?!l)|spain|españa/i.test(hl)){if(hEsp<0)hEsp=h;}else if(/^(es|spa)/i.test(hl)){if(hGen<0)hGen=h;}}var hChosen=(hLat>=0?hLat:(hEsp>=0?hEsp:hGen));if(hChosen>=0)pe._hls.audioTrack=hChosen;}}}catch(err){}var e=en?tn:pe.currentTime||0,t=pe&&isFinite(pe.duration)&&pe.duration>0?pe.duration:0,i=ke.playerEpisode&&ke.playerEpisode.duration?ai(ke.playerEpisode.duration):0,a=ke.playerItem&&ke.playerItem.duration?ai(ke.playerItem.duration):0;oi(e,t||i||a||0)}},pe.ondurationchange=function(){if("vod"===ke.playerMode){var e=en?tn+(pe.currentTime||0):pe.currentTime||0,t=pe&&isFinite(pe.duration)&&pe.duration>0?pe.duration:0,i=ke.playerEpisode&&ke.playerEpisode.duration?ai(ke.playerEpisode.duration):0,a=ke.playerItem&&ke.playerItem.duration?ai(ke.playerItem.duration):0;oi(e,t||i||a||0)}},pe.onplaying=function(){if(pe._vodMp4StallTimer){clearTimeout(pe._vodMp4StallTimer);pe._vodMp4StallTimer=null;}window.__onStreamPlaying&&window.__onStreamPlaying();d();syncPlayPauseButtons();if("vod"===ke.playerMode&&xeControlsVisible())ci();},pe.ontimeupdate=function(){if(pe._vodMp4StallTimer&&!pe.paused){clearTimeout(pe._vodMp4StallTimer);pe._vodMp4StallTimer=null;}if(pe.currentTime>0&&(window.__onStreamPlaying&&window.__onStreamPlaying(),d()),"vod"===ke.playerMode){var e=en?tn+(pe.currentTime||0):pe.currentTime||0,t=pe&&isFinite(pe.duration)&&pe.duration>0?pe.duration:0,i=ke.playerEpisode&&ke.playerEpisode.duration?ai(ke.playerEpisode.duration):0,a=ke.playerItem&&ke.playerItem.duration?ai(ke.playerItem.duration):0;oi(e,t||i||a||0),sa(e)}},pe.onpause=function(){if(pe._vodMp4StallTimer){clearTimeout(pe._vodMp4StallTimer);pe._vodMp4StallTimer=null;}ri();syncPlayPauseButtons();"vod"===ke.playerMode&&(li("pause"),pi());},pe.onplay=function(){syncPlayPauseButtons();"vod"===ke.playerMode&&(li("none"),ri(),ni=setInterval(function(){if(("player"===ke.screen||"detail"===ke.screen)&&"vod"===ke.playerMode&&pe&&!pe.paused){var e=en?tn+(pe.currentTime||0):pe.currentTime||0,t=pe&&isFinite(pe.duration)&&pe.duration>0?pe.duration:0,i=ke.playerEpisode&&ke.playerEpisode.duration?ai(ke.playerEpisode.duration):0,a=ke.playerItem&&ke.playerItem.duration?ai(ke.playerItem.duration):0;oi(e,t||i||a||0),sa(e)}},500))},pe.onwaiting=function(){ke.streamError||cn("Cargando vídeo…")},pe.onstalled=function(){ke.streamError||cn("Conectando…");if("vod"===ke.playerMode&&!pe._hlsInstance&&!pe._shakaInstance&&ke.playerItem&&ke.playerItem._portal&&!pe.paused&&!pe.ended&&(pe._vodMp4Retries||0)<3&&!pe._vodMp4StallTimer){var stallCt=pe.currentTime||0;pe._vodMp4StallTimer=setTimeout(function(){pe._vodMp4StallTimer=null;if("vod"!==ke.playerMode||!pe||pe.paused||pe.ended||Math.abs((pe.currentTime||0)-stallCt)>0.5)return;var _rp2=en?(tn+(pe.currentTime||0)):(pe.currentTime||window.__simulatedCurrentTime||0);pe._vodMp4Retries=(pe._vodMp4Retries||0)+1;if(_rp2>0){window.__resumeStartTime=_rp2;window.__simulatedCurrentTime=_rp2;}cn("Reanudando enlace del vídeo…");un(ke.playerItem,function(nu){if(nu)pn(nu);},{forceRefresh:!0,excludeHost:ke.playerItem._lastSlbHost||"",startTime:_rp2});},14000);}};pe.onended=function(){syncPlayPauseButtons();if("vod"===ke.playerMode)handleEpisodeCompletion();};for(var a=ke.playerItem&&ke.playerItem.streamMime||"",isDashStream=xeIsDashUrl(e,liveChannelForHls,a),eUnwrapped=xeUnwrapRelayUrl(e)||e,n=!isDashStream&&(-1!==eUnwrapped.indexOf(".m3u8")||-1!==a.indexOf("mpegurl")||("live"===ke.playerMode&&!!(liveChannelForHls&&liveChannelForHls.isHls))||!(!ke.playerItem||!ke.playerItem.isHls)),rOpt={mediaTransportType:n?"HLS":"URI",option:{transmission:{playTime:{start:0}}}},isRealTizen=!!(window.webapis&&window.webapis.avplay)||/tizen/i.test(navigator.userAgent||""),baseMime=(n?"application/vnd.apple.mpegurl":(-1!==e.indexOf(".mp4")||-1!==a.indexOf("mp4"))?"video/mp4":"video/mp2t"),o=isRealTizen?(baseMime+";mediaOption="+encodeURI(JSON.stringify(rOpt))):baseMime;pe.firstChild;)pe.removeChild(pe.firstChild);pe.removeAttribute("src");if(isRealTizen){try{pe.mediaOption=rOpt}catch(e){}}if(isDashStream&&xeStartShakaStream(pe,e,liveChannelForHls,{isLive:"live"===ke.playerMode,isCancelled:function(){return Ya!==e;},onLoaded:function(loadedUrl){if(loadedUrl&&String(loadedUrl).indexOf("chrome-extension://")===0){window.__onStreamPlaying&&window.__onStreamPlaying();return;}try{pe.muted=false;pe.volume=1;}catch(_){}var s=pe.play();s&&s.catch&&s.catch(function(){try{pe.muted=true;pe.volume=0;hideLiveChannelLoader();showNativeUnmuteBtn();var pm=pe.play();pm&&pm.catch&&pm.catch(function(){});}catch(_){}});},onFatal:function(msg){if("live"===ke.playerMode&&liveChannelForHls&&xeTryNextLiveSource(liveChannelForHls,"player",e,msg||"Error cargando señal DASH"))return;ke.streamError=msg||"Error cargando señal DASH";cn(ke.streamError,true);}})){pe.classList.add("is-active"),ue&&(ue.style.display="none");return;}if(n&&window.Hls&&window.Hls.isSupported()){window.XuperRelay.destroyHls(pe);var hlsRecovery={};var hls=new window.Hls({enableWorker:false,lowLatencyMode:false,startFragPrefetch:true,backBufferLength:15,maxBufferLength:25,maxMaxBufferLength:50,liveSyncDurationCount:3,liveMaxLatencyDurationCount:8,maxLiveSyncPlaybackRate:1.04,maxBufferHole:0.5,nudgeOffset:0.1,nudgeMaxRetry:6,manifestLoadingTimeOut:15000,manifestLoadingMaxRetry:4,fragLoadingTimeOut:20000,fragLoadingMaxRetry:4,subtitleTrack:-1});window.XuperRelay.attachHls(pe,hls);if(window.Hls.Events.AUDIO_TRACKS_UPDATED)hls.on(window.Hls.Events.AUDIO_TRACKS_UPDATED,function(){if(Xi||!window.CactusTracks)return;var c=window.CactusTracks.preferredIndex(hls.audioTracks||[]);if(c>=0){hls.audioTrack=c;$i=c;}});var hlsTimingStart=Date.now(),hlsManifestAt=0,hlsFirstFragLogged=!1;try{hls.subtitleDisplay=false;hls.subtitleTrack=-1;}catch(_){}hls.on(window.Hls.Events.MANIFEST_LOADING,function(){hlsManifestAt=Date.now();});hls.on(window.Hls.Events.MANIFEST_PARSED,function(){if("vod"===ke.playerMode&&hls.subtitleTracks&&hls.subtitleTracks.length){Ca(ke.playerItem);if(Vi&&"function"===typeof updatePsvSubtitles)updatePsvSubtitles();}if(window.__xuperLiveDiag)console.info("[Live timing] manifiesto HLS",Date.now()-(hlsManifestAt||hlsTimingStart),"ms");try{pe.muted=false;pe.volume=1;}catch(_){}var s=pe.play();s&&s.catch&&s.catch(function(){try{pe.muted=true;pe.volume=0;hideLiveChannelLoader();showNativeUnmuteBtn();var pm=pe.play();pm&&pm.catch&&pm.catch(function(){});}catch(_){}})});hls.on(window.Hls.Events.FRAG_LOADED,function(){if(!hlsFirstFragLogged){hlsFirstFragLogged=!0;if(window.__xuperLiveDiag)console.info("[Live timing] primer segmento HLS",Date.now()-hlsTimingStart,"ms");}});hls.on(window.Hls.Events.ERROR,function(ev,data){console.warn('[Hls player error]',data&&data.type,data&&data.details);if(data&&data.fatal){if(data.type===window.Hls.ErrorTypes.NETWORK_ERROR){if(!relayTried&&!/cvattv\.com\.ar/i.test(e)&&/^https?:\/\//i.test(e)&&window.XuperRelay&&window.XuperRelay.relayBase&&window.XuperRelay.relayBase()){if(window.XuperRelay.markStreamHostBlocked)window.XuperRelay.markStreamHostBlocked(e);var proxied=xeBuildRelayUrl(e,liveChannelForHls);if(proxied&&proxied!==e){return void pn(proxied);}}window.XuperRelay.recoverHls(hlsRecovery,hls,data,function(){
  var liveCh=liveChannelForHls;
  if(!liveCh||!liveCh.channelCode)return Promise.reject(Error("No se pudo renovar el enlace: falta el identificador del canal."));
  return xeRenewLiveChannel(liveCh).then(function(nextUrl){
    if("live"!==ke.playerMode||window.__xuperCurrentLiveChannel!==liveCh)throw Error("Renovación cancelada porque cambió el canal.");
    e=nextUrl;Ya=nextUrl;relayTried=!!(window.XuperRelay&&window.XuperRelay.relayBase&&nextUrl.indexOf(window.XuperRelay.relayBase()+"/stream?")===0);
    console.info("[HLS] Sesión del canal renovada; reabriendo manifiesto.");
    hls.loadSource(nextUrl);
  });
},function(err){xeHlsFatalFailover(err,data,hls,e,relayTried);});}else if(data.type===window.Hls.ErrorTypes.MEDIA_ERROR){window.XuperRelay.recoverHls(hlsRecovery,hls,data,function(){},function(err){xeHlsFatalFailover(err,data,hls,e,relayTried);});}else{xeHlsFatalFailover(new Error("Error cargando señal HLS"),data,hls,e,relayTried);}}});try{hls.loadSource(e);hls.attachMedia(pe);}catch(_){}pe.classList.add("is-active"),ue&&(ue.style.display="none");return;}if(pe&&pe.__xeAudioGraph&&pe.__xeAudioGraph.source&&!relayTried&&/^https?:\/\//i.test(e)&&window.XuperRelay&&window.XuperRelay.relayBase&&window.XuperRelay.relayBase()){try{var _u=new URL(e,window.location.href);if(_u.origin!==window.location.origin){var _p=xeBuildRelayUrl(e,liveChannelForHls);if(_p&&_p!==e)return void pn(_p);}}catch(_){}}window.XuperRelay&&window.XuperRelay.setMediaCors&&window.XuperRelay.setMediaCors(pe,e);var l=document.createElement("source");l.src=e,l.type=o,pe.appendChild(l);try{pe.muted=false;pe.volume=1;}catch(_){}try{pe.src=e}catch(e){}try{pe.currentTime=0}catch(e){}pe.classList.add("is-active"),ue&&(ue.style.display="none");try{pe.load();var s=pe.play();s&&s.catch&&s.catch(function(){if(!pe.error){try{pe.muted=true;pe.volume=0;hideLiveChannelLoader();showNativeUnmuteBtn();var pm=pe.play();pm&&pm.catch&&pm.catch(function(){});}catch(_){ke.streamError="Pulsa OK para iniciar la reproducción",cn(ke.streamError);}}})}catch(e){ke.streamError="Pulsa OK para iniciar la reproducción",cn(ke.streamError)}}function d(){ke.streamError="";cn("")}}window.pn=pn;function un(e,t,opts){var i=Za;function a(){var isSeries=I(e);var a={contentId:e.id,type:isSeries?"0":"1",playbackMode:ke.streamMode,forceRelay:"smooth"===ke.streamMode||"relay"===ke.streamMode,forceRefresh:!!(opts&&opts.forceRefresh),excludeHost:(opts&&opts.excludeHost)||"",startTime:(opts&&opts.startTime>0)?opts.startTime:(window.__resumeStartTime||0),trackIndex:ke.trackIndex||0};var n=ia[ma(e)];if(n&&!Xi&&($i=ya(n.audio)),a.audioTrack=$i||0);if(isSeries){var r=ke.playerEpisode;if(!r&&e.episodes&&e.episodes.length){r=e.episodes[0];ke.playerEpisode=r;}var o=e.seasonId||e.id;a.contentId=o;a.seriesContentId=o;a.type="0";a.columnId=76178;a.episode=r?(Number(r.number||r.seriesNumber)||1):1;}D(a.forceRelay?"resolveSmooth":"resolve",a,function(a,n){if(i===Za){if(a||!n||!1===n.returnValue){var errTxt=a&&a.message?a.message:(a?String(a):"");return ke.streamError="No se pudo resolver el título"+(errTxt?": "+errTxt:""),cn(ke.streamError,!0),t("");}e.streamMime=n.mime||"",e.streamCodec=n.codec||"",e.streamTranscodeUrl=n.transcodeUrl||"",e.streamEncodeFormat=n.encodeFormat||"",e.data=n.data||e.data,e._lastSlbHost=(n.data&&n.data.session&&n.data.session.host)||e._lastSlbHost||"",n.duration>0?(e.duration=n.duration,ke.playerEpisode&&(ke.playerEpisode.duration=n.duration)):e.duration=e.duration||0,e.subtitles=(n.subtitles&&n.subtitles.length?n.subtitles:(e.subtitles||[])),(ke.playerEpisode&&e.subtitles.length&&(ke.playerEpisode.subtitles=e.subtitles)),(e.subtitles.length&&(window.__xuperSubtitles=e.subtitles)),Ca(e),e.streamAudioInfo=n.audio||"",e.isHls=!!n.isHls;try{window.__xuperStreamInfo={selectedTrack:n.selectedTrack||{},availableTracks:n.availableTracks||[]}}catch(e){}t(n.proxyPath||n.url||"")}})}if(I(e)&&!ke.playerEpisode&&(!e.episodes||!e.episodes.length)&&!e._detailsLoaded)return cn("Cargando capítulos…"),void H(e,function(){i===Za&&a()});a()}/* Al cambiar de película o capítulo se descarta la posición del anterior; una posición nueva de "Continuar" se respeta. */
function xeResetVodClock(item,ep){
  var key=xeVodKey(item,ep);
  if(window.__xeTimeKey!==key){
    if(window.__resumeStartTime>0&&window.__resumeStartTime===window.__xeResumeUsed)window.__resumeStartTime=0;
    window.__simulatedCurrentTime=window.__resumeStartTime>0?window.__resumeStartTime:0;
    window.__xeTimeKey=key;
    try{oi(window.__simulatedCurrentTime,0);}catch(_){}
  }
  window.__xeResumeUsed=window.__resumeStartTime||0;
}
function xeVodKey(item,ep){var id=item&&item.id?String(item.id):"";var epId=ep&&(ep.id||ep.seriesNumber||ep.number)?String(ep.id||ep.seriesNumber||ep.number):"";return id+"::"+epId;}function xeIsVodPlayingOrLoading(targetItem,targetEp,isDiffEp){
  if(isDiffEp)return!1;
  if(targetItem&&ke.playerItem&&String(targetItem.id||"")!==String(ke.playerItem.id||""))return!1;
  var curKey=xeVodKey(targetItem||ke.playerItem,targetEp||ke.playerEpisode);
  var sameLoading=!!curKey&&window.__vodLoadingKey===curKey;
  return !!(sameLoading||(pe&&!pe.error&&(pe.currentTime>0||!pe.paused||!!pe.src||!!pe._hls||!!pe._hlsInstance))||(window.CactusHEVC&&window.CactusHEVC.isActive&&window.CactusHEVC.isActive())||(window.CactusVODBrowser&&window.CactusVODBrowser.isActive&&window.CactusVODBrowser.isActive())||(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive())||(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()));
}
window.__xeIsVodAlreadyActive=xeIsVodPlayingOrLoading;
function fn(e,t){if(pe){try{if(window.XeTiming){window.XeTiming.reset();window.XeTiming.log("play pulsado");}}catch(_){}t&&(ke.playerEpisode=t,ke.playerSeasonIndex=ke.detailSeason||0),e&&(ke.playerItem=e);var i=e||ke.playerItem;if(i&&ua(i),dn(),xeResetVodClock(i,ke.playerEpisode),pe._vodMp4Retries=0,("vod"===ke.playerMode&&startPlayerTicker()),i){var vodKey=xeVodKey(i,ke.playerEpisode);if(Qi&&Qi.generated){"function"===typeof xeAutoSubsStop&&xeAutoSubsStop();Qi=null;Ji=!1;ta=[];window.__lastLoadedSubUrl=null;}"function"===typeof xeAutoSubsDiscardTrack&&xeAutoSubsDiscardTrack();window.__xeLastCaSig="";xeAutoSubsAttemptedKey="";window.__vodLoadingKey=vodKey;var infoBar=r("player-vod-infobar");infoBar&&infoBar.classList.add("is-active");if(Xi=!1,$i=0,ga(i),i._portal){var a=t&&(t.number||t.seriesNumber)||"";return cn(I(i)?(a?"Cargando capítulo "+a+"…":"Cargando capítulo…"):"Cargando contenido…"),void un(i,function(e){if(vodKey!==window.__vodLoadingKey)return;e?pn(e):ke.streamError||cn("Sin fuente de reproducción",!0)})}i.streamUrl&&(pn(i.streamUrl),Ca(i))}}}function vn(e,t){se||Xa(),ke.playerMode="vod",cn(""),ke.streamError="";var prevItem=ke.playerItem,prevEp=ke.playerEpisode,isDifferentItem=!!(e&&prevItem&&String(e.id||"")!==String(prevItem.id||"")),isDifferentEp=!!(t&&prevEp&&(String(t.id||t.number)!==String(prevEp.id||prevEp.number)))||isDifferentItem;var wasPausedBefore=(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive())?!!window.XeExoPlayer.isPaused():!!(pe&&pe.paused);e&&ke.playerItem!==e&&va(),e&&(ke.playerItem=e),t&&(ke.playerEpisode=t),e&&ua(e);var i=r("screen-player"),a=r("screen-detail");var keepMini=!window.__xeForceMaximize&&isMobileViewport()&&"detail"===ke.screen&&!!i&&i.classList.contains("is-mini");if(keepMini){se.classList.add("is-vod");bn();try{var _eps=a?a.querySelectorAll(".detail-episode"):[];for(var _ei=0;_ei<_eps.length;_ei++){var _ep=_eps[_ei]._ep;_eps[_ei].classList.toggle("is-playing",!!(_ep&&t&&(_ep===t||String(_ep.id)===String(t.id))));}}catch(_){}ke.detailEpisode=ke.playerEpisode;}else{ke.playerReturn={screen:"detail",focus:ke.focus};i&&(i.classList.remove("is-mini"),i.classList.add("is-active"),i.style.display=""),a&&(a.classList.remove("is-active"),a.style.display="none"),ke.screen="player",se.classList.add("is-vod"),syncMobileChrome(),bn(),Fe(se),fi();}if(window.XeExoPlayer&&window.XeExoPlayer.syncBounds){setTimeout(function(){window.XeExoPlayer.syncBounds(!0);},30);}var isPlaying=xeIsVodPlayingOrLoading(ke.playerItem,ke.playerEpisode,isDifferentEp);if(isPlaying&&!isDifferentEp&&(window.__xeForceMaximize||!(window.__resumeStartTime>0))){cn("");if(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()){if(!wasPausedBefore&&window.XeExoPlayer.isPaused())window.XeExoPlayer.play();}else if(!wasPausedBefore&&pe&&pe.paused&&!pe.ended){try{var rp=pe.play();if(rp&&rp.catch)rp.catch(function(){});}catch(_){}}startPlayerTicker();return;}if(window.__resumeStartTime>0){window.__simulatedCurrentTime=window.__resumeStartTime;if(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()){try{window.XeExoPlayer.seekTo(window.__resumeStartTime);}catch(err){}}else{if(pe){try{pe.currentTime=window.__resumeStartTime;}catch(err){}}if(window.CactusAVPlay&&window.CactusAVPlay.isActive&&window.CactusAVPlay.isActive()&&window.CactusAVPlay.seekAbsolute){try{window.CactusAVPlay.seekAbsolute(window.__resumeStartTime*1000);}catch(err){}}}}else if(!isPlaying||isDifferentEp){window.__simulatedCurrentTime=0;}startPlayerTicker();if(!isPlaying||isDifferentEp||window.__resumeStartTime>0){fn(ke.playerItem,ke.playerEpisode);}else{cn("");}}function xeDomMoveNode(target,newParent,beforeEl){
  if(!target||!newParent)return;
  try{
    if(typeof newParent.moveBefore==="function"){
      newParent.moveBefore(target,beforeEl||null);
      return;
    }
  }catch(_){}
  newParent.insertBefore(target,beforeEl||null);
}
function xeHasActiveInlineLiveElement(){
  var yt=($&&$.querySelector)?$.querySelector("iframe.xe-yt-frame,iframe.xe-cvattv-ext-player"):null;
  if(yt)return!0;
  return !!(dt&&!dt.error&&(dt.currentTime>0||!dt.paused||dt.readyState>=2||dt._hlsInstance||dt._shakaInstance||dt._cvattvExtIframe||!!dt.src||!!dt.currentSrc));
}
function xeHasActiveLivePlayerElement(){
  var yt=(se&&se.querySelector)?se.querySelector("iframe.xe-yt-frame,iframe.xe-cvattv-ext-player"):null;
  if(yt)return!0;
  return !!(pe&&!pe.error&&(pe.currentTime>0||!pe.paused||pe.readyState>=2||pe._hlsInstance||pe._shakaInstance||pe._cvattvExtIframe||!!pe.src||!!pe.currentSrc));
}
function xeBindInlineLiveHandlers(v){
  if(!v)return;
  v.onerror=null;v.onended=null;v.onloadeddata=null;v.oncanplay=null;v.onloadedmetadata=null;v.ondurationchange=null;v.ontimeupdate=null;v.onpause=null;v.onplay=null;v.onplaying=null;v.onwaiting=null;v.onstalled=null;
  v.onplaying=function(){if($){$.classList.remove("is-preview-loading");$.classList.add("is-preview-playing");}if(ct)ct.textContent="";syncInlineLiveControls();};
  v.onplay=function(){syncInlineLiveControls();};
  v.onpause=function(){syncInlineLiveControls();};
  v.onwaiting=function(){if($&&!$.classList.contains("is-preview-playing"))$.classList.add("is-preview-loading");};
  v.onerror=function(){if(v._hlsInstance&&!v._hlsFatal)return;if(v._shakaInstance&&!v._shakaFatal)return;var chObj=window.__xuperCurrentLiveChannel||z[ke.channel];if(chObj&&xeTryNextLiveSource(chObj,"inline",v.currentSrc||v.src||"","error"))return;};
}
function xeBindFullscreenLiveHandlers(v,curUrl){
  if(!v)return;
  v.onerror=null;v.onloadeddata=null;v.oncanplay=null;v.onloadedmetadata=null;v.ondurationchange=null;v.ontimeupdate=null;v.onstalled=null;v.onended=null;
  v.onplaying=function(){window.__liveHasPlayed=!0;window.__liveConnecting=!1;clearLiveWatchdog();hideLiveChannelLoader();ke.streamError="";cn("");syncPlayPauseButtons();};
  v.onplay=function(){syncPlayPauseButtons();};
  v.onpause=function(){ri();syncPlayPauseButtons();};
  v.onwaiting=function(){if(!v._hlsInstance&&!v._shakaInstance)ke.streamError||cn("Conectando…");};
  v.onerror=function(){
    var c=v.error?v.error.code:0;
    if(v._hlsInstance&&!v._hlsFatal)return;
    if(v._shakaInstance&&!v._shakaFatal)return;
    if(c===4&&"live"===ke.playerMode&&(v._hlsInstance||v._shakaInstance))return;
    var chObj=window.__xuperCurrentLiveChannel||z[ke.channel];
    if(chObj&&xeTryNextLiveSource(chObj,"player",curUrl||"",String(c)))return;
    ke.streamError="Error de video canal (código "+c+")";
    cn(ke.streamError,!0);
  };
}
function xeSwapLiveVideoToPlayer(){
  if(!se||!pe||!dt)return!1;
  var yt=($&&$.querySelector)?$.querySelector("iframe.xe-yt-frame"):null;
  if(yt){
    xeDomMoveNode(yt,se,pe.nextSibling);
    if($)$.classList.remove("is-preview-playing","is-preview-loading");
    if(ct)ct.textContent="";
    return!0;
  }
  var oldDt=dt,oldPe=pe;
  var wasPaused=!!oldDt.paused;
  var dtParent=$||oldDt.parentNode;
  var peParent=oldPe.parentNode||se;
  var peNext=oldPe.nextSibling;
  var dtNext=oldDt.nextSibling;
  if(dtParent&&peParent){
    if(dtParent!==peParent){
      xeDomMoveNode(oldDt,peParent,peNext);
      xeDomMoveNode(oldPe,dtParent,dtNext);
    }
  }
  oldDt.id="player-video";oldDt.className="player-video is-active";
  oldPe.id="";oldPe.className="live-preview-video";
  try{oldDt.muted=!1;oldDt.volume=1;oldDt.removeAttribute("muted");}catch(_){}
  pe=oldDt;dt=oldPe;
  try{
    if(oldPe&&oldPe!==pe){
      oldPe.muted=true;oldPe.volume=0;
      var sameSrc=oldPe.currentSrc&&pe.currentSrc&&oldPe.currentSrc===pe.currentSrc;
      if(!sameSrc){try{oldPe.pause();}catch(_){}}
      var og=oldPe.__xeAudioGraph;
      if(og&&og.active&&typeof xeWireBoostGraph==="function"){try{xeWireBoostGraph(og,false);og.active=false;og.level="off";}catch(_){}}
    }
  }catch(_){}
  if($)$.classList.remove("is-preview-playing","is-preview-loading");
  if(ct)ct.textContent="";
  xeBindFullscreenLiveHandlers(pe,Ya||pe.currentSrc||pe.src||"");
  window.__liveHasPlayed=!wasPaused||pe.currentTime>0;
  window.__liveConnecting=!1;
  if(!wasPaused&&pe.paused){try{var pr=pe.play();pr&&pr.catch&&pr.catch(function(){});}catch(_){}}
  return!0;
}
function xeSwapLiveVideoToInline(){
  if(!$||!pe||!dt)return!1;
  var yt=(se&&se.querySelector)?se.querySelector("iframe.xe-yt-frame"):null;
  if(yt){
    xeDomMoveNode(yt,$,dt.nextSibling);
    if($){$.classList.remove("is-preview-loading");$.classList.add("is-preview-playing");}
    if(ct)ct.textContent="";
    syncInlineLiveControls();
    return!0;
  }
  var oldPe=pe,oldDt=dt;
  var wasPaused=!!oldPe.paused;
  var peParent=oldPe.parentNode||se;
  var dtParent=$||oldDt.parentNode;
  var dtNext=oldDt.nextSibling;
  var peNext=oldPe.nextSibling;
  if(peParent&&dtParent&&peParent!==dtParent){
    xeDomMoveNode(oldPe,dtParent,dtNext);
    xeDomMoveNode(oldDt,peParent,peNext);
  }
  oldPe.id="";oldPe.className="live-preview-video";
  oldDt.id="player-video";oldDt.className="player-video";
  pe=oldDt;dt=oldPe;
  try{
    var wantU=("muted"!==window.__xeInlineAudioPref);
    dt.muted=!wantU;dt.volume=wantU?1:0;
  }catch(_){}
  xeBindInlineLiveHandlers(dt);
  if($){$.classList.remove("is-preview-loading");$.classList.add("is-preview-playing");}
  if(ct)ct.textContent="";
  if(!wasPaused&&dt.paused){try{var pr2=dt.play();pr2&&pr2.catch&&pr2.catch(function(){});}catch(_){}}
  syncInlineLiveControls();
  return!0;
}
function xeEnterLiveFullscreenSeamless(viaMaximize){
  /* Si la miniatura ya está reproduciendo, se pasa ese mismo video (sin recargar), también en la APK. */
  se||Xa();
  var curCh=xeLiveChannelToPlay();
  if(!window.__xeWebOnlyLive&&window.XeExoPlayer&&window.XeExoPlayer.isInlineLiveActive&&window.XeExoPlayer.isInlineLiveActive()&&window.XeExoPlayer.promoteInlineToFullscreen&&window.XeExoPlayer.promoteInlineToFullscreen()){
    livePreviewReqId++;
    clearInlineLiveWatchdog();
    if(livePreviewTimer){clearTimeout(livePreviewTimer);livePreviewTimer=null;}
    if(curCh)window.__xuperCurrentLiveChannel=curCh;
    ke.playerMode="live";
    ke.playerItem=null;ke.playerEpisode=null;
    ke.playerReturn={screen:ke.screen,focus:ke.focus};
    ke.channelsOpen=!1;
    de&&de.classList.remove("is-active");
    ce&&ce.classList.remove("is-active");
    se&&se.classList.remove("is-vod");
    ve&&ve.classList.remove("is-active");
    if($)$.classList.remove("is-preview-playing","is-preview-loading");
    if(ct)ct.textContent="";
    window.__liveHasPlayed=!window.XeExoPlayer.isPaused();
    window.__liveConnecting=!!window.XeExoPlayer.isPaused();
    ze("player");
    var spEx=r("screen-player");
    if(spEx){spEx.classList.remove("is-mini");spEx.classList.add("is-active");spEx.style.display="";}
    if(ue)ue.style.display="none";
    cn("");
    bn();Fe(se);pi();
    if(window.XeExoPlayer.syncBounds)window.XeExoPlayer.syncBounds(!0);
    setTimeout(function(){window.__xeApplyBoostNow&&window.__xeApplyBoostNow();},0);
    enterPlayerMaximize(!0,viaMaximize!==!1);
    return;
  }
  if(!window.__xeWebOnlyLive&&window.XeExoPlayer&&window.XeExoPlayer.available&&window.XeExoPlayer.available()&&curCh&&!(dt&&!dt.error&&dt.videoWidth>0)&&!(!curCh._forceNonYoutube&&curCh.embedUrl&&/(?:youtube\.com|youtu\.be)/i.test(curCh.embedUrl))){
    ht();
    hn("live");
    enterPlayerMaximize(!0,viaMaximize!==!1);
    return;
  }
  if(xeHasActiveInlineLiveElement()){
    livePreviewReqId++;
    clearInlineLiveWatchdog();
    if(livePreviewTimer){clearTimeout(livePreviewTimer);livePreviewTimer=null;}
    if(curCh)window.__xuperCurrentLiveChannel=curCh;
    ke.playerMode="live";
    ke.playerItem=null;ke.playerEpisode=null;
    ke.playerReturn={screen:ke.screen,focus:ke.focus};
    ke.channelsOpen=!1;
    de&&de.classList.remove("is-active");
    ce&&ce.classList.remove("is-active");
    se&&se.classList.remove("is-vod");
    ve&&ve.classList.remove("is-active");
    window.__xeKeepLiveOnTransition=!0;
    try{
      ze("player");
      var spEl=r("screen-player");
      if(spEl){spEl.classList.remove("is-mini");spEl.classList.add("is-active");spEl.style.display="";}
      xeSwapLiveVideoToPlayer();
      Fa(ea||"contain");
      if(ue)ue.style.display="none";
      cn("");
      bn();Fe(se);pi();
    }finally{
      window.__xeKeepLiveOnTransition=!1;
    }
    enterPlayerMaximize(!0,viaMaximize!==!1);
    return;
  }
  ht();hn("live");enterPlayerMaximize(!0,viaMaximize!==!1);
}
/* Limpieza ligera para pasar de maximizado a miniatura SIN detener el canal en vivo:
   dn() destruye HLS/Shaka/YouTube/motor en vivo del reproductor, y en ese momento
   el reproductor todavía tiene la señal (se intercambia con la miniatura después). */
function xeKeepLiveLightCleanup(){
  try{stopPlayerTicker();}catch(_){}
  try{hideNativeUnmuteBtn();}catch(_){}
  try{hideLiveChannelLoader();}catch(_){}
  try{ke.streamError="";cn("");}catch(_){}
}
function xeExitLivePlayerSeamless(ret){
  window.__liveHasPlayed=!1;
  window.__liveConnecting=!1;
  clearLiveWatchdog();
  hideLiveChannelLoader();
  if(Vi)xa();
  if(ke.channelsOpen){ke.channelsOpen=!1;ce&&ce.classList.remove("is-active");}
  ui();vi();
  var _wasP=!!(pe&&pe.paused);
  exitPlayerMaximize();
  var l=r("screen-player");
  l&&(l.classList.remove("is-mini"),l.classList.remove("is-active"));
  var curLiveCh=window.__xuperCurrentLiveChannel||z[ke.channel];
  window.__xeKeepLiveOnTransition=!0;
  try{
    ze("home");
    Ze(0,!1,!0);
    syncMobileChrome();
    xeSwapLiveVideoToInline();
    if(curLiveCh){
      livePreviewKey=String(curLiveCh.channelCode||curLiveCh.streamUrl||curLiveCh.url||curLiveCh.embedUrl||curLiveCh.name||"");
    }
    if(dt&&!_wasP&&dt.paused){try{var rp=dt.play();rp&&rp.catch&&rp.catch(function(){});}catch(_){}}
    if(ret&&ret.focus&&Ne(ret.focus))Fe(ret.focus);
    else if(Ee[ke.tab])Fe(Ee[ke.tab]);
  }finally{
    window.__xeKeepLiveOnTransition=!1;
  }
}
function hn(e,t,i){"vod"!==e||"detail"!==ke.screen?(se||Xa(),"live"===e&&ht(),ke.playerMode=e,t&&ke.playerItem!==t&&va(),ke.playerItem=t||null,ke.playerEpisode=i||null,"vod"===e&&t&&ua(t),ke.playerReturn={screen:ke.screen,focus:ke.focus},ke.channelsOpen=!1,de&&de.classList.remove("is-active"),ce&&ce.classList.remove("is-active"),se&&(se.classList.toggle("is-vod","vod"===e)),ve&&("vod"!==e)&&ve.classList.remove("is-active"),bn(),ze("player"),(function(){var spEl=r("screen-player");if(spEl){spEl.classList.remove("is-mini");spEl.classList.add("is-active");}})(),Fe(se),bn(),"vod"===e?(fi(),(window.__resumeStartTime>0?(window.__simulatedCurrentTime=window.__resumeStartTime):(window.__simulatedCurrentTime=0)),startPlayerTicker(),fn(ke.playerItem,ke.playerEpisode)):(pi(),yn(xeLiveChannelToPlay(),!0))):vn(t,i)}var mn=0,gn=null;
/* El canal que se está viendo manda: recorrer categorías o la lista no debe cambiarlo. */
function xeLiveChannelToPlay(){
  return window.__xuperCurrentLiveChannel||z[ke.channel];
}
function xeLiveChannelKey(ch){
  if(!ch)return"";
  if(ch.channelCode!==undefined&&ch.channelCode!==null&&String(ch.channelCode)!=="")return"code:"+String(ch.channelCode);
  var u=ch.streamUrl||ch.url||"";
  return u?"url:"+String(u):"";
}
function xeIsCurrentPlayingLiveChannel(ch,idx){
  var cur=window.__xuperCurrentLiveChannel;
  if(cur){
    var a=xeLiveChannelKey(cur),b=xeLiveChannelKey(ch);
    if(a&&b)return a===b;
    if(cur===ch)return!0;
  }
  return idx===ke.channel;
}
function xeKeepLiveChannelIndex(){
  ke.browseChannel=null;
  var cur=window.__xuperCurrentLiveChannel,key=xeLiveChannelKey(cur);
  if(!key)return;
  for(var i=0;i<z.length;i++)if(xeLiveChannelKey(z[i])===key){ke.channel=i;return;}
}
function xeRenewLiveChannel(ch){
  return new Promise(function(resolve,reject){
    if(!ch||!ch.channelCode){reject(Error("No se puede renovar el canal sin su identificador."));return;}
    var started=Date.now();
    var rParams={channelCode:ch.channelCode,name:ch.name,liveAddressList:ch.liveAddressList,forceRefresh:!0};
    if(ch.agendaUrl)rParams.agendaUrl=ch.agendaUrl;
    if(typeof ch._sourceIndex==="number"&&ch._sourceIndex>=0)rParams.sourceIndex=ch._sourceIndex;
    if(ch._fromAgenda&&Array.isArray(ch.sources))rParams.sources=ch.sources;
    D("resolveLive",rParams,function(err,res){
      if(err||!res||res.returnValue===!1){reject(err||Error(res&&res.errorText||"No se pudo renovar la sesión del canal."));return;}
      var next=res.proxyPath||res.url||"";
      if(!next||next.indexOf("__cactus_")===0){reject(Error("El servidor no entregó una URL HLS renovada."));return;}
      if(window.__xuperLiveDiag)console.info("[Live timing] renovación de sesión",Date.now()-started,"ms",ch.name||ch.channelCode);
      resolve(next);
    });
  });
}
window.__xuperRenewLiveChannel=xeRenewLiveChannel;
window.__onXeArgentinaLiveLoaded=function(){try{if(rt&&(rt.id==="argentina"||Number(rt.id)===76206)){delete window.__categoryChannelsCache[rt.id];gt(rt);}}catch(_){}};
function yn(e,t){if(gn&&(clearTimeout(gn),gn=null),e||(e=z[ke.channel]),!e)return;if(!e._isFailoverRetry)xeResetLiveTryState(e,String(e.channelCode||e.streamUrl||e.url||e.embedUrl||e.name||""));if(!e._forceNonYoutube&&e.embedUrl&&!xeIsExtractableEmbedHost(e.embedUrl)&&e.kind!=="embed"&&window.XeYouTube){window.__xuperCurrentLiveChannel=e;var ytRun=function(){++mn;dn();window.__liveHasPlayed=!0;window.__liveConnecting=!1;clearLiveWatchdog();hideLiveChannelLoader();ke.streamError="";cn("");try{pi();}catch(_){}window.XeYouTube.show(se,pe,e);xeSyncYouTubeBg(e);};t?ytRun():gn=setTimeout(ytRun,180);return;}if(e&&(e.channelCode||e.streamUrl||e.url||e.embedUrl)){window.__xuperCurrentLiveChannel=e;var sUrl=e.streamUrl||e.url||"";var pObj=sUrl?{channelCode:e.channelCode,streamUrl:sUrl,name:e.name,drmScheme:e.drmScheme,drmLicenseUri:e.drmLicenseUri,referer:e.referer,origin:e.origin,userAgent:e.userAgent}:{channelCode:e.channelCode,name:e.name,liveAddressList:e.liveAddressList};if(e.agendaUrl)pObj.agendaUrl=e.agendaUrl;if(e._fromAgenda&&Array.isArray(e.sources))pObj.sources=e.sources;if(typeof e._sourceIndex==="number"&&e._sourceIndex>=0)pObj.sourceIndex=e._sourceIndex;var i=function(){var t=++mn;dn();window.__liveHasPlayed=!1;window.__liveConnecting=!0;clearLiveWatchdog();showLiveChannelLoader(e.name||"");cn("");var resolveStarted=Date.now();D("resolveLive",pObj,function(err,res){if(window.__xuperLiveDiag)console.info("[Live timing] resolveLive",Date.now()-resolveStarted,"ms",e.name||e.channelCode);if(t===mn){if(err||!res||!1===res.returnValue){if(xeTryNextLiveSource(e,"player",sUrl,(err&&err.message)||(res&&res.errorText)))return;hideLiveChannelLoader();ke.streamError=(err&&err.message)||(res&&res.errorText)||"Canal no disponible por el momento";return void cn(ke.streamError,!0);}xeMergeChannelMeta(e,res);if(Array.isArray(res.sources)&&res.sources.length)e.sources=res.sources;if(window.XePlayerSources&&window.XePlayerSources.updateFromResolved)window.XePlayerSources.updateFromResolved(e,res);if(xeShouldShowEmbedFrame(res)&&(res.embedUrl||res.proxyPath||res.url)&&window.XeYouTube){if(res.frameBlocked){if(xeTryNextLiveSource(e,"player",res.embedUrl||res.proxyPath||res.url,"Bloqueo de iframe del origen"))return;hideLiveChannelLoader();ke.streamError="Esta señal solo permite reproducción en pelisjuanita.com o APK";return void cn(ke.streamError,!0);}window.__liveHasPlayed=!0;window.__liveConnecting=!1;clearLiveWatchdog();hideLiveChannelLoader();ke.streamError="";cn("");try{pi();}catch(_){}window.XeYouTube.show(se,pe,{name:e.name||"En vivo",embedUrl:res.embedUrl||res.proxyPath||res.url,channelCode:e.channelCode||""});return;}var a=res.proxyPath||res.url;if(!a){if(xeTryNextLiveSource(e,"player","","Canal sin URL de reproducción"))return;hideLiveChannelLoader();ke.streamError="Canal sin URL de reproducción";return void cn(ke.streamError,!0);}cn("");pi();pn(a);startLiveWatchdog(t);}})};t?i():gn=setTimeout(i,180)}}function bn(){var playerScreen=r("screen-player");if(playerScreen){playerScreen.classList.toggle("is-vod","vod"===ke.playerMode);playerScreen.classList.toggle("is-series","vod"===ke.playerMode&&!!ke.playerItem&&!!I(ke.playerItem));}var e="live"===ke.playerMode,t=(e&&window.__xuperCurrentLiveChannel)||z[ke.channel]||{},i=de.querySelector(".pi-index"),a=de.querySelector(".pi-name"),c=de.querySelector(".pi-logo"),star=de.querySelector(".pi-star"),ptbFavBtn=r("ptb-btn-fav"),ptbSetBtn=r("ptb-btn-settings");if(ptbSetBtn){ptbSetBtn.textContent=e?"⚙ Audio/Formato":"⚙ Ajustes";}if(e){ve&&ve.classList.remove("is-active"),de&&(de.style.display=""),i&&(i.style.display="block",i.textContent=d(t.index||ke.channel+1)),a&&(a.textContent=t.name||""),c&&(function(logoBox,chObj){logoBox.style.display="block";logoBox.style.backgroundImage="";var piImg=logoBox.querySelector("img.pi-logo-img");if(!piImg){piImg=document.createElement("img");piImg.className="pi-logo-img";piImg.alt="";piImg.style.width="100%";piImg.style.height="100%";piImg.style.objectFit="contain";piImg.style.display="block";piImg.style.pointerEvents="none";logoBox.appendChild(piImg);}var chNm=chObj.name||"TV";var safePi=chObj.logo?xeSafeUrl(chObj.logo):"";piImg.removeAttribute("data-xe-relay");piImg.removeAttribute("data-xe-badge-done");piImg.setAttribute("data-xe-ch-name",chNm);piImg.onerror=function(){xeChannelLogoFallback(this,chNm);};piImg.onload=function(){if((this.naturalWidth===0||this.naturalHeight===0)&&String(this.src||"").indexOf("data:image/svg+xml")!==0)xeChannelLogoFallback(this,chNm);};piImg.src=safePi||xeChannelBadgeDataUri(chNm);})(c,t);var curChannelObj=t,isFav=isChannelFavorite(curChannelObj);if(ptbFavBtn){ptbFavBtn.textContent=isFav?"★":"☆";ptbFavBtn.classList.toggle("is-fav",!!isFav);}if(star){if(isFav){star.style.display="none";star.textContent="";}else{star.style.display="block";star.classList.remove("is-fav");star.textContent="☆";}}}else{de&&(de.classList.remove("is-active"),de.style.display="none");var p=ke.playerItem||u[0];if(me){if(I(p)&&ke.playerEpisode){var v=ke.playerEpisode.number||ke.playerEpisode.seriesNumber,h=xeEpisodeRealName(p,ke.playerEpisode,v)||(v?"Capítulo "+v:"");me.textContent=h?p.title+" - "+h:p.title}else me.textContent=p.title;}he&&(he.src=p.poster||p.cover||"media/ui/common/xsyetv-placeholder.png"),oi(pe?pe.currentTime:0,pe?pe.duration:0)}for(var m=0;m<De.length;m++)De[m].classList.toggle("is-current",xeIsCurrentPlayingLiveChannel(z[De[m]._channel],De[m]._channel));}function xeOpenPanelAgenda(){if(!ce||!window.XePlayerSources||!window.XePlayerSources.openPanelAgenda)return;if(!ke.channelsOpen){ke.channelsOpen=!0;ce.style.zIndex="650";ce.classList.add("is-active");}var pills=ce.querySelectorAll(".pc-cat-pill"),ag=null;for(var p=0;p<pills.length;p++){var c=pills[p]._cat,is=!!(c&&(c.isAgenda||"sports-agenda"===c.id));pills[p].classList.toggle("is-selected",is);is&&(ag=pills[p]);}if(window.__jaBatchTimer){clearTimeout(window.__jaBatchTimer);window.__jaBatchTimer=null;}De=[];window.XePlayerSources.openPanelAgenda(ce.querySelector(".pc-list"),Sn,function(){var back=ag||ce.querySelector(".pc-cat-pill.is-selected");back&&(Fe(back),Ga(ce.querySelector(".pc-categories"),back));});}function xeDropPanelAgenda(){var box=ce&&ce.querySelector(".pc-list .xe-list-agenda");if(!box)return;box.parentNode.removeChild(box);var pills=ce.querySelectorAll(".pc-cat-pill");for(var p=0;p<pills.length;p++)pills[p].classList.toggle("is-selected",!!(rt&&pills[p]._cat&&pills[p]._cat.id===rt.id));}function Cn(){}function wn(toCats){if("live"===ke.playerMode){ke.channelsOpen=!0;ce.style.zIndex="650";ce.classList.add("is-active");if(pe){try{pe.blur();}catch(e){}}if(!window.__categoryLoading){Ja();}if(toCats){var pill=ce.querySelector(".pc-cat-pill.is-selected")||ce.querySelector(".pc-cat-pill");if(pill){Fe(pill);Ga(ce.querySelector(".pc-categories"),pill);return;}}var e=De.filter(function(x){return xeIsCurrentPlayingLiveChannel(z[x._channel],x._channel);})[0]||De[0];if(e){Fe(e);scrollChannelIntoView(e);updateVisibleChannelLogos(e,!0);}else{updateVisibleChannelLogos(null,!0);var pill=ce.querySelector(".pc-cat-pill.is-selected")||ce.querySelector(".pc-cat-pill");pill&&(Fe(pill),Ga(ce.querySelector(".pc-categories"),pill));}}}function Sn(){xeDropPanelAgenda(),ke.channelsOpen=!1,ce.classList.remove("is-active"),"player"===ke.screen&&Fe(se)}
function exitPlayerToMenu(){
  var spCheck=r("screen-player");
  var inActivePlayer=("player"===ke.screen)||(spCheck&&spCheck.classList.contains("is-active")&&!spCheck.classList.contains("is-mini"));
  if(!inActivePlayer){je(!0);return;}
  window.__liveHasPlayed=!1;
  window.__liveConnecting=!1;
  clearLiveWatchdog();
  hideLiveChannelLoader();
  if(ke.episodeBrowserOpen)qa(!0);
  if(Vi)xa();
  if(ke.channelsOpen){ke.channelsOpen=!1;ce&&ce.classList.remove("is-active");}
  ui();vi();
  exitPlayerMaximize();
  var ret=ke.playerReturn;
  if(ret&&"detail"===ret.screen){
    var t=r("screen-player"),i=r("screen-detail");
    t&&(t.classList.add("is-mini"),t.classList.add("is-active"));
    i&&(i.style.display="",i.classList.add("is-active"));
    ke.screen="detail";
    syncMobileChrome();
    fi();
    if(ke.detailNeedsRebuild&&ke.detail){ke.detailNeedsRebuild=!1;Pt(ke.detail);}
    else ke.detail&&Na(ke.detail);
    if(ret.focus&&Ne(ret.focus))Fe(ret.focus);
    else{var o=K?K.querySelector(".focusable"):null;o&&Fe(o);}
    return;
  }
  var wasLiveMode=("live"===ke.playerMode);
  var isExternalRet=!!(ret&&("search"===ret.screen||"filter"===ret.screen||"history-manager"===ret.screen||"settings"===ret.screen));
  if(wasLiveMode&&!isExternalRet&&!isMobileViewport()&&0===ke.tab&&window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()&&typeof window.XeExoPlayer.demotePlayerToInline==="function"){
    var inlineWantMuted=("muted"===window.__xeInlineAudioPref);
    var curBackCh=xeLiveChannelToPlay();
    var reqBack=++livePreviewReqId;
    if(window.XeExoPlayer.demotePlayerToInline({
      muted:inlineWantMuted,
      onPlaying:function(){
        if(reqBack!==livePreviewReqId)return;
        if($){$.classList.remove("is-preview-loading");$.classList.add("is-preview-playing");}
        if(ct)ct.textContent="";
        syncInlineLiveControls();
      },
      onWaiting:function(){
        if(reqBack!==livePreviewReqId)return;
        if($&&!$.classList.contains("is-preview-playing"))$.classList.add("is-preview-loading");
      },
      onError:function(msg){
        if(reqBack!==livePreviewReqId)return;
        if(curBackCh&&xeTryNextLiveSource(curBackCh,"inline",curBackCh.streamUrl||curBackCh.url||"",msg))return;
        if($)$.classList.remove("is-preview-loading","is-preview-playing");
        if(ct)ct.textContent=msg||"Señal no disponible";
      }
    })){
      livePreviewKey=curBackCh?String(curBackCh.channelCode||curBackCh.streamUrl||curBackCh.url||curBackCh.embedUrl||curBackCh.name||""):"";
      var lExo=r("screen-player");
      lExo&&(lExo.classList.remove("is-mini"),lExo.classList.remove("is-active"));
      window.__xeKeepLiveOnTransition=!0;
      try{
        ze("home");Ze(0,!1,!0);
      }finally{
        window.__xeKeepLiveOnTransition=!1;
      }
      if($){$.classList.remove("is-preview-loading");$.classList.add("is-preview-playing");}
      if(ct)ct.textContent="";
      if(dt){try{dt.muted=inlineWantMuted;dt.volume=inlineWantMuted?0:1;}catch(_){}}
      syncInlineLiveControls();
      if(window.XeExoPlayer.syncBounds)window.XeExoPlayer.syncBounds(!0);
      ret&&ret.focus&&Ne(ret.focus)?Fe(ret.focus):Ee[ke.tab]&&Fe(Ee[ke.tab]);
      return;
    }
  }
  var canSwapBackLive=wasLiveMode&&!(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive())&&!isExternalRet&&xeHasActiveLivePlayerElement();
  if(canSwapBackLive){
    xeExitLivePlayerSeamless(ret);
    return;
  }
  dn();
  var l=r("screen-player");
  l&&(l.classList.remove("is-mini"),l.classList.remove("is-active"));
  if(isExternalRet){ze(ret.screen);ret.focus&&Ne(ret.focus)&&Fe(ret.focus);}
  else{ze("home");Ze(ke.tab,!1,!0);if(wasLiveMode&&0===ke.tab)mt(xeLiveChannelToPlay(),!1);ret&&ret.focus&&Ne(ret.focus)?Fe(ret.focus):Ee[ke.tab]&&Fe(Ee[ke.tab]);}
}
/* =============================================================================
   LIVE CHANNEL SEARCH & EXTERNAL BOTTOM BAR LOGIC (Inside IIFE)
   ============================================================================= */
var isLiveSearchOpen = !1,
    isLiveCatsOpen = !1,
    lcsCurrentQuery = "",
    lcsSearchMode = "external",
    lcsLastFocusedKey = null,
    lcsKeys = [],
    lcsResultItems = [],
    liveBottomBar = null,
    liveBtnFavs = null,
    liveBtnSearch = null,
    liveBtnCats = null,
    liveCatsDrawer = null;

function xeSyncLiveFavBtn(){
  try{
    if(typeof liveBtnFavs==="undefined"||!liveBtnFavs)return;
    var cur=("player"===ke.screen&&"live"===ke.playerMode&&window.__xuperCurrentLiveChannel)?window.__xuperCurrentLiveChannel:z[ke.channel],isFav=!!(cur&&isChannelFavorite(cur));
    liveBtnFavs.classList.toggle("is-fav",isFav);
    liveBtnFavs.setAttribute("title",isFav?"Quitar de favoritos":"Agregar a favoritos");
  }catch(_){}
}
function setupLiveTvExternalBottomBar(container){
  if(!container) return;
  var bar = n("div", "live-bottom-bar");

  var favSvg = '<svg viewBox="0 0 24 24" class="live-btn-svg" aria-hidden="true"><path fill="currentColor" d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>';
  var bFavs = n("button", "live-bottom-btn btn-fav focusable");
  bFavs.innerHTML = favSvg;
  bFavs.setAttribute("title", "Agregar a favoritos");
  bFavs.setAttribute("aria-label", "Agregar o quitar de favoritos");
  bFavs._activate = function(){
    var curCh = ("player"===ke.screen&&"live"===ke.playerMode&&window.__xuperCurrentLiveChannel)?window.__xuperCurrentLiveChannel:z[ke.channel];
    if(!curCh){ showPlayerToast("Selecciona un canal para agregarlo a favoritos"); return; }
    var added = toggleChannelFavorite(curCh);
    xeSyncLiveFavBtn();
    for(var fi = 0; fi < Me.length; fi++){
      if(Me[fi]._channel === ke.channel){
        var rowFav = Me[fi].querySelector && Me[fi].querySelector(".row-fav-btn");
        if(rowFav){ rowFav.textContent = added ? "★" : "☆"; rowFav.classList.toggle("is-fav", !!added); }
      }
    }
    showPlayerToast(added ? "⭐ Agregado a favoritos" : "Eliminado de favoritos");
  };
  bFavs._onMove = function(dir){
    if(xeIsTvOrPc()){
      if("up" === dir){ var tpF = xeLiveTopPill(); if(tpF) Fe(tpF); return !0; }
      if("down" === dir) return X && Fe(X), !0;
      if("right" === dir) return liveBtnSearch && Fe(liveBtnSearch), !0;
      return !0;
    }
    if("left" === dir) return Ee[0] && Fe(Ee[0]), !0;
    if("right" === dir) return liveBtnSearch && Fe(liveBtnSearch), !0;
    if("up" === dir) return X && Fe(X), !0;
    if("down" === dir){
      if(xeIsTvOrPc()) return !0;
      if(liveCatsDrawer && liveCatsDrawer.firstChild) return Fe(liveCatsDrawer.firstChild), !0;
      return !0;
    }
    return !1;
  };
  bar.appendChild(bFavs);
  liveBtnFavs = bFavs;
  xeSyncLiveFavBtn();

  var searchSvg = '<svg viewBox="0 0 24 24" class="live-btn-svg" aria-hidden="true"><path fill="currentColor" d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>';
  var bSearch = n("button", "live-bottom-btn btn-search focusable");
  bSearch.innerHTML = searchSvg;
  bSearch.setAttribute("title", "Buscar");
  bSearch.setAttribute("aria-label", "Buscar");
  bSearch._activate = function(){
    openLiveChannelSearch("external");
  };
  bSearch._onMove = function(dir){
    if(xeIsTvOrPc()){
      if("up" === dir){ var tpS = xeLiveTopPill(); if(tpS) Fe(tpS); return !0; }
      if("down" === dir) return X && Fe(X), !0;
      if("left" === dir) return liveBtnFavs && Fe(liveBtnFavs), !0;
      if("right" === dir){ var chS = Me && Me.length ? (Me.filter(function(x){return x._channel===ke.channel;})[0] || Me[0]) : null; if(chS) Fe(chS); return !0; }
      return !0;
    }
    if("left" === dir) return liveBtnFavs && Fe(liveBtnFavs), !0;
    if("right" === dir) return liveBtnCats && Fe(liveBtnCats), !0;
    if("up" === dir) return X && Fe(X), !0;
    if("down" === dir){
      if(xeIsTvOrPc()) return !0;
      if(isLiveCatsOpen && liveCatsDrawer && liveCatsDrawer.firstChild) return Fe(liveCatsDrawer.firstChild), !0;
      return !0;
    }
    return !1;
  };
  bar.appendChild(bSearch);
  liveBtnSearch = bSearch;

  var catsSvg = '<svg viewBox="0 0 24 24" class="live-btn-svg" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="2" fill="currentColor"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2" fill="currentColor"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2" fill="currentColor"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" fill="currentColor"/></svg>';
  var bCats = n("button", "live-bottom-btn btn-cats focusable");
  bCats.innerHTML = catsSvg;
  bCats.setAttribute("title", "Categorías");
  bCats.setAttribute("aria-label", "Categorías");
  bCats._activate = function(){
    toggleLiveCategoriesDrawer();
  };
  bCats._onMove = function(dir){
    if("left" === dir) return liveBtnSearch && Fe(liveBtnSearch), !0;
    if("right" === dir) return Me.length && Fe(Me[0]), !0;
    if("up" === dir) return X && Fe(X), !0;
    if("down" === dir){
      if(document.documentElement.classList.contains("xe-device-tv")) return !0;
      if(isLiveCatsOpen && liveCatsDrawer && liveCatsDrawer.firstChild) return Fe(liveCatsDrawer.firstChild), !0;
      return !0;
    }
    return !1;
  };
  bar.appendChild(bCats);
  liveBtnCats = bCats;

  container.appendChild(bar);
  liveBottomBar = bar;

  var drawer = n("div", "live-cats-drawer scrollable");
  container.appendChild(drawer);
  liveCatsDrawer = drawer;
  if(xeIsTvOrPc()){
    isLiveCatsOpen = !0;
    liveCatsDrawer.classList.add("is-active");
    renderLiveCategoriesDrawerPills();
    xeAddLiveCatsArrows(container, drawer);
  }
}

/* ===== TV en vivo: flechas para usar con el puntero del navegador (sin scroll táctil) ===== */
function xeSafeUrl(u){
  if(!u)return"";
  var s=String(u).trim();
  if(!s)return"";
  if(/^(?:https?:\/\/|\/|\.\/|blob:|data:image\/)/i.test(s))return s;
  if(!/^[a-z0-9+.-]+:/i.test(s))return s;
  return "";
}
function xeIsTv(){ return document.documentElement.classList.contains("xe-device-tv"); }
function xeIsTvOrPc(){ var h=document.documentElement; return !!(h&&(h.classList.contains("xe-device-tv")||h.classList.contains("xe-device-pc"))); }
/* Separación vertical entre filas del inicio (título + portadas). En TV y PC las filas son más
   compactas (título y portadas más juntos, ver xe-theme.css) para que entren completas en pantalla;
   el móvil conserva sus medidas. */
function xeShelfPitch(){ return xeIsTvOrPc()?480:430; }
function xeLiveTopPill(){
  if(typeof liveCatsDrawer === "undefined" || !liveCatsDrawer) return null;
  var p = liveCatsDrawer.querySelector(".live-cat-pill.is-selected") || liveCatsDrawer.querySelector(".live-cat-pill");
  return p && Ne(p) ? p : null;
}
var XE_CHEV_L = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M15 5l-7 7 7 7"/></svg>';
var XE_CHEV_R = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7"/></svg>';
function xeAddLiveCatsArrows(container, drawer){
  if(!container || !drawer || container.querySelector(".live-cats-arrow")) return;
  var al = n("div", "live-cats-arrow is-left"), ar = n("div", "live-cats-arrow is-right");
  al.innerHTML = XE_CHEV_L; ar.innerHTML = XE_CHEV_R;
  al.setAttribute("role", "button"); al.setAttribute("aria-label", "Categorías anteriores");
  ar.setAttribute("role", "button"); ar.setAttribute("aria-label", "Más categorías");
  var step = function(sign){
    var w = Math.max(160, Math.round((drawer.clientWidth || 600) * 0.6));
    try { drawer.scrollBy({ left: sign * w, behavior: "smooth" }); } catch(_) { drawer.scrollLeft += sign * w; }
  };
  var upd = function(){
    var max = drawer.scrollWidth - drawer.clientWidth;
    al.classList.toggle("is-off", drawer.scrollLeft <= 2);
    ar.classList.toggle("is-off", drawer.scrollLeft >= max - 2);
  };
  al.addEventListener("click", function(ev){ ev.preventDefault(); ev.stopPropagation(); step(-1); });
  ar.addEventListener("click", function(ev){ ev.preventDefault(); ev.stopPropagation(); step(1); });
  drawer.addEventListener("scroll", upd);
  try { new MutationObserver(function(){ setTimeout(upd, 30); }).observe(drawer, { childList: true }); } catch(_) {}
  window.addEventListener("resize", upd);
  container.appendChild(al); container.appendChild(ar);
  setTimeout(upd, 300);
}
var xeLiveListArrowEls = null;
function xeLiveListArrowsUpd(){
  var A = xeLiveListArrowEls; if(!A || !A.list) return;
  var L = A.list, max = L.scrollHeight - L.clientHeight;
  A.up.classList.toggle("is-off", L.scrollTop <= 2);
  A.down.classList.toggle("is-off", L.scrollTop >= max - 2);
}
function xeBindLiveListArrows(up, down, list){
  if(!up || !down || !list) return;
  xeLiveListArrowEls = { up: up, down: down, list: list };
  var step = function(sign){
    var h = Math.max(120, Math.round((list.clientHeight || 600) * 0.7));
    try { list.scrollBy({ top: sign * h, behavior: "smooth" }); } catch(_) { list.scrollTop += sign * h; }
  };
  up.setAttribute("role", "button"); up.setAttribute("aria-label", "Canales anteriores");
  down.setAttribute("role", "button"); down.setAttribute("aria-label", "Más canales");
  up.addEventListener("click", function(ev){ ev.preventDefault(); ev.stopPropagation(); step(-1); });
  down.addEventListener("click", function(ev){ ev.preventDefault(); ev.stopPropagation(); step(1); });
  try { new MutationObserver(function(){ setTimeout(xeLiveListArrowsUpd, 30); }).observe(list, { childList: true }); } catch(_) {}
  setTimeout(xeLiveListArrowsUpd, 300);
}

function toggleLiveCategoriesDrawer(){
  if(!liveCatsDrawer) return;
  if(xeIsTvOrPc()){
    isLiveCatsOpen = !0;
    liveCatsDrawer.classList.add("is-active");
    renderLiveCategoriesDrawerPills();
    if(liveCatsDrawer.firstChild) Fe(liveCatsDrawer.firstChild);
    return;
  }
  isLiveCatsOpen = !isLiveCatsOpen;
  liveCatsDrawer.classList.toggle("is-active", isLiveCatsOpen);
  if(isLiveCatsOpen) renderLiveCategoriesDrawerPills();
}

function closeLiveCategoriesBar(){
  if(xeIsTvOrPc()){
    isLiveCatsOpen = !0;
    if(liveCatsDrawer) liveCatsDrawer.classList.add("is-active");
    return;
  }
  isLiveCatsOpen = !1;
  if(liveCatsDrawer) liveCatsDrawer.classList.remove("is-active");
  if(liveBtnCats) Fe(liveBtnCats);
}

function renderLiveCategoriesDrawerPills(){
  if(!liveCatsDrawer) return;
  var hadDrawerFocus=!!(ke.focus&&s(ke.focus,".live-cats-drawer"));
  var oldFocusCat=hadDrawerFocus&&ke.focus._cat?ke.focus._cat.id:null;
  o(liveCatsDrawer);
  var raw = (nt && nt.length) ? nt : [{id:"favorites",name:"Favoritos",isFavorite:true},{id:76182,name:"Todos"},{id:"centroamerica",name:"Centroamérica"},{id:76206,name:"Deportes"},{id:76205,name:"Cine y Series"},{id:79146,name:"Infantil"}];
  var cats = [];
  var seen = {};
  for(var c=0; c<raw.length; c++){
    var item = raw[c];
    if(!item || item.isSearch || item.id === "search") continue;
    if(/vivo\s*gratis/i.test(String(item.name || item.id || ""))) continue;
    var isFav = (item.id === "favorites" || item.isFavorite || /favorito/i.test(item.name));
    var normKey = isFav ? "favorites" : (item.id || item.name);
    if(seen[normKey]) continue;
    seen[normKey] = true;
    cats.push(item);
  }
  var favIdx = -1, todosIdx = -1;
  for(var i=0; i<cats.length; i++){
    if(cats[i].id === "favorites" || cats[i].isFavorite || /favorito/i.test(cats[i].name)) favIdx = i;
    else if(cats[i].id === 76182 || /todos/i.test(cats[i].name)) todosIdx = i;
  }
  if(favIdx > 0 && todosIdx >= 0 && favIdx > todosIdx){
    var favItem = cats.splice(favIdx, 1)[0];
    cats.unshift(favItem);
  }
  var pills = [];
  for(var c=0; c<cats.length; c++){
    (function(cat, cIdx){
      var isSel = (rt && rt.id === cat.id);
      var pill = n("button", "live-cat-pill focusable" + (isSel ? " is-selected" : ""));
      var catName = String(cat.name || "").replace(/^[⭐★\s]+/, "").trim();
      if(cat.id === "favorites" || cat.isFavorite || /favorito/i.test(catName)){
        var favIco = n("span", "pill-svg-icon fav-star");
        favIco.innerHTML = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/></svg>';
        pill.appendChild(favIco);
        catName = "Favoritos";
      } else if(cat.id === 76182 || /todos/i.test(catName)){
        var allIco = n("span", "pill-svg-icon all-dot");
        allIco.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="currentColor"/></svg>';
        pill.appendChild(allIco);
        catName = "Todos";
      }
      pill.appendChild(n("span", "pill-title", catName));
      pill._cat = cat;
      pill._activate = function(){
        rt = cat;
        /* Marcar la categoría elegida de inmediato (antes quedaba resaltado "Todos" al cambiar a otro país). */
        for(var pj=0; pj<pills.length; pj++){
          pills[pj].classList.toggle("is-selected", pills[pj]===pill);
        }
        if(!xeIsTvOrPc()) closeLiveCategoriesBar();
        gt(cat, function(){
          if(cat&&(cat.isAgenda||cat.id==="sports-agenda")){
            var _agf=window.XePlayerSources&&window.XePlayerSources.getAgendaFocusEl&&window.XePlayerSources.getAgendaFocusEl();
            if(_agf&&Ne(_agf))Fe(_agf);
            return;
          }
          Ct(!1);
          xeKeepLiveChannelIndex();
          var playingRow=null;
          if(window.__xuperCurrentLiveChannel){
            for(var ri=0;ri<Me.length;ri++){
              if(xeIsCurrentPlayingLiveChannel(z[Me[ri]._channel],Me[ri]._channel)){playingRow=Me[ri];break;}
            }
          }
          if(playingRow)Fe(playingRow);
          else if(Me.length)Fe(Me[0]);
        }, !0);
      };
      pill._onMove = function(dir){
        if("left" === dir){
          if(cIdx > 0 && pills[cIdx - 1]) return Fe(pills[cIdx - 1]), Ga(liveCatsDrawer, pills[cIdx - 1]), !0;
          return Ee[0] && Fe(Ee[0]), !0;
        }
        if("right" === dir){
          if(cIdx < pills.length - 1 && pills[cIdx + 1]) return Fe(pills[cIdx + 1]), Ga(liveCatsDrawer, pills[cIdx + 1]), !0;
          return !0;
        }
        if("up" === dir){
          if(xeIsTvOrPc()){
            var topNotify = document.querySelector("#home-notify .notify-item.search") || document.querySelector("#home-notify .focusable");
            if(topNotify) return Fe(topNotify), !0;
            return !0;
          }
          return liveBtnCats && Fe(liveBtnCats), !0;
        }
        if("down" === dir){
          if(window.XePlayerSources&&window.XePlayerSources.isInlineAgendaOpen&&window.XePlayerSources.isInlineAgendaOpen()){
            var _agd=window.XePlayerSources.getAgendaFocusEl&&window.XePlayerSources.getAgendaFocusEl();
            if(_agd&&Ne(_agd))return Fe(_agd),!0;
          }
          var firstChannel = Me && Me.length ? (Me.filter(function(x){return x._channel===ke.channel;})[0] || Me[0]) : null;
          if(xeIsTvOrPc()){
            var rc = pill.getBoundingClientRect ? pill.getBoundingClientRect() : null;
            var px = rc ? (rc.left + rc.width / 2) : 0;
            var qRc = Q && Q.getBoundingClientRect ? Q.getBoundingClientRect() : null;
            var listLeft = (qRc && qRc.width) ? qRc.left : 1296;
            if(px > 0 && px < listLeft && X) return Fe(X), !0;
            if(firstChannel) return Fe(firstChannel), !0;
            if(X) return Fe(X), !0;
            return !0;
          }
          if(firstChannel) Fe(firstChannel);
          return !0;
        }
        return !1;
      };
      liveCatsDrawer.appendChild(pill);
      pills.push(pill);
    })(cats[c], c);
  }
  if(pills.length){
    var sel = pills.filter(function(p){ return p.classList.contains("is-selected"); })[0] || pills[0];
    if(sel){
      var keep=null;
      if(hadDrawerFocus&&oldFocusCat!==null){
        for(var pi=0;pi<pills.length;pi++)if(pills[pi]._cat&&pills[pi]._cat.id===oldFocusCat){keep=pills[pi];break;}
      }
      Ga(liveCatsDrawer, keep||sel);
      if(hadDrawerFocus) Fe(keep||sel);
    }
  }
}

function openLiveChannelSearch(mode){
  isLiveSearchOpen = !0;
  lcsSearchMode = mode || "external";
  lcsCurrentQuery = "";
  var overlay = r("live-channel-search-overlay");
  if(!overlay) return;
  overlay.classList.add("is-active");
  var mLcsInp = r("mob-lcs-input");
  if(mLcsInp){
    mLcsInp.value = "";
    if(isMobileViewport()){
      setTimeout(function(){ try{ mLcsInp.focus(); }catch(_){} }, 60);
    }
  }
  renderLiveSearchKeyboard();
  updateLiveChannelSearchUI(!0);
  var firstKey = lcsKeys[0] || r("lcs-feedback");
  if(firstKey) Fe(firstKey);
  if(typeof xeUseNativeSearch === "function" && xeUseNativeSearch()) xeOpenLcsNative();

  if(!window.__masterChannelPool || window.__masterChannelPool.length < 30){
    try {
      D("liveChannels", {columnId: 76182}, function(err, res){
        if(res && res.channels && res.channels.length){
          window.__masterChannelPool = res.channels;
          if(isLiveSearchOpen){
            updateLiveChannelSearchUI();
          }
        }
      });
    } catch(e){}
  }
}


/* ===== Buscador de canales (TV): teclado nativo (Google/Gboard con micrófono) ===== */
function xeLcsNativeActive(){var i=r("tv-lcs-input");return!!(i&&document.activeElement===i);}
function xeCloseLcsNative(){var i=r("tv-lcs-input"),b=r("lcs-input-box");b&&b.classList.remove("is-typing");if(i&&document.activeElement===i){try{i.blur();}catch(_){}}}
function xeLcsNativeInput(){
  var box=r("lcs-input-box");if(!box)return null;
  var inp=r("tv-lcs-input");if(inp)return inp;
  inp=n("input","lcs-native-input");
  inp.id="tv-lcs-input";inp.type="text";
  inp.setAttribute("inputmode","search");inp.setAttribute("enterkeyhint","search");
  inp.setAttribute("autocomplete","off");inp.setAttribute("autocapitalize","off");
  inp.setAttribute("autocorrect","off");inp.setAttribute("spellcheck","false");
  inp.setAttribute("lang","es");inp.setAttribute("aria-label","Buscar canales en vivo");
  inp.placeholder="Buscar canales: escribe o habla…";
  box.classList.add("focusable","has-native");
  box._activate=function(){xeOpenLcsNative();};
  box._onMove=function(dir){
    if("down"===dir){var a=r("lcs-actions"),t=(a&&a.children[0])||lcsKeys[0];t&&Fe(t,!0);return!0;}
    if("right"===dir){if(lcsResultItems.length)Fe(lcsResultItems[0]);return!0;}
    return!0;
  };
  inp.addEventListener("input",function(){lcsCurrentQuery=inp.value||"";updateLiveChannelSearchUI();});
  inp.addEventListener("keydown",function(ev){
    var k=ev.keyCode||ev.which,nm=ev.key||"";
    if(13===k||"Enter"===nm||"Go"===nm||"Search"===nm){
      ev.preventDefault();ev.stopPropagation();
      lcsCurrentQuery=inp.value||"";updateLiveChannelSearchUI(!0);
      xeCloseLcsNative();
      setTimeout(function(){if(lcsResultItems.length)Fe(lcsResultItems[0]);else Fe(box);},60);
      return;
    }
    if(4===k||27===k||461===k||10009===k||"Escape"===nm||"Back"===nm||"GoBack"===nm||"BrowserBack"===nm||"XF86Back"===nm){
      ev.preventDefault();ev.stopPropagation();
      window.__xeLastBackKeyTs=Date.now();
      xeCloseLcsNative();Fe(box);return;
    }
    if(40===k||"ArrowDown"===nm){ev.preventDefault();ev.stopPropagation();xeCloseLcsNative();Fe(box);box._onMove("down");return;}
    if(38===k||"ArrowUp"===nm){ev.preventDefault();ev.stopPropagation();return;}
  });
  inp.addEventListener("blur",function(){
    box.classList.remove("is-typing");
    try{window.setTimeout(function(){var ev=document.createEvent("Event");ev.initEvent("resize",!0,!0);window.dispatchEvent(ev);},200);}catch(_){}
  });
  box.appendChild(inp);
  return inp;
}
function xeOpenLcsNative(){
  var inp=xeLcsNativeInput(),box=r("lcs-input-box");if(!inp||!box)return!1;
  Fe(box);box.classList.add("is-typing");
  inp.value=lcsCurrentQuery||"";
  try{inp.focus();}catch(_){}
  try{var l=inp.value.length;inp.setSelectionRange&&inp.setSelectionRange(l,l);}catch(_){}
  return!0;
}

function closeLiveChannelSearch(){
  xeCloseLcsNative();
  isLiveSearchOpen = !1;
  if(lcsSearchDebounceTimer){
    clearTimeout(lcsSearchDebounceTimer);
    lcsSearchDebounceTimer = null;
  }
  var overlay = r("live-channel-search-overlay");
  if(overlay) overlay.classList.remove("is-active");
  if("internal" === lcsSearchMode){
    if(ce){
      var pill = ce.querySelector(".pc-cat-pill.is-search") || ce.querySelector(".pc-cat-pill");
      if(pill) Fe(pill);
      else if(De.length) Fe(De[0]);
      else if(se) Fe(se);
    } else if(se) Fe(se);
  } else {
    if(liveBtnSearch) Fe(liveBtnSearch);
    else if(X) Fe(X);
  }
}

var lcsSearchNumeric = false;
var lcsLastKeyCol = 0;
function renderLiveSearchKeyboard(){
  var kb = r("lcs-keyboard"), actBox = r("lcs-actions"), closeBtn = r("lcs-feedback");
  if(!kb) return;
  o(kb);
  lcsKeys = [];

  // Letters strictly without accents: 27 letters + 1 space = exactly 28 keys (4 rows of 7)
  // Perfectly aligned with A-G, H-N, Ñ-T, U-␣ columns!
  var letterRows = [
    ["A","B","C","D","E","F","G"],
    ["H","I","J","K","L","M","N"],
    ["Ñ","O","P","Q","R","S","T"],
    ["U","V","W","X","Y","Z"," "]
  ];
  var numberRows = [
    ["1","2","3","4","5","6","7"],
    ["8","9","0","-",".","/"," "],
    ["#","*","+","=","_",":","?"]
  ];
  var rows = lcsSearchNumeric ? numberRows : letterRows;

  var rowsGrid = [];
  for(var rIdx = 0; rIdx < rows.length; rIdx++){
    var rowEl = n("div", "lcs-kb-row");
    var chars = rows[rIdx];
    var rowKeys = [];
    (function(charsInRow, rowI, rArr){
      for(var cIdx = 0; cIdx < charsInRow.length; cIdx++){
        (function(ch, colI){
          var isSpace = (" " === ch);
          var key = n("div", "lcs-kb-key focusable" + (isSpace ? " space" : ""), isSpace ? "" : ch);
          key._char = ch;
          key._rowI = rowI;
          key._colI = colI;
          key._onFocus = function(){
            lcsLastFocusedKey = key;
            lcsLastKeyCol = colI;
          };
          key._activate = function(){
            lcsCurrentQuery += ch;
            updateLiveChannelSearchUI();
          };
          key._onMove = function(dir){
            lcsLastFocusedKey = key;
            lcsLastKeyCol = colI;
            if("left" === dir){
              if(colI > 0 && rArr[colI - 1]) return Fe(rArr[colI - 1], true), !0;
              return !0;
            }
            if("right" === dir){
              if(colI < charsInRow.length - 1 && rArr[colI + 1]) return Fe(rArr[colI + 1], true), !0;
              if(lcsResultItems.length) return Fe(lcsResultItems[0]), !0;
              return !0;
            }
            if("up" === dir){
              if(rowI > 0 && rowsGrid[rowI - 1]){
                var prevRow = rowsGrid[rowI - 1];
                var targetCol = Math.min(colI, prevRow.length - 1);
                if(prevRow[targetCol]) return Fe(prevRow[targetCol], true), !0;
              }
              if(actBox && actBox.children.length){
                var actTarget = (colI <= 1) ? 0 : ((colI <= 3) ? 1 : ((colI <= 4) ? 2 : 3));
                if(actBox.children[actTarget]) return Fe(actBox.children[actTarget], true), !0;
              }
              return !0;
            }
            if("down" === dir){
              if(rowI < rowsGrid.length - 1 && rowsGrid[rowI + 1]){
                var nextRow = rowsGrid[rowI + 1];
                var targetCol = Math.min(colI, nextRow.length - 1);
                if(nextRow[targetCol]) return Fe(nextRow[targetCol], true), !0;
              }
              if(closeBtn) return Fe(closeBtn, true), !0;
              return !0;
            }
            return !1;
          };
          rowEl.appendChild(key);
          lcsKeys.push(key);
          rArr.push(key);
        })(charsInRow[cIdx], cIdx);
      }
    })(chars, rIdx, rowKeys);
    rowsGrid.push(rowKeys);
    kb.appendChild(rowEl);
  }

  if(actBox){
    o(actBox);
    var actList = [
      {cls: "switch", w: 108},
      {cls: "clear", w: 108},
      {cls: "del", w: 108},
      {cls: "go", w: 134}
    ];
    for(var aIdx = 0; aIdx < actList.length; aIdx++){
      (function(item, idx){
        var btn = n("div", "lcs-action focusable " + item.cls);
        if("go" === item.cls){
          btn.textContent = "Busca";
        } else {
          var ico = n("div", "ico");
          if("switch" === item.cls){
            ico.style.backgroundImage = "url(media/ui/search/" + (lcsSearchNumeric ? "ic_vod_search_abc_default.png" : "ic_vod_search_123_default.png") + ")";
          }
          btn.appendChild(ico);
        }
        btn._kind = item.cls;
        btn._onFocus = function(){ lcsLastFocusedKey = btn; };
        btn._activate = function(){
          if("switch" === item.cls){
            lcsSearchNumeric = !lcsSearchNumeric;
            renderLiveSearchKeyboard();
            var swBtn = actBox.querySelector(".lcs-action.switch");
            if(swBtn) Fe(swBtn, true);
          } else if("clear" === item.cls){
            lcsCurrentQuery = "";
            updateLiveChannelSearchUI(true);
          } else if("del" === item.cls){
            if(lcsCurrentQuery.length > 0){
              lcsCurrentQuery = lcsCurrentQuery.slice(0, -1);
              updateLiveChannelSearchUI(true);
            }
          } else if("go" === item.cls){
            if(lcsResultItems.length) Fe(lcsResultItems[0]);
          }
        };
        btn._onMove = function(dir){
          if("left" === dir){
            if(idx > 0 && actBox.children[idx - 1]) return Fe(actBox.children[idx - 1], true), !0;
            return !0;
          }
          if("right" === dir){
            if(idx < actList.length - 1 && actBox.children[idx + 1]) return Fe(actBox.children[idx + 1], true), !0;
            if(lcsResultItems.length) return Fe(lcsResultItems[0]), !0;
            return !0;
          }
          if("down" === dir){
            if(rowsGrid && rowsGrid.length && rowsGrid[0].length){
              var targetCol = (0 === idx) ? 0 : ((1 === idx) ? 2 : ((2 === idx) ? 4 : 6));
              return Fe(rowsGrid[0][targetCol], true), !0;
            }
            return !0;
          }
          if("up" === dir){
            var lcsBox = r("lcs-input-box");
            if(lcsBox && lcsBox.classList.contains("has-native")) Fe(lcsBox, true);
            return !0;
          }
          return !1;
        };
        actBox.appendChild(btn);
      })(actList[aIdx], aIdx);
    }
  }

  if(closeBtn){
    closeBtn._onFocus = function(){ lcsLastFocusedKey = closeBtn; };
    closeBtn._activate = function(){
      closeLiveChannelSearch();
    };
    closeBtn._onMove = function(dir){
      if("up" === dir){
        if(rowsGrid && rowsGrid.length){
          var lastR = rowsGrid[rowsGrid.length - 1];
          if(lastR && lastR.length){
            var retCol = Math.min(Math.max(0, lcsLastKeyCol || 0), lastR.length - 1);
            return Fe(lastR[retCol], true), !0;
          }
        }
        return !0;
      }
      if("down" === dir){
        return !0;
      }
      if("right" === dir){
        if(lcsResultItems.length) return Fe(lcsResultItems[0]), !0;
        return !0;
      }
      return !1;
    };
  }
}

var lcsSearchDebounceTimer = null;
function updateLiveChannelSearchUI(immediate){
  var qBox = r("lcs-query-text");
  if(qBox){
    if(lcsCurrentQuery && lcsCurrentQuery.length > 0){
      qBox.textContent = lcsCurrentQuery;
      qBox.style.color = "#ffffff";
    } else {
      qBox.textContent = "Buscar canales en vivo...";
      qBox.style.color = "#94a3b8";
    }
  }
  var mLcsInp = r("mob-lcs-input");
  if(mLcsInp && mLcsInp.value !== (lcsCurrentQuery || "")){
    mLcsInp.value = lcsCurrentQuery || "";
  }
  var tLcsInp = r("tv-lcs-input");
  if(tLcsInp && tLcsInp.value !== (lcsCurrentQuery || "")){
    tLcsInp.value = lcsCurrentQuery || "";
  }
  if(lcsSearchDebounceTimer){
    clearTimeout(lcsSearchDebounceTimer);
    lcsSearchDebounceTimer = null;
  }
  if(immediate){
    executeLiveChannelSearch(lcsCurrentQuery);
  } else {
    lcsSearchDebounceTimer = setTimeout(function(){
      lcsSearchDebounceTimer = null;
      executeLiveChannelSearch(lcsCurrentQuery);
    }, 45);
  }
}

function getSearchChannelPool(){
  var pool = [];
  var seen = {};
  function add(ch){
    if(!ch || !ch.name) return;
    var k = String(ch.channelCode || ch.id || ch.name);
    if(!seen[k]){
      seen[k] = true;
      pool.push(ch);
    }
  }
  if(window.__masterChannelPool && window.__masterChannelPool.length){
    for(var i=0; i<window.__masterChannelPool.length; i++) add(window.__masterChannelPool[i]);
  }
  if(window.__allLiveChannels && window.__allLiveChannels.length){
    for(var i=0; i<window.__allLiveChannels.length; i++) add(window.__allLiveChannels[i]);
  }
  if(window.__ARG_CHANNELS && window.__ARG_CHANNELS.length){
    for(var i=0; i<window.__ARG_CHANNELS.length; i++) add(window.__ARG_CHANNELS[i]);
  }
  if(window.__DEPORTES_CHANNELS && window.__DEPORTES_CHANNELS.length){
    for(var d=0; d<window.__DEPORTES_CHANNELS.length; d++) add(window.__DEPORTES_CHANNELS[d]);
  }
  if(z && z.length){
    for(var i=0; i<z.length; i++) add(z[i]);
  }
  var favs = getStoredFavorites();
  for(var i=0; i<favs.length; i++) add(favs[i]);
  return pool;
}

function executeLiveChannelSearch(rawQuery){
  var resList = r("lcs-results-list");
  var countEl = r("lcs-results-count");
  if(!resList) return;
  o(resList);
  lcsResultItems = [];

  var q = c(rawQuery || "").trim();
  var pool = getSearchChannelPool();

  if(!q){
    if(countEl) countEl.textContent = pool.length + " canales disponibles";
    if(!pool.length){
      var hint = n("div", "lcs-empty-hint", "No hay canales disponibles…");
      resList.appendChild(hint);
      return;
    }
    var initialList = pool.slice(0, 30);
    for(var im = 0; im < initialList.length; im++){
      (function(matchCh, mIdx){
        var item = n("div", "lcs-item focusable");
        item._resIdx = mIdx;
        item.appendChild(n("div", "lcs-item-num", d(matchCh.index || mIdx + 1)));
        var logoImg = n("img", "lcs-item-logo");
        logoImg.alt = "";
        logoImg.setAttribute("data-xe-ch-name", matchCh.name || "");
        var safeSearchLogo = matchCh.logo ? xeSafeUrl(matchCh.logo) : "";
        if(safeSearchLogo && 0 === String(safeSearchLogo).indexOf("media/")){
          logoImg.src = safeSearchLogo;
          logoImg._loaded = !0;
        } else if(safeSearchLogo){
          logoImg._realSrc = safeSearchLogo;
          item._logoImg = logoImg;
          if(mIdx < 12){
            logoImg._loaded = !0;
            logoImg.onerror = function(){ xeChannelLogoFallback(this, this.getAttribute("data-xe-ch-name") || ""); };
            logoImg.src = safeSearchLogo;
          }
        } else {
          logoImg.src = xeChannelBadgeDataUri(matchCh.name || "TV");
          logoImg._loaded = !0;
        }
        item.appendChild(logoImg);
        item.appendChild(n("div", "lcs-item-name", matchCh.name));
        if(matchCh.categoryName) item.appendChild(n("div", "lcs-item-cat", matchCh.categoryName));
        if(isChannelFavorite(matchCh)){
          var favEl = n("div", "lcs-item-cat", "⭐ Favorito");
          favEl.style.color = "#fbbf24";
          item.appendChild(favEl);
        }
        item._activate = function(){ playLiveSearchChannel(matchCh); };
        item._onMove = function(dir){
          if("left" === dir){
            var actEl = r("lcs-actions");
            var returnKey = lcsLastFocusedKey || lcsSpaceKey || lcsKeys[0] || (actEl && actEl.children[0]) || r("lcs-feedback");
            if(returnKey) Fe(returnKey, true);
            return !0;
          }
          if("up" === dir && mIdx > 0 && lcsResultItems[mIdx - 1]){
            Fe(lcsResultItems[mIdx - 1]);
            scrollSearchItemIntoView(lcsResultItems[mIdx - 1]);
            return !0;
          }
          if("down" === dir && mIdx < lcsResultItems.length - 1 && lcsResultItems[mIdx + 1]){
            Fe(lcsResultItems[mIdx + 1]);
            scrollSearchItemIntoView(lcsResultItems[mIdx + 1]);
            return !0;
          }
          return "up" === dir || "down" === dir;
        };
        resList.appendChild(item);
        lcsResultItems.push(item);
      })(initialList[im], im);
    }
    return;
  }

  var tier1 = [];
  var tier2 = [];
  var tier3 = [];

  for(var i=0; i<pool.length; i++){
    var ch = pool[i];
    if(!ch || !ch.name) continue;
    var normName = c(ch.name).trim();
    var cleanName = normName.replace(/^\d+[\s\.\-]+/, "").trim();
    var words = cleanName.split(/\s+/);

    if(cleanName.indexOf(q) === 0 || normName.indexOf(q) === 0){
      tier1.push(ch);
    } else {
      var wordMatch = false;
      for(var w=1; w<words.length; w++){
        if(words[w].indexOf(q) === 0){
          wordMatch = true;
          break;
        }
      }
      if(wordMatch){
        tier2.push(ch);
      } else if(normName.indexOf(q) !== -1){
        tier3.push(ch);
      }
    }
  }

  var matches = tier1.concat(tier2).concat(tier3);

  if(countEl) countEl.textContent = matches.length + (matches.length === 1 ? " canal encontrado" : " canales encontrados");

  if(!matches.length){
    var noRes = n("div", "lcs-empty-hint", 'No se encontraron canales para "' + rawQuery + '"');
    resList.appendChild(noRes);
    return;
  }

  for(var m=0; m<matches.length; m++){
    (function(matchCh, mIdx){
      var item = n("div", "lcs-item focusable");
      item._resIdx = mIdx;
      var num = n("div", "lcs-item-num", d(matchCh.index || mIdx + 1));
      item.appendChild(num);
      var logoImg = n("img", "lcs-item-logo");
      logoImg.alt = "";
      logoImg.setAttribute("data-xe-ch-name", matchCh.name || "");
      var safeMatchLogo = matchCh.logo ? xeSafeUrl(matchCh.logo) : "";
      if(safeMatchLogo && 0 === String(safeMatchLogo).indexOf("media/")){
        logoImg.src = safeMatchLogo;
        logoImg._loaded = !0;
      } else if(safeMatchLogo){
        logoImg._realSrc = safeMatchLogo;
        item._logoImg = logoImg;
        if(mIdx < 12){
          logoImg._loaded = !0;
          logoImg.onerror = function(){ xeChannelLogoFallback(this, this.getAttribute("data-xe-ch-name") || ""); };
          logoImg.src = safeMatchLogo;
        }
      } else {
        logoImg.src = xeChannelBadgeDataUri(matchCh.name || "TV");
        logoImg._loaded = !0;
      }
      item.appendChild(logoImg);
      var nameEl = n("div", "lcs-item-name", matchCh.name);
      item.appendChild(nameEl);
      if(matchCh.categoryName){
        var catEl = n("div", "lcs-item-cat", matchCh.categoryName);
        item.appendChild(catEl);
      }
      if(isChannelFavorite(matchCh)){
        var favEl = n("div", "lcs-item-cat", "⭐ Favorito");
        favEl.style.color = "#fbbf24";
        item.appendChild(favEl);
      }

      item._activate = function(){
        playLiveSearchChannel(matchCh);
      };

      item._onMove = function(dir){
        if("left" === dir){
          var actEl = r("lcs-actions");
          var returnKey = lcsLastFocusedKey || lcsSpaceKey || lcsKeys[0] || (actEl && actEl.children[0]) || r("lcs-feedback");
          if(returnKey) Fe(returnKey, true);
          return !0;
        }
        if("up" === dir){
          if(mIdx > 0 && lcsResultItems[mIdx - 1]){
            Fe(lcsResultItems[mIdx - 1]);
            scrollSearchItemIntoView(lcsResultItems[mIdx - 1]);
            return !0;
          }
          return !0;
        }
        if("down" === dir){
          if(mIdx < lcsResultItems.length - 1 && lcsResultItems[mIdx + 1]){
            Fe(lcsResultItems[mIdx + 1]);
            scrollSearchItemIntoView(lcsResultItems[mIdx + 1]);
            return !0;
          }
          return !0;
        }
        return !1;
      };

      resList.appendChild(item);
      lcsResultItems.push(item);
    })(matches[m], m);
  }
}

function scrollSearchItemIntoView(el){
  if(!el) return;
  var p = el.parentNode;
  if(!p) return;
  var top = el.offsetTop, h = el.offsetHeight;
  if(top < p.scrollTop + 40){
    p.scrollTop = Math.max(0, top - 60);
  }else if(top + h > p.scrollTop + p.clientHeight - 40){
    p.scrollTop = top + h - p.clientHeight + 60;
  }
  if(void 0 !== el._resIdx && lcsResultItems.length){
    var sI = Math.max(0, el._resIdx - 4);
    var eI = Math.min(lcsResultItems.length - 1, el._resIdx + 10);
    for(var i = sI; i <= eI; i++){
      var rIt = lcsResultItems[i];
      if(rIt && rIt._logoImg && rIt._logoImg._realSrc && !rIt._logoImg._loaded){
        (function(im){
          im._loaded = !0;
          im.onerror = function(){ xeChannelLogoFallback(this, this.getAttribute("data-xe-ch-name") || ""); };
          im.src = im._realSrc;
        })(rIt._logoImg);
      }
    }
  }
}

function playLiveSearchChannel(ch){
  closeLiveChannelSearch();
  var foundIdx = -1;
  for(var i=0; i<z.length; i++){
    if((z[i].channelCode && ch.channelCode && z[i].channelCode === ch.channelCode) || (z[i].id && ch.id && z[i].id === ch.id) || (z[i].name && ch.name && z[i].name === ch.name)){
      foundIdx = i;
      break;
    }
  }
  if(foundIdx < 0){
    z.unshift(ch);
    foundIdx = 0;
  }
  ke.channel = foundIdx;
  if("internal" === lcsSearchMode && "player" === ke.screen){
    St(foundIdx, !0);
    bn();
    if(ce){
      Ja();
    }
  } else {
    window.__userPickedLiveTab = !0;
    if("home" !== ke.screen || 0 !== ke.tab){
      ze("home");
      Ze(0, !1);
    }
    Ct(!1);
    St(foundIdx, !0);
    var rowEl = Me.filter(function(x){ return x._channel === foundIdx; })[0] || Me[0];
    if(rowEl) Fe(rowEl);
  }
}

/* TV (TV Bro y similares): el botón Atrás del mando hace history.back().
   Dejamos una entrada "guardia" en el historial: al pulsar Atrás se consume,
   ejecutamos el Volver de la app y la volvemos a poner. Mantener apretado
   Atrás no navega, así que queda libre para la función propia del navegador. */
/* APK / WebView: Android entrega el botón Atrás a la Activity y nunca llega a la página. La APK lo
   reenvía llamando window.xeNativeBack(): hace el "Volver" de la app y devuelve
   true  → la app lo resolvió (cerró un menú, volvió de pantalla o avisó "Pulsa de nuevo para salir");
   false → ya no hay nada atrás y el usuario insistió (2.º Atrás en el inicio): la APK debe cerrarse. */
window.xeNativeBack=function(){window.__xeNativeBackActive=!0;window.__xeWantsExit=!1;try{je(!0)}catch(e){}window.__xeNativeBackActive=!1;var exit=!!window.__xeWantsExit;window.__xeWantsExit=!1;return!exit};
function installTvBackGuard(){
  var isTv=function(){return !!(document.documentElement&&document.documentElement.classList.contains("xe-device-tv"));};
  var leaving=!1,onGuard=!1;
  function arm(){if(leaving||!isTv())return;try{history.pushState({xeGuard:1},"");onGuard=!0;}catch(_){}}
  window.__xeLeaveApp=function(){if(!isTv())return!1;leaving=!0;try{history.go(onGuard?-2:-1);}catch(_){}return!0;};
  if(isTv()){try{history.replaceState({xeBase:1},"");}catch(_){}arm();}
  window.addEventListener("popstate",function(){
    if(leaving)return;
    if(!isTv()){je(!0);return;}
    onGuard=!1;
    if(Date.now()-(window.__xeLastBackKeyTs||0)<800){arm();return;}
    je(!0);
    arm();
  },!1);
}
function initRemoteDpadAuthorization(){
  var ua=String((navigator&&navigator.userAgent)||"");
  var sw=window.innerWidth||document.documentElement.clientWidth||0;
  var sh=window.innerHeight||document.documentElement.clientHeight||0;
  var wide=sw>=960;
  var landscape=sw>sh;
  var explicitTV=/SMART-TV|SmartTV|Tizen|Maple|SmartHub|Web0S|webOS|NetCast|HbbTV|BRAVIA|SonyCEBrowser|SonyDTV|KDL-\d+|XBR-\d+|AFT[A-Z0-9]+|Fire\s?TV|FireTV|Google\s?TV|GoogleTV|Android\s?TV|AndroidTV|Chromecast|CrKey|Sabrina|Boreal|ADT-\d|VIDAA|Roku|AppleTV|PhilipsTV|NETTV|Opera TV|OMI\/|TV Safari|MIBOX|Mi\s?Box|Mi\s?TV|MiTV|Mi\s?Stick|MiStick|TV\s?Stick|TVStick|Aquaman|MDZ-\d+|TV\s?Box|TVBox|OTT\s?Box|SHIELD|Nexus Player|Leanback|WhaleTV|Vewd|Hisense|Skyworth|Changhong|MECOOL|Homatics|Beelink|Ugoos|Tanix|Zidoo|Minix|Vontar|X96\w*|H96\w*|HK1\w*|MXQ\w*|MX10\w*|TX[369]\w*|T95\w*|Onn[\s_-]*(?:4K|FHD|HD|TV|Box|Stick)|Realme.*(?:TV|Stick)|BrowseHere|Odin|Zeus|TV\s?Bro|TVBro|PuffinTV|JioPagesTV|\bTV\b/i.test(ua);
  var noTouch=(navigator&&navigator.maxTouchPoints===0);
  var androidBox=/Android/i.test(ua)&&noTouch&&landscape;
  var samsungLinuxBox=/SamsungBrowser/i.test(ua)&&/Linux/i.test(ua)&&noTouch&&landscape;
  var nonMobileAndroid=/Android/i.test(ua)&&!/Android.*Mobile|Mobi/i.test(ua)&&landscape&&(wide||noTouch);
  var bridgeTv=false;try{bridgeTv=typeof window.__xeDetectDeviceKind==="function"&&window.__xeDetectDeviceKind(sw,sh)==="tv";}catch(_){}
  var tvCandidate=explicitTV||androidBox||samsungLinuxBox||nonMobileAndroid||bridgeTv;
  window.__xsyetvDpadAvailable=!!tvCandidate;document.documentElement.classList.toggle("xe-device-tv",!!tvCandidate);
  var oldBtn=document.getElementById("xsyetv-dpad-authorize");
  if(oldBtn)oldBtn.remove();
  var saved=null;try{saved=localStorage.getItem("xuper.dpad_enabled");}catch(_){}
  window.__xsyetvDpadEnabled=tvCandidate?(saved!=="0"):(saved==="1");
}
function updateRemoteDpadButton(){
  var btn=document.getElementById("xsyetv-dpad-authorize");
  if(btn)btn.remove();
}
function xn(){
  var e,t;
  try{if(document.body){document.body.tabIndex=-1;document.body.focus&&document.body.focus();}window.focus&&window.focus();}catch(_){}
  initRemoteDpadAuthorization();
  if(i()){a();return;}
  if(window.CactusDirect&&window.CactusDirect.connect)window.CactusDirect.connect().catch(function(){});
  window.addEventListener("keydown",$e,!0);
  document.addEventListener("keydown",$e,!0);
  var _backKeyUp=function(e){if(461!==(e.keyCode||e.which)&&10009!==(e.keyCode||e.which)&&"Back"!==e.key&&"GoBack"!==e.key&&"XF86Back"!==e.key)return;if(window.__xeBackHandledInKeydownTs&&(Date.now()-window.__xeBackHandledInKeydownTs)<2000){window.__xeBackHandledInKeydownTs=0;return;}$e(e);};
  window.addEventListener("keyup",_backKeyUp,!1);
  document.addEventListener("keyup",_backKeyUp,!1);
  var __xeLastTizenEvt=null,_onTizenHwKey=function(e){if(!e||"back"!==String(e.keyName||"").toLowerCase())return;e.preventDefault&&e.preventDefault();if(e===__xeLastTizenEvt)return;__xeLastTizenEvt=e;var now=Date.now();if(window.__xeLastBackKeyTs&&now-window.__xeLastBackKeyTs<250)return;window.__xeLastTizenHwBackTs=now;window.__xeLastBackKeyTs=now;$e({type:"tizenhwkey",keyCode:10009,which:10009,key:"Back",code:"BrowserBack",repeat:false,target:e.target||document.body,preventDefault:function(){},stopPropagation:function(){}});};
  window.addEventListener("tizenhwkey",_onTizenHwKey,!1);
  document.addEventListener("tizenhwkey",_onTizenHwKey,!1);
  window.addEventListener("focus",function(){if(ke.focus&&"player"!==ke.screen)syncNativeFocus(ke.focus);},!1);
  installTvBackGuard();
  document.addEventListener("click",function(e){var t=s(e.target,".focusable");t&&!t._hasDirectClick&&(Fe(t,!0),t._activate&&t._activate())});
  (function(){
    var dBack=r("detail-touch-back"),sBack=r("search-touch-back"),setBack=r("settings-touch-back"),hmBack=r("hm-touch-back"),fBack=r("filter-touch-back");
    dBack&&(dBack._activate=function(){je(!0);});
    sBack&&(sBack._activate=function(){je(!0);});
    setBack&&(setBack._activate=function(){je(!0);},setBack._onMove=function(dir){if("down"===dir){var cur=null;for(var q=0;q<Ae.length;q++)if(Ae[q].classList.contains("is-selected")){cur=Ae[q];break;}cur=Ae[0]||cur;if(cur)Fe(cur);return!0;}if("right"===dir){var pnl=Be(le.querySelector(".settings-panel.is-active"));pnl&&Fe(pnl);return!0;}return!0;});
    xeBindEpisodeToolbar();var wsBack=r("websearch-touch-back");wsBack&&(wsBack._activate=function(){if(window.XeWebSearch&&window.XeWebSearch.back())return;closeWebSearchScreen();});
    hmBack&&(hmBack._activate=function(){je(!0);},hmBack._onMove=function(dir){if("down"===dir){var curTab=document.querySelector("#hm-menu .hm-tab-item.is-selected")||r("hm-tab-history");if(curTab&&Ne(curTab))Fe(curTab);return!0;}if("right"===dir){var editBtn=r("hm-btn-edit");if(editBtn&&Ne(editBtn))Fe(editBtn);else{var firstCard=r("hm-grid")?r("hm-grid").querySelector(".hm-card.focusable"):null;if(firstCard)Fe(firstCard);}return!0;}if("up"===dir||"left"===dir)return!0;return!1;});
    fBack&&(fBack._activate=function(){closeFilterScreen();});
    var mBrand=r("mob-brand-home"),mSearch=r("mob-btn-search"),mHist=r("mob-btn-history"),mFilt=r("mob-btn-filter");
    var mNavH=r("mob-nav-home"),mNavL=r("mob-nav-live"),mNavA=r("mob-nav-account");
    function cleanupAllOverlaysAndPlayer(){
      if(typeof isLiveSearchOpen!=="undefined"&&isLiveSearchOpen)closeLiveChannelSearch();
      if(typeof isLiveCatsOpen!=="undefined"&&isLiveCatsOpen)closeLiveCategoriesBar();
      if(ke.episodeBrowserOpen)qa(!0);
      if(ji)Ha();
      if(Vi)xa();
      if(Ut)Ft();
      if(ke.channelsOpen){ke.channelsOpen=!1;ce&&ce.classList.remove("is-active");}
      ui();vi();
      exitPlayerMaximize();
      dn();
      var sp=r("screen-player");
      if(sp){sp.classList.remove("is-mini");sp.classList.remove("is-active");}
    }
    mBrand&&(mBrand.onclick=function(){cleanupAllOverlaysAndPlayer();window.__userPickedLiveTab=!1;ze("home");Ze(1,!1);});
    mSearch&&(mSearch.onclick=function(){cleanupAllOverlaysAndPlayer();zt();});
    mHist&&(mHist.onclick=function(){cleanupAllOverlaysAndPlayer();openHistoryManager();});
    mFilt&&(mFilt.onclick=function(){cleanupAllOverlaysAndPlayer();openFilterScreen();});
    mNavH&&(mNavH.onclick=function(){cleanupAllOverlaysAndPlayer();ze("home");Ze(ke.tab>0?ke.tab:1,!1);});
    mNavL&&(mNavL.onclick=function(){cleanupAllOverlaysAndPlayer();window.__userPickedLiveTab=!0;ze("home");Ze(0,!1);});
    mNavA&&(mNavA.onclick=function(){cleanupAllOverlaysAndPlayer();Jt();});
    var mInp=r("mob-search-input"),mGo=r("mob-search-go"),mClr=r("mob-search-clear");
    if(mInp){
      mInp.addEventListener("input",function(){var v=mInp.value||"";if(!v.trim())Wt();else jt(v);});
      mInp.addEventListener("keydown",function(ev){if(13===(ev.keyCode||ev.which)){ev.preventDefault();ke.searchQuery=mInp.value||"";ejecutarBusqueda(!0);mInp.blur&&mInp.blur();}});
    }
    mGo&&(mGo.onclick=function(){ke.searchQuery=(mInp?mInp.value:ke.searchQuery)||"";ejecutarBusqueda(!0);mInp&&mInp.blur&&mInp.blur();});
    mClr&&(mClr.onclick=function(){Wt();mInp&&mInp.focus&&mInp.focus();});
    var mLcsInp=r("mob-lcs-input"),mLcsClr=r("mob-lcs-clear"),mLcsCls=r("mob-lcs-close");
    if(mLcsInp){
      mLcsInp.addEventListener("input",function(){lcsCurrentQuery=mLcsInp.value||"";updateLiveChannelSearchUI(!0);});
      mLcsInp.addEventListener("keydown",function(ev){if(13===(ev.keyCode||ev.which)){ev.preventDefault();mLcsInp.blur&&mLcsInp.blur();if(lcsResultItems&&lcsResultItems.length&&lcsResultItems[0]&&lcsResultItems[0]._activate)lcsResultItems[0]._activate();}});
    }
    mLcsClr&&(mLcsClr.onclick=function(){lcsCurrentQuery="";updateLiveChannelSearchUI(!0);mLcsInp&&mLcsInp.focus&&mLcsInp.focus();});
    mLcsCls&&(mLcsCls.onclick=function(){closeLiveChannelSearch();});
    window.addEventListener("xe-layout-mode",function(){
      initRemoteDpadAuthorization();
      var _livePlaying=!!($&&(dt&&!dt.error&&(dt.currentTime>0||!dt.paused||dt._hlsInstance||dt._shakaInstance))||($&&$.querySelector&&$.querySelector("iframe.xe-yt-frame")));
      if(isMobileViewport()&&"home"===ke.screen&&0===ke.tab&&!window.__userPickedLiveTab&&!_livePlaying){
        Ze(1,!1);
      }else{
        syncMobileChrome();
      }
      if(!isMobileViewport()&&"home"===ke.screen&&0===ke.tab&&!_livePlaying){
        mt(xeLiveChannelToPlay(),!1);
      }
      if(Te&&Te.length){
        for(var pIdx=1;pIdx<Te.length;pIdx++){
          if(Ge[pIdx]){Ge[pIdx]=!1;o(Te[pIdx]);}
        }
        var curPg=_e[ke.tab]?_e[ke.tab].page:-1;
        if("home"===ke.screen&&curPg>=1)Je(curPg);
      }
      if("detail"===ke.screen&&ke.detail){
        xePtKeepFocus(ke.detail);
      }
      if("player"===ke.screen){
        fi();syncFullscreenButtons();
      }
      Ct(!1);
      renderMobileLiveCategories();
      if(window.XeExoPlayer&&window.XeExoPlayer.syncBounds){
        setTimeout(function(){window.XeExoPlayer.syncBounds(!0);},60);
      }
    });
    var _xeOrientTimer=null;
    function xeHandleOrientationChange(){
      var ae=document.activeElement;
      if(ae&&/^(INPUT|TEXTAREA|SELECT)$/i.test(ae.tagName||""))return;
      var sw=window.innerWidth||0,sh=window.innerHeight||0;
      if(!sw||!sh)return;
      var root=document.documentElement;
      if(sw>sh&&root)root.classList.remove("xe-mobile-landscape-rot");
      if("player"===ke.screen&&window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()){
        window.XeExoPlayer.syncBounds(!0);
      }
      if(!isMobileViewport())return;
      var isLandscape=(sw>sh&&sh<=650);
      if(isLandscape){
        if("detail"===ke.screen&&ke.detail&&xeIsVodPlayingOrLoading(ke.playerItem||ke.detail,ke.playerEpisode||ke.detailEpisode,!1)){
          var spEl=r("screen-player"),dtEl=r("screen-detail"),wasP=!!(pe&&pe.paused);
          ke.playerReturn={screen:"detail",focus:ke.focus};
          ke._autoLandscapeFromDetail=!0;
          if(spEl){spEl.classList.remove("is-mini");spEl.classList.add("is-active");spEl.style.display="";}
          if(dtEl){dtEl.classList.remove("is-active");dtEl.style.display="none";}
          ke.screen="player";
          if(root)root.classList.add("xe-true-fullscreen");
          syncMobileChrome();bn();fi();syncFullscreenButtons();pi();
          if(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()){window.XeExoPlayer.syncBounds(!0);if(!wasP&&window.XeExoPlayer.isPaused())window.XeExoPlayer.play();}
          else if(!wasP&&pe&&pe.paused&&!pe.ended){try{var p1=pe.play();p1&&p1.catch&&p1.catch(function(){});}catch(_){}}
          return;
        }
        if("home"===ke.screen&&0===ke.tab&&xeHasActiveInlineLiveElement()){
          ke._autoLandscapeFromLive=!0;
          window.__xeSkipBrowserFs=!0;
          try{xeEnterLiveFullscreenSeamless(!1);}finally{window.__xeSkipBrowserFs=!1;}
          return;
        }
      }else{
        if("player"===ke.screen&&"vod"===ke.playerMode&&ke._autoLandscapeFromDetail){
          var wasP2=!!(pe&&pe.paused);
          ke._autoLandscapeFromDetail=!1;
          ke._enteredViaMaximize=!1;
          if(root){root.classList.remove("xe-true-fullscreen");root.classList.remove("xe-mobile-landscape-rot");}
          var sp2=r("screen-player"),dt2=r("screen-detail");
          if(sp2){sp2.classList.add("is-mini");sp2.classList.add("is-active");}
          if(dt2){dt2.style.display="";dt2.classList.add("is-active");}
          ke.screen="detail";
          ui();vi();syncMobileChrome();fi();syncFullscreenButtons();
          if(window.XeExoPlayer&&window.XeExoPlayer.isActive&&window.XeExoPlayer.isActive()){setTimeout(function(){window.XeExoPlayer.syncBounds(!0);},40);if(!wasP2&&window.XeExoPlayer.isPaused())window.XeExoPlayer.play();}
          else if(!wasP2&&pe&&pe.paused&&!pe.ended){try{var p2=pe.play();p2&&p2.catch&&p2.catch(function(){});}catch(_){}}
          return;
        }
        if("player"===ke.screen&&"live"===ke.playerMode&&ke._autoLandscapeFromLive&&!ke._enteredViaMaximize&&!ke.channelsOpen&&!window.__liveConnecting&&!window.__xeSwitchingChannel){
          ke._autoLandscapeFromLive=!1;
          ke._enteredViaMaximize=!1;
          if(root){root.classList.remove("xe-true-fullscreen");root.classList.remove("xe-mobile-landscape-rot");}
          xeExitLivePlayerSeamless({screen:"home",focus:Ee[0]||null});
          return;
        }
      }
    }
    window.addEventListener("orientationchange",function(){
      if(_xeOrientTimer)clearTimeout(_xeOrientTimer);
      _xeOrientTimer=setTimeout(function(){_xeOrientTimer=null;xeHandleOrientationChange();},90);
    });
    window.addEventListener("resize",function(){
      if(_xeOrientTimer)clearTimeout(_xeOrientTimer);
      _xeOrientTimer=setTimeout(function(){_xeOrientTimer=null;xeHandleOrientationChange();},110);
    });
  })();
  window.__splashScreenVisible=true;
  try{
    var cachedCat=loadCachedCatalog();
    if(cachedCat&&cachedCat.length){
      M(cachedCat,"cache",!0);
      preloadCatalogPosters(cachedCat);
    }
  }catch(e){console.warn("[Catalog cache load err]",e);}
  try{Xe(!0);}catch(e){console.error("[Xe err]",e);}
  try{F();}catch(e){console.error("[F err]",e);}
  setTimeout(function(){try{bt();}catch(e){console.error("[bt err]",e);}try{if("home"===ke.screen&&0===ke.tab&&$&&!$.classList.contains("is-preview-playing")&&!$.classList.contains("is-preview-loading")){mt(xeLiveChannelToPlay(),!1);}}catch(_){}},130);
  setTimeout(function(){if("function"===typeof window.__xeLoadBundledStore){if(!u.length||"cache"===g.source)window.__xeLoadBundledStore("vod");if(!z.length||!lt)window.__xeLoadBundledStore("live");}},12000);
  (function(){
    if(A()){
      var e=h.serviceId||"com.webosflux.xuptertv.fidelity.service";
      /* El servicio luna solo existe si el .ipk lo trae: el latido arranca únicamente si keepAlive responde
         (antes se pedía cada 15 s a un servicio inexistente y fallaba para siempre). */
      var __svcId=e,__hb=0;
      try{window.webOS.service.request("luna://"+__svcId,{method:"keepAlive",parameters:{subscribe:!0},resubscribe:!0,onSuccess:function(){
        if(__hb)return;
        __hb=setInterval(function(){try{window.webOS.service.request("luna://"+__svcId,{method:"heartbeat",parameters:{},onSuccess:function(){},onFailure:function(){}})}catch(e2){}},15e3);
      },onFailure:function(){}})}catch(e3){}
    }
  })();
  window.__xuper={version:"4.34.4",state:ke,vod:u,channels:z,api:g,portal:y,service:D,refreshPortal:N,reloadVod:F,skipWelcome:Xe,show:function(e){"home"===e?Xe():"detail"===e?At(u[0]):"search"===e?zt():"settings"===e?Jt():"player"===e?hn("live"):ze(e)},selectTab:function(e){Xe(),Ze(e,!0)},openDetail:function(e){At(u[e]||u[0])},openSearch:zt,openSettings:Jt,openHistory:openHistoryManager,historyManager:{open:openHistoryManager,render:renderHistoryManager},openPlayer:function(e,t){hn(e||"live",u[t]||null)},focus:function(e){var t="string"==typeof e?document.querySelector(e):e;t&&Fe(t)},key:function(e){$e({keyCode:e,preventDefault:function(){}})},search:function(e){zt(),jt(e)},settingsPanel:function(e){Jt(),Kt(e,!0)}};
  (function(){
    var e=String(location.search||"").replace(/^\?/,"");
    if(!e)return;
    for(var t={},i=e.split("&"),a=0;a<i.length;a++)if(i[a]){var n=i[a].split("=");t[decodeURIComponent(n[0])]=decodeURIComponent(n.slice(1).join("=")||"")}
    if(void 0!==t.ch){var r=parseInt(t.ch,10)||0;ke.channel=Math.max(0,Math.min(z.length-1,r))}
    var o=t.screen||"home";
    if("welcome"===o)return;
    Xe();
    void 0!==t.tab?Ze(parseInt(t.tab,10)||0,!0):(Ze(0,!1),Fe(X));
    "filter"===o?openFilterScreen():"detail"===o?At(u[parseInt(t.vod,10)||0]):"search"===o?(zt(),t.q&&jt(t.q)):"settings"===o?(Jt(),void 0!==t.panel&&Kt(parseInt(t.panel,10)||0,!0)):"player"===o&&(hn("vod"===t.mode?"vod":"live",u[parseInt(t.vod,10)||0]),"1"===t.channels&&wn());
    if(t.focus){var l=document.querySelector(t.focus);l&&Fe(l)}
  })();
  var __splashDismissed=!1;
  function dismissSplashScreen(){
    if(__splashDismissed)return;
    __splashDismissed=!0;
    try{
      if("home"===ke.screen){
        var curTabEl=Ee[ke.tab]||Ee[0];
        if(curTabEl){
          Fe(curTabEl,!0);
        }else if(Me.length&&Me[0]){
          Fe(Me[0]);
        }else if(X){
          Fe(X);
        }
        var htEl=r("home-tabs");
        if(htEl){htEl.classList.add("is-expanded");htEl.classList.remove("is-collapsed");}
        var hbg=document.querySelector(".home-sidebar-bg");
        if(hbg)hbg.classList.add("is-on");
      }
      var splash=document.getElementById("splash-screen");
      if(splash){
        splash.classList.add("is-hidden");
        setTimeout(function(){
          splash.style.display="none";
          window.__splashScreenVisible=false;
          if(ke.focus)syncNativeFocus(ke.focus);
        },350);
      }else{
        window.__splashScreenVisible=false;
      }
    }catch(err){
      console.error("[Splash dismiss error]",err);
      window.__splashScreenVisible=false;
    }
  }
  var __splashEl=document.getElementById("splash-screen");
  if(__splashEl){
    __splashEl.addEventListener("click",dismissSplashScreen);
  }
  setTimeout(dismissSplashScreen,100);
}
function xeBindQualityButtons(){var rows=[r("dps-quality-options"),r("psv-quality-row")];for(var a=0;a<rows.length;a++){if(!rows[a])continue;var bs=rows[a].querySelectorAll("[data-quality]");for(var i=0;i<bs.length;i++)(function(b){b._activate=function(){setVodResolution(b.getAttribute("data-quality")||"auto",!0);};})(bs[i]);}syncVodResolutionUI();}
function xeFetchAdultVod(done){
  if(!xeAdultEnabled()){done&&done([]);return;}
  if(window.__adultHomeLoading){return;}
  window.__adultHomeLoading=!0;
  D("home",{root:"adult"},function(err,res){
    window.__adultHomeLoading=!1;
    window.__adultHomeLoaded=!0;
    var items=(!err&&res&&!1!==res.returnValue&&res.items&&res.items.length)?res.items:[];
    if(items.length){
      var existing={};
      for(var ui=0;ui<u.length;ui++)if(u[ui]&&u[ui].id)existing[String(u[ui].id)]=u[ui];
      var added=0;
      for(var i=0;i<items.length;i++){
        var raw=items[i];
        if(!raw)continue;
        raw.isAdult=!0;
        raw.portal=!0;
        var mapped=T(raw,u.length+i+1);
        mapped._portal=!0;
        mapped.isAdult=!0;
        var ex=existing[String(mapped.id)];
        if(ex){
          ex.isAdult=!0;
          var exCats=String(ex.category||"").split(",").filter(Boolean);
          if(exCats.indexOf("adult")===-1){exCats.push("adult");ex.category=exCats.join(",");}
        }else{
          mapped.category=mapped.category?(mapped.category+",adult"):"adult";
          u.push(mapped);
          existing[String(mapped.id)]=mapped;
          added++;
        }
      }
      if(added>0||items.length){
        Ge[6]=!1;
        if(Te&&Te[6]){
          o(Te[6]);
          if("home"===ke.screen&&_e[ke.tab]&&6===_e[ke.tab].page)Je(6);
        }
      }
    }
    done&&done(items);
    if(items.length && "home"===ke.screen && 6===ke.tab && Te && Te[6] && Qe && Qe[6]){
      try{
        o(Te[6]);
        Ge[6]=!0;
        Qe[6](Te[6]);
        var adultPage=Te[6];
        if(adultPage._rowCards && adultPage._rowCards[0] && adultPage._rowCards[0][0]) Fe(adultPage._rowCards[0][0]);
      }catch(renderAdultErr){console.warn("[Adult VOD render]",renderAdultErr);}
    }
  });
}
function xeSyncAfterAdultToggle(enabled){
  try{
    window.__categoryChannelsCache={};
    window.__masterChannelPool=null;
    if(!enabled)window.__adultHomeLoaded=!1;
    ot=!1;
    nt=[];
    if(!enabled&&rt&&(Number(rt.id)===76208||rt.isAdult||/18\+|adult|xxx/i.test(String(rt.name||"")))){rt=null;}
    if(!enabled&&typeof u!=="undefined"&&Array.isArray(u)){
      for(var i=u.length-1;i>=0;i--){if(isAdultVodItem(u[i]))u.splice(i,1);}
    }
    try{if(window.XuperTizenBridge&&window.XuperTizenBridge.clearCaches)window.XuperTizenBridge.clearCaches();}catch(_){}
    D("liveCategories",{},function(t,res){
      var a=[],hasAd=!1;
      if(res&&res.categories&&res.categories.length){
        for(var n=0;n<res.categories.length;n++){
          var c=res.categories[n],nm=c.name,isAd=Number(c.id)===76208||/18\+|adult|xxx/i.test(String(nm||""));
          if(isAd&&!xeAdultEnabled())continue;
          if(isAd)hasAd=!0;
          if("ChannelList"===nm||76182===c.id)nm="Todos";
          a.push({id:c.id,name:nm,code:c.code,isAddon:!1,isAdult:isAd});
        }
      }else{
        a=[{id:76182,name:"Todos"},{id:"favorites",name:"⭐ Favoritos",isFavorite:!0},{id:"argentina",name:"Argentina"},{id:76206,name:"Deportes"},{id:76205,name:"Cine y Series"},{id:79146,name:"Infantil"},{id:76188,name:"Colombia"},{id:76191,name:"España"},{id:76197,name:"México"}];
      }
      if(xeAdultEnabled()&&!hasAd){a.push({id:76208,name:"🔞 18+ Adultos",code:"adult",isAddon:!1,isAdult:!0});}
      var todosIdx=-1;
      for(var ti=0;ti<a.length;ti++){if(a[ti].id===76182||a[ti].name==="Todos"){todosIdx=ti;break;}}
      var favCat={id:"favorites",name:"⭐ Favoritos",isFavorite:!0,isAddon:!1};
      if(todosIdx>=0)a.splice(todosIdx+1,0,favCat);else a.unshift(favCat);
      nt=a;ot=!0;
      if(!rt||(!enabled&&(Number(rt.id)===76208||rt.isAdult)))rt=nt[0];
      if(typeof Qa==="function")Qa();
      if(typeof renderMobileLiveCategories==="function")renderMobileLiveCategories();
      if(typeof renderLiveCategoriesDrawerPills==="function")renderLiveCategoriesDrawerPills();
      if(typeof gt==="function")gt(rt||{id:76182,name:"Todos"});
    });
    if(Ge)Ge[6]=!1;
    if(Te&&Te[6]){
      o(Te[6]);
      if("home"===ke.screen&&_e[ke.tab]&&6===_e[ke.tab].page)Je(6);
    }
    if(enabled)xeFetchAdultVod();
  }catch(_){}
}
function xePinGet(){try{return localStorage.getItem("xuper_parental_pin")||"";}catch(_){return"";}}
function xePinSet(p){try{localStorage.setItem("xuper_parental_pin",p);}catch(_){}}
function xePinClear(){try{localStorage.removeItem("xuper_parental_pin");localStorage.setItem("xuper_adult_on","0");}catch(_){}ke.crOn=!1;}
function xeBuildPinUi(panel,onSubmit){var wrap=n("div","pl-boxes"),boxes=[],entry="",lastDigitTs=0;for(var i=0;i<4;i++){var b=n("div","pl-box");wrap.appendChild(b);boxes.push(b);if(i<3)wrap.appendChild(n("div","pl-sep"));}
function paint(){for(var k=0;k<4;k++)boxes[k].textContent=k<entry.length?"●":"";}
function add(d,fromKey){if(entry.length<4){entry+=d;if(fromKey)lastDigitTs=Date.now();paint();}}
function del(){entry=entry.slice(0,-1);paint();}
function submit(){var v=entry;entry="";lastDigitTs=0;paint();onSubmit(v);}
var pad=n("div","pl-pad");["1","2","3","4","5","6","7","8","9","⌫","0","OK"].forEach(function(k){var btn=n("div","pl-key focusable"+("OK"===k?" is-ok":"⌫"===k?" is-del":""),k);btn.setAttribute("role","button");btn.setAttribute("aria-label","⌫"===k?"Borrar":"OK"===k?"Aceptar":k);btn._activate=function(){"⌫"===k?del():"OK"===k?submit():add(k,!1);};pad.appendChild(btn);});
panel._pinInput={add:add,del:del,submit:submit,len:function(){return entry.length;},recentKey:function(){return (Date.now()-lastDigitTs)<8000;}};return{boxes:wrap,pad:pad,clear:function(){entry="";lastDigitTs=0;paint();},first:function(){return pad.querySelector(".pl-key");}};}
function xeGoSettings(id){for(var i=0;i<Le.length;i++)if(Le[i].id===id){if(typeof Oe!=="undefined"&&Oe&&Oe[id]&&Oe[id]._xeRender)Oe[id]._xeRender();if(typeof Kt==="function")Kt(i,!0);return;}}
function xeBuildParentPanel(){var e=n("div","settings-panel xe-parent-panel");e.appendChild(n("div","pl-title","Configuraciones del Control Parental"));var tip=n("div","pl-tip",""),label=n("div","pl-label",""),note=n("div","pl-note",""),mode="",resetConfirm=!1;
var actions=n("div","pl-actions");
var cancelBtn=n("div","pl-action-btn focusable","Cancelar");cancelBtn.setAttribute("role","button");cancelBtn.setAttribute("aria-label","Cancelar");
var resetBtn=n("div","pl-action-btn is-danger focusable","Restablecer contraseña");resetBtn.setAttribute("role","button");resetBtn.setAttribute("aria-label","Restablecer contraseña");
actions.appendChild(cancelBtn);actions.appendChild(resetBtn);
var ui=xeBuildPinUi(e,function(v){resetConfirm=!1;updateButtons();if(v.length<4){note.textContent="Ingresa los 4 dígitos";return;}if("verify"===mode){if(v===xePinGet()){mode="new";render("Ahora elige la nueva contraseña");}else{note.textContent="Contraseña incorrecta";}return;}xePinSet(v);mode="verify";render("✔ Contraseña guardada");showPlayerToast("Contraseña de control parental guardada");});
function updateButtons(){
  var hasPin=!!xePinGet();
  cancelBtn.style.display=("new"===mode)?"inline-flex":"none";
  resetBtn.style.display=hasPin?"inline-flex":"none";
  resetBtn.textContent=resetConfirm?"¿Confirmar restablecimiento?":"Restablecer contraseña";
  actions.style.display=(hasPin||"new"===mode)?"flex":"none";
}
cancelBtn._activate=function(){resetConfirm=!1;mode=xePinGet()?"verify":"create";render("");var f=ui.first();f&&Fe(f);};
resetBtn._activate=function(){
  if(!xePinGet())return;
  if(!resetConfirm){
    resetConfirm=!0;
    updateButtons();
    note.textContent="Toca otra vez para borrar la contraseña actual y bloquear adultos";
    return;
  }
  resetConfirm=!1;
  xePinClear();
  mode="create";
  render("✔ Contraseña restablecida. Crea una nueva.");
  try{if(typeof Oe!=="undefined"&&Oe&&Oe.cr&&Oe.cr._xeRender)Oe.cr._xeRender();}catch(_){}
  if(typeof xeSyncAfterAdultToggle==="function")xeSyncAfterAdultToggle(!1);
  showPlayerToast("Contraseña restablecida y contenido adulto bloqueado");
  var f=ui.first();f&&Fe(f);
};
function render(msg){if(!mode)mode=xePinGet()?"verify":"create";tip.textContent="create"===mode?"Crea una contraseña de cuatro dígitos para proteger el contenido para adultos.":"verify"===mode?"El control parental está activo. Ingresa tu contraseña actual para cambiarla o restablecerla.":"Elige una nueva contraseña de cuatro dígitos.";label.textContent="verify"===mode?"Contraseña actual:":"Nueva contraseña:";note.textContent=msg||"";ui.clear();updateButtons();}
e.appendChild(tip);e.appendChild(label);e.appendChild(ui.boxes);e.appendChild(note);e.appendChild(actions);e.appendChild(ui.pad);e._xeRender=function(){mode="";resetConfirm=!1;render("");};render("");return e;}
function xeBuildAdultPanel(){var e=n("div","settings-panel xe-adult-panel"),t=n("div","cr-head");t.appendChild(n("span","t","Contenido adulto"));try{ke.crOn="1"===localStorage.getItem("xuper_adult_on")&&!!xePinGet();}catch(_){}
var sw=n("div","sw focusable "+(ke.crOn?"on":"off")),unlock=n("div","xe-cr-unlock"),note=n("div","pl-note","");unlock.style.display="none";
function setOn(v){
  ke.crOn=!!v;sw.className="sw focusable "+(v?"on":"off");
  try{localStorage.setItem("xuper_adult_on",v?"1":"0");}catch(_){}
  window.__categoryChannelsCache={};window.__masterChannelPool=null;ot=!1;nt=[];rt=null;
  try{if(window.XuperTizenBridge&&window.XuperTizenBridge.clearCaches)window.XuperTizenBridge.clearCaches();}catch(_){}
  if(typeof xeSyncAfterAdultToggle==="function")xeSyncAfterAdultToggle(!!v);
}
var ui=xeBuildPinUi(e,function(v){if(v===xePinGet()){setOn(!0);unlock.style.display="none";showPlayerToast("Contenido adulto activado");Fe(sw);}else{note.textContent="Contraseña incorrecta";}});
sw._activate=function(){if(ke.crOn){setOn(!1);unlock.style.display="none";showPlayerToast("Contenido adulto desactivado");Fe(sw);return;}if(!xePinGet()){showPlayerToast("Primero crea una contraseña de control parental");xeGoSettings("parent");return;}ui.clear();note.textContent="";unlock.style.display="block";var f=ui.first();f&&Fe(f);};
t.appendChild(sw);e.appendChild(t);e.appendChild(n("div","cr-tip","(LIVE-18+，Explorar-Adult)"));var a=n("div","cr-btn focusable","Cambiar o restablecer contraseña");a._activate=function(){xeGoSettings("parent");};e.appendChild(a);e.appendChild(n("div","cr-warn","Establecer contraseña para activar contenidos para adultos"));unlock.appendChild(n("div","pl-label","Ingresa tu contraseña:"));unlock.appendChild(ui.boxes);unlock.appendChild(note);unlock.appendChild(ui.pad);e.appendChild(unlock);e._xeRender=function(){try{ke.crOn="1"===localStorage.getItem("xuper_adult_on")&&!!xePinGet();}catch(_){ke.crOn=!1;}sw.className="sw focusable "+(ke.crOn?"on":"off");unlock.style.display="none";note.textContent="";ui.clear();};return e;}
window.addEventListener("keydown",function(ev){if("settings"!==ke.screen)return;var t=ev.target;if(t&&("INPUT"===t.tagName||"TEXTAREA"===t.tagName))return;var p=document.querySelector(".xe-parent-panel.is-active, .xe-adult-panel.is-active");if(!p||!p._pinInput)return;if(p.classList.contains("xe-adult-panel")){var u=p.querySelector(".xe-cr-unlock");if(!u||"none"===u.style.display)return;}var k=ev.keyCode||ev.which;if(8===k&&p._pinInput.len&&p._pinInput.len()>0){p._pinInput.del();ev.preventDefault();ev.stopPropagation();return;}if(13===k&&p._pinInput.len&&p._pinInput.len()===4&&p._pinInput.recentKey&&p._pinInput.recentKey()&&!(t&&t.classList&&t.classList.contains("pl-action-btn"))){p._pinInput.submit();ev.preventDefault();ev.stopPropagation();return;}var d=k>=48&&k<=57?String(k-48):k>=96&&k<=105?String(k-96):null;if(null===d)return;p._pinInput.add(d,!0);ev.preventDefault();ev.stopPropagation();},!0);
function _n(){dn(),Wt();try{localStorage.setItem("xuper_last_app_exit_at",String(Date.now()));}catch(_){}}window.addEventListener("beforeunload",_n),window.addEventListener("pagehide",_n),window.addEventListener("unload",_n),document.addEventListener("visibilitychange",function(){if(document.hidden){dn();Wt();}else{typeof xeMaybeRefreshPortal==="function"&&xeMaybeRefreshPortal(!1);}}),window.addEventListener("focus",function(){typeof xeMaybeRefreshPortal==="function"&&xeMaybeRefreshPortal(!1);}),window.addEventListener("xe-portal-cache-cleared",function(){typeof xeMaybeRefreshPortal==="function"&&xeMaybeRefreshPortal(!0);});
function xeBindRotatedTouchScroll(){
  if(window.__xeRotTouchScrollBound)return;
  window.__xeRotTouchScrollBound=true;
  var ROT_SELECTORS=".pc-categories, .pc-list, .pe-episodes, .pe-seasons, .psv-scroll, #psv-episodes-row, .dps-body, .xe-sources-drawer, .lcs-results-list, .xe-agenda-list, .player-touch-bar";
  var activeEl=null,canY=false,canX=false,startX=0,startY=0,lastX=0,lastY=0,lastTs=0,vx=0,vy=0,dragging=false,rafId=0,suppressClickUntil=0;
  function stopInertia(){if(rafId){cancelAnimationFrame(rafId);rafId=0;}}
  function findScrollable(startNode){
    var cur=startNode;
    while(cur&&cur!==document){
      var hit=s(cur,ROT_SELECTORS);
      if(!hit)return null;
      var sy=hit.scrollHeight>hit.clientHeight+1;
      var sx=hit.scrollWidth>hit.clientWidth+1;
      if(sy||sx)return {el:hit,y:sy,x:sx};
      cur=hit.parentNode;
    }
    return null;
  }
  document.addEventListener("touchstart",function(ev){
    stopInertia();
    activeEl=null;dragging=false;vx=0;vy=0;
    if(!document.documentElement.classList.contains("xe-mobile-landscape-rot"))return;
    if(!ev.touches||ev.touches.length!==1)return;
    if(s(ev.target,".vod-seekbar, input, textarea, select"))return;
    var found=findScrollable(ev.target);
    if(!found)return;
    activeEl=found.el;canY=found.y;canX=found.x;
    startX=lastX=ev.touches[0].clientX;
    startY=lastY=ev.touches[0].clientY;
    lastTs=Date.now();
  },{passive:true,capture:true});
  document.addEventListener("touchmove",function(ev){
    if(!activeEl||!ev.touches||ev.touches.length!==1)return;
    if(!document.documentElement.classList.contains("xe-mobile-landscape-rot")){activeEl=null;return;}
    var cx=ev.touches[0].clientX,cy=ev.touches[0].clientY;
    if(!dragging){
      if(Math.abs(cx-startX)+Math.abs(cy-startY)<6)return;
      dragging=true;
    }
    if(ev.cancelable)ev.preventDefault();
    var now=Date.now(),dt=Math.max(1,now-lastTs);
    var dx=cx-lastX,dy=cy-lastY;
    if(canY)activeEl.scrollTop+=dx;
    if(canX)activeEl.scrollLeft-=dy;
    vx=(dx/dt)*0.7+vx*0.3;
    vy=(dy/dt)*0.7+vy*0.3;
    lastX=cx;lastY=cy;lastTs=now;
  },{passive:false,capture:true});
  function endDrag(){
    if(!activeEl){dragging=false;return;}
    var el=activeEl,useY=canY,useX=canX,wasDrag=dragging;
    var speedY=vx,speedX=vy;
    activeEl=null;dragging=false;
    if(!wasDrag)return;
    suppressClickUntil=Date.now()+260;
    if(Math.abs(speedY)<0.12&&Math.abs(speedX)<0.12)return;
    var prevT=Date.now();
    function step(){
      if(!document.documentElement.classList.contains("xe-mobile-landscape-rot")){rafId=0;return;}
      var now=Date.now(),dt=Math.min(32,Math.max(1,now-prevT));
      prevT=now;
      var moved=false;
      if(useY&&Math.abs(speedY)>=0.04){
        var prevTop=el.scrollTop;
        el.scrollTop+=speedY*dt;
        if(Math.abs(el.scrollTop-prevTop)>=0.5)moved=true;
      }
      if(useX&&Math.abs(speedX)>=0.04){
        var prevLeft=el.scrollLeft;
        el.scrollLeft-=speedX*dt;
        if(Math.abs(el.scrollLeft-prevLeft)>=0.5)moved=true;
      }
      var decay=Math.pow(0.92,dt/16);
      speedY*=decay;speedX*=decay;
      if(moved&&(Math.abs(speedY)>=0.04||Math.abs(speedX)>=0.04)){
        rafId=requestAnimationFrame(step);
      }else{
        rafId=0;
      }
    }
    rafId=requestAnimationFrame(step);
  }
  document.addEventListener("touchend",endDrag,{passive:true,capture:true});
  document.addEventListener("touchcancel",function(){stopInertia();activeEl=null;dragging=false;},{passive:true,capture:true});
  document.addEventListener("click",function(ev){
    if(Date.now()<suppressClickUntil){ev.preventDefault();ev.stopPropagation();}
  },true);
}
xeBindRotatedTouchScroll();"loading"===document.readyState?document.addEventListener("DOMContentLoaded",xn):xn()}();
