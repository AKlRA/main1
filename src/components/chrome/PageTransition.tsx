import { useCallback, useRef, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { gsap, ScrollTrigger } from '../../motion/gsap';
import { useScrollApi } from '../../motion/scrollContext';
import { useReducedMotion } from '../../hooks/useMediaQuery';
import { TransitionContext, type Go } from './transitionContext';

const COLS = 8;
const ROWS = 5;
const CLIPPED = 'polygon(0% 0%, 55% 0%, 100% 45%, 100% 100%, 0% 100%)';
const SQUARE = 'polygon(0% 0%, 100% 0%, 100% 0%, 100% 100%, 0% 100%)';
const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));

/** Route changes grow clipped tiles over the old page until they close up, then shrink them off the new one. Same-page links just scroll. */
export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { scrollTo } = useScrollApi();
  const reduce = useReducedMotion();
  const sheet = useRef<HTMLDivElement>(null);
  const busy = useRef(false);

  const go = useCallback<Go>(
    (href) => {
      const [path = '/', hash] = href.split('#');
      const targetPath = path || '/';
      const land = () => {
        ScrollTrigger.refresh();
        scrollTo(hash ? `#${hash}` : 0, { immediate: true });
      };
      if (targetPath === pathname) {
        // Wait a frame: closing the menu releases the scroll lock, which would cancel the scroll.
        void nextFrame().then(() => scrollTo(hash ? `#${hash}` : 0));
        return;
      }
      if (busy.current) return;
      if (reduce || !sheet.current) {
        flushSync(() => navigate(href));
        nextFrame().then(land);
        return;
      }
      busy.current = true;
      const tiles = sheet.current.children;
      const stagger = { grid: [ROWS, COLS] as [number, number], amount: 0.28 };
      gsap
        .timeline({ onComplete: () => { busy.current = false; } })
        .set(sheet.current, { display: 'grid' })
        .fromTo(tiles, { scale: 0, clipPath: CLIPPED }, { scale: 1.01, clipPath: SQUARE, duration: 0.6, ease: 'ax.inOut', stagger: { ...stagger, from: 'start' } })
        .add(() => { flushSync(() => navigate(href)); void nextFrame().then(land); })
        .add(land, '+=0.18')
        .to(tiles, { scale: 0, clipPath: CLIPPED, duration: 0.6, ease: 'ax.inOut', stagger: { ...stagger, from: 'start' } })
        .set(sheet.current, { display: 'none' });
    },
    [navigate, pathname, reduce, scrollTo],
  );

  return (
    <TransitionContext.Provider value={go}>
      {children}
      <div ref={sheet} aria-hidden className="fixed inset-0 hidden grid-cols-8 grid-rows-5" style={{ zIndex: 'var(--z-curtain)' }}>
        {Array.from({ length: COLS * ROWS }, (_, i) => <span key={i} className="bg-ink" />)}
      </div>
    </TransitionContext.Provider>
  );
}
