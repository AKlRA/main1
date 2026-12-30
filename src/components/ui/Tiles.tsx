import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useMediaQuery';

export type Face = 'ink' | 'night' | 'line' | 'hatch' | number;
/** Column, row, face, and optionally width and height, in tiles. Negative columns and rows count from the right and bottom. */
export type Cell = [number, number, Face, number?, number?];

const ART = 18;
const put = (el: HTMLElement, face: Face) => {
  el.className = `tile tile-${typeof face === 'number' ? 'art' : face}`;
  el.style.backgroundPosition = typeof face === 'number' ? `${((face % 6) / 5) * 100}% ${(Math.floor(face / 6) / 2) * 100}%` : '';
};

/** Loose tiles that lay themselves down, then keep turning over: now and then on their own, and under the pointer. */
export default function Tiles({ cells, small, className = '' }: { cells: Cell[]; small?: Cell[]; className?: string }) {
  return (
    <>
      <Field cells={cells} className={`${small ? 'max-lg:hidden' : ''} ${className}`} />
      {small && <Field cells={small} className={`lg:hidden ${className}`} />}
    </>
  );
}

function Field({ cells, className }: { cells: Cell[]; className: string }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = root.current!;
    const tiles = Array.from(el.children) as HTMLElement[];
    const faces = cells.map((c) => c[2]);
    tiles.forEach((t, i) => put(t, faces[i]));
    if (reduced) return;
    const busy = new Set<number>();
    const turn = (i: number) => {
      const [, , home, w, h] = cells[i];
      if (busy.has(i) || w || h) return;
      busy.add(i);
      const now = faces[i];
      const next: Face = typeof now === 'number' ? (Math.random() < 0.7 ? (now + 1 + Math.floor(Math.random() * (ART - 1))) % ART : 'line') : typeof home === 'number' ? home : now === home ? Math.floor(Math.random() * ART) : home;
      // Folds along the line that runs through its clipped corner, so the outline holds all the way over.
      const lean = '1, -1';
      tiles[i].animate([{ transform: `perspective(700px) rotate3d(${lean}, 0, 0deg)` }, { transform: `perspective(700px) rotate3d(${lean}, 0, 90deg)` }], { duration: 260, easing: 'cubic-bezier(.5,0,.9,.6)' }).finished.then(() => {
        faces[i] = next;
        put(tiles[i], next);
        return tiles[i].animate([{ transform: `perspective(700px) rotate3d(${lean}, 0, -90deg)` }, { transform: `perspective(700px) rotate3d(${lean}, 0, 0deg)` }], { duration: 620, easing: 'cubic-bezier(.16,1,.3,1)' }).finished;
      }).then(() => busy.delete(i), () => {});
    };
    let timer = 0;
    let laid = false;
    const loop = () => { turn(Math.floor(Math.random() * cells.length)); timer = window.setTimeout(loop, 700 + Math.random() * 1100); };
    // Not quite 0: Chrome keeps the wrong clip for a tile that starts with no size at all.
    tiles.forEach((t) => { t.style.scale = '0.01'; });
    const io = new IntersectionObserver(([e]) => {
      window.clearTimeout(timer);
      if (!e.isIntersecting) return;
      if (!laid) {
        laid = true;
        tiles.forEach((t, i) => { t.style.scale = ''; t.animate([{ scale: 0.01, rotate: '-90deg' }, { scale: 1, rotate: '0deg' }], { duration: 900, delay: 80 + ((i * 7) % tiles.length) * 38, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }); });
      }
      timer = window.setTimeout(loop, 1600);
    }, { rootMargin: '-8% 0px' });
    io.observe(el);
    const over = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      if (e.clientY < b.top || e.clientY > b.bottom) return;
      tiles.forEach((t, i) => { const r = t.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { if (!t.dataset.on) { t.dataset.on = '1'; turn(i); } } else delete t.dataset.on; });
    };
    window.addEventListener('pointermove', over, { passive: true });
    return () => { io.disconnect(); window.clearTimeout(timer); window.removeEventListener('pointermove', over); };
  }, [cells, reduced]);

  return (
    <div ref={root} aria-hidden className={`pointer-events-none absolute inset-0 ${className}`}>
      {cells.map(([c, r, f, w = 1, h = 1], i) => (
        <span
          key={i}
          className={`tile tile-${typeof f === 'number' ? 'art' : f}`}
          style={{ left: c < 0 ? `calc(100% + ${c} * var(--u))` : `calc(${c} * var(--u))`, top: r < 0 ? `calc(100% + ${r} * var(--u))` : `calc(${r} * var(--u))`, width: `calc(${w} * var(--u))`, height: `calc(${h} * var(--u))` }}
        />
      ))}
    </div>
  );
}
