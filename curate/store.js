/* Picks store shared by the board, the Curated page and (later) the site pages.
   state = { picks: { <id>: { v:'yes'|'maybe'|'no', pages:['home','comm','ui','3d','internal' (any number)], by, at } },
             order: { <page or 'home'>: [ids] }, names: { <id>: { title, client, by, at } } }  (names override the catalog)
             meta: { 'logo.<id>': key, 'desc.<id>': text }  (12-03: rows of the site table, shared with the site's edit mode)
   Backend: local (this browser only) until window.PICKS_CFG names a shared one. */
(function () {
  const PAGES = [
    { k: 'comm', n: 'Commercials, Ads & Docs', s: 'Comm, Ads & Docs' },   // 12-03: + Ads (partner feedback)
    { k: 'ui', n: 'UI & Explainers', s: 'UI & Expl' },
    { k: '3d', n: '3D & VFX', s: '3D & VFX' },
    { k: 'internal', n: 'Corporate', s: 'Corporate' },
  ];
  const ALL = [{ k: 'home', n: 'Home', s: 'Home' }, ...PAGES];   // every place a piece can be shown
  const PAGE_NAME = Object.fromEntries(ALL.map(p => [p.k, p.n]));
  const ORDER = ALL.map(p => p.k);
  const sortPages = (l) => [...new Set(l)].filter(k => ORDER.includes(k)).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  const KEY = 'amigo-picks-v1';
  let state = { picks: {}, order: {}, names: {}, meta: {} };
  const subs = new Set();
  const emit = (src) => subs.forEach(f => f(state, src));
  const who = () => localStorage.getItem('amigo-picks-who') || '';

  /* ---------- backends ---------- */
  const Local = {
    name: 'local',
    async load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
    async savePick() { localStorage.setItem(KEY, JSON.stringify(state)); bc && bc.postMessage(1); },
    async saveOrder() { localStorage.setItem(KEY, JSON.stringify(state)); bc && bc.postMessage(1); },
    async saveName() { localStorage.setItem(KEY, JSON.stringify(state)); bc && bc.postMessage(1); },
    async saveSite() { localStorage.setItem(KEY, JSON.stringify(state)); bc && bc.postMessage(1); },
    watch(cb) { if (bc) bc.onmessage = async () => cb(await Local.load()); window.addEventListener('storage', async e => { if (e.key === KEY) cb(await Local.load()); }); },
  };
  const bc = 'BroadcastChannel' in window ? new BroadcastChannel(KEY) : null;
  let B = Local;
  if (window.PICKS_BACKEND) B = window.PICKS_BACKEND; // shared backend registers itself here (see shared.js)

  let status = 'loading';
  const setStatus = (s) => { status = s; emit('status'); };

  /* 12-04 (Austin): a save that fails is not lost. What did not save is remembered (and backed up in this browser,
     so a closed tab keeps it), stays on top of anything loaded from the database, and Store.retry() (the
     "Not saved" button) saves it all again, asking for the passcode if this browser has none. */
  const UKEY = KEY + '-unsaved';
  const U = { picks: new Set(), order: new Set(), names: new Set(), meta: new Set() };
  let backup = {};
  try { backup = JSON.parse(localStorage.getItem(UKEY)) || {}; } catch (e) { backup = {}; }
  for (const k of Object.keys(U)) Object.keys(backup[k] || {}).forEach(x => U[k].add(x));
  const ucount = () => Object.values(U).reduce((n, x) => n + x.size, 0);
  function persist() {
    const b = {}; let any = false;
    for (const [k, set] of Object.entries(U)) { if (!set.size) continue; any = true; b[k] = {}; set.forEach(x => b[k][x] = state[k][x] === undefined ? null : state[k][x]); }
    try { any ? localStorage.setItem(UKEY, JSON.stringify(b)) : localStorage.removeItem(UKEY); } catch (e) { /* storage full or blocked */ }
    backup = b;
  }
  function overlay() {   // the unsaved values win over what the database says
    for (const [k, set] of Object.entries(U)) set.forEach(x => { const v = (backup[k] || {})[x]; if (v === null || v === undefined) delete state[k][x]; else state[k][x] = v; });
  }
  async function track(kind, key, save) {
    try { await save(); U[kind].delete(key); persist(); setStatus(ucount() ? 'error' : (B.name === 'local' ? 'local' : 'saved')); return true; }
    catch (e) { console.error(e); U[kind].add(key); persist(); setStatus('error'); return false; }
  }
  addEventListener('beforeunload', e => { if (ucount() && B.name !== 'local') { e.preventDefault(); e.returnValue = ''; } });

  const Store = {
    PAGES, ALL, PAGE_NAME,
    get state() { return state; },
    get backend() { return B.name; },
    get status() { return status; },
    who, setWho(n) { localStorage.setItem('amigo-picks-who', n); emit('who'); },
    on(f) { subs.add(f); return () => subs.delete(f); },
    async init() {
      try { state = norm(await B.load()); overlay(); setStatus(ucount() ? 'error' : B.name === 'local' ? 'local' : 'saved'); }
      catch (e) { console.error(e); state = norm(await Local.load()); setStatus('offline'); }
      B.watch && B.watch((s) => { state = norm(s); overlay(); emit('remote'); });
      emit('init');
      // first time shared saving is on: offer to upload picks made earlier in this browser
      if (B.name !== 'local' && !localStorage.getItem(KEY + '-moved')) {
        const old = norm(await Local.load()), ids = Object.keys(old.picks).filter(id => !state.picks[id]);
        const yes = ids.length && confirm(`Upload the ${ids.length} picks you made in this browser before shared saving was on?`);
        if (yes) {
          setStatus('saving');
          try {
            for (const id of ids) { state.picks[id] = old.picks[id]; await B.savePick(id, old.picks[id], state); }
            for (const [k, l] of Object.entries(old.order)) if (!(state.order[k] || []).length && l.length) { state.order[k] = l; await B.saveOrder(k, l, state); }
            setStatus('saved'); emit('remote');
          } catch (e) { console.error(e); setStatus('error'); }
        }
        if (!yes || status === 'saved') localStorage.setItem(KEY + '-moved', '1');  // ask once; retry only after a failed upload
      }
      return state;
    },
    get(id) { return state.picks[id] || null; },
    /* patch: {v} | {toggle:k} | {add:k} | {remove:k} | {pages:[...]}  (k = 'home' or a page key; add + remove together = move).
       Rules: putting it on any page makes it a Yes; No clears its pages; Yes with no pages takes the suggested page. */
    async pick(id, patch, sug) {
      const cur = state.picks[id] ? Object.assign({}, state.picks[id], { pages: (state.picks[id].pages || []).slice() }) : { v: null, pages: [] };
      const nx = cur, before = cur.pages.slice();
      let pg = nx.pages.slice();
      if ('v' in patch) nx.v = patch.v;
      if (patch.pages) pg = patch.pages.slice();
      if (patch.remove) pg = pg.filter(k => k !== patch.remove);
      if (patch.add) pg.push(patch.add);
      if (patch.toggle) pg = pg.includes(patch.toggle) ? pg.filter(k => k !== patch.toggle) : pg.concat(patch.toggle);
      nx.pages = sortPages(pg);
      const added = nx.pages.some(k => !before.includes(k));
      if (added && !('v' in patch)) nx.v = 'yes';
      if (patch.v === 'yes' && !nx.pages.length && sug) nx.pages = [sug];
      if (patch.v === 'no') nx.pages = [];
      if (patch.v === null) { delete state.picks[id]; }
      else { nx.by = who(); nx.at = Date.now(); state.picks[id] = nx; }
      // keep order lists tidy
      for (const k of Object.keys(state.order)) {
        if (!(nx.v === 'yes' && nx.pages.includes(k))) state.order[k] = state.order[k].filter(x => x !== id);
      }
      emit('local'); setStatus('saving');
      await track('picks', id, () => B.savePick(id, state.picks[id] || null, state));
    },
    async setOrder(k, ids) {
      state.order[k] = ids.slice();
      emit('local'); setStatus('saving');
      await track('order', k, () => B.saveOrder(k, ids, state));
    },
    /* ids on a page ('home' or a page key), in curated order */
    list(k) {
      const ids = Object.entries(state.picks).filter(([, p]) => p.v === 'yes' && p.pages.includes(k)).map(([id]) => id);
      const ord = state.order[k] || [];
      const pos = (id) => { const i = ord.indexOf(id); return i < 0 ? 1e9 + (state.picks[id].at || 0) / 1e3 : i; };
      return ids.sort((a, b) => pos(a) - pos(b));
    },
    /* rename: empty title and client = back to the catalog name */
    name(id) { return state.names[id] || null; },
    async rename(id, title, client) {
      title = (title || '').trim(); client = (client || '').trim();
      if (!title && !client) delete state.names[id]; else state.names[id] = { title, client, by: who(), at: Date.now() };
      emit('local'); setStatus('saving');
      await track('names', id, () => B.saveName(id, state.names[id] || null));
    },
    /* 12-03: per-piece logo and description (k = 'logo.<id>' or 'desc.<id>'; empty = auto logo / no description) */
    meta(k) { return state.meta[k] || ''; },
    async setMeta(k, v) {
      v = (v || '').trim();
      if (!v) delete state.meta[k]; else state.meta[k] = v;
      emit('local'); setStatus('saving');
      await track('meta', k, () => B.saveSite(k, v || null));
    },
    export() { return JSON.stringify(state, null, 1); },
    /* 12-04: how many changes have not reached the database, and save them all again (picks first, then names, logos, orders) */
    get unsaved() { return ucount(); },
    async retry() {
      if (!ucount()) return true;
      setStatus('saving');
      const jobs = [...[...U.picks].map(id => ['picks', id, () => B.savePick(id, state.picks[id] || null, state)]),
        ...[...U.names].map(id => ['names', id, () => B.saveName(id, state.names[id] || null)]),
        ...[...U.meta].map(k => ['meta', k, () => B.saveSite(k, state.meta[k] || null)]),
        ...[...U.order].map(k => ['order', k, () => B.saveOrder(k, state.order[k] || [], state)])];
      for (const [kind, key, fn] of jobs) if (!(await track(kind, key, fn))) { emit('remote'); return false; }   // stop at the first failure (one passcode ask, not one per change)
      emit('remote'); return true;
    },
  };
  /* also upgrades picks saved before multi-page (page + home) */
  function norm(s) {
    s = s || {}; const picks = {};
    for (const [id, p] of Object.entries(s.picks || {})) {
      const pages = Array.isArray(p.pages) ? p.pages : [p.home ? 'home' : null, p.page].filter(Boolean);
      picks[id] = { v: p.v, pages: sortPages(pages), by: p.by, at: p.at };
    }
    return { picks, order: s.order || {}, names: s.names || {}, meta: s.meta || {} };
  }
  window.PickStore = Store;
})();
