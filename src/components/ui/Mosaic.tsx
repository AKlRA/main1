import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useMediaQuery';

/** A picture on tiles. A few are always face down, and which ones keeps changing. */
export default function Mosaic({ src, alt, cols, rows, ratio, className = '' }: { src: string; alt: string; cols: number; rows: number; ratio: number; className?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const tiles = Array.from(root.current!.children) as HTMLElement[];
    const turn = (t: HTMLElement, down: boolean) => {
      if (t.dataset.busy) return;
      t.dataset.busy = '1';
      t.animate([{ transform: 'none' }, { transform: 'perspective(600px) rotateY(90deg)' }], { duration: 180, easing: 'ease-in' }).finished.then(() => {
        t.style.backgroundImage = down ? 'none' : `url(${src})`;
        t.style.backgroundColor = down ? (Math.random() < 0.45 ? 'var(--color-ink)' : 'var(--color-paper)') : '';
        return t.animate([{ transform: 'perspective(600px) rotateY(-90deg)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.23,1,.32,1)' }).finished;
      }).then(() => { delete t.dataset.busy; }, () => {});
    };
    const down: HTMLElement[] = [];
    const flip = () => {
      const t = tiles[Math.floor(Math.random() * tiles.length)];
      if (!down.includes(t)) { turn(t, true); down.push(t); }
      if (down.length > tiles.length * 0.2) turn(down.shift()!, false);
    };
    const id = window.setInterval(() => { if (!document.hidden) flip(); }, 620);
    return () => { window.clearInterval(id); };
  }, [src, reduced]);
  // The picture covers the grid from its top edge.
  const h = (cols / rows) / ratio;
  return (
    <div ref={root} role="img" aria-label={alt} className={`grid ${className}`} style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, aspectRatio: `${cols} / ${rows}` }}>
      {Array.from({ length: cols * rows }, (_, k) => (
        <span key={k} className="border border-ink/30 bg-origin-border " style={{ backgroundImage: `url(${src})`, backgroundSize: `${cols * 100}% ${rows * 100 * h}%`, backgroundPosition: `${((k % cols) / (cols - 1)) * 100}% ${((Math.floor(k / cols)) / (rows * h - 1)) * 100}%` }} />
      ))}
    </div>
  );
}
