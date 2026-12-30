import { useCallback, useEffect, useRef, useState } from 'react';
import type { GlobeHandle } from '../../scenes/ParticleGlobe';
import { useScrollProgress } from '../../motion/useScrollProgress';
import { useReducedMotion } from '../../hooks/useMediaQuery';
import { webglAvailable } from '../../lib/webgl';

const LINES = { wide: ['We refuse to', 'build ordinary.'], narrow: ['We refuse', 'to build', 'ordinary.'] };

export default function Statement() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const marker = useRef<HTMLDivElement>(null);
  const after = useRef<HTMLParagraphElement>(null);
  const handle = useRef<GlobeHandle | null>(null);
  const progress = useRef(0);
  const reduced = useReducedMotion();
  const [plain, setPlain] = useState(false);
  const still = reduced || plain;

  const onProgress = useCallback((p: number) => {
    progress.current = p;
    handle.current?.setProgress(p);
    if (after.current) {
      const t = Math.min(1, Math.max(0, (p - 0.74) / 0.14));
      after.current.style.opacity = String(t);
      after.current.style.transform = `translateY(${(1 - t) * 14}px)`;
    }
  }, []);
  useScrollProgress(root, onProgress);

  useEffect(() => {
    if (still) return;
    let live = true;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (!webglAvailable()) { setPlain(true); return; }
      import('../../scenes/ParticleGlobe')
        .then(({ particleGlobe }) => (live && canvas.current && marker.current ? particleGlobe(canvas.current, marker.current, LINES) : null))
        .then((h) => { if (!h) return; if (!live) { h.dispose(); return; } handle.current = h; h.setProgress(progress.current); })
        .catch(() => live && setPlain(true));
    }, { rootMargin: '80% 0px' });
    io.observe(root.current!);
    return () => { live = false; io.disconnect(); handle.current?.dispose(); handle.current = null; };
  }, [still]);

  const body = 'Detail, motion and speed get the same care as the code underneath. That is how an ambitious brand comes to look like the leader in its field.';

  if (still) {
    return (
      <section ref={root} className="wrap py-32 text-center">
        <h2 className="mx-auto max-w-[14ch] text-display text-ink">We refuse to build ordinary.</h2>
        <p className="mx-auto mt-8 max-w-[52ch] text-lead text-soft">{body}</p>
      </section>
    );
  }
  return (
    <section ref={root} id="about" className="relative h-[300vh] border-t border-ink/15">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <h2 className="sr-only">We refuse to build ordinary.</h2>
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
        <div ref={marker} aria-hidden className="pointer-events-none absolute left-0 top-0 opacity-0">
          <span className="absolute -left-1.5 -top-1.5 size-3 bg-ink ring-4 ring-paper" />
          <span className="absolute left-3 top-0 h-px w-24 bg-ink max-md:hidden" />
          <span className="absolute left-0 top-4 -translate-x-1/2 whitespace-nowrap bg-paper px-2 font-medium text-ink md:left-28 md:top-0 md:-translate-y-1/2 md:translate-x-0">Built in Bengaluru</span>
        </div>
        <p ref={after} className="absolute inset-x-0 bottom-[12svh] mx-auto max-w-[52ch] px-(--gutter) text-center text-lead text-soft opacity-0">{body}</p>
      </div>
    </section>
  );
}
