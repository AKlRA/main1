import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';
import type { Dial, WheelHandle } from '../../scenes/WorkWheel';
import { damp, ramp } from '../../scenes/loop';
import { drawDial } from '../../art/dial';
import { projects } from '../../data';
import { displayUrl } from '../../lib/displayUrl';
import { useScrollProgress } from '../../motion/useScrollProgress';
import { useReducedMotion } from '../../hooks/useMediaQuery';
import { webglAvailable } from '../../lib/webgl';
import TransitionLink from '../chrome/TransitionLink';
import ProjectGrid from './ProjectGrid';

/** One or two of the strongest from each kind of work. */
const PICK_IDS = [1, 6, 8, 2, 16, 21, 3, 12, 22, 14];
const picks = PICK_IDS.map((id) => projects.findIndex((p) => p.id === id));
/** Slots on the wheel; the picks go round twice. */
const STEP = 18;
const covers = projects.map((p) => p.cover);

export default function Work() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const dial = useRef<HTMLCanvasElement>(null);
  const ball = useRef<HTMLDivElement>(null);
  const bird = useRef<HTMLCanvasElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const discs = useRef<(HTMLImageElement | null)[]>([]);
  const handle = useRef<WheelHandle | null>(null);
  const progress = useRef(0);
  const reduced = useReducedMotion();
  const [plain, setPlain] = useState(false);
  const still = reduced || plain;

  const onProgress = useCallback((p: number) => { progress.current = p; handle.current?.setProgress(p); }, []);
  useScrollProgress(root, onProgress);

  useEffect(() => {
    if (still) return;
    let live = true;
    let stopBird: (() => void) | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (!webglAvailable()) { setPlain(true); return; }
      const drive = { steps: 0, gait: 1, strike: 0 };
      Promise.all([import('../../scenes/WorkWheel'), import('../../art/Bender'), import('../../art/animals')]).then(async ([{ workWheel }, { bender }, A]) => {
        if (!live || !canvas.current) return;
        const [vx, vy, vw, vh] = A.CRANE_VIEW;
        let ringSize = 0;
        let birdSize = 0;
        let shown = -1;
        let before = { sel: 0, p: 0 };
        const onFrame = (d: Dial, dt: number) => {
          const el = dial.current, b = bird.current, c = card.current, ol = list.current;
          if (!el || !b || !c || !ol) return;
          const narrow = window.innerWidth / window.innerHeight < 0.9;

          // The printed dial, which turns with the selection.
          const size = Math.round(d.outer * 2.24);
          if (size !== ringSize) { ringSize = size; drawDial(el, size, d.inner / size, d.outer / size); }
          const grown = ramp(0.25, 1, d.morph);
          el.style.transform = `translate3d(${d.x - size / 2}px, ${d.y - size / 2}px, 0) rotate(${d.sel * STEP - (1 - grown) * 70}deg) scale(${0.82 + 0.18 * grown})`;
          el.style.opacity = String(ramp(0.22, 0.5, d.morph));

          // Bare paper under the plates of the globe.
          const g = ball.current!.style;
          g.width = g.height = `${d.globe.r * 2}px`;
          g.transform = `translate3d(${d.globe.x - d.globe.r}px, ${d.globe.y - d.globe.r}px, 0) scale(${1 - ramp(0, 0.55, d.morph)})`;

          // The crane walks on the globe, hops down as it opens, then treads the inside of the wheel.
          const near = Math.abs(d.sel - Math.round(d.sel));
          const full = (d.inner * 1.0) / 1010;
          const small = full * (narrow ? 0.95 : 0.8);
          const start = small * 1.16;
          const on = ramp(0.02, 0.26, d.progress);
          const scale = (start + (small - start) * on) * (1 - d.morph) + full * d.morph;
          const w = Math.round(full * 1.16 * vw);
          if (w !== birdSize) { birdSize = w; b.style.width = `${w}px`; b.style.height = `${(w * vh) / vw}px`; }
          const z = (scale * vw) / w;
          const floor = d.globe.y - d.globe.r + 3 + (d.y + d.inner - 2 - (d.globe.y - d.globe.r + 3)) * d.morph;
          const hop = Math.sin(d.morph * Math.PI) * d.inner * 0.16;
          // Its feet are at 612 in the drawing; on the wheel it stands so the beak just meets the card.
          const wheelX = d.x + d.inner * 0.93 - (A.CRANE_TIP.x - 612) * full;
          const bx = d.globe.x + (wheelX - d.globe.x) * d.morph;
          b.style.transform = `translate3d(${bx - (612 - vx) * scale}px, ${floor - hop - (A.CRANE_FLOOR - vy) * scale}px, 0) scale(${z})`;
          const moved = d.sel - before.sel;
          drive.steps += (moved * STEP * (Math.PI / 180) * d.inner) / full / A.CRANE_CYCLE + (1 - d.morph) * (dt * 0.55 + Math.abs(d.progress - before.p) * 26);
          before = { sel: d.sel, p: d.progress };
          drive.gait = damp(drive.gait, Math.min(1, (Math.abs(moved) / Math.max(dt, 0.004)) * 1.6 + (1 - d.open)), 9, dt);
          drive.strike = damp(drive.strike, d.open * (1 - ramp(0.02, 0.2, near)), 11, dt);

          // The picked project, in colour. It turns over like a page to the next one.
          const now = Math.round(d.sel);
          if (now !== shown) { shown = now; discs.current.forEach((im, i) => { if (im) im.style.visibility = i === now ? 'inherit' : 'hidden'; }); }
          const cw = narrow ? Math.min(window.innerWidth - (d.x + d.inner * 0.9) - 14, d.inner * 1.3) : Math.min(d.inner * 1.12, window.innerWidth * 0.2);
          c.style.width = `${cw}px`;
          const drop = Math.max(-1, Math.min(1, (d.sel - now) * 2));
          c.style.transform = `translate3d(${d.x + d.inner * 0.9}px, ${d.y + drop * d.inner * 0.3}px, 0) translateY(-50%) perspective(900px) rotateX(${-drop * 88}deg) scale(${0.6 + 0.4 * d.open})`;
          c.style.opacity = String(d.open);
          c.style.visibility = d.open > 0.02 ? 'visible' : 'hidden';

          const t = ramp(0.03, 0.14, d.progress);
          title.current!.style.opacity = String(1 - t);
          title.current!.style.transform = `translateY(${-t * 60}px)`;

          const row = narrow ? 74 : Math.min(118, window.innerHeight * (window.innerHeight < 520 ? 0.2 : 0.135));
          ol.style.visibility = d.open > 0.02 ? 'visible' : 'hidden';
          ol.style.opacity = String(d.open);
          Array.from(ol.children).forEach((li, i) => {
            const q = i - d.sel;
            const close = Math.max(0, 1 - Math.abs(q));
            const s = (li as HTMLElement).style;
            // The list runs with the wheel: the next name comes down from above.
            s.transform = `translate3d(0, ${-(q * row + Math.max(-1, Math.min(1, q)) * (narrow ? 0 : 22))}px, 0)`;
            s.opacity = String(Math.max(narrow ? 0 : 0.5, close) * Math.min(1, Math.max(0, (window.innerHeight < 520 ? 1.9 : 2.9) - Math.abs(q))));
            s.visibility = narrow && Math.abs(q) > 0.9 ? 'hidden' : 'inherit';
            s.setProperty('--near', String(close));
          });
          if (more.current) { more.current.style.opacity = String(d.open); more.current.style.visibility = d.open > 0.02 ? 'visible' : 'hidden'; }
        };
        handle.current = workWheel(canvas.current, { covers, picks, onFrame });
        handle.current.setProgress(progress.current);
        const stop = await bender(bird.current!, A.crane(drive), { mirror: false, reduced: false });
        if (live) { stopBird = stop; bird.current!.style.opacity = '1'; } else stop();
      }).catch(() => live && setPlain(true));
    }, { rootMargin: '80% 0px' });
    io.observe(root.current!);
    return () => { live = false; io.disconnect(); stopBird?.(); handle.current?.dispose(); handle.current = null; };
  }, [still]);

  /** Bring a project to the front of the wheel, so keyboard users can move through the list. */
  const bring = (i: number) => {
    const el = root.current;
    if (!el || Math.abs(progress.current - (0.47 + (0.5 * i) / (picks.length - 1))) < 0.03) return;
    const span = el.offsetHeight - window.innerHeight;
    window.scrollTo({ top: el.offsetTop + span * (0.47 + (0.5 * i) / (picks.length - 1)) });
  };

  if (still) {
    return (
      <section ref={root} id="work" className="wrap py-28">
        <h2 className="text-title">Selected work</h2>
        <div className="mt-12"><ProjectGrid items={picks.map((i) => projects[i])} /></div>
        <TransitionLink to="/work" className="btn mt-12">See all {projects.length} projects</TransitionLink>
      </section>
    );
  }

  return (
    <section ref={root} id="work" data-surface="ink" className="relative h-[760vh] bg-ink text-white">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <h2 ref={title} className="absolute inset-x-(--gutter) top-[calc(var(--nav)+3svh)] flex flex-wrap justify-between text-[clamp(3.2rem,8.2vw,9rem)] leading-none beside:top-[30svh]"><span>Selected </span><span>work</span></h2>
        <canvas ref={dial} aria-hidden className="absolute left-0 top-0 max-w-none opacity-0" />
        <div ref={ball} aria-hidden className="absolute left-0 top-0 rounded-full border-[3px] border-white bg-tint outline outline-ink -outline-offset-[6px] [background-image:repeating-linear-gradient(135deg,rgb(31_63_238/0.5)_0_1px,transparent_1px_6px)]" />
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
        <canvas ref={bird} aria-hidden className="pointer-events-none absolute left-0 top-0 max-w-none origin-top-left opacity-0 transition-opacity duration-500" />
        <div ref={card} aria-hidden className="invisible absolute left-0 top-0 aspect-[16/10] origin-left border-2 border-white bg-white shadow-[10px_14px_0_rgb(11_18_70/0.35)] outline outline-2 outline-ink">
          {picks.map((p, i) => (
            <img key={p} ref={(n) => { discs.current[i] = n; }} src={covers[p]} alt="" loading="lazy" className="invisible absolute inset-0 size-full object-cover object-top" />
          ))}
        </div>

        <ol ref={list} className="invisible absolute left-(--gutter) right-(--gutter) top-[70svh] beside:left-[66%] beside:right-4 beside:top-1/2">
          {picks.map((p, i) => {
            const it = projects[p];
            return (
              <li key={it.id} className="absolute left-0 top-0 w-full">
                <a href={it.link} target="_blank" rel="noopener noreferrer" onFocus={() => bring(i)} className="group relative flex -translate-y-1/2 flex-col items-center text-center beside:items-start beside:text-left">
                  <span className="origin-left whitespace-nowrap text-[clamp(2.1rem,3.7vw,4.2rem)] font-normal leading-none tracking-[-0.035em]">{it.title}</span>
                  <span className="flex items-center gap-1.5 whitespace-nowrap text-base above:mt-3 beside:absolute beside:left-1 beside:top-full beside:mt-2" style={{ opacity: 'calc(var(--near) * 2 - 1)' }}>
                    {it.category}, {displayUrl(it.link)} <ArrowUpRight size={18} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </a>
              </li>
            );
          })}
        </ol>

        <div ref={more} className="invisible absolute inset-x-0 bottom-[max(5svh,1.5rem)] flex justify-center beside:inset-x-auto beside:right-(--gutter)">
          <TransitionLink to="/work" className="btn btn-paper [@media(max-height:520px)]:min-h-0">See all {projects.length} projects</TransitionLink>
        </div>
      </div>
    </section>
  );
}
