import { useMemo, useState } from 'react';
import { projects } from '../data';
import Crawl from '../components/ui/Crawl';
import Tiles, { type Cell } from '../components/ui/Tiles';
import ProjectGrid from '../components/sections/ProjectGrid';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

const WIDE: Cell[] = [[9, 1, 'line'], [10, 2, 1], [18, 1, 'ink'], [19, 2, 13], [17, 2, 'line'], [18, 5, 9], [19, 6, 'line'], [12, 6, 17], [11, 5, 'line'], [0, 3, 5], [0, 5, 'ink']];
const SMALL: Cell[] = [[7, 2, 13], [6, 3, 'line'], [0, 6, 5], [1, 7, 'line'], [7, 7, 'ink']];
const scale = (w: number) => Math.min(0.72, Math.max(0.3, w * 0.0004));
const ALL = 'All work';

export default function WorkPage() {
  useDocumentMetadata({
    title: 'Work | Axoraa',
    description: 'Websites, medical systems, internal software and portals designed and built by Axoraa in Bengaluru.',
    canonical: 'https://axoraa.tech/work',
  });
  const [kind, setKind] = useState(ALL);
  const kinds = useMemo(() => [ALL, ...new Set(projects.map((p) => p.category))], []);
  const items = kind === ALL ? projects : projects.filter((p) => p.category === kind);
  return (
    <section className="joints relative overflow-clip pb-(--u)">
      <Tiles cells={WIDE} small={SMALL} />
      <div className="relative h-[calc(var(--u)*7.5)] max-lg:h-[calc(var(--u)*9)]">
        <Crawl creature="beetle" scale={scale} home={[0.72, 0.6]} walk={[[0.74, 0.55], [0.55, 0.7], [0.85, 0.7]]} />
        <h1 className="absolute left-(--gutter) top-[calc(var(--nav)+var(--u))] max-w-[12ch] text-display lg:ml-(--u)">{projects.length} projects you can open and use</h1>
      </div>
      <div role="group" aria-label="Filter by type" className="relative mx-(--gutter) flex flex-wrap gap-1.5">
        {kinds.map((k) => (
          <button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)} className="min-h-12 rounded-[0_1.1rem] border even:rounded-[1.1rem_0] border-ink/50 bg-paper px-4 text-ink transition-colors duration-200 hover:bg-wash aria-pressed:bg-ink aria-pressed:text-white">
            {k}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="sr-only">{items.length} projects shown</p>
      <div className="relative mx-(--gutter) mt-10"><ProjectGrid items={items} /></div>
    </section>
  );
}
