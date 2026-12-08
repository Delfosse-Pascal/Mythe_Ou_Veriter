/* =====================================================================
   Mythe ou Vérité — Générateur d'illustrations SVG (100% local)
   Chaque mythe reçoit une vignette unique et déterministe, dessinée
   à partir d'un grain (seed) calculé sur son titre. Aucun fichier
   externe : tout est du SVG en ligne -> poids et dimensions réels.
   ===================================================================== */
(function(){
  "use strict";
  window.MOV = window.MOV || {};
  const W = 600, H = 420;
  window.MOV.artDims = {w:W, h:H};

  /* Hash de chaîne -> entier 32 bits */
  function hash(str){
    let h = 2166136261 >>> 0;
    for(let i=0;i<str.length;i++){ h ^= str.charCodeAt(i); h = Math.imul(h,16777619); }
    return h >>> 0;
  }
  /* RNG déterministe mulberry32 */
  function rng(seed){
    let a = seed >>> 0;
    return function(){
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a>>>15, 1 | a);
      t = t + Math.imul(t ^ t>>>7, 61 | t) ^ t;
      return ((t ^ t>>>14) >>> 0) / 4294967296;
    };
  }

  function hsl(h,s,l){ return "hsl("+((h%360)+360)%360+","+s+"%,"+l+"%)"; }

  /* Quelques motifs mythologiques dessinés procéduralement */
  const MOTIFS = [
    // 0 — Soleil rayonnant
    function(r,c){
      let g="";
      const cx=W/2, cy=H/2, n=24;
      for(let i=0;i<n;i++){
        const a=i/n*Math.PI*2, l=120+ (i%2?28:0);
        g+='<line x1="'+cx+'" y1="'+cy+'" x2="'+(cx+Math.cos(a)*l)+'" y2="'+(cy+Math.sin(a)*l)+'" stroke="'+c.a2+'" stroke-width="'+(i%2?6:3)+'" stroke-linecap="round" opacity=".85"/>';
      }
      g+='<circle cx="'+cx+'" cy="'+cy+'" r="64" fill="'+c.a1+'"/>';
      g+='<circle cx="'+cx+'" cy="'+cy+'" r="64" fill="none" stroke="'+c.glow+'" stroke-width="3"/>';
      return g;
    },
    // 1 — Lune et constellation
    function(r,c){
      let g="";
      for(let i=0;i<40;i++){ const x=r()*W,y=r()*H,s=r()*1.8+.4; g+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+s.toFixed(1)+'" fill="'+c.glow+'" opacity="'+(.4+r()*.6).toFixed(2)+'"/>'; }
      // étoiles reliées
      let px=null,py=null;
      for(let i=0;i<6;i++){ const x=80+r()*(W-160), y=60+r()*(H-120);
        if(px!=null) g+='<line x1="'+px+'" y1="'+py+'" x2="'+x.toFixed(1)+'" y2="'+y.toFixed(1)+'" stroke="'+c.a2+'" stroke-width="1.5" opacity=".7"/>';
        g+='<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="3.5" fill="'+c.a2+'"/>'; px=x.toFixed(1); py=y.toFixed(1);
      }
      const cx=W*0.7, cy=H*0.36, R=70;
      g+='<path d="M '+cx+' '+(cy-R)+' A '+R+' '+R+' 0 1 0 '+cx+' '+(cy+R)+' A '+(R*0.8)+' '+(R*0.8)+' 0 1 1 '+cx+' '+(cy-R)+' Z" fill="'+c.a1+'"/>';
      return g;
    },
    // 2 — Spirale du serpent / cosmos
    function(r,c){
      let d="M "+(W/2)+" "+(H/2);
      const turns=4.2, steps=240;
      for(let i=0;i<=steps;i++){ const t=i/steps*turns*Math.PI*2; const rad=i/steps*180; d+=" L "+(W/2+Math.cos(t)*rad).toFixed(1)+" "+(H/2+Math.sin(t)*rad).toFixed(1); }
      let g='<path d="'+d+'" fill="none" stroke="'+c.a2+'" stroke-width="5" stroke-linecap="round" opacity=".9"/>';
      g+='<circle cx="'+(W/2)+'" cy="'+(H/2)+'" r="10" fill="'+c.a1+'"/>';
      return g;
    },
    // 3 — Temple à colonnes
    function(r,c){
      let g='<polygon points="'+(W/2)+',70 '+(W*0.18)+',150 '+(W*0.82)+',150" fill="'+c.a1+'"/>';
      g+='<rect x="'+(W*0.16)+'" y="150" width="'+(W*0.68)+'" height="18" fill="'+c.a2+'"/>';
      const cols=6, x0=W*0.20, span=W*0.60;
      for(let i=0;i<cols;i++){ const x=x0+span*i/(cols-1)-9; g+='<rect x="'+x.toFixed(1)+'" y="172" width="18" height="150" rx="4" fill="'+c.a2+'" opacity=".92"/>'; }
      g+='<rect x="'+(W*0.14)+'" y="322" width="'+(W*0.72)+'" height="22" fill="'+c.a1+'"/>';
      return g;
    },
    // 4 — Œil / regard divin
    function(r,c){
      const cx=W/2, cy=H/2;
      let g='<path d="M '+(cx-150)+' '+cy+' Q '+cx+' '+(cy-90)+' '+(cx+150)+' '+cy+' Q '+cx+' '+(cy+90)+' '+(cx-150)+' '+cy+' Z" fill="none" stroke="'+c.a2+'" stroke-width="5"/>';
      g+='<circle cx="'+cx+'" cy="'+cy+'" r="46" fill="'+c.a1+'"/>';
      g+='<circle cx="'+cx+'" cy="'+cy+'" r="20" fill="'+c.glow+'"/>';
      for(let i=0;i<16;i++){ const a=i/16*Math.PI*2; g+='<line x1="'+(cx+Math.cos(a)*52)+'" y1="'+(cy+Math.sin(a)*52)+'" x2="'+(cx+Math.cos(a)*78)+'" y2="'+(cy+Math.sin(a)*78)+'" stroke="'+c.a2+'" stroke-width="2.5"/>'; }
      return g;
    },
    // 5 — Arbre du monde
    function(r,c){
      function branch(x,y,ang,len,depth){
        if(depth<=0||len<6) return "";
        const x2=x+Math.cos(ang)*len, y2=y+Math.sin(ang)*len;
        let s='<line x1="'+x.toFixed(1)+'" y1="'+y.toFixed(1)+'" x2="'+x2.toFixed(1)+'" y2="'+y2.toFixed(1)+'" stroke="'+c.a2+'" stroke-width="'+(depth*1.3).toFixed(1)+'" stroke-linecap="round"/>';
        const spread=0.5+r()*0.3;
        s+=branch(x2,y2,ang-spread,len*0.74,depth-1);
        s+=branch(x2,y2,ang+spread,len*0.74,depth-1);
        if(depth<=2) s+='<circle cx="'+x2.toFixed(1)+'" cy="'+y2.toFixed(1)+'" r="5" fill="'+c.a1+'"/>';
        return s;
      }
      return branch(W/2,H-30,-Math.PI/2,86,8);
    },
    // 6 — Vagues / déluge
    function(r,c){
      let g="";
      for(let k=0;k<5;k++){
        let d="M 0 "+(160+k*45);
        for(let x=0;x<=W;x+=30){ d+=" Q "+(x+15)+" "+(160+k*45-22-k*3)+" "+(x+30)+" "+(160+k*45); }
        g+='<path d="'+d+'" fill="none" stroke="'+(k%2?c.a1:c.a2)+'" stroke-width="'+(4-k*0.4)+'" opacity="'+(0.9-k*0.12)+'"/>';
      }
      return g;
    },
    // 7 — Éclair / foudre
    function(r,c){
      let d="M "+(W/2-30)+" 40";
      let x=W/2-30,y=40;
      for(let i=0;i<7;i++){ x+= (r()-0.5)*120; y+=H/8; d+=" L "+x.toFixed(1)+" "+y.toFixed(1); }
      let g='<path d="'+d+'" fill="none" stroke="'+c.a2+'" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>';
      g+='<path d="'+d+'" fill="none" stroke="'+c.glow+'" stroke-width="2"/>';
      return g;
    },
    // 8 — Sablier (fin des temps)
    function(r,c){
      const cx=W/2;
      let g='<polygon points="'+(cx-90)+',90 '+(cx+90)+',90 '+cx+',210 '+(cx-90)+',90" fill="'+c.a1+'" opacity=".85"/>';
      g+='<polygon points="'+(cx-90)+',330 '+(cx+90)+',330 '+cx+',210 '+(cx-90)+',330" fill="'+c.a2+'" opacity=".85"/>';
      g+='<rect x="'+(cx-100)+'" y="78" width="200" height="14" rx="6" fill="'+c.a2+'"/>';
      g+='<rect x="'+(cx-100)+'" y="328" width="200" height="14" rx="6" fill="'+c.a2+'"/>';
      for(let i=0;i<14;i++){ g+='<circle cx="'+(cx+(r()-0.5)*16)+'" cy="'+(212+i*6)+'" r="2.2" fill="'+c.glow+'"/>'; }
      return g;
    },
    // 9 — Mandala / roue
    function(r,c){
      const cx=W/2,cy=H/2; let g="";
      for(let ring=1;ring<=4;ring++){ const R=ring*38; const n=ring*8;
        for(let i=0;i<n;i++){ const a=i/n*Math.PI*2; g+='<circle cx="'+(cx+Math.cos(a)*R).toFixed(1)+'" cy="'+(cy+Math.sin(a)*R).toFixed(1)+'" r="'+(6-ring).toFixed(1)+'" fill="'+(ring%2?c.a1:c.a2)+'"/>'; }
        g+='<circle cx="'+cx+'" cy="'+cy+'" r="'+R+'" fill="none" stroke="'+c.a2+'" stroke-width="1" opacity=".5"/>';
      }
      g+='<circle cx="'+cx+'" cy="'+cy+'" r="14" fill="'+c.glow+'"/>';
      return g;
    },
    // 10 — Montagne sacrée
    function(r,c){
      let g='<polygon points="0,360 '+(W*0.32)+',140 '+(W*0.5)+',230 '+(W*0.7)+',100 '+W+',360" fill="'+c.a2+'"/>';
      g+='<polygon points="'+(W*0.7-46)+',146 '+(W*0.7)+',100 '+(W*0.7+46)+',146 '+(W*0.7+24)+',152 '+(W*0.7)+',128 '+(W*0.7-24)+',152" fill="'+c.glow+'" opacity=".9"/>';
      g+='<circle cx="'+(W*0.82)+'" cy="80" r="34" fill="'+c.a1+'"/>';
      return g;
    },
    // 11 — Portail / dolmen
    function(r,c){
      let g='<rect x="'+(W*0.24)+'" y="150" width="34" height="180" rx="6" fill="'+c.a2+'"/>';
      g+='<rect x="'+(W*0.70)+'" y="150" width="34" height="180" rx="6" fill="'+c.a2+'"/>';
      g+='<rect x="'+(W*0.20)+'" y="118" width="'+(W*0.60)+'" height="34" rx="8" fill="'+c.a1+'"/>';
      for(let i=0;i<30;i++){ g+='<circle cx="'+(W*0.30+r()*W*0.40).toFixed(1)+'" cy="'+(170+r()*150).toFixed(1)+'" r="'+(r()*2+0.6).toFixed(1)+'" fill="'+c.glow+'" opacity=".7"/>'; }
      return g;
    }
  ];

  /* Construit l'illustration pour un mythe donné */
  window.MOV.art = function(m, idx){
    const seed = hash((m.t||"")+"|"+(m.c||"")+"|"+idx);
    const r = rng(seed);
    const baseHue = (typeof window.MOV.catHue === "number") ? window.MOV.catHue : (seed % 360);
    const hue = (baseHue + (r()*50-25)) | 0;
    const c = {
      bg1: hsl(hue, 38, 16),
      bg2: hsl((hue+40), 45, 9),
      a1:  hsl((hue+18), 70, 58),
      a2:  hsl((hue+200), 65, 62),
      glow:hsl((hue+60), 90, 72)
    };
    const motif = MOTIFS[seed % MOTIFS.length];
    const stars = (function(){ let s=""; for(let i=0;i<26;i++){ s+='<circle cx="'+(r()*W).toFixed(1)+'" cy="'+(r()*H).toFixed(1)+'" r="'+(r()*1.4+.3).toFixed(1)+'" fill="'+c.glow+'" opacity="'+(.15+r()*.4).toFixed(2)+'"/>'; } return s; })();
    return ''+
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+(window.MOV.escapeHtml? window.MOV.escapeHtml(m.t):"")+'">'+
        '<defs><radialGradient id="g'+(seed%99999)+'" cx="50%" cy="40%" r="80%">'+
          '<stop offset="0%" stop-color="'+c.bg1+'"/><stop offset="100%" stop-color="'+c.bg2+'"/>'+
        '</radialGradient></defs>'+
        '<rect width="'+W+'" height="'+H+'" fill="url(#g'+(seed%99999)+')"/>'+
        stars +
        motif(r,c) +
        '<rect x="6" y="6" width="'+(W-12)+'" height="'+(H-12)+'" fill="none" stroke="'+c.a2+'" stroke-width="2" opacity=".5" rx="14"/>'+
      '</svg>';
  };

})();
