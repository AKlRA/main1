import { useRef } from 'react';
import { ArrowUp } from '@phosphor-icons/react';
import { gsap, useGSAP } from '../../motion/gsap';
import { CONTACT, openQuote } from '../../data/contact';
import { useScrollApi } from '../../motion/scrollContext';
import { FIGURES } from '../../engrave/figures';
import TransitionLink from '../chrome/TransitionLink';
import Engraving from '../ui/Engraving';
import Rosette from '../ui/Rosette';

const none = () => 0;
const PAGES = [
  { label: 'Work', to: '/work' }, { label: 'Services', to: '/#services' }, { label: 'Process', to: '/#process' }, { label: 'Team', to: '/team' }, { label: 'Pricing', to: '/pricing' },
];

export default function Footer() {
  const root = useRef<HTMLElement>(null);
  const { scrollTo } = useScrollApi();

  // The crab patrols the top edge of the footer.
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const walk = gsap.fromTo('.patrol', { x: () => window.innerWidth * 0.04 }, {
        x: () => window.innerWidth * 0.96 - (root.current?.querySelector<HTMLElement>('.patrol')?.offsetWidth ?? 0),
        duration: 26, ease: 'sine.inOut', repeat: -1, yoyo: true, paused: true,
        scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', toggleActions: 'play pause resume pause', invalidateOnRefresh: true },
      });
      return () => walk.kill();
    });
    return () => mm.revert();
  }, { scope: root });

  return (
    <footer ref={root} id="contact" className="relative pt-40 md:pt-56">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-40 overflow-hidden md:h-56" aria-hidden>
        <div className="patrol absolute bottom-[-3.1rem] left-0 size-56 md:bottom-[-4.4rem] md:size-80">
          <Engraving pose={FIGURES.crabWalk} cell={none} className="size-full" />
        </div>
      </div>
      <div data-surface="ink" className="relative overflow-hidden bg-ink text-white">
        <Rosette inner={0.42} petals={24} strands={14} className="rosette-turn pointer-events-none absolute -right-[18vw] -top-[14vw] w-[62vw] text-white/30 max-md:-right-[50vw] max-md:w-[120vw]" />
        <div className="wrap relative pb-10 pt-20 md:pt-28">
          <h2 className="max-w-[12ch] text-display">Tell us what you want to build</h2>
          <p className="mt-6 max-w-[42ch] text-lead">An engineer reads every request and replies within one working day.</p>
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-5">
            <button type="button" onClick={openQuote} className="btn btn-paper">Get a quote</button>
            <a href={`mailto:${CONTACT.email}`} className="link text-lead">{CONTACT.email}</a>
          </div>

          <div className="mt-24 grid gap-10 border-t border-white/35 pt-8 sm:grid-cols-2 md:mt-32 lg:grid-cols-4">
            <div>
              <p className="font-medium">Axoraa</p>
              <p className="mt-2">{CONTACT.city}</p>
            </div>
            <div className="flex flex-col items-start gap-2">
              <a href={CONTACT.phoneHref} className="link tabular">{CONTACT.phoneDisplay}</a>
              <a href={`https://wa.me/${CONTACT.whatsapp}`} target="_blank" rel="noopener noreferrer" className="link">WhatsApp</a>
            </div>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-2">
              {PAGES.map((p) => <li key={p.to}><TransitionLink to={p.to} className="link">{p.label}</TransitionLink></li>)}
            </ul>
            <div className="flex flex-col items-start gap-2">
              <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer" className="link">LinkedIn</a>
              <a href={CONTACT.github} target="_blank" rel="noopener noreferrer" className="link">GitHub</a>
            </div>
          </div>
          <div className="mt-14 flex flex-wrap items-center justify-between gap-4 text-sm">
            <p>© 2026 Axoraa. Sculpture scans by <a href="https://threedscans.com/" target="_blank" rel="noopener noreferrer" className="link">Three D Scans</a>.</p>
            <button type="button" onClick={() => scrollTo(0)} className="inline-flex min-h-11 items-center gap-2 font-medium">Back to top <ArrowUp size={16} /></button>
          </div>
        </div>
      </div>
    </footer>
  );
}
