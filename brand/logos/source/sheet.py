"""python3 sheet.py -> svg/*.svg, contact.html"""
import sys, time
from concurrent.futures import ProcessPoolExecutor
from marks import *
OUT = Path(__file__).resolve().parents[1]
def make(i):
    name, note, group, f = MARKS[i]; g = f(); a, b, c, e = g.bounds; g = move(g, -a, -b); return i, c - a, e - b, d(g)
def all_marks():
    with ProcessPoolExecutor(4) as p: return list(p.map(make, range(len(MARKS))))
if __name__ == '__main__':
    t = time.time(); r = all_marks(); h = ''
    for i, w, hh, p in r: h += f'<div><svg viewBox="0 0 {w:.1f} {hh:.1f}" fill="#007042" fill-rule="evenodd"><path d="{p}"/></svg><small>{i+1} {MARKS[i][0]} {len(p)//1024}k</small></div>'
    open(sys.argv[1], 'w').write('<style>body{margin:0;display:grid;grid-template-columns:repeat(5,1fr);font:14px sans-serif}div{height:300px;border:1px solid #ddd;display:grid;place-items:center;padding:14px;box-sizing:border-box}svg{width:260px;height:235px}</style>' + h)
    print(len(MARKS), round(time.time() - t, 1), 's')
