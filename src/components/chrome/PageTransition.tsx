import { useCallback, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { INK, ink } from '../../art/palette';
import { columns, unit } from '../../lib/grid';
import { cover, drawingsReady, uncover } from '../../motion/arrival';
import { ScrollTrigger } from '../../motion/gsap';
import { useScrollApi } from '../../motion/scrollContext';
import { useReducedMotion } from '../../hooks/useMediaQuery';
import { TransitionContext, type Go } from './transitionContext';

const nextFrame = () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
const at = (t: number, from: number, len: number) => Math.min(1, Math.max(0, (t - from) / len));
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2);

/** Pages with a black sheet. The squares take the colour of the page they lead to. */
const isDark = (path: string) => path === '/work';
/** ms: how spread out the squares are, and how long each one takes. */
const FILL = { spread: 340, each: 230 }, OPEN = { spread: 480, marks: 150, each: 300, fade: 320 };

interface Sheet { shut: (dark: boolean) => void; fill: (dark: boolean) => Promise<void>; open: () => Promise<void>; stop: () => void }

/** The grid as a curtain: squares fade in at random until they meet, then each is marked at its corners and opens downwards. */
function sheetOn(canvas: HTMLCanvasElement): Sheet {
  const g = canvas.getContext('2d')!;
  let cols = 0, rows = 0, u = 0, d = 1, dark = false, raf = 0;
  let order: number[] = [];
  const size = () => {
    d = Math.min(window.devicePixelRatio || 1, 2);
    cols = columns(); u = unit(); rows = Math.ceil(window.innerHeight / u);
    canvas.width = Math.round(window.innerWidth * d); canvas.height = Math.round(window.innerHeight * d);
  };
  const deal = (clustered: boolean) => {
    // Opening spreads out from a few places at once, so it reads as something being uncovered.
    const seeds = Array.from({ length: 3 }, () => [Math.random() * cols, Math.random() * rows]);
    const far = Math.hypot(cols, rows) * 0.55;
    order = Array.from({ length: cols * rows }, (_, i) => {
      if (!clustered) return Math.random();
      const x = i % cols, y = Math.floor(i / cols);
      return Math.min(1, Math.min(...seeds.map(([a, b]) => Math.hypot(a - x, b - y))) / far * 0.75 + Math.random() * 0.25);
    });
  };
  const paper = () => (dark ? '12,13,12' : '244,245,241');
  const start = () => { g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, window.innerWidth, window.innerHeight); };
  /** One square of cover, from y downwards, with its share of the grid. */
  const square = (i: number, alpha: number, from = 0) => {
    const x = (i % cols) * u, y = Math.floor(i / cols) * u;
    g.fillStyle = `rgba(${paper()},${alpha})`;
    g.fillRect(x, y + from, u + 0.6, u - from + 0.6);
    g.fillStyle = dark ? `rgba(255,255,255,${0.09 * alpha})` : ink(0.16 * alpha);
    g.fillRect(x, y + from, 1, u - from); if (!from) g.fillRect(x, y, u, 1);
  };
  const pluses = (alpha: number) => {
    if (alpha <= 0) return;
    g.fillStyle = dark ? `rgba(120,210,165,${alpha})` : ink(alpha);
    for (let y = 1; y <= rows; y++) for (let x = 0; x <= cols; x++) { g.fillRect(x * u - 3.5, y * u, 8, 1); g.fillRect(x * u, y * u - 3.5, 1, 8); }
  };
  const corners = (i: number, k: number, alpha: number) => {
    const x = (i % cols) * u + 4, y = Math.floor(i / cols) * u + 4, s = u - 8, l = 7 * k;
    g.strokeStyle = dark ? '#6fd3a4' : INK; g.globalAlpha = alpha; g.lineWidth = 1; g.beginPath();
    for (const [a, b, p, q] of [[x, y, 1, 1], [x + s, y, -1, 1], [x, y + s, 1, -1], [x + s, y + s, -1, -1]]) { g.moveTo(a + l * p, b); g.lineTo(a, b); g.lineTo(a, b + l * q); }
    g.stroke(); g.globalAlpha = 1;
  };
  const run = (ms: number, draw: (t: number) => void) => new Promise<void>((done) => {
    cancelAnimationFrame(raf);
    let t0 = 0;
    const tick = (now: number) => { t0 ||= now; const t = now - t0; start(); draw(t); if (t < ms) raf = requestAnimationFrame(tick); else done(); };
    raf = requestAnimationFrame(tick);
  });
  return {
    shut(k) { dark = k; size(); canvas.style.display = 'block'; start(); order = []; for (let i = 0; i < cols * rows; i++) square(i, 1); pluses(1); },
    fill(k) {
      dark = k; size(); deal(false); canvas.style.display = 'block';
      return run(FILL.spread + FILL.each, (t) => { order.forEach((o, i) => { const a = at(t, o * FILL.spread, FILL.each); if (a) square(i, a); }); pluses(at(t, 180, 200)); });
    },
    open() {
      deal(true);
      return run(OPEN.spread + OPEN.marks + OPEN.each + OPEN.fade, (t) => {
        order.forEach((o, i) => {
          const from = o * OPEN.spread, k = ease(at(t, from + OPEN.marks, OPEN.each));
          if (k < 1) square(i, 1, k * u);
        });
        pluses(1 - at(t, 0, 160));
        order.forEach((o, i) => {
          const from = o * OPEN.spread, m = at(t, from, OPEN.marks), f = 1 - at(t, from + OPEN.marks + OPEN.each, OPEN.fade);
          if (m && f) corners(i, m, f);
        });
      }).then(() => { canvas.style.display = 'none'; });
    },
    stop() { cancelAnimationFrame(raf); canvas.style.display = 'none'; },
  };
}

/** Covers the first load and every route change with the grid. Same-page links just scroll. */
export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { scrollTo } = useScrollApi();
  const reduce = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const sheet = useRef<Sheet | null>(null);
  const busy = useRef(false);
  const first = useRef(pathname);

  // Before the first paint, so the page is never seen half built.
  useLayoutEffect(() => {
    if (reduce) return;
    const s = sheetOn(canvas.current!);
    sheet.current = s;
    cover(); s.shut(isDark(first.current));
    return () => { s.stop(); uncover(); sheet.current = null; };
  }, [reduce]);
  useEffect(() => {
    if (reduce) return;
    let live = true;
    void Promise.all([document.fonts.ready, nextFrame()]).then(() => drawingsReady(1400)).then(() => {
      if (!live || !sheet.current) return;
      window.setTimeout(uncover, 420);
      return sheet.current.open();
    });
    return () => { live = false; };
  }, [reduce]);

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
      const s = sheet.current;
      if (reduce || !s) {
        flushSync(() => navigate(href));
        void nextFrame().then(land);
        return;
      }
      busy.current = true;
      void (async () => {
        await s.fill(isDark(targetPath));
        cover();
        flushSync(() => navigate(href));
        await nextFrame(); land();
        await Promise.all([drawingsReady(1000), new Promise((r) => window.setTimeout(r, 180))]);
        land();
        window.setTimeout(uncover, 420);
        await s.open();
        busy.current = false;
      })();
    },
    [navigate, pathname, reduce, scrollTo],
  );

  return (
    <TransitionContext.Provider value={go}>
      {children}
      <canvas ref={canvas} aria-hidden className="fixed left-0 top-0 hidden size-full" style={{ zIndex: 'var(--z-curtain)' }} />
    </TransitionContext.Provider>
  );
}
