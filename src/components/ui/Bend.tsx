import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useMediaQuery';

/** A drawing whose arm or trunk follows the pointer. If WebGL is missing, the picture passed as still is shown instead. */
export default function Bend({ figure, label, className = '' }: { figure: 'apollo' | 'elephant'; label: string; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    const el = canvas.current!;
    let live = true;
    let stop: (() => void) | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import('../../art/Bender')
        .then(({ bender, APOLLO, ELEPHANT }) => {
          if (!live) return;
          const o = { mirror: true, reduced };
          return figure === 'apollo' ? bender(el, APOLLO, o) : bender(el, ELEPHANT, o);
        })
        .then((s) => { if (live) stop = s; else s?.(); el.style.opacity = '1'; })
        .catch(() => { if (live) { el.style.opacity = '1'; el.style.background = `url(/art/${figure}-still.webp) center / 100% 100%`; } });
    }, { rootMargin: '50% 0px' });
    io.observe(el);
    return () => { live = false; io.disconnect(); stop?.(); };
  }, [figure, reduced]);
  return <canvas key={String(reduced)} ref={canvas} role="img" aria-label={label} className={`-scale-x-100 opacity-0 transition-opacity duration-700 ${className}`} />;
}
