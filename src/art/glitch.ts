import { INK, MID, NIGHT, PAPER, SPARK } from './palette';

/** What a broken build leaves behind. */
const NOTES = ['NaN', 'null', '{ }', ';', '404', '0x1F', '</>', 'undefined', '!==', '[ ]', 'EOF', '=> ?'];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

interface Slip { y: number; h: number; dx: number }
interface Block { x: number; y: number; w: number; h: number; dx: number; dy: number }
interface Note { x: number; y: number; t: string; solid: boolean }

/** Corrupts whatever has just been drawn on a canvas: slipped rows, colour ghosts, chunky pixels and stray code. It can also break the drawing up and put it back. */
export function glitcher(canvas: HTMLCanvasElement, dpr: number) {
  const ctx = canvas.getContext('2d')!;
  const copy = document.createElement('canvas'), tint = document.createElement('canvas'), tiny = document.createElement('canvas');
  const cc = copy.getContext('2d')!, tc = tint.getContext('2d')!, yc = tiny.getContext('2d')!;
  let level = 0, burst = 0, next = 1.2, hold = 0;
  /** 0 is whole, 1 is gone. */
  let broken = 0, way = 0, wait = 0;
  let slips: Slip[] = [], blocks: Block[] = [], notes: Note[] = [];

  // The damage changes in steps, not smoothly: that is what makes it read as a fault and not as wobble.
  const deal = (near: number) => {
    slips = []; blocks = []; notes = [];
    for (let y = 0.05; y < 0.95;) { const h = rnd(0.012, 0.085); if (Math.random() < 0.5) slips.push({ y, h, dx: rnd(-1, 1) ** 3 * 0.2 }); y += h; }
    for (let i = 0; i < 5; i++) blocks.push({ x: rnd(0.22, 0.68), y: rnd(0.15, 0.75), w: rnd(0.05, 0.2), h: rnd(0.025, 0.09), dx: rnd(-0.07, 0.07), dy: rnd(-0.02, 0.02) });
    for (let i = 0; i < 2 + near * 2; i++) notes.push({ x: rnd(0.14, 0.76), y: rnd(0.14, 0.86), t: NOTES[Math.floor(Math.random() * NOTES.length)], solid: Math.random() < 0.6 });
  };

  return {
    busy: () => way !== 0 || wait > 0 || broken > 0,
    gone: () => broken >= 1 && wait <= 0 && way === 0,
    smash() { way = 1; deal(1); },
    back() { way = -1; broken = 0.999; },
    step(dt: number, near: number) {
      if (way) {
        broken = Math.min(1, Math.max(0, broken + (way * dt) / (way > 0 ? 0.6 : 0.75)));
        if (broken >= 1 && way > 0) { way = 0; wait = 0.55; } else if (broken <= 0) { way = 0; burst = 0.35; }
      } else if (wait > 0) wait = Math.max(0, wait - dt);
      next -= dt; burst = Math.max(0, burst - dt); hold -= dt;
      if (next <= 0) { burst = rnd(0.18, 0.5); next = burst + (near ? rnd(0.35, 0.9) : rnd(1.3, 3)); }
      const on = burst > 0;
      if (on && hold <= 0) { deal(near); hold = rnd(0.045, 0.12); }
      level = on ? 0.6 + near * 0.4 : 0;
    },
    apply() {
      const W = canvas.width, H = canvas.height;
      if (!W || (level === 0 && broken === 0)) return;
      if (copy.width !== W) { copy.width = tint.width = W; copy.height = tint.height = H; }
      cc.clearRect(0, 0, W, H); cc.drawImage(canvas, 0, 0);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (broken > 0) {
        // Falls apart into squares that shrink as they scatter.
        const n = 26, c = W / n, e = broken * broken;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const r = Math.abs(Math.sin(i * 127.1 + j * 311.7) * 43758.5) % 1, q = Math.abs(Math.sin(i * 269.5 + j * 183.3) * 43758.5) % 1;
          const k = Math.max(0, 1 - Math.max(0, broken * 1.5 - r * 0.5));
          if (k <= 0) continue;
          const x = (i + 0.5) * c + (i - n / 2 + (q - 0.5) * 8) * c * e * 0.7, y = (j + 0.5) * c + (j - n / 2 + (r - 0.5) * 8) * c * e * 0.7, s = c * k + 0.6;
          ctx.drawImage(copy, i * c, j * c, c, c, x - s / 2, y - s / 2, s, s);
        }
        ctx.restore();
        return;
      }
      for (const [colour, dx] of [[MID, 0.016], [SPARK, -0.014]] as const) {
        tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, W, H); tc.drawImage(copy, 0, 0);
        tc.globalCompositeOperation = 'source-in'; tc.fillStyle = colour; tc.fillRect(0, 0, W, H);
        ctx.globalAlpha = 0.75 * level; ctx.drawImage(tint, dx * W * level, 0);
      }
      ctx.globalAlpha = 1;
      ctx.drawImage(copy, 0, 0);
      slips.forEach((s) => {
        const y = Math.round(s.y * H), h = Math.round(s.h * H), dx = s.dx * W * level;
        ctx.clearRect(0, y, W, h);
        ctx.drawImage(tint, 0, y, W, h, dx * 1.35, y, W, h);
        ctx.drawImage(copy, 0, y, W, h, dx, y, W, h);
      });
      ctx.imageSmoothingEnabled = false;
      blocks.forEach((b) => {
        const x = Math.round(b.x * W), y = Math.round(b.y * H), w = Math.round(b.w * W), h = Math.round(b.h * H), px = 9 * dpr;
        const tw = Math.max(2, Math.round(w / px)), th = Math.max(1, Math.round(h / px));
        tiny.width = tw; tiny.height = th;
        yc.drawImage(copy, x, y, w, h, 0, 0, tw, th);
        ctx.clearRect(x, y, w, h);
        ctx.drawImage(tiny, x + b.dx * W * level, y + b.dy * H, w, h);
      });
      ctx.imageSmoothingEnabled = true;
      ctx.font = `500 ${13 * dpr}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.textBaseline = 'middle';
      notes.forEach((n) => {
        const x = Math.round(n.x * W), y = Math.round(n.y * H), w = ctx.measureText(n.t).width + 12 * dpr, h = 22 * dpr;
        ctx.fillStyle = n.solid ? SPARK : PAPER; ctx.fillRect(x, y - h / 2, w, h);
        if (!n.solid) { ctx.strokeStyle = INK; ctx.lineWidth = dpr; ctx.strokeRect(x, y - h / 2, w, h); }
        ctx.fillStyle = n.solid ? NIGHT : INK; ctx.fillText(n.t, x + 6 * dpr, y + dpr);
      });
      ctx.restore();
    },
  };
}
