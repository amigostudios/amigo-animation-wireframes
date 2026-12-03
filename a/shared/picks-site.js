/* 12-02: the site's work grids come from the portfolio picks board (curate/), live.
   SitePicks.get(k) -> Promise of [{clip, base, title, credit}] for 'home', 'comm', 'ui', '3d' or 'internal', in the Curated order.
   Picks are read from the shared database on every page load, so a change on the board shows on the next visit (no rebuild).
   Resolves [] when there are no picks for that page, the database is unreachable, or it takes longer than 3 s:
   the page then keeps what it already shows. */
(function () {
  const pub = /github\.io$/.test(location.hostname);
  const CUR = pub ? '/amigo-animation-wireframes/curate/' : '../curate/';   // a/main/ on the public site, Demos/main/ locally
  const bust = '?v=' + Math.floor(Date.now() / 600000);                      // fresh config + reader at least every 10 min
  const add = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  let ready = null;
  const load = () => ready || (ready = add(CUR + 'config.js' + bust).then(() => add(CUR + 'picks.js' + bust)).then(() => window.AmigoPicks.load()));
  function get(k) {
    if (new URLSearchParams(location.search).has('nopicks')) return Promise.resolve([]);   // ?nopicks shows the page as it was
    const t = new Promise(ok => setTimeout(() => ok(null), 3000));
    return Promise.race([load().then(P => P.forPage(k)).catch(e => { console.warn('picks', e); return []; }), t])
      .then(list => (list || []).map(c => ({ clip: c.id, base: CUR + 'media/', full: c.full || '', title: c.title, credit: c.client, owner: c.owner })));
  }
  window.SitePicks = { get, CUR };
})();
