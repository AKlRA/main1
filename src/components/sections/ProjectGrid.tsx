import { useEffect, useRef } from 'react';
import { ArrowUpRight } from '@phosphor-icons/react';
import type { Project } from '../../types';
import { displayUrl } from '../../lib/displayUrl';

/** Joined cells. Every picture opens downwards the first time it comes into view. */
export default function ProjectGrid({ items }: { items: Project[] }) {
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); (e.target as HTMLElement).dataset.shown = 'true'; } }), { rootMargin: '0px 0px -8% 0px' });
    list.current!.querySelectorAll('.shutter').forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [items]);
  return (
    <ul ref={list} className="grid border-l border-t border-current/20 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((p) => (
        <li key={p.id} className="border-b border-r border-current/20">
          <a href={p.link} target="_blank" rel="noopener noreferrer" className="group block -outline-offset-2">
            <span className="shutter block aspect-[16/10] overflow-hidden">
              {/* Pointing at a cover scrolls the full page past, like browsing the site. */}
              <img
                src={p.image}
                srcSet={p.srcSet}
                sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
                alt={`${p.title} website`}
                loading="lazy"
                className="size-full object-cover object-top transition-[object-position] duration-[2600ms] ease-(--ease-in-out) group-hover:object-bottom"
              />
            </span>
            <span className="flex items-stretch justify-between gap-4">
              <span className="min-w-0 px-4 py-4 lg:px-6">
                <span className="display keep block text-head">{p.title}</span>
                <span className="mt-0.5 block text-[0.95rem] opacity-75 [overflow-wrap:anywhere]">{displayUrl(p.link)}</span>
              </span>
              <span className="flex w-24 shrink-0 items-start justify-between bg-ink px-3 py-2.5 leading-tight text-white transition-colors duration-300 group-hover:bg-paper group-hover:text-ink">visit<ArrowUpRight size={18} /></span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
