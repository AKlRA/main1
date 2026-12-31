import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { processSteps, projects } from '../../data';
import { openQuote } from '../../data/contact';
import type { Blueprint } from '../../art/blueprint';
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery';
import Drafted from '../ui/Drafted';
import Tiles, { type Cell } from '../ui/Tiles';

const WIDE: Cell[] = [[19, 0, 12], [18, 1, 'line'], [0, 9, 4], [0, 10, 'ink'], [0, 11, 'line']];
const SMALL: Cell[] = [[-1, 0, 12], [-2, 1, 'line']];
/** Seconds each stage is shown for until someone takes over. */
const DWELL = 5.2;

interface Size { row: number; list: number; names: number[] }

/** The line from the picked stage to everything that happens in it. All in px, measured from the list. */
function Branches({ active, size, parts }: { active: number; size: Size; parts: string[] }) {
  const total = size.row * processSteps.length;
  const from = size.names[active] + 26, y = (active + 0.5) * size.row;
  const gap = Math.min(size.row * 0.62, total / parts.length);
  const top = Math.max(gap / 2, Math.min(total - (parts.length - 0.5) * gap, y - ((parts.length - 1) / 2) * gap));
  const trunk = size.list + 26, leaf = trunk + 54;
  return (
    <div key={active} aria-hidden className="pointer-events-none absolute left-0 top-0 max-lg:hidden">
      <svg width={leaf + 10} height={total} className="branches overflow-visible text-ink" fill="none" stroke="currentColor">
        <path pathLength={1} d={`M${from} ${y}H${trunk}`} />
        <rect x={from - 3} y={y - 3} width={6} height={6} fill="currentColor" stroke="none" />
        {parts.map((p, i) => <path key={p} pathLength={1} d={`M${trunk} ${y}V${top + i * gap}H${leaf}`} style={{ animationDelay: `${0.24 + Math.abs(top + i * gap - y) / total * 0.3}s` }} />)}
      </svg>
      <ul className="branch-names text-ink">
        {parts.map((p, i) => <li key={p} className="absolute flex items-center gap-2.5 whitespace-nowrap" style={{ left: leaf, top: top + i * gap, animationDelay: `${0.5 + i * 0.07}s` }}><span className="size-1.5 bg-ink" />{p}</li>)}
      </ul>
    </div>
  );
}

export default function Process() {
  const [active, setActive] = useState(0);
  const [size, setSize] = useState<Size | null>(null);
  const [playing, setPlaying] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const list = useRef<HTMLOListElement>(null);
  const root = useRef<HTMLElement>(null);
  const drawing = useRef<Blueprint | null>(null);
  const taken = useRef(false);
  const now = useRef(0);
  const reduced = useReducedMotion();
  const wide = useMediaQuery('(min-width: 1024px)');

  const pick = useCallback((i: number, byHand: boolean) => {
    if (byHand) { taken.current = true; setPlaying(false); }
    now.current = i;
    setActive(i);
    drawing.current?.show(i);
  }, []);

  useEffect(() => {
    let live = true;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import('../../art/blueprint').then(({ blueprint }) => { if (live && canvas.current) drawing.current = blueprint(canvas.current, now.current, reduced); }).catch(() => {});
    }, { rootMargin: '60% 0px' });
    io.observe(canvas.current!);
    return () => { live = false; io.disconnect(); drawing.current?.dispose(); drawing.current = null; };
  }, [reduced]);

  useEffect(() => {
    const el = list.current!;
    const read = () => setSize({ row: (el.children[0] as HTMLElement).offsetHeight, list: el.offsetWidth, names: Array.from(el.querySelectorAll<HTMLElement>('[data-name]')).map((n) => n.offsetLeft + n.offsetWidth) });
    const ro = new ResizeObserver(read);
    ro.observe(el);
    void document.fonts.ready.then(read);
    return () => ro.disconnect();
  }, []);

  // On a phone the drawing stays put and the page picks the stage: whichever has reached the middle of what is left of the screen.
  useEffect(() => {
    if (wide) return;
    const rows = Array.from(list.current!.children);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) pick(rows.indexOf(e.target), false); }), { rootMargin: '-66% 0px -33% 0px' });
    rows.forEach((r) => io.observe(r));
    return () => io.disconnect();
  }, [wide, pick]);

  // On a wide screen it turns its own pages while it is in view, until someone picks a stage.
  useEffect(() => {
    if (reduced || !wide) return;
    const io = new IntersectionObserver(([e]) => setPlaying(e.isIntersecting && !taken.current), { threshold: 0.35 });
    io.observe(root.current!);
    return () => { io.disconnect(); setPlaying(false); };
  }, [reduced, wide]);
  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(() => pick((active + 1) % processSteps.length, false), DWELL * 1000);
    return () => window.clearTimeout(id);
  }, [playing, active, pick]);

  const step = processSteps[active];
  const seen = projects.find((p) => p.id === step.seen)!;
  const more = (
    <>
      <p className="max-w-[44ch] text-soft">{step.desc}</p>
      <a href={seen.link} target="_blank" rel="noopener noreferrer" className="group mt-6 inline-flex items-center gap-4">
        <img src={seen.cover} alt="" loading="lazy" className="h-14 w-22 border border-rule object-cover object-top" />
        <span>See it in <span className="text-ink">{seen.title}</span></span>
        <ArrowRight size={18} className="text-ink transition-transform duration-300 ease-(--ease-out) group-hover:translate-x-1" />
      </a>
    </>
  );

  return (
    <section ref={root} id="process" className="grid-lines relative overflow-clip px-(--gutter) py-[calc(var(--u)*1.5)] max-lg:pt-[calc(var(--nav)+var(--u)/2)]">
      <Tiles cells={WIDE} small={SMALL} />
      <Drafted text="What working with us looks like" className="max-w-[15ch] text-display lg:ml-(--u)" />
      <div className="relative lg:ml-(--u) lg:mt-(--u) lg:grid lg:min-h-[calc(var(--u)*8.4)] lg:grid-cols-[calc(var(--u)*9)_1fr]">
        <div className="pointer-events-none max-lg:sticky max-lg:top-0 max-lg:z-10 max-lg:-mx-(--gutter) max-lg:border-b max-lg:border-text/25 max-lg:bg-paper max-lg:px-(--gutter) max-lg:pt-(--nav) lg:absolute lg:-right-(--gutter) lg:-top-(--u) lg:h-[calc(var(--u)*9.6)] lg:w-[calc(var(--u)*9.8)]">
          <canvas ref={canvas} role="img" aria-label={`Line drawing for the ${step.title.toLowerCase()} stage`} className="h-[min(38svh,calc(var(--u)*6))] w-full lg:h-full" />
        </div>
        <div className="relative">
          <div className="relative">
            <ol ref={list} className="relative lg:border-t lg:border-text/25 lg:w-[calc(var(--u)*5)]">
              {processSteps.map((s, i) => {
                const on = i === active;
                return (
                  <li key={s.id} className="relative border-b border-text/25 max-lg:last:border-b">
                    <h3>
                      <button type="button" aria-current={on ? 'step' : undefined} onClick={(e) => { if (wide) pick(i, true); else window.scrollTo({ top: e.currentTarget.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.62 }); }} onPointerEnter={(e) => { if (e.pointerType === 'mouse' && now.current !== i) pick(i, true); }} className={`flex h-[clamp(4rem,calc(var(--u)*0.98),6.4rem)] w-full items-center gap-5 text-left transition-colors duration-500 ease-(--ease-out) ${on ? 'text-text' : 'text-[#66756b] hover:text-text'}`}>
                        <span className="tabular w-4 text-sm">{i + 1}</span>
                        <span data-name className="relative px-2 text-title leading-none">
                          {s.title}
                          <span aria-hidden className={`pick absolute -inset-y-2 inset-x-0 border border-ink transition-[opacity,scale] duration-500 ease-(--ease-out) ${on ? '' : 'scale-x-110 opacity-0'}`}><i /><i /><i /><i /></span>
                        </span>
                      </button>
                    </h3>
                    {on && playing && <span key={active} aria-hidden className="dwell absolute -bottom-px left-0 h-0.5 w-full origin-left bg-ink" style={{ animationDuration: `${DWELL}s` }} />}
                    <div className="lg:hidden">
                      <div>
                        <ul className={`tree relative ml-11 text-ink ${on ? 'tree-on' : ''}`}>
                          {s.parts.map((p, k) => <li key={p} className="relative py-1.5 pl-9" style={{ transitionDelay: on ? `${0.25 + k * 0.07}s` : '0s' }}>{p}</li>)}
                        </ul>
                        <div className="pb-8 pt-6">
                          <p className="text-soft">{s.desc}</p>
                          <a href={projects.find((p) => p.id === s.seen)!.link} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-2">See it in <span className="text-ink">{projects.find((p) => p.id === s.seen)!.title}</span><ArrowRight size={18} className="text-ink" /></a>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
            {size && <Branches key={active} active={active} size={size} parts={step.parts} />}
          </div>
          <div className="mt-[calc(var(--u)*0.7)] flex items-end justify-between gap-8 max-lg:hidden">
            <div key={active} className="stage-text min-h-44">{more}</div>
            <button type="button" onClick={openQuote} className="btn btn-night shrink-0">Start a project</button>
          </div>
          <button type="button" onClick={openQuote} className="btn btn-night mt-8 lg:hidden">Start a project</button>
        </div>
      </div>
    </section>
  );
}
