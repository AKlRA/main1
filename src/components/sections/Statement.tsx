import { useCallback, useEffect, useRef, useState } from 'react';
import type { PaperGlobe } from '../../scenes/PaperGlobe';
import { damp, ramp } from '../../scenes/loop';
import { useScrollProgress } from '../../motion/useScrollProgress';
import { useReducedMotion } from '../../hooks/useMediaQuery';
import { webglAvailable } from '../../lib/webgl';

const LINES = { wide: ['We refuse to', 'build ordinary.'], narrow: ['We refuse', 'to build', 'ordinary.'] };
const BODY = 'Detail, motion and speed get the same care as the code underneath. That is how an ambitious brand comes to look like the leader in its field.';
/** The path under the tortoise: a pattern number, a plain face, or a gap. */
const PATH = [9, 'ink', 13, 'line', 3, 1, 'gap', 17, 'line', 5, 'ink', 4, 'gap', 6, 15, 'line', 0, 'ink', 7, 'line', 16, 2, 'gap', 12] as const;

const unit = (w: number) => w / (w < 1024 ? 8 : 20);
/** Where everything stands. The drawing is 2040 by 1100 units, with the shell's top at 90 and the feet at 1062. */
const place = (w: number, h: number) => {
  const small = w / h < 0.9;
  const ground = h - Math.min(unit(w), h * 0.12);
  const width = small ? Math.min(w * 0.94, h * 0.62) : Math.min(w * 0.42, h * 0.68);
  const k = width / 2040;
  return { small, ground, width, k, x: w / 2, top: ground - (1062 - 98) * k };
};

export default function Statement() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const beast = useRef<HTMLCanvasElement>(null);
  const path = useRef<HTMLDivElement>(null);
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
    let stopBeast: (() => void) | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (!webglAvailable()) { setPlain(true); return; }
      const drive = { steps: 0, hide: 0, look: 0 };
      let last = 0;
      let speed = 0;
      Promise.all([import('../../scenes/PaperGlobe'), import('../../art/Bender'), import('../../art/animals')])
        .then(async ([{ paperGlobe }, { bender }, { tortoise }]) => {
          if (!live) return;
          const el = beast.current!;
          let at = place(1, 1);
          let W = 1;
          const h = await paperGlobe(canvas.current!, {
            lines: LINES,
            marker: marker.current!,
            layout(w, hgt) {
              W = w;
              at = place(w, hgt);
              el.style.width = `${at.width}px`;
              el.style.height = `${(at.width * 1100) / 2040}px`;
              // The shell's highest point is left of the drawing's middle.
              el.style.left = `${at.x - 910 * at.k}px`;
              el.style.top = `${at.ground - 1062 * at.k}px`;
              const head = Math.min(Math.max(64, unit(w)), hgt * 0.17) + 14;
              const text = at.small ? at.top - head - 140 : at.top + 40 * at.k - head - 24;
              return { x: at.x, top: at.top, r: Math.min((at.top - head) / 1.93, at.width * 0.42), textY: head + text / 2, textH: text };
            },
            onFrame(p, dt) {
              // It walks on its own, faster while you scroll, and stops to hide when the globe comes apart.
              const v = Math.abs(p - last) / Math.max(dt, 0.004);
              last = p;
              const out = 1 - ramp(0.34, 0.41, p) + ramp(0.86, 0.95, p);
              drive.hide = 1 - out;
              speed = damp(speed, (1 - ramp(0.3, 0.36, p)) * (0.42 + Math.min(1.1, v * 5)), 5, dt);
              drive.steps += speed * dt;
              drive.look = p > 0.8 ? -1.1 : 0;
              const u = unit(W);
              // Feet travel 290 drawing units per cycle at the ankle.
              path.current!.style.transform = `translate3d(${-((drive.steps * 290 * at.k) % (u * PATH.length))}px,0,0)`;
              const t = ramp(0.8, 0.9, p);
              after.current!.style.opacity = String(t);
              after.current!.style.transform = `translateY(${(1 - t) * 14}px)`;
              return { dy: Math.sin(drive.steps * Math.PI * 4) * 7 * at.k * (1 - drive.hide) + 178 * at.k * ramp(0.34, 0.41, p) };
            },
          });
          if (!live) { h.dispose(); return; }
          handle.current = h;
          h.setProgress(progress.current);
          const stop = await bender(el, tortoise(drive), { mirror: false, reduced: false });
          if (live) { stopBeast = stop; el.style.opacity = '1'; } else stop();
        })
        .catch(() => live && setPlain(true));
    }, { rootMargin: '80% 0px' });
    io.observe(root.current!);
    return () => { live = false; io.disconnect(); stopBeast?.(); handle.current?.dispose(); handle.current = null; };
  }, [still]);

  if (still) {
    return (
      <section ref={root} id="about" className="joints border-t border-ink/15 px-(--gutter) py-28 text-center">
        <img src="/art/world-still.webp" alt="" width={1000} height={1040} loading="lazy" className="mx-auto mb-12 w-[min(100%,30rem)]" />
        <h2 className="mx-auto max-w-[14ch] text-display">We refuse to build ordinary.</h2>
        <p className="mx-auto mt-8 max-w-[52ch] text-lead text-soft">{BODY}</p>
      </section>
    );
  }
  return (
    <section ref={root} id="about" className="joints relative h-[340vh] border-t border-ink/15">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <h2 className="sr-only">We refuse to build ordinary.</h2>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[min(var(--u),12svh)] overflow-hidden border-t border-ink">
          <div ref={path} className="flex w-max">
            {[...PATH, ...PATH].map((f, i) => (
              <span key={i} className={`tile !relative shrink-0 ${typeof f === 'number' ? 'tile-art' : f === 'gap' ? '' : `tile-${f}`}`} style={typeof f === 'number' ? { backgroundPosition: `${((f % 6) / 5) * 100}% ${(Math.floor(f / 6) / 2) * 100}%` } : undefined} />
            ))}
          </div>
        </div>
        <canvas ref={beast} aria-hidden className="absolute z-10 opacity-0 transition-opacity duration-500" />
        {/* Below the tortoise, so the globe rests behind the crown of its shell. */}
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
        <div ref={marker} aria-hidden className="pointer-events-none absolute left-0 top-0 z-20 opacity-0">
          <span className="absolute -left-1.5 -top-1.5 size-3 bg-night ring-4 ring-white" />
          <span className="absolute left-3 top-0 h-px w-[calc(var(--u)*1.6)] bg-night max-lg:hidden" />
          <span className="absolute left-0 top-4 -translate-x-1/2 whitespace-nowrap bg-night px-3 py-2 text-white lg:left-[calc(var(--u)*1.6+0.75rem)] lg:top-0 lg:-translate-y-1/2 lg:translate-x-0">Built in Bengaluru</span>
        </div>
        <p ref={after} className="absolute inset-x-0 bottom-[calc(min(var(--u),12svh)+min(94vw,62svh)*0.49+1rem)] mx-auto max-w-[44ch] px-(--gutter) text-center text-soft opacity-0 beside:inset-x-auto beside:bottom-[calc(min(var(--u),12svh)+3.5svh)] beside:right-[5vw] beside:w-[25vw] beside:px-0 beside:text-left beside:text-[clamp(0.8rem,1.35vw,1.5rem)]">{BODY}</p>
      </div>
    </section>
  );
}
