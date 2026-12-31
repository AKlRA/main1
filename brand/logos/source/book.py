"""python3 book.py -> ../svg/*.svg and book.html (printed to ../axoraa-logo-studies.pdf by book.cjs)"""
import re, sys
from sheet import *
INK, PAPER, NIGHT, SOFT = '#007042', '#f4f5f1', '#0c0d0c', '#46554c'
R = {i + 1: (w, h, p) for i, w, h, p in all_marks()}
(OUT / 'svg').mkdir(exist_ok=True)
for f in (OUT / 'svg').glob('*.svg'): f.unlink()
slug = lambda n: re.sub(r'[^a-z0-9]+', '-', MARKS[n - 1][0].lower().replace('’', '')).strip('-')
for n, (w, h, p) in R.items():
    (OUT / 'svg' / f'{n:02d}-{slug(n)}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.2f} {h:.2f}" role="img" aria-label="Axoraa"><path fill="{INK}" fill-rule="evenodd" d="{p}"/></svg>\n')
def svg(n, bw, bh):
    """The mark, fitted into bw x bh millimetres."""
    w, h, _ = R[n]; k = min(bw / w, bh / h); return f'<svg width="{w*k:.2f}mm" height="{h*k:.2f}mm" viewBox="0 0 {w:.2f} {h:.2f}"><use href="#m{n}"/></svg>'
defs = '<svg width="0" height="0" style="position:absolute"><defs>' + ''.join(f'<path id="m{n}" fill="currentColor" fill-rule="evenodd" d="{p}"/>' for n, (_, _, p) in R.items()) + '</defs></svg>'
font = (Path(__file__).resolve().parents[3] / 'node_modules/@fontsource-variable/special-gothic/files/special-gothic-latin-wdth-normal.woff2').as_uri()
css = f'''@font-face{{font-family:SG;src:url({font});font-stretch:75% 100%}}
@page{{size:210mm 210mm;margin:0}}*{{box-sizing:border-box;margin:0}}body{{font:10.5pt/1.35 SG;color:{NIGHT};-webkit-print-color-adjust:exact}}
.p{{width:210mm;height:210mm;position:relative;overflow:hidden;break-after:page;background:{PAPER}}}.p:last-child{{break-after:auto}}
.g{{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;height:100%}}
.c{{position:relative;display:grid;place-items:center;padding:8mm 8mm 25mm;color:{INK};background:{PAPER};box-shadow:inset 0 0 0 .1mm #00704255}}
.ink{{background:{INK};color:{PAPER};box-shadow:none}}.night{{background:{NIGHT};color:{PAPER};box-shadow:none}}
.t{{position:absolute;left:7mm;right:22mm;bottom:6mm;color:{NIGHT}}}.ink .t,.night .t{{color:{PAPER}}}.t b{{font-weight:400;font-size:14pt;display:block;line-height:1.2}}.t span{{opacity:.78;display:block}}
.s{{position:absolute;right:7mm;bottom:7mm;line-height:0}}h1{{font-weight:400;font-size:44pt;line-height:1;letter-spacing:-.02em}}
.x{{display:grid;grid-template-columns:repeat(8,1fr);gap:0;border:.1mm solid #00704255;border-width:.1mm 0 0 .1mm}}.x div{{height:23.6mm;display:grid;place-items:center;position:relative;border:.1mm solid #00704255;border-width:0 .1mm .1mm 0;color:{INK};padding-bottom:3mm}}.x i{{position:absolute;left:1.2mm;bottom:.6mm;font-style:normal;font-size:7.5pt;color:{SOFT}}}'''
PICKS = [(3, 'Stays clear when tiny and suits the solid tiles on the site.'), (31, 'The friendliest one. It matches our lowercase headings.'), (43, 'Our name hides XOR, a real logic gate. Too detailed for a tab icon, so it would need a simpler small version.'), (27, 'The closest to the engraved drawings. The lines close up when it is small.'), (45, 'One clear A from far away, the full name up close.')]
n50 = range(1, 51)
h = f'''<section class="p" style="background:{INK};color:{PAPER};padding:12mm"><h1>axoraa<br>logo studies</h1><p style="margin-top:6mm;max-width:92mm;font-size:12pt">Fifty marks. Every one holds all six letters, in one colour, so it can be printed, cut or engraved.</p><div style="position:absolute;right:12mm;bottom:12mm">{svg(27,120,100)}</div></section>
<section class="p" style="padding:10mm"><p style="font-size:20pt;margin-bottom:5mm">all fifty</p><div class="x">{''.join(f'<div>{svg(n,17,15)}<i>{n}</i></div>' for n in n50)}</div><p style="margin-top:4mm;color:{SOFT}">Pick by number. In the pages that follow, the small copy in each corner shows how the mark holds up at 8 mm.</p></section>'''
tone = ['', 'ink', 'night', '', 'ink', '', '', 'night']
for s in range(0, 48, 4):
    h += '<section class="p"><div class="g">' + ''.join(cell for cell in [f'<div class="c {tone[(n-1) % 8]}">{svg(n,72,58)}<div class="t"><b>{n}. {MARKS[n-1][0]}</b><span>{MARKS[n-1][1]}</span></div><div class="s">{svg(n,8,8)}</div></div>' for n in range(s + 1, s + 5)]) + '</div></section>'
h += '<section class="p"><div class="g" style="grid-template-columns:1fr">' + ''.join(f'<div class="c {t}">{svg(n,150,58)}<div class="t"><b>{n}. {MARKS[n-1][0]}</b><span>{MARKS[n-1][1]}</span></div><div class="s">{svg(n,8,8)}</div></div>' for n, t in ((49, ''), (50, 'ink'))) + '</div></section>'
def head(n):
    return f'''<div style="display:flex;height:21mm;width:98mm;border:.1mm solid #00704255;background:{PAPER}"><div style="width:21mm;background:{INK};color:{PAPER};display:grid;place-items:center">{svg(n,16,15)}</div><div style="flex:1"></div><div style="width:24mm;background:{INK};color:{PAPER};padding:2mm 2.5mm">menu</div><div style="width:24mm;border:.2mm solid {INK};color:{INK};display:flex;align-items:end;justify-content:end;padding:2mm 2.5mm">let’s talk</div></div>'''
h += f'''<section class="p" style="padding:12mm"><p style="font-size:26pt;line-height:1.1">the five we would look at first</p><p style="color:{SOFT};margin:2mm 0 7mm">Shown where they would sit in the site’s header, then as a browser tab icon.</p>{''.join(f'<div style="display:grid;grid-template-columns:98mm 12mm 1fr;gap:6mm;align-items:center;margin-bottom:9mm">{head(n)}<div style="width:9mm;height:9mm;background:{INK};color:{PAPER};display:grid;place-items:center">{svg(n,7.4,7.4)}</div><div><b style="font-weight:400;font-size:13pt;display:block">{n}. {MARKS[n-1][0]}</b><span style="color:{SOFT}">{t}</span></div></div>' for n, t in PICKS)}</section>'''
Path(sys.argv[1]).write_text(f'<!doctype html><meta charset="utf-8"><title>Axoraa logo studies</title><style>{css}</style>{defs}{h}')
