/* Shared backend (Supabase over plain REST, no library). Off until config.js sets window.PICKS_CFG = {url, key}.
   Reads are open (the site pages read picks too); writes go through two database functions that check a team passcode.
   Changes from the other person show up within a few seconds (polling while the tab is visible). */
(function () {
  const C = window.PICKS_CFG;
  if (!C || !C.url || !C.key) return;
  // legacy anon keys are JWTs (eyJ...) and go in Authorization too; new sb_publishable_ keys go in apikey only
  const H = Object.assign({ apikey: C.key, 'Content-Type': 'application/json' }, /^eyJ/.test(C.key) ? { Authorization: 'Bearer ' + C.key } : {});
  const CODE = 'amigo-picks-code';
  const code = () => localStorage.getItem(CODE) || '';
  async function ask() {
    for (;;) {
      const c = prompt('Team passcode for saving picks (ask Austin). Saved on this device.');
      if (c == null) throw new Error('no passcode');
      const ok = await rpc('check_code', { code: c }).catch(() => false);
      if (ok === true) { localStorage.setItem(CODE, c); return c; }
      alert('That passcode did not work. (If Austin has not set the team passcode yet, picks cannot be saved until he does.)');
    }
  }
  async function rpc(fn, body) {
    const r = await fetch(`${C.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: H, body: JSON.stringify(body) });
    if (!r.ok) { const t = await r.text(); const e = new Error(t); e.status = r.status; throw e; }
    const t = await r.text(); return t ? JSON.parse(t) : null;
  }
  async function write(fn, body) {
    if (!code()) await ask();
    try { return await rpc(fn, Object.assign({ code: code() }, body)); }
    catch (e) { if (/passcode/i.test(e.message)) { localStorage.removeItem(CODE); await ask(); return rpc(fn, Object.assign({ code: code() }, body)); } throw e; }
  }
  async function load() {
    const [p, o, n] = await Promise.all(['picks?select=*', 'orders?select=*', 'names?select=*'].map(q => fetch(`${C.url}/rest/v1/${q}`, { headers: H }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })));
    const picks = {}, order = {};
    p.forEach(r => picks[r.id] = { v: r.v, pages: r.pages || [r.home ? 'home' : null, r.page].filter(Boolean), by: r.by, at: +r.at });
    o.forEach(r => order[r.k] = r.ids || []);
    const names = {}; (n || []).forEach(r => names[r.id] = { title: r.title || '', client: r.client || '', by: r.by, at: +r.at });
    /* 12-03: logo choice + description per piece, rows of the site table (optional: an error leaves them empty) */
    const meta = {}; ((await fetch(`${C.url}/rest/v1/site?select=k,v&or=(k.like.logo.*,k.like.desc.*)`, { headers: H }).then(r => r.ok ? r.json() : []).catch(() => [])) || [])
      .forEach(r => { if (typeof r.v === 'string' && /^(logo|desc)\./.test(r.k)) meta[r.k] = r.v; });
    return { picks, order, names, meta };
  }
  let pending = 0, last = '';
  window.PICKS_BACKEND = {
    name: 'shared',
    load: async () => { const s = await load(); last = JSON.stringify(s); return s; },
    async savePick(id, p) { pending++; try { await write('save_pages', { p_id: id, p_v: p ? p.v : null, p_pages: p ? p.pages : [], p_by: p ? p.by || '' : '' }); } finally { pending--; } },
    async saveName(id, nm) { pending++; try { await write('save_name', { p_id: id, p_title: nm ? nm.title : '', p_client: nm ? nm.client : '', p_by: nm ? nm.by || '' : '' }); } finally { pending--; } },
    async saveSite(k, v) { pending++; try { await write('save_site', { p_k: k, p_v: v == null ? null : v, p_by: (localStorage.getItem('amigo-picks-who') || '') }); } finally { pending--; } },
    async saveOrder(k, ids) { pending++; try { await write('save_order', { p_k: k, p_ids: ids }); } finally { pending--; } },
    watch(cb) {
      const tick = async () => {
        if (document.hidden || pending) return;
        try { const s = await load(); const j = JSON.stringify(s); if (j !== last && !pending) { last = j; cb(s); } } catch (e) { /* keep last state */ }
      };
      setInterval(tick, 4000); addEventListener('focus', tick); document.addEventListener('visibilitychange', tick);
    },
  };
})();
