/* Site header, matched to the amigosd.com rebuild (Header.tsx), same as option B (line.js siteHeader, 11-26):
   cactus logo top left, Work Sans links with a clay underline and a clay "Start a project" pill; a dark bar fades in
   once scrolled; it tucks away scrolling down and comes back on the first scroll up.
   Phones: burger -> full-screen clay menu with the four specialties as pictures.
   A keeps its in-page .top bar as a spacer (its contents hide once this header is in). */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const spec=!!document.getElementById('page'),full=new URLSearchParams(location.search).get('v')==='full'?'?v=full':'';
const home=spec?'../main/index.html'+full:'',h=k=>home+'#'+k;
const TEAM='../team/index.html';/* 12-03: the team has its own page (the key stays nav.about so saved edits keep working) */
/* 12-03: names match the Dropbox folders; Internal replaces Packages (12-04: shown as Corporate, the folder stays internal/) (same picture until it has its own) */
const HD=window.AM_HEADERS||{};   /* 12-04: each picture is that page's header (shared/data.js); edits.js swaps in a header chosen in edit mode */
const DOORS=[['commercials','Commercials, Ads & Docs',HD.commercials||'airport'],['ui','UI & Explainers',HD.ui||'zebra_scheduling'],['3d','3D & VFX',HD['3d']||'jiffy_hook'],['internal','Corporate',HD.internal||'zebra_inventory']];
function build(){
  if($('.nh'))return;
  const hd=document.createElement('header');hd.className='nh';
  hd.innerHTML=`<a class="nh-logo" href="${spec?home:'#top'}" aria-label="Amigo Animation, home"><img src="../shared/media/amigo-logo.png" alt="" width="89" height="86"></a>
    <nav aria-label="Main"><ul class="nh-nav">${[['Work','work'],['What we make','doors'],['Team','about']].map(([t,k])=>`<li><a class="nt" href="${k==='about'?TEAM:h(k)}" data-ed="nav.${k}">${t}</a></li>`).join('')}<li><a class="nh-cta" href="${h('start')}" data-ed="nav.start">Start a project</a></li></ul></nav>
    <button class="nh-burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="nh-menu"><span></span></button>`;
  const mm=document.createElement('div');mm.className='nh-menu';mm.id='nh-menu';mm.setAttribute('role','dialog');mm.setAttribute('aria-modal','true');mm.setAttribute('aria-label','Menu');mm.setAttribute('aria-hidden','true');
  mm.innerHTML=`<button class="nh-x" type="button" aria-label="Close menu"><span></span></button><nav aria-label="Menu">
    <a class="m-link" style="--i:0" href="${h('work')}" data-ed="nav.work">Work</a><a class="m-link" style="--i:1" href="${h('doors')}" data-ed="nav.doors">What we make</a>
    <ul class="m-work">${DOORS.map(([k,n,t],i)=>`<li style="--i:${2+i*.5}"><a href="../${k}/index.html${full}"><img src="../shared/media/clips/${t}.jpg" data-hdr="${k}" alt="" width="440" height="248" loading="lazy"><span data-pn="${k}">${n}</span></a></li>`).join('')}</ul>
    <a class="m-link" style="--i:4.5" href="${TEAM}" data-ed="nav.about">Team</a></nav>
    <div class="m-foot" style="--i:5.5"><a class="m-cta" href="${h('start')}" data-ed="nav.start">Start a project</a><p><span data-ed="contact.phone">[Phone]</span><a href="mailto:hello@amigosd.com" data-ed="contact.email">hello@amigosd.com</a></p></div>`;
  document.body.prepend(mm);document.body.prepend(hd);document.documentElement.classList.add('has-nh');
  const burger=$('.nh-burger',hd),x=$('.nh-x',mm);
  const set=on=>{mm.classList.toggle('open',on);mm.setAttribute('aria-hidden',!on);burger.setAttribute('aria-expanded',on);document.documentElement.classList.toggle('vw-lock',on);(on?x:burger).focus({preventScroll:true})};
  burger.addEventListener('click',()=>set(true));x.addEventListener('click',()=>set(false));
  $$('a',mm).forEach(a=>a.addEventListener('click',()=>set(false)));
  addEventListener('keydown',e=>{if(e.key==='Escape'&&mm.classList.contains('open'))set(false)});
  let last=scrollY,raf=0;
  const read=()=>{raf=0;const y=scrollY;hd.classList.toggle('scrolled',y>24);if(y<160)hd.classList.remove('away');else if(y>last+6)hd.classList.add('away');else if(y<last-6)hd.classList.remove('away');last=y};
  read();addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(read)},{passive:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();
})();
