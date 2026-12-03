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
  const sub = (c) => [c.client, c.year, c.note].filter(Boolean).join(' · ');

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
      this.el.querySelector('.vi strong').textContent = c.title;
      this.el.querySelector('.vi span').textContent = `${OWN[c.owner]} · ${sub(c)}${c.full ? ' · full piece, ' + len(c.dur) + ', with sound' : ' · 8 s preview of ' + len(c.dur)}`;
      this.el.querySelector('.ct').textContent = `${this.i + 1} of ${this.list.length}`;
      this.drawCtl();
    },
    drawCtl() { const box = this.el.querySelector('.ctl'); box.innerHTML = ''; if (this.ctl && this.ctl.draw) this.ctl.draw(this.list[this.i], box); },
    step(d, wrapStop) { const n = this.i + d; if (n < 0 || n >= this.list.length) { if (wrapStop) return; return; } this.i = n; this.show(); },
    close() { this.el.classList.remove('open'); const v = this.el.querySelector('video'); v.pause(); v.removeAttribute('src'); v.load(); document.body.style.overflow = ''; },
  };

  window.UI = { CAT, BY, OWN, media, len, ago, esc, sub, statusUI, whoUI, Viewer };
})();
