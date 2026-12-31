import { useEffect, useRef, useState } from 'react';
import type { Board, Readout } from '../../scenes/draft';
import { openQuote } from '../../data/contact';
import Drafted from '../ui/Drafted';
import { useReducedMotion } from '../../hooks/useMediaQuery';

const TURNS = [1, 2, 4, 6, 8];
const BLANK: Readout = { input: 'Waiting for a line', output: 'Nothing yet', angles: 'None', radius: 'None', ms: '0.0 ms' };

const LINES = { small: ['Envision it.', 'We’ll engineer it.'], wide: ['Envision it.', 'We’ll engineer it.'] };

/** "Envision it. We'll engineer it." A drafting board that cleans up whatever is drawn on it. */
export default function Vision() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<Board | null>(null);
  const [turns, setTurns] = useState(6);
  const [read, setRead] = useState(BLANK);
  const [count, setCount] = useState(0);
  const [mine, setMine] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    let live = true;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import('../../scenes/draft').then(({ board }) => {
        if (live && canvas.current) handle.current = board(canvas.current, { reduced, onShape: setRead, onUser: () => { setMine(true); setRead(BLANK); }, onTurns: setTurns, onCount: setCount });
      }).catch(() => {});
    }, { rootMargin: '30% 0px' });
    io.observe(canvas.current!);
    return () => { live = false; io.disconnect(); handle.current?.dispose(); handle.current = null; };
  }, [reduced]);

  const repeat = () => { const n = TURNS[(TURNS.indexOf(turns) + 1) % TURNS.length]; setTurns(n); handle.current?.turns(n); };
  const save = () => {
    const svg = handle.current?.svg();
    if (!svg) return;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'my-mark.svg'; a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const tool = 'group flex min-h-16 flex-col justify-between gap-1 border-ink/25 p-3 text-left transition-colors duration-300 enabled:hover:bg-ink enabled:hover:text-white disabled:text-[#66756b] lg:min-h-20 lg:p-4';
  const cells: [string, string][] = [['You drew', read.input], ['We made', read.output], ['Angles', read.angles], ['Radius', read.radius], ['Engineered in', read.ms]];

  return (
    <section id="vision" className="grid-lines relative overflow-clip px-(--gutter) py-[calc(var(--u)*1.5)]">
      <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5 lg:mx-(--u) lg:flex-nowrap">
        <Drafted text="Envision it. We’ll engineer it." breaks={LINES} className="w-full max-w-[13ch] shrink-0 text-display" />
        <p className="max-w-[40ch] text-soft">{mine ? 'Keep going. Every line you add is cleaned up and repeated around the middle.' : 'Draw a shape on the board. It comes back as clean geometry, the way a rough idea comes back from us as a working product.'}</p>
      </div>
      <div className="mt-[calc(var(--u)*0.6)] overflow-hidden border border-ink/40 bg-paper lg:mx-(--u)">
        <div className="grid grid-cols-2 divide-x divide-ink/25 border-b border-ink/40 sm:grid-cols-4">
          <button type="button" onClick={repeat} className={tool}><span className="text-sm">Repeat</span><span className="tabular text-ink group-hover:text-white">{turns === 1 ? 'Once' : `${turns} times around`}</span></button>
          <button type="button" disabled={!mine || !count} onClick={() => handle.current?.undo()} className={tool}><span className="text-sm">Last line</span><span>Undo</span></button>
          <button type="button" disabled={!count} onClick={() => { handle.current?.clear(); setRead(BLANK); }} className={`${tool} max-sm:border-t`}><span className="text-sm">Board</span><span>Clear</span></button>
          <button type="button" disabled={!count} onClick={save} className={`${tool} max-sm:border-t`}><span className="text-sm">Your mark</span><span>Save as SVG</span></button>
        </div>
        <div className="relative">
          <canvas ref={canvas} role="img" aria-label="Drafting board. Draw with a mouse, pen or finger." className="block h-[clamp(20rem,calc(var(--u)*9),44rem)] w-full cursor-crosshair touch-none lg:h-[clamp(24rem,68svh,calc(var(--u)*9))]" />
          {mine && !count && <p className="pointer-events-none absolute inset-x-0 top-[60%] text-center text-soft">Draw anything here</p>}
        </div>
        <dl className="tabular grid grid-cols-2 border-t border-ink/40 sm:grid-cols-5 sm:divide-x sm:divide-ink/25">
          {cells.map(([k, v], i) => <div key={k} className={`flex min-h-16 flex-col justify-between gap-1 p-3 lg:min-h-20 lg:p-4 ${i === 0 ? 'max-sm:col-span-2' : 'max-sm:border-t max-sm:border-ink/25'} ${i % 2 === 1 ? 'max-sm:border-r' : ''}`}><dt className="text-sm text-soft">{k}</dt><dd>{v}</dd></div>)}
        </dl>
      </div>
      <div className="flex lg:mx-(--u)">
        <button type="button" onClick={openQuote} className="btn">Get it built</button>
      </div>
    </section>
  );
}
