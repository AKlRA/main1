export const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Progress of x through [a, b], eased at both ends. */
export const ramp = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Runs a frame callback only while the canvas is on screen and the tab is visible. */
export function frameLoop(el: HTMLElement, frame: (dt: number, time: number) => void, onResize: (w: number, h: number) => void) {
  let raf = 0;
  let last = 0;
  let time = 0;
  let visible = false;
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    frame(dt, time);
    raf = visible && !document.hidden ? requestAnimationFrame(tick) : 0;
  };
  const start = () => {
    if (raf || !visible || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }, { rootMargin: '100px' });
  const ro = new ResizeObserver(() => { if (el.clientWidth && el.clientHeight) onResize(el.clientWidth, el.clientHeight); });
  io.observe(el);
  ro.observe(el);
  document.addEventListener('visibilitychange', start);
  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    document.removeEventListener('visibilitychange', start);
  };
}
