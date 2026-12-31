import { useEffect, useRef } from 'react';
import { holdCover } from '../../motion/arrival';
import { useReducedMotion } from '../../hooks/useMediaQuery';

/** A drawing whose arm moves about by itself. If WebGL is missing, the picture passed as still is shown instead. */
export default function Bend({ figure, label, eager, className = '' }: { figure: 'apollo' | 'iron'; label: string; /** Keep the page covered until it is drawn. */ eager?: boolean; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = canvas.current!;
    const ready = eager ? holdCover() : () => {};
    let live = true;
    let stop: (() => void) | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import('../../art/Bender')
        .then(({ bender, APOLLO, IRON }) => {
          if (!live) return;
          const o = { mirror: true, reduced };
          return figure === 'apollo' ? bender(el, APOLLO, o) : bender(el, IRON, o);
        })
        .then((s) => { if (live) stop = s; else s?.(); el.style.opacity = '1'; ready(); })
        .catch(() => { ready(); if (live) { el.style.opacity = '1'; el.style.background = `url(/art/${figure}-still.webp) center / 100% 100%`; } });
    }, { rootMargin: '50% 0px' });
    io.observe(el);
    return () => { live = false; io.disconnect(); ready(); stop?.(); };
  }, [figure, reduced, eager]);
  return <canvas key={String(reduced)} ref={canvas} role="img" aria-label={label} className={`-scale-x-100 opacity-0 ${eager ? '' : 'transition-opacity duration-700'} ${className}`} />;
}
