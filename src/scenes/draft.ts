import { frameLoop, ramp } from './loop';

export type P = [number, number];
/** The drafting grid, in px. Everything drawn lands on it. */
export const G = 20;
const S2 = Math.SQRT2;
const snap = (v: number, s = G) => Math.round(v / s) * s;
const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export interface Shape { d: string; /** Thickness of an open line; closed shapes are filled. */ stroke: number; raw: P[]; corners: P[]; closed: boolean; angles: number[]; radius: number; round: boolean; length: number; born: number }

/** Ramer-Douglas-Peucker: the fewest points that still describe the line. */
const simplify = (pts: P[], eps: number): P[] => {
  if (pts.length < 3) return pts;
  const a = pts[0], b = pts[pts.length - 1], l = dist(a, b) || 1;
  let far = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], q = l < 2 ? dist(p, a) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / l;
    if (q > far) { far = q; at = i; }
  }
  return far > eps ? [...simplify(pts.slice(0, at + 1), eps).slice(0, -1), ...simplify(pts.slice(at), eps)] : [a, b];
};
const eighth = (a: P, b: P) => ((Math.round(Math.atan2(b[1] - a[1], b[0] - a[0]) / (Math.PI / 4)) % 8) + 8) % 8;

/** A path through the corners with every corner rounded, as SVG path data. */
const path = (pts: P[], r: number, closed: boolean) => {
  const n = pts.length, f = (v: number) => +v.toFixed(2);
  let d = '';
  pts.forEach((p, i) => {
    if (!closed && (i === 0 || i === n - 1)) { d += `${i ? 'L' : 'M'}${f(p[0])} ${f(p[1])}`; return; }
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n], la = dist(a, p), lb = dist(b, p);
    const u: P = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], v: P = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2;
    const t = Math.min(r / Math.tan(half), la * 0.48, lb * 0.48), q = t * Math.tan(half);
    d += `${i ? 'L' : 'M'}${f(p[0] + u[0] * t)} ${f(p[1] + u[1] * t)}A${f(q)} ${f(q)} 0 0 ${u[0] * v[1] - u[1] * v[0] < 0 ? 1 : 0} ${f(p[0] + v[0] * t)} ${f(p[1] + v[1] * t)}`;
  });
  return d + (closed ? 'Z' : '');
};

/** Turns a loose freehand line into geometry: edges at multiples of 45 degrees, corners on the grid, one radius. */
export function engineerShape(raw: P[]): Shape | null {
  let len = 0;
  for (let i = 1; i < raw.length; i++) len += dist(raw[i - 1], raw[i]);
  const xs = raw.map((p) => p[0]), ys = raw.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), diag = Math.hypot(x1 - x0, y1 - y0);
  if (diag < 8) return null;
  const made = (corners: P[], closed: boolean, radius: number): Shape => {
    const seen = new Set<number>();
    corners.forEach((p, i) => { if (closed || i < corners.length - 1) seen.add((eighth(p, corners[(i + 1) % corners.length]) % 4) * 45); });
    return { d: path(corners, radius, closed), stroke: closed ? 0 : G * 0.8, raw, corners, closed, angles: [...seen].sort((a, b) => a - b), radius, round: false, length: 0, born: 0 };
  };
  if (dist(raw[0], raw[raw.length - 1]) > Math.max(26, len * 0.2)) {
    const line = simplify(raw, Math.max(7, diag * 0.07));
    const out: P[] = [[snap(line[0][0]), snap(line[0][1])]];
    let last = -1;
    for (let i = 1; i < line.length; i++) {
      const e = eighth(line[i - 1], line[i]), a = (e * Math.PI) / 4, diagonal = e % 2 === 1, unit = diagonal ? G * S2 : G;
      const l = Math.max(unit, snap(dist(line[i - 1], line[i]), unit)), p = e === last ? out.pop()! : out[out.length - 1], from = e === last ? out[out.length - 1] : p, extra = e === last ? dist(from, p) : 0;
      out.push([from[0] + Math.cos(a) * (l + extra), from[1] + Math.sin(a) * (l + extra)]);
      last = e;
    }
    return made(out.map(([x, y]) => [snap(x, 1), snap(y, 1)]), false, G);
  }
  // Closed. A line that keeps its distance from the middle is a circle.
  const cx = xs.reduce((a, b) => a + b, 0) / raw.length, cy = ys.reduce((a, b) => a + b, 0) / raw.length;
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, rs = raw.map((p) => Math.hypot(p[0] - mx, p[1] - my)), mean = rs.reduce((a, b) => a + b, 0) / rs.length;
  const wobble = Math.sqrt(rs.reduce((a, b) => a + (b - mean) ** 2, 0) / rs.length) / mean;
  if (wobble < 0.085) {
    const r = Math.max(G / 2, snap(mean, G / 2)), x = snap(mx, G / 2), y = snap(my, G / 2);
    return { d: `M${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}Z`, stroke: 0, raw, corners: [[x, y]], closed: true, angles: [], radius: r, round: true, length: 0, born: 0 };
  }
  let start = 0;
  raw.forEach((p, i) => { if (Math.hypot(p[0] - cx, p[1] - cy) > Math.hypot(raw[start][0] - cx, raw[start][1] - cy)) start = i; });
  const loop = [...raw.slice(start), ...raw.slice(0, start), raw[start]];
  const rough = simplify(loop, diag * 0.075);
  let edges = rough.slice(0, -1).map((p, i) => ({ e: eighth(p, rough[i + 1]), l: dist(p, rough[i + 1]), m: [(p[0] + rough[i + 1][0]) / 2, (p[1] + rough[i + 1][1]) / 2] as P })).filter((q) => q.l > diag * 0.09);
  // Neighbours that run the same way are one edge; an edge that doubles back is a slip of the hand.
  for (let again = true; again && edges.length > 2;) {
    again = false;
    for (let i = 0; i < edges.length; i++) {
      const j = (i + 1) % edges.length, a = edges[i], b = edges[j];
      if (a.e === b.e) { const l = a.l + b.l; edges[i] = { e: a.e, l, m: [(a.m[0] * a.l + b.m[0] * b.l) / l, (a.m[1] * a.l + b.m[1] * b.l) / l] }; edges.splice(j, 1); again = true; break; }
      if ((a.e + 4) % 8 === b.e) { edges = edges.filter((q) => q !== (a.l < b.l ? a : b)); again = true; break; }
    }
  }
  const lines = edges.map(({ e, m }) => { const a = (e * Math.PI) / 4, n: P = [-Math.sin(a), Math.cos(a)], c = n[0] * m[0] + n[1] * m[1]; return { n, c: e % 2 ? snap(c * S2) / S2 : snap(c), e }; });
  let corners = lines.map((b, i) => {
    const a = lines[(i - 1 + lines.length) % lines.length], q = a.n[0] * b.n[1] - a.n[1] * b.n[0];
    return [(a.c * b.n[1] - b.c * a.n[1]) / q, (a.n[0] * b.c - b.n[0] * a.c) / q] as P;
  });
  const sound = corners.length > 2 && corners.every((p, i) => { const b = corners[(i + 1) % corners.length]; return Number.isFinite(p[0] + p[1]) && dist(p, b) >= G * 0.7 && eighth(p, b) === lines[i].e && Math.hypot(p[0] - mx, p[1] - my) < diag; });
  if (!sound) { const a = snap(x0), b = snap(y0), c = Math.max(a + G, snap(x1)), e = Math.max(b + G, snap(y1)); corners = [[a, b], [c, b], [c, e], [a, e]]; }
  const least = Math.min(...corners.map((p, i) => dist(p, corners[(i + 1) % corners.length])));
  return made(corners, true, least >= G * 3 ? G : least >= G * 1.4 ? G / 2 : G / 4);
}

/** Two marks it draws by itself until someone picks up the pen. Points are in grid squares from the middle. */
const DEMOS: { turns: number; strokes: P[][] }[] = [
  { turns: 4, strokes: [[[-7.8, 0.1], [-4.9, -3.1], [-1.1, -2.9], [-3.9, 0.2]], [[-2.1, 1.2], [-1.0, 0.1], [-0.1, 1.1], [-1.1, 2.1]]] },
  { turns: 6, strokes: [[[-1.1, -7.9], [1.0, -8.1], [1.1, -4.2], [-0.9, -4.0]], [[2, 0], [1.4, 1.4], [0, 2], [-1.4, 1.4], [-2, 0], [-1.4, -1.4], [0, -2], [1.4, -1.4]]] },
  { turns: 8, strokes: [[[-0.2, -3.2], [2.1, -5.1], [2.0, -8.2], [-0.1, -6.2]]] },
];

export interface Readout { input: string; output: string; angles: string; radius: string; ms: string }
export interface Board { turns: (n: number) => void; undo: () => void; clear: () => void; svg: () => string | null; dispose: () => void }

/** A drafting board. Draw loosely; on release the line becomes geometry, is repeated around the middle, and is inked in. */
export function board(canvas: HTMLCanvasElement, opts: { reduced: boolean; onShape: (r: Readout) => void; onUser: () => void; onTurns: (n: number) => void; onCount: (n: number) => void }): Board {
  const ctx = canvas.getContext('2d')!;
  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  let W = 1, H = 1, d = 1, now = 0, turns = 4, shapes: Shape[] = [], pen: P[] | null = null, user = false, fade = 1, leaving = false;
  const at = { x: -1, y: -1, gx: -1, gy: -1, on: 0 };
  const mid = (): P => [snap(W / 2), snap(H / 2)];
  const count = () => opts.onCount(shapes.length);

  const commit = (raw: P[]) => {
    const t0 = performance.now(), s = engineerShape(raw), ms = performance.now() - t0;
    if (!s) return;
    probe.setAttribute('d', s.d);
    s.length = probe.getTotalLength(); s.born = opts.reduced ? now - 9 : now;
    shapes.push(s); count();
    opts.onShape({
      input: `${raw.length} points, freehand`,
      output: s.round ? 'Circle' : s.closed ? `${s.corners.length} corners, closed` : `${s.corners.length - 1} ${s.corners.length === 2 ? 'line' : 'lines'}, open`,
      angles: s.angles.length ? s.angles.map((a) => `${a}°`).join('  ') : '360°', radius: `R ${s.radius}`, ms: `${Math.max(0.1, ms).toFixed(1)} ms`,
    });
  };

  // The board draws by itself at first.
  let demo = 0, stroke = 0, u = -0.5, trail: P[] = [];
  const along = (pts: P[], v: number): P => {
    const loop = [...pts, pts[0]], l = loop.slice(1).map((p, i) => dist(loop[i], p)), sum = l.reduce((a, b) => a + b, 0);
    let q = Math.max(0, Math.min(1, v)) * sum, i = 0;
    while (i < l.length - 1 && q > l[i]) q -= l[i++];
    const a = loop[i], b = loop[i + 1], k = q / l[i], e = 0.5 * k + 0.5 * k * k * (3 - 2 * k);
    const wob = Math.sin(v * 31) * 0.12 + Math.sin(v * 17 + 1) * 0.1, m = mid(), z = Math.min(1, Math.min(W, H) / 400) * G;
    return [m[0] + (a[0] + (b[0] - a[0]) * e + wob) * z, m[1] + (a[1] + (b[1] - a[1]) * e + wob * 0.8) * z];
  };
  const play = (dt: number) => {
    const D = DEMOS[demo], S = D.strokes[stroke];
    if (!S) {
      u += dt;
      if (u > 3.6) leaving = true;
      if (u > 4.3) { shapes = []; count(); leaving = false; fade = 1; demo = (demo + 1) % DEMOS.length; stroke = 0; u = -0.7; turns = DEMOS[demo].turns; opts.onTurns(turns); }
      return;
    }
    u += dt / 1.5;
    const p = along(S, u <= 0 ? 0 : u);
    at.gx = p[0]; at.gy = p[1]; at.on = 1;
    if (u >= 0 && u <= 1) { trail.push(p); pen = trail; }
    if (u > 1) { pen = null; commit(trail); trail = []; stroke++; u = stroke < D.strokes.length ? -1 : 0; }
  };

  const outline = (s: Shape, k: number) => { ctx.setLineDash([s.length * k, s.length]); ctx.stroke(new Path2D(s.d)); ctx.setLineDash([]); };
  const text = (t: string, x: number, y: number, align: CanvasTextAlign = 'left') => { ctx.textAlign = align; ctx.fillText(t, x, y); };
  const draw = () => {
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H);
    const [mx, my] = mid();
    ctx.lineWidth = 1;
    for (const [every, a] of [[G, 0.06], [G * 5, 0.13]]) {
      ctx.strokeStyle = `rgba(31,63,238,${a})`; ctx.beginPath();
      for (let x = mx % every; x < W; x += every) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); }
      for (let y = my % every; y < H; y += every) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
      ctx.stroke();
    }
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = '#1f3fee'; ctx.beginPath(); ctx.moveTo(mx - 7, my); ctx.lineTo(mx + 7, my); ctx.moveTo(mx, my - 7); ctx.lineTo(mx, my + 7); ctx.stroke();
    ctx.font = "500 12px 'Host Grotesk Variable', sans-serif"; ctx.textBaseline = 'middle';
    ctx.globalAlpha = fade;
    shapes.forEach((s, i) => {
      const a = now - s.born, last = i === shapes.length - 1, p2 = new Path2D(s.d);
      // Inked copies first, so the working drawing stays on top.
      for (let j = turns - 1; j >= 0; j--) {
        const w = j * (0.5 / turns), k = ramp(0.25 + w * 1.4, 1.05 + w * 1.4, a), f = ramp(1 + w * 1.4, 1.35 + w * 1.4, a);
        if (k <= 0) continue;
        ctx.save(); ctx.translate(mx, my); ctx.rotate((j / turns) * Math.PI * 2); ctx.translate(-mx, -my);
        if (s.stroke) { ctx.lineWidth = 1.5; ctx.strokeStyle = '#1f3fee'; if (f < 1) outline(s, k); if (f > 0) { ctx.lineWidth = s.stroke * f; ctx.stroke(p2); } }
        else { if (f > 0) { ctx.save(); ctx.globalAlpha *= f; ctx.fillStyle = '#1f3fee'; ctx.fill(p2); ctx.restore(); } ctx.lineWidth = 1.5; ctx.strokeStyle = '#1f3fee'; outline(s, k); }
        ctx.restore();
      }
      if (!last) return;
      const show = ramp(0, 0.3, a) * (1 - ramp(4.5, 5.5, a) * (user ? 0.6 : 0));
      if (show <= 0) return;
      ctx.save(); ctx.globalAlpha *= show;
      // Construction: the hand's line, the rules through each corner, a dimension and the radius.
      ctx.strokeStyle = 'rgba(69,76,102,.7)'; ctx.setLineDash([1, 5]); ctx.lineWidth = 1.4; ctx.beginPath(); s.raw.forEach((p, k) => (k ? ctx.lineTo(...p) : ctx.moveTo(...p))); if (s.closed) ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
      const cs: P[] = s.round ? [[s.corners[0][0] - s.radius, s.corners[0][1] - s.radius], [s.corners[0][0] + s.radius, s.corners[0][1] + s.radius]] : s.corners;
      const sweep = ramp(0, 0.7, a);
      ctx.strokeStyle = 'rgba(31,63,238,.3)'; ctx.lineWidth = 1; ctx.beginPath();
      [...new Set(cs.map((p) => p[0]))].forEach((x) => { ctx.moveTo(x, 0); ctx.lineTo(x, H * sweep); });
      [...new Set(cs.map((p) => p[1]))].forEach((y) => { ctx.moveTo(0, y); ctx.lineTo(W * sweep, y); });
      ctx.stroke();
      const n = ramp(0.8, 1.2, a);
      ctx.globalAlpha *= n; ctx.fillStyle = '#1f3fee'; ctx.strokeStyle = '#1f3fee';
      cs.forEach((p) => ctx.fillRect(p[0] - 2.5, p[1] - 2.5, 5, 5));
      if (s.round) { const [x, y] = s.corners[0]; text(`R ${s.radius}`, x + s.radius + 12, y - s.radius - 10); }
      else {
        // Dimension the longest edge, on its outer side.
        let b = 0; const m = s.corners.length, E = s.closed ? m : m - 1;
        for (let k = 1; k < E; k++) if (dist(s.corners[k], s.corners[(k + 1) % m]) > dist(s.corners[b], s.corners[(b + 1) % m])) b = k;
        const A = s.corners[b], B = s.corners[(b + 1) % m], l = dist(A, B), cx = cs.reduce((t, p) => t + p[0], 0) / m, cy = cs.reduce((t, p) => t + p[1], 0) / m;
        let nx = -(B[1] - A[1]) / l, ny = (B[0] - A[0]) / l; if (nx * ((A[0] + B[0]) / 2 - cx) + ny * ((A[1] + B[1]) / 2 - cy) < 0) { nx = -nx; ny = -ny; }
        ctx.beginPath(); ctx.moveTo(A[0] + nx * 6, A[1] + ny * 6); ctx.lineTo(A[0] + nx * 24, A[1] + ny * 24); ctx.moveTo(B[0] + nx * 6, B[1] + ny * 6); ctx.lineTo(B[0] + nx * 24, B[1] + ny * 24); ctx.moveTo(A[0] + nx * 19, A[1] + ny * 19); ctx.lineTo(B[0] + nx * 19, B[1] + ny * 19); ctx.stroke();
        text(l.toFixed(0), (A[0] + B[0]) / 2 + nx * 36, (A[1] + B[1]) / 2 + ny * 32, 'center');
        const c = s.corners[(b + 2) % m]; text(`R ${s.radius}`, c[0] + 12, c[1] + (c[1] > cy ? 14 : -14));
      }
      ctx.restore();
    });
    ctx.globalAlpha = 1;
    if (pen && pen.length > 1) { ctx.strokeStyle = '#0b0e1a'; ctx.lineWidth = 2; ctx.beginPath(); pen.forEach((p, i) => { if (!i) ctx.moveTo(...p); else { const q = pen![i - 1]; ctx.quadraticCurveTo(q[0], q[1], (q[0] + p[0]) / 2, (q[1] + p[1]) / 2); } }); ctx.stroke(); }
    if (at.on > 0.02) {
      ctx.globalAlpha = at.on; ctx.strokeStyle = 'rgba(31,63,238,.42)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(at.x, 0); ctx.lineTo(at.x, H); ctx.moveTo(0, at.y); ctx.lineTo(W, at.y); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1f3fee'; ctx.lineWidth = 1.5; ctx.fillRect(at.x - 4, at.y - 4, 8, 8); ctx.strokeRect(at.x - 4, at.y - 4, 8, 8);
      const r = at.x > W - 130; ctx.fillStyle = '#1f3fee'; text(`x ${((at.x - mx) / G).toFixed(1)}  y ${((my - at.y) / G).toFixed(1)}`, at.x + (r ? -14 : 14), at.y + (at.y > H - 30 ? -16 : 16), r ? 'right' : 'left');
      ctx.globalAlpha = 1;
    }
  };

  const spot = (e: PointerEvent): P => { const b = canvas.getBoundingClientRect(); return [Math.max(0, Math.min(W, e.clientX - b.left)), Math.max(0, Math.min(H, e.clientY - b.top))]; };
  const down = (e: PointerEvent) => {
    if (e.button) return;
    e.preventDefault(); canvas.setPointerCapture(e.pointerId);
    if (!user) { user = true; shapes = []; trail = []; leaving = false; fade = 1; opts.onUser(); count(); }
    pen = [spot(e)]; [at.gx, at.gy] = pen[0]; at.x = at.gx; at.y = at.gy; at.on = 1;
  };
  const drag = (e: PointerEvent) => {
    const all = e.getCoalescedEvents?.() ?? [];
    const p = spot(e);
    if (user || pen) { at.gx = p[0]; at.gy = p[1]; at.on = 1; }
    if (user && pen) for (const q of all.length ? all : [e]) { const s = spot(q); if (dist(s, pen[pen.length - 1]) > 2) pen.push(s); }
  };
  const up = () => { if (user && pen) { const p = pen; pen = null; commit(p); if (opts.reduced) draw(); } };
  const out = () => { if (user && !pen) at.on = 0; };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', drag); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', out);
  const stop = frameLoop(canvas, (dt) => {
    now += dt;
    if (!user && !opts.reduced) play(dt);
    if (leaving) fade = Math.max(0, fade - dt * 1.8);
    // The rules trail the pen by a hair; the ink never does.
    const k = 1 - Math.exp(-(pen ? 60 : 18) * dt);
    if (at.x < 0) { at.x = at.gx; at.y = at.gy; }
    at.x += (at.gx - at.x) * k; at.y += (at.gy - at.y) * k;
    draw();
  }, (w, h) => {
    const first = W === 1;
    if (!first) { const a = mid(); W = w; H = h; const b = mid(), x = b[0] - a[0], y = b[1] - a[1]; if (x || y) shapes = []; count(); if (!user) { stroke = 0; u = -0.5; trail = []; pen = null; } }
    W = w; H = h; d = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
    if (first && opts.reduced) DEMOS[0].strokes.forEach((s) => commit(Array.from({ length: 60 }, (_, i) => along(s, i / 59))));
    draw();
  });
  return {
    turns(n) { turns = n; },
    undo() { shapes.pop(); count(); },
    clear() { shapes = []; count(); if (!user) { user = true; pen = null; trail = []; at.on = 0; opts.onUser(); } },
    svg() {
      if (!shapes.length) return null;
      const [mx, my] = mid();
      const one = shapes.map((s) => (s.stroke ? `<path d="${s.d}" fill="none" stroke="#1f3fee" stroke-width="${s.stroke}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${s.d}" fill="#1f3fee"/>`)).join('');
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(W)} ${Math.round(H)}">${Array.from({ length: turns }, (_, i) => `<g transform="rotate(${(i * 360) / turns} ${mx} ${my})">${one}</g>`).join('')}</svg>`;
    },
    dispose() { stop(); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', drag); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('pointerleave', out); },
  };
}
