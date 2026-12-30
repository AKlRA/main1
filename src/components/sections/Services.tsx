import { useCallback, useRef, useState } from 'react';
import { useScrollProgress } from '../../motion/useScrollProgress';
import { useScrollApi } from '../../motion/scrollContext';
import { FIGURES } from '../../engrave/figures';
import Engraving from '../ui/Engraving';

const SERVICES = [
  {
    name: 'Websites and web apps',
    text: 'Custom sites in React and Next.js, built around the one thing your visitors came to do.',
    pose: FIGURES.shell,
    note: 'Spider conch. Builds a home that fits exactly.',
  },
  {
    name: 'Mobile apps',
    text: 'Apps for iOS and Android that feel quick in the hand and share a backend with your website.',
    pose: FIGURES.crab,
    note: 'Fiddler crab. Small, fast, and does most things one-handed.',
  },
  {
    name: 'AI and automation',
    text: 'Agents that read documents, check invoices, handle customer intake and keep your databases in step.',
    pose: FIGURES.octopus,
    note: 'Octopus. Eight arms, each getting on with its own job.',
  },
  {
    name: 'Internal software and CRMs',
    text: 'Dashboards and portals with role-based access, workflow automation and the integrations you already rely on.',
    pose: FIGURES.eagle,
    note: 'Eagle. Sees the whole operation at once.',
  },
];
const cell = (w: number, h: number) => Math.min(w, h) / (w < 600 ? 6 : 8);

export default function Services() {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const { scrollTo } = useScrollApi();
  const onProgress = useCallback((p: number) => setActive(Math.min(SERVICES.length - 1, Math.floor(p * SERVICES.length))), []);
  useScrollProgress(root, onProgress);

  const pick = (i: number) => {
    const el = root.current!;
    scrollTo(el.offsetTop + (el.offsetHeight - window.innerHeight) * ((i + 0.5) / SERVICES.length));
  };

  return (
    <section ref={root} id="services" className="relative h-[340vh]">
      <div className="sticky top-0 flex h-[100svh] flex-col-reverse overflow-hidden lg:flex-row lg:items-stretch">
        <div className="wrap flex flex-col justify-center pb-8 lg:mx-0 lg:w-1/2 lg:pb-0 lg:pr-0">
          <h2 className="text-title max-lg:mb-3 lg:mb-12">What we build</h2>
          <ul className="border-t border-rule">
            {SERVICES.map((s, i) => {
              const on = i === active;
              return (
                <li key={s.name} className="border-b border-rule">
                  <h3>
                    <button type="button" aria-expanded={on} aria-controls={`service-${i}`} onClick={() => pick(i)} className={`w-full py-3 text-left text-[clamp(1.25rem,2.3vw,2.2rem)] leading-tight tracking-[-0.03em] transition-colors duration-300 lg:py-5 ${on ? 'text-ink' : 'text-soft hover:text-text'}`}>
                      {s.name}
                    </button>
                  </h3>
                  <div id={`service-${i}`} inert={!on} className={`grid transition-[grid-template-rows,opacity] duration-500 ease-(--ease-out) ${on ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                    <div className="overflow-hidden"><p className="max-w-[48ch] pb-4 text-soft lg:pb-7 lg:text-lead">{s.text}</p></div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="relative min-h-0 flex-1 max-lg:mt-(--nav)">
          <Engraving pose={SERVICES[active].pose} cell={cell} className="absolute inset-0 size-full" />
          <p aria-live="polite" className="absolute bottom-[5svh] right-(--gutter) bg-white px-3 py-1 text-soft max-lg:hidden">{SERVICES[active].note}</p>
        </div>
      </div>
    </section>
  );
}
