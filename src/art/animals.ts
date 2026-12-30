import { damp } from '../scenes/loop';
import type { Figure } from './Bender';

const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (a: number, b: number, x: number) => Math.min(b, Math.max(a, x));
type P = { x: number; y: number };
const rot = (o: P, cx: number, cy: number, a: number) => {
  if (!a) return;
  const c = Math.cos(a), s = Math.sin(a), x = o.x - cx, y = o.y - cy;
  o.x = cx + c * x - s * y; o.y = cy + s * x + c * y;
};

/* ---------------------------------------------------------------- tortoise */

export interface TortoiseDrive {
  /** Steps taken; one unit is a full cycle of all four legs. */
  steps: number;
  /** 0 out and walking, 1 pulled into the shell. */
  hide: number;
  /** Where the head turns when nobody is pointing: -1 up, 1 down. */
  look: number;
}
interface TortoiseState { d: TortoiseDrive; neck: number; bob: number; t: number }

/** Leg order in the drawing: hip, foot height, and where in the cycle it steps. */
const LEGS: Record<number, [number, number, number]> = { 1: [560, 590, 0.5], 2: [1420, 600, 0], 5: [470, 610, 0], 6: [1260, 610, 0.5] };

/** African land tortoise, from a coloured etching printed for J. Hinton (Wellcome Collection, public domain). */
export const tortoise = (drive: TortoiseDrive): Figure<TortoiseState> => ({
  view: [-60, -60, 2040, 1100],
  layers: [
    { src: '/art/to_tail.webp', box: [20, 560, 420, 130] },
    { src: '/art/to_hleg.webp', box: [330, 490, 400, 470] },
    { src: '/art/to_farf.webp', box: [1360, 530, 350, 250] },
    { src: '/art/to_neck.webp', box: [1260, 60, 630, 680] },
    { src: '/art/to_under.webp', box: [510, 620, 760, 190] },
    { src: '/art/to_hleg.webp', box: [200, 520, 430, 500] },
    { src: '/art/to_fleg.webp', box: [1130, 540, 280, 480] },
    { src: '/art/to_shell.webp', box: [180, 10, 1260, 720] },
  ],
  state: () => ({ d: drive, neck: 0, bob: 0, t: 0 }),
  update(s, t, dt, time) {
    s.t = time;
    s.bob = Math.sin(drive.steps * Math.PI * 4) * 7;
    let want = drive.look * 0.22 + Math.sin(time * 0.7) * 0.05 + Math.sin(drive.steps * Math.PI * 4 + 1) * 0.03;
    if (t && t.x > 900) want = clamp(-0.34, 0.3, Math.atan2(t.y - 300, Math.max(120, t.x - 1450)) * 0.4);
    s.neck = damp(s.neck, want, 4, dt);
  },
  bend(s, k, x, y, o) {
    o.x = x; o.y = y;
    const h = s.d.hide;
    const leg = LEGS[k];
    if (leg) {
      const [hx, hy, off] = leg;
      const u = (((s.d.steps + off) % 1) + 1) % 1;
      const stance = 0.62;
      const swing = u > stance ? (u - stance) / (1 - stance) : 0;
      const reach = u < stance ? 1 - (2 * u) / stance : -Math.cos(swing * Math.PI);
      const w = ss(hy, hy + 210, y);
      rot(o, hx, hy, -reach * 0.17 * w * (1 - h));
      o.y -= Math.sin(swing * Math.PI) * 48 * w * (1 - h);
      // Pulled in, the leg folds up under the rim.
      o.y += (hy + 60 + (o.y - hy) * 0.2 - o.y) * h;
      o.x += (hx - o.x) * 0.25 * h - (k === 2 ? 330 : k === 6 ? 40 : -60) * h;
      o.y += 170 * h;
      if (k === 1) o.y -= 14 * (1 - h);
      return;
    }
    if (k === 0) {
      rot(o, 420, 610, (Math.sin(s.t * 1.6) * 0.05 + 0.02) * ss(420, 80, x));
      o.x += 210 * h;
    }
    if (k === 3) {
      const w = ss(560, 250, y);
      rot(o, 1440, 480, s.neck * w * (1 - h));
      rot(o, 1560, 230, s.neck * 0.7 * ss(1510, 1640, x) * ss(400, 290, y) * (1 - h));
      o.x -= 480 * h; o.y += 165 * h * w;
    }
    o.y += s.bob * (1 - h) + 178 * h;
  },
});

/* ------------------------------------------------------------------- crane */

export interface CraneDrive {
  /** Full walking cycles taken. */
  steps: number;
  /** 0 to 1: how much the feet lift, so a halted bird keeps both feet down. */
  gait: number;
  /** 0 upright, 1 beak on the card. */
  strike: number;
}
interface CraneState { d: CraneDrive; look: number; leg: { a: number; b: number; f: number }[]; t: number; drop: number }

const STRIDE = 92;
const HIP = [[587, 1090], [632, 1090]];
const KNEE = [[537, 1276], [639, 1288]];
const FOOT = [[539, 1588], [716, 1556]];
/** Feet, in the drawing. */
export const CRANE_FLOOR = 1622;
export const CRANE_VIEW: [number, number, number, number] = [0, -120, 1840, 1860];
/** The floor passes under the feet by this much, in drawing units, per walking cycle. */
export const CRANE_CYCLE = STRIDE * 4;

function pose(strike: number, look: number, x: number, y: number, o: P) {
  // The crest hangs from the head, the breast plumes from the chest.
  const e = x < 862 && y < 320 ? y + (110 - y) * ss(868, 852, x) : y;
  const lean = strike * 0.12;
  const head = -strike * 1.42 + look;
  rot(o, 905, 130, head * ss(290, 130, e));
  rot(o, 886, 270, strike * 0.22 * ss(400, 240, e));
  rot(o, 890, 470, strike * 0.42 * ss(570, 390, e));
  rot(o, 890, 690, strike * 0.72 * ss(800, 590, e));
  rot(o, 600, 1090, lean * ss(1150, 1000, y));
}
/** Where the tip of the beak is when the crane strikes. */
export const CRANE_TIP = (() => { const o = { x: 1206, y: 134 }; pose(1, 0, 1206, 134, o); return { x: o.x, y: o.y + 34 }; })();

/** Demoiselle crane, the bird that winters in India, from a coloured etching (Wellcome Collection, public domain). */
export const crane = (drive: CraneDrive): Figure<CraneState> => ({
  view: CRANE_VIEW,
  layers: [
    { src: '/art/cr_legb.webp', box: [590, 1080, 300, 580] },
    { src: '/art/cr_lega.webp', box: [470, 1080, 210, 620] },
    { src: '/art/cr_body.webp', box: [40, 10, 1200, 1690] },
  ],
  state: () => ({ d: drive, look: 0, t: 0, drop: 34, leg: [{ a: 0, b: 0, f: 0 }, { a: 0, b: 0, f: 0 }] }),
  update(s, t, dt, time) {
    s.t = time;
    const idle = Math.sin(time * 0.8) * 0.05 + Math.sin(drive.steps * Math.PI * 4) * 0.05 * drive.gait;
    s.look = damp(s.look, t && drive.strike < 0.3 ? clamp(-0.35, 0.45, Math.atan2(t.y - 100, Math.abs(t.x - 950) + 200) * 0.5) : idle, 5, dt);
    s.drop = 34 + Math.cos(drive.steps * Math.PI * 4) * 7 * drive.gait;
    s.leg.forEach((l, i) => {
      // One foot stands and is carried back by the floor while the other swings forward.
      const u = (((drive.steps + i * 0.5) % 1) + 1) % 1;
      const swing = u > 0.5 ? (u - 0.5) * 2 : 0;
      const fx = 612 + (u < 0.5 ? STRIDE - 4 * STRIDE * u : -STRIDE * Math.cos(swing * Math.PI));
      const fy = 1588 - Math.sin(swing * Math.PI) * 125 * (0.25 + 0.75 * drive.gait) - s.drop;
      const [hx, hy] = HIP[i], [kx, ky] = KNEE[i], [gx, gy] = FOOT[i];
      const A = Math.hypot(kx - hx, ky - hy), B = Math.hypot(gx - kx, gy - ky);
      const d = Math.min(A + B - 1, Math.hypot(fx - hx, fy - hy));
      const line = Math.atan2(fy - hy, fx - hx);
      // A crane's visible joint is its ankle, so it folds backwards.
      const up = line + Math.acos(clamp(-1, 1, (A * A + d * d - B * B) / (2 * A * d)));
      const nx = hx + Math.cos(up) * A, ny = hy + Math.sin(up) * A;
      l.a = up - Math.atan2(ky - hy, kx - hx);
      l.b = Math.atan2(fy - ny, fx - nx) - Math.atan2(gy - ky, gx - kx);
      l.f = Math.sin(swing * Math.PI) * 0.7;
    });
  },
  bend(s, k, x, y, o) {
    o.x = x; o.y = y;
    if (k < 2) {
      const i = 1 - k, l = s.leg[i];
      rot(o, FOOT[i][0], FOOT[i][1], (l.f - l.b) * ss(FOOT[i][1] - 34, FOOT[i][1] - 4, y));
      rot(o, KNEE[i][0], KNEE[i][1], (l.b - l.a) * ss(KNEE[i][1] - 26, KNEE[i][1] + 26, y));
      rot(o, HIP[i][0], HIP[i][1], l.a);
    } else {
      pose(s.d.strike, s.look, x, y, o);
      // Tail plumes trail and settle.
      const w = ss(1080, 1650, y) * ss(520, 300, x);
      o.x += Math.sin(s.t * 1.7 + y * 0.004) * 14 * w - s.d.gait * 16 * w;
    }
    o.y += s.drop;
  },
});
