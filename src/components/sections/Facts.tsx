import { useEffect, useRef } from 'react';
import { projects, team } from '../../data';
import { gsap } from '../../motion/gsap';
import { useReducedMotion } from '../../hooks/useMediaQuery';
import Drafted from '../ui/Drafted';

const FACTS = [
  { n: projects.length, label: 'projects you can visit', bg: '0 0' },
  { n: team.length, label: 'engineers, and you deal with us directly', bg: '-12rem -5rem' },
  { n: 3, label: 'years of free maintenance', bg: '-23rem -2rem' },
];
const names = projects.filter((p) => p.category !== 'Personal Portfolio');
const half = Math.ceil(names.length / 2);
const BELTS = [names.slice(0, half), names.slice(half)];

/** A number cut out of the engraving. It counts up inside a measured frame. */
function Figure({ n, bg }: { n: number; bg: string }) {
  const root = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const el = root.current!, num = el.querySelector<HTMLElement>('[data-n]')!, frame = el.querySelector<HTMLElement>('[data-frame]')!, tag = el.querySelector<HTMLElement>('.note')!;
    const say = (v: number) => { num.textContent = String(Math.round(v)); tag.textContent = `W ${Math.round(el.offsetWidth)}  ${String(Math.round(v)).padStart(2, '0')}`; };
    const v = { n: 0 };
    num.style.opacity = '0'; frame.style.opacity = '0';
    let tl: gsap.core.Timeline | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      say(0);
      tl = gsap.timeline()
        .fromTo(frame, { opacity: 1, clipPath: 'inset(-1.5rem 100% 100% -1rem)' }, { clipPath: 'inset(-1.5rem -1rem -1rem -1rem)', duration: 0.6, ease: 'ax.inOut' })
        .to(num, { opacity: 1, duration: 0.3 }, 0.35)
        .to(v, { n, duration: 0.7 + n * 0.03, ease: 'power2.out', onUpdate: () => say(v.n) }, 0.35);
    }, { rootMargin: '0px 0px -15% 0px' });
    io.observe(el);
    return () => { io.disconnect(); tl?.kill(); num.textContent = String(n); num.style.opacity = ''; frame.style.opacity = ''; };
  }, [n, reduced]);
  return (
    <span ref={root} className="tabular relative inline-block px-2 text-[calc(var(--u)*1.9)] leading-[1.02] tracking-[-0.05em] lg:text-[calc(var(--u)*2.4)]">
      <span data-n className="printed pr-[0.06em]" style={{ backgroundPosition: `0 0, ${bg}` }}>{n}</span>
      <span data-frame aria-hidden className="absolute inset-0 border border-white/45">
        {['-left-1 -top-1', '-right-1 -top-1', '-bottom-1 -left-1', '-bottom-1 -right-1'].map((c) => <span key={c} className={`absolute size-[7px] bg-[linear-gradient(#fff,#fff),linear-gradient(#fff,#fff)] bg-[length:7px_1px,1px_7px] bg-center bg-no-repeat ${c}`} />)}
        <span className="note absolute bottom-full left-0 mb-1.5 text-white/80" />
      </span>
    </span>
  );
}

export default function Facts() {
  return (
    <section data-surface="night" className="grid-lines relative overflow-clip bg-night pb-(--u) pt-[calc(var(--u)*2)] text-white">
      {/* The paper hangs over the edge of the black. */}
      <span aria-hidden className="absolute left-0 top-0 size-(--u) bg-paper" />
      <span aria-hidden className="absolute right-0 top-0 size-(--u) bg-paper" />
      <div className="px-[calc(var(--u)/2)] lg:px-(--u)">
        <Drafted text="What we’ve built so far" className="max-w-[14ch] text-display" />
        <p className="mt-5 max-w-[42ch] text-white/75">All {projects.length} projects are on the work page, with links.</p>
        <ol className="mt-(--u) lg:mt-[calc(var(--u)*1.5)] lg:grid lg:grid-cols-3">
          {FACTS.map((f, i) => (
            <li key={f.label} className="flex items-end justify-between gap-6 border-b border-white/20 pb-6 pt-12 lg:flex-col lg:items-start lg:justify-end lg:gap-8 lg:pb-8">
              <span><span aria-hidden className="note mb-10 block text-white/60">{String(i + 1).padStart(2, '0')}</span><Figure n={f.n} bg={f.bg} /></span>
              <span className="max-w-[15ch] text-right leading-snug lg:max-w-none lg:text-left lg:text-lead">{f.label}</span>
            </li>
          ))}
        </ol>
      </div>
      <div className="mt-(--u) border-y border-white/20">
        {BELTS.map((list, b) => (
          <div key={b} className={`belt ${b ? 'belt-back border-t border-white/20' : ''}`}>
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1} className="flex">
                {list.map((p) => <li key={p.id} className="display flex h-(--u) min-h-16 items-center whitespace-nowrap border-r border-white/20 px-[calc(var(--u)/2)] text-head">{p.title}</li>)}
              </ul>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
