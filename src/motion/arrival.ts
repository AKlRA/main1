/** While a page is still covered by the grid, everything that draws itself waits here. */
let covered = false;
let waiting: (() => void)[] = [];
export const cover = () => { covered = true; };
export const uncover = () => { covered = false; const go = waiting; waiting = []; go.forEach((f) => f()); };
export const arrived = () => new Promise<void>((r) => { if (covered) waiting.push(r); else r(); });

/** Large drawings can ask the cover to stay until they are ready. It never waits long. */
const loading = new Set<symbol>();
export const holdCover = () => { const k = Symbol(); loading.add(k); return () => { loading.delete(k); }; };
export const drawingsReady = (ms: number) => new Promise<void>((r) => {
  const t0 = performance.now();
  const look = () => { if (!loading.size || performance.now() - t0 > ms) r(); else window.setTimeout(look, 40); };
  look();
});
