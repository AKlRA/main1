import { useEffect, useRef } from 'react';
import { arrived } from '../../motion/arrival';
import { useReducedMotion } from '../../hooks/useMediaQuery';

export type Face = 'ink' | 'night' | 'line' | 'hatch' | number;
/** Column, row, face, and optionally width and height, in tiles. Negative columns and rows count from the right and bottom. */
export type Cell = [number, number, Face, number?, number?];

const ART = 18;
const put = (el: HTMLElement, face: Face) => {
  el.className = `tile tile-${typeof face === 'number' ? 'art' : face}`;
  el.style.backgroundPosition = typeof face === 'number' ? `${((face % 6) / 5) * 100}% ${(Math.floor(face / 6) / 2) * 100}%` : '';
};

/** Loose tiles that open like shutters, then keep changing: now and then on their own, and under the pointer. */
export default function Tiles({ cells, small, className = '', wait = 80 }: { cells: Cell[]; small?: Cell[]; className?: string; /** ms before the first one opens. */ wait?: number }) {
  return (
    <>
      <Field cells={cells} wait={wait} className={`${small ? 'max-lg:hidden' : ''} ${className}`} />
      {small && <Field cells={small} wait={wait} className={`lg:hidden ${className}`} />}
    </>
  );
}

function Field({ cells, className, wait }: { cells: Cell[]; className: string; wait: number }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = root.current!;
    const tiles = Array.from(el.children) as HTMLElement[];
    const faces = cells.map((c) => c[2]);
    tiles.forEach((t, i) => put(t, faces[i]));
    if (reduced || !cells.length) return;
    const busy = new Set<number>();
    const turn = (i: number) => {
      const [, , home, w, h] = cells[i];
      if (busy.has(i) || w || h) return;
      busy.add(i);
      const now = faces[i];
      const next: Face = typeof now === 'number' ? (Math.random() < 0.7 ? (now + 1 + Math.floor(Math.random() * (ART - 1))) % ART : 'line') : typeof home === 'number' ? home : now === home ? Math.floor(Math.random() * ART) : home;
      const way = Math.random() < 0.5 ? ['inset(0 0 100% 0)', 'inset(100% 0 0 0)'] : ['inset(0 100% 0 0)', 'inset(0 0 0 100%)'];
      tiles[i].animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: way[0] }], { duration: 240, easing: 'cubic-bezier(.5,0,.9,.6)' }).finished.then(() => {
        faces[i] = next;
        put(tiles[i], next);
        return tiles[i].animate([{ clipPath: way[1] }, { clipPath: 'inset(0 0 0 0)' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' }).finished;
      }).then(() => busy.delete(i), () => {});
    };
    let timer = 0;
    let laid = false, live = true;
    const loop = () => { turn(Math.floor(Math.random() * cells.length)); timer = window.setTimeout(loop, 700 + Math.random() * 1100); };
    tiles.forEach((t) => { t.style.visibility = 'hidden'; });
    const io = new IntersectionObserver(([e]) => {
      window.clearTimeout(timer);
      if (!e.isIntersecting) return;
      void arrived().then(() => {
      if (!live) return;
      if (!laid) {
        laid = true;
        tiles.forEach((t, i) => { t.style.visibility = ''; t.animate([{ clipPath: i % 3 ? 'inset(0 100% 0 0)' : 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 480, delay: wait + ((i * 7) % tiles.length) * 45, easing: 'cubic-bezier(.77,0,.175,1)', fill: 'backwards' }); });
      }
      timer = window.setTimeout(loop, 1600 + wait);
    });
    }, { rootMargin: '-8% 0px' });
    io.observe(el);
    const over = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      if (e.clientY < b.top || e.clientY > b.bottom) return;
      tiles.forEach((t, i) => { const r = t.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { if (!t.dataset.on) { t.dataset.on = '1'; turn(i); } } else delete t.dataset.on; });
    };
    window.addEventListener('pointermove', over, { passive: true });
    return () => { live = false; io.disconnect(); window.clearTimeout(timer); window.removeEventListener('pointermove', over); };
  }, [cells, reduced, wait]);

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
