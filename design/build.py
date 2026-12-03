# adas3 컴포넌트 시안 생성기
#   python -X utf8 build.py            글자를 편집 가능한 <text> 로 (adas3-components.svg)
#   python -X utf8 build.py --outline  글자를 윤곽선 path 로 (adas3-components-outline.svg)
# 수치는 Figma adas3 페이지에서 읽은 값: 면 190 높이, 모서리 64, 테 22, 받침 깊이 32
import sys, os
from xml.sax.saxutils import escape
from PIL import ImageFont
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

OUTLINE = '--outline' in sys.argv
HERE = os.path.dirname(os.path.abspath(__file__))
_FD = os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Microsoft', 'Windows', 'Fonts')
if not os.path.exists(os.path.join(_FD, 'GmarketSansTTFMedium.ttf')):
    _FD = r'C:\Windows\Fonts'
FONTS = {'M': os.path.join(_FD, 'GmarketSansTTFMedium.ttf'), 'B': os.path.join(_FD, 'GmarketSansTTFBold.ttf')}
WEIGHT = {'M': 500, 'B': 700}

RING, DEPTH, R, H = 22, 32, 64, 190
ACC = dict(face='#8F87FF', ring='#D5D2FF', base='#514D8B', ink='#FFFFFF')
DARK = dict(face='#353535', ring='#707070', base='#323232', ink='#FFFFFF')
GRAY = dict(face='#A4A4A4', ring='#DCDCDC', base='#6F6F6F', ink='#000000')
SEL = dict(face='#D5D2FF', ring='#8F87FF', ink='#000000')      # 사이드바의 고른 항목과 같은 납작한 면
FLAT = dict(face='#353535', ring='#707070', ink='#FFFFFF')
OFF = dict(face='#2B2B2B', ring='#484848', ink='#6E6E6E')
SLOT, SLOT_RING, SHADE = '#2A2A2A', '#707070', '#1C1C1C'
MUTED = '#8C8C8C'

ICONS = {
    'check': (448, 'M438.6 105.4c12.5 12.5 12.5 32.8 0 45.3l-256 256c-12.5 12.5-32.8 12.5-45.3 0l-128-128c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0L160 338.7 393.4 105.4c12.5-12.5 32.8-12.5 45.3 0z'),
    'chevron': (512, 'M233.4 406.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L256 338.7 86.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z'),
    'x': (384, 'M342.6 150.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192 210.7 86.6 105.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L146.7 256 41.4 361.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192 301.3 297.4 406.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.3 256 342.6 150.6z'),
    'minus': (448, 'M432 256c0 17.7-14.3 32-32 32L48 288c-17.7 0-32-14.3-32-32s14.3-32 32-32l352 0c17.7 0 32 14.3 32 32z'),
    'plus': (448, 'M256 80c0-17.7-14.3-32-32-32s-32 14.3-32 32l0 144L48 224c-17.7 0-32 14.3-32 32s14.3 32 32 32l144 0 0 144c0 17.7 14.3 32 32 32s32-14.3 32-32l0-144 144 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-144 0 0-144z'),
    'search': (512, 'M416 208c0 45.9-14.9 88.3-40 122.7L502.6 457.4c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L330.7 376c-34.4 25.2-76.8 40-122.7 40C93.1 416 0 322.9 0 208S93.1 0 208 0S416 93.1 416 208zM208 352a144 144 0 1 0 0-288 144 144 0 1 0 0 288z'),
    'success': (512, 'M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM369 209L241 337c-9.4 9.4-24.6 9.4-33.9 0l-64-64c-9.4-9.4-9.4-24.6 0-33.9s24.6-9.4 33.9 0l47 47L335 175c9.4-9.4 24.6-9.4 33.9 0s9.4 24.6 0 33.9z'),
}

n = lambda v: ('%.2f' % v).rstrip('0').rstrip('.')
_pil, _tt = {}, {}


def pil(w, size):
    k = (w, size)
    if k not in _pil:
        _pil[k] = ImageFont.truetype(FONTS[w], size)
    return _pil[k]


def rect(x, y, w, h, r, fill, stroke=None, sw=0):
    s = f'<rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}" rx="{n(min(r, w / 2, h / 2))}" fill="{fill}"'
    if stroke:
        s += f' stroke="{stroke}" stroke-width="{n(sw)}"'
    return s + '/>'


def key(x, y, w, h, tone, r=R, ring=RING, depth=DEPTH, rest=None):
    """키캡: 받침 + (면과 테). x,y 는 눌리지 않았을 때 면의 왼쪽 위. 덜 솟은 만큼 면이 내려간다."""
    rest = depth if rest is None else rest
    fy = y + (rest - depth)
    out = []
    if depth > 0:
        if r >= min(w, h) / 2 - .5:   # 원, 알약: 테 바깥 모양을 그대로 아래로
            out.append(rect(x - ring, fy - ring + 4, w + 2 * ring, h + 2 * ring + depth - 4, r + ring, tone['base']))
        else:                          # 사각: 사용자 버튼과 같은 식 (받침 모서리 = 면 모서리)
            out.append(rect(x - ring, fy, w + 2 * ring, h + ring + depth, r, tone['base']))
    out.append(rect(x - ring / 2, fy - ring / 2, w + ring, h + ring, r + ring / 2, tone['face'], tone['ring'], ring))
    return out, fy


def flat(x, y, w, h, tone, r=R, ring=RING):
    return [rect(x - ring / 2, y - ring / 2, w + ring, h + ring, r + ring / 2, tone['face'], tone['ring'], ring)]


def well(x, y, w, h, ringc, r=R, ring=RING, lip=14):
    """우묵한 칸: 키캡을 뒤집은 것. 위쪽에 안벽이 보인다."""
    return [rect(x - ring / 2, y - ring / 2, w + ring, h + ring, r + ring / 2, SHADE, ringc, ring),
            rect(x, y + lip, w, h - lip, r, SLOT)]


def text(s, x, cy, size, fill, w='M', anchor='l'):
    f = pil(w, size)
    l, t, r_, b = f.getbbox(s, anchor='ls')
    if any('\uac00' <= c <= '\ud7a3' for c in s):
        _, t, _, b = f.getbbox('한', anchor='ls')
    by = cy - (t + b) / 2
    bx = x - (l + r_) / 2 if anchor == 'c' else (x - r_ if anchor == 'r' else x - l)
    if not OUTLINE:
        return (f'<text x="{n(bx)}" y="{n(by)}" font-family="Gmarket Sans TTF" font-weight="{WEIGHT[w]}" '
                f'font-size="{size}" fill="{fill}" xml:space="preserve">{escape(s)}</text>')
    if w not in _tt:
        _tt[w] = TTFont(FONTS[w])
    tt = _tt[w]
    gs, cmap, k = tt.getGlyphSet(), tt.getBestCmap(), size / tt['head'].unitsPerEm
    d, ax = [], 0
    for ch in s:
        g = cmap.get(ord(ch))
        if g is None:
            continue
        pen = SVGPathPen(gs)
        gs[g].draw(TransformPen(pen, (k, 0, 0, -k, bx + ax * k, by)))
        d.append(pen.getCommands())
        ax += tt['hmtx'][g][0]
    return f'<path d="{" ".join(d)}" fill="{fill}"/>'


def tw(s, size, w='M'):
    l, _, r_, _ = pil(w, size).getbbox(s, anchor='ls')
    return r_ - l


def icon(name, cx, cy, size, fill, rot=0):
    vw, d = ICONS[name]
    k = size / 512
    tf = f'translate({n(cx)} {n(cy)})' + (f' rotate({rot})' if rot else '') + f' scale({n(k)}) translate({n(-vw / 2)} -256)'
    return f'<path transform="{tf}" d="{d}" fill="{fill}"/>'


groups = []


def add(name, x, y, items):
    groups.append(f'<g id="{escape(name)}">\n  ' + '\n  '.join(items) + '\n</g>')


# ───────────────────────── 1 버튼 ─────────────────────────
y = RING
x = RING
STEP = 464


def button(name, tone, label, ic=None, **kw):
    global x
    it, fy = key(x, y, 355, H, tone, **kw)
    cx, cy = x + 355 / 2, fy + H / 2
    if ic:
        lw = tw(label, 72)
        tot = 70 + 26 + lw
        it.append(icon(ic, cx - tot / 2 + 35, cy, 70, tone['ink']))
        it.append(text(label, cx - tot / 2 + 96, cy, 72, tone['ink']))
    else:
        it.append(text(label, cx, cy, 72, tone['ink'], anchor='c'))
    add(name, x, y, it)
    x += STEP


button('버튼 (라벨)', ACC, '확인')
button('버튼 (눌림)', ACC, '확인', depth=8, rest=DEPTH)
it = flat(x, y + DEPTH, 355, H, OFF)
it.append(text('확인', x + 355 / 2, y + DEPTH + H / 2, 72, OFF['ink'], anchor='c'))
add('버튼 (비활성)', x, y, it)
x += STEP
button('버튼 (어두움)', DARK, '취소')
button('버튼 (밝음)', GRAY, '다음')
button('버튼 (납작)', ACC, '추가', ic='plus', depth=0)
button('버튼 (납작, 어두움)', DARK, '취소', depth=0)

# ───────────────────────── 2 아이콘 버튼 ─────────────────────────
y += 420
x = RING
it, _ = key(x, y, 250, 250, ACC, depth=26)
add('아이콘 버튼 (정지)', x, y, it)
x += 250 + 170
a, _ = key(x, y, 96, 250, ACC, r=40, depth=26)
b, _ = key(x + 96 + 74, y, 96, 250, ACC, r=40, depth=26)
add('아이콘 버튼 (일시정지)', x, y, a + b)
x += 266 + 170
it, _ = key(x, y, 250, 250, ACC, r=125, depth=26)
add('아이콘 버튼 (녹화)', x, y, it)
x += 250 + 170
for name, tone, r_, ic in (('아이콘 버튼 (사각)', DARK, R, 'plus'), ('아이콘 버튼 (원)', DARK, 95, 'search'), ('아이콘 버튼 (닫기)', GRAY, R, 'x')):
    it, fy = key(x, y + 30, H, H, tone, r=r_, depth=0)
    it.append(icon(ic, x + H / 2, fy + H / 2, 88, tone['ink']))
    add(name, x, y, it)
    x += H + 150

# ───────────────────────── 3 스위치, 체크박스, 라디오 ─────────────────────────
y += 460
x = RING + 30
for name, on in (('스위치', False), ('스위치 (켜짐)', True)):
    TW_, TH_, KD = 260, 96, 150
    ty = y + (KD - TH_) / 2
    it = flat(x, ty, TW_, TH_, dict(face='#514D8B', ring='#8F87FF') if on else dict(face=SLOT, ring=SLOT_RING), r=TH_ / 2)
    kx = x + TW_ - TH_ / 2 - KD / 2 if on else x + TH_ / 2 - KD / 2
    k_, _ = key(kx, y, KD, KD, ACC if on else GRAY, r=KD / 2, depth=0)
    add(name, x, y, it + k_)
    x += TW_ + 44 + 110


def check(name, on, label=None, round_=False):
    global x
    S = 150
    r_ = S / 2 if round_ else 48
    it, fy = key(x, y, S, S, ACC if on else DARK, r=r_, depth=0)
    if on:
        if round_:
            it.append(rect(x + S / 2 - 29, fy + S / 2 - 29, 58, 58, 29, '#FFFFFF'))
        else:
            it.append(icon('check', x + S / 2, fy + S / 2, 88, '#FFFFFF'))
    w = S
    if label:
        it.append(text(label, x + S + RING + 40, y + S / 2, 72, '#FFFFFF'))
        w += RING + 40 + tw(label, 72)
    add(name, x, y, it)
    x += w + 44 + 80


check('체크박스', False)
check('체크박스 (선택됨)', True)
check('체크박스 (라벨)', True, '알림 받기')
check('라디오', False, round_=True)
check('라디오 (선택됨)', True, round_=True)
check('라디오 (라벨)', True, '매일', round_=True)

# ───────────────────────── 4 슬라이드바, 진행 바, 스테퍼 ─────────────────────────
y += 400
x = RING
TW_, TH_, KD, P = 800, 36, 110, .62
ty = y + (KD - TH_) / 2
it = flat(x, ty, TW_, TH_, dict(face=SLOT, ring=SLOT_RING), r=TH_ / 2)
it += flat(x, ty, TW_ * P, TH_, dict(face=ACC['face'], ring=ACC['ring']), r=TH_ / 2)
k_, _ = key(x + TW_ * P - KD / 2, y, KD, KD, ACC, r=KD / 2, depth=0)
add('슬라이드바', x, y, it + k_)
x += TW_ + 44 + 150
TH_ = 56
ty = y + (KD - TH_) / 2
it = flat(x, ty, 700, TH_, dict(face=SLOT, ring=SLOT_RING), r=TH_ / 2)
it += flat(x, ty, 700 * .45, TH_, dict(face=ACC['face'], ring=ACC['ring']), r=TH_ / 2)
add('진행 바', x, y, it)
x += 700 + 44 + 150
S = 150
a, fy = key(x, y - 20, S, S, DARK, r=48, depth=0)
a.append(icon('minus', x + S / 2, fy + S / 2, 84, '#FFFFFF'))
a.append(text('3', x + S + RING + 95, fy + S / 2, 110, '#FFFFFF', anchor='c'))
bx = x + S + 2 * RING + 190
b, fy = key(bx, y - 20, S, S, ACC, r=48, depth=0)
b.append(icon('plus', bx + S / 2, fy + S / 2, 84, '#FFFFFF'))
add('스테퍼', x, y, a + b)

# ───────────────────────── 5 텍스트 필드 ─────────────────────────
y += 330
x = RING
FW = 640
it = well(x, y, FW, H, SLOT_RING)
it.append(text('이름', x + 60, y + H / 2, 72, MUTED))
add('텍스트 필드', x, y, it)
x += FW + 44 + 110
it = well(x, y, FW, H, ACC['face'])
it.append(text('홍길동', x + 60, y + H / 2, 72, '#FFFFFF'))
it.append(rect(x + 60 + tw('홍길동', 72) + 14, y + H / 2 - 44, 8, 88, 4, ACC['face']))
add('텍스트 필드 (입력 중)', x, y, it)
x += FW + 44 + 110
it = well(x, y, FW, H, SLOT_RING, r=H / 2)
it.append(icon('search', x + 96, y + H / 2, 70, MUTED))
it.append(text('검색', x + 160, y + H / 2, 72, MUTED))
add('검색 필드', x, y, it)

# ───────────────────────── 6 드롭다운, 세그먼트 ─────────────────────────
y += 400
x = RING
DW = 520
it, fy = key(x, y, DW, H, DARK, depth=0)
it.append(text('항목 1', x + 60, fy + H / 2, 72, '#FFFFFF'))
it.append(icon('chevron', x + DW - 84, fy + H / 2, 64, '#FFFFFF'))
add('드롭다운', x, y, it)
x += DW + 44 + 110
it, fy = key(x, y, DW, H, dict(DARK, ring=ACC['face']), depth=0)
it.append(text('항목 1', x + 60, fy + H / 2, 72, '#FFFFFF'))
it.append(icon('chevron', x + DW - 84, fy + H / 2, 64, '#FFFFFF', rot=180))
py, PAD, IH, IR = y + H + RING + 32 + RING, 20, 110, 14
PH = 2 * PAD + 3 * (IH + 2 * IR) + 2 * 8
p_, _ = key(x, py, DW, PH, DARK)
it += p_
for i, lab in enumerate(('항목 1', '항목 2', '항목 3')):
    iy = py + PAD + IR + i * (IH + 2 * IR + 8)
    if i == 0:
        it += flat(x + PAD + IR, iy, DW - 2 * (PAD + IR), IH, SEL, r=40, ring=IR)
    it.append(text(lab, x + PAD + IR + 36, iy + IH / 2, 64, '#000000' if i == 0 else '#FFFFFF'))
add('드롭다운 (펼침)', x, y, it)
x += DW + 44 + 110
SW_, SH_, SP_, KH = 960, 210, 16, 134
CW = (SW_ - 2 * SP_) / 3
it = flat(x, y, SW_, SH_, dict(face=SLOT, ring=SLOT_RING), r=76)
k_, fy = key(x + SP_ + RING, y + SP_ + RING, CW - 2 * RING, KH, ACC, r=44, depth=0)
it += k_
for i, lab in enumerate(('전체', '진행 중', '완료')):
    it.append(text(lab, x + SP_ + CW * (i + .5), fy + KH / 2, 64, '#FFFFFF' if i == 0 else '#B4B4B4', anchor='c'))
add('세그먼트', x, y, it)

# ───────────────────────── 7 칩, 뱃지, 알림 ─────────────────────────
y += 880
x = RING
CH, CR = 110, 14
for name, tone, lab, ic in (('칩', FLAT, '디자인', None), ('칩 (선택됨)', SEL, '개발', None), ('칩 (삭제)', SEL, '음악', 'x')):
    w = 48 + tw(lab, 56) + 48 + (58 if ic else 0)
    it = flat(x, y + 40, w, CH, tone, r=38, ring=CR)
    it.append(text(lab, x + 48, y + 40 + CH / 2, 56, tone['ink']))
    if ic:
        it.append(icon(ic, x + w - 62, y + 40 + CH / 2, 50, tone['ink']))
    add(name, x, y, it)
    x += w + 28 + 60
x += 60
it = [rect(x - 6, y + 47 - 6, 108, 108, 54, ACC['face'], ACC['ring'], 12), text('3', x + 48, y + 47 + 48, 54, '#FFFFFF', w='B', anchor='c')]
add('뱃지', x, y, it)
x += 96 + 60
add('뱃지 (점)', x, y, [rect(x - 6, y + 73 - 6, 56, 56, 28, ACC['face'], ACC['ring'], 12)])
x += 44 + 160
TW_ = 860
it, fy = key(x, y, TW_, 170, DARK)
it.append(icon('success', x + 96, fy + 85, 84, ACC['face']))
it.append(text('저장되었습니다', x + 166, fy + 85, 64, '#FFFFFF'))
add('알림', x, y, it)

# ───────────────────────── 8 대화상자 ─────────────────────────
y += 400
x = RING
MW, MH = 1040, 600
it, fy = key(x, y, MW, MH, DARK, r=80, depth=0)
it.append(text('삭제하시겠습니까?', x + 72, fy + 120, 76, '#FFFFFF', w='B'))
it.append(text('삭제한 항목은 되돌릴 수 없습니다', x + 72, fy + 230, 52, '#B4B4B4'))
BW, BH = (MW - 144 - 36 - 88) / 2, 150
by = fy + MH - 72 - 26 - RING - BH
for i, (tone, lab) in enumerate(((DARK, '취소'), (ACC, '삭제'))):
    bx = x + 72 + RING + i * (BW + 44 + 36)
    k_, kfy = key(bx, by, BW, BH, tone, r=52, depth=26 if i else 0)
    it += k_
    it.append(text(lab, bx + BW / 2, kfy + BH / 2, 64, tone['ink'], anchor='c'))
add('대화상자', x, y, it)

W, HH = 3260, y + MH + RING + DEPTH + 10
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{n(HH)}" viewBox="0 0 {W} {n(HH)}" fill="none">\n'
       + '\n'.join(groups) + '\n</svg>\n')
out = os.path.join(HERE, 'adas3-components-outline.svg' if OUTLINE else 'adas3-components.svg')
with open(out, 'w', encoding='utf-8') as f:
    f.write(svg)
print(out, W, HH, len(groups))
