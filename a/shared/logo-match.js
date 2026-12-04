/* 12-03 (partner feedback: frozen work grid with a logo state). Which client logo a piece shows, from the logos in shared/logos.js.
   AmLogo.auto(piece)        -> logo key matched from the piece's client, title or folder id, or '' when none fits
   AmLogo.pick(piece, set)   -> what to show: {k:'<logo key>'} or {text:'...'}; set = the board's choice (site row logo.<id>):
                                '' or missing = auto, a logo key, 'type:client' (client name in the display type), 'type:title' (title in it)
   AmLogo.svg(key)           -> the logo as an inline one-color SVG (currentColor)
   AmLogo.KEYS               -> [[key, name]] for pickers
   Needs window.AM_LOGOS (shared/logos.js) loaded first. */
(function () {
  'use strict';
  const L = () => window.AM_LOGOS || {};
  const norm = s => String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
  /* extra names a client may go by; whole words only, so "hp" never matches inside a word */
  const ALIAS = { sdairport: ['san diego airport', 'san diego international airport', 'sdia', 'san'], general: ['the general'], harley: ['harley davidson', 'harley'],
    cocacola: ['coca cola', 'coke'], yeti: ['yeti'], hp: ['hp', 'hewlett packard'],
    meta: ['meta x oakley', 'oakley meta', 'meta oakley'], giant: ['giant bicycles'], liv: ['liv cycling'], rigid: ['rigid'], redbull: ['red bull'], jiffy: ['jiffy learning', 'jiffylearning'], rayban: ['ray ban'], wd40: ['wd 40'], jackinthebox: ['jack in the box'] };
  /* names too short or too common to trust in a title or folder name (they still match an exact client) */
  const CLIENT_ONLY = new Set(['hp', 'apple', 'reef', 'general', 'san', 'coke', 'yeti', 'sdia', 'giant', 'rigid', 'liv',
    /* 12-04: wall-only brands, common words in titles; trust them only as the client */
    'target', 'ford', 'boost', 'boost mobile', 'amazon', 'puma', 'crocs', 'ugg', 'oakley', 'bmw', 'verizon', 'strava', 'garmin', 'intuit', 'zeiss', 'meta']);
  const names = k => [norm(L()[k].name), norm(k)].concat(ALIAS[k] || []).filter(Boolean);
  const has = (hay, n) => (' ' + hay + ' ').includes(' ' + n + ' ');
  function auto(c) {
    const cl = norm(c.client || c.credit), rest = norm([c.title, String(c.id || c.clip || '').replace(/_/g, ' ')].join(' '));
    const keys = Object.keys(L());
    for (const k of keys) if (names(k).some(n => cl === n || has(cl, n))) return k;   // the client field first
    for (const k of keys) if (names(k).some(n => !CLIENT_ONLY.has(n) && n.length > 3 && has(rest, n))) return k;
    return '';
  }
  /* clients that are not brands: show the piece title in type instead of the client name */
  const NOT_BRAND = /^(personal|tbd|austin faure|james prola|unknown|internal|)$/;
  function pick(c, set) {
    set = String(set || '');
    if (set && set !== 'auto' && L()[set]) return { k: set };
    const cl = (c.client || c.credit || '').trim(), t = (c.title || '').trim();
    if (set === 'type:title') return { text: t || cl };
    if (set === 'type:client') return { text: cl || t };
    const k = auto(c); if (k) return { k };
    return { text: NOT_BRAND.test(norm(cl)) ? t : cl };
  }
  function svg(k, cls) {
    const v = L()[k]; if (!v) return '';
    return `<svg${cls ? ` class="${cls}"` : ''} viewBox="0 0 ${v.w} ${v.h}" role="img" aria-label="${v.name.replace(/"/g, '')}"><g transform="${v.t}" fill="currentColor"><path d="${v.d}"></path></g></svg>`;
  }
  /* shape weight like the client strip: wide wordmarks and square marks carry about the same visual size */
  const BOOST = {};   /* per-logo size nudges, key: multiplier */
  const weight = k => { const v = L()[k]; return v ? Math.pow(v.w / v.h, .62) * (BOOST[k] || 1) : 1; };
  window.AmLogo = { auto, pick, svg, weight, norm, get KEYS() { return Object.entries(L()).map(([k, v]) => [k, v.name]).sort((a, b) => a[1].localeCompare(b[1])); } };
})();
