"""One hundred symbols. No monograms, no house colours. Drawn around 0,0 inside about 200 x 200, y pointing down.
Each returns [(shape, colour), ...] painted in order. The colour None cuts through everything painted before it."""
from kit import *
SYM = []
def sym(name, note, group, bg):
    def w(f): SYM.append((name, note, group, bg, f)); return f
    return w
A_, X_, T_, L_ = 'The letter A', 'Abstract', 'Software and tools', 'Places and creatures'
P = lambda *p: Polygon(p)
sin, cos, pi = math.sin, math.cos, math.pi
def pol(r, a): a = math.radians(a - 90); return r * cos(a), r * sin(a)          # degrees, clockwise from the top
def ngon(n, r, a=0): return Polygon([pol(r, a + i * 360 / n) for i in range(n)])
def star(n, R, r, a=0): return Polygon([pol(R if i % 2 == 0 else r, a + i * 180 / n) for i in range(2 * n)])
def ell(x, y, a, b, t=0): return move(rot(af.scale(disc(0, 0, 100), a / 100, b / 100, origin=(0, 0)), t), x, y)
def ves(w, h): R = (w * w + h * h) / 4 / w; return Point(R - w / 2, 0).buffer(R, quad_segs=180).intersection(Point(w / 2 - R, 0).buffer(R, quad_segs=180))
def ann(R, r, x=0, y=0): return disc(x, y, R).difference(disc(x, y, r))
def arc(r, a0, a1, w, x=0, y=0, cap='flat'): return LineString([(x + pol(r, a)[0], y + pol(r, a)[1]) for a in np.linspace(a0, a1, 90)]).buffer(w / 2, cap_style=cap, quad_segs=24)
def bez(p0, p1, p2, p3, n=60): t = np.linspace(0, 1, n)[:, None]; p0, p1, p2, p3 = map(np.array, (p0, p1, p2, p3)); return ((1 - t) ** 3 * p0 + 3 * t * (1 - t) ** 2 * p1 + 3 * t * t * (1 - t) * p2 + t ** 3 * p3).tolist()
def soft(g, r): return g.buffer(-r).buffer(r * 2, quad_segs=24).buffer(-r, quad_segs=24)   # rounds outer corners, then inner ones
def outr(g, r): return g.buffer(-r, join_style='mitre').buffer(r, quad_segs=24)
def bx(cx, cy, w, h, r=0): return rr(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, r)
def half(g, side): return g.intersection({'l': box(-300, -300, 0, 300), 'r': box(0, -300, 300, 300), 't': box(-300, -300, 300, 0), 'b': box(-300, 0, 300, 300)}[side])
def A(w=180, h=180, t=44, bar=True):
    g = move(sharp('A', w, h, t, t * .72), -w / 2, -h / 2); return g
def spark(r, k=.16): return Polygon([(math.copysign(abs(cos(a)) ** (1 / k / 2), cos(a)) * r, math.copysign(abs(sin(a)) ** (1 / k / 2), sin(a)) * r) for a in np.linspace(0, 2 * pi, 241)[:-1]]).buffer(0)

# ================================================================ the letter A
@sym('Folded A', 'Two strips of card leaning on each other.', A_, '#ffffff')
def _(): return [(P((-100, 90), (-22, -90), (22, -90), (-52, 90)), '#1d2bff'), (P((-22, -90), (22, -90), (100, 90), (52, 90)), '#0b1057'), (P((-32, 44), (32, 44), (32 + 13, 74), (-45, 74)), '#7c86ff')]
@sym('Point of focus', 'The crossbar has become a dot.', A_, '#ff4f2e')
def _(): return [(stroke([(-84, 88), (0, -84), (84, 88)], 36), '#fff4e8'), (disc(0, 56, 24), '#fff4e8')]
@sym('A in the round', 'Cut out of a disc with nothing left over.', A_, '#f3efe6')
def _(): return [(disc(0, 0, 100), '#171717'), (P((-13, -100), (13, -100), (74, 110), (34, 110), (0, -26), (-34, 110), (-74, 110)).union(box(-46, 30, 46, 48)), None)]
@sym('Doorways', 'Three arches, one inside the next.', A_, '#fff6ea')
def _():
    o = []
    for r, c in ((96, '#f2542d'), (68, '#f5a21d'), (40, '#0e9594')): g = disc(0, -4, r).union(box(-r, -4, r, 96)).difference(disc(0, -4, r - 22).union(box(-r + 22, -4, r - 22, 97))); o.append((g, c))
    return o + [(box(-18, 26, 18, 44), '#0e9594')]
@sym('Lift off', 'Chevrons that build from light to dark.', A_, '#eef2ff')
def _(): return [(P((-90, y + 50), (0, y - 36), (90, y + 50), (90, y + 84), (0, y - 2), (-90, y + 84)), c) for y, c in ((-58, '#a9b8ff'), (-12, '#5f7bff'), (34, '#1a34d6'))]
@sym('Quarter A', 'A quarter circle meets a straight edge.', A_, '#ffffff')
def _(): return [(disc(96, 92, 188).intersection(box(-92, -96, -2, 92)), '#ff3d68'), (box(6, -96, 92, 92), '#2b0a3d'), (box(6, 24, 50, 92), None), (disc(49, -36, 20), '#ffd23f')]
@sym('Two inks', 'A lowercase a from a circle and a bar, overprinted.', A_, '#fbf7ef')
def _():
    c, b = disc(-14, 0, 82), box(22, -82, 82, 82); return [(c, '#ff5a5f'), (b, '#00a6a6'), (c.intersection(b), '#22314f'), (disc(-22, 0, 30), None)]
@sym('Corner stone', 'A lowercase a with one square corner to stand on.', A_, '#0a3d2e')
def _(): return [(disc(0, 0, 94) | box(0, 0, 94, 94), '#c8f560'), (disc(-6, 0, 40) | box(-6, 0, 34, 40), None), (box(48, 40, 54, 100), None)]
@sym('Paper A', 'One sheet, three folds.', A_, '#f6f7f9')
def _(): return [(P((-96, 86), (0, -92), (0, -14), (-50, 86)), '#12b886'), (P((0, -92), (96, 86), (50, 86), (0, -14)), '#0b7a5b'), (P((-50, 86), (0, -14), (22, 30)), '#63e6be')]
@sym('Impossible A', 'A triangle you can draw but never build.', A_, '#ffffff')
def _():
    n = [pol(1, a) for a in (60, 180, 300)]; ds = (17, 45, 73)
    def x(i, a, j, b): (p, q), (r, s) = n[i % 3], n[j % 3]; D = p * s - q * r; return (ds[a] * s - ds[b] * q) / D, (p * ds[b] - r * ds[a]) / D + 18
    return [(P(x(k, 0, k - 1, 0), x(k, 0, k + 1, 1), x(k + 1, 1, k + 2, 2), x(k + 1, 2, k + 2, 2), x(k + 1, 2, k, 1), x(k, 1, k - 1, 0)), c) for k, c in enumerate(('#0f172a', '#64748b', '#f97316'))]
@sym('North star', 'An A with a star where the hole should be.', A_, '#10153d')
def _(): return [(P((-96, 92), (-18, -92), (18, -92), (96, 92)), '#f7c948'), (move(spark(46), 0, 28), None), (P((-34, 93), (0, 66), (34, 93)), None)]
@sym('Sunrise peak', 'A mountain, a slope and the first light.', A_, '#ffe9d6')
def _(): return [(disc(34, -34, 46), '#ff7a45'), (P((-100, 84), (-14, -78), (72, 84)), '#23395b'), (P((-14, -78), (72, 84), (18, 84), (-30, -48)), '#406e8e'), (P((14, 84), (57, 10), (100, 84)), '#8ea8c3')]
@sym('Pointer', 'A cursor that is also an A.', A_, '#ffffff')
def _(): return [(soft(P((0, -96), (84, 92), (0, 48), (-84, 92)), 5), '#6d28d9'), (P((0, -14), (26, 44), (0, 30), (-26, 44)), None)]
@sym('Ten points', 'Ten dots in a triangle. Seven light up to make the A.', A_, '#141414')
def _(): return [(disc((i - j / 2) * 54, -80 + j * 50, 20), '#ff6b35' if (j, i) in ((0, 0), (1, 0), (1, 1), (2, 0), (2, 2), (3, 0), (3, 3)) else '#4a4a4a') for j in range(4) for i in range(j + 1)]
@sym('Steps', 'Built up one block at a time.', A_, '#e9fbf1')
def _(): return [(U([box(-14 + s * (j * 17) - 17, -94 + j * 38, -14 + s * (j * 17) + 45, -94 + j * 38 + 36) for j in range(5) for s in (1, -1)] + [box(-40, -18, 40, 18)]), '#0f9d58')]
@sym('Slash', 'One clean diagonal through a soft tile.', A_, '#ffffff')
def _(): return [(bx(0, 0, 190, 190, 46), '#111827'), (P((-66, 62), (-8, -62), (26, -62), (-32, 62)), '#ffffff'), (P((22, -2), (40, -40), (76, 62), (42, 62)), '#22d3ee')]
@sym('Open road', 'An A that runs to the horizon.', A_, '#ffd166')
def _(): return [(P((-96, 92), (-20, -92), (20, -92), (96, 92)), '#1b1b1e'), *[(P((-w, y), (w, y), (w * 1.35, y + h), (-w * 1.35, y + h)), '#ffd166') for y, h, w in ((-70, 22, 3), (-28, 34, 5), (32, 44, 8))]]
@sym('Dividers', 'The tool that draws circles, standing like an A.', A_, '#f4efe2')
def _(): return [(arc(74, 128, 232, 7, 0, 10), '#c08a3e'), (P((-7, -66), (7, -66), (-58, 96), (-64, 96)), '#243b53'), (P((-7, -66), (7, -66), (64, 96), (58, 96)), '#243b53'), (disc(0, -66, 24), '#243b53'), (disc(0, -66, 9), None), (box(-6, -104, 6, -86), '#243b53')]
@sym('Base camp', 'A tent with the flap open.', A_, '#12372a')
def _(): return [(P((-100, 80), (0, -84), (100, 80)), '#fbfada'), (P((0, -20), (44, 80), (-44, 80)), None), (P((0, -20), (0, 80), (-44, 80)), '#adbc9f'), (stroke([(-12, -104), (6, -74)], 7), '#fbfada'), (stroke([(12, -104), (-6, -74)], 7), '#fbfada')]
@sym('One line A', 'Drawn without lifting the pen. The bar is a loop.', A_, '#ffffff')
def _():
    p = [(-88, 88)] + bez((-88, 88), (-40, -10), (-26, -88), (0, -88)) + bez((0, -88), (30, -88), (44, 20), (66, 74)) + bez((66, 74), (78, 100), (100, 60), (72, 44)) + bez((72, 44), (30, 24), (-30, 26), (-88, 34))
    return [(stroke(p, 19, 'round', 'round'), '#e11d74')]
@sym('Solid A', 'A block of a letter, lit from the left.', A_, '#e8ecf4')
def _():
    g = move(sharp('A', 128, 150, 40, 28), -84, -62); s = U([move(g, k * 40, -k * 26) for k in np.linspace(0, 1, 60)]); return [(s, '#2f3e9e'), (g, '#ff8fa3')]
@sym('Fast A', 'Leaning forward and already moving.', A_, '#ffffff')
def _():
    g = af.skew(A(150, 170, 42), -14, 0, origin=(0, 0)); return [(g.difference(U([box(-200, y, x, y + 7) for y, x in ((-26, -8), (4, -22), (34, -30), (62, -48))])), '#e63946'), *[(box(-104, y, x, y + 9), '#e63946') for y, x in ((10, -74), (40, -88))]]
@sym('Switched on', 'The crossbar is a toggle.', A_, '#f1f5ff')
def _(): return [(stroke([(-80, 90), (0, -84), (80, 90)], 34, 'round', 'round'), '#1e293b'), (bx(0, 44, 116, 48, 24), '#f1f5ff'), (bx(0, 44, 100, 36, 18), '#22c55e'), (disc(31, 44, 13), '#ffffff')]
@sym('Command line', 'A caret and a cursor. Any engineer will get it.', A_, '#0d1117')
def _(): return [(stroke([(-74, 40), (0, -84), (74, 40)], 30), '#3fb950'), (box(-42, 66, 42, 92), '#e6edf3')]
@sym('Hex A', 'An A standing inside a hexagon nut.', A_, '#ffffff')
def _(): return [(ngon(6, 104), '#0ea5e9'), (P((0, -62), (54, 104), (24, 104), (0, 18), (-24, 104), (-54, 104)), None), (P((0, -62), (54, 104), (-54, 104)) & box(-60, 42, 60, 58), '#0ea5e9')]
@sym('Mirror', 'An A and its reflection meet as an X.', A_, '#fff1f3')
def _():
    a = P((-64, -4), (-14, -96), (14, -96), (64, -4), (36, -4), (0, -70), (-36, -4)); b = scale(a, 1, -1); return [(a, '#be123c'), (b, '#fda4af'), (disc(0, -26, 11), '#be123c'), (disc(0, 26, 11), '#fda4af')]
@sym('Tide', 'A wave for a crossbar.', A_, '#e6fbff')
def _():
    t = P((-98, 90), (-20, -90), (20, -90), (98, 90)); w = lambda y: Polygon([(x, y + 11 * sin(x / 98 * 2 * pi)) for x in np.linspace(-120, 120, 121)] + [(120, 140), (-120, 140)]); return [(t.difference(w(4)), '#023e8a'), (t.intersection(w(16)).difference(w(42)), '#0096c7'), (t.intersection(w(54)), '#48cae4')]
@sym('Connected', 'Five nodes joined up. A small network and an A.', A_, '#1a1033')
def _():
    n = [(0, -78), (-38, 14), (38, 14), (-72, 82), (72, 82)]; return [(U([stroke([n[a], n[b]], 11) for a, b in ((0, 3), (0, 4), (1, 2))]), '#8b5cf6'), *[(disc(x, y, r), c) for (x, y), r, c in zip(n, (24, 17, 17, 20, 20), ('#facc15', '#f5f3ff', '#f5f3ff', '#f5f3ff', '#f5f3ff'))]]
@sym('Keyhole A', 'A rounded A you could put a key in.', A_, '#f7e7ce')
def _(): return [(disc(0, -10, 86).union(box(-86, -10, 86, 96)), '#7b2d26'), (disc(0, -14, 26).union(P((-12, -6), (12, -6), (26, 97), (-26, 97))), None)]
@sym('Serif', 'The old book letter, for a quieter company.', A_, '#faf7f2')
def _(): return [(U([P((-4, -96), (10, -96), (78, 84), (34, 84)), P((-4, -96), (6, -72), (-56, 86), (-66, 86)), box(-42, 24, 44, 32), box(-92, 84, -34, 92), box(8, 84, 100, 92)]), '#3b2f2f')]
@sym('Half and half', 'Light on one side, dark on the other.', A_, '#ffffff')
def _(): g = A(184, 184, 50); return [(half(box(-92, -92, 92, 92), 'l'), '#ffbe0b'), (half(g, 'r'), '#1b1b3a'), (half(g, 'l'), None)]
@sym('Ruled A', 'Straight lines that get shorter as they climb.', A_, '#ffffff')
def _():
    o = [bx(0, -88 + i * 19.4, 20 + i * 19.6, 11, 5.5) for i in range(10)]; return [(U(o), '#ef476f'), (P((0, 28), (26, 100), (-26, 100)), None)]
@sym('Trefoil A', 'Three soft drops leaning together.', A_, '#fef9ef')
def _(): return [(move(rot(ell(0, 0, 34, 84), 24), -40, 14), '#227c9d'), (move(rot(ell(0, 0, 34, 84), -24), 40, 14), '#fe6d73'), (move(rot(ell(0, 0, 34, 84), 24), -40, 14).intersection(move(rot(ell(0, 0, 34, 84), -24), 40, 14)), '#17324d'), (disc(0, 66, 18), '#ffcb77')]

# ================================================================ abstract
@sym('Four petals', 'Four leaves make an X.', X_, '#ffffff')
def _(): return [(rot(move(ves(62, 128), 0, -68), 45 + i * 90), c) for i, c in enumerate(('#ff006e', '#fb5607', '#ffbe0b', '#8338ec'))]
@sym('Back to back', 'Two curves that touch once.', X_, '#0b132b')
def _(): return [(ann(100, 66, -92, 0).intersection(box(-92, -200, 200, 200)), '#5bc0be'), (ann(100, 66, 92, 0).intersection(box(-200, -200, 92, 200)), '#f4f1de'), (ann(100, 66, -92, 0).intersection(ann(100, 66, 92, 0)), '#ee6c4d')]
@sym('Over and under', 'Two bands woven into a cross.', X_, '#f5f3ee')
def _():
    o = []; b = lambda x: rot(box(x - 14, -110, x + 14, 110), 45); c = lambda x: rot(box(x - 14, -110, x + 14, 110), -45)
    o += [(b(-22), '#264653'), (b(22), '#2a9d8f')]
    for x, k in ((-22, 0), (22, 1)):
        o += [(rot(box(x - 20, -110, x + 20, 110), -45).intersection(U([rot(box(y - 14, -110, y + 14, 110), 45) for i, y in enumerate((-22, 22)) if i == k])), None)]
        o += [(c(x).difference(rot(box((22 if k == 0 else -22) - 20, -110, (22 if k == 0 else -22) + 20, 110), 45)), '#e76f51')]
    return o
@sym('Meeting point', 'Four arrows that agree on the middle.', X_, '#fffbe6')
def _(): return [(rot(P((0, -12), (52, -64), (52, -98), (-52, -98), (-52, -64)), i * 90), c) for i, c in enumerate(('#d00000', '#ffba08', '#3f88c5', '#032b43'))]
@sym('Quarter turns', 'Four quarter circles in four tiles.', X_, '#ffffff')
def _():
    o = []
    for i, c in enumerate(('#ef233c', '#2b2d42', '#ffb703', '#219ebc')): o.append((rot(disc(-96, -96, 92).intersection(box(-96, -96, -4, -4)), i * 90), c))
    return o
@sym('Target X', 'An O caught in the arms of an X.', X_, '#ffe5ec')
def _(): return [(rot(U([bx(0, 0, 34, 220, 17), bx(0, 0, 220, 34, 17)]), 45), '#590d22'), (disc(0, 0, 50), None), (ann(38, 20), '#ff4d6d')]
@sym('Pinwheel', 'Four sails and a bit of wind.', X_, '#f0fdfa')
def _(): return [(rot(P((0, 0), (0, -96), (70, -96)), i * 90), c) for i, c in enumerate(('#0d9488', '#f59e0b', '#0d9488', '#f59e0b'))] + [(rot(P((0, 0), (70, -96), (96, -70), (96, 0)), i * 90).difference(rot(P((0, 0), (0, -96), (70, -96)), i * 90 + 90)), c) for i, c in enumerate(('#99f6e4', '#fde68a') * 2)]
@sym('Eight ways', 'A star cut from two squares.', X_, '#1b1a17')
def _(): a, b = box(-70, -70, 70, 70), rot(box(-70, -70, 70, 70), 45); return [(a, '#e45826'), (b, '#f0a500'), (a.intersection(b), '#e6d5b8'), (disc(0, 0, 26), None)]
@sym('Asterisk', 'The programmer’s “and everything else”.', X_, '#ffffff')
def _(): return [(U([rot(bx(0, -52, 34, 100, 17), i * 60) for i in range(6)]), '#4361ee'), (disc(0, 0, 13), None)]
@sym('Drift', 'Rings sliding off centre.', X_, '#fdf0d5')
def _(): return [(disc(0, y, r), c) for y, r, c in ((0, 98, '#780000'), (16, 78, '#c1121f'), (30, 58, '#f77f00'), (42, 38, '#fcbf49'), (52, 18, '#fdf0d5'))]
@sym('Ringed', 'A planet, its ring and one small moon.', X_, '#ffffff')
def _(): e = ell(0, 0, 104, 30, -24); r = e.difference(ell(0, 0, 84, 17, -24)); f = rot(box(-200, 0, 200, 200), -24); return [(disc(0, 0, 62), '#3a0ca3'), (e.buffer(5) & f & disc(0, 0, 63).difference(ell(0, 0, 80, 12, -24)), None), (r.difference(disc(0, 0, 67)) | (r & f), '#f72585'), (disc(74, 62, 11), '#ffb703')]
@sym('Common ground', 'Three circles and what they share.', X_, '#ffffff')
def _():
    c = [disc(*pol(42, a), 58) for a in (0, 120, 240)]; a, b, d = c; return [(a, '#ffd60a'), (b, '#ff5d8f'), (d, '#3a86ff'), (a & b, '#fb8500'), (b & d, '#7b2cbf'), (a & d, '#2a9d5c'), (a & b & d, '#14213d')]
@sym('Droplets', 'Four drops about to become one.', X_, '#e0fbfc')
def _(): return [(U([disc(*pol(56, 45 + i * 90), 38) for i in range(4)] + [disc(0, 0, 30)]).buffer(14, quad_segs=32).buffer(-26, quad_segs=32).buffer(12, quad_segs=32), '#3d5a80'), (disc(0, 0, 15), '#ee6c4d')]
@sym('Endless', 'A loop that crosses itself once.', X_, '#ffffff')
def _():
    a = [(96 * cos(t) / (1 + sin(t) ** 2) , 104 * sin(t) * cos(t) / (1 + sin(t) ** 2)) for t in np.linspace(-pi / 2, 3 * pi / 2, 300)]
    g = LineString(a).buffer(13, quad_segs=24); return [(g, '#7209b7'), (half(g, 'r'), '#4cc9f0'), (stroke([(-14, 15), (14, -15)], 37), None), (stroke([(-20, 20.5), (0, 0)], 26), '#7209b7'), (stroke([(0, 0), (20, -20.5)], 26), '#4cc9f0')]
@sym('Linked', 'Two rings that hold on to each other.', X_, '#101010')
def _():
    a, b = ann(66, 44, -36, 0), ann(66, 44, 36, 0); top = box(-30, -90, 30, 0); return [(a, '#ffffff'), (ann(72, 38, 36, 0) & a & top, None), (b, '#ff9f1c'), (ann(72, 38, -36, 0) & b & box(-30, 0, 30, 90), None), (a & box(-30, 0, 30, 90), '#ffffff')]
@sym('Turning square', 'One square, turned and shrunk six times.', X_, '#ffffff')
def _():
    o = []; r = 98 * 2 ** .5
    for i, c in enumerate(('#03045e', '#0077b6', '#00b4d8', '#90e0ef', '#caf0f8', '#ffb703')): o.append((ngon(4, r, 45 + i * 15), c)); r *= 1 / (cos(math.radians(15)) + sin(math.radians(15))) 
    return o
@sym('Shell', 'Quarter circles that keep growing.', X_, '#fff8f0')
def _():
    o = []; sq = [((-97, -60), 120, (23, 60)), ((23, -60), 74, (23, 14)), ((51, 14), 46, (51, 14)), ((23, 32), 28, (51, 32)), ((23, 14), 18, (41, 32)), ((41, 14), 10, (41, 24))]
    for ((x, y), s, c), col in zip(sq, ('#6a040f', '#9d0208', '#dc2f02', '#f48c06', '#ffba08', '#6a040f')): o.append((disc(*c, s) & box(x, y, x + s, y + s), col))
    return o
@sym('Daybreak', 'Rays with a steady rhythm.', X_, '#fff3c4')
def _(): return [(U([rot(P((-4.6, -34), (4.6, -34), (11, -98), (-11, -98)), i * 22.5) for i in range(16)]), '#f3722c'), (disc(0, 0, 25), '#f3722c')]
@sym('Layers', 'Three sheets of a system, stacked.', X_, '#f8fafc')
def _(): d_ = lambda y: P((0, y - 48), (96, y), (0, y + 48), (-96, y)); return [(d_(42), '#1e3a8a'), (d_(6).buffer(5, join_style='mitre'), None), (d_(6), '#3b82f6'), (d_(-30).buffer(5, join_style='mitre'), None), (d_(-30), '#93c5fd')]
@sym('Staircase', 'Cubes going up.', X_, '#ffffff')
def _():
    o = []; k = 38; c, s = k * cos(pi / 6), k / 2
    def cube(x, y): return [(P((x, y - k), (x + c, y - s), (x, y), (x - c, y - s)), '#ffd6a5'), (P((x - c, y - s), (x, y), (x, y + k), (x - c, y + s)), '#ff7b54'), (P((x + c, y - s), (x, y), (x, y + k), (x + c, y + s)), '#7a1f3d')]
    for i, j in ((-1, 1), (0, 1), (1, 1), (0, 0), (1, 0), (1, -1)): o += cube(i * 2 * c, 18 + j * k)
    return o
@sym('Latitude', 'A ball drawn with nothing but stripes.', X_, '#0f172a')
def _(): return [(disc(0, 0, 96) & U([box(-100, y, 100, y + h) for y, h in ((-96, 30), (-60, 25), (-29, 20), (-3, 15), (18, 11), (35, 8), (49, 6), (61, 4.5), (72, 3.5), (82, 2.5))]), '#fb7185')]
@sym('School of shapes', 'Circle, square and triangle at work.', X_, '#f4f1ea')
def _(): return [(disc(-46, -46, 46), '#e63946'), (box(4, -92, 92, -4), '#f4c430'), (P((-92, 92), (-46, 4), (0, 92)), '#1d3557'), (disc(4, 92, 88) & box(4, 4, 92, 92), '#1d3557'), (disc(48, -48, 20), '#1d3557')]
@sym('Trinity knot', 'One line, three corners, no end.', X_, '#0b3d2e')
def _():
    c = [pol(48, a) for a in (0, 120, 240)]; r = 83; w = 15; o = [(arc(r, a - 92 + 180, a + 92 + 180, w, *p), '#e9c46a') for p, a in zip(c, (0, 120, 240))]
    g = U([x for x, _ in o]); return [(g, '#e9c46a')] + [q for a in (0, 120, 240) for q in ((move(arc(r, a + 198, a + 226, w + 10), *pol(48, a)), None), (move(arc(r, a + 194, a + 230, w), *pol(48, a)), '#e9c46a'))]
@sym('Bloom', 'Eight rings crossing in the middle.', X_, '#ffffff')
def _(): return [(U([ann(46, 40.5, *pol(48, i * 45)) for i in range(8)]), '#c2185b')]
@sym('Aperture', 'Six blades, half open.', X_, '#ffffff')
def _():
    h = ngon(6, 100); o = []; r = 34
    for i, c in enumerate(('#264653', '#2a9d8f', '#8ab17d', '#e9c46a', '#f4a261', '#e76f51')):
        a, b = pol(r, i * 60), pol(r, i * 60 + 60); dx, dy = b[0] - a[0], b[1] - a[1]; e = (a[0] + dx * 9, a[1] + dy * 9); a2, b2 = pol(r, i * 60 + 60), pol(r, i * 60 + 120); f = (a2[0] + (b2[0] - a2[0]) * 9, a2[1] + (b2[1] - a2[1]) * 9)
        o.append((P(b, e, f).buffer(0) & disc(0, 0, 98), c))
    return [(g.buffer(-1.6), c) for g, c in o]
@sym('Cut gem', 'Eight facets, one light source.', X_, '#f3e8ff')
def _():
    t, m = -62, -14; return [(P((-56, t), (-20, t), (-42, m), (-98, m)), '#a855f7'), (P((-20, t), (20, t), (42, m), (-42, m)), '#d8b4fe'), (P((20, t), (56, t), (98, m), (42, m)), '#9333ea'), (P((-98, m), (-42, m), (0, 92)), '#7e22ce'), (P((-42, m), (42, m), (0, 92)), '#c084fc'), (P((42, m), (98, m), (0, 92)), '#581c87')]
@sym('Handover', 'One curve, two sides, nothing dropped between them.', X_, '#ffffff')
def _(): q = box(-92, -92, 92, 92); a = (box(-92, -92, 0, 92) | disc(0, 46, 46)).difference(disc(0, -46, 46)); return [(q, '#ffb4a2'), (a, '#6d6875')]
@sym('Signal', 'Bars that rise, peak and settle.', X_, '#111111')
def _(): return [(bx(x, 0, 19, h, 9.5), c) for x, h, c in zip(range(-84, 85, 28), (44, 92, 140, 190, 128, 76, 36), ('#00f5d4', '#00bbf9', '#4d8dff', '#9b5de5', '#f15bb5', '#ff7aa2', '#fee440'))]
@sym('Ripple tile', 'Arcs from two corners of a tile.', X_, '#ffffff')
def _():
    b = box(-92, -92, 92, 92); g = U([ann(r, r - 13, -92, 92) for r in (39, 65, 91, 117)]) ; h = U([ann(r, r - 13, 92, -92) for r in (39, 65, 91, 117)]).difference(disc(-92, 92, 124)); return [(b, '#073b4c'), (g & b, '#06d6a0'), (h & b, '#ffd166')]
@sym('Relay', 'Three runners, each passing to the next.', X_, '#ffffff')
def _(): return [x for a, c in ((0, '#ff595e'), (120, '#1982c4'), (240, '#8ac926')) for x in ((arc(70, a, a + 88, 36, cap='round'), c), (disc(*pol(70, a + 88), 9), '#ffffff'))]
@sym('Five petals', 'A flower on a slow turn.', X_, '#fff7ed')
def _():
    o = []
    for i, c in enumerate(('#7c2d12', '#c2410c', '#ea580c', '#fb923c', '#fdba74')): o.append((rot(P(*bez((0, -14), (40, -30), (70, -70), (34, -98)), *bez((34, -98), (0, -108), (-44, -84), (0, -14))), i * 72), c))
    return o
@sym('Offset', 'A square, a slip and the space it leaves.', X_, '#e5e5e5')
def _(): a, b = bx(-24, -24, 136, 136), bx(24, 24, 136, 136); return [(a, '#000000'), (b, '#fca311'), (a & b, '#ffffff')]
@sym('Contour', 'The lines on a map around a high point.', X_, '#283618')
def _():
    f = lambda k: Polygon([(k * (78 + 14 * sin(2 * a + 1) + 9 * sin(3 * a)) * cos(a) + (1 - k) * 16, k * (78 + 14 * sin(2 * a + 1) + 9 * sin(3 * a)) * sin(a) - (1 - k) * 20) for a in np.linspace(0, 2 * pi, 181)[:-1]]); return [(U([f(k).difference(f(k).buffer(-6)) for k in (1.1, .86, .62, .38)] + [f(.15)]), '#fefae0')]
@sym('Bricks', 'Four rounded pieces that close to a square.', X_, '#ffffff')
def _(): return [(rot(bx(-34, -66, 120, 56, 28), i * 90), c) for i, c in enumerate(('#ff6392', '#5aa9e6', '#ffe45e', '#7fc8f8'))] + [(disc(0, 0, 20), '#1d2d44')]

# ================================================================ software and tools
@sym('Spark', 'A bright idea with a smaller one beside it.', T_, '#1e1b4b')
def _(): return [(move(spark(84), -14, 12), '#a5b4fc'), (move(spark(36), 64, -62), '#fbbf24')]
@sym('Brackets', 'Code with something good inside.', T_, '#ffffff')
def _(): return [(stroke([(-46, -72), (-94, 0), (-46, 72)], 26, 'round', 'round'), '#0f766e'), (stroke([(46, -72), (94, 0), (46, 72)], 26, 'round', 'round'), '#0f766e'), (disc(0, 0, 22), '#f97316')]
@sym('Terminal', 'A small window, waiting for a command.', T_, '#dbeafe')
def _(): return [(bx(0, 0, 200, 156, 22), '#1e293b'), (stroke([(-64, -34), (-28, 0), (-64, 34)], 17, 'round', 'round'), '#4ade80'), (bx(30, 34, 72, 15, 7), '#f8fafc')]
@sym('Chip', 'A processor with a warm core.', T_, '#ecfdf5')
def _():
    pins = U([rot(bx(x, -84, 12, 34, 6), a) for a in (0, 90, 180, 270) for x in (-36, 0, 36)]); return [(pins, '#065f46'), (bx(0, 0, 138, 138, 22), '#065f46'), (bx(0, 0, 66, 66, 10), None), (bx(0, 0, 44, 44, 6), '#f43f5e')]
@sym('Helper', 'A friendly robot. It reads your invoices.', T_, '#ffedd5')
def _(): return [(box(-4, -98, 4, -66), '#1f2937'), (disc(0, -92, 13), '#f97316'), (bx(-92, 10, 20, 52, 10) | bx(92, 10, 20, 52, 10), '#f97316'), (bx(0, 10, 164, 140, 46), '#1f2937'), (bx(0, 6, 124, 70, 35), '#ffffff'), (disc(-28, 6, 13) | disc(28, 6, 13), '#1f2937'), (bx(0, 60, 40, 8, 4), '#f97316')]
@sym('Rocket', 'Ready to launch, pointing up.', T_, '#0c1445')
def _():
    b = P(*bez((0, -100), (50, -60), (44, 10), (32, 50)), *bez((-32, 50), (-44, 10), (-50, -60), (0, -100))); return [(P((-34, 6), (-76, 62), (-28, 52)) | P((34, 6), (76, 62), (28, 52)), '#ff4d6d'), (b, '#ffffff'), (disc(0, -26, 17), '#3a86ff'), (P(*bez((-20, 58), (-24, 80), (-6, 88), (0, 106)), *bez((0, 106), (6, 88), (24, 80), (20, 58))), '#ffb703')]
@sym('Paper plane', 'A message on its way.', T_, '#0284c7')
def _(): return [(P((-96, -8), (98, -84), (-34, 24)), '#ffffff'), (P((98, -84), (-34, 24), (-26, 82), (4, 44), (48, 70)), '#bae6fd'), (P((-34, 24), (98, -84), (-8, 36), (-26, 82)), '#7dd3fc')]
@sym('Bulb', 'The idea before the engineering.', T_, '#fffbeb')
def _(): return [((disc(0, -24, 68) | P((-42, 20), (42, 20), (28, 56), (-28, 56))), '#f59e0b'), (stroke([(-26, -22), (-10, 6), (0, -18), (10, 6), (26, -22)], 9, 'round', 'round') | box(-14.5, 0, -5.5, 56) | box(5.5, 0, 14.5, 56), None), (bx(0, 70, 54, 12, 6) | bx(0, 88, 36, 12, 6), '#451a03')]
@sym('Key', 'Access, with a round handle and two teeth.', T_, '#1f2421')
def _(): return [(rot(ann(46, 22, 0, -52) | box(-11, -12, 11, 96) | box(8, 44, 40, 60) | box(8, 76, 32, 92), 40), '#dce1de'), ]
@sym('Block and gap', 'The piece that fits.', T_, '#ffffff')
def _():
    p = box(-70, -70, 70, 70); g = p.difference(disc(0, -62, 22)) .difference(disc(-62, 0, 22)) | disc(0, 82, 22) | disc(82, 0, 22) | box(-14, 60, 14, 76) | box(60, -14, 76, 14); return [(move(g, -8, -8), '#16a34a')]
@sym('Level', 'A bubble resting exactly in the middle.', T_, '#fef08a')
def _(): return [(bx(0, 0, 196, 84, 42), '#1c1917'), (bx(0, 0, 164, 52, 26), '#bef264'), (box(-32, -26, -26, 26) | box(26, -26, 32, 26), '#1c1917'), (ell(0, -4, 20, 14), '#fefce8')]
@sym('Cog and leaf', 'Machinery that grows.', T_, '#f0fdf4')
def _():
    g = Polygon([pol(r, i * 36 + q) for i in range(10) for r, q in ((74, -10), (96, -7), (96, 7), (74, 10))]); return [(g, '#14532d'), (disc(0, 0, 52), None), (rot(ves(46, 88), 35), '#22c55e'), (rot(box(-2, -30, 2, 50), 35), None)]
@sym('Speech', 'Two people talking. One of them is code.', T_, '#ffffff')
def _(): return [(bx(-20, -24, 148, 108, 30) | P((-74, 20), (-30, 24), (-78, 62)), '#2563eb'), (bx(34, 34, 124, 88, 26).buffer(7), None), (bx(34, 34, 124, 88, 26) | P((50, 66), (84, 60), (84, 100)), '#f472b6'), (stroke([(18, 18), (2, 34), (18, 50)], 8, 'round', 'round') | stroke([(50, 18), (66, 34), (50, 50)], 8, 'round', 'round'), '#ffffff')]
@sym('Plumb line', 'The oldest way to check something is true.', T_, '#efe6dd')
def _(): return [(box(-3, -100, 3, -20), '#231942'), (bx(0, -96, 90, 12, 3), '#231942'), (P((-34, -20), (34, -20), (34, 8), (0, 98), (-34, 8)), '#e07a5f'), (P((0, -20), (34, -20), (34, 8), (0, 98)), '#a44a3f')]
@sym('Branch', 'A copy, a change, and back to the main line.', T_, '#18181b')
def _(): return [(box(-52, -70, -38, 70) | stroke(bez((45, -30), (45, 30), (-45, 0), (-45, 50)), 14), '#a1a1aa'), (disc(-45, -72, 25), '#f43f5e'), (disc(-45, 72, 25), '#f43f5e'), (disc(45, -40, 25), '#38bdf8')]
@sym('Shield', 'Kept safe, checked twice.', T_, '#eff6ff')
def _(): s = P(*bez((0, -100), (30, -78), (56, -74), (82, -74)), *bez((82, -74), (90, 20), (50, 70), (0, 100)), *bez((0, 100), (-50, 70), (-90, 20), (-82, -74)), *bez((-82, -74), (-56, -74), (-30, -78), (0, -100))); return [(s, '#1e40af'), (half(s, 'r'), '#3b82f6'), (stroke([(-34, 0), (-8, 28), (40, -28)], 18, 'round', 'round'), '#ffffff')]

# ================================================================ places and creatures
@sym('Beetle', 'The bug from our site, calmed down.', L_, '#fef2f2')
def _():
    b = ell(0, 22, 58, 72); legs = U([stroke([(s * x, y) for x, y in q], 10, 'round', 'round') for s in (1, -1) for q in ([(44, -14), (78, -30), (86, -58)], [(54, 24), (96, 24)], [(44, 60), (78, 72), (84, 98)])]); return [(legs, '#450a0a'), (disc(0, -50, 30), '#450a0a'), (b.buffer(5), None), (b, '#dc2626'), (box(-3, -52, 3, 96), None), (disc(-28, 6, 11) | disc(28, 6, 11) | disc(-24, 48, 11) | disc(24, 48, 11), '#450a0a')]
@sym('Fox', 'Quick and clever, folded from triangles.', L_, '#fff7ed')
def _(): return [(P((-92, -84), (-30, -40), (-70, 14)), '#c2410c'), (P((92, -84), (30, -40), (70, 14)), '#9a3412'), (P((-30, -40), (30, -40), (0, 90)), '#f97316'), (P((-30, -40), (-70, 14), (0, 90)), '#ffedd5'), (P((-30, -40), (-70, 14), (0, 90)), '#fdba74'), (P((30, -40), (70, 14), (0, 90)), '#fb923c'), (P((-16, 60), (16, 60), (0, 90)), '#1c1917'), (P((-42, 6), (-22, 16), (-38, 22)) | P((42, 6), (22, 16), (38, 22)), '#1c1917')]
@sym('Owl', 'Wide awake at two in the morning.', L_, '#312e81')
def _(): return [(P((-84, -92), (-20, -66), (20, -66), (84, -92), (84, 20), (0, 96), (-84, 20)).buffer(-8).buffer(8), '#e0e7ff'), (disc(-38, -24, 36) | disc(38, -24, 36), '#312e81'), (disc(-38, -24, 24) | disc(38, -24, 24), '#facc15'), (disc(-34, -24, 11) | disc(42, -24, 11), '#312e81'), (P((-13, 0), (13, 0), (0, 28)), '#f97316')]
@sym('Elephant', 'Strong, patient, never forgets a bug.', L_, '#fde2e4')
def _(): return [(ell(-60, -18, 44, 62, 8) | ell(60, -18, 44, 62, -8), '#7c8db5'), (bx(0, -24, 88, 116, 44), '#4a5a85'), (stroke([(0, 10), (0, 62)] + bez((0, 62), (0, 96), (40, 100), (44, 72)), 28, 'round', 'round'), '#4a5a85'), (disc(-22, -24, 6) | disc(22, -24, 6), '#fde2e4'), (stroke([(-26, 28), (-32, 56)], 9, 'round') | stroke([(26, 28), (32, 50)], 9, 'round'), '#ffffff')]
@sym('Paper crane', 'Careful folds and a steady hand.', L_, '#ffffff')
def _(): return [(P((-10, 26), (10, -96), (48, 34)), '#f43f5e'), (P((-10, 26), (-52, -66), (24, 6)), '#fb7185'), (P((-98, -26), (-10, 26), (-22, 56)), '#be123c'), (P((-98, -26), (-82, -30), (-72, 2)), '#4c0519'), (P((-22, 56), (-10, 26), (48, 34), (10, 66)), '#e11d48'), (P((48, 34), (98, -40), (16, 62)), '#be123c')]
@sym('Whale', 'Big systems, moving quietly.', L_, '#cffafe')
def _():
    b = P(*bez((-96, 10), (-96, -64), (-6, -72), (28, -10)), *bez((28, -10), (40, 14), (56, 14), (66, -14)), *bez((72, 20), (66, 74), (-10, 76), (-40, 72)), *bez((-40, 72), (-76, 68), (-96, 46), (-96, 10))); t = P(*bez((68, -8), (40, -20), (36, -48), (38, -56)), *bez((38, -56), (56, -52), (66, -44), (70, -32)), *bez((70, -32), (76, -44), (88, -52), (102, -54)), *bez((102, -54), (104, -34), (92, -14), (72, 14))); return [((b | t).buffer(2).buffer(-2), '#155e75'), (b & ell(-30, 78, 80, 34), '#67e8f9'), (disc(-58, 6, 6), '#ffffff')]
@sym('Bee', 'Small, busy and good at building.', L_, '#fefce8')
def _(): b = ell(0, 22, 46, 70); return [(ell(-48, -28, 24, 50, -48) | ell(48, -28, 24, 50, 48), '#bae6fd'), (b, '#facc15'), (b & (box(-60, -8, 60, 12) | box(-60, 32, 60, 52) | box(-60, 70, 60, 100)), '#1c1917'), (disc(0, -56, 27), '#1c1917'), (stroke([(-10, -78), (-24, -100)], 6, 'round') | stroke([(10, -78), (24, -100)], 6, 'round'), '#1c1917')]
@sym('Lotus', 'Seven petals, opening.', L_, '#4a044e')
def _(): return [(move(rot(ves(w, h), a, (0, h / 2)), 0, 66 - h / 2), c) for a, w, h, c in ((-78, 44, 108, '#a21caf'), (78, 44, 108, '#a21caf'), (-52, 50, 128, '#d946ef'), (52, 50, 128, '#d946ef'), (-26, 54, 142, '#f0abfc'), (26, 54, 142, '#f0abfc'), (0, 56, 150, '#fdf4ff'))]
@sym('Peacock', 'One feather, five colours.', L_, '#ffffff')
def _():
    drop = lambda k, y=0: move(scale(P(*bez((0, 90), (-70, 10), (-74, -90), (0, -90)), *bez((0, -90), (74, -90), (70, 10), (0, 90))), k), 0, y); return [(drop(1.08), '#0f766e'), (drop(.84, -8), '#84cc16'), (drop(.6, -18), '#d97706'), (drop(.42, -26), '#22d3ee'), (disc(0, -36, 17) | P((-9, -24), (9, -24), (0, 4)), '#1e1b4b')]
@sym('Lighthouse', 'Someone is always looking out.', L_, '#0f2747')
def _(): return [(P((-4, -66), (-104, -100), (-104, -34)) | P((4, -66), (104, -100), (104, -34)), '#fde047'), (P((-22, -46), (22, -46), (38, 92), (-38, 92)), '#ffffff'), (P((-22, -46), (22, -46), (38, 92), (-38, 92)) & (box(-50, -14, 50, 18) | box(-50, 50, 50, 82)), '#ef4444'), (box(-15, -80, 15, -50), '#fde047'), (P((-24, -80), (0, -102), (24, -80)) | box(-28, -52, 28, -44), '#ef4444')]
@sym('Bridge', 'It gets you from an idea to the other side.', L_, '#ffe8d6')
def _():
    cab = LineString([(x, -60 + 72 * (1 - (x / 50) ** 2)) for x in np.linspace(-50, 50, 60)]); g = [cab.buffer(4), stroke(bez((-50, -60), (-66, -20), (-82, 6), (-100, 14)), 8), stroke(bez((50, -60), (66, -20), (82, 6), (100, 14)), 8), box(-100, 24, 100, 38), box(-58, -72, -42, 78), box(42, -72, 58, 78)] + [box(x - 2, -60 + 72 * (1 - (x / 50) ** 2), x + 2, 28) for x in (-30, -15, 0, 15, 30)]; return [(U(g), '#bc3908'), (Polygon([(x, 66 + 6 * sin(x / 100 * 4 * pi)) for x in np.linspace(-100, 100, 101)] + [(x, 84 + 6 * sin(x / 100 * 4 * pi)) for x in np.linspace(100, -100, 101)]), '#386fa4')]
@sym('Filter coffee', 'Tumbler and davara. This is how Bengaluru starts work.', L_, '#f5ebe0')
def _(): return [(P((-40, -54), (40, -54), (30, 44), (-30, 44)), '#c9ada7'), (box(-46, -62, 46, -52), '#9a8c98'), (P((-37, -30), (37, -30), (30, 44), (-30, 44)), '#6f4518'), (P((-74, 34), (74, 34), (56, 88), (-56, 88)), '#9a8c98'), (box(-82, 28, 82, 40), '#4a4e69'), (stroke(bez((-14, -70), (-28, -82), (0, -90), (-14, -104)), 7, 'round') | stroke(bez((14, -70), (0, -82), (28, -90), (14, -104)), 7, 'round'), '#6f4518')]
@sym('Auto', 'It finds a way through the traffic.', L_, '#ffffff')
def _():
    canopy = P(*bez((-96, -14), (-96, -58), (-88, -78), (-62, -78)), *bez((20, -78), (44, -78), (54, -50), (62, -20)), (50, -20), (34, -58), (-26, -58), (-26, -14))
    body = P((-96, -10), (-26, -10), (-26, 30), (44, 30), (54, -16), (64, -16), *bez((66, -12), (84, 0), (96, 20), (98, 52)), (-96, 52)); w = disc(-58, 56, 31) | disc(72, 60, 28)
    return [(body, '#15803d'), (canopy, '#facc15'), (bx(-62, -38, 40, 26, 6), None), (P((-20, 26), (-20, 4), (6, 4), (6, -14), (16, -14), (16, 26)), '#1c1917'), (w, None), (ann(24, 9, -58, 60) | ann(21, 8, 72, 63), '#1c1917'), (disc(88, 14, 7), '#facc15'), (stroke([(50, -10), (32, -4)], 5, 'round'), '#1c1917')]
@sym('Dome', 'A Bengaluru roofline at sunset.', L_, '#fb8b24')
def _(): return [(disc(0, 26, 92) & box(-100, -70, 100, 70), '#e36414'), (P(*bez((-46, 6), (-52, -34), (-14, -46), (0, -72)), *bez((0, -72), (14, -46), (52, -34), (46, 6))), '#5f0f40'), (box(-3, -92, 3, -66) | disc(0, -92, 7), '#5f0f40'), (box(-54, 6, 54, 18) | box(-96, 38, 96, 50) | box(-104, 78, 104, 92), '#5f0f40'), (U([box(x, 18, x + 9, 40) for x in (-46, -18.5, 9.5, 37)] + [box(x, 48, x + 13, 80) for x in np.linspace(-90, 77, 8)]), '#5f0f40')]
@sym('Rain tree', 'Wide shade from one trunk.', L_, '#fefae0')
def _(): return [(disc(-52, -14, 44) | disc(52, -14, 44) | disc(0, -46, 52) | box(-52, -10, 52, 30), '#606c38'), (disc(-24, -42, 26) | disc(30, -26, 22), '#8a9a4b'), (P((-9, 92), (-7, 20), (7, 20), (9, 92)) | stroke([(0, 50), (-34, 14)], 9) | stroke([(0, 42), (32, 6)], 9), '#7f4f24'), (bx(0, 94, 120, 8, 4), '#7f4f24')]
@sym('Watching eye', 'It notices the small things.', L_, '#083344')
def _(): return [(rot(ves(112, 204), 90), '#ecfeff'), (disc(0, 0, 46), '#06b6d4'), (disc(0, 0, 22), '#083344'), (disc(14, -14, 9), '#ecfeff')]
@sym('Statue', 'The home page statue, reduced to a profile of blocks.', L_, '#e7e5e4')
def _(): return [(disc(-4, -34, 56), '#78716c'), (P((6, -80), (52, -70), (56, -34), (74, -6), (56, 0), (58, 30), (22, 38), (-18, 30), (-18, -60)), '#fafaf9'), (P((-30, 10), (22, 30), (24, 60), (92, 96), (-92, 96), (-30, 56)), '#fafaf9'), (P((-92, 96), (-30, 56), (-6, 96)), '#a8a29e'), (U([disc(-4 + pol(54, a)[0], -34 + pol(54, a)[1], 15) for a in range(200, 380, 26)]), '#57534e'), (stroke([(36, -40), (50, -38)], 5, 'round'), '#57534e')]
