import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';
import type { WheelHandle } from '../../scenes/WorkWheel';
import { projects } from '../../data';
import { displayUrl } from '../../lib/displayUrl';
import { useScrollProgress } from '../../motion/useScrollProgress';
import { useReducedMotion } from '../../hooks/useMediaQuery';
import { webglAvailable } from '../../lib/webgl';
import TransitionLink from '../chrome/TransitionLink';
import Rosette from '../ui/Rosette';
import ProjectGrid from './ProjectGrid';

/** One or two of the strongest from each kind of work. */
const PICK_IDS = [1, 6, 8, 2, 16, 21, 3, 12, 22, 14];
const picks = PICK_IDS.map((id) => projects.findIndex((p) => p.id === id));
const covers = projects.map((p) => p.cover);

export default function Work() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const hub = useRef<HTMLDivElement>(null);
  const spin = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const more = useRef<HTMLDivElement>(null);
  const discs = useRef<(HTMLImageElement | null)[]>([]);
  const handle = useRef<WheelHandle | null>(null);
  const progress = useRef(0);
  const reduced = useReducedMotion();
  const [plain, setPlain] = useState(false);
  const still = reduced || plain;

  const onProgress = useCallback((p: number) => {
    progress.current = p;
    handle.current?.setProgress(p);
    if (title.current) {
      const t = Math.min(1, Math.max(0, (p - 0.05) / 0.1));
      title.current.style.opacity = String(1 - t);
      title.current.style.transform = `translateY(${-t * 60}px)`;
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
      import('../../scenes/WorkWheel').then(({ workWheel }) => {
        if (!live || !canvas.current) return;
        handle.current = workWheel(canvas.current, {
          covers,
          picks,
          onFrame(sel, open, h) {
            const el = hub.current;
            const ol = list.current;
            if (!el || !ol) return;
            el.style.width = el.style.height = `${h.r * 2}px`;
            el.style.transform = `translate3d(${h.x - h.r}px, ${h.y - h.r}px, 0) scale(${0.7 + open * 0.3})`;
            el.style.opacity = String(open);
            if (spin.current) spin.current.style.transform = `rotate(${sel * 18}deg)`;
            const now = Math.round(sel);
            discs.current.forEach((im, i) => { if (im) im.style.opacity = i === now ? '1' : '0'; });
            const narrow = window.innerWidth / window.innerHeight < 0.9;
            const row = narrow ? 74 : Math.min(118, window.innerHeight * 0.135);
            ol.style.visibility = open > 0.02 ? 'visible' : 'hidden';
            ol.style.opacity = String(open);
            Array.from(ol.children).forEach((li, i) => {
              const d = i - sel;
              const near = Math.max(0, 1 - Math.abs(d));
              const s = (li as HTMLElement).style;
              s.transform = `translate3d(${narrow ? 0 : d * d * 11}px, ${d * row + Math.max(-1, Math.min(1, d)) * (narrow ? 0 : 22)}px, 0)`;
              s.opacity = String(Math.max(narrow ? 0 : 0.5, near) * Math.min(1, Math.max(0, 2.9 - Math.abs(d))));
              s.visibility = narrow && Math.abs(d) > 0.9 ? 'hidden' : 'inherit';
              s.setProperty('--near', String(near));
            });
            if (more.current) { more.current.style.opacity = String(open); more.current.style.visibility = open > 0.02 ? 'visible' : 'hidden'; }
          },
        });
        handle.current.setProgress(progress.current);
      }).catch(() => live && setPlain(true));
    }, { rootMargin: '80% 0px' });
    io.observe(root.current!);
    return () => { live = false; io.disconnect(); handle.current?.dispose(); handle.current = null; };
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
        <h2 ref={title} className="absolute inset-x-0 top-[17svh] text-center text-[clamp(3.2rem,11vw,11rem)] leading-none">Selected work</h2>
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />

        <div ref={hub} aria-hidden className="absolute left-0 top-0 opacity-0">
          <div ref={spin} className="absolute inset-0"><Rosette inner={0.66} petals={20} strands={10} className="size-full text-white" /></div>
          <div className="absolute inset-[18%] overflow-hidden rounded-full bg-deep">
            {picks.map((p, i) => (
              <img key={p} ref={(n) => { discs.current[i] = n; }} src={covers[p]} alt="" loading="lazy" className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-300" />
            ))}
          </div>
        </div>

        <ol ref={list} className="invisible absolute left-(--gutter) right-(--gutter) top-[70svh] beside:left-[56%] beside:right-4 beside:top-1/2">
          {picks.map((p, i) => {
            const it = projects[p];
            return (
              <li key={it.id} className="absolute left-0 top-0 w-full">
                <a href={it.link} target="_blank" rel="noopener noreferrer" onFocus={() => bring(i)} className="group relative flex -translate-y-1/2 flex-col items-center text-center beside:items-start beside:text-left">
                  <span className="origin-left whitespace-nowrap text-[clamp(2.3rem,4.2vw,4.4rem)] font-normal leading-none tracking-[-0.035em]">{it.title}</span>
                  <span className="flex items-center gap-1.5 whitespace-nowrap text-base above:mt-3 beside:absolute beside:left-1 beside:top-full beside:mt-2" style={{ opacity: 'calc(var(--near) * 2 - 1)' }}>
                    {it.category}, {displayUrl(it.link)} <ArrowUpRight size={18} className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </a>
              </li>
            );
          })}
        </ol>

        <div ref={more} className="invisible absolute inset-x-0 bottom-[max(5svh,1.5rem)] flex justify-center beside:inset-x-auto beside:right-(--gutter)">
          <TransitionLink to="/work" className="btn btn-paper">See all {projects.length} projects</TransitionLink>
        </div>
      </div>
    </section>
  );
}
