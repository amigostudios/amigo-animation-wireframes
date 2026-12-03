/* Shared bits for the board and Curated page: catalog lookup, top bar status, who-is-picking, the viewer. */
(function () {
  const S = window.PickStore;
  const CAT = window.CATALOG || [];
  const BY = Object.fromEntries(CAT.map(c => [c.id, c]));
  const OWN = { james: 'James', austin: 'Austin' };
  const media = (id, ext) => `media/${id}.${ext}`;
  const len = (s) => s ? (s >= 60 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : '0:' + String(s).padStart(2, '0')) : '';
  const ago = (t) => { if (!t) return ''; const s = (Date.now() - t) / 1000; if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + ' min ago'; if (s < 86400) return Math.floor(s / 3600) + ' h ago'; return new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }); };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* names set on the board override the catalog */
  const T = (c) => ((S.name(c.id) || {}).title) || c.title;
  const CL = (c) => ((S.name(c.id) || {}).client) || c.client;
  const sub = (c) => [CL(c), c.year, c.note].filter(Boolean).join(' · ');
  /* rename dialog: title + client; blank both to go back to the original */
  function rename(id) {
    const c = BY[id]; let d = document.getElementById('rn');
    if (!d) { d = document.createElement('div'); d.id = 'rn'; d.className = 'who rn'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); document.body.appendChild(d); }
    d.innerHTML = `<form><h2>RENAME</h2><p>How it shows on the board and the site. Original: ${esc(c.title)} · ${esc(c.client)}</p>
      <label>Title<input name="t" value="${esc(T(c))}" maxlength="120" autocomplete="off"></label>
      <label>Client<input name="c" value="${esc(CL(c))}" maxlength="80" autocomplete="off"></label>
      <div class="row"><button type="button" data-x>Cancel</button><button type="button" data-r>Use original</button><button type="submit" class="go">Save</button></div></form>`;
    const f = d.querySelector('form'), close = () => d.classList.remove('open');
    d.classList.add('open'); f.t.focus(); f.t.select();
    f.onsubmit = (e) => { e.preventDefault(); const t = f.t.value.trim(), cl = f.c.value.trim(); close(); S.rename(id, t === c.title ? '' : t, cl === c.client ? '' : cl); };
    d.querySelector('[data-x]').onclick = close; d.querySelector('[data-r]').onclick = () => { close(); S.rename(id, '', ''); };
    d.onclick = (e) => { if (e.target === d) close(); }; d.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  }

  function statusUI() {
    const el = document.getElementById('stat'), note = document.getElementById('note');
    const T = { loading: 'Loading', local: 'This computer only', saving: 'Saving', saved: 'Saved, shared', error: 'Not saved, retry', offline: 'Offline, this computer only' };
    const draw = () => {
      el.dataset.s = S.status; el.querySelector('span').textContent = T[S.status] || S.status;
      if (note) note.textContent = S.backend === 'local' ? 'Shared saving is not on yet, so picks stay in this browser for now.' : '';
    };
    S.on((st, src) => { if (src === 'status' || src === 'init') draw(); });
    draw();
  }
  function whoUI() {
    const b = document.getElementById('whob'), dlg = document.getElementById('who');
    const draw = () => { b.innerHTML = S.who() ? `Picking as <b>${esc(S.who())}</b>` : 'Who are you?'; };
    b.onclick = () => dlg.classList.add('open');
    dlg.querySelectorAll('button').forEach(x => x.onclick = () => { S.setWho(x.dataset.n); dlg.classList.remove('open'); draw(); });
    if (!S.who()) dlg.classList.add('open');
    S.on((st, src) => { if (src === 'who') draw(); });
    draw();
  }

  /* Viewer: plays a piece large; list = ids, i = index. renderControls(c, box) draws vote / place controls under it. */
  const Viewer = {
    el: null, list: [], i: 0, ctl: null,
    open(list, i, ctl) {
      this.list = list; this.i = i; this.ctl = ctl;
      if (!this.el) this.build();
      this.el.classList.add('open'); document.body.style.overflow = 'hidden'; this.show();
    },
    build() {
      const d = document.createElement('div'); d.className = 'vw'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
      d.innerHTML = `<span class="ct"></span><button class="x" aria-label="Close">✕</button><button class="pv" aria-label="Previous">‹</button><button class="nx" aria-label="Next">›</button>
        <video muted loop playsinline autoplay></video><div class="vi"><strong></strong><span></span></div><div class="ctl"></div>`;
      document.body.appendChild(d); this.el = d;
      d.querySelector('.x').onclick = () => this.close();
      d.querySelector('.pv').onclick = () => this.step(-1);
      d.querySelector('.nx').onclick = () => this.step(1);
      d.addEventListener('click', e => { if (e.target === d) this.close(); });
      let sx = null; d.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
      d.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 60) this.step(dx < 0 ? 1 : -1); sx = null; });
      document.addEventListener('keydown', e => {
        if (!this.el.classList.contains('open')) return;
        if (e.key === 'Escape') this.close();
        else if (e.key === 'ArrowRight') this.step(1);
        else if (e.key === 'ArrowLeft') this.step(-1);
        else if (this.ctl && this.ctl.key) this.ctl.key(e, this.list[this.i], () => this.step(1, true));
      });
      S.on((st, src) => { if (this.el.classList.contains('open') && src !== 'status') this.drawCtl(); });
    },
    show() {
      const c = BY[this.list[this.i]]; const v = this.el.querySelector('video');
      v.poster = media(c.id, 'jpg'); v.src = c.full ? `media/full/${c.id}.mp4` : media(c.id, 'mp4'); v.muted = !c.full; v.controls = !!c.full; v.loop = !c.full; v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
      this.el.querySelector('.vi strong').textContent = T(c);
      this.el.querySelector('.vi span').textContent = `${OWN[c.owner]} · ${sub(c)}${c.full ? ' · full piece, ' + len(c.dur) + ', with sound' : ' · 8 s preview of ' + len(c.dur)}`;
      this.el.querySelector('.ct').textContent = `${this.i + 1} of ${this.list.length}`;
      this.drawCtl();
    },
    drawCtl() { const box = this.el.querySelector('.ctl'); box.innerHTML = ''; if (this.ctl && this.ctl.draw) this.ctl.draw(this.list[this.i], box); },
    step(d, wrapStop) { const n = this.i + d; if (n < 0 || n >= this.list.length) { if (wrapStop) return; return; } this.i = n; this.show(); },
    close() { this.el.classList.remove('open'); const v = this.el.querySelector('video'); v.pause(); v.removeAttribute('src'); v.load(); document.body.style.overflow = ''; },
  };

  window.UI = { CAT, BY, OWN, media, len, ago, esc, sub, T, CL, rename, statusUI, whoUI, Viewer };
})();
