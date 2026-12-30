import Crawl from '../ui/Crawl';
import Tiles, { type Cell } from '../ui/Tiles';

const SERVICES = [
  { name: 'Websites and web apps', text: 'Custom sites in React and Next.js, built around the one thing your visitors came to do.' },
  { name: 'Mobile apps', text: 'Apps for iOS and Android that feel quick in the hand and share a backend with your website.' },
  { name: 'AI and automation', text: 'Agents that read documents, check invoices, handle intake and keep your databases in step.' },
  { name: 'Internal software and CRMs', text: 'Dashboards and portals with role-based access and the integrations you already rely on.' },
];
const WIDE: Cell[] = [
  [0, 3, 'ink'], [0, 4, 10], [1, 4, 'line'], [1, 5, 1], [2, 5, 17], [0, 6, 8], [0, 7, 15], [3, 6, 2],
  [7, 5, 6], [6, 6, 'line'], [19, 1, 'ink'], [18, 2, 13], [19, 2, 5], [19, 3, 9], [15, 4, 3], [16, 5, 'line'], [17, 5, 16], [18, 6, 'line'], [16, 2, 'line'], [18, 7, 7],
];
const SMALL: Cell[] = [[0, 4, 'ink'], [0, 5, 1], [1, 5, 'line'], [7, 4, 13], [6, 5, 'line'], [7, 6, 5], [0, 7, 9], [1, 7, 'line'], [7, 7, 'ink']];
const scale = (w: number) => w < 1024 ? Math.max(0.27, w * 0.00056) : Math.min(0.66, w * 0.00033);

export default function Services() {
  return (
    <section id="services" className="joints relative overflow-clip lg:min-h-[calc(var(--u)*11.25)]">
      <Tiles cells={WIDE} small={SMALL} />
      <Crawl creature="crab" scale={scale} home={[0.6, 0.38]} walk={[[0.6, 0.38], [0.4, 0.42], [0.72, 0.3]]} className="z-10 max-lg:bottom-auto max-lg:top-[calc(var(--u)*2.4)] max-lg:h-[calc(var(--u)*9)]" />
      <div className="pointer-events-none relative z-20 flex flex-col px-(--gutter) pt-[calc(var(--nav)+var(--u)/2)] lg:min-h-[calc(var(--u)*11.25)] lg:justify-between lg:pb-[calc(var(--u)*0.75)] lg:pt-[calc(var(--u)*1.2)]">
        <h2 className="max-w-[13ch] text-display lg:ml-(--u)">Good software, built by hand</h2>
        <ul className="pointer-events-auto mt-[calc(var(--u)*6.4)] grid max-lg:pb-(--u) sm:grid-cols-2 lg:mt-[calc(var(--u)*3)] lg:grid-cols-4">
          {SERVICES.map((s) => (
            <li key={s.name} className="group relative -ml-px -mt-px flex min-h-[min(calc(var(--u)*3.5),18rem)] flex-col justify-between gap-8 border border-ink/50 bg-paper/85 p-4 transition-colors duration-300 hover:bg-ink hover:text-white lg:p-5">
              <h3 className="max-w-[12ch] text-head leading-[1.15]">{s.name}</h3>
              <p className="text-soft transition-colors duration-300 group-hover:text-white">{s.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
