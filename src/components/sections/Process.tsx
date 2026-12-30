import { useEffect, useRef } from 'react';
import { processSteps } from '../../data';
import Tiles, { type Cell } from '../ui/Tiles';

const N = 5;
const WIDE: Cell[] = [[-2, 1, 12], [-3, 0, 'line'], [-1, 2, 'ink'], [-4, 1, 'line'], [-5, 2, 4]];
const SMALL: Cell[] = [[7, 0, 12], [6, 0, 'line']];

/** Each stage arrives covered by the stage before it, and is uncovered tile by tile. */
function Stage({ i }: { i: number }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!;
    const tiles = Array.from(el.querySelectorAll<HTMLElement>('i'));
    if (!tiles.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { tiles.forEach((t) => t.remove()); return; }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      tiles.forEach((t, k) => t.animate([{ transform: 'none' }, { transform: 'perspective(500px) rotateY(90deg)' }], { duration: 460, delay: 350 + i * 420 + (((k * 11) % 25) * 34), easing: 'cubic-bezier(.77,0,.175,1)', fill: 'forwards' }));
    }, { threshold: 0.45 });
    io.observe(el);
    return () => io.disconnect();
  }, [i]);
  return (
    <div ref={box} aria-hidden className={`relative aspect-square overflow-hidden ${i === 3 ? 'bg-ink' : ''}`}>
      <img src={`/art/stage${i + 1}.webp`} alt="" loading="lazy" className="absolute inset-0 size-full" />
      <div className="absolute inset-0 grid grid-cols-5 grid-rows-5">
        {i > 0 && Array.from({ length: N * N }, (_, k) => (
          <i key={k} className="bg-paper bg-size-[500%_500%]" style={{ backgroundImage: `url(/art/stage${i}.webp)`, backgroundPosition: `${(k % N) * 25}% ${Math.floor(k / N) * 25}%` }} />
        ))}
      </div>
    </div>
  );
}

export default function Process() {
  return (
    <section id="process" className="joints relative px-(--gutter) py-[calc(var(--u)*1.5)] max-lg:pt-[calc(var(--nav)+var(--u)/2)]">
      <Tiles cells={WIDE} small={SMALL} />
      <h2 className="relative max-w-[14ch] text-display lg:ml-(--u)">Every project goes through four stages</h2>
      <ol className="relative mt-(--u) grid sm:grid-cols-2 lg:grid-cols-4">
        {processSteps.map((s, i) => (
          <li key={s.id} className="-ml-px -mt-px border border-ink/50 bg-paper">
            <Stage i={i} />
            <div className="border-t border-ink/50 p-4 lg:p-5">
              <h3 className="flex justify-between text-head">{s.title}<span className="tabular text-ink">{i + 1}</span></h3>
              <p className="mt-3 text-soft">{s.desc}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
