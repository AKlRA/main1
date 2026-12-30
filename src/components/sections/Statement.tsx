import { useCallback, useEffect, useRef, useState } from 'react';
import type { PaperGlobe } from '../../scenes/PaperGlobe';
import { ramp } from '../../scenes/loop';
import Rosette from '../ui/Rosette';
import { useScrollProgress } from '../../motion/useScrollProgress';
import { useReducedMotion } from '../../hooks/useMediaQuery';
import { webglAvailable } from '../../lib/webgl';

const LINES = { wide: ['Ordinary does', 'not compute.'], narrow: ['Ordinary', 'does not', 'compute.'] };
const BODY = 'A template makes you look like everyone else who bought it. We work out what your business needs, then engineer exactly that.';

export default function Statement() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const after = useRef<HTMLParagraphElement>(null);
  const handle = useRef<PaperGlobe | null>(null);
  const progress = useRef(0);
  const reduced = useReducedMotion();
  const [plain, setPlain] = useState(false);
  const still = reduced || plain;

  const onProgress = useCallback((p: number) => { progress.current = p; handle.current?.setProgress(p); }, []);
  useScrollProgress(root, onProgress);

  useEffect(() => {
    if (still) return;
    let live = true;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (!webglAvailable()) { setPlain(true); return; }
      import('../../scenes/PaperGlobe')
        .then(async ({ paperGlobe }) => {
          if (!live) return;
          const h = await paperGlobe(canvas.current!, {
            lines: LINES,
            marker: marker.current!,
            layout(w, hgt) {
              const small = w / hgt < 0.9, nav = 64, cy = nav + (hgt - nav) / 2;
              const r = small ? Math.min(w * 0.45, hgt * 0.36) : Math.min(w * 0.36, (hgt - nav) * 0.44);
              return { x: w / 2, top: cy + r * 0.93, r, textY: cy - hgt * 0.05, textH: hgt * (small ? 0.5 : 0.62) };
            },
            onFrame(p) {
              // The pattern behind belongs to the globe: it opens out as the pieces leave.
              const go = ramp(0.38, 0.6, p), t = ramp(0.8, 0.9, p);
              ring.current!.style.scale = String(1 + go * 0.35);
              ring.current!.style.opacity = String(1 - go);
              after.current!.style.opacity = String(t);
              after.current!.style.transform = `translateY(${(1 - t) * 14}px)`;
              return { dy: 0 };
            },
          });
          if (!live) { h.dispose(); return; }
          handle.current = h;
          h.setProgress(progress.current);
        })
        .catch(() => live && setPlain(true));
    }, { rootMargin: '80% 0px' });
    io.observe(root.current!);
    return () => { live = false; io.disconnect(); handle.current?.dispose(); handle.current = null; };
  }, [still]);

  if (still) {
    return (
      <section ref={root} id="about" className="border-t border-ink px-(--gutter) py-28 text-center">
        <img src="/art/world-still.webp" alt="" width={900} height={900} loading="lazy" className="mx-auto mb-12 w-[min(100%,24rem)]" />
        <h2 className="mx-auto max-w-[14ch] text-display">Ordinary does not compute.</h2>
        <p className="mx-auto mt-8 max-w-[52ch] text-lead text-soft">{BODY}</p>
      </section>
    );
  }
  return (
    <section ref={root} id="about" className="relative h-[340vh] border-t border-ink">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <h2 className="sr-only">Ordinary does not compute.</h2>
        <div ref={ring} className="absolute left-1/2 top-[calc(50%+2rem)] w-[max(150vw,110svh)] -translate-x-1/2 -translate-y-1/2 beside:w-[max(78vw,130svh)]"><Rosette alpha={0.26} /></div>
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
        <div ref={marker} aria-hidden className="pointer-events-none absolute left-0 top-0 z-20 opacity-0">
          <span className="absolute -left-1.5 -top-1.5 size-3 bg-spark ring-4 ring-white" />
          <span className="absolute left-3 top-0 h-px w-[calc(var(--u)*1.6)] bg-night max-lg:hidden" />
          <span className="absolute left-0 top-4 -translate-x-1/2 whitespace-nowrap bg-night px-3 py-2 text-white lg:left-[calc(var(--u)*1.6+0.75rem)] lg:top-0 lg:-translate-y-1/2 lg:translate-x-0">Built in Bengaluru</span>
        </div>
        <p ref={after} className="absolute inset-x-0 bottom-[9svh] mx-auto max-w-[52ch] px-(--gutter) text-center text-soft opacity-0 beside:text-lead">{BODY}</p>
      </div>
    </section>
  );
}
