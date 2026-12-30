import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight } from '@phosphor-icons/react';
import { useScrollApi } from '../../motion/scrollContext';
import { CONTACT, openQuote } from '../../data/contact';
import { projects } from '../../data';
import TransitionLink from '../chrome/TransitionLink';
import Mark from '../ui/Mark';
import Dim from '../ui/Dim';

const LINKS = [
  { label: 'Home', to: '/' }, { label: 'Work', to: '/work' }, { label: 'Services', to: '/#services' }, { label: 'Process', to: '/#process' }, { label: 'Team', to: '/team' }, { label: 'Pricing', to: '/pricing' },
];
const FILM = [1, 6, 8, 2, 21, 3, 12].map((id) => projects.find((p) => p.id === id)!);

export default function Navbar() {
  const { pathname } = useLocation();
  // The menu belongs to the route it was opened on, so any navigation closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const close = () => setOpenOn(null);
  const { lock, unlock } = useScrollApi();
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    lock();
    const back = toggle.current;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenOn(null);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); unlock(); back?.focus({ preventScroll: true }); };
  }, [open, lock, unlock]);

  return (
    <>
      <header className="pointer-events-none fixed inset-x-0 top-0 flex items-start justify-between" style={{ zIndex: 'calc(var(--z-menu) + 1)' }}>
        <TransitionLink to="/" onClick={close} aria-label="Axoraa, home" className="pointer-events-auto grid size-(--nav) place-items-center notch notch-right bg-ink [--edge:transparent] [--focus:#fff] text-white outline-offset-[-6px] transition-colors duration-300 hover:bg-night">
          <Mark className="size-[46%]" />
        </TransitionLink>
        <nav aria-label="Primary" className="pointer-events-auto flex">
          <button ref={toggle} type="button" onClick={() => setOpenOn(open ? null : pathname)} aria-expanded={open} aria-controls="menu" className="btn btn-night notch-left h-(--nav) min-h-0 min-w-28 outline-offset-[-6px] lg:min-w-[calc(var(--u)*2)]">
            {open ? 'Close' : 'Menu'}
          </button>
          <button type="button" onClick={() => { close(); openQuote(); }} className="btn btn-line notch-left h-(--nav) min-h-0 min-w-28 outline-offset-[-6px] lg:min-w-[calc(var(--u)*2)]">Get a quote</button>
        </nav>
      </header>

      <div
        id="menu"
        data-surface="ink"
        data-lenis-prevent
        inert={!open}
        className={`fixed inset-0 overflow-y-auto bg-night text-white transition-[clip-path,visibility] duration-600 ease-(--ease-in-out) ${open ? 'visible [clip-path:inset(0)]' : 'invisible [clip-path:inset(0_0_100%_0)]'}`}
        style={{ zIndex: 'var(--z-menu)', backgroundImage: 'radial-gradient(circle, rgb(255 255 255 / .22) 1px, transparent 1.6px)', backgroundSize: 'var(--u) var(--u)' }}
      >
        <div className="flex min-h-full flex-col justify-between gap-10 px-(--gutter) pb-8 pt-[calc(var(--nav)+var(--u)/2)]">
          <div className="grid items-start gap-(--u) lg:grid-cols-[calc(var(--u)*8)_1fr]">
            <div className="relative">
              <Dim className="-top-5 inset-x-0 max-lg:hidden" />
              <Dim vertical className="-left-5 inset-y-0 max-lg:hidden" />
              <ul>
                {LINKS.map((l) => (
                  <li key={l.to} className="border-b border-white/15 first:border-t">
                    <TransitionLink to={l.to} onClick={close} aria-current={pathname === l.to ? 'page' : undefined} className="group relative flex items-center justify-between overflow-hidden px-4 py-[clamp(0.45rem,1.15vh,1rem)] text-[clamp(1.6rem,2.3vw,2.9rem)] leading-tight tracking-[-0.03em] aria-[current=page]:outline aria-[current=page]:-outline-offset-1 aria-[current=page]:outline-white/70">
                      <span aria-hidden className="absolute inset-0 origin-left scale-x-0 bg-ink transition-transform duration-450 ease-(--ease-out) group-hover:scale-x-100 group-focus-visible:scale-x-100" />
                      <span className="relative transition-transform duration-450 ease-(--ease-out) group-hover:translate-x-3">{l.label}</span>
                      <ArrowRight size={24} className="relative -translate-x-3 opacity-0 transition duration-450 ease-(--ease-out) group-hover:translate-x-0 group-hover:opacity-100" />
                    </TransitionLink>
                  </li>
                ))}
              </ul>
            </div>
            <div aria-hidden className="relative -mr-(--gutter) max-lg:hidden">
              <Dim className="-top-5 inset-x-0" />
              <div className="overflow-hidden">
                <div className={`film flex w-max ${open ? '' : '[animation-play-state:paused]'}`}>
                  {[...FILM, ...FILM].map((p, i) => (
                    <figure key={i} className="w-[calc(var(--u)*4)] shrink-0">
                      <img src={p.cover} alt="" loading="lazy" className="aspect-square w-full object-cover object-top grayscale" />
                      <figcaption className="border-l border-white/30 px-2 pt-2 text-sm text-white/75">{p.title}</figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-(--u) gap-y-3 border-t border-white/15 pt-5 text-white/85">
            <span>{CONTACT.city}</span>
            <a href={`mailto:${CONTACT.email}`} className="link">{CONTACT.email}</a>
            <a href={CONTACT.phoneHref} className="link tabular">{CONTACT.phoneDisplay}</a>
            <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer" className="link">LinkedIn</a>
            <a href={CONTACT.github} target="_blank" rel="noopener noreferrer" className="link">GitHub</a>
          </div>
        </div>
      </div>
    </>
  );
}
