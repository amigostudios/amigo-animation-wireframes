/* 12-02: edit mode for the site (loaded by edits.js when a page is opened with ?edit; stays on while you move between pages, Done turns it off).
   Click any outlined text to change it (Enter or click away saves, Esc cancels, empty = back to the original).
   Header video and How it goes pictures: pick any piece from the portfolio picks board. Team: photo, name, role, order, main or extended team, add, remove.
   Saves to the shared database with the team passcode (the same one as the picks board, remembered on this device). */
(function () {
  'use strict';
  const E = window.SiteEdits; if (!E || window.SiteEditor) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = E.esc, CODE = 'amigo-picks-code', who = () => localStorage.getItem('amigo-picks-who') || '';
  const PAGE = { home: 'Home', commercials: 'Commercials, Ads & Docs', ui: 'UI & Explainers', '3d': '3D & VFX', internal: 'Corporate', packages: 'Packages' };

  const css = `
html.sed [data-ed],html.sed [data-pn],html.sed [data-tm]{outline:1.5px dashed rgba(255,255,255,.45);outline-offset:3px;cursor:text;border-radius:2px}
html.sed [data-ed]:hover,html.sed [data-pn]:hover,html.sed [data-tm]:hover{outline-style:solid;outline-color:#fff}
html.sed .lead p[data-ed]{clip-path:none!important}   /* 12-04: the tagline's wipe-in clip also hid its dashed outline, so it looked uneditable */
html.sed [contenteditable]{outline:2px solid #fff!important;background:rgba(0,0,0,.55);color:#fff;-webkit-user-select:text;user-select:text}
html.sed .rv{opacity:1!important;transform:none!important}
html.sed .nh.away{transform:none!important}
.sedbar{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483000;display:flex;align-items:center;gap:12px;padding:8px 8px 8px 18px;border-radius:99px;background:#111;color:#eee;border:1px solid #444;box-shadow:0 8px 30px rgba(0,0,0,.5);font:500 14px/1.2 "DM Sans",system-ui,sans-serif;max-width:calc(100vw - 20px)}
.sedbar b{font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:12px}
.sedbar .st{color:#aaa;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sedbar .st.err{color:#fff;text-decoration:underline}
.sedbar button,.sedbtn{font:500 14px/1 "DM Sans",system-ui,sans-serif;border-radius:99px;border:1px solid #555;background:#222;color:#eee;padding:9px 14px;cursor:pointer;white-space:nowrap}
.sedbar button.done{background:#eee;color:#111;border-color:#eee}
.sedbtn:hover,.sedbar button:hover{border-color:#fff}
.sedhd{position:absolute;right:max(16px,env(safe-area-inset-right));bottom:clamp(90px,10vw,150px);z-index:50}
.sedmd{position:absolute;left:10px;top:10px;z-index:5;padding:7px 11px;font-size:13px}
.sedtm{display:flex;gap:4px;flex-wrap:wrap;margin-top:8px}.sedtm .sedbtn{padding:6px 10px;font-size:13px}
.sedadd{display:grid;place-items:center;aspect-ratio:4/5;border:1.5px dashed #666;color:#bbb;background:transparent;font:500 15px "DM Sans",system-ui,sans-serif;cursor:pointer;border-radius:0}
.sedadd:hover{border-color:#fff;color:#fff}
.sedpk{position:fixed;inset:0;z-index:2147483100;background:rgba(0,0,0,.78);display:flex;align-items:center;justify-content:center;padding:16px}
.sedpk>div{background:#151515;border:1px solid #333;border-radius:16px;width:min(1100px,100%);max-height:100%;display:flex;flex-direction:column;color:#eee;font:15px/1.35 "DM Sans",system-ui,sans-serif}
.sedpk header{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:16px;border-bottom:1px solid #2a2a2a}
.sedpk header h3{margin:0 auto 0 0;font:700 15px/1 "DM Sans",system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase}
.sedpk input[type=search]{flex:1 1 200px;min-width:0;background:#0d0d0d;border:1px solid #444;border-radius:99px;color:#eee;padding:9px 14px;font:inherit}
.sedpk .sedgr{overflow:auto;padding:16px;display:grid;grid-auto-rows:max-content;align-content:start;flex:1 1 auto;min-height:0;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:14px}
.sedpk .sedgr button{all:unset;cursor:pointer;display:block;border-radius:10px;overflow:hidden;background:#1d1d1d;border:1px solid #2c2c2c}
.sedpk .sedgr button:hover,.sedpk .sedgr button:focus-visible{border-color:#fff}
.sedpk .sedgr button.on{border-color:#fff;box-shadow:0 0 0 2px #fff}
.sedpk .sedth{display:block;aspect-ratio:16/9;background:#000;position:relative}.sedpk .sedth img,.sedpk .sedth video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.sedpk .sedgr span.sedt{display:block;padding:8px 10px 10px;font-size:13px;color:#ccc}.sedpk .sedgr span.sedt b{display:block;color:#fff;font-weight:500;font-size:14px}
.sedpk .sedy{position:absolute;left:6px;top:6px;background:#fff;color:#000;font:700 10px/1 "DM Sans",system-ui,sans-serif;padding:4px 6px;border-radius:4px;letter-spacing:.06em}
.sedpk .empty{padding:30px;color:#999}
@media(max-width:600px){.sedbar{gap:8px;padding-left:14px}.sedbar .st{display:none}.sedpk .sedgr{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}`;
  document.head.insertAdjacentHTML('beforeend', `<style id="sedcss">${css}</style>`);
  document.documentElement.classList.add('sed');

  /* ---- saving ---- */
  let api = null;
  const rpc = async (fn, body) => {
    const { C, H } = api || (api = await E.cfg());
    const r = await fetch(`${C.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, H), body: JSON.stringify(body) });
    if (!r.ok) { const t = await r.text(); throw new Error(t || r.status); }
    const t = await r.text(); return t ? JSON.parse(t) : null;
  };
  async function ask() {
    for (;;) {
      const c = prompt('Team passcode for saving (the same one as the picks board). Saved on this device.');
      if (c == null) throw new Error('No passcode');
      if (await rpc('check_code', { code: c }).catch(() => false) === true) { localStorage.setItem(CODE, c); return; }
      alert('That passcode did not work.');
    }
  }
  let busy = 0;
  async function save(k, v) {
    busy++; status('Saving…');
    try {
      if (!localStorage.getItem(CODE)) await ask();
      const body = () => ({ code: localStorage.getItem(CODE), p_k: k, p_v: v == null ? null : v, p_by: who() });
      try { await rpc('save_site', body()); }
      catch (e) { if (!/passcode/i.test(e.message)) throw e; localStorage.removeItem(CODE); await ask(); await rpc('save_site', body()); }
      E.set(k, v); busy--; if (!busy) status('Saved. Everyone sees it on their next visit.');
      return true;
    } catch (e) { busy--; status('Not saved: ' + (/passcode/i.test(e.message) ? 'no passcode' : e.message.slice(0, 80)), true); return false; }
  }

  /* ---- bar ---- */
  const bar = document.createElement('div'); bar.className = 'sedbar'; bar.setAttribute('role', 'status');
  bar.innerHTML = `<b>Editing</b><span class="st">Click any outlined text to change it</span><button class="done" type="button">Done</button>`;
  document.body.appendChild(bar);
  const st = $('.st', bar);
  function status(t, err) { st.textContent = t; st.classList.toggle('err', !!err); }
  $('.done', bar).onclick = () => { sessionStorage.removeItem('amigo-edit'); const u = new URL(location.href); u.searchParams.delete('edit'); location.href = u.toString(); };

  /* ---- text ---- */
  const keyOf = el => el.dataset.ed ? 'copy.' + el.dataset.ed : el.dataset.pn ? 'name.' + el.dataset.pn : null;
  function begin(el) {
    if (el.isContentEditable) return;
    const raw = el.dataset.tm ? el.textContent : (el.dataset.cur || E.rawOf(el));
    el.dataset.before = raw;
    el.textContent = raw;
    try { el.contentEditable = 'plaintext-only'; } catch (e) { el.contentEditable = 'true'; }
    if (!el.isContentEditable) el.contentEditable = 'true';
    el.focus();
    const r = document.createRange(); r.selectNodeContents(el); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    status(el.dataset.tm ? 'Team: Enter saves, Esc cancels' : 'Enter saves, Esc cancels. Empty puts the original back.');
    el.addEventListener('keydown', key); el.addEventListener('blur', end, { once: true });
  }
  function key(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.currentTarget.blur(); }
    if (e.key === 'Escape') { e.preventDefault(); e.currentTarget.dataset.cancel = 1; e.currentTarget.blur(); }
  }
  async function end(e) {
    const el = e.currentTarget; el.removeEventListener('keydown', key); el.removeAttribute('contenteditable');
    const before = el.dataset.before, cancel = el.dataset.cancel; delete el.dataset.cancel; delete el.dataset.before;
    const text = el.textContent.replace(/\s+/g, ' ').trim();
    if (el.dataset.tm) {
      const i = +el.closest('.who').dataset.i, f = el.dataset.tm;
      if (cancel || text === before.trim()) { el.textContent = before; return; }
      const t = team(); t[i][f] = text; await saveTeam(t); return;
    }
    if (cancel || text === before) { E.setText(el, before); return; }
    const k = keyOf(el), v = !text || text === el.dataset.orig ? null : text;
    el.dataset.cur = '\u0000';   // force a redraw of every element with this key
    E.set(k, v); E.apply();
    await save(k, v);
  }
  document.addEventListener('click', e => {
    if (e.target.closest('.sedbar,.sedpk,.sedbtn,.sedadd')) return;
    const el = e.target.closest('[data-ed],[data-pn],[data-tm]');
    if (!el) return;
    e.preventDefault(); e.stopPropagation();
    begin(el);
  }, true);

  /* ---- piece picker (header videos, How it goes pictures) ---- */
  let cat = null, yes = new Set();
  async function catalog() {
    if (cat) return cat;
    await new Promise((ok, no) => { const s = document.createElement('script'); s.src = E.CUR + 'catalog.js?v=' + Math.floor(Date.now() / 600000); s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    cat = window.CATALOG || [];
    try { const { C, H } = api || (api = await E.cfg()); const r = await fetch(`${C.url}/rest/v1/picks?select=id&v=eq.yes`, { headers: H }); (await r.json()).forEach(p => yes.add(p.id)); } catch (e) { /* no Yes marks */ }
    return cat;
  }
  async function pick(title, k) {
    const all = await catalog(), curId = E.str(E.D[k]) || '';
    const wrap = document.createElement('div'); wrap.className = 'sedpk';
    wrap.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h3>${esc(title)}</h3><input type="search" placeholder="Search title or client" aria-label="Search pieces"><button class="sedbtn" data-a="orig">Use original</button><button class="sedbtn" data-a="x" aria-label="Close">Close</button></header><div class="sedgr"></div></div>`;
    document.body.appendChild(wrap); document.documentElement.style.overflow = 'hidden';
    const gr = $('.sedgr', wrap), q = $('input', wrap);
    const close = () => { wrap.remove(); document.documentElement.style.overflow = ''; removeEventListener('keydown', onk); };
    const onk = e => { if (e.key === 'Escape') close(); }; addEventListener('keydown', onk);
    wrap.addEventListener('click', e => { if (e.target === wrap) close(); });
    const draw = () => {
      const t = q.value.trim().toLowerCase();
      const list = all.slice().filter(c => !t || (c.title + ' ' + c.client).toLowerCase().includes(t)).sort((a, b) => (yes.has(b.id) - yes.has(a.id)));
      gr.innerHTML = list.length ? list.map(c => `<button type="button" data-id="${esc(c.id)}" class="${c.id === curId ? 'on' : ''}"><span class="sedth"><img loading="lazy" src="${E.CUR}media/${esc(c.id)}.jpg" alt="">${yes.has(c.id) ? '<i class="sedy">YES</i>' : ''}</span><span class="sedt"><b>${esc(c.title)}</b>${esc(c.client)} · ${c.owner === 'james' ? 'James' : 'Austin'}</span></button>`).join('') : '<p class="empty">Nothing matches.</p>';
      $$('button', gr).forEach(b => {
        if (matchMedia('(hover:hover)').matches) {
          b.addEventListener('pointerenter', () => { const th = $('.sedth', b); if (!$('video', th)) th.insertAdjacentHTML('beforeend', `<video src="${E.CUR}media/${b.dataset.id}.mp4" muted loop playsinline autoplay></video>`); });
          b.addEventListener('pointerleave', () => { const v = $('.sedth video', b); if (v) v.remove(); });
        }
        b.onclick = async () => { close(); E.set(k, b.dataset.id); E.apply(); await save(k, b.dataset.id); };
      });
    };
    q.oninput = draw; draw(); q.focus({ preventScroll: true });
    $('[data-a=x]', wrap).onclick = close;
    $('[data-a=orig]', wrap).onclick = async () => { close(); E.set(k, null); E.apply(); await save(k, null); };
  }
  $$('[data-header]').forEach(h => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sedbtn sedhd'; b.textContent = 'Header video';
    b.onclick = e => { e.stopPropagation(); pick(`${PAGE[h.dataset.header] || ''} header video`, 'header.' + h.dataset.header); };
    h.appendChild(b);
  });
  $$('[data-media]').forEach((f, i) => {
    f.style.position = f.style.position || 'relative';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sedbtn sedmd'; b.textContent = 'Change';
    b.onclick = e => { e.stopPropagation(); pick(`How it goes, step ${f.dataset.media.split('.').pop()} (all four pages)`, f.dataset.media); };
    f.appendChild(b);
  });

  /* ---- team ---- */
  const team = () => JSON.parse(JSON.stringify(Array.isArray(E.D.team) ? E.D.team : E.teamFromPage()));
  async function saveTeam(t) { E.set('team', t); E.apply(); decorate(); await save('team', t); }
  function resize(file) {
    return new Promise((ok, no) => {
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => { const m = 900, s = Math.min(1, m / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .84)); };
      img.onerror = () => { URL.revokeObjectURL(u); no(new Error('Could not read that image')); };
      img.src = u;
    });
  }
  function decorate() {
    const box = $('#team'); if (!box) return;
    const w2 = $('#team2'); if (w2) w2.hidden = false;   // edit mode: the extended row shows even when empty
    const t0 = team(), same = (j, i) => j >= 0 && j < t0.length && !!t0[j].ext === !!t0[i].ext;
    const near = (i, d) => { let j = i + d; while (j >= 0 && j < t0.length && !same(j, i)) j += d; return same(j, i) ? j : -1; };
    /* 12-03: the main team sits in #team, the extended team (ext: true) in #team2row; one list, one order */
    $$('#team .who, #team2row .who').forEach((w, k) => {
      const i = w.dataset.i != null && w.dataset.i !== '' ? +w.dataset.i : k; w.dataset.i = i;
      if (!$('[data-tm]', w)) { const s = $('strong', w), r = $('span', w); if (s) s.dataset.tm = 'name'; if (r) r.dataset.tm = 'role'; }
      if ($('.sedtm', w)) return;
      const ext = !!(t0[i] && t0[i].ext);
      w.insertAdjacentHTML('beforeend', `<div class="sedtm"><button type="button" class="sedbtn" data-a="photo">Photo</button><button type="button" class="sedbtn" data-a="up" aria-label="Move earlier"${near(i, -1) < 0 ? ' disabled' : ''}>←</button><button type="button" class="sedbtn" data-a="down" aria-label="Move later"${near(i, 1) < 0 ? ' disabled' : ''}>→</button><button type="button" class="sedbtn" data-a="pos" aria-label="Move the photo framing">Frame</button><button type="button" class="sedbtn" data-a="tier" title="${ext ? 'Show with the main team' : 'Show in the smaller extended team row'}">${ext ? 'Main team' : 'Extended'}</button><button type="button" class="sedbtn" data-a="rm">Remove</button></div>`);
      $$('.sedtm button', w).forEach(b => b.onclick = async e => {
        e.stopPropagation(); const t = team(), a = b.dataset.a;
        if (a === 'up' || a === 'down') { const j = near(i, a === 'up' ? -1 : 1); if (j < 0) return; [t[j], t[i]] = [t[i], t[j]]; return saveTeam(t); }
        if (a === 'tier') { if (t[i].ext) delete t[i].ext; else t[i].ext = true; status(`${t[i].name || 'Moved'}: ${t[i].ext ? 'extended' : 'main'} team`); return saveTeam(t); }
        if (a === 'rm') { if (!confirm(`Remove ${t[i].name || 'this person'} from the team?`)) return; t.splice(i, 1); return saveTeam(t); }
        if (a === 'pos') { const P = [0, 25, 50, 75, 100], p = t[i].pos == null ? 49 : t[i].pos; t[i].pos = P[(P.findIndex(x => x > p) + 5) % 5]; status(`Photo framing: ${['top', 'upper', 'middle', 'lower', 'bottom'][P.indexOf(t[i].pos)]}`); return saveTeam(t); }
        if (a === 'photo') {
          const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
          inp.onchange = async () => {
            const f = inp.files[0]; if (!f) return;
            try {
              status('Preparing photo…'); const url = await resize(f), pk = 'photo.' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
              if (!(await save(pk, url))) return;
              const t2 = team(); t2[i].photo = pk; await saveTeam(t2);
            } catch (err) { status('Not saved: ' + err.message, true); }
          };
          inp.click();
        }
      });
    });
    if (!$('.sedadd', box)) {
      const add = document.createElement('button'); add.type = 'button'; add.className = 'sedadd'; add.textContent = '+ Add person';
      add.onclick = async () => { const t = team(); t.push({ name: 'New person', role: '[Role]', photo: '' }); await saveTeam(t); };
      box.appendChild(add);
    } else box.appendChild($('.sedadd', box));
  }
  decorate();
  /* the team can be redrawn by a fresh load from the database: put the controls back */
  [$('#team'), $('#team2row')].forEach(tb => { if (tb) new MutationObserver(() => { if ($$('.who', tb).some(w => !$('.sedtm', w)) || !$('.sedadd', $('#team'))) decorate(); }).observe(tb, { childList: true }); });
  status(location.pathname.includes('/team/') ? 'Click any outlined text to change it. Team controls are under each person.' : 'Click any outlined text to change it.');
  window.SiteEditor = { save };
})();
