import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ScrollTrigger } from '../../motion/gsap';
import { useScrollApi } from '../../motion/scrollContext';
import { CONTACT, openQuote } from '../../data/contact';
import TransitionLink from '../chrome/TransitionLink';
import Mark from '../ui/Mark';

const LINKS = [
  { label: 'Work', to: '/work' },
  { label: 'Services', to: '/#services' },
  { label: 'Process', to: '/#process' },
  { label: 'Team', to: '/team' },
  { label: 'Pricing', to: '/pricing' },
];

export default function Navbar() {
  const { pathname } = useLocation();
  const [hidden, setHidden] = useState(false);
  // The menu belongs to the route it was opened on, so any navigation closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const { lock, unlock } = useScrollApi();
  const menu = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (s) => setHidden(s.direction === 1 && s.scroll() > 300),
    });
    return () => st.kill();
  }, []);

  useEffect(() => {
    if (!open) return;
    lock();
    const back = toggle.current;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpenOn(null);
    window.addEventListener('keydown', onKey);
    menu.current?.querySelector<HTMLElement>('a')?.focus();
    return () => { window.removeEventListener('keydown', onKey); unlock(); back?.focus(); };
  }, [open, lock, unlock]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 transition-transform duration-500 ease-(--ease-out) focus-within:translate-y-0 ${hidden && !open ? '-translate-y-full' : ''}`}
        style={{ zIndex: open ? 'calc(var(--z-menu) + 1)' : 'var(--z-chrome)' }}
      >
        <nav aria-label="Primary" className="flex h-(--nav) items-stretch justify-between">
          <TransitionLink to="/" aria-label="Axoraa, home" className="flex items-center bg-ink text-white outline-offset-[-6px]">
            <span className="grid size-(--nav) place-items-center"><Mark className="size-7" /></span>
            <span className="pr-6 text-xl font-medium tracking-[-0.03em]">Axoraa</span>
          </TransitionLink>
          <div className="flex items-stretch bg-white">
            <ul className="hidden items-stretch lg:flex">
              {LINKS.map((l) => (
                <li key={l.to} className="flex">
                  <TransitionLink
                    to={l.to}
                    aria-current={pathname === l.to ? 'page' : undefined}
                    className="flex items-center px-5 text-base outline-offset-[-6px] transition-colors duration-200 hover:bg-wash hover:text-ink aria-[current=page]:text-ink"
                  >
                    {l.label}
                  </TransitionLink>
                </li>
              ))}
            </ul>
            <button type="button" onClick={openQuote} className="btn min-h-0 px-6 outline-offset-[-6px] max-sm:hidden">Get a quote</button>
            <button
              ref={toggle}
              type="button"
              onClick={() => setOpenOn(open ? null : pathname)}
              aria-expanded={open}
              aria-controls="menu"
              className="min-w-20 px-5 font-medium text-ink lg:hidden"
            >
              {open ? 'Close' : 'Menu'}
            </button>
          </div>
        </nav>
      </header>

      <div
        id="menu"
        ref={menu}
        data-surface="ink"
        inert={!open}
        className={`fixed inset-0 flex flex-col justify-between bg-ink px-(--gutter) pb-8 pt-28 text-white transition-[clip-path,visibility] duration-500 ease-(--ease-in-out) lg:hidden ${open ? 'visible [clip-path:inset(0)]' : 'invisible [clip-path:inset(0_0_100%_0)]'}`}
        style={{ zIndex: 'var(--z-menu)' }}
      >
        <ul>
          {LINKS.map((l) => (
            <li key={l.to} className="border-b border-white/25">
              <TransitionLink to={l.to} onClick={() => setOpenOn(null)} className="block py-3 text-[clamp(1.9rem,9vw,3rem)] tracking-[-0.035em]">{l.label}</TransitionLink>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-5">
          <button type="button" onClick={() => { setOpenOn(null); openQuote(); }} className="btn btn-paper">Get a quote</button>
          <a href={`mailto:${CONTACT.email}`} className="link self-start">{CONTACT.email}</a>
        </div>
      </div>
    </>
  );
}
