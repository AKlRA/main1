import { damp, frameLoop, ramp } from '../scenes/loop';

type V = [number, number, number];
/** Four corners, which of its four edges are inked, and a tone from bare paper (0) to solid (3). */
interface Face { p: [V, V, V, V]; e: [number, number, number, number]; fill: number; /** Drawn after everything on a lower level; within a level, far before near. */ on?: number }
interface Note { at: V; text: string; dx: number; dy: number }
interface Model { faces: Face[]; notes: Note[]; spans: { a: V; b: V; text: string }[] }

const FILLS = [[255, 255, 255], [223, 231, 255], [188, 203, 255], [31, 63, 238]];
const ALL: Face['e'] = [1, 1, 1, 1];

const box = (x: number, y: number, z: number, w: number, h: number, d: number, fill = 0): Face[] => {
  const a = x - w / 2, b = x + w / 2, c = y, e = y + h, f = z - d / 2, g = z + d / 2;
  const q = (p: Face['p'], t = fill): Face => ({ p, e: ALL, fill: t });
  const side = fill === 3 ? 3 : Math.min(2, fill + 1);
  return [
    q([[a, e, f], [b, e, f], [b, e, g], [a, e, g]]), q([[a, c, f], [b, c, f], [b, c, g], [a, c, g]]),
    q([[a, c, g], [b, c, g], [b, e, g], [a, e, g]], side), q([[a, c, f], [b, c, f], [b, e, f], [a, e, f]], side),
    q([[a, c, f], [a, c, g], [a, e, g], [a, e, f]], side), q([[b, c, f], [b, c, g], [b, e, g], [b, e, f]], side),
  ];
};
/** A profile turned on a lathe. Only the rings and a few seams are inked. */
const lathe = (prof: [number, number, number?][], n: number, x = 0, z = 0): Face[] => {
  const out: Face[] = [];
  for (let i = 0; i < prof.length - 1; i++) for (let j = 0; j < n; j++) {
    const [r0, y0, f = 0] = prof[i], [r1, y1] = prof[i + 1];
    const a = (j / n) * Math.PI * 2, b = ((j + 1) / n) * Math.PI * 2;
    const p = (r: number, y: number, t: number): V => [x + Math.cos(t) * r, y, z + Math.sin(t) * r];
    out.push({ p: [p(r0, y0, a), p(r0, y0, b), p(r1, y1, b), p(r1, y1, a)], e: [1, 0, 1, j % (n / 4) === 0 ? 0.55 : 0.1], fill: f });
  }
  return out;
};
const move = (faces: Face[], fn: (v: V) => V): Face[] => faces.map((f) => ({ ...f, p: f.p.map(fn) as Face['p'] }));

const level = (n: number, faces: Face[]): Face[] => faces.map((f) => ({ ...f, on: n }));

const discover = (): Model => {
  const f = level(0, box(0, -0.62, 0, 2.1, 0.06, 1.5));
  const node = (x: number, z: number, w: number, fill = 0) => f.push(...level(2, box(x, -0.56, z, w, 0.12, w * 0.62, fill)));
  const wire = (x0: number, z0: number, x1: number, z1: number) => f.push(...level(1, box((x0 + x1) / 2, -0.56, (z0 + z1) / 2, Math.abs(x1 - x0) + 0.02, 0.015, Math.abs(z1 - z0) + 0.02, 3)));
  wire(0, -0.5, 0, -0.2); wire(-0.7, -0.2, 0.7, -0.2);
  [-0.7, 0, 0.7].forEach((x) => { wire(x, -0.2, x, 0.05); wire(x, 0.05, x, 0.5); node(x, 0.02, 0.38, x ? 0 : 1); node(x, 0.5, 0.3); });
  node(0, -0.52, 0.46, 3);
  // The magnifying glass hangs over the map at an angle.
  const n = 28, R = 0.5, r = 0.41, h = 0.07, glass: Face[] = [];
  for (let j = 0; j < n; j++) {
    const a = (j / n) * Math.PI * 2, b = ((j + 1) / n) * Math.PI * 2;
    const p = (q: number, y: number, t: number): V => [Math.cos(t) * q, y, Math.sin(t) * q];
    glass.push({ p: [p(R, h, a), p(R, h, b), p(r, h, b), p(r, h, a)], e: [1, 0, 1, 0], fill: 0 }, { p: [p(R, 0, a), p(R, 0, b), p(R, h, b), p(R, h, a)], e: [1, 0, 1, 0.12], fill: 2 }, { p: [p(r, 0, a), p(r, 0, b), p(r, h, b), p(r, h, a)], e: [1, 0, 1, 0.12], fill: 1 });
  }
  glass.push(...box(R + 0.12, 0, 0, 0.24, h, 0.07, 1), ...box(R + 0.6, -0.015, 0, 0.74, 0.1, 0.13, 3));
  const c = Math.cos(-0.62), s = Math.sin(-0.62), q = Math.cos(0.2), t = Math.sin(0.2);
  f.push(...level(3, move(glass, ([x, y, z]) => { const X = x * q - y * t, Y = x * t + y * q; return [X * c - z * s - 0.12, Y + 0.36, X * s + z * c + 0.12]; })));
  return { faces: f, notes: [{ at: [-0.05, -0.44, -0.52], text: 'goals', dx: -120, dy: -70 }, { at: [0.7, -0.44, 0.02], text: 'site map', dx: 74, dy: -46 }, { at: [-0.7, -0.44, 0.5], text: 'limits', dx: -56, dy: 52 }], spans: [{ a: [-1.05, -0.62, 0.95], b: [1.05, -0.62, 0.95], text: 'scope' }] };
};
const design = (): Model => {
  const f = level(0, box(0, -0.72, 0, 1.7, 0.04, 1.24, 1));
  const at = (y: number, l: [number, number, number, number, number?][]) => l.forEach(([x, z, w, d, c = 0]) => f.push(...level(y < 0 ? 1 : y < 0.5 ? 2 : 3, box(x, y, z, w, 0.035, d, c))));
  at(-0.28, [[0, -0.5, 1.5, 0.12], [-0.3, -0.13, 0.9, 0.42, 1], [0.49, -0.13, 0.52, 0.42, 2], [-0.51, 0.4, 0.48, 0.34], [0, 0.4, 0.48, 0.34], [0.51, 0.4, 0.48, 0.34]]);
  at(0.16, [[-0.62, -0.5, 0.16, 0.06, 3], [0.3, -0.5, 0.14, 0.03, 3], [0.5, -0.5, 0.14, 0.03, 3], [-0.38, -0.24, 0.66, 0.06, 3], [-0.46, -0.13, 0.5, 0.06, 3], [-0.51, 0.34, 0.34, 0.03, 3], [-0.51, 0.42, 0.28, 0.03, 3], [0, 0.34, 0.34, 0.03, 3], [0, 0.42, 0.28, 0.03, 3], [0.51, 0.34, 0.34, 0.03, 3], [0.51, 0.42, 0.28, 0.03, 3]]);
  at(0.56, [[-0.56, 0.02, 0.32, 0.12, 3]]);
  // A pointer about to press the button.
  const arrow: [number, number][] = [[0, 0], [0.2, 0.09], [0.11, 0.12], [0.08, 0.22]];
  const lift = 0.8, up = (y: number) => arrow.map(([x, z]) => [x - 0.52, y, z + 0.02] as V) as Face['p'];
  f.push({ p: up(lift), e: ALL, fill: 0, on: 4 }, { p: up(lift + 0.05), e: ALL, fill: 0, on: 4 });
  return { faces: f, notes: [{ at: [0.85, -0.72, -0.62], text: 'wireframe', dx: 48, dy: -34 }, { at: [0.51, 0.18, 0.34], text: 'type', dx: 92, dy: -20 }, { at: [-0.72, 0.6, 0.02], text: 'prototype', dx: -52, dy: -50 }], spans: [{ a: [-0.85, -0.72, 0.8], b: [0.85, -0.72, 0.8], text: '1440' }, { a: [-1, -0.72, 0.62], b: [-1, 0.6, 0.62], text: '4 layers' }] };
};
const engineer = (): Model => {
  const f = level(0, box(0, -0.42, 0, 2, 0.08, 2));
  f.push(...level(2, box(0, -0.3, 0, 0.96, 0.17, 0.96, 1)), ...level(3, box(0, -0.13, 0, 0.62, 0.05, 0.62, 3)));
  for (let i = 0; i < 7; i++) {
    const t = (i - 3) * 0.13;
    [[t, 0.55], [t, -0.55]].forEach(([x, z]) => f.push(...box(x, -0.34, z, 0.055, 0.1, 0.16)));
    [[0.55, t], [-0.55, t]].forEach(([x, z]) => f.push(...box(x, -0.34, z, 0.16, 0.1, 0.055)));
  }
  [[-0.26, 0.8, 0.02, 0.36], [0, 0.8, 0.02, 0.36], [0.26, 0.8, 0.02, 0.36], [0.8, -0.13, 0.36, 0.02], [0.8, 0.13, 0.36, 0.02], [-0.8, 0.26, 0.36, 0.02], [-0.8, 0, 0.36, 0.02], [0.13, -0.8, 0.02, 0.36]].forEach(([x, z, w, d]) => f.push(...level(1, box(x, -0.34, z, w, 0.012, d, 3))));
  f.push(...lathe([[0, 0.02], [0.13, 0.02, 1], [0.13, -0.34]], 16, 0.78, -0.78), ...lathe([[0, -0.06], [0.1, -0.06, 1], [0.1, -0.34]], 16, 0.46, -0.82));
  f.push(...box(-0.76, -0.34, -0.7, 0.3, 0.14, 0.42, 1), ...box(-0.74, -0.34, 0.72, 0.34, 0.1, 0.2, 2), ...box(0.76, -0.34, 0.74, 0.26, 0.2, 0.3));
  return { faces: f, notes: [{ at: [0, -0.08, 0], text: 'your product', dx: 60, dy: -128 }, { at: [0.76, -0.14, 0.74], text: 'integrations', dx: 52, dy: 54 }, { at: [-0.76, -0.2, -0.7], text: 'data', dx: -56, dy: -56 }], spans: [{ a: [-1, -0.42, 1.18], b: [1, -0.42, 1.18], text: 'one system' }] };
};
const launch = (): Model => {
  const f = [...level(0, box(0, -1.02, 0, 1.5, 0.06, 1.5)), ...level(1, box(0, -0.96, 0, 0.8, 0.05, 0.8, 1))];
  f.push(...lathe([[0.02, 1.16, 3], [0.1, 0.99, 3], [0.19, 0.78], [0.25, 0.52], [0.275, 0.2], [0.27, -0.18, 1], [0.24, -0.5, 3], [0.2, -0.58, 2], [0.13, -0.6, 0], [0.2, -0.76]], 20));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.5, c = Math.cos(a), s = Math.sin(a), n = 0.02;
    const at = (r: number, y: number, o: number): V => [c * r - s * o, y, s * r + c * o];
    const prof: [number, number][] = [[0.25, -0.12], [0.55, -0.56], [0.55, -0.84], [0.22, -0.52]];
    for (const o of [-n, n]) f.push({ p: prof.map(([r, y]) => at(r, y, o)) as Face['p'], e: ALL, fill: i % 2 ? 1 : 2 });
    f.push({ p: [at(0.25, -0.12, -n), at(0.25, -0.12, n), at(0.55, -0.56, n), at(0.55, -0.56, -n)], e: ALL, fill: 0 }, { p: [at(0.55, -0.56, -n), at(0.55, -0.56, n), at(0.55, -0.84, n), at(0.55, -0.84, -n)], e: ALL, fill: 0 });
  }
  // Porthole, and the tower that holds it until the last second.
  for (let j = 0; j < 14; j++) {
    const a = (j / 14) * Math.PI * 2, b = ((j + 1) / 14) * Math.PI * 2;
    const p = (r: number, t: number): V => [Math.sin(0.4) * 0.3 + Math.cos(t) * r * Math.cos(0.4), 0.36 + Math.sin(t) * r, Math.cos(0.4) * 0.3 - Math.cos(t) * r * Math.sin(0.4)];
    f.push({ p: [p(0.1, a), p(0.1, b), p(0.06, b), p(0.06, a)], e: [1, 0, 1, 0], fill: 0 }, { p: [p(0.06, a), p(0.06, b), p(0, b), p(0, a)], e: [0, 0, 0, 0], fill: 3 });
  }
  for (let i = 0; i < 6; i++) f.push(...box(-0.6, -0.96 + i * 0.3, -0.42, 0.2, 0.025, 0.2, 2));
  [[-0.7, -0.52], [-0.5, -0.52], [-0.7, -0.32], [-0.5, -0.32]].forEach(([x, z]) => f.push(...box(x, -0.96, z, 0.025, 1.54, 0.025)));
  return { faces: f, notes: [{ at: [0.05, 1.1, 0], text: 'live', dx: 66, dy: -8 }, { at: [0.22, 0.36, 0.28], text: 'monitored', dx: 84, dy: -8 }, { at: [0.5, -0.7, 0.24], text: 'search ready', dx: 60, dy: 22 }], spans: [{ a: [0.95, -0.76, -0.5], b: [0.95, 1.16, -0.5], text: 'v1.0' }] };
};

export interface Blueprint { show: (i: number) => void; dispose: () => void }

/** Four drawings made of the same sheets of paper, so any one of them can fold itself into the next. */
export function blueprint(canvas: HTMLCanvasElement, first: number, reduced: boolean): Blueprint {
  const ctx = canvas.getContext('2d')!;
  const models = [discover(), design(), engineer(), launch()];
  const N = Math.max(...models.map((m) => m.faces.length));
  // Spare sheets fold away to a point inside the drawing.
  const sets = models.map((m) => Array.from({ length: N }, (_, i): Face & { a: number } => {
    const f = m.faces[i % m.faces.length];
    if (i < m.faces.length) return { ...f, a: 1 };
    const c = [0, 1, 2].map((k) => f.p.reduce((t, v) => t + v[k] / 4, 0)) as V;
    return { p: [c, c, c, c], e: f.e, fill: f.fill, on: f.on, a: 0 };
  }));
  const now = sets[first].map((f) => ({ p: f.p.map((v) => [...v]) as Face['p'], e: [...f.e], c: [...FILLS[f.fill]], a: f.a, on: f.on ?? 2 }));
  let from = now.map((f) => ({ p: f.p.map((v) => [...v]) as Face['p'], e: [...f.e], c: [...f.c], a: f.a, on: f.on }));
  const delay = Array.from({ length: N }, (_, i) => (Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1) * 0.42);
  let to = first, t = reduced ? 1 : 1.0001, notes = reduced ? 1 : 0;
  let W = 1, H = 1, d = 1, yaw = 0.6, pitch = 0.5, px = 0, py = 0, gx = 0, gy = 0, time = 0;

  const flat = (v: V): V => {
    const c = Math.cos(yaw), s = Math.sin(yaw), x = v[0] * c - v[2] * s, z = v[0] * s + v[2] * c;
    const q = Math.cos(pitch), r = Math.sin(pitch), y = v[1] * q - z * r, w = v[1] * r + z * q;
    const k = (Math.min(W, H) * 0.335 * 5.2) / (5.2 - w);
    return [W / 2 + x * k, H * 0.47 - y * k, w];
  };
  const draw = () => {
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // The sheet it stands on.
    const g = 1.5, y = -1.1;
    for (let i = -4; i <= 4; i++) {
      const q = (i / 4) * g;
      ctx.strokeStyle = `rgba(31,63,238,${Math.abs(i) === 4 ? 0.4 : 0.13})`; ctx.lineWidth = 1;
      for (const [a, b] of [[[q, y, -g], [q, y, g]], [[-g, y, q], [g, y, q]]] as [V, V][]) { const A = flat(a), B = flat(b); ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke(); }
    }
    const order = now.map((f) => { const q = f.p.map(flat); return { f, q, z: f.on * 100 + q[0][2] + q[1][2] + q[2][2] + q[3][2] }; }).filter((o) => o.f.a > 0.01).sort((a, b) => a.z - b.z);
    for (const { f, q } of order) {
      ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); for (let i = 1; i < 4; i++) ctx.lineTo(q[i][0], q[i][1]); ctx.closePath();
      ctx.fillStyle = `rgba(${f.c[0] | 0},${f.c[1] | 0},${f.c[2] | 0},${f.a * 0.96})`; ctx.fill();
      ctx.lineWidth = 0.6; ctx.strokeStyle = ctx.fillStyle; ctx.stroke();
      ctx.lineWidth = Math.max(1, Math.min(W, H) / 520);
      for (let i = 0; i < 4; i++) if (f.e[i] * f.a > 0.04) { const a = q[i], b = q[(i + 1) % 4]; ctx.strokeStyle = `rgba(31,63,238,${f.e[i] * f.a})`; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
    }
    if (notes < 0.01) return;
    const m = models[to], size = Math.max(11, Math.min(14, W / 42)), far = Math.min(1, Math.min(W, H * 1.35) / 560);
    ctx.font = `500 ${size}px 'Host Grotesk Variable', sans-serif`; ctx.textBaseline = 'middle'; ctx.lineWidth = 1;
    const label = (s: string, x: number, y0: number, a: number, align: CanvasTextAlign) => {
      ctx.textAlign = align; ctx.globalAlpha = a;
      const w = ctx.measureText(s).width; ctx.fillStyle = 'rgba(244,246,251,.86)'; ctx.fillRect(align === 'left' ? x - 3 : align === 'right' ? x - w - 3 : x - w / 2 - 3, y0 - size * 0.7, w + 6, size * 1.4);
      ctx.fillStyle = '#1f3fee'; ctx.fillText(s, x, y0); ctx.globalAlpha = 1;
    };
    ctx.strokeStyle = '#1f3fee';
    m.spans.forEach((s, i) => {
      const k = ramp(i * 0.12, 0.6 + i * 0.12, notes), A = flat(s.a), B = flat(s.b), mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
      const l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = (-(B[1] - A[1]) / l) * 5, ny = ((B[0] - A[0]) / l) * 5;
      ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.moveTo(mx + (A[0] - mx) * k, my + (A[1] - my) * k); ctx.lineTo(mx + (B[0] - mx) * k, my + (B[1] - my) * k);
      if (k > 0.98) for (const P of [A, B]) { ctx.moveTo(P[0] - nx, P[1] - ny); ctx.lineTo(P[0] + nx, P[1] + ny); }
      ctx.stroke(); label(s.text, mx, my, k, 'center');
    });
    m.notes.forEach((n, i) => {
      const k = ramp(0.2 + i * 0.13, 0.62 + i * 0.13, notes); if (k <= 0) return;
      const A = flat(n.at), y0 = A[1] + n.dy * far, e = Math.sign(n.dx) * 18 * far, room = ctx.measureText(n.text).width + Math.abs(e) + 8;
      const x = Math.max(n.dx < 0 ? room : 0, Math.min(n.dx > 0 ? W - room : W, A[0] + n.dx * far));
      ctx.globalAlpha = 1; ctx.fillStyle = '#1f3fee'; ctx.fillRect(A[0] - 2.5, A[1] - 2.5, 5, 5);
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(A[0] + (x - A[0]) * k, A[1] + (y0 - A[1]) * k); if (k > 0.96) ctx.lineTo(x + e, y0); ctx.stroke();
      label(n.text, x + e + Math.sign(n.dx) * 5, y0, ramp(0.7, 1, k), n.dx > 0 ? 'left' : 'right');
    });
  };
  const step = () => {
    const B = sets[to];
    now.forEach((f, i) => {
      const k = ramp(delay[i], delay[i] + 0.58, t), A = from[i], C = B[i], arc = Math.sin(k * Math.PI) * 0.16;
      for (let j = 0; j < 4; j++) { for (let q = 0; q < 3; q++) f.p[j][q] = A.p[j][q] + (C.p[j][q] - A.p[j][q]) * k; f.p[j][1] += arc; f.e[j] = A.e[j] + (C.e[j] - A.e[j]) * k; }
      for (let q = 0; q < 3; q++) f.c[q] = A.c[q] + (FILLS[C.fill][q] - A.c[q]) * k;
      f.a = A.a + (C.a - A.a) * k;
      f.on = Math.round(A.on + ((C.on ?? 2) - A.on) * k);
    });
  };
  const move = (e: PointerEvent) => { if (e.pointerType === 'touch') return; const b = canvas.getBoundingClientRect(); gx = Math.max(-1, Math.min(1, (e.clientX - b.left - b.width / 2) / window.innerWidth * 2)); gy = Math.max(-1, Math.min(1, (e.clientY - b.top - b.height / 2) / window.innerHeight * 2)); };
  window.addEventListener('pointermove', move, { passive: true });
  const stop = frameLoop(canvas, (dt) => {
    if (reduced) return;
    time += dt;
    px = damp(px, gx, 3, dt); py = damp(py, gy, 3, dt);
    yaw = 0.62 + Math.sin(time * 0.24) * 0.24 + px * 0.55; pitch = 0.5 + py * 0.2;
    if (t < 1) { t = Math.min(1, t + dt / 1.25); step(); }
    notes = t < 0.82 ? Math.max(0, notes - dt * 5) : Math.min(1.2, notes + dt * 0.95);
    draw();
  }, (w, h) => { W = w; H = h; d = Math.min(window.devicePixelRatio || 1, 2); canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); draw(); });
  return {
    show(i) {
      if (i === to) return;
      from = now.map((f) => ({ p: f.p.map((v) => [...v]) as Face['p'], e: [...f.e], c: [...f.c], a: f.a, on: f.on }));
      to = i; t = 0;
      if (reduced) { t = 1; step(); draw(); }
    },
    dispose() { stop(); window.removeEventListener('pointermove', move); },
  };
}
