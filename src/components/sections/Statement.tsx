import { useCallback, useEffect, useRef, useState } from 'react';
import type { PaperGlobe } from '../../scenes/PaperGlobe';
import { ENGINE, engine, roll } from '../../art/engine';
import { damp, ramp } from '../../scenes/loop';
import { useScrollProgress } from '../../motion/useScrollProgress';
import { useReducedMotion } from '../../hooks/useMediaQuery';
import { webglAvailable } from '../../lib/webgl';

const LINES = { wide: ['Ordinary does', 'not compute.'], narrow: ['Ordinary', 'does not', 'compute.'] };
const BODY = 'A template makes you look like everyone else who bought it. We work out what your business needs, then engineer exactly that.';
/** The path under the machine: its paper tape: a pattern number, a plain face, or a gap. */
const PATH = [9, 'ink', 13, 'line', 3, 1, 'gap', 17, 'line', 5, 'ink', 4, 'gap', 6, 15, 'line', 0, 'ink', 7, 'line', 16, 2, 'gap', 12] as const;

const unit = (w: number) => w / (w < 1024 ? 8 : 20);
/** 12.97 north, 77.59 east: what the machine works out. */
const BENGALURU = [1, 2, 9, 7, 7, 7, 5, 9];
/** Where everything stands. The cup that holds the globe is at the top of the machine. */
const place = (w: number, h: number) => {
  const small = w / h < 0.9;
  const ground = h - Math.min(unit(w), h * 0.12);
  const width = small ? Math.min(w * 0.94, h * 0.62) : Math.min(w * 0.42, h * 0.68);
  const k = width / ENGINE.w;
  return { small, ground, width, k, x: w / 2, top: ground - (ENGINE.floor - ENGINE.cup - 16) * k };
};

export default function Statement() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const machine = useRef<HTMLCanvasElement>(null);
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
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (!webglAvailable()) { setPlain(true); return; }
      const state = { turn: 0, digits: [0, 3, 1, 4, 1, 5, 9, 2], lift: 1 };
      let last = 0, speed = 0, tape = 0;
      import('../../scenes/PaperGlobe')
        .then(async ({ paperGlobe }) => {
          if (!live) return;
          await document.fonts.load("500 100px 'Host Grotesk Variable'");
          const el = machine.current!;
          const m = engine(el, ['N', 'E']);
          let at = place(1, 1);
          let W = 1;
          const h = await paperGlobe(canvas.current!, {
            lines: LINES,
            marker: marker.current!,
            layout(w, hgt) {
              W = w;
              at = place(w, hgt);
              el.style.width = `${at.width}px`;
              el.style.height = `${(at.width * ENGINE.h) / ENGINE.w}px`;
              el.style.left = `${at.x - ENGINE.x * at.k}px`;
              el.style.top = `${at.ground - ENGINE.floor * at.k}px`;
              if (w > 1) { m.size(at.width); m.draw(state); }
              const head = Math.min(Math.max(64, unit(w)), hgt * 0.17) + 14;
              // Once the cup is down, the headline has everything above the gears.
              const text = at.small ? at.top - head - 140 : at.top + 60 * at.k - head - 24;
              return { x: at.x, top: at.top, r: Math.min((at.top - head) / 1.93, at.width * 0.42), textY: head + text / 2, textH: text };
            },
            onFrame(p, dt) {
              // It ticks over on its own, races while you scroll, and works hardest while the globe comes apart.
              const v = Math.abs(p - last) / Math.max(dt, 0.004);
              last = p;
              const busy = ramp(0.36, 0.46, p) * (1 - ramp(0.74, 0.84, p));
              speed = damp(speed, 0.28 + Math.min(3, v * 9) + busy * 2.6, 3.4, dt);
              state.turn += speed * dt;
              state.lift = 1 - ramp(0.38, 0.5, p);
              if (p > 0.12) roll(state.digits, BENGALURU, dt * 0.8);
              else state.digits.forEach((d, i) => { state.digits[i] = (d + dt * speed * (0.25 + ((i * 5) % 8) * 0.22)) % 10; });
              m.draw(state);
              tape += speed * dt * 176 * at.k;
              path.current!.style.transform = `translate3d(${-(tape % (unit(W) * PATH.length))}px,0,0)`;
              const t = ramp(0.8, 0.9, p);
              after.current!.style.opacity = String(t);
              after.current!.style.transform = `translateY(${(1 - t) * 14}px)`;
              return { dy: 0 };
            },
          });
          if (!live) { h.dispose(); return; }
          el.style.opacity = '1';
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
      <section ref={root} id="about" className="joints border-t border-ink/15 px-(--gutter) py-28 text-center">
        <img src="/art/world-still.webp" alt="" width={700} height={1057} loading="lazy" className="mx-auto mb-12 w-[min(100%,24rem)]" />
        <h2 className="mx-auto max-w-[14ch] text-display">Ordinary does not compute.</h2>
        <p className="mx-auto mt-8 max-w-[52ch] text-lead text-soft">{BODY}</p>
      </section>
    );
  }
  return (
    <section ref={root} id="about" className="joints relative h-[340vh] border-t border-ink/15">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <h2 className="sr-only">Ordinary does not compute.</h2>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[min(var(--u),12svh)] overflow-hidden border-t border-ink">
          <div ref={path} className="flex w-max">
            {[...PATH, ...PATH].map((f, i) => (
              <span key={i} className={`tile !relative shrink-0 ${typeof f === 'number' ? 'tile-art' : f === 'gap' ? '' : `tile-${f}`}`} style={typeof f === 'number' ? { backgroundPosition: `${((f % 6) / 5) * 100}% ${(Math.floor(f / 6) / 2) * 100}%` } : undefined} />
            ))}
          </div>
        </div>
        <canvas ref={machine} aria-hidden className="absolute z-10 opacity-0 transition-opacity duration-500" />
        {/* Above the machine, so the globe sits in front of its cup. */}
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
