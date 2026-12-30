import { INK, MID, PALE, PAPER, WASH } from './palette';

/** A calculating machine in the manner of Pascal's, 1642: gear train on top, number wheels behind little windows. All drawn in code. */
export const ENGINE = { w: 2040, h: 1100, floor: 1062, cup: 176, x: 1020 };
export interface EngineState {
  /** Turn of the main wheel, radians. */
  turn: number;
  /** What each window shows, 0 to 10, with fractions while a wheel is between numbers. */
  digits: number[];
  /** 1 holds the cup up, 0 lowers it into the case. */
  lift: number;
}
type C = CanvasRenderingContext2D;

const disc = (c: C, x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); };
/** Engraver's shading: parallel lines inside the current shape, thicker towards the dark end. */
const hatch = (c: C, box: [number, number, number, number], angle: number, gap: number, tone: (t: number) => number) => {
  const [x, y, w, h] = box, d = Math.hypot(w, h);
  c.save(); c.clip(); c.translate(x + w / 2, y + h / 2); c.rotate(angle); c.strokeStyle = INK;
  for (let i = -d / 2; i < d / 2; i += gap) { const t = tone((i + d / 2) / d); if (t > 0.03) { c.lineWidth = gap * t; c.beginPath(); c.moveTo(-d / 2, i); c.lineTo(d / 2, i); c.stroke(); } }
  c.restore();
};
const box = (c: C, x: number, y: number, w: number, h: number, r: number | number[], fill: string) => { c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); };
/** A box with its top right corner clipped, like every tile on the page. */
const clipped = (c: C, x: number, y: number, w: number, h: number, cut: number) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + w - cut, y); c.lineTo(x + w, y + cut); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.closePath(); };
const line = (c: C, w = 5) => { c.strokeStyle = INK; c.lineWidth = w; c.stroke(); };

/** A pin wheel, like the ones inside the machine: rim, three curved spokes, pegs for teeth. */
function wheel(r: number, teeth: number, scale: number) {
  const el = document.createElement('canvas'), R = r + 26;
  el.width = el.height = Math.ceil(R * 2 * scale);
  const c = el.getContext('2d')!;
  c.scale(scale, scale); c.translate(R, R); c.lineJoin = 'round';
  for (let i = 0; i < teeth; i++) {
    c.save(); c.rotate((i / teeth) * Math.PI * 2);
    c.beginPath(); c.moveTo(-9, -r + 4); c.lineTo(-6, -r - 17); c.quadraticCurveTo(0, -r - 24, 6, -r - 17); c.lineTo(9, -r + 4); c.closePath();
    c.fillStyle = WASH; c.fill(); line(c, 4); c.restore();
  }
  const rim = r * 0.78, hub = r * 0.2;
  const spokes = () => {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2, b = a + Math.PI * 2 / 3;
      const p = (q: number, k: number) => [Math.cos(q) * k, Math.sin(q) * k] as const;
      c.moveTo(...p(a + 0.13, rim));
      c.arc(0, 0, rim, a + 0.13, b - 0.13);
      c.quadraticCurveTo(...p(b - 0.2, hub * 1.7), ...p(a + Math.PI / 3, hub * 1.45));
      c.quadraticCurveTo(...p(a + 0.2, hub * 1.7), ...p(a + 0.13, rim));
      c.closePath();
    }
  };
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); spokes(); c.fillStyle = PALE; c.fill('evenodd');
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); spokes(); c.clip('evenodd');
  c.beginPath(); c.rect(-r, -r, r * 2, r * 2); hatch(c, [-r, -r, r * 2, r * 2], 0, 7, () => 0.3);
  c.restore();
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); line(c, 5); c.beginPath(); spokes(); line(c, 5);
  disc(c, 0, 0, r * 0.95); line(c, 2);
  const pins = Math.round(teeth / 2);
  for (let i = 0; i < pins; i++) { const a = ((i + 0.5) / pins) * Math.PI * 2; disc(c, Math.cos(a) * r * 0.865, Math.sin(a) * r * 0.865, 6.5); c.fillStyle = PAPER; c.fill(); line(c, 3); }
  disc(c, 0, 0, hub); c.fillStyle = PAPER; c.fill(); line(c, 5);
  disc(c, 0, 0, hub * 0.55); c.fillStyle = MID; c.fill(); line(c, 4);
  return { el, R };
}

const CASE = { x: 330, y: 610, w: 1380, h: 400 };
const TRAIN = [
  { x: 640, y: 446, r: 176, n: 32, dir: 1 }, { x: 872, y: 512, r: 66, n: 12, dir: -1 }, { x: 1168, y: 512, r: 66, n: 12, dir: 1 }, { x: 1400, y: 446, r: 176, n: 32, dir: -1 },
];
const SLOT = { y: 690, w: 104, h: 132, gap: 30 };
const DIAL = { y: 916, r: 46 };

/** Prepares the drawing once for a size, then draws a frame from a state. */
export function engine(canvas: HTMLCanvasElement, labels: [string, string]) {
  const ctx = canvas.getContext('2d')!;
  let k = 1, still: HTMLCanvasElement | null = null, wheels: ReturnType<typeof wheel>[] = [], spin: ReturnType<typeof wheel> | null = null;
  const slots = Array.from({ length: 8 }, (_, i) => ENGINE.x + (i - 3.5) * (SLOT.w + SLOT.gap) + (i < 4 ? -26 : 26));

  const back = (c: C) => {
    // Feet and case.
    [CASE.x + 40, CASE.x + CASE.w - 190].forEach((x) => { box(c, x, CASE.y + CASE.h - 10, 150, ENGINE.floor - CASE.y - CASE.h + 10, [0, 0, 26, 26], WASH); line(c); hatch(c, [x, CASE.y + CASE.h, 150, 60], 0, 8, (t) => 0.2 + t * 0.4); });
    clipped(c, CASE.x, CASE.y, CASE.w, CASE.h, 64); c.fillStyle = PAPER; c.fill();
    hatch(c, [CASE.x, CASE.y, CASE.w, CASE.h], -0.42, 9, (t) => Math.max(0, t - 0.6) * 1.15);
    clipped(c, CASE.x, CASE.y, CASE.w, CASE.h, 64); line(c, 7);
    clipped(c, CASE.x + 20, CASE.y + 20, CASE.w - 40, CASE.h - 40, 56); line(c, 2.5);
    box(c, CASE.x - 34, CASE.y - 26, CASE.w + 68, 34, 10, PALE); hatch(c, [CASE.x - 34, CASE.y - 26, CASE.w + 68, 34], 0, 7, (t) => (t > 0.5 ? 0.4 : 0)); c.beginPath(); c.roundRect(CASE.x - 34, CASE.y - 26, CASE.w + 68, 34, 10); line(c, 6);
    [[CASE.x + 46, CASE.y + 46], [CASE.x + CASE.w - 46, CASE.y + CASE.h - 46]].forEach(([x, y]) => { disc(c, x, y, 11); c.fillStyle = PALE; c.fill(); line(c, 3.5); c.beginPath(); c.moveTo(x - 7, y - 5); c.lineTo(x + 7, y + 5); line(c, 3.5); });
    // Posts that carry the train.
    TRAIN.forEach((w) => { box(c, w.x - 17, w.y, 34, CASE.y - 26 - w.y, 0, PALE); hatch(c, [w.x - 17, w.y, 34, CASE.y - w.y], Math.PI / 2, 7, (t) => t * 0.6); c.beginPath(); c.rect(w.x - 17, w.y, 34, CASE.y - 26 - w.y); line(c); });
    slots.forEach((x) => { clipped(c, x - SLOT.w / 2 - 11, SLOT.y - 11, SLOT.w + 22, SLOT.h + 22, 26); c.fillStyle = WASH; c.fill(); line(c, 4.5); });
    c.fillStyle = INK; c.font = "500 40px 'Host Grotesk Variable', sans-serif"; c.textBaseline = 'middle';
    c.textAlign = 'right'; c.fillText(labels[0], slots[0] - SLOT.w / 2 - 24, SLOT.y + SLOT.h / 2);
    c.textAlign = 'left'; c.fillText(labels[1], slots[7] + SLOT.w / 2 + 24, SLOT.y + SLOT.h / 2);
  };

  return {
    size(width: number) {
      const d = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * d); canvas.height = Math.round((width * d * ENGINE.h) / ENGINE.w);
      k = canvas.width / ENGINE.w;
      still = document.createElement('canvas'); still.width = canvas.width; still.height = canvas.height;
      const c = still.getContext('2d')!; c.scale(k, k); c.lineJoin = 'round'; back(c);
      wheels = TRAIN.map((w) => wheel(w.r, w.n, k)); spin = wheel(DIAL.r, 10, k);
    },
    draw(s: EngineState) {
      if (!still) return;
      const c = ctx;
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
      c.scale(k, k); c.lineJoin = 'round';
      // The cup and its column slide into the case.
      const y = ENGINE.cup + (1 - s.lift) * (CASE.y - ENGINE.cup + 20);
      if (s.lift > 0.01) {
        c.save(); c.beginPath(); c.rect(0, 0, ENGINE.w, CASE.y - 24); c.clip();
        box(c, 996, y + 60, 48, 600, 0, PAPER); hatch(c, [996, y + 60, 48, 600], Math.PI / 2, 7, (t) => t * 0.7); c.beginPath(); c.rect(996, y + 60, 48, 600); line(c);
        for (let i = 0; i < 9; i++) { const v = y + 110 + i * 46 + ((s.turn * 24) % 46); c.beginPath(); c.moveTo(996, v); c.lineTo(1044, v - 16); line(c, 3); }
        c.beginPath(); c.moveTo(850, y); c.quadraticCurveTo(900, y + 66, 985, y + 74); c.lineTo(1055, y + 74); c.quadraticCurveTo(1140, y + 66, 1190, y); c.closePath(); c.fillStyle = PALE; c.fill(); hatch(c, [850, y, 340, 74], 0, 8, (t) => 0.15 + t * 0.4);
        c.beginPath(); c.moveTo(850, y); c.quadraticCurveTo(900, y + 66, 985, y + 74); c.lineTo(1055, y + 74); c.quadraticCurveTo(1140, y + 66, 1190, y); c.closePath(); line(c, 6);
        c.restore();
      }
      c.drawImage(still, 0, 0, ENGINE.w, ENGINE.h);
      TRAIN.forEach((w, i) => {
        const g = wheels[i];
        c.save(); c.translate(w.x, w.y); c.rotate((s.turn * w.dir * TRAIN[0].n) / w.n + (w.dir < 0 ? Math.PI / w.n : 0)); c.drawImage(g.el, -g.R, -g.R, g.R * 2, g.R * 2); c.restore();
      });
      slots.forEach((x, i) => {
        const v = s.digits[i] ?? 0, n = Math.floor(v), f = v - n;
        c.save(); clipped(c, x - SLOT.w / 2, SLOT.y, SLOT.w, SLOT.h, 20); c.fillStyle = PAPER; c.fill(); c.clip();
        c.fillStyle = INK; c.font = "500 112px 'Host Grotesk Variable', sans-serif"; c.textAlign = 'center'; c.textBaseline = 'middle';
        for (let j = -1; j <= 1; j++) {
          // The number wheel is round, so figures flatten as they roll out of sight.
          const a = (j - f) * 0.95; if (Math.abs(a) > 1.5) continue;
          c.save(); c.translate(x, SLOT.y + SLOT.h / 2 + 5 + Math.sin(a) * 118); c.scale(1, Math.cos(a)); c.fillText(String((((n + j) % 10) + 10) % 10), 0, 0); c.restore();
        }
        for (let j = 0; j < 5; j++) { const t = 0.32 * (1 - j / 5); c.lineWidth = 7 * t * 2; c.strokeStyle = INK; [SLOT.y + 4 + j * 7, SLOT.y + SLOT.h - 4 - j * 7].forEach((q) => { c.beginPath(); c.moveTo(x - 60, q); c.lineTo(x + 60, q); c.stroke(); }); }
        c.restore();
        clipped(c, x - SLOT.w / 2, SLOT.y, SLOT.w, SLOT.h, 20); line(c, 4);
        if (spin) { c.save(); c.translate(x, DIAL.y); c.rotate((v / 10) * Math.PI * 2 * (i % 2 ? -1 : 1)); c.drawImage(spin.el, -spin.R, -spin.R, spin.R * 2, spin.R * 2); c.restore(); }
      });
    },
  };
}

/** Rolls windows towards their numbers, right to left, the way a carry travels. */
export const roll = (now: number[], to: number[], dt: number) => now.forEach((v, i) => {
  let d = ((to[i] - v) % 10 + 10) % 10;
  if (d > 9.98) d -= 10;
  const step = Math.min(Math.abs(d), Math.max(0.02, Math.min(9, Math.abs(d) * 4.5 + 0.15) * dt)) * Math.sign(d);
  now[i] = (((v + step) % 10) + 10) % 10;
});
