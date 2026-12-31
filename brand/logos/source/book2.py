"""python3 book2.py book.html -> ../symbols/*.svg and the pages of ../axoraa-symbol-studies.pdf (printed by book.cjs)"""
import re, sys
from concurrent.futures import ProcessPoolExecutor
from symbols import *
OUT = Path(__file__).resolve().parents[1]; FIRST = 51; NIGHT = '#0c0d0c'
def make(i):
    lay = []
    for g, c in SYM[i][4]():
        g = g if g.is_valid else g.buffer(0)
        lay = [(a.difference(g), k) for a, k in lay] if c is None else lay + [(g, c)]
    b = U([a for a, _ in lay]).bounds; lay = [(move(a, -b[0], -b[1]), k) for a, k in lay if not a.is_empty]
    return b[2] - b[0], b[3] - b[1], ''.join(f'<path fill="{k}" d="{d(a)}"/>' for a, k in lay)
def dark(c): r, g, b = (int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)); return .2126 * r ** 2.2 + .7152 * g ** 2.2 + .0722 * b ** 2.2 < .22
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex: R = {i + FIRST: r for i, r in enumerate(ex.map(make, range(len(SYM))))}
    I = lambda n: SYM[n - FIRST]; name, note, group, bg = (lambda k: (lambda n: I(n)[k]))(0), (lambda n: I(n)[1]), (lambda n: I(n)[2]), (lambda n: I(n)[3])
    D = OUT / 'symbols'; (D / 'transparent').mkdir(parents=True, exist_ok=True)
    for f in D.rglob('*.svg'): f.unlink()
    for n, (w, h, p) in R.items():
        f = f'{n}-' + re.sub(r'[^a-z0-9]+', '-', name(n).lower()).strip('-') + '.svg'; m = max(w, h) * 1.44; x, y = (w - m) / 2, (h - m) / 2; hd = '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Axoraa" fill-rule="evenodd" '
        (D / f).write_text(f'{hd}viewBox="{x:.2f} {y:.2f} {m:.2f} {m:.2f}"><rect x="{x:.2f}" y="{y:.2f}" width="{m:.2f}" height="{m:.2f}" fill="{bg(n)}"/>{p}</svg>\n'); (D / 'transparent' / f).write_text(f'{hd}viewBox="0 0 {w:.2f} {h:.2f}">{p}</svg>\n')
    def svg(n, b): w, h, _ = R[n]; k = b / max(w, h); return f'<svg width="{w*k:.2f}mm" height="{h*k:.2f}mm" viewBox="0 0 {w:.2f} {h:.2f}"><use href="#m{n}"/></svg>'
    fg = lambda n: '#ffffff' if dark(bg(n)) else NIGHT
    font = (Path(__file__).resolve().parents[3] / 'node_modules/@fontsource-variable/special-gothic/files/special-gothic-latin-wdth-normal.woff2').as_uri()
    css = f'''@font-face{{font-family:SG;src:url({font});font-stretch:75% 100%}}@page{{size:210mm 297mm;margin:0}}*{{box-sizing:border-box;margin:0}}body{{font:10.5pt/1.35 SG;color:{NIGHT};-webkit-print-color-adjust:exact}}svg{{fill-rule:evenodd;display:block}}
.p{{width:210mm;height:297mm;overflow:hidden;break-after:page;position:relative;background:#fff}}.p:last-child{{break-after:auto}}.g{{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;height:100%}}
.c{{position:relative;display:grid;place-items:center;padding:7mm 7mm 23mm;box-shadow:inset 0 0 0 .1mm #0000001c}}.t{{position:absolute;left:7mm;right:20mm;bottom:5.5mm}}.t b{{font-weight:400;font-size:14pt;line-height:1.2;display:block}}.t span{{opacity:.85}}.s{{position:absolute;right:7mm;bottom:6.5mm}}
.x{{display:grid;grid-template-columns:repeat(10,1fr);gap:1.2mm}}.x div{{height:18mm;display:grid;place-items:center;position:relative;box-shadow:inset 0 0 0 .1mm #0000001c}}.x u{{text-decoration:none;font-size:8pt;color:#444;display:block;text-align:center;margin-bottom:1mm}}'''
    PICKS = [(52, 'Simple enough to draw from memory, and still clear at any size.'), (73, 'An A with a switch for a crossbar. It says software without a computer in sight.'), (74, 'A caret and a cursor. Engineers will spot it, and everyone else sees an A.'), (61, 'The most classic one. It would look good stamped in foil on a card.'), (85, 'Two curves that touch to make the X in your name.'), (134, 'It already belongs to you: we catch the bugs before your customers do.')]
    cover = [54, 52, 84, 97, 99, 135, 61, 95, 134, 73, 106, 141]
    h = f'''<section class="p"><div style="display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:52mm">{''.join(f'<div style="background:{bg(n)};display:grid;place-items:center">{svg(n,34)}</div>' for n in cover)}</div><div style="position:absolute;left:12mm;bottom:12mm;right:12mm"><p style="font-size:46pt;line-height:1;letter-spacing:-.02em">axoraa<br>symbol studies</p><p style="font-size:12.5pt;margin-top:5mm;max-width:130mm">One hundred symbols, numbered {FIRST} to {FIRST+len(SYM)-1}. Initials, abstract shapes, tools and creatures, each in its own colours.</p></div></section>
<section class="p" style="padding:10mm"><p style="font-size:22pt;margin-bottom:5mm">all one hundred</p><div class="x">{''.join(f'<section><div style="background:{bg(n)}">{svg(n,12.5)}</div><u>{n}</u></section>' for n in R)}</div><p style="margin-top:3mm;color:#444">Numbers carry on from the first set, so 1 to 50 are the monograms. The small copy beside each caption shows it at 8 mm.</p></section>'''
    ns = list(R)
    for k in range(0, len(ns), 6): h += '<section class="p"><div class="g">' + ''.join(f'<div class="c" style="background:{bg(n)};color:{fg(n)}">{svg(n,58)}<div class="t"><b>{n}. {name(n)}</b><span>{note(n)}</span></div><div class="s">{svg(n,8)}</div></div>' for n in ns[k:k + 6]) + '</div></section>'
    h += f'''<section class="p" style="padding:12mm"><p style="font-size:26pt;line-height:1.1">the six we would look at first</p><p style="margin:2mm 0 7mm;color:#444">Beside the name, then as an app icon and a browser tab icon.</p>{''.join(f'<div style="display:grid;grid-template-columns:92mm 20mm 9mm 1fr;gap:5mm;align-items:center;margin-bottom:5mm"><div style="background:{bg(n)};color:{fg(n)};height:35mm;display:flex;align-items:center;justify-content:center;gap:5mm;font-size:36pt;letter-spacing:-.02em;box-shadow:inset 0 0 0 .1mm #0000001c">{svg(n,18)}<span style="position:relative;top:-.7mm">axoraa</span></div><div style="width:20mm;height:20mm;border-radius:4.6mm;background:{bg(n)};display:grid;place-items:center;box-shadow:inset 0 0 0 .1mm #0000001c">{svg(n,13)}</div><div style="width:7mm;height:7mm;border-radius:1.2mm;background:{bg(n)};display:grid;place-items:center">{svg(n,5.4)}</div><div><b style="font-weight:400;font-size:13pt;display:block">{n}. {name(n)}</b><span style="color:#444">{t}</span></div></div>' for n, t in PICKS)}</section>'''
    Path(sys.argv[1]).write_text(f'<!doctype html><meta charset="utf-8"><title>Axoraa symbol studies</title><style>{css}</style><svg width="0" height="0" style="position:absolute"><defs>{"".join(f"<g id=m{n}>{p}</g>" for n, (_, _, p) in R.items())}</defs></svg>{h}')
