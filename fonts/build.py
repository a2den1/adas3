"""adas3 Sans 만들기.

    python fonts/build.py

Gmarket Sans(SIL OFL 1.1) 공식 TTF 를 받아 화면에서 굵은 글자가 뭉개지지 않게 고친다.

1. 공식 TTF 를 쓴다. 자주 쓰는 한글 2,350자에는 제작사가 넣은 화면 맞춤(힌팅)이 들어 있다.
   예전에 쓰던 웹폰트는 이 정보가 빠진 판이라 작은 크기에서 가로 획이 번졌다.
2. 틈 벌리기: 화면 맞춤이 없는 나머지 한글 8,822자와 낱자는 획 사이가 너무 좁은 곳만 찾아
   그 틈을 마주 보는 변만 조금 물린다. 획 전체를 가늘게 하지 않으므로 굵기와 글자 폭은 그대로다.
3. 곡선과 사선은 부드럽게, 가로 획은 또렷하게 그리도록 gasp 표를 넣는다.
4. 자주 쓰는 글자와 나머지를 두 파일로 나눠 woff2 로 싼다.

OFL 조건에 따라 고친 글꼴은 이름을 바꾼다 (Reserved Font Name: Gmarket Sans Font).
"""
import io
import os
import sys
import urllib.request
import zipfile

import numpy as np
from fontTools import subset
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
ZIP_URL = 'https://corp.gmarket.com/fonts/GmarketSansTTF.zip'
FAMILY = 'adas3 Sans'
# 굵기, 원본 이름, 줄 높이 수치(예전 웹폰트와 같은 자리에 놓이게 맞춘다)
WEIGHTS = [
    (300, 'Light', (840, -333, 90)),
    (500, 'Medium', (847, -340, 90)),
    (700, 'Bold', (867, -348, 90)),
]
GAP = 70.0      # 벌릴 목표 틈 (글꼴 단위, 1000 이 글자 크기). 14px 에서 1px 쯤
SHARE = 0.19    # 변 하나가 물러날 수 있는 한도 (그 획 굵기에 대한 비율)

QSTEPS = 6      # 곡선 하나를 나누는 직선 수
EPS = 0.5


def contours_of(glyph):
    pts = np.array(glyph.coordinates, dtype=float).reshape(-1, 2)
    on = np.array([f & 1 for f in glyph.flags], dtype=bool)
    out, s = [], 0
    for e in glyph.endPtsOfContours:
        out.append(list(range(s, e + 1)))
        s = e + 1
    return pts, on, out


def flatten(pts, on, idx):
    """윤곽선 하나를 직선 조각으로. 조각마다 (x1, y1, x2, y2, 시작 점 번호 또는 -1)"""
    n = len(idx)
    if n < 2:
        return []
    # 켜진 점에서 시작하게 돌린다. 없으면 두 꺼진 점의 가운데를 시작으로
    start = next((k for k in range(n) if on[idx[k]]), None)
    segs = []
    if start is None:
        p0 = (pts[idx[0]] + pts[idx[-1]]) / 2
        order = list(range(n))
        first = p0
    else:
        order = [(start + k) % n for k in range(1, n + 1)]
        first = pts[idx[start]]
    cur, cur_i, ctrl = first, (idx[start] if start is not None else -1), None
    for k in order:
        i = idx[k]
        p = pts[i]
        if on[i]:
            if ctrl is None:
                segs.append((cur[0], cur[1], p[0], p[1], cur_i if cur_i >= 0 else -1, i))
            else:
                _quad(segs, cur, ctrl, p)
            cur, cur_i, ctrl = p, i, None
        else:
            if ctrl is not None:
                mid = (ctrl + p) / 2
                _quad(segs, cur, ctrl, mid)
                cur, cur_i = mid, -1
            ctrl = p
    if ctrl is not None:
        _quad(segs, cur, ctrl, first)
    return segs


def _quad(segs, a, c, b):
    prev = a
    for k in range(1, QSTEPS + 1):
        t = k / QSTEPS
        q = (1 - t) ** 2 * a + 2 * (1 - t) * t * c + t * t * b
        segs.append((prev[0], prev[1], q[0], q[1], -1, -1))
        prev = q


def winding(S, x, y):
    """(x, y) 가 채워진 안쪽이면 0 이 아닌 값"""
    y1, y2 = S[:, 1], S[:, 3]
    up = (y1 <= y) & (y2 > y)
    dn = (y2 <= y) & (y1 > y)
    m = up | dn
    if not m.any():
        return 0
    t = (y - y1[m]) / (y2[m] - y1[m])
    xi = S[m, 0] + t * (S[m, 2] - S[m, 0])
    right = xi > x
    return int((up[m] & right).sum() - (dn[m] & right).sum())


def rays(S, c, us, axis, sign, skip):
    """좌표 c 인 변 위의 여러 점 us 에서 한꺼번에 쏜다. 가장 가까운 변까지의 거리와 그 조각 번호"""
    a, b = (1, 0) if axis == 0 else (0, 1)       # a: 변을 따라가는 축, b: 나아가는 축
    p1, p2 = S[:, a], S[:, 2 + a]
    lo, hi = np.minimum(p1, p2), np.maximum(p1, p2)
    u = us[:, None]
    m = (lo <= u) & (hi > u) & ~skip
    with np.errstate(divide='ignore', invalid='ignore'):
        t = (u - p1) / (p2 - p1)
        d = sign * (S[:, b] + t * (S[:, 2 + b] - S[:, b]) - c)
    d = np.where(m & (d > EPS), d, np.inf)
    k = int(np.argmin(d))
    v = float(d.flat[k])
    return (v, k % S.shape[0]) if np.isfinite(v) else (np.inf, -1)


def open_gaps(glyph, gap=GAP, share=SHARE, min_len=12.0):
    for k in (1, .5, .25):
        n = _open_gaps(glyph, gap, share * k, min_len)
        if n >= 0:
            return n
    return 0


def _open_gaps(glyph, gap, share, min_len):
    """glyph(단순 글리프)의 좌표를 고쳐 좁은 틈을 gap 까지 벌린다. 바뀐 변의 수를 돌려준다.

    gap   : 벌릴 목표 틈 (글꼴 단위)
    share : 변 하나가 물러날 수 있는 한도 (그 획 굵기에 대한 비율)
    """
    if glyph.numberOfContours <= 0:
        return 0
    pts, on, cons = contours_of(glyph)
    segs = []
    for idx in cons:
        segs += flatten(pts, on, idx)
    if not segs:
        return 0
    S = np.array([s[:4] for s in segs], dtype=float)
    seg_a = np.array([s[4] for s in segs])            # 조각의 시작 점 번호

    # 움직일 수 있는 변: 켜진 점이 이어진 가로/세로 직선. 나란히 이어진 것은 한 묶음
    groups = []                                        # (axis, 좌표, 점 번호들)
    for idx in cons:
        n = len(idx)
        if n < 3:
            continue
        for axis in (0, 1):                            # 0: 세로 변(x 같음, x 로 움직임), 1: 가로 변
            used = [False] * n
            for k in range(n):
                if used[k]:
                    continue
                i, j = idx[k], idx[(k + 1) % n]
                if not (on[i] and on[j]) or pts[i][axis] != pts[j][axis] or (pts[i] == pts[j]).all():
                    continue
                run = [k]
                # 뒤로, 앞으로 같은 줄에 있는 변을 잇는다
                b = k
                while True:
                    pb = (b - 1) % n
                    if pb == k or not on[idx[pb]] or pts[idx[pb]][axis] != pts[i][axis]:
                        break
                    b = pb; run.insert(0, b)
                f = (k + 1) % n
                run.append(f)
                while True:
                    nf = (f + 1) % n
                    if nf == run[0] or not on[idx[nf]] or pts[idx[nf]][axis] != pts[i][axis]:
                        break
                    f = nf; run.append(f)
                for r in run[:-1]:
                    used[r] = True
                members = [idx[r] for r in run]
                other = 1 - axis
                lo = min(pts[m][other] for m in members); hi = max(pts[m][other] for m in members)
                if hi - lo >= min_len:
                    groups.append((axis, float(pts[i][axis]), members, lo, hi, idx, run))

    if not groups:
        return 0
    seg_group = np.full(len(segs), -1)
    owner = {}
    for gi, (axis, c, members, lo, hi, idx, run) in enumerate(groups):
        for m in members[:-1]:
            owner[(m, axis)] = gi
    for si, s in enumerate(segs):
        a, b = s[4], s[5]
        if a >= 0 and b >= 0:
            for axis in (0, 1):
                if s[axis] == s[2 + axis] and (a, axis) in owner:
                    seg_group[si] = owner[(a, axis)]

    info = []
    for gi, (axis, c, members, lo, hi, idx, run) in enumerate(groups):
        mid = (lo + hi) / 2
        px, py = (c + EPS, mid) if axis == 0 else (mid, c + EPS)
        qx, qy = (c - EPS, mid) if axis == 0 else (mid, c - EPS)
        wp, wq = winding(S, px, py), winding(S, qx, qy)
        if bool(wp) == bool(wq):
            info.append(None); continue
        out = -1 if wp else 1                           # 바깥(빈 곳) 방향
        skip = seg_group == gi
        us = np.linspace(lo + 2, hi - 2, max(3, int((hi - lo) / 12)))
        best_d, si = rays(S, c, us, axis, out, skip)
        best_o = seg_group[si] if si >= 0 else -1
        thick, _ = rays(S, c, us, axis, -out, skip)
        info.append((out, best_d, best_o, thick))

    move = [0.0] * len(groups)
    for gi, it in enumerate(info):
        if not it:
            continue
        out, d, opp, thick = it
        if d >= gap or not np.isfinite(thick):
            continue
        need = gap - d
        partner = opp >= 0 and info[opp] is not None and groups[opp][0] == groups[gi][0]
        move[gi] = min(need / 2 if partner else need, share * thick)
    # 맞은편이 한도에 걸려 덜 물러났으면 이쪽이 조금 더
    for gi, it in enumerate(info):
        if not it or not move[gi]:
            continue
        out, d, opp, thick = it
        if opp >= 0 and info[opp] is not None and groups[opp][0] == groups[gi][0]:
            rest = (gap - d) - move[gi] - move[opp]
            if rest > 0:
                move[gi] = min(move[gi] + rest, share * thick)

    new = pts.copy()
    changed = 0
    for gi, (axis, c, members, lo, hi, idx, run) in enumerate(groups):
        m = round(move[gi])
        if m <= 0:
            continue
        delta = -info[gi][0] * m
        changed += 1
        for p in members:
            new[p][axis] = c + delta
        # 변 끝에서 같은 줄로 이어지는 곡선 조절점도 함께 옮겨 꺾이지 않게
        n = len(idx)
        for end, step in ((run[0], -1), (run[-1], 1)):
            q = idx[(end + step) % n]
            if not on[q] and pts[q][axis] == c:
                new[q][axis] = c + delta
    if not changed:
        return 0
    # 변이 뒤집히지 않았는지 확인
    for idx in cons:
        n = len(idx)
        for k in range(n):
            i, j = idx[k], idx[(k + 1) % n]
            for a in (0, 1):
                o, w = pts[j][a] - pts[i][a], new[j][a] - new[i][a]
                if o * w < 0:
                    return -1
    glyph.coordinates = GlyphCoordinates([(int(round(x)), int(round(y))) for x, y in new])
    return changed


def sources():
    os.makedirs(SRC, exist_ok=True)
    need = [os.path.join(SRC, 'GmarketSansTTF%s.ttf' % n) for _, n, _ in WEIGHTS]
    if all(os.path.exists(p) for p in need):
        return need
    z = os.path.join(SRC, 'GmarketSansTTF.zip')
    if not os.path.exists(z):
        print('받는 중', ZIP_URL)
        urllib.request.urlretrieve(ZIP_URL, z)
    with zipfile.ZipFile(z) as zf:
        for i in zf.infolist():
            name = os.path.basename(i.filename)
            if name.endswith('.ttf') and name.startswith('GmarketSansTTF'):
                with open(os.path.join(SRC, name), 'wb') as f:
                    f.write(zf.read(i))
    return need


def rename(font, style):
    name = font['name']
    keep = [r for r in name.names if r.nameID not in (1, 2, 3, 4, 6, 10, 16, 17, 18)]
    name.names = keep
    for nid, text in (
        (1, '%s %s' % (FAMILY, style) if style != 'Bold' else FAMILY),
        (2, 'Bold' if style == 'Bold' else 'Regular'),
        (3, '%s %s 3.4' % (FAMILY, style)),
        (4, '%s %s' % (FAMILY, style)),
        (6, '%s-%s' % (FAMILY.replace(' ', ''), style)),
        (10, 'Modified version of Gmarket Sans for adas3: gaps between heavy strokes opened in '
             'unhinted Hangul, gasp table added, vertical metrics changed.'),
        (16, FAMILY),
        (17, style),
    ):
        name.setName(text, nid, 3, 1, 0x409)


def build(weight, style, metrics, path):
    font = TTFont(path)
    cmap = font.getBestCmap()
    glyf = font['glyf']
    hangul = [c for c in cmap if 0xAC00 <= c <= 0xD7A3]
    hinted = [c for c in hangul if glyf[cmap[c]].program.getBytecode()]
    common = set(hinted)
    rest = [c for c in hangul if c not in common]
    jamo = [c for c in cmap if 0x3131 <= c <= 0x318E]

    edges = glyphs = 0
    for c in rest + jamo:
        g = glyf[cmap[c]]
        if g.numberOfContours <= 0 or g.program.getBytecode():
            continue
        n = open_gaps(g)
        if n:
            glyphs += 1
            edges += n
            g.recalcBounds(glyf)
            adv, _ = font['hmtx'][cmap[c]]
            font['hmtx'][cmap[c]] = (adv, g.xMin)

    gasp = newTable('gasp')
    gasp.version = 1
    gasp.gaspRange = {0xFFFF: 0x000F}       # 모든 크기에서 격자 맞춤 + 위아래까지 부드럽게
    font['gasp'] = gasp
    asc, desc, line = metrics
    font['hhea'].ascent, font['hhea'].descent, font['hhea'].lineGap = asc, desc, line
    font['OS/2'].sTypoLineGap = line
    rename(font, style)
    if 'DSIG' in font:
        del font['DSIG']
    tmp = os.path.join(SRC, 'adas3-sans-%d.ttf' % weight)
    font.save(tmp)

    sizes = []
    base = [c for c in cmap if not (0xAC00 <= c <= 0xD7A3)] + hinted
    for suffix, codes in (('', base), ('-ext', rest)):
        opt = subset.Options()
        opt.flavor = 'woff2'
        opt.layout_features = ['*']
        opt.name_IDs = ['*']
        opt.name_languages = ['*']
        opt.notdef_outline = True
        opt.hinting = True
        opt.glyph_names = False
        f = TTFont(tmp)
        s = subset.Subsetter(opt)
        s.populate(unicodes=codes)
        s.subset(f)
        f.flavor = 'woff2'
        out = os.path.join(HERE, 'adas3-sans-%d%s.woff2' % (weight, suffix))
        f.save(out)
        sizes.append(os.path.getsize(out))
    print('%d %s: 틈 벌린 글자 %d (변 %d), 기본 %dKB, 나머지 %dKB'
          % (weight, style, glyphs, edges, sizes[0] // 1024, sizes[1] // 1024))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    for (weight, style, metrics), path in zip(WEIGHTS, sources()):
        build(weight, style, metrics, path)
