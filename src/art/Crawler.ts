import { INK } from './palette';
import type { Limb, Rig } from './rigs';
import { damp, frameLoop } from '../scenes/loop';
import { glitcher } from './glitch';

type V = { x: number; y: number };
const ang = (a: V, b: V) => Math.atan2(b.y - a.y, b.x - a.x);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

interface LimbState {
  def: Limb;
  rest: V[];
  len: number[];
  pose: V[];
  /** Feet stay planted on the page while the body moves over them. */
  foot: V;
  from: V;
  step: number;
  aim: V;
}

export interface CrawlerOptions {
  /** Screen pixels per drawing unit, from the size of the host. */
  scale: (w: number, h: number) => number;
  /** Where it rests, as fractions of the host. */
  home: [number, number];
  /** Places it strolls between when there is no pointer to chase. */
  walk: [number, number][];
  reduced: boolean;
  /** Called when someone clicks it. It breaks up, then comes back somewhere else. */
  onFix?: () => void;
}

/** A flat paper cut-out with jointed limbs. It scuttles after the pointer on planted feet and reaches for it. */
export function crawler(canvas: HTMLCanvasElement, host: HTMLElement, rig: Rig, opts: CrawlerOptions) {
  const ctx = canvas.getContext('2d')!;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const fx = glitcher(canvas, dpr);
  const img = new Image();
  let ready = false;
  img.onload = () => { ready = true; if (opts.reduced) requestAnimationFrame(() => draw()); };
  img.src = rig.src;

  const C = { x: rig.centre[0], y: rig.centre[1] };
  const limbs: LimbState[] = rig.limbs.map((def) => {
    const rest = def.joints.map(([x, y]) => ({ x, y }));
    return {
      def, rest, pose: rest.map((p) => ({ ...p })),
      len: rest.slice(1).map((p, i) => Math.hypot(p.x - rest[i].x, p.y - rest[i].y)),
      foot: { x: 0, y: 0 }, from: { x: 0, y: 0 }, step: 1, aim: { ...rest[rest.length - 1] },
    };
  });

  let W = 1, H = 1, s = 0.5, half = 1;
  const pos = { x: 0, y: 0 };
  const vel = { x: 0, y: 0 };
  let th = 0; // turn relative to the drawing
  let spin = 0;
  let pinch = 0;
  let time = 0;
  let stroll = 0;
  let wait = 0;
  let pointer: V | null = null;
  let placed = false;
  /** Seconds it ignores the pointer for after being fixed. */
  let rested = 0;

  const toWorld = (p: V): V => {
    const x = (p.x - C.x) * s, y = (p.y - C.y) * s, c = Math.cos(th), n = Math.sin(th);
    return { x: pos.x + c * x - n * y, y: pos.y + n * x + c * y };
  };
  const toLocal = (p: V): V => {
    const x = p.x - pos.x, y = p.y - pos.y, c = Math.cos(th), n = Math.sin(th);
    return { x: C.x + (c * x + n * y) / s, y: C.y + (-n * x + c * y) / s };
  };
  const plant = () => limbs.forEach((l) => { l.foot = toWorld(l.rest[l.rest.length - 1]); l.step = 1; });

  /** Bend a limb so its tip meets the target while its root stays on the body. */
  const reach = (l: LimbState, t: V, stiff: number) => {
    const p = l.pose, n = p.length - 1;
    for (let i = 0; i <= n; i++) { p[i].x += (l.rest[i].x - p[i].x) * stiff; p[i].y += (l.rest[i].y - p[i].y) * stiff; }
    for (let k = 0; k < 5; k++) {
      p[n].x = t.x; p[n].y = t.y;
      for (let i = n - 1; i >= 0; i--) { const a = ang(p[i + 1], p[i]); p[i].x = p[i + 1].x + Math.cos(a) * l.len[i]; p[i].y = p[i + 1].y + Math.sin(a) * l.len[i]; }
      p[0].x = l.rest[0].x; p[0].y = l.rest[0].y;
      for (let i = 1; i <= n; i++) { const a = ang(p[i - 1], p[i]); p[i].x = p[i - 1].x + Math.cos(a) * l.len[i - 1]; p[i].y = p[i - 1].y + Math.sin(a) * l.len[i - 1]; }
    }
  };

  const part = (name: string) => {
    const q = rig.parts[name];
    ctx.drawImage(img, q[0], q[1], q[2], q[3], q[4], q[5], q[6], q[7]);
  };
  const hinge = (h: Rig['hinges'][number], i: number) => {
    const a = h.bite ? h.bite * ((pinch - 0.35) * h.amount + Math.sin(time * 1.7) * 0.05) : Math.sin(time * (1.5 + i * 0.2) + i * 2) * h.amount * 0.6 - spin * h.amount * 1.4;
    ctx.save();
    ctx.translate(h.at[0], h.at[1]); ctx.rotate(a); ctx.translate(-h.at[0], -h.at[1]);
    part(h.part);
    rig.hinges.forEach((c, k) => c.bone === h.part && hinge(c, k));
    ctx.restore();
  };

  const draw = () => {
    if (!ready) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(dpr * s, dpr * s);
    ctx.rotate(th);
    ctx.translate(-C.x, -C.y);
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    rig.feelers.forEach((f, k) => {
      const root = f[0];
      const bend = -spin * 0.28 + Math.sin(time * 0.9 + k * 1.9) * 0.07;
      const pts = f.map(([x, y], i) => {
        const t = i / (f.length - 1);
        const a = bend * t * 1.6 + Math.sin(time * 2.1 + i * 0.7 + k) * 0.02 * t;
        const dx = x - root[0], dy = y - root[1];
        return [root[0] + Math.cos(a) * dx - Math.sin(a) * dy, root[1] + Math.sin(a) * dx + Math.cos(a) * dy];
      });
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], c = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 2, 0)];
        ctx.lineWidth = (5.2 - (i / pts.length) * 3.2) * (rig.span / 900);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]);
        ctx.bezierCurveTo(a[0] + (b[0] - o[0]) / 6, a[1] + (b[1] - o[1]) / 6, b[0] - (c[0] - a[0]) / 6, b[1] - (c[1] - a[1]) / 6, b[0], b[1]);
        ctx.stroke();
      }
    });
    const drawLimb = (l: LimbState) => l.def.bones.forEach((b, i) => {
      const a = ang(l.pose[i], l.pose[i + 1]) - ang(l.rest[i], l.rest[i + 1]);
      ctx.save();
      ctx.translate(l.pose[i].x, l.pose[i].y); ctx.rotate(a); ctx.translate(-l.rest[i].x, -l.rest[i].y);
      part(b);
      rig.hinges.forEach((h, k) => h.bone === b && hinge(h, k));
      ctx.restore();
    });
    limbs.forEach(drawLimb);
    rig.hinges.forEach((h, i) => h.under && hinge(h, i));
    part('body');
    fx.apply();
  };

  const frame = (dt: number) => {
    if (!ready || !placed) return;
    time += dt;
    if (fx.gone()) {
      // It comes back at the stop furthest from where it was.
      const far = opts.walk.map(([x, y]) => ({ x: x * W, y: y * H })).sort((a, b) => Math.hypot(b.x - pos.x, b.y - pos.y) - Math.hypot(a.x - pos.x, a.y - pos.y))[0];
      pos.x = far.x; pos.y = far.y; vel.x = vel.y = 0; rested = 1.6;
      plant();
      fx.back();
    }
    rested = Math.max(0, rested - dt);
    // What it is after: the pointer if it is over the section, otherwise the next spot on its walk.
    let goal: V;
    if (pointer && !rested) goal = pointer;
    else {
      const [x, y] = opts.walk[stroll % opts.walk.length];
      goal = { x: x * W, y: y * H };
      if (Math.hypot(goal.x - pos.x, goal.y - pos.y) < rig.reach * s * 1.05) { wait += dt; if (wait > 2.2) { wait = 0; stroll++; } }
    }
    const dx = goal.x - pos.x, dy = goal.y - pos.y, d = Math.hypot(dx, dy) || 1;
    const near = rig.reach * s;
    const go = Math.max(0, Math.min(1, (d - near) / 120)) - Math.max(0, Math.min(0.5, (near * 0.55 - d) / 80));
    const top = (pointer ? 460 : 190) * (0.6 + s * 0.6);
    vel.x = damp(vel.x, (dx / d) * go * top, 5, dt);
    vel.y = damp(vel.y, (dy / d) * go * top, 5, dt);
    pos.x += vel.x * dt; pos.y += vel.y * dt;
    const turn = d > near * 0.3 ? wrap(Math.atan2(dy, dx) - rig.facing - th) : 0;
    spin = damp(spin, Math.max(-1.6, Math.min(1.6, turn * 1.9)), 6, dt);
    th += spin * dt;
    pinch = damp(pinch, d < near * 1.15 && pointer ? 0.55 + 0.45 * Math.sin(time * 9) : 0, 10, dt);

    const speed = Math.hypot(vel.x, vel.y);
    const stride = 62 * s;
    const busy = [0, 0];
    limbs.forEach((l) => { if (l.def.kind !== 'arm' && l.step < 1) busy[l.def.kind]++; });
    const local = toLocal(goal);
    const side = local.x * Math.cos(rig.facing + Math.PI / 2) + local.y * Math.sin(rig.facing + Math.PI / 2) - (C.x * Math.cos(rig.facing + Math.PI / 2) + C.y * Math.sin(rig.facing + Math.PI / 2));
    let arm = 0;
    limbs.forEach((l) => {
      const tip = l.rest[l.rest.length - 1];
      if (l.def.kind === 'arm') {
        const mine = arm++ === 0 ? side <= 0 : side > 0;
        const root = l.rest[0];
        const total = l.len.reduce((a, b) => a + b, 0) * 0.97;
        const gx = local.x - root.x, gy = local.y - root.y, gd = Math.hypot(gx, gy) || 1;
        const keen = mine && Math.abs(wrap(Math.atan2(gy, gx) - rig.facing)) < 1.9 ? Math.max(0, Math.min(1, 1.9 - (gd / total) * 0.75)) : 0;
        const r = Math.min(gd, total);
        const wave = { x: tip.x + Math.sin(time * 1.3 + arm) * 9, y: tip.y + Math.cos(time * 1.1 + arm * 2) * 9 };
        l.aim.x = damp(l.aim.x, wave.x + (root.x + (gx / gd) * r - wave.x) * keen, 7, dt);
        l.aim.y = damp(l.aim.y, wave.y + (root.y + (gy / gd) * r - wave.y) * keen, 7, dt);
        reach(l, l.aim, 0.2);
        return;
      }
      const want = toWorld(tip);
      want.x += vel.x * 0.09; want.y += vel.y * 0.09;
      const off = Math.hypot(want.x - l.foot.x, want.y - l.foot.y);
      if (l.step >= 1 && off > stride && busy[1 - l.def.kind] === 0) { l.step = 0; l.from = { ...l.foot }; busy[l.def.kind]++; }
      let t = l.foot;
      if (l.step < 1) {
        l.step = Math.min(1, l.step + dt / (speed > 200 ? 0.085 : 0.13));
        const e = l.step * l.step * (3 - 2 * l.step);
        l.foot = { x: l.from.x + (want.x - l.from.x) * e, y: l.from.y + (want.y - l.from.y) * e };
        t = l.foot;
      }
      reach(l, toLocal(t), 0.35);
    });
    fx.step(dt, pointer && d < near * 1.5 ? 1 : 0);
    draw();
    canvas.style.transform = `translate3d(${pos.x - half}px, ${pos.y - half}px, 0)`;
  };

  const size = (w: number, h: number) => {
    W = w; H = h;
    s = opts.scale(w, h);
    half = Math.ceil(rig.span * s);
    canvas.style.width = canvas.style.height = `${half * 2}px`;
    canvas.width = canvas.height = Math.round(half * 2 * dpr);
    if (!placed) { pos.x = opts.home[0] * w; pos.y = opts.home[1] * h; placed = true; }
    pos.x = Math.min(pos.x, w); pos.y = Math.min(pos.y, h);
    plant();
    canvas.style.transform = `translate3d(${pos.x - half}px, ${pos.y - half}px, 0)`;
    draw();
  };
  if (opts.reduced) {
    const ro = new ResizeObserver(() => { placed = false; size(host.clientWidth, host.clientHeight); });
    ro.observe(host);
    return () => ro.disconnect();
  }
  let last: PointerEvent | null = null;
  const locate = () => {
    if (!last) return;
    const b = host.getBoundingClientRect();
    const x = last.clientX - b.left, y = last.clientY - b.top;
    pointer = x > 0 && y > 0 && x < b.width && y < b.height ? { x, y } : null;
  };
  const move = (e: PointerEvent) => { if (e.pointerType !== 'touch' || e.type === 'pointerdown') { last = e; locate(); } };
  window.addEventListener('pointermove', move, { passive: true });
  const down = (e: PointerEvent) => {
    move(e);
    const b = host.getBoundingClientRect();
    if (opts.onFix && !fx.busy() && Math.hypot(e.clientX - b.left - pos.x, e.clientY - b.top - pos.y) < rig.span * s * 0.42) { fx.smash(); opts.onFix(); }
  };
  window.addEventListener('pointerdown', down, { passive: true });
  window.addEventListener('scroll', locate, { passive: true });
  const stop = frameLoop(host, frame, size);
  return () => {
    stop();
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerdown', down);
    window.removeEventListener('scroll', locate);
  };
}
