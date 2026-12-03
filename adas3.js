/* adas3 3.1.0 */
(() => {
  'use strict';
  if (window.adas3) return;

  const el = (tag, cls, html) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  };
  const fire = (target, type) => target.dispatchEvent(new Event(type, { bubbles: true }));
  const icon = name => `<span class="a3-icon a3-icon--${name}" aria-hidden="true"></span>`;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const num = (host, name, fallback) => {
    const v = parseFloat(host.getAttribute(name));
    return Number.isFinite(v) ? v : fallback;
  };
  const SPRING = 'cubic-bezier(.3, 1.35, .5, 1)';
  const still = () => document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 자식이 아직 파싱되지 않았을 수 있어 문서가 준비된 뒤에 꾸민다 */
  class Base extends HTMLElement {
    connectedCallback() {
      if (this._built) return;
      const go = () => {
        if (this._built || !this.isConnected) return;
        this._built = true;
        this.build();
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go, { once: true });
      else go();
    }
    attributeChangedCallback() {
      if (this._built) this.sync();
    }
    sync() {}
  }

  /* ───────── 슬라이드바 ───────── */
  class Slider extends Base {
    static observedAttributes = ['value', 'min', 'max', 'step'];
    get min() { return num(this, 'min', 0); }
    get max() { return num(this, 'max', 100); }
    get step() { return num(this, 'step', 1) || 1; }
    get value() { return clamp(num(this, 'value', this.min), this.min, this.max); }
    set value(v) { this.setAttribute('value', this._snap(v)); }
    _snap(v) {
      const s = this.step;
      const r = this.min + Math.round((clamp(v, this.min, this.max) - this.min) / s) * s;
      return +clamp(r, this.min, this.max).toFixed(6);
    }
    build() {
      this.append(el('div', 'a3-slider__fill'), el('div', 'a3-slider__knob'));
      this.setAttribute('role', 'slider');
      if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
      const at = e => {
        const r = this.getBoundingClientRect();
        const t = clamp((e.clientX - r.left - 20) / Math.max(1, r.width - 40), 0, 1);
        const v = this._snap(this.min + t * (this.max - this.min));
        if (v !== this.value) { this.value = v; fire(this, 'input'); }
      };
      this.addEventListener('pointerdown', e => {
        if (e.button) return;
        try { this.setPointerCapture(e.pointerId); } catch {}
        this._drag = true;
        this._from = this.value;
        at(e);
        /* 누른 자리로는 부드럽게 가고, 끄는 동안에는 손을 바로 따라간다 */
        setTimeout(() => { if (this._drag) this.setAttribute('data-drag', ''); }, 180);
      });
      this.addEventListener('pointermove', e => { if (this._drag) at(e); });
      const end = () => {
        if (!this._drag) return;
        this._drag = false;
        this.removeAttribute('data-drag');
        if (this._from !== this.value) fire(this, 'change');
      };
      this.addEventListener('pointerup', end);
      this.addEventListener('pointercancel', end);
      this.addEventListener('keydown', e => {
        const big = (this.max - this.min) / 10;
        const d = { ArrowRight: this.step, ArrowUp: this.step, ArrowLeft: -this.step, ArrowDown: -this.step, PageUp: big, PageDown: -big }[e.key];
        let v = d != null ? this.value + d : e.key === 'Home' ? this.min : e.key === 'End' ? this.max : null;
        if (v == null) return;
        e.preventDefault();
        v = this._snap(v);
        if (v !== this.value) { this.value = v; fire(this, 'input'); fire(this, 'change'); }
      });
      this.sync();
    }
    sync() {
      const span = this.max - this.min || 1;
      this.style.setProperty('--_v', (this.value - this.min) / span);
      this.setAttribute('aria-valuemin', this.min);
      this.setAttribute('aria-valuemax', this.max);
      this.setAttribute('aria-valuenow', this.value);
    }
  }

  /* ───────── 스테퍼 ───────── */
  class Stepper extends Base {
    static observedAttributes = ['value', 'min', 'max', 'step'];
    get min() { return num(this, 'min', -Infinity); }
    get max() { return num(this, 'max', Infinity); }
    get step() { return num(this, 'step', 1) || 1; }
    get value() { return clamp(num(this, 'value', 0), this.min, this.max); }
    set value(v) { this.setAttribute('value', +clamp(v, this.min, this.max).toFixed(6)); }
    build() {
      this._minus = el('button', 'a3-btn a3-btn--key a3-btn--sm a3-btn--icon', icon('minus'));
      this._plus = el('button', 'a3-btn a3-btn--flat a3-btn--sm a3-btn--icon', icon('plus'));
      this._num = el('output', 'a3-stepper__num', `<span>${this.value}</span>`);
      this._minus.type = this._plus.type = 'button';
      this._minus.setAttribute('aria-label', '줄이기');
      this._plus.setAttribute('aria-label', '늘리기');
      this.append(this._minus, this._num, this._plus);
      this._shown = this.value;
      const bump = d => {
        const before = this.value;
        this.value = before + d * this.step;
        if (this.value !== before) { fire(this, 'input'); fire(this, 'change'); }
      };
      this._minus.addEventListener('click', () => bump(-1));
      this._plus.addEventListener('click', () => bump(1));
      this.sync();
    }
    sync() {
      const v = this.value;
      this._minus.disabled = v <= this.min;
      this._plus.disabled = v >= this.max;
      if (v === this._shown) return;
      const dir = v > this._shown ? 1 : -1;
      this._shown = v;
      /* 빠르게 눌러도 숫자는 둘까지만 보인다: 나가는 것 하나, 들어오는 것 하나 */
      const spans = [...this._num.children];
      const old = spans.pop();
      spans.forEach(x => x.remove());
      const next = el('span', '', String(v));
      if (still() || !old.animate) { old.replaceWith(next); return; }
      /* 들어오던 숫자는 그 자리에서 이어서 나간다 */
      const y0 = new DOMMatrixReadOnly(getComputedStyle(old).transform).m42 || 0;
      old.getAnimations().forEach(x => x.cancel());
      this._num.append(next);
      const h = this._num.offsetHeight || 50;
      const opt = { duration: 220, easing: 'cubic-bezier(.2, .8, .2, 1)' };
      const drop = () => old.remove();
      old.animate({ transform: [`translateY(${y0}px)`, `translateY(${-dir * h}px)`] }, { ...opt, fill: 'forwards' }).finished.then(drop, drop);
      next.animate({ transform: [`translateY(${y0 + dir * h}px)`, 'none'] }, opt);
      setTimeout(drop, 400);
    }
  }

  /* ───────── 드롭다운 ───────── */
  class Select extends Base {
    static observedAttributes = ['value'];
    get value() { return this.getAttribute('value') ?? ''; }
    set value(v) { this.setAttribute('value', v); }
    get options() { return this._panel ? [...this._panel.querySelectorAll('a3-option')] : []; }
    build() {
      const opts = [...this.querySelectorAll(':scope > a3-option')];
      this._trigger = el('button', 'a3-btn a3-btn--key a3-select__trigger', `<span class="a3-select__label"></span>${icon('chevron')}`);
      this._trigger.type = 'button';
      this._trigger.setAttribute('aria-haspopup', 'listbox');
      this._trigger.setAttribute('aria-expanded', 'false');
      this._panel = el('div', 'a3-select__panel');
      this._panel.setAttribute('role', 'listbox');
      this._pill = el('div', 'a3-select__pill');
      this._panel.append(this._pill, ...opts);
      opts.forEach((o, i) => {
        o.setAttribute('role', 'option');
        if (!o.hasAttribute('value')) o.setAttribute('value', o.textContent.trim());
        o.addEventListener('click', () => this._pick(i, true));
      });
      this.append(this._trigger, this._panel);
      if (!this.hasAttribute('value') && opts[0]) this.setAttribute('value', (opts.find(o => o.hasAttribute('selected')) || opts[0]).getAttribute('value'));
      this._trigger.addEventListener('click', () => this.toggle());
      this.addEventListener('keydown', e => {
        const o = this.options;
        const i = o.findIndex(x => x.hasAttribute('selected'));
        if (e.key === 'Escape' && this.open) { e.preventDefault(); this.toggle(false); }
        else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          if (!this.open) this.toggle(true);
          else this._pick(clamp(i + (e.key === 'ArrowDown' ? 1 : -1), 0, o.length - 1), false);
        }
      });
      this._outside = e => { if (!this.contains(e.target)) this.toggle(false); };
      this.sync();
    }
    get open() { return this.hasAttribute('open'); }
    toggle(force) {
      const on = force ?? !this.open;
      if (on === this.open) return;
      this.toggleAttribute('open', on);
      this._trigger.setAttribute('aria-expanded', on);
      if (on) this.sync();
      if (on) document.addEventListener('pointerdown', this._outside, true);
      else document.removeEventListener('pointerdown', this._outside, true);
    }
    _pick(i, close) {
      const o = this.options[i];
      if (!o) return;
      const changed = o.getAttribute('value') !== this.value;
      this.value = o.getAttribute('value');
      if (changed) { fire(this, 'input'); fire(this, 'change'); }
      if (close) setTimeout(() => this.toggle(false), changed && !still() ? 170 : 0);
    }
    sync() {
      const o = this.options;
      let i = o.findIndex(x => x.getAttribute('value') === this.value);
      if (i < 0) i = 0;
      o.forEach((x, k) => { x.toggleAttribute('selected', k === i); x.setAttribute('aria-selected', k === i); });
      if (o[i]) {
        this._trigger.firstElementChild.textContent = o[i].textContent.trim();
        this._pill.style.setProperty('--_y', (o[i].offsetHeight ? o[i].offsetTop - o[0].offsetTop : i * 37) + 'px');
      }
      this._pill.hidden = !o.length;
    }
  }

  /* ───────── 세그먼트 ───────── */
  class Segment extends Base {
    static observedAttributes = ['value'];
    get value() { return this.getAttribute('value') ?? ''; }
    set value(v) { this.setAttribute('value', v); }
    build() {
      this._items = [...this.querySelectorAll(':scope > button')];
      this._items.forEach((b, i) => {
        b.type = 'button';
        if (!b.hasAttribute('value')) b.setAttribute('value', b.textContent.trim());
        b.addEventListener('click', () => this._pick(i));
        b.addEventListener('keydown', e => {
          const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
          if (!d) return;
          e.preventDefault();
          const k = clamp(i + d, 0, this._items.length - 1);
          this._pick(k);
          this._items[k].focus();
        });
      });
      this._key = el('div', 'a3-segment__key');
      this.prepend(this._key);
      this.setAttribute('role', 'group');
      if (!this.hasAttribute('value') && this._items[0]) this.setAttribute('value', this._items[0].getAttribute('value'));
      this.sync();
      if (window.ResizeObserver) new ResizeObserver(() => this._fit()).observe(this);
      document.fonts?.ready.then(() => this._fit());
      setTimeout(() => this.setAttribute('data-ready', ''), 60);
    }
    /* 칸이 넘치는지 보고, 고른 칸 위에 키를 올린다 */
    _fit() {
      const last = this._items[this._items.length - 1];
      if (!last || !this.clientWidth) return;
      this.removeAttribute('data-tight');
      const room = this.clientWidth - parseFloat(getComputedStyle(this).paddingRight);
      if (last.offsetLeft + last.offsetWidth > room + .5) this.setAttribute('data-tight', '');
      const b = this._items[this._at];
      if (!b) return;
      this._key.style.setProperty('--_x', b.offsetLeft + 'px');
      this._key.style.setProperty('--_w', b.offsetWidth + 'px');
    }
    _pick(i) {
      const v = this._items[i].getAttribute('value');
      if (v === this.value) return;
      this.value = v;
      fire(this, 'input');
      fire(this, 'change');
    }
    sync() {
      let i = this._items.findIndex(b => b.getAttribute('value') === this.value);
      if (i < 0) i = 0;
      this._at = i;
      this._items.forEach((b, k) => { b.setAttribute('aria-pressed', k === i); b.tabIndex = k === i ? 0 : -1; });
      this._fit();
    }
  }

  /* ───────── 사이드바 내비게이션 ───────── */
  class Nav extends Base {
    build() {
      this._pill = el('div', 'a3-nav__pill');
      this.prepend(this._pill);
      this.addEventListener('click', e => {
        const a = e.target.closest('a');
        if (a && this.contains(a)) this.select(a);
      });
      const place = () => this._place();
      if (window.ResizeObserver) new ResizeObserver(place).observe(this);
      document.fonts?.ready.then(place);
      addEventListener('resize', place);
      this._place();
      setTimeout(() => { this._place(); this.setAttribute('data-ready', ''); }, 60);
    }
    get current() { return this.querySelector('a[aria-current="page"]'); }
    select(a) {
      if (!a || a === this.current) return;
      this.querySelectorAll('a[aria-current]').forEach(x => x.removeAttribute('aria-current'));
      a.setAttribute('aria-current', 'page');
      this._place();
      fire(this, 'change');
    }
    _place() {
      const a = this.current;
      if (!a || !this._pill) return;
      const s = this._pill.style;
      s.setProperty('--_x', a.offsetLeft + 'px');
      s.setProperty('--_y', a.offsetTop + 'px');
      s.setProperty('--_w', a.offsetWidth + 'px');
      s.setProperty('--_h', a.offsetHeight + 'px');
    }
  }

  /* ───────── 로딩 ───────── */
  class Spinner extends HTMLElement {
    connectedCallback() {
      if (this.firstChild) return;
      this.setAttribute('role', 'progressbar');
      if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', '불러오는 중');
      this.innerHTML = '<svg viewBox="0 0 46 46" aria-hidden="true"><circle class="a3-spinner__track" cx="23" cy="23" r="20"/><circle class="a3-spinner__arc" cx="23" cy="23" r="20" pathLength="100"/></svg>';
    }
  }
  class Loading extends HTMLElement {
    connectedCallback() {
      if (this.firstChild) return;
      this.setAttribute('role', 'progressbar');
      if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', '불러오는 중');
      this.innerHTML = '<i></i><i></i><i></i>';
    }
  }

  customElements.define('a3-spinner', Spinner);
  customElements.define('a3-loading', Loading);
  customElements.define('a3-slider', Slider);
  customElements.define('a3-stepper', Stepper);
  customElements.define('a3-select', Select);
  customElements.define('a3-segment', Segment);
  customElements.define('a3-nav', Nav);

  /* ───────── 알림 ───────── */
  const EASE = 'cubic-bezier(.2, .9, .3, 1)';
  /* 줄이 바뀌어 다른 알림이 밀릴 때 뚝 끊기지 않게 */
  function shift(stack, change) {
    /* 묶음은 아래에 붙어 위로 자라므로 아래 끝에서 잰다 */
    const up = c => stack.offsetHeight - c.offsetTop;
    const was = [...stack.children].map(c => [c, up(c)]);
    change();
    if (still()) return;
    was.forEach(([c, before]) => {
      const d = up(c) - before;
      if (c.isConnected && d && c.animate) c.animate({ transform: [`translateY(${d}px)`, 'none'] }, { duration: 260, easing: EASE });
    });
  }
  function toast(message, { icon: name = 'success', duration = 2600, into } = {}) {
    const host = into || document.body;
    let stack = [...host.children].find(c => c.classList.contains('a3-toasts'));
    if (!stack) {
      stack = el('div', 'a3-toasts' + (into ? ' a3-toasts--inside' : ''));
      stack.setAttribute('role', 'status');
      host.append(stack);
    }
    const t = el('div', 'a3-toast', (name ? icon(name) : '') + '<span></span>');
    t.lastElementChild.textContent = message;
    shift(stack, () => {
      stack.append(t);
      while (stack.children.length > 3) stack.firstElementChild.remove();
    });
    let gone = false;
    const drop = () => { if (t.isConnected) shift(stack, () => t.remove()); };
    const close = () => {
      if (gone) return;
      gone = true;
      if (still() || !t.animate) return drop();
      t.animate({ opacity: [1, 0], transform: ['none', 'translateY(10px)'] }, { duration: 160, easing: 'ease-in', fill: 'forwards' }).finished.then(drop, drop);
      setTimeout(drop, 400);
    };
    /* 화면 아래 끝에서 통째로 올라온다 */
    if (!still() && t.animate) t.animate({ transform: ['translateY(calc(100% + 60px))', 'none'] }, { duration: 380, easing: SPRING });
    setTimeout(close, duration);
    t.addEventListener('click', close);
    return { close };
  }

  /* ───────── 대화상자 ───────── */
  const find = d => (typeof d === 'string' ? document.getElementById(d) : d);
  function open(d) {
    d = find(d);
    if (!d || d.open) return;
    d.classList.remove('is-closing');
    d.showModal();
  }
  function close(d, value) {
    d = find(d);
    if (!d || !d.open || d.classList.contains('is-closing')) return;
    const done = () => { d.classList.remove('is-closing'); if (d.open) d.close(value); };
    if (still()) return done();
    d.classList.add('is-closing');
    d.addEventListener('animationend', done, { once: true });
    setTimeout(done, 260);
  }
  document.addEventListener('click', e => {
    const opener = e.target.closest?.('[data-a3-open]');
    if (opener) return open(opener.getAttribute('data-a3-open'));
    const closer = e.target.closest?.('[data-a3-close]');
    const d = e.target.closest?.('dialog.a3-dialog');
    if (closer && d) return close(d, closer.getAttribute('data-a3-close') || closer.value);
    if (d && e.target === d) {
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(d);
    }
  });
  document.addEventListener('cancel', e => {
    if (e.target.matches?.('dialog.a3-dialog')) { e.preventDefault(); close(e.target); }
  }, true);
  /* 대화상자가 떠 있는 동안 뒤 문서는 움직이지 않게 (스크롤 막대는 그대로) */
  document.addEventListener('wheel', e => {
    if (document.querySelector('dialog.a3-dialog[open]') && !e.target.closest?.('.a3-dialog__scroll')) e.preventDefault();
  }, { passive: false });
  document.addEventListener('touchmove', e => {
    if (document.querySelector('dialog.a3-dialog[open]') && !e.target.closest?.('.a3-dialog__scroll')) e.preventDefault();
  }, { passive: false });

  function setTheme(name) {
    document.documentElement.setAttribute('data-a3-theme', name === 'light' ? 'light' : 'dark');
  }

  window.adas3 = { version: '3.1.0', toast, open, close, setTheme };
})();
