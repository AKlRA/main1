"""The fifty logo studies. Each returns one shape in one colour and always holds the letters A X O R A A."""
from kit import *
MARKS = []
def mark(name, note, group):
    def w(f): MARKS.append((name, note, group, f)); return f
    return w
G = ['Blocks', 'Shapes', 'Banknote', 'Lowercase', 'Built and drafted', 'Ideas']
B, S, N, L, D, I = G
TWO = ['AXO', 'RAA']

# ---------------------------------------------------------------- blocks
@mark('Slab', 'Two rows of three, set as tight as masonry.', B)
def _(): return U(grid('sharp', TWO, 100, 118, 7, 31, 25))
@mark('Checker', 'The site’s tiles. Every other letter is cut out.', B)
def _():
    o = []
    for n, c in enumerate(WORD):
        x, y = n % 3 * 100, n // 3 * 100; g = move(arch(c, 62, 66, 17, 15), x + 19, y + 17)
        o.append(box(x, y, x + 100, y + 100).difference(g) if n % 2 == 0 else g)
    return U(o)
@mark('Keyhole', 'Nearly solid. A dot and a cut are enough to read it.', B)
def _(): return U(grid('slit', TWO, 100, 112, 7, None, s=6))
@mark('Six tall', 'Six narrow letters that add up to one square.', B)
def _(): return U(justify('arch', ['AXORAA'], 300, [300], 7, [15.5]))
@mark('Six wide', 'The same idea turned on its side, like a stack of beams.', B)
def _(): return U([move(square(c, 216, 48, 46, 12.5) if c != 'X' else sharp(c, 216, 48, 50), 0, i * 55) for i, c in enumerate(WORD)])
@mark('Tower', 'Three rows of two in square-cut letters.', B)
def _(): return U(grid('square', ['AX', 'OR', 'AA'], 100, 92, 8, 25, 21))
@mark('Cut corners', 'Machined edges, like a milled part.', B)
def _(): return U(grid('chamfer', TWO, 100, 108, 8, 26, 23))
@mark('Big A, small rest', 'The A stands full height and the word finishes beside it.', B)
def _():
    r = grid('sharp', ['XO', 'RA', 'A'], 78, 68, 8, 21, 18)[:4]; w = 78 * 2 + 8
    return U([sharp('A', 210, 220, 52, 40), *[move(g, 214, 0) for g in r], move(sharp('A', w, 68, 28, 17), 214, 152)])
@mark('Stencil', 'One straight cut runs through every row.', B)
def _():
    g = U(grid('arch', TWO, 100, 112, 14, 29, 26)); return g.difference(U([box(i * 114 + 47.5, -5, i * 114 + 52.5, 250) for i in range(3)]))

@mark('Mosaic', 'Letters laid between ornament tiles, like a tiled wall.', B)
def _():
    o = []; k = 0
    for j in range(3):
        for i in range(4):
            x, y = i * 92, j * 92; t = box(0, 0, 86, 86)
            if (i + j) % 2 == 0: g = t.difference(move(sharp(WORD[k], 54, 58, 17, 14), 16, 14)); k += 1
            else:
                q = [disc(0, 0, 43), disc(86, 86, 43), disc(86, 0, 43), disc(0, 86, 43)]
                g = U(q).intersection(t) if j != 1 else t.difference(U(q)).difference(disc(43, 43, 8))
            o.append(move(g, x, y))
    return U(o)

# ---------------------------------------------------------------- shapes
@mark('Pyramid', 'One, two, three. The word climbs to a point.', S)
def _():
    o = []
    for j, r in enumerate(['A', 'XO', 'RAA']): o += [move(g, -len(r) * 53 + 3, j * 100) for g in grid('sharp', [r], 100, 92, 6, 30, 23)]
    return U(o)
def rows_in(half, rows, hs, gap, style='sharp', ts=None, b=26, y0=0):
    """Rows of letters stretched to fill an outline. `half(y)` is the half width of the outline at y."""
    o, y = [], y0
    for r, h, t in zip(rows, hs, ts or [30] * 9):
        n = len(r)
        for i, c in enumerate(r):
            def f(x, yy, i=i, n=n, y=y, h=h):
                Y = y + yy / 100 * h; w = half(Y); a = max(0.01, 2 * w - gap * (n - 1)) / n; return (-w + (a + gap) * i + x / 100 * a, Y)
            o.append(warp(STYLES[style](c, 100, 100, t, b), f))
        y += h + gap
    return U(o)
@mark('Coin', 'A solid disc with a milled edge.', S)
def _():
    n = 90; teeth = U([rot(box(-1.7, -160, 1.7, -146), i * 360 / n) for i in range(n)])
    return U([disc(0, 0, 141).difference(U([move(g, -99, -78) for g in grid('sharp', TWO, 62, 74, 6, 20, 16.5)])), teeth, disc(0, 0, 160).difference(disc(0, 0, 157))])
@mark('Diamond', 'One, two, two, one, cut out of a tile stood on its corner.', S)
def _():
    o = []; R = 196
    for r, y in (('A', -104), ('XO', -35), ('RA', 35), ('A', 104)): o += [move(g, -(len(r) * 62 - 6) / 2, y - 29) for g in grid('sharp', [r], 56, 58, 6, 17, 14)]
    return poly((0, -R), (R, 0), (0, R), (-R, 0)).buffer(-8, join_style='mitre').difference(U(o))
@mark('Hexagon', 'A six-sided nut, one letter to a side. Read it clockwise.', S)
def _():
    o = []
    for i, c in enumerate(WORD):
        t = poly((-30, -52), (30, -52), (92.4, -160), (-92.4, -160)).buffer(-3.5, join_style='mitre')
        o.append(rot(t.difference(move(sharp(c, 62, 62, 18, 14.5), -31, -145)), i * 60))
    return U(o)
@mark('Cog', 'A cog with a letter on every sixth of it. The hub is another O.', S)
def _():
    n = 24; k = lambda r, a: (r * math.cos(a), r * math.sin(a)); g = []
    for i in range(n): a = i * 2 * math.pi / n; g += [k(r, a + q * 2 * math.pi / n) for r, q in ((146, -.3), (164, -.17), (164, .17), (146, .3))]
    return Polygon(g).difference(U([disc(0, 0, 58)] + [rot(move(arch(c, 50, 58, 14.5, 13) if c != 'X' else sharp(c, 52, 58, 15), -25, -131), i * 60) for i, c in enumerate(WORD)]))
@mark('Lens', 'Small at the ends, tall in the middle.', S)
def _():
    o = []
    for i, c in enumerate(WORD):
        def f(x, y, i=i):
            X = i * 66 + x * .6; k = 34 + 84 * math.sin(math.pi * X / 390) ** 1.15; return X, (y / 50 - 1) * k
        o.append(warp(sharp(c, 100, 100, 28, 17), f))
    return U(o)
@mark('Arch window', 'The first A is a doorway and the rest are its steps.', S)
def _():
    r = justify('square', ['XO', 'RAA'], 240, [84, 84], 8, [27, 22], 21)
    return U([arch('A', 240, 178, 46, 30)] + [move(g, 0, 186) for g in r])
@mark('Keystone', 'The stone that holds the arch up. Three, two, one.', S)
def _(): return rows_in(lambda y: 170 - y * .38, ['AXO', 'RA', 'A'], [88, 88, 88], 8, 'square', [25, 23, 17], 23)
@mark('Flag', 'The word caught in a light wind.', S)
def _():
    o = []
    for i, c in enumerate(WORD):
        def f(x, y, i=i): X = i * 74 + x * .68; return X, y * 1.5 + 24 * math.sin(X / 444 * 2 * math.pi)
        o.append(warp(sharp(c, 100, 100, 30, 17), f))
    return U(o)

# ---------------------------------------------------------------- banknote
def hl(x0, x1, y0, y1, p): return [[(x0, y), (x1, y)] for y in np.arange(y0, y1 + .1, p)]
@mark('Banknote', 'Ruled lines swell where the letters are, the way money is engraved.', N)
def _():
    g = U(grid('sharp', TWO, 88, 104, 14, 31, 27)); return swell(None, g, hl(-22, 314, -20, 244, 6), .9, 4.9)
@mark('Ripple', 'Rings from one point. The word shows up as they thicken.', N)
def _():
    g = U(grid('sharp', TWO, 88, 104, 14, 31, 27)); f = disc(146, 111, 186); g = move(scale(g, .98, o=(146, 111)), 0, 0)
    return swell(f, g, [[(146 + r * math.cos(a), 111 + r * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 181)] for r in np.arange(4, 186, 6)], .9, 5)
@mark('Crossed lines', 'The letters lean one way and the paper leans the other.', N)
def _():
    g = U(grid('slit', TWO, 92, 100, 10, None, s=8)); f = box(-16, -16, 312, 226)
    return hatch(g, 45, 6.2, 4).union(hatch(f.difference(g.buffer(1.6)), -45, 6.2, 1))
@mark('Globe', 'The home page globe with the word wrapped around it.', N)
def _():
    R = 150; o = []
    def bend(X, Y):
        r = math.hypot(X, Y); k = R * math.sin(min(r, 1.5)) / r if r > 1e-6 else R; return X * k, Y * k
    for g in grid('sharp', TWO, 88, 98, 12, 31, 27): o.append(warp(move(g, -144, -104), lambda x, y: bend(x / 144 * 1.06, y / 104 * .82)))
    return swell(disc(0, 0, R), U(o), [[(-R, y + (1 - (x / R) ** 2) * 0) for x in (-R, R)] and [(x, y + math.copysign((abs(y) / R) * 16 * (1 - (x / R) ** 2), y)) for x in np.linspace(-R, R, 80)] for y in np.arange(-147, 148, 5.6)], .8, 4.7).union(disc(0, 0, R + 2).difference(disc(0, 0, R - .6)))
@mark('Halftone', 'Printed in dots. The big dots spell the word.', N)
def _():
    g = U(grid('sharp', TWO, 88, 104, 14, 32, 28)); shapely.prepare(g); o = []; p = 7.4
    for j, y in enumerate(np.arange(-16, 240, p * .866)):
        for x in np.arange(-18 + (j % 2) * p / 2, 312, p):
            q = Point(x, y).buffer(p / 2); k = q.intersection(g).area / q.area; o.append(Point(x, y).buffer(.75 + 2.75 * k, quad_segs=6))
    return U([q for q in o])
@mark('Shaded cut', 'Solid faces with an engraved shadow behind.', N)
def _():
    g = U(grid('sharp', TWO, 96, 112, 26, 28, 23)); s = U([move(g, i, i) for i in np.arange(0, 15, .5)]); return g.union(hatch(s.difference(g.buffer(2.2, join_style='mitre')), 0, 3.6, 1.5))
@mark('Rosette', 'A guilloche ring, drawn like the seal on a banknote.', N)
def _():
    o = []
    for k in range(9):
        a = np.linspace(0, 2 * math.pi, 721); r = 134 + 15 * np.sin(12 * a + k * 2 * math.pi / 9); o.append(LineString(np.c_[r * np.cos(a), r * np.sin(a)]).buffer(.75))
    o += [disc(0, 0, 154).difference(disc(0, 0, 151.5)), disc(0, 0, 116).difference(disc(0, 0, 114.5))]
    return U([shapely.simplify(q, .03) for q in o] + [scale(move(g, -150, -119), .5) for g in grid('sharp', TWO, 92, 114, 12, 30, 25)])
@mark('Inline', 'Three lines run side by side through every letter.', N)
def _():
    o = []
    for g in grid('arch', TWO, 100, 112, 14, 33, 30): o.append(g.difference(g.buffer(-4.6)).union(g.buffer(-9.2).difference(g.buffer(-13.4))))
    return U(o)

# ---------------------------------------------------------------- lowercase
def low(c, r, t, h=1.0):
    """Round lowercase letters: an a is a ring with a stem."""
    if c in 'ao':
        g = disc(r, r, r).difference(disc(r, r, r - t)); return g if c == 'o' else g.union(box(2 * r - t, 0, 2 * r, 2 * r))
    if c == 'x': k = 2 * r * .9; return poly((0, 0), (t * 1.3, 0), (k, 2 * r), (k - t * 1.3, 2 * r)).union(poly((k, 0), (k - t * 1.3, 0), (0, 2 * r), (t * 1.3, 2 * r)))
    if c == 'r': return box(0, 0, t, 2 * r).union(disc(r, r, r).difference(disc(r, r, r - t)).intersection(box(0, 0, r * 1.32, r * .62)))
def line(gs, gap):
    o, x = [], 0
    for g in gs: a, _, c, _ = g.bounds; o.append(move(g, x - a, 0)); x += c - a + gap
    return o
@mark('Rounds', 'Every bowl is the same circle.', L)
def _(): return U(line([low(c, 50, 21) for c in 'axoraa'], 12))
@mark('Rounds, stacked', 'The same letters in a block for an app icon.', L)
def _():
    o = []
    for j, w in enumerate(['axo', 'raa']):
        for i, c in enumerate(w): g = low(c, 50, 24); a, _, b, _ = g.bounds; o.append(move(g, i * 112 + (100 - (b - a)) / 2 - a if c == 'x' else i * 112 + (100 - (b - a) if c == 'r' else 0), j * 112))
    return U(o)
@mark('Joined', 'Two joined halves, axo and raa.', L)
def _():
    return U([move(low(c, 50, 20), x) for c, x in zip('axoraa', [0, 96, 178, 288, 337, 417])])
@mark('Discs', 'Solid circles with a pinhole. Works very small.', L)
def _():
    def s(c):
        if c == 'a': return disc(50, 50, 50).union(box(50, 0, 100, 100)).difference(disc(46, 50, 13))
        if c == 'o': return disc(50, 50, 50).difference(disc(50, 50, 13))
        if c == 'x': return slit('X', 100, 100)
        return box(0, 0, 46, 100).union(disc(50, 50, 50).intersection(box(0, 0, 100, 50)))
    return U([move(s(c), i % 3 * 107, i // 3 * 107) for i, c in enumerate('axoraa')])
@mark('House type', 'The site’s own typeface, drawn a little tighter.', L)
def _(): return U(gothic('axoraa', 150, 100, -45 * .15))
@mark('Hero bars', 'Cut out of the strips behind the home page heading.', L)
def _():
    o = []
    for y, w, x in [(0, 'ax', 0), (84, 'ora', 0), (168, 'a', 0)]:
        g = U(gothic(w, 96, 100, -2)); a, _, b, _ = g.bounds; bar = box(0, y, b - a + 44, y + 78); o.append(bar.difference(move(g, 22 - a, y + 64)))
    return U(o)
@mark('Dimension', 'The measuring line that draws itself above our headings.', L)
def _():
    g = U(gothic('axoraa', 150, 100, -5)); a, t, b, _ = g.bounds; y = t - 26
    return U([g, box(a, y - 1.6, b, y + 1.6), box(a, y - 11, a + 3.2, y + 11), box(b - 3.2, y - 11, b, y + 11), box(b + 24, t, b + 27.2, -34), disc(b + 25.6, -25, 9.5).difference(disc(b + 25.6, -25, 6.4)), box(b + 9, -26.6, b + 42, -23.4)])

# ---------------------------------------------------------------- built and drafted
@mark('Pixels', 'Five squares by five for each letter.', D)
def _():
    P = dict(A='01110 10001 11111 10001 10001', X='10001 01010 00100 01010 10001', O='01110 10001 10001 10001 01110', R='11110 10001 11110 10010 10001'); o = []
    for n, c in enumerate(WORD):
        for j, r in enumerate(P[c].split()):
            for i, v in enumerate(r):
                if v == '1': x, y = (n % 3 * 6 + i) * 16, (n // 3 * 6 + j) * 16; o.append(box(x, y, x + 14.4, y + 14.4))
    return U(o)
@mark('Grid marks', 'The small crosses on our page grid swell into the word.', D)
def _():
    P = dict(A='01110 10001 11111 10001 10001', X='10001 01010 00100 01010 10001', O='01110 10001 10001 10001 01110', R='11110 10001 11110 10010 10001'); o = []
    on = {(1 + n % 3 * 6 + i, 1 + n // 3 * 6 + j) for n, c in enumerate(WORD) for j, r in enumerate(P[c].split()) for i, v in enumerate(r) if v == '1'}
    for j in range(13):
        for i in range(19): o.append(rot(box(i * 20 - 7, j * 20 - 7, i * 20 + 7, j * 20 + 7), 45, (i * 20, j * 20)) if (i, j) in on else cross(i * 20, j * 20, 3.6, 1.3))
    return U(o)
@mark('Blueprint', 'Thin lines and square handles, as if still being drawn.', D)
def _():
    o = []; P = dict(A=[[(0, 100), (45, 0), (90, 100)], [(18, 60), (72, 60)]], X=[[(0, 0), (90, 100)], [(90, 0), (0, 100)]], R=[[(0, 100), (0, 0), (90, 0), (90, 50), (0, 50)], [(45, 50), (90, 100)]], O=[])
    for n, c in enumerate(WORD):
        x, y = n % 3 * 122, n // 3 * 132
        if c == 'O': o += [move(disc(45, 50, 47.5).difference(disc(45, 50, 42.5)), x, y)] + [move(box(-6, -6, 6, 6), x + 45 + a * 45, y + 50 + b * 45) for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))]
        for s in P[c]: o.append(move(stroke(s, 5), x, y)); o += [move(box(-6, -6, 6, 6), x + a, y + b) for a, b in s]
    return U(o)
def iso(face):
    c, s = math.cos(math.pi / 6), .5
    return {'l': lambda x, y: (x * c, x * s + y), 'r': lambda x, y: (x * c, -x * s + y), 't': lambda x, y: ((x - y) * c, (x + y) * s)}[face]
@mark('Cube', 'Two letters on each face you can see.', D)
def _():
    a = 150; pad = 13; o = []; w = (a - pad * 2 - 8) / 2; h = a - pad * 2; gap = 4
    def two(p, st='sharp'): return U([move(sharp(c, w, h, 19, 17), pad + i * (w + 8), pad) for i, c in enumerate(p)])
    T, F = iso('t'), box(0, 0, a, a); ln = 173.2 / 2 * 0
    o.append(warp(two('AX'), T)); left = move(warp(F.difference(two('OR')), iso('l')), -a * math.cos(math.pi / 6), a / 2 + gap); right = move(warp(two('AA'), iso('r')), 0, a + gap)
    top = warp(F, T); o += [top.difference(top.buffer(-2.6, join_style='mitre')), left, move(warp(F, iso('r')), 0, a + gap).difference(move(warp(F, iso('r')), 0, a + gap).buffer(-2.6, join_style='mitre')), right]
    return U(o)
@mark('Extruded', 'Letters standing up off the drawing board.', D)
def _():
    g = U([warp(move(square(c, 62, 78, 17, 15), i * 74, 0), iso('l')) for i, c in enumerate(WORD)]); dx, dy = 22, -12.7
    s = U([U([af.translate(p, dx * k, dy * k) for k in np.linspace(0, 1, 45)]) for p in polys(g)])
    return g.union(hatch(s.difference(g.buffer(2, join_style='mitre')), 90, 3.4, 1.3)).union(s.difference(s.buffer(-1.3)))
@mark('Ribbon', 'One leg solid, the next one shaded, like folded paper.', D)
def _():
    o = []; W, H, k = 92, 118, 27; sh = lambda g: hatch(g, 0, 4.4, 1.9).union(g.difference(g.buffer(-1.5, join_style='mitre')))
    for n, c in enumerate(WORD):
        x, y = n % 3 * 112, n // 3 * 138
        if c == 'A':
            a = poly((0, H), (W / 2 - k / 2, 0), (W / 2 + k / 2, 0), (k, H)); b = poly((W / 2 - k / 2, 0), (W / 2 + k / 2, 0), (W, H), (W - k, H)); g = [sh(a.difference(b.buffer(2.4, join_style='mitre'))), b]
        elif c == 'X':
            a = poly((W, 0), (W - k, 0), (0, H), (k, H)); b = poly((0, 0), (k, 0), (W, H), (W - k, H)); g = [sh(a.difference(b.buffer(2.6, join_style='mitre'))), b]
        elif c == 'O':
            f = ring(W, H, k * .92, k * .85, W / 2); g = [f.intersection(box(W / 2 + 1.3, 0, W, H)), sh(f.intersection(box(0, 0, W / 2 - 1.3, H)))]
        else:
            f = sharp('R', W, H, k * .92, k * .82); st = box(0, 0, k * .92, H); g = [sh(st), f.difference(st.buffer(2.4, join_style='mitre'))]
        o += [move(q, x, y) for q in g]
    return U(o)
@mark('Floor plan', 'Walls and doorways. Six rooms, six letters.', D)
def _():
    o = [frame(-20, -20, 332, 246, 7), box(103.5, -20, 107.5, 246), box(207.5, -20, 211.5, 246), box(-20, 111, 332, 115)]
    w = U(o).difference(U([box(100, 38, 111, 62), box(204, 160, 215, 184), box(20, 108, 46, 118), box(250, 108, 276, 118), box(120, -22, 150, -12)]))
    return U([w] + [move(square(c, 62, 66, 15, 13), (45, 157.5, 268)[n % 3] - 31, (49, 177)[n // 3] - 33) for n, c in enumerate(WORD)])
@mark('Perspective', 'The word laid out on the ground, running away from you.', D)
def _():
    g = U(justify('square', ['AX', 'OR', 'AA'], 200, [100, 100, 100], 12, [25, 25, 25], 26))
    def f(x, y): z = 1 + (324 - y) / 324 * 1.15; return (x - 100) / z * 1.7, 330 / z * 1.05
    return warp(g, f)

# ---------------------------------------------------------------- ideas
@mark('Logic gate', 'A, XOR, A, A. The middle of our name is a real logic gate.', I)
def _():
    X = 120; q = lambda t: ((1 - t) ** 2 * (X + 95) + 2 * t * (1 - t) * (X + 185) + t * t * (X + 236), 2 * t * (1 - t) * 14 * 0 + t * t * 100)
    tip = [q(t) for t in np.linspace(0, 1, 40)]; body = Polygon([*[(X + 24 * math.sin(math.pi * t), 200 * t) for t in np.linspace(0, 1, 40)], *[(x, 200 - y) for x, y in tip], *tip[::-1]]).buffer(0)
    back = LineString([(X - 16 + 24 * math.sin(math.pi * t), 200 * t) for t in np.linspace(0, 1, 40)]).buffer(4, cap_style='flat')
    xor = U([move(g, X + 44, 71) for g in grid('sharp', ['XOR'], 46, 58, 7, 15, 13)])
    legs = [box(74, 96, X + 6, 104), box(X + 230, 96, X + 256, 104), box(X + 248, 60, X + 270, 68), box(X + 248, 132, X + 270, 140), box(X + 248, 60, X + 256, 140)]
    A = [move(sharp('A', 62, 72, 17, 14), 0, 64), move(sharp('A', 62, 72, 17, 14), X + 280, 28), move(sharp('A', 62, 72, 17, 14), X + 280, 104)]
    return U([body.difference(xor), back.difference(body.buffer(5)), *A, *[q.difference(body) for q in legs]])
@mark('Three As', 'Three As, one inside another, standing on X, O and R.', I)
def _():
    o = []
    for k, (H, t) in enumerate([(196, 23), (132, 21), (70, 20)]):
        w = H * .62; o.append(poly((-w - t * .6, 196), (0 - t * .1, 196 - H - 0), (t * .1, 196 - H), (w + t * .6, 196)).difference(poly((-w + t * .55, 197), (0, 196 - H + t * 1.9), (w - t * .55, 197))))
    W = 2 * (196 * .62 + 13.8); c = (W - 20) / 3
    return U(o + [move(q, -W / 2, 208) for q in grid('sharp', ['XOR'], c, 62, 10, 22, 17)])
@mark('Crossbar', 'A large A. The rest of the name is its crossbar.', I)
def _():
    a = poly((0, 300), (112, 0), (168, 0), (280, 300), (222, 300), (140, 74), (58, 300)); band = box(-70, 176, 350, 238)
    return a.difference(band).union(U([move(g, -52, 184) for g in justify('sharp', ['XORAA'], 384, [46], 9, [16], 11.5)]))
@mark('Crossroads', 'A big X. The other letters live in the four gaps.', I)
def _():
    x = sharp('X', 300, 300, 30); f = lambda c, w, h, X, Y, t=17: move(sharp(c, w, h, t, t * .84), X - w / 2, Y - h / 2)
    return U([x, f('A', 74, 70, 150, 42), f('O', 62, 78, 38, 150), f('R', 62, 78, 262, 150), f('A', 54, 60, 121, 262, 14), f('A', 54, 60, 179, 262, 14)])
@mark('Bug', 'The beetle from our services section. The name is on its back.', I)
def _():
    shell = af.scale(disc(0, 0, 100), .92, 1.28, origin=(0, 0)); shell = shell.intersection(box(-120, -88, 120, 140)); half = lambda y: math.sqrt(max(0, 1 - (y / 128) ** 2)) * 92
    o = []; ys = [(-70, 52), (-12, 52), (46, 48)]
    for (y, h), (l, r) in zip(ys, [('A', 'R'), ('X', 'A'), ('O', 'A')]):
        for c, s in ((l, -1), (r, 1)): w = 46; q = move(sharp(c, w, h, 13.5, 11), s * (10 + w / 2) - w / 2 + s * 1, y); o.append(q)
    body = shell.difference(U(o + [box(-1.8, -90, 1.8, 140)]))
    head = U([af.scale(disc(0, -112, 46), 1, .52, origin=(0, -98)).intersection(box(-60, -140, 60, -93)), disc(0, -130, 19)])
    legs = []
    for s in (1, -1):
        for p in ([(60, -80), (112, -104), (128, -150)], [(80, 4), (134, -8), (160, 26)], [(68, 74), (120, 96), (134, 152)]): legs.append(LineString([(s * x, y) for x, y in p]).buffer(5, join_style='mitre', cap_style='flat'))
        legs.append(LineString([(s * 9, -142), (s * 30, -172), (s * 62, -178)]).buffer(2.6, join_style='mitre'))
    return U([body, head] + [q.difference(shell.buffer(3)) for q in legs])
@mark('Column', 'A Greek column for the statue on the home page.', I)
def _():
    o = [move(sharp(c, 120 - 0, 46, 30, 12.5), 0, i * 51) for i, c in enumerate(WORD)]; shaft = warp(U(o), lambda x, y: ((x - 60) * (.86 + .14 * (y / 300)), y))
    cap = [box(-92, -46, 92, -30), poly((-76, -26), (76, -26), (58, -9), (-58, -9)), box(-72, 310, 72, 322), box(-90, 326, 90, 342)]
    return U([shaft] + cap)
@mark('Today’s tile', 'The A tile you use now, with the rest of the name added under it.', I)
def _():
    return box(0, 0, 300, 300).difference(U([move(sharp('A', 172, 176, 44, 32), 64, 32)] + [move(g, 32, 232) for g in justify('sharp', ['XORAA'], 236, [36], 9, [12.5], 9.5)]))
@mark('Glitch', 'Caught halfway through a slip, before we fix it.', I)
def _():
    g = U(line([sharp(c, 78, 118, 25, 20) for c in WORD], 9)); a, _, b, _ = g.bounds
    cuts = [(0, 40, 0), (43, 66, 13), (69, 118, 0)]
    return U([move(g.intersection(box(a - 1, y0, b + 1, y1)), s) for y0, y1, s in cuts])
