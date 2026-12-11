// Script en ES5 que se inserta en el <head>: en una TV redirige a /app/index.html ANTES de que cargue el
// paquete de React. Ese paquete usa sintaxis moderna que Chromium 69 (Samsung Tizen 5.5) no entiende y la
// pantalla quedaba en negro. Es el mismo criterio de isTvDevice() (sin la prueba de UA falseado, que sigue
// en el efecto de abajo), así que nunca redirige un equipo que isTvDevice() no redirigiría.
export function buildTvRedirectScript(tvUaSource: string): string {
  return (
  "(function(){try{" +
  "var ua=navigator.userAgent||'',s=window.location.search||'',m=/[?&]layout=(tv|pc|mobile|auto)\\b/i.exec(s),tv=false;" +
  "if(m&&m[1].toLowerCase()==='tv')tv=true;" +
  "if(!m){try{if(window.localStorage.getItem('xuper.layout_mode')==='tv')tv=true}catch(e){}}" +
  "if(!tv&&new RegExp(" + JSON.stringify(tvUaSource) + ",'i').test(ua))tv=true;" +
  "if(!tv){var w=Math.max(window.innerWidth||0,(window.screen&&window.screen.width)||0)," +
  "h=Math.max(window.innerHeight||0,(window.screen&&window.screen.height)||0),land=w>=h,nt=navigator.maxTouchPoints===0;" +
  "if(/Android/i.test(ua)&&nt&&land)tv=true;" +
  "else if(/SamsungBrowser/i.test(ua)&&/Linux/i.test(ua)&&nt&&land)tv=true;" +
  "else if(/Android/i.test(ua)&&!/Android.*Mobile|Mobi/i.test(ua)&&land&&((window.innerWidth||0)>=960||nt))tv=true}" +
  "if(tv)window.location.replace('/app/index.html'+s+(window.location.hash||''))" +
  "}catch(e){}})();");
}
