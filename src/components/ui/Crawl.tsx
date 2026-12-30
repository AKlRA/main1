import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useMediaQuery';
import type { CrawlerOptions } from '../../art/Crawler';

type Props = Omit<CrawlerOptions, 'reduced'> & { creature: 'bug' | 'beetle'; className?: string };

/** Lets a creature loose in the nearest positioned parent. Pass stable options. */
export default function Crawl({ creature, scale, home, walk, onFix, className = '' }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const opts = useRef({ scale, home, walk, onFix });
  const reduced = useReducedMotion();
  useEffect(() => {
    let live = true;
    let stop: (() => void) | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      Promise.all([import('../../art/Crawler'), import('../../art/rigs')]).then(([{ crawler }, rigs]) => {
        if (live) stop = crawler(canvas.current!, host.current!, creature === 'bug' ? rigs.BUG : rigs.BEETLE, { ...opts.current, reduced });
      }).catch(() => {});
    }, { rootMargin: '50% 0px' });
    io.observe(host.current!);
    return () => { live = false; io.disconnect(); stop?.(); };
  }, [creature, reduced]);
  return (
    <div ref={host} aria-hidden className={`pointer-events-none absolute inset-0 overflow-clip ${className}`}>
      <canvas ref={canvas} className="absolute left-0 top-0 max-w-none [filter:drop-shadow(10px_16px_0_rgb(18_38_168/0.1))]" />
    </div>
  );
}
