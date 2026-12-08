/* =====================================================================
   Mythe ou Vérité — comportements des trois menus (100% local)
   - Bouton Musique : ouvre /musique/index.html en fenêtre séparée
     (l'audio persiste alors entre les navigations).
   - Bouton Police : cycle 5 polices, persistance localStorage["font-idx"].
   - Bouton Accueil : lien relatif, mais ferme l'overlay si on est en iframe.
   - Bouton Thème : clair/sombre, persistance localStorage["theme"].
   - Centrage one-shot des trois menus (couche JS du triple verrouillage),
     via setProperty(...,'important'), sans innerHTML, sans observer.
   ===================================================================== */
(function(){
  "use strict";
  window.MOVmenu = window.MOVmenu || {};

  /* ---- Chemin vers le lecteur de musique selon la profondeur ---- */
  function musiquePath(){
    return location.pathname.replace(/\\/g,"/").indexOf("/pages/") !== -1
      ? "../musique/index.html" : "musique/index.html";
  }
  window.MOVmenu.openMusique = function(){
    window.open(musiquePath(), "movMusique", "width=480,height=380,scrollbars=yes,resizable=yes");
  };

  /* ---- Cycle de polices ---- */
  var FONTS = [
    {n:"Calligraphique", f:"'Special Elite', Georgia, serif"},
    {n:"Courier",        f:"'Courier New', Courier, monospace"},
    {n:"Georgia",        f:"Georgia, 'Times New Roman', serif"},
    {n:"Trebuchet",      f:"'Trebuchet MS', Verdana, sans-serif"},
    {n:"Verdana",        f:"Verdana, Geneva, sans-serif"}
  ];
  function applyFont(i){
    i = ((i % FONTS.length) + FONTS.length) % FONTS.length;
    document.body.style.setProperty("font-family", FONTS[i].f);
    var b = document.querySelector(".tb-font");
    if(b) b.textContent = "Police : " + FONTS[i].n;
    try{ localStorage.setItem("font-idx", i); }catch(e){}
    return i;
  }
  window.MOVmenu.fontIdx = 0;
  window.MOVmenu.cycleFont = function(){
    window.MOVmenu.fontIdx = applyFont(window.MOVmenu.fontIdx + 1);
  };

  /* ---- Thème (réutilise MOV, et reflète la clé "theme") ---- */
  window.MOVmenu.toggleTheme = function(){
    var t = (window.MOV && MOV.toggleTheme) ? MOV.toggleTheme()
          : (document.documentElement.getAttribute("data-theme")==="dark" ? "light":"dark");
    if(!(window.MOV && MOV.toggleTheme)) document.documentElement.setAttribute("data-theme", t);
    try{ localStorage.setItem("theme", t); }catch(e){}
  };

  /* ---- Accueil : ferme l'overlay si on est dans l'iframe ---- */
  window.MOVmenu.home = function(e){
    var inFrame = false;
    try{ inFrame = (window.MOV && MOV.inFrame) || (window.self !== window.top); }catch(_){ inFrame = true; }
    if(inFrame){
      if(e && e.preventDefault) e.preventDefault();
      try{ window.parent.postMessage({mov:"home"}, "*"); }catch(_){}
      return false;
    }
    // sinon : laisse le lien <a> faire la navigation normale
  };

  /* ---- Centrage one-shot (couche 3 du triple verrouillage) ---- */
  function center(){
    ["nav.main-menu","nav.social-menu","header.toolbar"].forEach(function(sel){
      var el = document.querySelector("body > " + sel) || document.querySelector(sel);
      if(!el) return;
      [["display","flex"],["justify-content","center"],["align-items","center"],
       ["margin","0 auto"],["width","100%"],["float","none"]].forEach(function(p){
        el.style.setProperty(p[0], p[1], "important");
      });
    });
  }
  function init(){
    var i = 0;
    try{ i = parseInt(localStorage.getItem("font-idx") || "0", 10); }catch(e){}
    window.MOVmenu.fontIdx = applyFont(isNaN(i) ? 0 : i);
    center();
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
