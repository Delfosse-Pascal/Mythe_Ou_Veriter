/* =====================================================================
   Mythe ou Vérité — logique partagée (100% local)
   - Thème clair/sombre persistant (localStorage), synchronisé même
     dans l'iframe du shell.
   - Lightbox : clic image/SVG -> agrandissement, Échap -> ferme.
   - Apparition au défilement.
   - Rendu des fiches de mythe + recherche/filtre.
   - Détection iframe pour le bouton « Retour à l'accueil ».
   ===================================================================== */
(function(){
  "use strict";

  /* ---------------- Thème ---------------- */
  const KEY = "mov-theme";
  function applyTheme(t){
    document.documentElement.setAttribute("data-theme", t === "dark" ? "dark" : "light");
  }
  function initTheme(){
    let t = "light";
    try{ t = localStorage.getItem("theme") || localStorage.getItem(KEY) || "light"; }catch(e){}
    applyTheme(t);
  }
  window.MOV = window.MOV || {};
  window.MOV.toggleTheme = function(){
    const cur = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = cur === "dark" ? "light" : "dark";
    applyTheme(next);
    try{ localStorage.setItem(KEY, next); localStorage.setItem("theme", next); }catch(e){}
    // Prévenir le shell parent et les éventuels iframes
    try{ if(window.parent && window.parent !== window) window.parent.postMessage({mov:"theme",v:next},"*"); }catch(e){}
    try{ document.querySelectorAll("iframe").forEach(f=>f.contentWindow.postMessage({mov:"theme",v:next},"*")); }catch(e){}
    return next;
  };
  window.addEventListener("message", e=>{
    if(e.data && e.data.mov === "theme"){ applyTheme(e.data.v); try{localStorage.setItem(KEY,e.data.v);localStorage.setItem("theme",e.data.v);}catch(_){} }
  });
  initTheme();

  /* ---------------- Détection iframe + Retour accueil ---------------- */
  const inFrame = (function(){ try{ return window.self !== window.top; }catch(e){ return true; } })();
  window.MOV.inFrame = inFrame;
  // Chemin vers l'accueil selon la profondeur (pages/ -> ../)
  window.MOV.homeHref = function(){
    return location.pathname.replace(/\\/g,"/").indexOf("/pages/") !== -1 ? "../index.html" : "index.html";
  };
  window.MOV.goHome = function(){
    if(inFrame){ try{ window.parent.postMessage({mov:"home"},"*"); return; }catch(e){} }
    location.href = window.MOV.homeHref();
  };

  /* ---------------- Lightbox ---------------- */
  function ensureLightbox(){
    let lb = document.getElementById("mov-lightbox");
    if(lb) return lb;
    lb = document.createElement("div");
    lb.id = "mov-lightbox";
    lb.className = "lightbox";
    lb.innerHTML =
      '<button class="x" aria-label="Fermer">&times;</button>'+
      '<div class="stage" id="mov-stage"></div>'+
      '<div class="cap" id="mov-cap"></div>'+
      '<div class="hint">Cliquez en dehors ou appuyez sur <b>Échap</b> pour fermer</div>';
    document.body.appendChild(lb);
    const close = ()=> lb.classList.remove("open");
    lb.addEventListener("click", e=>{ if(e.target===lb || e.target.classList.contains("x")) close(); });
    document.addEventListener("keydown", e=>{ if(e.key==="Escape") close(); });
    return lb;
  }
  // Ouvre la lightbox avec du HTML (svg) ou une image
  window.MOV.zoom = function(innerHTML, caption){
    const lb = ensureLightbox();
    document.getElementById("mov-stage").innerHTML = innerHTML;
    document.getElementById("mov-cap").textContent = caption || "";
    lb.classList.add("open");
  };

  /* ---------------- Apparition au défilement ---------------- */
  const io = ("IntersectionObserver" in window) ? new IntersectionObserver((ents)=>{
    ents.forEach(en=>{ if(en.isIntersecting){ en.target.classList.add("in"); io.unobserve(en.target); } });
  },{threshold:.08, rootMargin:"0px 0px -40px 0px"}) : null;
  window.MOV.observe = function(el){ if(io) io.observe(el); else el.classList.add("in"); };

  /* ---------------- Outils images : poids + dimensions ---------------- */
  // Calcule le poids réel (octets UTF-8) d'une chaîne SVG.
  window.MOV.byteSize = function(str){
    return new Blob([str]).size;
  };
  window.MOV.fmtSize = function(bytes){
    if(bytes < 1024) return bytes + " o";
    if(bytes < 1024*1024) return (bytes/1024).toFixed(1) + " Ko";
    return (bytes/1048576).toFixed(2) + " Mo";
  };

  /* ---------------- Rendu d'une fiche de mythe ---------------- */
  // m = {t,c,d,v,e}  -> titre, culture, description, verdict, explication
  // art = chaîne SVG (illustration générée)
  function verdictClass(v){
    if(/vérit|vrai|réel|histor/i.test(v)) return "v-true";
    if(/myth|faux|légend|invent/i.test(v)) return "v-false";
    return "v-nuance";
  }
  window.MOV.mythCard = function(m, idx, catLabel){
    const art = window.MOV.art(m, idx);
    const bytes = window.MOV.byteSize(art);
    const dim = window.MOV.artDims; // {w,h}
    const card = document.createElement("article");
    card.className = "myth";
    card.dataset.search = (m.t+" "+m.c+" "+m.d+" "+m.e+" "+m.v).toLowerCase();
    card.dataset.verdict = verdictClass(m.v);
    const cap = catLabel+" · "+m.t+" — illustration originale "+dim.w+"×"+dim.h+" px, "+window.MOV.fmtSize(bytes);
    card.innerHTML =
      '<span class="verdict '+verdictClass(m.v)+'">'+escapeHtml(m.v)+'</span>'+
      '<div class="art" title="Cliquez pour agrandir">'+art+'</div>'+
      '<div class="body">'+
        '<div class="cult">'+escapeHtml(m.c)+'</div>'+
        '<h3>'+escapeHtml(m.t)+'</h3>'+
        '<p>'+escapeHtml(m.d)+'</p>'+
        '<p class="expl"><b>Mythe ou vérité ?</b> '+escapeHtml(m.e)+'</p>'+
      '</div>'+
      '<div class="meta">Illustration SVG · '+dim.w+'×'+dim.h+' px · '+window.MOV.fmtSize(bytes)+'</div>';
    card.querySelector(".art").addEventListener("click", ()=> window.MOV.zoom(art, cap));
    window.MOV.observe(card);
    return card;
  };

  function escapeHtml(s){
    return String(s).replace(/[&<>"]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  }
  window.MOV.escapeHtml = escapeHtml;

  /* ---------------- Rendu d'une catégorie complète ---------------- */
  window.MOV.renderCategory = function(catKey, catLabel, mountSel){
    const data = (window.MYTHS && window.MYTHS[catKey]) || [];
    const mount = document.querySelector(mountSel);
    if(!mount) return;
    const frag = document.createDocumentFragment();
    data.forEach((m,i)=> frag.appendChild(window.MOV.mythCard(m,i,catLabel)));
    mount.appendChild(frag);

    // Recherche + filtre verdict
    const input = document.getElementById("q");
    const sel = document.getElementById("vfilter");
    const count = document.getElementById("count");
    function refresh(){
      const q = (input && input.value || "").toLowerCase().trim();
      const vf = (sel && sel.value) || "all";
      let shown = 0;
      mount.querySelectorAll(".myth").forEach(card=>{
        const okQ = !q || card.dataset.search.indexOf(q) !== -1;
        const okV = vf==="all" || card.dataset.verdict===vf;
        const ok = okQ && okV;
        card.style.display = ok ? "" : "none";
        if(ok) shown++;
      });
      if(count) count.textContent = shown + " / " + data.length + " mythes affichés";
    }
    if(input) input.addEventListener("input", refresh);
    if(sel) sel.addEventListener("change", refresh);
    if(count) count.textContent = data.length + " mythes";
  };

  /* Révèle tout élément .reveal présent */
  document.addEventListener("DOMContentLoaded", ()=>{
    document.querySelectorAll(".reveal").forEach(el=> window.MOV.observe(el));
  });

})();
