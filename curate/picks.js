/* Read-only picks for the site pages. Usage from a page in a/:
     <script src="../../curate/config.js"></script><script src="../../curate/picks.js"></script>
     AmigoPicks.load().then(P => P.forPage('home'))   // -> [{id,title,client,owner,clip,poster,w,h}] in Curated order
   Pages: 'home', 'comm', 'ui', '3d', 'internal'. Falls back to [] if shared saving is off or unreachable,
   so a page can keep its current pieces when the list is empty. */
(function () {
  const here = (document.currentScript && document.currentScript.src) || location.href;
  const base = here.replace(/[^/]*$/, '');
  async function load() {
    const C = window.PICKS_CFG;
    const cat = await fetch(base + 'catalog.json').then(r => r.json());
    const by = Object.fromEntries(cat.map(c => [c.id, c]));
    let picks = [], orders = [];
    if (C && C.url) {
      const H = Object.assign({ apikey: C.key }, /^eyJ/.test(C.key) ? { Authorization: 'Bearer ' + C.key } : {});
      try {
        [picks, orders] = await Promise.all(['picks?select=*&v=eq.yes', 'orders?select=*'].map(q => fetch(`${C.url}/rest/v1/${q}`, { headers: H, cache: 'no-store' }).then(r => r.json())));
      } catch (e) { console.warn('picks unreachable', e); }
    }
    const ord = Object.fromEntries((orders || []).map(o => [o.k, o.ids || []]));
    return {
      forPage(k) {
        const ids = picks.filter(p => (p.pages || [p.home ? 'home' : null, p.page]).includes(k) && by[p.id]).map(p => p.id);
        const o = ord[k] || [], pos = id => { const i = o.indexOf(id); return i < 0 ? 1e9 : i; };
        return ids.sort((a, b) => pos(a) - pos(b)).map(id => Object.assign({}, by[id], { clip: base + 'media/' + id + '.mp4', poster: base + 'media/' + id + '.jpg', full: by[id].full ? base + 'media/full/' + id + '.mp4' : null }));
      },
    };
  }
  window.AmigoPicks = { load };
})();
