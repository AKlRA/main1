import { team } from '../../data';
import Mosaic from '../ui/Mosaic';
import Drafted from '../ui/Drafted';
import Tiles, { type Cell } from '../ui/Tiles';

const WIDE: Cell[] = [[12, 1, 'line'], [11, 2, 12], [12, 7, 3], [18, 2, 'ink'], [18, 6, 9], [19, 5, 'line'], [0, 7, 14], [1, 8, 'line'], [0, 2, 'line'], [11, 6, 'ink']];
const SMALL: Cell[] = [[1, 0, 9], [0, 6, 5], [0, 7, 'ink'], [0, 9, 3], [0, 10, 9]];

export default function Team() {
  return (
    <section className="grid-lines relative overflow-clip pb-(--u)">
      <Tiles cells={WIDE} small={SMALL} />
      <div className="relative grid px-(--gutter) pt-[calc(var(--nav)+var(--u))] lg:min-h-[calc(var(--u)*9)] lg:grid-cols-[1fr_calc(var(--u)*5)] lg:pr-[calc(var(--u)*2)] lg:pt-0">
        <div className="self-center lg:ml-(--u)">
          <Drafted as="h1" text="You talk to the people who build it" className="max-w-[12ch] text-display" />
          <p className="mt-6 max-w-[42ch] text-lead text-soft">There are four of us and no account managers. We all work on design, frontend and backend, so you can ask any of us about any part of your project.</p>
        </div>
        <Mosaic src="/art/woman.webp" alt="Bengali woodcut of a woman holding a peacock" cols={5} rows={7} ratio={960 / 1537} className="mt-10 w-[calc(var(--u)*5)] lg:mt-(--nav) max-lg:ml-auto" />
      </div>
      <ul className="relative mx-(--gutter) mt-(--u) grid border-l border-t border-rule sm:grid-cols-2 lg:grid-cols-4">
        {team.map((m) => (
          <li key={m.id} className="group flex flex-col overflow-hidden border-b border-r border-rule bg-paper">
            {/* Portraits print in ink and develop to full colour under the pointer. */}
            <div className="relative aspect-[4/5] overflow-hidden bg-ink">
              <img src={m.image} alt={m.name} loading="lazy" className="size-full object-cover opacity-90 mix-blend-screen contrast-110 grayscale" />
              <img src={m.image} alt="" aria-hidden loading="lazy" className="absolute inset-0 size-full object-cover transition-[clip-path] duration-700 ease-(--ease-in-out) [clip-path:inset(0_100%_0_0)] group-focus-within:[clip-path:inset(0)] group-hover:[clip-path:inset(0)]" />
            </div>
            <div className="flex flex-1 flex-col p-6">
              <h2 className="keep text-head">{m.name}</h2>
              <p className="mt-1 text-soft">{m.role}</p>
              <p className="mt-6 flex gap-6 text-ink">
                <a href={m.github} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on GitHub`} className="link py-2">GitHub</a>
                <a href={m.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on LinkedIn`} className="link py-2">LinkedIn</a>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
