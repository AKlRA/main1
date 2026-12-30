import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';
import { damp, frameLoop, ramp } from '../../scenes/loop';
import { projects } from '../../data';
import { displayUrl } from '../../lib/displayUrl';
import { useScrollProgress } from '../../motion/useScrollProgress';
import { useReducedMotion } from '../../hooks/useMediaQuery';
import type { Lure } from '../../art/Bender';
import TransitionLink from '../chrome/TransitionLink';
import ProjectGrid from './ProjectGrid';

/** One or two of the strongest from each kind of work. */
const PICK_IDS = [1, 6, 8, 2, 16, 21, 3, 12];
const picks = PICK_IDS.map((id) => projects.find((p) => p.id === id)!);
/** The title goes first and the way to the rest goes last. */
const STOPS = picks.length + 2;
/** The drawing: what the canvas shows, and where her shoulder is in it. */
const VIEW = { x: 200, y: -190, w: 1290, h: 1470 }, SHOULDER = { x: 712, y: 640 }, REACH = 660;

export default function Work() {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLCanvasElement>(null);
  const fallback = useRef<HTMLImageElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const dots = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const reduced = useReducedMotion();
  useScrollProgress(root, useCallback((p: number) => { progress.current = p; }, []));

  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (reduced) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); setReady(true); } }, { rootMargin: '80% 0px' });
    io.observe(root.current!);
    return () => io.disconnect();
  }, [reduced]);

  useEffect(() => {
    if (reduced || !ready) return;
    const el = stage.current!, cv = figure.current!, items = Array.from(track.current!.children) as HTMLElement[], marks = Array.from(dots.current!.children) as HTMLElement[];
    const lure: Lure = { x: 1100, y: 130, on: 0 };
    let live = true, stopArm: (() => void) | undefined;
    let sel = 0, shown = -1, narrow = false, gap = 1, card = { w: 1, h: 1, x: 0, y: 0 }, fig = { x: 0, y: 0, k: 1 };
    const stop = frameLoop(el, (dt) => {
      // Each stop holds for a while, then hands over to the next.
      const raw = progress.current * (STOPS - 1), at = Math.min(STOPS - 2, Math.floor(raw));
      sel = damp(sel, at + ramp(0.22, 0.78, raw - at), 8, dt);
      items.forEach((li, i) => {
        const q = i - sel, far = Math.abs(q), s = li.style;
        s.visibility = far > 1.5 ? 'hidden' : 'visible';
        if (far > 1.5) return;
        s.transform = `translate3d(${far * far * card.w * 0.12}px, ${q * gap}px, 0) rotate(${q * 5}deg) scale(${1 - far * 0.1})`;
        s.opacity = String(1 - ramp(0.45, 1.25, far));
      });
      const near = Math.round(sel);
      if (near !== shown) { shown = near; marks.forEach((m, i) => { m.dataset.on = String(i === near - 1); }); items.forEach((li, i) => { li.style.zIndex = i === near ? '1' : '0'; }); }
      // Her hand carries the card up, lets go halfway, and comes down for the next one.
      const q = near - sel, off = q * gap;
      const x = narrow ? card.x + card.w * 0.12 : card.x - card.w / 2 + card.w * 0.03 + q * q * card.w * 0.12;
      // Under the words at either end, not over them.
      const low = Math.max(1 - ramp(0, 0.5, sel), 1.25 * ramp(STOPS - 1.5, STOPS - 1, sel));
      const y = narrow ? card.y + card.h / 2 - 8 + off * 0.7 : card.y + card.h * (0.2 + low * 0.36) + off;
      lure.x = VIEW.x + (x - fig.x) / fig.k; lure.y = VIEW.y + (y - fig.y) / fig.k; lure.on = 1;
    }, (w, h) => {
      narrow = w / h < 0.9;
      card = narrow ? { w: Math.min(w * 0.88, h * 0.52), h: 0, x: w / 2, y: h * 0.39 } : { w: Math.min(w * 0.42, h * 0.92), h: 0, x: w * 0.71, y: h * 0.45 };
      card.h = card.w * 0.625;
      gap = narrow ? h * 0.62 : h * 0.84;
      const fw = narrow ? Math.min(w * 1.12, h * 0.62, (h - card.y - card.h / 2 - 8) / 0.8) : h * 1.04;
      const k = fw / VIEW.w, fh = VIEW.h * k;
      // Stand her where a relaxed arm meets the card.
      const left = narrow ? Math.min(0, w * 0.46 - (SHOULDER.x - VIEW.x) * k) : Math.min(w * 0.03, card.x - card.w / 2 - (SHOULDER.x - VIEW.x + REACH * 0.8) * k);
      fig = { x: left, y: h - fh + 2, k };
      for (const n of [cv, fallback.current!]) { n.style.width = `${fw}px`; n.style.height = `${fh}px`; n.style.transform = `translate3d(${left}px, ${h - fh + 2}px, 0)`; }
      items.forEach((li) => { li.style.width = `${card.w}px`; li.style.left = `${card.x - card.w / 2}px`; li.style.top = `${card.y - card.h / 2}px`; li.style.setProperty('--h', `${card.h}px`); });
    });
    import('../../art/Bender').then(({ bender, muse }) => bender(cv, muse(lure), { mirror: false, reduced: false }))
      .then((s) => { if (live) { stopArm = s; cv.style.opacity = '1'; } else s(); })
      .catch(() => { if (live && fallback.current) fallback.current.style.opacity = '1'; });
    return () => { live = false; stop(); stopArm?.(); };
  }, [reduced, ready]);

  /** Bring a stop to the front, for the dots and for keyboard users moving through the cards. */
  const bring = (i: number) => {
    const el = root.current!;
    const span = el.offsetHeight - window.innerHeight;
    if (Math.abs(progress.current * (STOPS - 1) - i) > 0.3) window.scrollTo({ top: el.offsetTop + (span * i) / (STOPS - 1) });
  };

  if (reduced) {
    return (
      <section ref={root} id="work" className="wrap py-28">
        <h2 className="text-title">Work worth pointing at</h2>
        <div className="mt-12"><ProjectGrid items={picks} /></div>
        <TransitionLink to="/work" className="btn mt-12">See all {projects.length} projects</TransitionLink>
      </section>
    );
  }

  return (
    <section ref={root} id="work" data-surface="ink" className="relative bg-ink text-white" style={{ height: `${STOPS * 72}vh` }}>
      <div ref={stage} className="sticky top-0 h-[100svh] overflow-clip [background-image:radial-gradient(circle,rgb(255_255_255/.34)_1px,transparent_1.6px)] [background-position:calc(var(--u)/2)_calc(var(--u)/2)] bg-size-[var(--u)_var(--u)]">
        <ol ref={track} className="absolute inset-0">
          <li className="absolute flex h-(--h) items-center"><h2 className="text-[clamp(2.9rem,6vw,7.4rem)] leading-[0.98]">Work worth pointing at</h2></li>
          {picks.map((p, i) => (
            <li key={p.id} className="invisible absolute will-change-transform">
              <a href={p.link} target="_blank" rel="noopener noreferrer" onFocus={() => bring(i + 1)} className="group relative block">
                <span className="relative block h-(--h) [--cut:calc(var(--h)*0.13)]">
                  <span className="absolute inset-0 translate-x-3.5 translate-y-4.5 bg-night/35 [clip-path:polygon(0_0,calc(100%-var(--cut))_0,100%_var(--cut),100%_100%,0_100%)]" />
                  <span className="notch block size-full overflow-hidden border-2 border-white bg-white [--edge:#fff] [--rim:2px]">
                    <img src={p.cover} alt="" loading="lazy" className="size-full object-cover object-top transition-transform duration-1000 ease-(--ease-out) group-hover:scale-[1.04]" />
                  </span>
                </span>
                <span className="mt-6 flex items-start justify-between gap-6 above:absolute above:inset-x-0 above:bottom-full above:mb-5 above:mt-0 beside:pl-[22%]">
                  <span>
                    <span className="block text-[clamp(1.9rem,3.2vw,3.8rem)] leading-none tracking-[-0.035em]">{p.title}</span>
                    <span className="mt-2 block">{p.category}, {displayUrl(p.link)}</span>
                  </span>
                  <ArrowUpRight size={34} className="mt-1 shrink-0 transition-transform duration-500 ease-(--ease-out) group-hover:-translate-y-1 group-hover:translate-x-1" />
                </span>
              </a>
            </li>
          ))}
          <li className="invisible absolute flex h-(--h) flex-col items-start justify-center gap-8">
            <p className="text-display">{projects.length - picks.length} more where those came from</p>
            <TransitionLink to="/work" onFocus={() => bring(STOPS - 1)} className="btn btn-paper">See all {projects.length} projects</TransitionLink>
          </li>
        </ol>
        <canvas ref={figure} role="img" aria-label="Engraving of a woman whose outstretched hand presents each project and follows your pointer" className="pointer-events-none absolute left-0 top-0 z-10 max-w-none opacity-0 transition-opacity duration-700" />
        <img ref={fallback} src="/art/muse-still.webp" alt="" loading="lazy" className="pointer-events-none absolute left-0 top-0 z-10 max-w-none opacity-0" />
        <div ref={dots} role="group" aria-label="Projects" className="absolute right-[calc(var(--gutter)*0.25)] top-1/2 flex -translate-y-1/2 flex-col max-lg:hidden">
          {picks.map((p, i) => (
            <button key={p.id} type="button" aria-label={p.title} title={p.title} onClick={() => bring(i + 1)} className="group grid size-9 place-items-center"><span className="size-2.5 border border-white transition-[scale,background-color] duration-500 ease-(--ease-out) group-hover:bg-white group-data-[on=true]:scale-150 group-data-[on=true]:border-spark group-data-[on=true]:bg-spark" /></button>
          ))}
        </div>
      </div>
    </section>
  );
}
