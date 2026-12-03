/* The work viewer (11-26, same behavior as option B's): tap or click a piece to watch it big, with sound and controls.
   Previous / next buttons, arrow keys, swipe sideways on a phone, swipe down or Esc or a click outside to close.
   Viewer.open(list, i, from): list = [{clip,title,credit}] (a drawn stand-in when clip is empty), from = the element to refocus.
   12-03: a picked piece also shows its description under the title (none = nothing shown); in edit mode (?edit) the bar gets
   "Edit title + description" (and the logo shown on the Home grid). Saving fires a 'piece-meta' event so the page can update. */
(function(){
'use strict';
const ARROW='<svg width="18" height="12" viewBox="0 0 18 12" aria-hidden="true"><path d="M1 6h15M11 1l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
let V=null,L=[],I=0,from=null,art=null;
function build(){
  V=document.createElement('div');V.className='vw';V.setAttribute('role','dialog');V.setAttribute('aria-modal','true');V.setAttribute('aria-label','Work viewer');V.hidden=true;
  V.innerHTML=`<div class="vw-in"><div class="vw-st"></div><div class="vw-bar"><button class="vw-b vw-p" type="button" aria-label="Previous piece">${ARROW}</button><div class="vw-cap"><b></b><span></span><p class="vw-d"></p></div><small class="vw-n"></small><button class="vw-b vw-n2" type="button" aria-label="Next piece">${ARROW}</button></div></div>
  <button class="vw-x" type="button" aria-label="Close"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"></path></svg></button>`;
  document.body.appendChild(V);
  if(!document.getElementById('vwcss'))document.head.insertAdjacentHTML('beforeend','<style id="vwcss">'+CSS+'</style>');
  V.querySelector('.vw-x').addEventListener('click',close);
  V.addEventListener('click',e=>{if(e.target===V||e.target.classList.contains('vw-in'))close()});
  V.querySelector('.vw-p').addEventListener('click',()=>show(I-1));V.querySelector('.vw-n2').addEventListener('click',()=>show(I+1));
  addEventListener('keydown',e=>{if(V.hidden)return;if(e.target.closest&&e.target.closest('.vw-ed')){if(e.key==='Escape'){e.preventDefault();edClose()}return}if(e.key==='Escape')close();if(e.key==='ArrowLeft')show(I-1);if(e.key==='ArrowRight')show(I+1)});
  let sx=null,sy=0;V.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
  V.addEventListener('touchend',e=>{if(sx==null)return;const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;sx=null;
    if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.4)show(I+(dx<0?1:-1));else if(dy>90&&Math.abs(dy)>Math.abs(dx)*1.4)close()},{passive:true});
}
function stop(){const st=V.querySelector('.vw-st'),v=st.querySelector('video');if(v){v.pause();v.removeAttribute('src');v.load()}if(art&&art.pause)art.pause();art=null;st.innerHTML=''}
function show(i){const n=L.length;I=((i%n)+n)%n;const w=L[I],st=V.querySelector('.vw-st');stop();
  if(w.clip){const v=document.createElement('video'),b=w.base||'../shared/media/clips/';/* 12-02: picked pieces live in curate/media (w.base) */v.src=w.full||b+w.clip+'.mp4';/* full-length version with sound when one exists */v.poster=b+w.clip+'.jpg';v.controls=true;v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');st.appendChild(v);v.muted=false;v.play().catch(()=>{v.muted=true;v.play().catch(()=>{})})}
  else{const c=document.createElement('canvas');st.appendChild(c);art=new Kit.Art(c,[w],{});art.size&&art.size();art.play()}
  V.querySelector('.vw-cap b').textContent=w.clip?w.title:'[Piece]';V.querySelector('.vw-cap span').textContent=w.clip?w.credit:'[Credit]';V.querySelector('.vw-n').textContent=(I+1)+' / '+n;
  const d=descOf(w),dp=V.querySelector('.vw-d');dp.textContent=d;dp.hidden=!d;V.classList.toggle('hasd',!!d);   /* 12-03: no description = nothing shown */
  edClose();edButton(w);
  V.querySelectorAll('.vw-b').forEach(b=>b.hidden=n<2)}
/* 12-03: a piece's description (site row desc.<id>, set on the picks board or here in edit mode) */
const idOf=w=>w.id||(w.clip&&w.base&&/curate\//.test(w.base)?w.clip:'');
function descOf(w){const id=idOf(w);if(!id)return '';if(typeof w.desc==='string')return w.desc;   /* fresh from the picks load, or just edited */
  const b=window.SitePicks&&SitePicks.BY[w.clip];if(b&&typeof b.desc==='string')return b.desc;
  const D=window.SiteEdits&&SiteEdits.D;return (D&&typeof D['desc.'+id]==='string')?D['desc.'+id]:''}
/* edit mode (?edit, shared/editor.js loaded): Title, description and logo of a picked piece, saved for everyone.
   Title goes to the board's names (same as Rename on the board), description and logo to the site rows desc.<id> / logo.<id>. */
const esc=t=>String(t==null?'':t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function edButton(w){let b=V.querySelector('.vw-eb');const id=idOf(w);
  if(!window.SiteEditor||!id){if(b)b.hidden=true;return}
  if(!b){b=document.createElement('button');b.type='button';b.className='vw-eb';b.textContent='Edit title + description';V.querySelector('.vw-cap').after(b);b.addEventListener('click',()=>edOpen(L[I]))}
  b.hidden=false}
function edClose(){const f=V&&V.querySelector('.vw-ed');if(f)f.remove();const b=V&&V.querySelector('.vw-eb');if(b)b.classList.remove('on')}
async function code(){const K='amigo-picks-code';if(localStorage.getItem(K))return localStorage.getItem(K);
  /* no passcode on this device yet: a no-op save through the editor asks for it (same prompt as the rest of edit mode) */
  await window.SiteEditor.save('logo.__check',null);return localStorage.getItem(K)||''}
async function saveName(w,title){const {C,H}=await SiteEdits.cfg(),t=title===w.otitle?'':title;
  const r=await fetch(C.url+'/rest/v1/rpc/save_name',{method:'POST',headers:Object.assign({'Content-Type':'application/json'},H),body:JSON.stringify({code:await code(),p_id:idOf(w),p_title:t,p_client:w.nclient||'',p_by:localStorage.getItem('amigo-picks-who')||''})});
  if(!r.ok)throw new Error((await r.text())||r.status)}
function edOpen(w){if(V.querySelector('.vw-ed')){edClose();return}const id=idOf(w),lg=w.logo||'';
  const opts=window.AmLogo?`<label>Logo on the work grid<select name="l"><option value="">Auto${(k=>k?' ('+AM_LOGOS[k].name+')':' (name in type)')(AmLogo.auto({client:w.credit,title:w.title,id}))}</option>${AmLogo.KEYS.map(([k,n])=>`<option value="${k}"${lg===k?' selected':''}>${esc(n)}</option>`).join('')}<option value="type:client"${lg==='type:client'?' selected':''}>No logo: client name in type</option><option value="type:title"${lg==='type:title'?' selected':''}>No logo: title in type</option></select></label>`:'';
  const f=document.createElement('form');f.className='vw-ed';
  f.innerHTML=`<label>Title<input name="t" maxlength="120" autocomplete="off" value="${esc(w.title)}"></label><label>Description <small>(empty = none shown)</small><textarea name="d" rows="3" maxlength="600">${esc(descOf(w))}</textarea></label>${opts}
    <div class="vw-er"><span class="vw-es" role="status"></span><button type="button" data-x>Cancel</button><button type="submit">Save</button></div>`;
  V.querySelector('.vw-eb').after(f);V.querySelector('.vw-eb').classList.add('on');f.t.focus();
  f.querySelector('[data-x]').onclick=edClose;
  f.onsubmit=async e=>{e.preventDefault();const st=f.querySelector('.vw-es'),t=f.t.value.trim()||w.otitle||w.title,d=f.d.value.trim(),l=f.l?f.l.value:null;st.textContent='Saving…';
    try{if(t!==w.title){await saveName(w,t);w.title=t}
      if(d!==descOf(w)){if(!(await SiteEditor.save('desc.'+id,d||null)))throw new Error('not saved');w.desc=d;const b=window.SitePicks&&SitePicks.BY[w.clip];if(b)b.desc=d}
      if(l!=null&&l!==lg){if(!(await SiteEditor.save('logo.'+id,l||null)))throw new Error('not saved');w.logo=l}
      dispatchEvent(new CustomEvent('piece-meta',{detail:{id,item:w}}));show(I)}
    catch(err){st.textContent='Not saved: '+String(err.message||err).slice(0,80)}}}
const CSS=`.vw-cap{flex-direction:row}.vw-d{flex:1 1 100%;margin:6px 0 0;max-width:64ch;max-height:7.2em;overflow:auto;color:var(--dim);font-size:16px;line-height:1.5;white-space:pre-line}.vw-d[hidden]{display:none}
.vw.hasd .vw-in{width:min(100%,calc((100vh - 270px) * 16 / 9),1400px)}.vw.hasd .vw-bar{align-items:flex-start}.vw.hasd .vw-b{margin-top:2px}
.vw-eb{flex:none;font:500 13px/1 "DM Sans",system-ui,sans-serif;border-radius:99px;border:1px dashed rgba(241,239,235,.5);background:transparent;color:var(--ink);padding:9px 13px;cursor:pointer}.vw-eb:hover,.vw-eb.on{border-style:solid;border-color:#fff}.vw-eb[hidden]{display:none}
.vw-ed{order:5;flex:1 1 100%;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px 16px;margin-top:6px;padding:14px;border:1px solid #333;border-radius:12px;background:#111;font:15px/1.35 "DM Sans",system-ui,sans-serif}
.vw-ed label{display:flex;flex-direction:column;gap:6px;color:#bbb;font-size:13px}.vw-ed label small{color:#777}
.vw-ed input,.vw-ed textarea,.vw-ed select{font:15px/1.4 "DM Sans",system-ui,sans-serif;background:#0b0b0b;color:#eee;border:1px solid #444;border-radius:8px;padding:9px 11px;resize:vertical}
.vw-ed input:focus,.vw-ed textarea:focus,.vw-ed select:focus{outline:2px solid #fff;outline-offset:0}
.vw-er{grid-column:1/-1;display:flex;gap:8px;align-items:center;justify-content:flex-end}.vw-es{margin-right:auto;color:#aaa;font-size:13px}
.vw-er button{font:500 14px/1 "DM Sans",system-ui,sans-serif;border-radius:99px;border:1px solid #555;background:#222;color:#eee;padding:9px 14px;cursor:pointer}.vw-er button[type=submit]{background:#eee;color:#111;border-color:#eee}
.vw:has(.vw-ed) .vw-bar{flex-wrap:wrap}.vw:has(.vw-ed) .vw-in{width:min(100%,calc((100vh - 470px) * 16 / 9),1400px)}
@media(max-width:760px){.vw-eb{order:3;flex:1 1 100%}.vw-d{font-size:15px;max-height:6em}}`;
function open(list,i,el){if(!V)build();L=list;from=el||null;show(i);V.hidden=false;requestAnimationFrame(()=>V.classList.add('on'));document.documentElement.classList.add('vw-lock');V.querySelector('.vw-x').focus({preventScroll:true})}
function close(){if(!V||V.hidden)return;V.classList.remove('on');document.documentElement.classList.remove('vw-lock');setTimeout(()=>{V.hidden=true;stop()},Kit.still?0:300);if(from)from.focus({preventScroll:true})}
window.Viewer={open,close};
})();
