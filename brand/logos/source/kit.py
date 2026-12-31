"""Letters and tools for the Axoraa logo studies. Everything is a shapely shape in one colour, y pointing down."""
import math
from pathlib import Path
import numpy as np
import shapely
from shapely import affinity as af
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, box
from shapely.ops import unary_union as U

WORD = 'AXORAA'
def poly(*p): return Polygon(p)
def disc(x, y, r): return Point(x, y).buffer(r, quad_segs=48)
def rr(x0, y0, x1, y1, r):
    r = min(r, (x1 - x0) / 2, (y1 - y0) / 2)
    return box(x0, y0, x1, y1) if r <= .01 else box(x0 + r - 1e-6, y0 + r - 1e-6, x1 - r + 1e-6, y1 - r + 1e-6).buffer(r, quad_segs=48)
def stroke(pts, w, cap='flat', join='mitre'): return LineString(pts).buffer(w / 2, cap_style=cap, join_style=join, quad_segs=24)
def move(g, x=0, y=0): return af.translate(g, x, y)
def scale(g, sx, sy=None, o=(0, 0)): return af.scale(g, sx, sx if sy is None else sy, origin=o)
def rot(g, a, o=(0, 0)): return af.rotate(g, a, origin=o)
def fit(g, x0, y0, x1, y1):
    a, b, c, d = g.bounds
    return af.translate(af.scale(g, (x1 - x0) / (c - a), (y1 - y0) / (d - b), origin=(a, b)), x0 - a, y0 - b)

# ---- letters: ch, width, height, stroke, bar = stroke of the horizontals
def sharp(c, w, h, t, b=None):
    b = b or t * .82
    if c == 'A':
        a = t * .56; s = (w / 2 - a) / h; lw = t * 1.06; ya = h - (w / 2 - lw) / s
        inner = poly((lw, h), (w / 2, ya), (w - lw, h)); cb = h * .8 - b
        return poly((0, h), (w / 2 - a, 0), (w / 2 + a, 0), (w, h)).difference(inner).union(inner.intersection(box(0, cb, w, cb + b)))
    if c == 'X':
        d = t * 1.22
        return poly((0, 0), (d, 0), (w, h), (w - d, h)).union(poly((w, 0), (w - d, 0), (0, h), (d, h)))
    if c == 'O': return ring(w, h, t, b, min(w, h) / 2)
    if c == 'R':
        m = h * .57; r = m / 2
        bowl = rr(-w, 0, w, m, r).intersection(box(0, 0, w, m)); hole = rr(-w, b, w - t, m - b, r - b).intersection(box(t, 0, w, m))
        return U([bowl.difference(hole), box(0, 0, t, h), poly((w * .42, m - b * .5), (w * .42 + t * 1.12, m - b * .5), (w, h), (w - t * 1.14, h))])
def ring(w, h, t, b, r):
    o = rr(0, 0, w, h, r); i = rr(t, b, w - t, h - b, max(0, r - (t + b) / 2))
    return o.difference(i)
def arch(c, w, h, t, b=None):
    b = b or t
    if c == 'A':
        r = w / 2; o = U([disc(r, r, r) if h >= w else rr(0, 0, w, h * 2, r), box(0, min(r, h), w, h)]).intersection(box(0, 0, w, h))
        i = rr(t, b, w - t, h * 2, w / 2 - t); cb = max(h * .56, r * 1.02)
        return o.difference(i).union(box(t * .5, cb, w - t * .5, min(h, cb + b)))
    if c == 'R':
        m = h * .56
        bowl = rr(-w, 0, w, m + b * .5, (m + b * .5) / 2).intersection(box(0, 0, w, h)); hole = rr(-w, b, w - t, m - b * .5, (m - b * 1.5) / 2).intersection(box(t, 0, w, h))
        leg = rr(-w, m - b * .5, w, h * 2, min(w * .5, h * .4)).intersection(box(w * .3, m - b * .5, w, h)); lh = rr(-w, m + b * .5, w - t, h * 2, max(1, min(w * .5, h * .4) - t))
        return U([bowl.difference(hole), box(0, 0, t, h), leg.difference(lh)])
    return sharp(c, w, h, t, b)
def square(c, w, h, t, b=None):
    b = b or t
    if c == 'A': return box(0, 0, w, h).difference(box(t, b, w - t, h)).union(box(0, h * .56, w, h * .56 + b))
    if c == 'O': return box(0, 0, w, h).difference(box(t, b, w - t, h - b))
    if c == 'R':
        m = h * .5
        return U([box(0, 0, w, m + b / 2).difference(box(t, b, w - t, m - b / 2)), box(0, 0, t, h), poly((w * .4, m), (w * .4 + t * 1.3, m), (w, h), (w - t * 1.3, h))])
    return sharp(c, w, h, t * .92, b)
def slit(c, w, h, t=None, s=6):
    """Almost solid. Only a cut says which letter it is."""
    m = min(w, h)
    if c == 'A': return U([disc(w / 2, w / 2, w / 2), box(0, w / 2, w, h)]).difference(U([box(w / 2 - s / 2, h * .74, w / 2 + s / 2, h), disc(w / 2, h * .44, m * .085)]))
    if c == 'X':
        k = m * .33; return box(0, 0, w, h).difference(U([poly((w / 2 - k, 0), (w / 2, k), (w / 2 + k, 0)), poly((w / 2 - k, h), (w / 2, h - k), (w / 2 + k, h)), poly((0, h / 2 - k), (k, h / 2), (0, h / 2 + k)), poly((w, h / 2 - k), (w - k, h / 2), (w, h / 2 + k))]))
    if c == 'O': return rr(0, 0, w, h, m / 2).difference(disc(w / 2, h / 2, m * .1))
    if c == 'R':
        q = h * .54
        return U([rr(-w, 0, w, q, q / 2).intersection(box(0, 0, w, h)), box(0, 0, w * .5, h), rr(-w, q, w, h * 2, w * .42).intersection(box(0, q, w, h))]).difference(U([disc(w * .56, q / 2, m * .085), box(w / 2 - s / 2, h * .74, w / 2 + s / 2, h), box(w * .5, q - s / 2, w, q + s / 2)]))
def chamfer(c, w, h, t, b=None):
    b = b or t; k = min(w, h) * .3
    def cut(x0, y0, x1, y1, k, corners='1234'):
        g = box(x0, y0, x1, y1)
        for n, (x, y, sx, sy) in zip('1234', [(x0, y0, 1, 1), (x1, y0, -1, 1), (x1, y1, -1, -1), (x0, y1, 1, -1)]):
            if n in corners: g = g.difference(poly((x, y), (x + sx * k, y), (x, y + sy * k)))
        return g
    j = k - t * .42
    if c == 'A': return cut(0, 0, w, h, k, '12').difference(cut(t, b, w - t, h + 1, j, '12')).union(box(0, h * .58, w, h * .58 + b))
    if c == 'O': return cut(0, 0, w, h, k).difference(cut(t, b, w - t, h - b, j))
    if c == 'R':
        m = h * .56
        return U([cut(0, 0, w, m, k * .8, '23').difference(cut(t, b, w - t, m - b, j * .55, '23')), box(0, 0, t, h), poly((w * .42, m - b * .4), (w * .42 + t * 1.3, m - b * .4), (w, h * .82), (w, h), (w - t, h), (w - t, h * .88))])
    return sharp(c, w, h, t, b)
STYLES = dict(sharp=sharp, arch=arch, square=square, slit=slit, chamfer=chamfer)

def grid(style, rows, cw, chh, gap, t, b=None, **k):
    """Rows of text to a list of placed letters."""
    out = []
    for j, row in enumerate(rows):
        for i, c in enumerate(row): out.append(move(STYLES[style](c, cw, chh, t, b, **k) if style != 'slit' else slit(c, cw, chh, **k), i * (cw + gap), j * (chh + gap)))
    return out
def justify(style, rows, W, hs, gap, ts, b=None):
    """Rows of text, every one stretched to the same width."""
    out, y = [], 0
    for row, h, t in zip(rows, hs, ts):
        w = (W - gap * (len(row) - 1)) / len(row)
        out += [move(STYLES[style](c, w, h, t, b or t), i * (w + gap), y) for i, c in enumerate(row)]; y += h + gap
    return out
def warp(g, f, step=1.5):
    g = shapely.segmentize(g, step)
    return shapely.transform(g, lambda a: np.array([f(x, y) for x, y in a])).buffer(0)
def hatch(g, angle=0, pitch=4, w=1.6, phase=0):
    x0, y0, x1, y1 = g.bounds; cx, cy, R = (x0 + x1) / 2, (y0 + y1) / 2, math.hypot(x1 - x0, y1 - y0) / 2 + pitch
    n = int(R / pitch) + 1
    return g.intersection(U([rot(box(cx - R, cy + i * pitch + phase - w / 2, cx + R, cy + i * pitch + phase + w / 2), angle, (cx, cy)) for i in range(-n, n + 1)]))
def swell(field, inside, lines, lo, hi, step=.8, soft=1.6):
    """Banknote shading: thin lines that thicken wherever `inside` lies under them. `lines` are point lists."""
    shapely.prepare(inside); out = []
    for ln in lines:
        p = np.array(shapely.segmentize(LineString(ln), step).coords)
        d = shapely.distance(shapely.points(p), inside); e = shapely.distance(shapely.points(p), inside.boundary)
        s = np.where(d > 0, -e, e); k = np.clip(s / soft * .5 + .5, 0, 1); k = k * k * (3 - 2 * k); w = (lo + (hi - lo) * k) / 2
        t = np.gradient(p, axis=0); t /= np.maximum(np.hypot(t[:, 0], t[:, 1]), 1e-9)[:, None]; n = np.c_[-t[:, 1], t[:, 0]]
        out.append(Polygon(np.r_[p + n * w[:, None], (p - n * w[:, None])[::-1]]).buffer(0))
    g = U(out)
    return g.intersection(field) if field is not None else g
def corners(x0, y0, x1, y1, s): return U([box(x - s / 2, y - s / 2, x + s / 2, y + s / 2) for x in (x0, x1) for y in (y0, y1)])
def frame(x0, y0, x1, y1, w): return box(x0, y0, x1, y1).difference(box(x0 + w, y0 + w, x1 - w, y1 - w))
def cross(x, y, s, w): return box(x - s, y - w / 2, x + s, y + w / 2).union(box(x - w / 2, y - s, x + w / 2, y + s))
def polys(g):
    if g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    return [p for q in getattr(g, 'geoms', []) for p in polys(q)]
def d(g, tol=.02):
    f = lambda v: ('%.2f' % v).rstrip('0').rstrip('.'); o = []
    for p in polys(shapely.simplify(g, tol)):
        if p.area < .02: continue
        for r in [p.exterior, *p.interiors]: o.append('M' + 'L'.join(f(x) + ' ' + f(y) for x, y in list(r.coords)[:-1]) + 'Z')
    return ''.join(o)

# ---- the site's typeface, as outlines (OFL)
_F = {}
def gothic(text, size, wdth=100, track=0):
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont
    from fontTools.pens.recordingPen import DecomposingRecordingPen
    if wdth not in _F:
        p = Path(__file__).resolve().parents[3] / 'node_modules/@fontsource-variable/special-gothic/files/special-gothic-latin-wdth-normal.woff2'
        F = TTFont(p); ax = {a.axisTag: a.defaultValue for a in F['fvar'].axes}; ax['wdth'] = wdth
        _F[wdth] = instantiateVariableFont(F, {k: v for k, v in ax.items()})
    F = _F[wdth]; gs, cm, k = F.getGlyphSet(), F.getBestCmap(), size / F['head'].unitsPerEm; x, out = 0, []
    for ch in text:
        n = cm[ord(ch)]; pen = DecomposingRecordingPen(gs); gs[n].draw(pen); rings, cur = [], []
        for op, a in pen.value:
            if op == 'moveTo': cur = [a[0]]
            elif op == 'lineTo': cur.append(a[0])
            elif op == 'qCurveTo':
                pts = list(a); p0 = cur[-1]
                for i, c in enumerate(pts[:-1]):
                    e = pts[-1] if i == len(pts) - 2 else ((c[0] + pts[i + 1][0]) / 2, (c[1] + pts[i + 1][1]) / 2)
                    cur += [((1 - s) ** 2 * p0[0] + 2 * s * (1 - s) * c[0] + s * s * e[0], (1 - s) ** 2 * p0[1] + 2 * s * (1 - s) * c[1] + s * s * e[1]) for s in np.linspace(0, 1, 17)[1:]]; p0 = e
            elif op == 'curveTo':
                p0 = cur[-1]; a1, a2, a3 = a
                cur += [tuple((1 - s) ** 3 * p0[i] + 3 * s * (1 - s) ** 2 * a1[i] + 3 * s * s * (1 - s) * a2[i] + s ** 3 * a3[i] for i in (0, 1)) for s in np.linspace(0, 1, 17)[1:]]
            elif op in ('closePath', 'endPath') and len(cur) > 2: rings.append(cur)
        big = sorted((Polygon(r).buffer(0) for r in rings), key=lambda q: -q.area); g = Polygon()
        for q in big: g = g.difference(q) if g.contains(q.representative_point()) else g.union(q)
        out.append(af.affine_transform(g, [k, 0, 0, -k, x * k, 0])); x += gs[n].width + track
    return out
