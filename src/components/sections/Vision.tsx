import { useEffect, useRef, useState } from 'react';
import type { Board } from '../../scenes/draft';
import { openQuote } from '../../data/contact';
import Drafted from '../ui/Drafted';
import { useReducedMotion } from '../../hooks/useMediaQuery';

const TURNS = [1, 2, 4, 6, 8];

const LINES = { small: ['Envision it.', 'We’ll engineer it.'], wide: ['Envision it.', 'We’ll engineer it.'] };

/** "Envision it. We'll engineer it." A drafting board that cleans up whatever is drawn on it. */
export default function Vision() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<Board | null>(null);
  const [turns, setTurns] = useState(6);
  const [count, setCount] = useState(0);
  const [mine, setMine] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    let live = true;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import('../../scenes/draft').then(({ board }) => {
        if (live && canvas.current) handle.current = board(canvas.current, { reduced, onUser: () => setMine(true), onTurns: setTurns, onCount: setCount });
      }).catch(() => {});
    }, { rootMargin: '30% 0px' });
    io.observe(canvas.current!);
    return () => { live = false; io.disconnect(); handle.current?.dispose(); handle.current = null; };
  }, [reduced]);

  const repeat = () => { const n = TURNS[(TURNS.indexOf(turns) + 1) % TURNS.length]; setTurns(n); handle.current?.turns(n); };
  const tool = 'group flex min-h-16 flex-col justify-between gap-1 border-ink/25 p-3 text-left transition-colors duration-300 enabled:hover:bg-ink enabled:hover:text-white disabled:text-[#66756b] lg:min-h-20 lg:p-4';

  return (
    <section id="vision" className="grid-lines relative overflow-clip px-(--gutter) py-[calc(var(--u)*1.5)]">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5 lg:mx-(--u) lg:flex-nowrap">
        <Drafted text="Envision it. We’ll engineer it." breaks={LINES} className="w-full max-w-[13ch] shrink-0 text-display" />
        <p className="max-w-[40ch] text-soft">{mine ? 'Keep going. Each new line gets tidied up and repeated around the middle.' : 'Draw something rough on the board and watch it get tidied up. That’s more or less our job.'}</p>
      </div>
      <div className="mt-[calc(var(--u)*0.6)] overflow-hidden border border-ink/40 bg-paper lg:mx-(--u)">
        <div className="grid grid-cols-3 divide-x divide-ink/25 border-b border-ink/40">
          <button type="button" onClick={repeat} className={tool}><span className="text-sm">Repeat</span><span className="tabular text-ink group-hover:text-white">{turns === 1 ? 'Once' : `${turns} times`}</span></button>
          <button type="button" disabled={!mine || !count} onClick={() => handle.current?.undo()} className={tool}><span className="text-sm">Last line</span><span>Undo</span></button>
          <button type="button" disabled={!count} onClick={() => handle.current?.clear()} className={tool}><span className="text-sm">Board</span><span>Clear</span></button>
        </div>
        <div className="relative">
          <canvas ref={canvas} role="img" aria-label="Drawing board. Draw with a mouse, pen or finger." className="block h-[clamp(20rem,calc(var(--u)*9),44rem)] w-full cursor-crosshair touch-none lg:h-[clamp(24rem,68svh,calc(var(--u)*9))]" />
          {mine && !count && <p className="pointer-events-none absolute inset-x-0 top-[60%] text-center text-soft">Draw anything here</p>}
        </div>
      </div>
      <div className="flex lg:mx-(--u)">
        <button type="button" onClick={openQuote} className="btn">Tell us your idea</button>
      </div>
    </section>
  );
}
