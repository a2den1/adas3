/* adas3 에디터 */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const list = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
  const safe = s => String(s || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  const ico = n => (n ? `<span class="a3-icon a3-icon--${n}"></span>` : '');
  const wide = (it, extra = '') => (it.w ? ` style="width:${it.w}px;${extra}"` : '');

  const KEY = 'a3-editor-v1';
  const SITE = 'https://adas3-sigma.vercel.app';
  const DEVICES = { phone: { name: '휴대폰', w: 390, h: 844 }, pc: { name: 'PC', w: 1280, h: 800 } };
  const ICONS = ['', 'plus', 'minus', 'check', 'x', 'search', 'chevron', 'success'];
  const TONES = [['accent', '보라'], ['dark', '어두움'], ['light', '밝음'], ['key', '바탕']];
  const SIZES = [['sm', '작게'], ['md', '보통'], ['lg', '크게']];
  const INKS = [['text', '기본'], ['sub', '흐리게'], ['muted', '더 흐리게'], ['accent', '보라']];
  const RADII = { none: '0', m: '17px', l: '28px', top: '40px 40px 0 0', full: '40px' };

  const text = (key, label, show) => ({ kind: 'text', key, label, show });
  const pick = (key, label, opts, show) => ({ kind: 'pick', key, label, opts, show });
  const bool = (key, label, show) => ({ kind: 'bool', key, label, show });
  const range = (key, label, min, max) => ({ kind: 'range', key, label, min, max });
  const icon = (key, label) => ({ kind: 'icon', key, label });
  const picked = (key, label, from) => pick(key, label, p => list(p[from]).map((x, i) => [String(i), x]));

  const btnClass = (p, extra) => ['a3-btn', p.tone !== 'accent' && `a3-btn--${p.tone}`, p.tone !== 'key' && !p.raised && 'a3-btn--flat', p.size !== 'md' && `a3-btn--${p.size}`, extra].filter(Boolean).join(' ');
  const labeled = (cls, p, extra = '') => {
    const input = `<input type="${cls === 'a3-radio' ? 'radio' : 'checkbox'}" class="${cls}"${p.on ? ' checked' : ''}${extra}>`;
    return p.label ? `<label class="a3-label">${input}<span>${esc(p.label)}</span></label>` : input;
  };
  const SHAPES = {
    play: '<svg width="63" height="74" viewBox="-27 -33.5 63 74" stroke-linejoin="round" aria-hidden="true"><path class="a3-shape__base" d="M18 0L-9 15.59V-15.59Z" transform="translate(0 6.5)" stroke-width="35.5"/><g class="a3-shape__top"><path class="a3-shape__ring" d="M18 0L-9 15.59V-15.59Z" stroke-width="35.5"/><path class="a3-shape__face" d="M18 0L-9 15.59V-15.59Z" stroke-width="24"/></g></svg>',
    pause: '<span class="a3-btn a3-btn--lg a3-btn--bar"></span><span class="a3-btn a3-btn--lg a3-btn--bar"></span>',
  };

  /* ───────── 컴포넌트 ───────── */
  const TYPES = {
    button: {
      name: '버튼', resize: 'w',
      defaults: { text: '확인', tone: 'accent', raised: true, size: 'md', icon: '', off: false, act: '', msg: '저장되었습니다' },
      fields: [text('text', '글자'), pick('tone', '색', TONES), bool('raised', '받침', p => p.tone !== 'key'), pick('size', '크기', SIZES), icon('icon', '아이콘'), bool('off', '끄기'),
        pick('act', '누르면', [['', '없음'], ['toast', '알림 띄우기']]), text('msg', '알림 내용', p => p.act === 'toast')],
      render: (p, it) => `<button class="${btnClass(p)}"${wide(it, 'min-width:max-content')}${p.off ? ' disabled' : ''}${p.act === 'toast' ? ` data-toast="${esc(p.msg)}"` : ''}>${ico(p.icon)}${esc(p.text)}</button>`,
    },
    iconbtn: {
      name: '아이콘 버튼',
      defaults: { icon: 'plus', tone: 'key', raised: false, size: 'md', round: false },
      fields: [icon('icon', '아이콘'), pick('tone', '색', TONES), bool('raised', '받침', p => p.tone !== 'key'), pick('size', '크기', SIZES), bool('round', '둥글게')],
      render: p => `<button class="${btnClass(p, 'a3-btn--icon' + (p.round ? ' a3-btn--round' : ''))}" aria-label="${esc(p.icon)}">${ico(p.icon)}</button>`,
    },
    shape: {
      name: '모양 버튼',
      defaults: { kind: 'play' },
      fields: [pick('kind', '모양', [['play', '재생'], ['pause', '일시정지'], ['stop', '정지'], ['record', '녹화']])],
      render: p => (SHAPES[p.kind]
        ? `<button class="a3-shape" aria-label="${p.kind === 'play' ? '재생' : '일시정지'}">${SHAPES[p.kind]}</button>`
        : `<button class="a3-btn a3-btn--lg a3-btn--icon${p.kind === 'record' ? ' a3-btn--round' : ''}" aria-label="${p.kind === 'record' ? '녹화' : '정지'}"></button>`),
    },

    switch: {
      name: '스위치',
      defaults: { label: '소리', on: true },
      tile: { p: { label: '' } },
      fields: [text('label', '글자'), bool('on', '켜짐')],
      render: p => labeled('a3-switch', p),
    },
    check: {
      name: '체크박스',
      defaults: { label: '알림 받기', on: true },
      tile: { p: { label: '' } },
      fields: [text('label', '글자'), bool('on', '고름')],
      render: p => labeled('a3-check', p),
    },
    radio: {
      name: '라디오',
      defaults: { label: '매일', on: true, group: '주기' },
      tile: { p: { label: '' } },
      fields: [text('label', '글자'), bool('on', '고름'), text('group', '묶음')],
      render: p => labeled('a3-radio', p, ` name="${esc(p.group)}"`),
    },

    slider: {
      name: '슬라이드바', resize: 'w', wide: true,
      defaults: { value: 62 },
      fields: [range('value', '값', 0, 100)],
      render: (p, it) => `<a3-slider value="${+p.value || 0}"${wide(it)}></a3-slider>`,
    },
    progress: {
      name: '진행 바', resize: 'w', wide: true,
      defaults: { value: 62, loading: false },
      fields: [bool('loading', '끝을 모름'), range('value', '값', 0, 100)],
      render: (p, it) => `<div class="a3-progress${p.loading ? ' a3-progress--loading' : ''}" role="progressbar" style="--value:${+p.value || 0};${it.w ? `width:${it.w}px` : ''}"></div>`,
    },
    stepper: {
      name: '스테퍼', wide: true,
      defaults: { value: 3, min: 0, max: 9 },
      fields: [range('value', '값', 0, 99), range('min', '가장 작은 값', 0, 99), range('max', '가장 큰 값', 0, 99)],
      render: p => `<a3-stepper value="${+p.value || 0}" min="${+p.min || 0}" max="${+p.max || 0}"></a3-stepper>`,
    },
    spinner: {
      name: '써클 로딩',
      defaults: { size: 46 },
      fields: [range('size', '크기', 20, 120)],
      render: p => `<a3-spinner style="--size:${+p.size || 46}px"></a3-spinner>`,
    },
    loading: {
      name: '로딩',
      defaults: {}, fields: [],
      render: () => '<a3-loading></a3-loading>',
    },

    field: {
      name: '텍스트 필드', resize: 'w', wide: true,
      defaults: { hint: '이름', value: '' },
      fields: [text('hint', '안내 글자'), text('value', '값')],
      render: (p, it) => `<label class="a3-field"${wide(it)}><input type="text" placeholder="${esc(p.hint)}" value="${esc(p.value)}" aria-label="${esc(p.hint)}"></label>`,
    },
    search: {
      name: '검색 필드', resize: 'w', wide: true,
      defaults: { hint: '검색' },
      fields: [text('hint', '안내 글자')],
      render: (p, it) => `<label class="a3-field a3-field--search"${wide(it)}><span class="a3-icon a3-icon--search"></span><input type="search" placeholder="${esc(p.hint)}" aria-label="${esc(p.hint)}"></label>`,
    },

    select: {
      name: '드롭다운', resize: 'w', wide: true,
      defaults: { items: '항목 1, 항목 2, 항목 3', pick: '0' },
      fields: [text('items', '항목'), picked('pick', '고른 항목', 'items')],
      render: (p, it) => `<a3-select value="${esc(p.pick)}"${wide(it)}>${list(p.items).map((x, i) => `<a3-option value="${i}">${esc(x)}</a3-option>`).join('')}</a3-select>`,
    },
    segment: {
      name: '세그먼트', resize: 'w', wide: true,
      defaults: { items: '전체, 진행 중, 완료', pick: '0' },
      fields: [text('items', '항목'), picked('pick', '고른 항목', 'items')],
      render: (p, it) => `<a3-segment value="${esc(p.pick)}" style="max-width:${DEVICES[doc.device].w - 32}px;${it.w ? `width:${it.w}px;min-width:0` : ''}">${list(p.items).map((x, i) => `<button value="${i}">${esc(x)}</button>`).join('')}</a3-segment>`,
    },
    chip: {
      name: '칩',
      defaults: { text: '디자인', on: false, x: false },
      fields: [text('text', '글자'), bool('on', '고름'), bool('x', '지우기 버튼')],
      render: p => (p.x
        ? `<span class="a3-chip${p.on ? ' a3-chip--selected' : ''}">${esc(p.text)}<button class="a3-chip__x" aria-label="지우기"><span class="a3-icon a3-icon--x"></span></button></span>`
        : `<button class="a3-chip" aria-pressed="${!!p.on}">${esc(p.text)}</button>`),
    },

    badge: {
      name: '뱃지',
      defaults: { text: '3', dot: false },
      fields: [bool('dot', '점'), text('text', '글자', p => !p.dot)],
      render: p => (p.dot ? '<span class="a3-badge a3-badge--dot"></span>' : `<span class="a3-badge">${esc(p.text)}</span>`),
    },
    toast: {
      name: '알림', wide: true,
      defaults: { text: '저장되었습니다', icon: 'success' },
      fields: [text('text', '글자'), icon('icon', '아이콘')],
      render: p => `<div class="a3-toast">${ico(p.icon)}<span>${esc(p.text)}</span></div>`,
    },
    dialog: {
      name: '대화상자', resize: 'w', wide: true, tall: true, w: 332,
      defaults: { title: '삭제하시겠습니까?', body: '삭제한 항목은 되돌릴 수 없습니다', cancel: '취소', ok: '삭제' },
      fields: [text('title', '제목'), text('body', '설명'), text('cancel', '왼쪽 버튼'), text('ok', '오른쪽 버튼')],
      render: (p, it) => `<div class="a3-dialog" role="dialog" style="margin:0;width:${it.w || 332}px"><h3>${esc(p.title)}</h3>${p.body ? `<p>${esc(p.body)}</p>` : ''}<div class="a3-dialog__actions">${p.cancel ? `<button class="a3-btn a3-btn--key">${esc(p.cancel)}</button>` : ''}${p.ok ? `<button class="a3-btn">${esc(p.ok)}</button>` : ''}</div></div>`,
    },

    heading: {
      name: '제목', resize: 'w',
      defaults: { text: '제목', size: '28' },
      fields: [text('text', '글자'), pick('size', '크기', [['22', '22'], ['28', '28'], ['36', '36']])],
      render: (p, it) => `<div style="${it.w ? `width:${it.w}px;` : 'white-space:nowrap;'}padding-top:var(--a3-nudge);color:var(--a3-text);font:700 ${+p.size || 28}px/1.25 var(--a3-font)">${esc(p.text)}</div>`,
    },
    text: {
      name: '글자', resize: 'w',
      defaults: { text: '글자', size: '18', ink: 'text' },
      fields: [text('text', '글자'), pick('size', '크기', [['13', '13'], ['16', '16'], ['18', '18'], ['22', '22']]), pick('ink', '색', INKS)],
      render: (p, it) => `<div style="${it.w ? `width:${it.w}px;` : 'white-space:nowrap;'}padding-top:var(--a3-nudge);color:var(--a3-${safe(p.ink) || 'text'});font:500 ${+p.size || 18}px/1.3 var(--a3-font)">${esc(p.text)}</div>`,
    },
    icon: {
      name: '아이콘',
      defaults: { name: 'star', size: 24, ink: 'text' },
      fields: [text('name', 'Font Awesome 이름'), range('size', '크기', 12, 96), pick('ink', '색', INKS)],
      render: p => `<i class="fa-solid fa-${safe(p.name) || 'star'}" style="font-size:${+p.size || 24}px;color:var(--a3-${safe(p.ink) || 'text'})"></i>`,
    },
    box: {
      name: '칸', resize: 'wh', back: true, wide: true, w: 358, h: 160,
      defaults: { radius: 'top', fill: 'card' },
      tile: { w: 150, h: 58, p: { fill: 'key' } },
      fields: [pick('radius', '모서리', [['top', '위만 둥글게'], ['full', '모두 둥글게'], ['l', '조금 둥글게'], ['m', '키만큼'], ['none', '각지게']]),
        pick('fill', '색', [['card', '칸'], ['bg', '바탕'], ['key', '키'], ['slot', '홈'], ['accent', '보라'], ['sel', '연보라']])],
      render: (p, it) => `<div style="width:${it.w || 358}px;height:${it.h || 160}px;border-radius:${RADII[p.radius] || 0};background:var(--a3-${safe(p.fill) || 'card'})"></div>`,
    },
    sections: {
      name: '섹션', resize: 'w', back: true, wide: true, w: 358,
      defaults: { heights: '152, 140, 160', round: 'top', fill: 'card' },
      tile: { w: 150, p: { heights: '18, 12, 14', fill: 'key' } },
      fields: [text('heights', '칸 높이'), pick('round', '모서리', [['top', '첫 칸 위만'], ['both', '위아래'], ['square', '각지게']]),
        pick('fill', '색', [['card', '칸'], ['bg', '바탕'], ['key', '키'], ['slot', '홈']])],
      render: (p, it) => {
        const hs = list(p.heights).map(h => Math.max(8, Math.min(2000, parseInt(h, 10) || 0))).filter(Boolean);
        const big = (it.w || 358) >= 200 ? '' : '--a3-section-r:12px;';
        return `<div class="a3-sections${p.round === 'both' ? ' a3-sections--both' : p.round === 'square' ? ' a3-sections--square' : ''}" style="${big}width:${it.w || 358}px">${(hs.length ? hs : [160]).map(h => `<div class="a3-section" style="height:${h}px;padding:0;background:var(--a3-${safe(p.fill) || 'card'})"></div>`).join('')}</div>`;
      },
    },
    nav: {
      name: '사이드바', wide: true, tall: true,
      defaults: { items: '홈, 검색, 설정', icons: 'house, magnifying-glass, gear', pick: '0' },
      fields: [text('items', '항목'), text('icons', 'Font Awesome 이름'), picked('pick', '고른 항목', 'items')],
      render: p => {
        const icons = list(p.icons);
        return `<a3-nav>${list(p.items).map((x, i) => `<a${String(i) === String(p.pick) ? ' aria-current="page"' : ''}>${icons[i] ? `<i class="fa-solid fa-${safe(icons[i])}"></i>` : ''}${esc(x)}</a>`).join('')}</a3-nav>`;
      },
    },
  };
  const GROUPS = [
    ['버튼', ['button', 'iconbtn', 'shape']],
    ['선택', ['switch', 'check', 'radio']],
    ['값', ['slider', 'progress', 'stepper', 'spinner', 'loading']],
    ['입력', ['field', 'search']],
    ['고르기', ['select', 'segment', 'chip']],
    ['표시', ['badge', 'toast', 'dialog']],
    ['배치', ['heading', 'text', 'icon', 'sections', 'box', 'nav']],
  ];

  /* ───────── 문서 ───────── */
  const make = (type, x, y, p, size) => {
    const t = TYPES[type];
    return { type, x, y, ...(t.w ? { w: t.w } : {}), ...(t.h ? { h: t.h } : {}), ...size, p: { ...t.defaults, ...p } };
  };
  const SAMPLES = {
    phone: () => ({
      theme: 'dark',
      items: [
        make('sections', 16, 104, { heights: '152, 140, 160' }, { w: 358 }),
        make('heading', 40, 44, { text: '설정' }),
        make('text', 40, 134, { text: '소리' }),
        make('switch', 259, 123, { label: '', on: true }),
        make('text', 40, 198, { text: '진동' }),
        make('switch', 259, 187, { label: '', on: false }),
        make('text', 40, 288, { text: '밝기', size: '16', ink: 'sub' }),
        make('slider', 40, 332, { value: 62 }, { w: 310 }),
        make('text', 40, 436, { text: '화면', size: '16', ink: 'sub' }),
        make('segment', 40, 476, { items: '밝게, 어둡게, 자동', pick: '1' }, { w: 310 }),
        make('button', 16, 752, { text: '저장', act: 'toast' }, { w: 358 }),
      ],
    }),
    pc: () => ({
      theme: 'light',
      items: [
        make('sections', 232, 40, { heights: '216, 200, 328' }, { w: 1008 }),
        make('nav', 40, 56, { items: '홈, 작업, 설정', icons: 'house, list-check, gear' }),
        make('heading', 268, 72, { text: '오늘 할 일' }),
        make('search', 868, 68, {}, { w: 220 }),
        make('button', 1104, 68, { text: '추가', raised: false, icon: 'plus' }),
        make('segment', 268, 148, {}, { w: 320 }),
        make('chip', 616, 162, { text: '디자인' }),
        make('chip', 696, 162, { text: '개발', on: true }),
        make('chip', 760, 162, { text: '영상' }),
        make('heading', 268, 296, { text: '진행', size: '22' }),
        make('progress', 268, 352, { value: 62 }, { w: 420 }),
        make('slider', 268, 400, { value: 62 }, { w: 420 }),
        make('stepper', 1050, 352),
        make('heading', 268, 504, { text: '알림', size: '22' }),
        make('switch', 261, 552, { label: '소리', on: true }),
        make('switch', 261, 616, { label: '진동', on: false }),
        make('check', 520, 552, { label: '알림 받기', on: true }),
        make('check', 520, 616, { label: '자동 저장', on: false }),
        make('field', 268, 704, { hint: '이름' }, { w: 280 }),
        make('button', 564, 704, { text: '저장', act: 'toast' }),
      ],
    }),
  };

  let doc;
  let sel = null, live = false, zoom = 1, fit = true, clip = null;
  const cur = () => doc.screens[doc.device];
  const item = id => (id ? cur().items.find(x => x.id === id) : null);
  const uid = () => 'i' + (doc.n = (doc.n || 0) + 1);
  const stamp = screen => { screen.items.forEach(it => { it.id = uid(); }); return screen; };

  function fresh() {
    doc = { device: 'phone', grid: true, n: 0, screens: {} };
    doc.screens.phone = stamp(SAMPLES.phone());
    doc.screens.pc = stamp(SAMPLES.pc());
    return doc;
  }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (!d || !d.screens || !d.screens.phone || !d.screens.pc) return null;
      for (const k of ['phone', 'pc']) {
        const s = d.screens[k];
        s.theme = s.theme === 'light' ? 'light' : 'dark';
        s.items = (s.items || []).filter(it => TYPES[it.type]).map(it => ({ ...it, p: { ...TYPES[it.type].defaults, ...it.p } }));
      }
      if (!DEVICES[d.device]) d.device = 'phone';
      return d;
    } catch (e) { return null; }
  }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(doc)); } catch (e) {} };

  /* ───────── 되돌리기 ───────── */
  let hist = [], hi = -1, timer = 0;
  function commit() {
    clearTimeout(timer); timer = 0;
    const s = JSON.stringify(doc);
    if (hist[hi] !== s) {
      hist = hist.slice(0, hi + 1);
      hist.push(s);
      if (hist.length > 120) hist.shift();
      hi = hist.length - 1;
      save();
    }
    syncTop();
  }
  const later = () => { clearTimeout(timer); timer = setTimeout(commit, 450); };
  const flush = () => { if (timer) commit(); };
  function travel(d) {
    flush();
    if (!hist[hi + d]) return;
    hi += d;
    doc = JSON.parse(hist[hi]);
    if (!item(sel)) sel = null;
    save();
    seg.setAttribute('value', doc.device);
    renderScreen();
    drawPanel();
    syncTop();
  }

  /* ───────── 화면 그리기 ───────── */
  const ed = $('#ed'), stage = $('#stage'), box = $('#box'), dev = $('#dev'), screen = $('#screen'), layer = $('#layer'), ov = $('#ov'), pal = $('#pal'), pp = $('#pp'), seg = $('#device');
  const elOf = id => layer.querySelector(`.it[data-id="${id}"]`);

  function makeEl(it) {
    const e = document.createElement('div');
    e.className = 'it';
    e.dataset.id = it.id;
    e.style.left = it.x + 'px';
    e.style.top = it.y + 'px';
    e.innerHTML = TYPES[it.type].render(it.p, it);
    return e;
  }
  function refresh(it) {
    const e = elOf(it.id);
    if (!e) return;
    e.style.left = it.x + 'px';
    e.style.top = it.y + 'px';
    e.innerHTML = TYPES[it.type].render(it.p, it);
  }
  function place(it) {
    const e = elOf(it.id);
    if (!e) return;
    e.style.left = it.x + 'px';
    e.style.top = it.y + 'px';
  }
  function renderScreen() {
    const d = DEVICES[doc.device], s = cur();
    dev.className = 'dev dev--' + doc.device;
    screen.style.width = d.w + 'px';
    screen.style.height = d.h + 'px';
    screen.setAttribute('data-a3-theme', s.theme);
    screen.querySelector(':scope > .a3-toasts')?.remove();
    layer.replaceChildren(...s.items.map(makeEl));
    fitStage();
    drawSel();
  }
  function fitStage() {
    const d = DEVICES[doc.device];
    const fw = d.w + 20, fh = d.h + 20 + (doc.device === 'pc' ? 38 : 0);
    if (fit) zoom = clamp(Math.floor(Math.min((stage.clientWidth - 80) / fw, (stage.clientHeight - 80) / fh) * 100) / 100, .2, 1);
    box.style.width = fw * zoom + 'px';
    box.style.height = fh * zoom + 'px';
    dev.style.transform = `scale(${zoom})`;
    screen.style.setProperty('--z', zoom);
    $('#zfit').textContent = Math.round(zoom * 100) + '%';
  }

  /* 고른 것 둘레의 상자와 손잡이 */
  let selBox = null;
  function drawSel() {
    const it = !live && item(sel);
    const e = it && elOf(it.id);
    if (!e) { selBox?.remove(); selBox = null; return; }
    const r = TYPES[it.type].resize;
    const hs = r === 'wh' ? 'nw,n,ne,e,se,s,sw,w' : r === 'w' ? 'w,e' : '';
    if (!selBox || !selBox.isConnected || selBox.dataset.sig !== it.id + hs) {
      selBox?.remove();
      selBox = document.createElement('div');
      selBox.className = 'sel';
      selBox.dataset.sig = it.id + hs;
      selBox.innerHTML = hs ? hs.split(',').map(h => `<i data-h="${h}"></i>`).join('') : '';
      ov.append(selBox);
    }
    const o = 6 / zoom;
    Object.assign(selBox.style, { left: e.offsetLeft - o + 'px', top: e.offsetTop - o + 'px', width: e.offsetWidth + o * 2 + 'px', height: e.offsetHeight + o * 2 + 'px' });
  }
  function guides(gx, gy) {
    ov.querySelectorAll('.guide').forEach(g => g.remove());
    if (gx != null) { const g = document.createElement('div'); g.className = 'guide guide--v'; g.style.left = gx + 'px'; ov.append(g); }
    if (gy != null) { const g = document.createElement('div'); g.className = 'guide guide--h'; g.style.top = gy + 'px'; ov.append(g); }
  }
  function select(id) {
    if (sel === id) return;
    flush();
    sel = id;
    drawSel();
    drawPanel();
  }

  /* ───────── 맞추기 ───────── */
  const grid = v => Math.round(v / 8) * 8;
  function snap(b, skip, ev) {
    const out = { x: b.x, y: b.y, gx: null, gy: null };
    if (ev.altKey) return out;
    const d = DEVICES[doc.device];
    const T = 6 / zoom;
    const xs = [0, d.w / 2, d.w], ys = [0, d.h / 2, d.h];
    for (const e of layer.children) {
      if (e.dataset.id === skip) continue;
      xs.push(e.offsetLeft, e.offsetLeft + e.offsetWidth / 2, e.offsetLeft + e.offsetWidth);
      ys.push(e.offsetTop, e.offsetTop + e.offsetHeight / 2, e.offsetTop + e.offsetHeight);
    }
    const near = (v, size, targets) => {
      let best = null;
      for (const off of [0, size / 2, size]) for (const t of targets) {
        const dd = t - (v + off);
        if (Math.abs(dd) <= T && (!best || Math.abs(dd) < Math.abs(best.d))) best = { d: dd, t };
      }
      return best;
    };
    const sx = near(b.x, b.w, xs), sy = near(b.y, b.h, ys);
    if (sx) { out.x = b.x + sx.d; out.gx = sx.t; } else if (doc.grid) out.x = grid(b.x);
    if (sy) { out.y = b.y + sy.d; out.gy = sy.t; } else if (doc.grid) out.y = grid(b.y);
    return out;
  }
  const point = e => {
    const r = screen.getBoundingClientRect();
    return { x: (e.clientX - r.left) / zoom, y: (e.clientY - r.top) / zoom };
  };
  function drag(move, end) {
    const up = ev => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      document.body.classList.remove('is-dragging');
      end(ev);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  }

  /* ───────── 옮기기, 크기 바꾸기 ───────── */
  layer.addEventListener('pointerdown', e => {
    if (live || e.button) return;
    document.activeElement?.blur?.();
    const el = e.target.closest('.it');
    if (!el) return select(null);
    select(el.dataset.id);
    const it = item(sel);
    const p0 = point(e), o = { x: it.x, y: it.y };
    let moved = false;
    drag(ev => {
      const p = point(ev);
      const dx = p.x - p0.x, dy = p.y - p0.y;
      if (!moved && Math.hypot(dx, dy) * zoom < 3) return;
      moved = true;
      const s = snap({ x: o.x + dx, y: o.y + dy, w: el.offsetWidth, h: el.offsetHeight }, it.id, ev);
      it.x = Math.round(s.x);
      it.y = Math.round(s.y);
      place(it);
      drawSel();
      guides(s.gx, s.gy);
      syncGeom();
    }, () => {
      guides();
      if (moved) commit();
    });
  });
  layer.addEventListener('dblclick', e => {
    if (live || !e.target.closest('.it')) return;
    const input = pp.querySelector('input[type="text"][data-k]:not([data-k^="@"])');
    if (input) { input.focus(); input.select(); }
  });
  stage.addEventListener('pointerdown', e => { if (!live && !e.target.closest('.dev')) select(null); });

  ov.addEventListener('pointerdown', e => {
    const h = e.target.dataset?.h;
    const it = item(sel);
    if (!h || !it || e.button) return;
    e.preventDefault();
    e.stopPropagation();
    const el = elOf(it.id);
    const o = { x: it.x, y: it.y, w: el.offsetWidth, h: el.offsetHeight };
    const p0 = point(e);
    const both = TYPES[it.type].resize === 'wh';
    const snapTo = (v, ev) => (doc.grid && !ev.altKey ? grid(v) : Math.round(v));
    let moved = false;
    drag(ev => {
      const p = point(ev);
      const dx = p.x - p0.x, dy = p.y - p0.y;
      if (!moved && Math.hypot(dx, dy) * zoom < 2) return;
      moved = true;
      let l = o.x, r = o.x + o.w, t = o.y, b = o.y + o.h;
      if (h.includes('e')) r = Math.max(l + 16, snapTo(r + dx, ev));
      if (h.includes('w')) l = Math.min(r - 16, snapTo(l + dx, ev));
      if (both && h.includes('s')) b = Math.max(t + 16, snapTo(b + dy, ev));
      if (both && h.includes('n')) t = Math.min(b - 16, snapTo(t + dy, ev));
      it.x = l; it.w = r - l;
      if (both) { it.y = t; it.h = b - t; }
      refresh(it);
      if (el.offsetWidth > it.w) {
        it.w = el.offsetWidth;
        if (h.includes('w')) { it.x = r - it.w; place(it); }
      }
      drawSel();
      syncGeom();
    }, () => { if (moved) commit(); });
  });

  /* ───────── 컴포넌트 목록에서 끌어 놓기 ───────── */
  const tileItem = type => {
    const t = TYPES[type], o = t.tile || {};
    return { ...make(type, 0, 0, o.p), ...(o.w ? { w: o.w, h: o.h } : {}) };
  };
  function buildPalette() {
    pal.innerHTML = GROUPS.map(([name, keys]) => {
      let col = 0;
      return `<h3>${name}</h3><div class="pal__grid">${keys.map((k, i) => {
        const t = TYPES[k], it = tileItem(k);
        /* 혼자 남는 칸은 한 줄을 다 쓴다 */
        const alone = col === 0 && (i === keys.length - 1 || TYPES[keys[i + 1]].wide);
        const full = t.wide || alone;
        col = full ? 0 : (col + 1) % 2;
        return `<div class="tile${full ? ' tile--wide' : ''}${t.tall ? ' tile--tall' : ''}" role="button" tabindex="0" data-type="${k}"><div class="tile__view"><div class="tile__in a3-real">${t.render(it.p, it)}</div></div><div class="tile__name">${t.name}</div></div>`;
      }).join('')}</div>`;
    }).join('');
    scaleTiles();
  }
  /* 미리보기는 모두 같은 배율, 넘치는 것만 더 줄인다 */
  function scaleTiles() {
    pal.querySelectorAll('.tile__in').forEach(n => {
      const v = n.parentElement;
      if (!n.offsetWidth || !v.clientWidth) return;
      n.style.setProperty('--s', Math.min(.72, (v.clientWidth - 24) / n.offsetWidth, (v.clientHeight - 16) / n.offsetHeight).toFixed(3));
    });
  }
  function add(type, x, y) {
    const t = TYPES[type], s = cur(), d = DEVICES[doc.device];
    const it = { id: uid(), ...make(type, 0, 0) };
    if (it.w) it.w = Math.min(it.w, d.w - 32);
    const e = makeEl(it);
    if (t.back) { s.items.unshift(it); layer.prepend(e); } else { s.items.push(it); layer.append(e); }
    if (x == null) {
      x = grid((d.w - e.offsetWidth) / 2);
      y = grid((d.h - e.offsetHeight) / 2);
      while (s.items.some(o => o !== it && o.x === x && o.y === y)) { x += 16; y += 16; }
    }
    it.x = x; it.y = y;
    place(it);
    sel = null;
    select(it.id);
    commit();
  }
  pal.addEventListener('pointerdown', e => {
    const tile = e.target.closest('.tile');
    if (!tile || e.button || live) return;
    const type = tile.dataset.type;
    const p0 = { x: e.clientX, y: e.clientY };
    let g = null, pos = null;
    drag(ev => {
      if (!g) {
        if (Math.hypot(ev.clientX - p0.x, ev.clientY - p0.y) < 5) return;
        const it = make(type, 0, 0);
        if (it.w) it.w = Math.min(it.w, DEVICES[doc.device].w - 32);
        g = document.createElement('div');
        g.className = 'ghost a3-real';
        g.setAttribute('data-a3-theme', cur().theme);
        g.innerHTML = TYPES[type].render(it.p, it);
        g.style.transform = `scale(${zoom})`;
        document.body.append(g);
        g._w = g.offsetWidth; g._h = g.offsetHeight;
        document.body.classList.add('is-dragging');
      }
      const r = screen.getBoundingClientRect();
      const inside = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom;
      let x = (ev.clientX - r.left) / zoom - g._w / 2, y = (ev.clientY - r.top) / zoom - g._h / 2;
      if (inside) {
        const s = snap({ x, y, w: g._w, h: g._h }, null, ev);
        x = Math.round(s.x); y = Math.round(s.y);
        guides(s.gx, s.gy);
      } else guides();
      g.style.left = r.left + x * zoom + 'px';
      g.style.top = r.top + y * zoom + 'px';
      pos = inside ? { x, y } : null;
    }, () => {
      guides();
      if (!g) return add(type);            /* 끌지 않고 누르기만 하면 가운데에 놓는다 */
      g.remove();
      if (pos) add(type, pos.x, pos.y);
    });
  });
  pal.addEventListener('keydown', e => {
    const tile = e.target.closest('.tile');
    if (tile && !live && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); add(tile.dataset.type); }
  });

  /* ───────── 속성 ───────── */
  const num = (k, label, v) => `<label class="a3-field"><span>${label}</span><input type="text" inputmode="numeric" data-k="${k}" value="${Math.round(v)}" autocomplete="off"></label>`;
  const AL = {
    l: ['왼쪽에 맞추기', 'M1 1h2v14H1zM5 3h9v4H5zM5 9h6v4H5z'], c: ['가로 가운데에 맞추기', 'M7 1h2v14H7zM2 3h12v4H2zM4 9h8v4H4z'], r: ['오른쪽에 맞추기', 'M13 1h2v14h-2zM2 3h9v4H2zM5 9h6v4H5z'],
    t: ['위에 맞추기', 'M1 1h14v2H1zM3 5h4v9H3zM9 5h4v6H9z'], m: ['세로 가운데에 맞추기', 'M1 7h14v2H1zM3 2h4v12H3zM9 4h4v8H9z'], b: ['아래에 맞추기', 'M1 13h14v2H1zM3 2h4v9H3zM9 5h4v6H9z'],
  };
  const tool = (act, label, inner) => `<button type="button" class="a3-btn a3-btn--key a3-btn--icon" data-do="${act}" aria-label="${label}" title="${label}">${inner}</button>`;

  function fieldHTML(f, p) {
    const v = p[f.key], k = `data-k="${f.key}"`;
    if (f.kind === 'text') return `<div class="pr pr--stack"><span>${f.label}</span><label class="a3-field"><input type="text" ${k} value="${esc(v)}" spellcheck="false" autocomplete="off"></label></div>`;
    if (f.kind === 'bool') return `<label class="pr"><span>${f.label}</span><input type="checkbox" class="a3-switch" ${k}${v ? ' checked' : ''}></label>`;
    if (f.kind === 'range') return `<div class="pr pr--stack"><span>${f.label}<output>${+v || 0}</output></span><a3-slider ${k} value="${+v || 0}" min="${f.min}" max="${f.max}" aria-label="${f.label}"></a3-slider></div>`;
    if (f.kind === 'icon') return `<div class="pr pr--stack"><span>${f.label}</span><div class="icons" ${k}>${ICONS.map(n => `<button type="button" class="a3-btn a3-btn--key a3-btn--icon" data-v="${n}" aria-pressed="${n === v}" aria-label="${n || '없음'}">${n ? ico(n) : '<i class="fa-solid fa-ban"></i>'}</button>`).join('')}</div></div>`;
    const opts = typeof f.opts === 'function' ? f.opts(p) : f.opts;
    return `<div class="pr"><span>${f.label}</span><a3-select ${k} value="${esc(v)}" aria-label="${f.label}">${opts.map(([a, b]) => `<a3-option value="${esc(a)}">${esc(b)}</a3-option>`).join('')}</a3-select></div>`;
  }
  const shown = it => TYPES[it.type].fields.filter(f => !f.show || f.show(it.p));
  const sigOf = it => it.id + '|' + shown(it).map(f => f.key + (typeof f.opts === 'function' ? ':' + f.opts(it.p).join('/') : '')).join(',');

  function drawPanel() {
    const it = item(sel);
    if (!it) {
      pp.dataset.sig = '';
      pp.innerHTML = `<h2>화면</h2>
        <section>
          <label class="pr"><span>어둡게</span><input type="checkbox" class="a3-switch" data-k="$dark"${cur().theme === 'dark' ? ' checked' : ''}></label>
          <label class="pr"><span>격자에 맞추기</span><input type="checkbox" class="a3-switch" data-k="$grid"${doc.grid ? ' checked' : ''}></label>
        </section>
        <section class="acts acts--fill">
          <button type="button" class="a3-btn a3-btn--key" data-do="sample">견본 불러오기</button>
          <button type="button" class="a3-btn a3-btn--key" data-do="clear">비우기</button>
        </section>`;
      return;
    }
    const t = TYPES[it.type], e = elOf(it.id), fs = shown(it);
    pp.dataset.sig = sigOf(it);
    pp.innerHTML = `<h2>${t.name}</h2>
      ${fs.length ? `<section>${fs.map(f => fieldHTML(f, it.p)).join('')}</section>` : ''}
      <section class="pg">${num('@x', 'X', it.x)}${num('@y', 'Y', it.y)}${t.resize ? num('@w', '너비', e.offsetWidth) : ''}${t.resize === 'wh' ? num('@h', '높이', it.h ?? e.offsetHeight) : ''}</section>
      <section class="acts al">${Object.entries(AL).map(([k, [label, d]]) => tool('al-' + k, label, `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`)).join('')}</section>
      <section class="acts">
        ${tool('dup', '복제', '<i class="fa-solid fa-clone"></i>')}${tool('front', '맨 앞으로', '<i class="fa-solid fa-arrow-up"></i>')}${tool('back', '맨 뒤로', '<i class="fa-solid fa-arrow-down"></i>')}${tool('del', '삭제', '<i class="fa-solid fa-trash"></i>')}
      </section>`;
  }
  /* 끌어서 옮기는 동안 숫자 칸만 따라오게 */
  function syncGeom() {
    const it = item(sel), e = it && elOf(it.id);
    if (!e) return;
    const vals = { '@x': it.x, '@y': it.y, '@w': e.offsetWidth, '@h': it.h ?? e.offsetHeight };
    for (const k in vals) {
      const input = pp.querySelector(`[data-k="${k}"]`);
      if (input && input !== document.activeElement) input.value = Math.round(vals[k]);
    }
  }
  pp.addEventListener('input', e => {
    const t = e.target.closest('[data-k]');
    if (!t) return;
    const k = t.dataset.k;
    const val = t.type === 'checkbox' ? t.checked : t.value;
    if (k === '$dark') { cur().theme = val ? 'dark' : 'light'; screen.setAttribute('data-a3-theme', cur().theme); return commit(); }
    if (k === '$grid') { doc.grid = !!val; return commit(); }
    const it = item(sel);
    if (!it) return;
    if (k[0] === '@') {
      const n = parseInt(val, 10);
      if (!Number.isFinite(n)) return;
      const a = k.slice(1);
      it[a] = a === 'w' || a === 'h' ? Math.max(8, n) : n;
      refresh(it);
      drawSel();
      return later();
    }
    const isSlider = t.localName === 'a3-slider';
    it.p[k] = isSlider ? +val : val;
    if (isSlider) t.parentElement.querySelector('output').textContent = val;
    refresh(it);
    if (it.type === 'segment' && it.w) {
      const sg = elOf(it.id).querySelector('a3-segment');
      if (sg.hasAttribute('data-tight')) {
        sg.style.width = 'max-content';
        const dw = DEVICES[doc.device].w;
        it.w = Math.min(Math.ceil(sg.offsetWidth) + 1, dw - 32);
        if (it.x + it.w > dw - 16) it.x = Math.max(16, dw - 16 - it.w);
        refresh(it);
      }
    }
    drawSel();
    syncGeom();
    if (pp.dataset.sig !== sigOf(it)) {
      /* 보이는 칸이 달라지면 다시 그리되, 쓰고 있던 자리는 지킨다 */
      const a = document.activeElement, fk = a?.dataset?.k, at = a?.selectionStart;
      drawPanel();
      const again = fk && pp.querySelector(`input[data-k="${fk}"]`);
      if (again) { again.focus(); try { again.setSelectionRange(at, at); } catch (err) {} }
    }
    if (t.type === 'checkbox' || t.localName === 'a3-select') commit(); else later();
  });
  pp.addEventListener('click', e => {
    const it = item(sel);
    const v = e.target.closest('.icons [data-v]');
    if (v && it) {
      it.p[v.parentElement.dataset.k] = v.dataset.v;
      v.parentElement.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b === v));
      refresh(it);
      drawSel();
      return commit();
    }
    const b = e.target.closest('[data-do]');
    if (b) act(b.dataset.do);
  });

  function act(name) {
    const s = cur(), d = DEVICES[doc.device];
    if (name === 'sample') { s.items = stamp(SAMPLES[doc.device]()).items; s.theme = SAMPLES[doc.device]().theme; sel = null; renderScreen(); drawPanel(); return commit(); }
    if (name === 'clear') return adas3.open('clear');
    const it = item(sel), e = it && elOf(it.id);
    if (!it) return;
    const i = s.items.indexOf(it);
    if (name === 'del') { s.items.splice(i, 1); e.remove(); sel = null; drawSel(); drawPanel(); return commit(); }
    if (name === 'dup') return paste(it);
    if (name === 'front' || name === 'back') {
      s.items.splice(i, 1);
      if (name === 'front') { s.items.push(it); layer.append(e); } else { s.items.unshift(it); layer.prepend(e); }
      return commit();
    }
    if (name.startsWith('al-')) {
      const w = e.offsetWidth, h = e.offsetHeight;
      const to = { l: ['x', 0], c: ['x', (d.w - w) / 2], r: ['x', d.w - w], t: ['y', 0], m: ['y', (d.h - h) / 2], b: ['y', d.h - h] }[name.slice(3)];
      it[to[0]] = Math.round(to[1]);
      place(it); drawSel(); syncGeom();
      return commit();
    }
  }
  function paste(src) {
    if (!src) return;
    const it = JSON.parse(JSON.stringify(src));
    it.id = uid();
    it.x += 16; it.y += 16;
    cur().items.push(it);
    layer.append(makeEl(it));
    sel = null;
    select(it.id);
    commit();
  }
  $('#clear').addEventListener('close', e => {
    if (e.target.returnValue !== 'ok') return;
    e.target.returnValue = '';
    cur().items = [];
    sel = null;
    renderScreen(); drawPanel(); commit();
  });

  /* ───────── 위쪽 ───────── */
  function syncTop() {
    $('#undo').disabled = hi <= 0;
    $('#redo').disabled = hi >= hist.length - 1;
  }
  $('#undo').addEventListener('click', () => travel(-1));
  $('#redo').addEventListener('click', () => travel(1));
  seg.addEventListener('change', () => {
    if (seg.value === doc.device) return;
    flush();
    doc.device = seg.value;
    sel = null; fit = true;
    renderScreen(); drawPanel(); commit();
  });
  const setZoom = z => { fit = false; zoom = clamp(Math.round(z * 10) / 10, .2, 2); fitStage(); drawSel(); };
  $('#zout').addEventListener('click', () => setZoom(zoom - .1));
  $('#zin').addEventListener('click', () => setZoom(zoom + .1));
  $('#zfit').addEventListener('click', () => { fit = true; fitStage(); drawSel(); });
  stage.addEventListener('wheel', e => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    setZoom(zoom + (e.deltaY < 0 ? .1 : -.1));
  }, { passive: false });

  const liveBox = $('#live');
  function setLive(on) {
    live = on;
    liveBox.checked = on;
    ed.classList.toggle('is-live', on);
    screen.classList.toggle('is-live', on);
    /* 편집 중에는 조용히, 눌러 볼 때만 소리를 낸다 */
    screen.setAttribute('data-a3-sound', on ? 'on' : 'off');
    if (on) { flush(); sel = null; drawSel(); drawPanel(); } else renderScreen();
  }
  liveBox.addEventListener('change', () => setLive(liveBox.checked));
  screen.addEventListener('click', e => {
    if (!live) return;
    const b = e.target.closest('[data-toast]');
    if (b) adas3.toast(b.dataset.toast, { into: screen });
    const chip = e.target.closest('button.a3-chip');
    if (chip) chip.setAttribute('aria-pressed', chip.getAttribute('aria-pressed') !== 'true');
  });

  const themeBtn = $('#theme');
  const paintTheme = () => { themeBtn.firstElementChild.className = 'fa-solid ' + (document.documentElement.getAttribute('data-a3-theme') === 'light' ? 'fa-sun' : 'fa-moon'); };
  themeBtn.addEventListener('click', () => {
    const name = document.documentElement.getAttribute('data-a3-theme') === 'light' ? 'dark' : 'light';
    adas3.setTheme(name);
    try { localStorage.setItem('a3-theme', name); } catch (e) {}
    paintTheme();
  });

  /* ───────── 내보내기 ───────── */
  function exportHTML() {
    const d = DEVICES[doc.device], s = cur();
    const types = new Set(s.items.map(it => it.type));
    const fa = types.has('icon') || types.has('nav');
    const toast = s.items.some(it => it.type === 'button' && it.p.act === 'toast');
    const rows = s.items.map(it => `    <div style="left:${it.x}px;top:${it.y}px">${TYPES[it.type].render(it.p, it)}</div>`).join('\n');
    return `<!doctype html>
<html lang="ko" data-a3-theme="${s.theme}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>adas3</title>
${fa ? `<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/fontawesome.min.css">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.7.2/css/solid.min.css">
` : ''}<link rel="stylesheet" href="${SITE}/adas3.css">
<style>
  body { margin: 0; background: var(--a3-bg); color: var(--a3-text); font: 500 16px/1.5 var(--a3-font); }
  .screen { position: relative; width: ${d.w}px; height: ${d.h}px; margin: 0 auto; overflow: hidden; }
  .screen > div { position: absolute; display: flex; }
</style>
</head>
<body>
  <div class="screen">
${rows}
  </div>
<script src="${SITE}/adas3.js"><\/script>
${toast ? `<script>
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-toast]');
    if (b) adas3.toast(b.dataset.toast);
  });
<\/script>
` : ''}</body>
</html>
`;
  }
  $('#export').addEventListener('click', () => {
    flush();
    $('#code').textContent = exportHTML();
    $('#code').scrollTop = 0;
    adas3.open('exp');
  });
  $('#copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText($('#code').textContent);
      $('#copy').textContent = '복사됨';
      setTimeout(() => { $('#copy').textContent = '복사'; }, 1400);
    } catch (e) {
      const r = document.createRange();
      r.selectNodeContents($('#code'));
      getSelection().removeAllRanges();
      getSelection().addRange(r);
    }
  });
  $('#save').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([$('#code').textContent], { type: 'text/html' }));
    a.download = `adas3-${doc.device}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });

  /* ───────── 키보드 ───────── */
  addEventListener('keydown', e => {
    const t = e.target;
    if (t.closest?.('dialog')) return;
    if (e.key === 'Escape') { if (live) setLive(false); else select(null); return; }
    if (live || t.matches?.('input, textarea, a3-select, a3-slider') || t.closest?.('a3-select')) return;
    const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
    if (mod && k === 'z') { e.preventDefault(); return travel(e.shiftKey ? 1 : -1); }
    if (mod && k === 'y') { e.preventDefault(); return travel(1); }
    if (mod && k === 'v') { if (clip) { e.preventDefault(); paste(clip); } return; }
    const it = item(sel);
    if (!it) return;
    if (mod && k === 'c') { clip = JSON.parse(JSON.stringify(it)); return; }
    if (mod && k === 'd') { e.preventDefault(); return paste(it); }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); return act('del'); }
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (step) {
      e.preventDefault();
      const n = e.shiftKey ? 8 : 1;
      it.x += step[0] * n; it.y += step[1] * n;
      place(it); drawSel(); syncGeom(); later();
    }
  });

  /* ───────── 시작 ───────── */
  function init() {
    doc = load() || fresh();
    seg.setAttribute('value', doc.device);
    buildPalette();
    renderScreen();
    drawPanel();
    paintTheme();
    commit();
    new ResizeObserver(() => { fitStage(); drawSel(); scaleTiles(); }).observe(stage);
    document.fonts?.ready.then(() => { scaleTiles(); drawSel(); syncGeom(); });
    setTimeout(() => { scaleTiles(); drawSel(); }, 400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.a3editor = { get doc() { return doc; }, get zoom() { return zoom; }, exportHTML, add, select, act };
})();
