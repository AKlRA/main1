import { useMemo, useState } from 'react';
import { projects } from '../data';
import ProjectGrid from '../components/sections/ProjectGrid';
import { useDocumentMetadata } from '../hooks/useDocumentMetadata';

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
    <section className="wrap pb-16 pt-36 md:pt-48">
      <h1 className="max-w-[14ch] text-display">{projects.length} projects you can open and use</h1>
      <div role="group" aria-label="Filter by type" className="mt-12 flex flex-wrap gap-2 md:mt-16">
        {kinds.map((k) => (
          <button key={k} type="button" aria-pressed={k === kind} onClick={() => setKind(k)} className="min-h-11 px-4 text-ink outline outline-tint transition-colors duration-200 hover:bg-wash aria-pressed:bg-ink aria-pressed:text-white aria-pressed:outline-ink">
            {k}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="sr-only">{items.length} projects shown</p>
      <div className="mt-12"><ProjectGrid items={items} /></div>
    </section>
  );
}
