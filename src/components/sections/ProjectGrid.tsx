import { ArrowUpRight } from '@phosphor-icons/react';
import type { Project } from '../../types';
import { displayUrl } from '../../lib/displayUrl';

export default function ProjectGrid({ items }: { items: Project[] }) {
  return (
    <ul className="grid gap-x-6 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((p) => (
        <li key={p.id}>
          <a href={p.link} target="_blank" rel="noopener noreferrer" className="group block">
            <span className="notch block aspect-[16/10] overflow-hidden border border-rule bg-wash [--edge:var(--color-rule)] transition-[--cut] duration-500 ease-(--ease-out) group-hover:[--cut:calc(var(--u)*0.6)]">
              {/* Pointing at a cover scrolls the full page past, like browsing the site. */}
              <img
                src={p.image}
                srcSet={p.srcSet}
                sizes="(min-width: 1280px) 30vw, (min-width: 640px) 46vw, 92vw"
                alt={`${p.title} website`}
                loading="lazy"
                className="size-full object-cover object-top transition-[object-position] duration-[2600ms] ease-(--ease-in-out) group-hover:object-bottom"
              />
            </span>
            <span className="mt-4 flex items-start justify-between gap-4">
              <span>
                <span className="block text-head font-normal tracking-[-0.025em] group-hover:text-ink">{p.title}</span>
                <span className="mt-0.5 block text-soft">{displayUrl(p.link)}</span>
              </span>
              <ArrowUpRight size={24} className="mt-1 shrink-0 text-ink transition-transform duration-300 ease-(--ease-out) group-hover:-translate-y-1 group-hover:translate-x-1" />
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
