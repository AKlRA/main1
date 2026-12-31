import { useMemo, useState } from 'react';
import { projects } from '../data';
import Crawl from '../components/ui/Crawl';
import Drafted from '../components/ui/Drafted';
import Tiles, { type Cell } from '../components/ui/Tiles';
import ProjectGrid from '../components/sections/ProjectGrid';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

const WIDE: Cell[] = [[1, 0, 7], [9, 1, 'line'], [10, 2, 1], [18, 1, 'ink'], [19, 2, 13], [17, 2, 'line'], [18, 5, 9], [19, 6, 'line'], [12, 6, 17], [11, 5, 'line'], [0, 3, 5], [0, 5, 'ink']];
const SMALL: Cell[] = [[5, 2, 13], [4, 3, 'ink'], [0, 5, 5], [0, 6, 'ink'], [5, 7, 3], [1, 0, 9]];
const scale = (w: number) => Math.min(0.72, Math.max(0.3, w * 0.0004));
const ALL = 'All work';

export default function WorkPage() {
  useDocumentMetadata({
    title: 'Work | Axoraa',
    description: 'Websites, medical systems, internal software and portals we have designed and built, with links to each one.',
    canonical: 'https://axoraa.tech/work',
  });
  const [kind, setKind] = useState(ALL);
  const kinds = useMemo(() => [ALL, ...new Set(projects.map((p) => p.category))], []);
  const items = kind === ALL ? projects : projects.filter((p) => p.category === kind);
  return (
    <section data-surface="night" className="grid-lines relative overflow-clip bg-night pb-(--u) text-white">
      <Tiles cells={WIDE} small={SMALL} wait={500} />
      <div className="relative h-[calc(var(--u)*7)] max-lg:h-[calc(var(--u)*8)] max-sm:h-[calc(var(--u)*9)]">
        <Crawl creature="beetle" scale={scale} home={[0.72, 0.6]} walk={[[0.74, 0.55], [0.55, 0.7], [0.85, 0.7]]} />
        <Drafted as="h1" text={`${projects.length} projects you can visit`} className="absolute! left-[calc(var(--u)/2)] top-[calc(var(--nav)+var(--u))] w-[11ch] text-display lg:left-(--u)" />
      </div>
      <div role="group" aria-label="Filter by type" className="relative flex overflow-x-auto border-y border-white/20 [scrollbar-width:none]">
        {kinds.map((k) => (
          <button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)} className="flex h-[max(var(--u),4rem)] max-h-20 shrink-0 items-start gap-2.5 border-r border-white/20 bg-night py-2.5 pl-3 pr-6 leading-tight -outline-offset-4 transition-colors duration-200 hover:bg-white/10 aria-pressed:bg-paper aria-pressed:text-ink aria-pressed:[--focus:var(--color-ink)]">
            <span aria-hidden className="mt-1.5 size-1.5 bg-current" />{k.toLowerCase().replace('crm', 'CRM')}<span className="note mt-1 opacity-70">{k === ALL ? projects.length : projects.filter((p) => p.category === k).length}</span>
          </button>
        ))}
      </div>
      <p aria-live="polite" className="sr-only">{items.length} projects shown</p>
      <div className="relative bg-night"><ProjectGrid items={items} /></div>
    </section>
  );
}
