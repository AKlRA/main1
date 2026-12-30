import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { List, X } from '@phosphor-icons/react';
import { useScrollApi } from '../../motion/scrollContext';
import { CONTACT } from '../../data/contact';
import TransitionLink from '../chrome/TransitionLink';
import Mark from '../ui/Mark';

const LINKS = [
  { label: 'Work', to: '/work' }, { label: 'Services', to: '/#services' }, { label: 'Process', to: '/#process' }, { label: 'Team', to: '/team' }
];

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
    // The menu is only for narrow screens; turning a tablet on its side must not leave the page locked.
    const wide = window.matchMedia('(min-width: 1024px)');
    const onWide = () => wide.matches && setOpenOn(null);
    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => { window.removeEventListener('keydown', onKey); wide.removeEventListener('change', onWide); unlock(); back?.focus({ preventScroll: true }); };
  }, [open, lock, unlock]);

  return (
    <>
      {/* Not quite opaque on purpose: under a solid bar, Chrome can skip a strip of a WebGL canvas, and takes it from the wrong end. */}
      <header className="opacity-[.999] fixed inset-x-0 top-0 flex h-(--nav) items-stretch border-b border-ink bg-paper" style={{ zIndex: 'calc(var(--z-menu) + 1)' }}>
        <TransitionLink to="/" onClick={close} aria-label="Axoraa, home" className="group flex items-center gap-3.5 pr-4 -outline-offset-4">
          <span className="grid size-(--nav) place-items-center bg-ink text-white transition-colors duration-300 group-hover:bg-night"><Mark className="size-[44%]" /></span>
          <span className="narrow text-[1.6rem] leading-none">Axoraa</span>
        </TransitionLink>
        <nav aria-label="Primary" className="ml-auto flex items-stretch">
          <ul className="flex items-stretch max-lg:hidden">
            {LINKS.map((l) => (
              <li key={l.to} className="flex">
                <TransitionLink to={l.to} aria-current={pathname === l.to ? 'page' : undefined} className="group relative flex items-center px-5 -outline-offset-4 xl:px-6">
                  {l.label}
                  <span aria-hidden className="absolute inset-x-5 bottom-0 h-1 origin-left scale-x-0 bg-ink transition-transform duration-400 ease-(--ease-out) group-hover:scale-x-100 group-aria-[current=page]:scale-x-100 xl:inset-x-6" />
                </TransitionLink>
              </li>
            ))}
          </ul>
          <TransitionLink to="/quote" onClick={close} className="btn min-h-0 px-5 [--focus:#fff] -outline-offset-6 lg:ml-4 lg:px-8">Free quote</TransitionLink>
          <button ref={toggle} type="button" onClick={() => setOpenOn(open ? null : pathname)} aria-expanded={open} aria-controls="menu" aria-label={open ? 'Close menu' : 'Open menu'} className="grid w-(--nav) place-items-center -outline-offset-4 lg:hidden">
            {open ? <X size={26} /> : <List size={28} />}
          </button>
        </nav>
      </header>

      <div
        id="menu"
        data-surface="ink"
        data-lenis-prevent
        inert={!open}
        className={`fixed inset-0 overflow-y-auto bg-ink text-white transition-[clip-path,visibility] duration-500 ease-(--ease-in-out) lg:hidden ${open ? 'visible [clip-path:inset(0)]' : 'invisible [clip-path:inset(0_0_100%_0)]'}`}
        style={{ zIndex: 'var(--z-menu)' }}
      >
        <div className="flex min-h-full flex-col justify-between gap-10 px-(--gutter) pb-8 pt-[calc(var(--nav)+1.5rem)]">
          <ul>
            {[{ label: 'Home', to: '/' }, ...LINKS, { label: 'Free quote', to: '/quote' }].map((l) => (
              <li key={l.to} className="border-b border-white/25">
                <TransitionLink to={l.to} onClick={close} aria-current={pathname === l.to ? 'page' : undefined} className="narrow block py-3.5 text-[2.4rem] leading-none aria-[current=page]:text-white/65">{l.label}</TransitionLink>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-x-7 gap-y-1">
            <a href={`mailto:${CONTACT.email}`} className="link py-2">{CONTACT.email}</a>
            <a href={CONTACT.phoneHref} className="link tabular py-2">{CONTACT.phoneDisplay}</a>
            <a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer" className="link py-2">LinkedIn</a>
            <a href={CONTACT.github} target="_blank" rel="noopener noreferrer" className="link py-2">GitHub</a>
          </div>
        </div>
      </div>
    </>
  );
}
