import { useEffect, useRef } from 'react';
import { processSteps } from '../../data';
import { webglAvailable } from '../../lib/webgl';

/** The same sculpture at four stages of being made, one for each stage of a project. */
export default function Process() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const frames = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    let live = true;
    let dispose: (() => void) | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      if (!webglAvailable()) return;
      import('../../scenes/BuildStages')
        .then(({ buildStages }) => (live && canvas.current ? buildStages(canvas.current, frames.current.filter((f): f is HTMLDivElement => !!f)) : undefined))
        .then((d) => { if (live) dispose = d; else d?.(); })
        .catch(() => {});
    }, { rootMargin: '60% 0px' });
    io.observe(root.current!);
    return () => { live = false; io.disconnect(); dispose?.(); };
  }, []);

  return (
    <section ref={root} id="process" className="wrap py-28 md:py-40">
      <h2 className="max-w-[16ch] text-title">Every project goes through four stages</h2>
      <div className="relative mt-14 md:mt-20">
        <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 z-10 size-full" />
        <ol className="grid border-l border-t border-rule sm:grid-cols-2 lg:grid-cols-4">
          {processSteps.map((s, i) => (
            <li key={s.id} className="border-b border-r border-rule">
              <div ref={(n) => { frames.current[i] = n; }} className={`aspect-[4/5] max-sm:aspect-square ${i === 3 ? 'bg-ink' : ''}`} />
              <div className="border-t border-rule p-5 lg:p-6">
                <h3 className="text-head"><span className="tabular mr-3 text-ink">{i + 1}</span>{s.title}</h3>
                <p className="mt-3 text-soft">{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
