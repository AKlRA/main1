import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight } from '@phosphor-icons/react';
import { CONTACT } from '../../data/contact';
import { projects } from '../../data';
import { useMediaQuery, useReducedMotion } from '../../hooks/useMediaQuery';
import { arrived } from '../../motion/arrival';
import { gsap, useGSAP } from '../../motion/gsap';
import { useScrollApi } from '../../motion/scrollContext';
import TransitionLink from '../chrome/TransitionLink';
import Mark from '../ui/Mark';
import Tiles, { type Cell } from '../ui/Tiles';

const ROWS = [
  { label: 'Home', to: '/' }, { label: 'Work', to: '/work' }, { label: 'Team', to: '/team' },
  null,
  { label: 'Process', to: '/#process' }, { label: 'Drawing board', to: '/#vision' }, { label: 'Let’s talk', to: '/quote' },
];
const SERVICES = ['Websites', 'Mobile apps', 'AI tools', 'Internal software'];
const SIDE: Cell[] = [[-5, 2, 13], [-4, 3, 'ink'], [-3, 2, 5], [-2, 3, 9], [-1, 4, 'ink'], [-4, 5, 7], [-2, 5, 1], [-5, 6, 'ink'], [-3, 6, 3], [-1, 7, 16]];
const NONE: Cell[] = [];

function Roll({ text, on = false }: { text: string[]; on?: boolean }) {
  return <span className={`roll ${on ? 'rolled' : ''}`}><span>{text[0]}</span><span aria-hidden>{text[1]}</span></span>;
}

export default function Navbar() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  // The menu belongs to the page it was opened on.
  const [on, setOn] = useState(pathname);
  if (on !== pathname) { setOn(pathname); setOpen(false); setPicked(null); }
  const large = useMediaQuery('(min-width: 1024px)'), middle = useMediaQuery('(min-width: 640px)');
  const cols = large ? 20 : middle ? 12 : 6;
  const reduced = useReducedMotion();
  const { lock, unlock } = useScrollApi();
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const from = useRef(3);
  const shownOn = useRef('');

  // The header is laid down with the rest of the page.
  useGSAP((_, contextSafe) => {
    if (reduced) return;
    const parts = Array.from(header.current!.children);
    gsap.set(parts, { clipPath: 'inset(0 0 100% 0)' });
    let live = true;
    void arrived().then(contextSafe!(() => { if (live) gsap.to(parts, { clipPath: 'inset(0 0 0% 0)', duration: 0.45, stagger: 0.09, ease: 'ax.inOut', clearProps: 'clipPath' }); }));
    return () => { live = false; };
  }, { dependencies: [pathname, reduced], revertOnUpdate: true });

  useEffect(() => {
    if (!open) return;
    lock();
    const back = toggle.current;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); unlock(); back?.focus({ preventScroll: true }); };
  }, [open, lock, unlock]);

  // Columns drop one after another, starting under the button.
  useLayoutEffect(() => {
    const el = menu.current!, body = el.querySelector('[data-body]')!;
    const drops = Array.from(el.querySelectorAll<HTMLElement>('[data-drop]')), lines = el.querySelectorAll('[data-in]'), rules = el.querySelectorAll('[data-rule]'), [across, down] = rules;
    if (!open && (el.style.visibility !== 'visible' || shownOn.current !== pathname || reduced)) { el.style.visibility = 'hidden'; return; }
    shownOn.current = pathname;
    el.style.visibility = 'visible';
    if (reduced) { gsap.set(drops, { yPercent: 0 }); gsap.set([body, lines, rules], { clearProps: 'all' }); return; }
    const away = (i: number) => Math.abs(i - from.current);
    const far = Math.max(from.current, drops.length - 1 - from.current) || 1;
    const read = (d: HTMLElement) => () => { d.querySelector('.note')!.textContent = `y ${Math.max(0, window.innerHeight * (1 + Number(gsap.getProperty(d, 'yPercent')) / 100)).toFixed(1).padStart(6, '0')}`; };
    const tl = gsap.timeline();
    if (open) {
      gsap.set(body, { opacity: 1 });
      drops.forEach((d, i) => tl.fromTo(d, { yPercent: -100, y: -28 }, { yPercent: 0, y: 0, duration: 0.42, ease: 'power2.in', onUpdate: read(d) }, (away(i) / far) * 0.34));
      tl.fromTo(lines, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.045, clearProps: 'transform' }, 0.52)
        // Each is drawn along its own length, from end to end.
        .fromTo(across, { clipPath: 'inset(-4px 100% -4px 0%)' }, { clipPath: 'inset(-4px 0% -4px 0%)', duration: 0.9, ease: 'power2.inOut' }, 0.6)
        .fromTo(down, { clipPath: 'inset(0% -4px 100% -4px)' }, { clipPath: 'inset(0% -4px 0% -4px)', duration: 1.1, ease: 'power2.inOut' }, 0.75);
    } else {
      tl.to(body, { opacity: 0, duration: 0.15 });
      drops.forEach((d, i) => tl.to(d, { yPercent: -100, y: -28, duration: 0.38, ease: 'power2.inOut', onUpdate: read(d) }, 0.08 + (away(i) / far) * 0.2));
      tl.set(el, { visibility: 'hidden' });
    }
    return () => { tl.kill(); };
  }, [open, pathname, reduced]);

  /** Links to this page close the menu. Links to another stay open: the row lights up while the grid closes over it. */
  const choose = (to: string) => { if ((to.split('#')[0] || '/') === pathname) setOpen(false); else setPicked(to); };

  return (
    <>
      {/* Not quite opaque on purpose: under a solid layer, Chrome can skip a strip of a WebGL canvas, and takes it from the wrong end. */}
      <header ref={header} className="pointer-events-none fixed inset-x-0 top-0 h-(--nav) opacity-[.999] *:pointer-events-auto" style={{ zIndex: 'calc(var(--z-menu) + 1)' }}>
        <TransitionLink to="/" onClick={() => choose('/')} aria-label="Axoraa, home" className={`absolute left-0 top-0 grid size-(--nav) place-items-center text-white -outline-offset-4 [--focus:#fff] transition-colors duration-300 ${open ? '' : 'bg-ink hover:bg-night'}`}><Mark className="size-[44%]" /></TransitionLink>
        <button
          ref={toggle}
          type="button"
          onClick={(e) => { from.current = Math.min(cols - 1, Math.floor(((e.clientX || e.currentTarget.getBoundingClientRect().left + 20) / window.innerWidth) * cols)); setOpen(!open); }}
          aria-expanded={open}
          aria-controls="menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          className="absolute right-[calc(var(--u)*1.5)] top-0 h-(--nav) w-[calc(var(--u)*1.5)] bg-ink px-3 py-2.5 text-left text-white -outline-offset-4 [--focus:#fff] transition-colors duration-300 hover:bg-deep lg:right-[calc(var(--u)*2)] lg:w-[calc(var(--u)*2)]"
        >
          <span className="absolute left-3 top-2.5 lowercase leading-tight"><Roll text={['Menu', 'Close']} on={open} /></span>
        </button>
        <TransitionLink to="/quote" onClick={() => choose('/quote')} className="absolute right-0 top-0 flex h-(--nav) w-[calc(var(--u)*1.5)] items-end justify-end whitespace-nowrap border border-ink bg-paper px-2.5 py-2 lowercase max-[380px]:text-[0.95rem] leading-tight text-ink -outline-offset-4 transition-colors duration-300 hover:bg-ink hover:text-white lg:w-[calc(var(--u)*2)]">Let’s talk</TransitionLink>
      </header>

      <div ref={menu} id="menu" data-surface="night" data-lenis-prevent inert={!open} className="invisible fixed inset-0 overflow-y-auto overflow-x-clip text-white" style={{ zIndex: 'var(--z-menu)' }}>
        <div aria-hidden className="fixed inset-0 flex">
          {Array.from({ length: cols }, (_, i) => (
            <span key={i} data-drop className="grid-lines relative -mr-px h-full flex-1 bg-night">
              <span className="absolute inset-x-0 bottom-0 h-6 translate-y-full border-b-4 border-ink bg-deep"><span className="note absolute left-1.5 top-1.5 text-[0.55rem] text-white" /></span>
            </span>
          ))}
        </div>
        <Tiles cells={open ? SIDE : NONE} small={NONE} wait={900} />
        <div data-body className="relative flex min-h-full flex-col justify-between gap-8 px-[calc(var(--u)/2)] pb-6 pt-[calc(var(--nav)+1rem)] lg:w-[calc(var(--u)*13)] lg:pl-(--u)">
          <div>
            <p data-in className="note text-white/70">12.97° N, 77.59° E. {projects.length} projects</p>
            <div data-rule aria-hidden className="relative my-4 h-2 border-x border-[#3da678]"><span className="absolute inset-x-0 top-1/2 h-px bg-[#3da678]" /></div>
            <div className="relative">
              <span data-rule aria-hidden className="absolute -left-3 inset-y-0 w-1.5 border-y border-[#3da678]"><span className="absolute inset-y-0 left-1/2 w-px bg-[#3da678]" /></span>
              <ul className="border-t border-white/20">
              {ROWS.map((l, i) => (
                <li key={l?.to ?? 'services'} data-in className="border-b border-white/20">
                  {l ? (
                    <TransitionLink to={l.to} onClick={() => choose(l.to)} aria-current={pathname === l.to ? 'page' : undefined} data-picked={picked === l.to} className="menu-row group relative flex h-[clamp(3rem,7.4svh,4.6rem)] items-center gap-4 -outline-offset-2">
                      <span aria-hidden className="menu-fill absolute inset-0 bg-ink" />
                      <span className="note relative w-6 pl-1.5 text-white/60 group-hover:text-white group-data-[picked=true]:text-white">{String(i + 1).padStart(2, '0')}</span>
                      <span className="menu-label relative text-[clamp(1.6rem,3.9svh,2.5rem)] lowercase tracking-[-0.03em]"><Roll text={[l.label, l.label]} on={picked === l.to} /></span>
                      <ArrowRight size={18} aria-hidden className="relative ml-auto mr-2 transition-transform duration-400 ease-(--ease-out) group-hover:translate-x-1" />
                    </TransitionLink>
                  ) : (
                    <div className="flex gap-4 py-1.5">
                      <span className="note w-6 pl-1.5 pt-4 text-white/60">{String(i + 1).padStart(2, '0')}</span>
                      <ul className="grid flex-1 grid-cols-2 gap-x-4">
                        {SERVICES.map((name) => <li key={name}><TransitionLink to="/#services" onClick={() => choose('/#services')} className="flex min-h-11 items-center text-[0.95rem] text-white/80 transition-colors hover:text-white">{name.startsWith('AI') ? name : name.toLowerCase()}</TransitionLink></li>)}
                      </ul>
                    </div>
                  )}
                </li>
              ))}
              </ul>
            </div>
          </div>
          <div data-in className="grid grid-cols-2 gap-4 text-[0.95rem]">
            <div className="flex flex-col items-start"><span className="note text-white/60">write</span><a href={`mailto:${CONTACT.email}`} className="link py-2.5 [overflow-wrap:anywhere]">{CONTACT.email}</a></div>
            <div className="flex flex-col items-start"><span className="note text-white/60">follow</span><span className="flex gap-4"><a href={CONTACT.linkedin} target="_blank" rel="noopener noreferrer" className="link py-2.5">LinkedIn</a><a href={CONTACT.github} target="_blank" rel="noopener noreferrer" className="link py-2.5">GitHub</a></span></div>
          </div>
        </div>
      </div>
    </>
  );
}
