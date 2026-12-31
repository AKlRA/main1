import { useState } from 'react';
import Crawl from '../ui/Crawl';
import Drafted from '../ui/Drafted';
import Tiles, { type Cell } from '../ui/Tiles';

const SERVICES = [
  { name: 'Websites and web apps', text: 'Designed and coded from scratch in React and Next.js. We don’t use templates.' },
  { name: 'Mobile apps', text: 'For iPhone and Android. If you already have a website, the app can share its accounts and data.' },
  { name: 'AI and automation', text: 'Tools that read documents, check invoices and answer enquiries, so your team doesn’t have to do it all by hand.' },
  { name: 'Internal software and CRMs', text: 'Dashboards and portals for your team. People see only what they need to, and it connects to the tools you already use.' },
];
const WIDE: Cell[] = [
  [0, 3, 'ink'], [0, 4, 10], [1, 5, 1], [2, 5, 17], [0, 6, 8], [0, 7, 15], [3, 6, 2],
  [7, 5, 6], [6, 6, 'line'], [19, 1, 'ink'], [18, 2, 13], [19, 2, 5], [19, 3, 9], [15, 4, 3], [16, 5, 'line'], [17, 5, 16], [18, 6, 'line'], [16, 2, 'line'], [18, 7, 7],
];
const SMALL: Cell[] = [[0, 5, 'ink'], [0, 7, 1], [1, 5, 'line'], [-1, 4, 13], [-2, 3, 'line'], [-1, 5, 5], [0, 8, 9], [1, 8, 'line'], [-1, 7, 'ink']];
const scale = (w: number) => w < 1024 ? Math.max(0.2, w * 0.00044) : Math.min(0.5, w * 0.00025);

export default function Services() {
  const [fixed, setFixed] = useState(0);
  return (
    <section id="services" className="grid-lines relative overflow-clip lg:min-h-[calc(var(--u)*11.25)]">
      <Tiles cells={WIDE} small={SMALL} />
      <Crawl creature="bug" onFix={() => setFixed((n) => n + 1)} scale={scale} home={[0.62, 0.42]} walk={[[0.62, 0.42], [0.5, 0.5], [0.76, 0.36], [0.58, 0.34]]} className="z-10 max-lg:bottom-auto max-lg:top-[calc(var(--u)*4)] max-lg:h-[calc(var(--u)*5)]" />
      <div className="pointer-events-none relative z-20 flex flex-col px-(--gutter) pt-[calc(var(--nav)+var(--u)/2)] lg:min-h-[calc(var(--u)*11.25)] lg:justify-between lg:pb-[calc(var(--u)*0.75)] lg:pt-[calc(var(--u)*1.2)]">
        <div className="lg:ml-(--u)">
          <Drafted text="We catch the bugs before your customers do" className="max-w-[13ch] text-display" />
          <p aria-live="polite" className="tabular mt-4 text-soft">{fixed ? `${fixed} ${fixed === 1 ? 'bug' : 'bugs'} fixed. It’ll be back.` : 'Tap the bug to fix it.'}</p>
        </div>
        <ul className="pointer-events-auto mt-[calc(var(--u)*5)] grid border-l border-t border-rule max-lg:mb-(--u) sm:grid-cols-2 lg:mt-[calc(var(--u)*3)] lg:grid-cols-4">
          {SERVICES.map((s) => (
            <li key={s.name} className="group flex flex-col justify-between gap-4 sm:min-h-[min(calc(var(--u)*3.5),18rem)] sm:gap-8 border-b border-r border-rule bg-paper p-4 transition-colors duration-300 hover:bg-ink hover:text-white lg:px-6 lg:py-7">
              <h3 className="text-head sm:max-w-[12ch]">{s.name.startsWith('AI') ? <><span className="keep">AI</span>{s.name.slice(2)}</> : s.name.replace('CRMs', '')}{s.name.endsWith('CRMs') && <span className="keep">CRMs</span>}</h3>
              <p className="text-soft transition-colors duration-300 group-hover:text-white">{s.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
