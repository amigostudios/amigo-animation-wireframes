/* Read-only picks for the site pages. Usage from a page in a/:
     <script src="../../curate/config.js"></script><script src="../../curate/picks.js"></script>
     AmigoPicks.load().then(P => P.forPage('home'))   // -> [{id,title,client,owner,clip,poster,w,h,logo,desc}] in Curated order
   Pages: 'home', 'comm', 'ui', '3d', 'internal'. Falls back to [] if shared saving is off or unreachable,
   so a page can keep its current pieces when the list is empty. */
(function () {
  const here = (document.currentScript && document.currentScript.src) || location.href;
  const base = here.replace(/[^/]*$/, '');
  async function load() {
    const C = window.PICKS_CFG;
    const cat = await fetch(base + 'catalog.json').then(r => r.json());
    const by = Object.fromEntries(cat.map(c => [c.id, c]));
    let picks = [], orders = [], names = [], meta = [];
    if (C && C.url) {
      const H = Object.assign({ apikey: C.key }, /^eyJ/.test(C.key) ? { Authorization: 'Bearer ' + C.key } : {});
      try {
        [picks, orders, names] = await Promise.all(['picks?select=*&v=eq.yes', 'orders?select=*', 'names?select=*'].map(q => fetch(`${C.url}/rest/v1/${q}`, { headers: H, cache: 'no-store' }).then(r => r.json())));
        /* 12-03: per-piece logo choice and description live in the site table (logo.<id>, desc.<id>); optional */
        meta = await fetch(`${C.url}/rest/v1/site?select=k,v&or=(k.like.logo.*,k.like.desc.*)`, { headers: H, cache: 'no-store' }).then(r => r.ok ? r.json() : []).catch(() => []);
      } catch (e) { console.warn('picks unreachable', e); }
    }
    const M = {}; (Array.isArray(meta) ? meta : []).forEach(r => { if (typeof r.v === 'string') M[r.k] = r.v; });
    const ord = Object.fromEntries((orders || []).map(o => [o.k, o.ids || []]));
    /* otitle / nclient: the catalog title and the board's client override, so the site's edit mode can rename without losing either */
    (Array.isArray(names) ? names : []).forEach(n => { if (by[n.id]) by[n.id] = Object.assign({}, by[n.id], { otitle: by[n.id].title, nclient: n.client || '' }, n.title ? { title: n.title } : {}, n.client ? { client: n.client } : {}); });
    return {
      forPage(k) {
        const ids = picks.filter(p => (p.pages || [p.home ? 'home' : null, p.page]).includes(k) && by[p.id]).map(p => p.id);
        const o = ord[k] || [], pos = id => { const i = o.indexOf(id); return i < 0 ? 1e9 : i; };
        return ids.sort((a, b) => pos(a) - pos(b)).map(id => Object.assign({ otitle: by[id].title, nclient: '' }, by[id], { clip: base + 'media/' + id + '.mp4', poster: base + 'media/' + id + '.jpg', full: by[id].full ? base + 'media/full/' + id + '.mp4' : null, logo: M['logo.' + id] || '', desc: M['desc.' + id] || '' }));
      },
    };
  }
  window.AmigoPicks = { load };
})();
