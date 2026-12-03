/* Picks store shared by the board, the Curated page and (later) the site pages.
   state = { picks: { <id>: { v:'yes'|'maybe'|'no', page:'comm'|'ui'|'3d'|'internal'|null, home:bool, by, at } },
             order: { <page or 'home'>: [ids] } }
   Backend: local (this browser only) until window.PICKS_CFG names a shared one. */
(function () {
  const PAGES = [
    { k: 'comm', n: 'Commercials & Docs', s: 'Comm & Docs' },
    { k: 'ui', n: 'UI & Explainers', s: 'UI & Expl' },
    { k: '3d', n: '3D & VFX', s: '3D & VFX' },
    { k: 'internal', n: 'Internal', s: 'Internal' },
  ];
  const PAGE_NAME = Object.fromEntries(PAGES.map(p => [p.k, p.n]));
  const KEY = 'amigo-picks-v1';
  let state = { picks: {}, order: {} };
  const subs = new Set();
  const emit = (src) => subs.forEach(f => f(state, src));
  const who = () => localStorage.getItem('amigo-picks-who') || '';

  /* ---------- backends ---------- */
  const Local = {
    name: 'local',
    async load() { try { return JSON.parse(localStorage.getItem(KEY)) || { picks: {}, order: {} }; } catch (e) { return { picks: {}, order: {} }; } },
    async savePick() { localStorage.setItem(KEY, JSON.stringify(state)); bc && bc.postMessage(1); },
    async saveOrder() { localStorage.setItem(KEY, JSON.stringify(state)); bc && bc.postMessage(1); },
    watch(cb) { if (bc) bc.onmessage = async () => cb(await Local.load()); window.addEventListener('storage', async e => { if (e.key === KEY) cb(await Local.load()); }); },
  };
  const bc = 'BroadcastChannel' in window ? new BroadcastChannel(KEY) : null;
  let B = Local;
  if (window.PICKS_BACKEND) B = window.PICKS_BACKEND; // shared backend registers itself here (see shared.js)

  let status = 'loading';
  const setStatus = (s) => { status = s; emit('status'); };

  const Store = {
    PAGES, PAGE_NAME,
    get state() { return state; },
    get backend() { return B.name; },
    get status() { return status; },
    who, setWho(n) { localStorage.setItem('amigo-picks-who', n); emit('who'); },
    on(f) { subs.add(f); return () => subs.delete(f); },
    async init() {
      try { state = norm(await B.load()); setStatus(B.name === 'local' ? 'local' : 'saved'); }
      catch (e) { console.error(e); state = norm(await Local.load()); setStatus('offline'); }
      B.watch && B.watch((s) => { state = norm(s); emit('remote'); });
      emit('init');
      return state;
    },
    get(id) { return state.picks[id] || null; },
    /* patch: {v, page, home}. Rules: choosing a page or Home makes it a Yes; No clears page and Home. */
    async pick(id, patch, sug) {
      const cur = Object.assign({ v: null, page: null, home: false }, state.picks[id] || {});
      const nx = Object.assign({}, cur, patch);
      if (('page' in patch && patch.page) || patch.home) nx.v = 'yes';
      if (patch.v === 'yes' && !nx.page && sug) nx.page = sug;
      if (patch.v === 'no') { nx.page = null; nx.home = false; }
      if (patch.v === null) { delete state.picks[id]; }
      else { nx.by = who(); nx.at = Date.now(); state.picks[id] = nx; }
      // keep order lists tidy
      for (const k of Object.keys(state.order)) {
        const inIt = k === 'home' ? (nx.v === 'yes' && nx.home) : (nx.v === 'yes' && nx.page === k);
        if (!inIt) state.order[k] = state.order[k].filter(x => x !== id);
      }
      emit('local'); setStatus('saving');
      try { await B.savePick(id, state.picks[id] || null, state); setStatus(B.name === 'local' ? 'local' : 'saved'); }
      catch (e) { console.error(e); setStatus('error'); }
    },
    async setOrder(k, ids) {
      state.order[k] = ids.slice();
      emit('local'); setStatus('saving');
      try { await B.saveOrder(k, ids, state); setStatus(B.name === 'local' ? 'local' : 'saved'); }
      catch (e) { console.error(e); setStatus('error'); }
    },
    /* ids on a page ('home' or a page key), in curated order */
    list(k) {
      const ids = Object.entries(state.picks).filter(([, p]) => p.v === 'yes' && (k === 'home' ? p.home : p.page === k)).map(([id]) => id);
      const ord = state.order[k] || [];
      const pos = (id) => { const i = ord.indexOf(id); return i < 0 ? 1e9 + (state.picks[id].at || 0) / 1e3 : i; };
      return ids.sort((a, b) => pos(a) - pos(b));
    },
    export() { return JSON.stringify(state, null, 1); },
  };
  function norm(s) { s = s || {}; return { picks: s.picks || {}, order: s.order || {} }; }
  window.PickStore = Store;
})();
