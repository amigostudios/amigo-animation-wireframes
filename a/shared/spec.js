/* Specialty page template. Since 11-26 it carries option B's content: full-bleed header video (placeholder for all four),
   name + intro, What you get, Work, How it goes (illustrated with Hook to Wormhole), the other specialties as buttons, and the closing line.
   ?v=full adds the signature section (different on each page) before a small work grid. Each page passes its own copy, art and signature markup. */
(function(){
'use strict';
/* 12-03 (partner feedback): names match the Dropbox folders, plus Ads on commercials. Internal replaces Packages
   (packages/ stays on disk, unlinked; its picks stay in the DB). Keys are unchanged so edit-mode keys keep working. */
const ALL=[{k:'commercials',n:'Commercials, Docs & Ads',i:'k-arch'},{k:'ui',n:'UI & Explainers',i:'k-cap'},{k:'3d',n:'3D & VFX',i:'k-disc'},{k:'internal',n:'Corporate',i:'k-h1'}];
const play='<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M5 2l12 8-12 8z"></path></svg>';
/* Simple V1 (Austin, 11-25: simpler is good for V1): no signature section, one big showcase of work instead.
   Layout idea from jamesprola.com: two large pieces, then rows of three, title and credit under each, click to watch.
   Everything shown is a placeholder: the real excerpts already picked plus drawn stand-ins. */
/* Simple is the default since 11-25 (Austin approved). ?v=full brings back the signature sections. */
const SIMPLE=new URLSearchParams(location.search).get('v')!=='full',Q=SIMPLE?'':'?v=full';
/* empty slots are plain placeholders, not drawn art (Austin, 11-30) */
const FILL=Array.from({length:8},()=>({ph:1}));
const tile=(w,i)=>w.ph?`<div class="tile ph${i<2?' big':''} rv" style="--d:${i%3}" aria-hidden="true"><span class="th"><span class="phl">[Piece]</span></span><span class="cap"><b>[Piece]</b><span>[Credit]</span></span></div>`:`<button type="button" class="tile${i<2?' big':''} rv" style="--d:${i%3}" data-i="${i}" aria-label="Watch ${w.clip?w.title+(w.credit?', '+w.credit:''):'this piece'}"><span class="th"><canvas role="img" aria-label="${w.clip?'Excerpt':'Drawn stand-in for a piece of work'}"></canvas><span class="pl">${play}</span></span><span class="cap"><b>${w.clip?w.title:'[Piece]'}</b><span>${w.clip?w.credit:'[Credit]'}</span></span></button>`;
const piece=w=>`<a class="piece" href="#w-h"><span class="sh"><canvas role="img" aria-label="Drawn stand-in for a piece of work"></canvas></span><span class="lab">${w.clip?w.title+' · '+w.credit:'[Piece] · [Credit]'}</span></a>`;
function build(cfg){
  /* packages/ is unlinked since 12-03 but still builds (its own name, the four others as Other specialties) */
  const me=ALL.find(a=>a.k===cfg.key)||{k:cfg.key,n:{packages:'Packages'}[cfg.key]||cfg.title},others=ALL.filter(a=>a.k!==cfg.key);
  document.title=me.n+' · Amigo Animation';
  /* 12-01 (Austin): every piece on the specialty pages is a plain placeholder, no video, until the work is picked */
  const show=SIMPLE?FILL:[];
  const ARR='<b class="ar" aria-hidden="true"><svg width="16" height="12" viewBox="0 0 18 12"><path d="M1 6h15M11 1l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"></path></svg></b>';
  const SEE={commercials:'See work',ui:'See work','3d':'See work',internal:'See work'};   /* 12-04 (Austin): the heading above names it */
  /* How it goes, illustrated with one real job (Hook to Wormhole, JiffyLearning): still wireframe, storyboard panel, final render. Same as option B. */
  const wire=(()=>{const W=320,H=180,cx=172,cy=86;let r='';for(let i=0;i<7;i++){const k=Math.pow(.66,i);r+=`<rect x="${(cx-150*k).toFixed(1)}" y="${(cy-84*k).toFixed(1)}" width="${(300*k).toFixed(1)}" height="${(168*k).toFixed(1)}" rx="${(26*k).toFixed(1)}"/>`}
    const rays=[[0,0],[W,0],[0,H],[W,H],[W/2,0],[0,H*.55]].map(([x,y])=>`<path d="M${x} ${y}L${cx} ${cy}"/>`).join('');return`<svg class="wire" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${rays}${r}</svg>`})();
  const PV=[wire,'<img src="../shared/media/process/board.jpg" alt="Storyboard panel: the wormhole" loading="lazy">','<video src="../shared/media/process/final.mp4" poster="../shared/media/process/final.jpg" muted loop playsinline preload="metadata" aria-label="Final render: the wormhole"></video>'];
  const HC=(window.AM_HEADERS||{})[cfg.key]||'meta_bg';   /* 12-04: the page's own default header clip (shared/data.js) */
  document.getElementById('page').innerHTML=`
<header class="shead${HC==='meta_bg'?' mt':''}" id="top" data-header="${cfg.key}"><video class="hv" src="../shared/media/clips/${HC}.mp4" poster="../shared/media/clips/${HC}.jpg" muted loop playsinline autoplay preload="metadata" aria-hidden="true"></video>
  <div class="top pad"><a class="logo" href="../main/index.html${Q}" aria-label="Amigo Animation home" data-logo="58"></a>
  <nav class="main" aria-label="Main"><a href="../main/index.html${Q}#work">Work</a><a href="../main/index.html${Q}#doors" aria-current="page">What we make</a><a href="../team/index.html">Team</a><a class="go" href="../main/index.html${Q}#start">Start a project</a></nav></div>
  <div class="intro pad" id="intro"><h1 id="name" data-ed="title.${cfg.key}" data-fx="name">${cfg.title}</h1><p class="two" data-ed="one.${cfg.key}">[What we do and who it's for]</p></div>
  <svg class="tear b" data-tear="6" aria-hidden="true"></svg><div class="grainy" aria-hidden="true"></div></header>
<main>
${SIMPLE?`<section aria-labelledby="w-h"><div class="head pad"><h2 id="w-h" class="rv" data-ed="work.h">Work</h2><span class="rv" style="--d:1" data-ed="work.note.${cfg.key}">Placeholders until the pieces are picked</span></div>
  <div class="show pad" id="show">${show.map(tile).join('')}</div></section>`:`<section aria-labelledby="s-h"><div class="head pad"><h2 id="s-h" class="rv">${cfg.sigTitle}</h2><span class="rv" style="--d:1">${cfg.sigNote}</span></div>
  <div class="sig" id="sig">${cfg.sig}<div class="grainy" aria-hidden="true"></div></div></section>
<section aria-labelledby="w-h"><div class="head pad"><h2 id="w-h" class="rv">Work</h2><span class="rv" style="--d:1">${cfg.workNote||'Drawn stand-ins until the pieces are picked'}</span></div>
  <div class="grid6" id="grid">${cfg.work.map(piece).join('')}</div></section>`}
<section aria-labelledby="h-h"><div class="head pad"><h2 id="h-h" class="rv" data-ed="how.h">How it goes</h2><span class="rv" style="--d:1" data-ed="how.note">Shown with one real job, Hook to Wormhole for JiffyLearning</span></div>
  <div class="c3 how">${['Concept','Storyboard and style frames','Animation and delivery'].map((s,i)=>`<div class="rv" style="--d:${i*2}"><figure class="pv pv${i}" data-media="how.media.${i+1}">${PV[i]}</figure><span class="n">0${i+1}</span><strong data-ed="how.s${i+1}">${s}</strong><p data-ed="how.l${i+1}">[One line]</p></div>`).join('')}</div></section>
<section aria-labelledby="o-h"><div class="head pad"><h2 id="o-h" class="rv" data-ed="other.h">Other specialties</h2></div>
<nav class="other" aria-labelledby="o-h">${others.map((o,i)=>`<a class="rv" style="--d:${i}" href="../${o.k}/index.html${Q}"><span class="icw" data-ic="${o.k}" data-s="64"></span><span><strong data-pn="${o.k}">${o.n}</strong><small data-ed="line.${o.k}">[One line]</small></span><em class="pillgo"><span data-ed="see.${o.k}">${SEE[o.k]}</span>${ARR}</em></a>`).join('')}</nav></section>
<section class="cta pad"><h2 id="cta-h" data-ed="cta.h" data-fx="words">Have one of these in mind?</h2><a class="btn rv" href="../main/index.html${Q}#start"><span data-ed="btn.start">Start a project</span> <svg width="20" height="12" viewBox="0 0 20 12" aria-hidden="true"><path d="M1 6h17M13 1l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path></svg></a></section>
</main>
<footer class="pad"><span data-ed="footer">Amigo Productions, Oceanside CA</span></footer>`;
  const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],still=Kit.still;
  Kit.mountLogos();Kit.grain();Kit.tears();
  /* name rises letter by letter, like ANIMATION on the main page */
  const nm=$('#name');nm.setAttribute('aria-label',cfg.title);nm.classList.toggle('long',Math.max(...cfg.title.split(' ').map(w=>w.length))>10);nm.innerHTML=cfg.title.split(' ').map(w=>`<span class="w" aria-hidden="true">${[...w].map(c=>`<span>${c}</span>`).join('')}</span>`).join(' ');
  $$('#name .w>span').forEach((s,i)=>s.style.setProperty('--i',i));nm.querySelectorAll('.w>span').forEach(s=>s.style.transitionDelay=`calc(${s.style.getPropertyValue('--i')} * 45ms + .15s)`);
  (document.fonts?document.fonts.ready:Promise.resolve()).then(()=>setTimeout(()=>{nm.classList.add('in');document.body.classList.add('go')},150));
  /* header video: the Meta x Oakley UI sizzle (UI pop-ups), 10.4-17.4 s looped with a crossfade, for all four (12-01, Austin; chords lesson and wormhole were tried first); it drifts slower than the page */
  const hv=$('.hv'),hd=$('.shead');if(still)hv.pause();else hv.play().catch(()=>{});
  if(!still)addEventListener('scroll',()=>requestAnimationFrame(()=>{const y=scrollY;if(y<hd.offsetHeight+80)hv.style.transform=`translate3d(0,${(y*.3).toFixed(1)}px,0)`}),{passive:true});
  /* the process render plays only while it is on screen */
  const fv=$('.pv2 video');if(fv&&'IntersectionObserver' in window)new IntersectionObserver(e=>e.forEach(x=>x.isIntersecting&&!still?fv.play().catch(()=>{}):fv.pause())).observe(fv);
  /* work grid (?v=full): still until touched, then it plays. On a phone each plays while it is on screen. */
  $$('#grid .piece').forEach((el,i)=>{const a=Kit.media(el.querySelector('canvas'),cfg.work[i],{offset:1.2+i*.9});el.classList.add('open');
    if(Kit.touchy)a.play();else{el.addEventListener('pointerenter',()=>a.play());el.addEventListener('pointerleave',()=>a.pause());el.addEventListener('focus',()=>a.play());el.addEventListener('blur',()=>a.pause())}});
  /* showcase: tiles play on hover (on a phone, while on screen); a click opens the viewer (sound, previous / next, swipe, Esc) */
  const wireShow=items=>{const real=items.filter(w=>!w.ph);$$('#show button.tile').forEach((el,i)=>{const w=real[i],a=Kit.media(el.querySelector('canvas'),w,{offset:1.2+i*.9,base:w.base});
      if(Kit.touchy)a.play();else{el.addEventListener('pointerenter',()=>a.play());el.addEventListener('pointerleave',()=>a.pause());el.addEventListener('focus',()=>a.play());el.addEventListener('blur',()=>a.pause())}
      el.addEventListener('click',()=>Viewer.open(real,i,el))})};
  if(SIMPLE)wireShow(show);
  /* 12-02: the showcase fills live from the portfolio picks board (curate/), in the Curated order. No picks (or offline): placeholders stay.
     Internal has its own page since 12-03; Packages has no picks column (unlinked). ?nopicks shows the placeholders. */
  const PK={commercials:'comm',ui:'ui','3d':'3d',internal:'internal'}[cfg.key];
  if(SIMPLE&&PK&&window.SitePicks)SitePicks.get(PK).then(list=>{if(!list.length)return;const box=$('#show');box.innerHTML=list.map(tile).join('');box.classList.add('picked');{const nt=document.querySelector('[data-ed="work.note.'+cfg.key+'"]');if(nt&&/^Placeholders until/.test(nt.textContent.trim()))nt.style.display="none"}   /* 12-04: the placeholder note goes once real picks are in (an edited note stays) */
    wireShow(list);Kit.reveals()});
  /* other specialties: option B's line icons (shared/icons.js) draw on one after another, then loop */
  if(window.AmIcons){AmIcons.mount($('.other'));$$('.other a').forEach((a,i)=>Kit.once(a,e=>setTimeout(()=>e.classList.add('in'),i*140),.4))}
  Kit.words($('#cta-h'));Kit.fixG();Kit.once($('#cta-h'),e=>e.classList.add('in'),.5);
  Kit.reveals();
  return{$,$$,simple:SIMPLE};
}
window.Spec={build};
})();
