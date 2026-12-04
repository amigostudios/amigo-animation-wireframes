/* 12-02: site edits, made on the site itself (open any page with ?edit; the board links to it).
   Stored in the shared database (table `site`, one row per setting, written through save_site with the team passcode):
     copy.<key>   text for every element marked data-ed="<key>" (same key = same text on every page)
     name.<k>     page name (k = commercials | ui | 3d | internal; packages unlinked since 12-03) for every data-pn="<k>": menus, What we make, Other specialties
     header.<k>   piece id from the picks board, played as the header video (k = home | commercials | ui | 3d | internal)
     how.media.N  piece id shown for How it goes step N (shared by the four specialty pages)
     team         [{name, role, photo, pos, ext}] ; ext = the smaller extended team row; photo is a path or the key of a photo.<id> row (a resized JPEG as a data URL)
   No row = the page as built. The last edits seen are kept on this device, so repeat visits show them at once.
   ?noedits shows the page as built. */
(function () {
  'use strict';
  const Q = new URLSearchParams(location.search);
  if (Q.has('noedits')) return;
  const pub = /github\.io$/.test(location.hostname);
  const CUR = pub ? '/amigo-animation-wireframes/curate/' : '../curate/';
  const bust = '?v=' + Math.floor(Date.now() / 600000);
  const CACHE = 'amigo-site-cache';
  const add = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let D = {};
  try { D = JSON.parse(localStorage.getItem(CACHE) || '{}') || {}; } catch (e) { D = {}; }

  const isG = el => el.matches('h1,h2,h3,.oax');
  /* the text as written, before any letter / word / G treatment */
  function rawOf(el) {
    if (el.dataset.fx === 'letters' || el.dataset.fx === 'name') return el.textContent.replace(/\s+/g, ' ').trim();
    if (el.dataset.g || el.dataset.fx === 'words') return (el.getAttribute('aria-label') || el.textContent).trim();
    return el.textContent.replace(/\s+/g, ' ').trim();
  }
  function setText(el, t) {
    const fx = el.dataset.fx;
    delete el.dataset.g;
    if (fx === 'letters') {
      el.setAttribute('aria-label', t);
      el.innerHTML = [...t].map((c, i) => `<span aria-hidden="true" style="--i:${i}">${esc(c)}</span>`).join('');
    } else if (fx === 'name') {
      el.setAttribute('aria-label', t);
      el.innerHTML = t.split(' ').map(w => `<span class="w" aria-hidden="true">${[...w].map(c => `<span>${esc(c)}</span>`).join('')}</span>`).join(' ');
      el.querySelectorAll('.w>span').forEach((s, i) => { s.style.setProperty('--i', i); s.style.transitionDelay = `calc(${i} * 45ms + .15s)`; });
    } else if (fx === 'words') {
      el.textContent = t; if (window.Kit) Kit.words(el);
    } else {
      el.textContent = t; if (isG(el)) el.removeAttribute('aria-label');
    }
    if (window.Kit && isG(el)) Kit.fixG(el.parentElement);
  }
  const str = v => (typeof v === 'string' && v.trim()) ? v : null;

  function applyText(sel, keyOf) {
    document.querySelectorAll(sel).forEach(el => {
      if (el.isContentEditable) return;
      if (!('orig' in el.dataset)) { el.dataset.orig = rawOf(el); el.dataset.cur = el.dataset.orig; }
      const want = str(D[keyOf(el)]) || el.dataset.orig;
      if (el.dataset.cur !== want) { setText(el, want); el.dataset.cur = want; }
    });
  }
  const clipUrl = (id, ext) => CUR + 'media/' + id + '.' + ext;
  function applyHeaders() {
    /* 12-04: the phone menu's page pictures follow each page's header */
    document.querySelectorAll('img[data-hdr]').forEach(im => { if (!('osrc' in im.dataset)) im.dataset.osrc = im.getAttribute('src'); const id = str(D['header.' + im.dataset.hdr]) || ''; const want = id ? clipUrl(id, 'jpg') : im.dataset.osrc; if (im.getAttribute('src') !== want) im.src = want; });
    document.querySelectorAll('[data-header]').forEach(h => {
      const id = str(D['header.' + h.dataset.header]) || '';
      if ((h.dataset.hcur || '') === id) return;
      h.dataset.hcur = id;
      const still = window.Kit && Kit.still;
      const v = h.querySelector('video.hv');
      if (v) {   // specialty pages: swap the header video
        if (!('osrc' in v.dataset)) { v.dataset.osrc = v.getAttribute('src'); v.dataset.oposter = v.getAttribute('poster') || ''; v.dataset.omt = h.classList.contains('mt') ? 1 : ''; }
        v.src = id ? clipUrl(id, 'mp4') : v.dataset.osrc; v.poster = id ? clipUrl(id, 'jpg') : v.dataset.oposter;
        h.classList.toggle('mt', !id && !!v.dataset.omt);
        if (!still) v.play().catch(() => {});
        return;
      }
      const bg = h.querySelector('.bg');   // home: a video over the header photo
      if (!bg) return;
      let hv = bg.querySelector('video');
      if (!id) { if (hv) hv.remove(); bg.style.backgroundImage = ''; return; }
      if (!hv) { hv = document.createElement('video'); hv.muted = true; hv.loop = true; hv.playsInline = true; hv.autoplay = !still; hv.setAttribute('aria-hidden', 'true');
        hv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover'; bg.appendChild(hv); }
      hv.poster = clipUrl(id, 'jpg'); hv.src = clipUrl(id, 'mp4'); bg.style.backgroundImage = 'none';
      if (!still) hv.play().catch(() => {});
    });
  }
  const mediaOrig = new Map();
  function applyMedia() {
    document.querySelectorAll('[data-media]').forEach(f => {
      if (!mediaOrig.has(f)) mediaOrig.set(f, f.innerHTML);
      const id = str(D[f.dataset.media]) || '';
      if ((f.dataset.mcur || '') === id) return;
      f.dataset.mcur = id;
      f.innerHTML = id ? `<video src="${clipUrl(id, 'mp4')}" poster="${clipUrl(id, 'jpg')}" muted loop playsinline ${window.Kit && Kit.still ? '' : 'autoplay'} preload="metadata" aria-hidden="true"></video>` : mediaOrig.get(f);
      const v = f.querySelector('video'); if (v && !(window.Kit && Kit.still)) v.play().catch(() => {});
    });
  }
  /* 12-03: two rows. #team = the main team (big portraits), #team2row = the extended team (small, brought in as needed).
     One list in the database; a person with ext: true shows in the extended row. #team2 hides when that row is empty. */
  let teamOrig = null;
  function teamFromPage() {
    return (teamOrig || []).flatMap((h, x) => { const box = document.createElement('div'); box.innerHTML = h || '';
      return [...box.querySelectorAll('.who')].map(w => Object.assign({ name: (w.querySelector('strong') || {}).textContent || '', role: (w.querySelector('span') || {}).textContent || '', photo: (w.querySelector('img') || { getAttribute: () => '' }).getAttribute('src') || '' }, x ? { ext: true } : {})); });
  }
  const photoSrc = p => !p ? '' : /^photo\./.test(p) ? (str(D[p]) || '') : p;
  function applyTeam() {
    const box = document.getElementById('team'); if (!box) return;
    const row2 = document.getElementById('team2row'), wrap2 = document.getElementById('team2');
    if (teamOrig == null) teamOrig = [box.innerHTML, row2 ? row2.innerHTML : ''];
    const t = Array.isArray(D.team) ? D.team : null;
    const show2 = () => { if (wrap2) wrap2.hidden = !(row2 && row2.querySelector('.who')) && !document.documentElement.classList.contains('sed'); };
    const sig = t ? JSON.stringify(t.map(m => [m.name, m.role, m.photo, m.pos, !!m.ext, photoSrc(m.photo).length])) : '';
    if ((box.dataset.sig || '') === sig && !box.dataset.force) { show2(); return; }
    box.dataset.sig = sig; delete box.dataset.force;
    if (!t) { box.innerHTML = teamOrig[0]; if (row2) row2.innerHTML = teamOrig[1]; [box, row2].forEach(b => b && b.querySelectorAll('.rv').forEach(e => e.classList.add('in'))); show2(); return; }
    const card = (m, i) => { const src = photoSrc(m.photo);
      return `<div class="who rv in" data-i="${i}"><i class="${src ? 'ph' : ''}">${src ? `<img src="${esc(src)}" alt="${esc(m.name || '')}"${m.pos == null ? '' : ` style="object-position:50% ${+m.pos}%"`}>` : ''}</i><strong data-tm="name">${esc(m.name || '')}</strong><span data-tm="role">${esc(m.role || '')}</span></div>`; };
    box.innerHTML = t.map((m, i) => (m.ext && row2) ? '' : card(m, i)).join('');
    if (row2) row2.innerHTML = t.map((m, i) => m.ext ? card(m, i) : '').join('');
    show2();
  }
  function apply() {
    applyText('[data-ed]', el => 'copy.' + el.dataset.ed);
    applyText('[data-pn]', el => 'name.' + el.dataset.pn);
    const sp = document.querySelector('.shead[data-header]');
    if (sp) { const n = str(D['name.' + sp.dataset.header]); if (n) document.title = n + ' · Amigo Animation'; }
    applyHeaders(); applyMedia(); applyTeam();
  }

  let H = null, C = null;
  const cfg = () => (window.PICKS_CFG ? Promise.resolve() : add(CUR + 'config.js' + bust)).then(() => {
    C = window.PICKS_CFG; if (!C || !C.url) throw new Error('no config');
    H = Object.assign({ apikey: C.key }, /^eyJ/.test(C.key) ? { Authorization: 'Bearer ' + C.key } : {});
  });
  const get = q => fetch(`${C.url}/rest/v1/site?select=k,v&${q}`, { headers: H }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  async function fetchAll() {
    await cfg();
    const rows = await get('k=not.like.photo.*'), d = {};
    rows.forEach(r => d[r.k] = r.v);
    const need = (Array.isArray(d.team) ? d.team : []).map(m => m.photo).filter(p => /^photo\.[a-z0-9_-]+$/.test(p || ''));
    if (need.length) (await get(`k=in.(${need.join(',')})`)).forEach(r => d[r.k] = r.v);
    return d;
  }
  function refresh() {
    return fetchAll().then(d => {
      D = d; try { localStorage.setItem(CACHE, JSON.stringify(D)); } catch (e) { /* full: skip the cache */ }
      apply(); return D;
    });
  }
  const start = () => {
    apply();
    const r = refresh().catch(e => console.warn('site edits', e));
    if (Q.has('edit')) sessionStorage.setItem('amigo-edit', '1');
    if (sessionStorage.getItem('amigo-edit') === '1') r.then(() => add('../shared/editor.js' + bust)).catch(e => console.warn('editor', e));
  };
  window.SiteEdits = { CUR, esc, rawOf, setText, apply, refresh, teamFromPage, photoSrc, str,
    get D() { return D; }, set(k, v) { if (v == null) delete D[k]; else D[k] = v; try { localStorage.setItem(CACHE, JSON.stringify(D)); } catch (e) {} },
    cfg: () => cfg().then(() => ({ C, H })) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
