export type P = [number, number];
/** The drafting grid, in px. Straight work lands on it. */
export const G = 20;
export const snap = (v: number, s = G) => Math.round(v / s) * s;
export const dist = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export interface Shape {
  kind: 'circle' | 'ellipse' | 'curve' | 'straight' | 'mixed';
  /** Path data made only of M, L, C, A (circular) and Z. */
  d: string;
  closed: boolean;
  raw: P[];
  /** Real corners, or the ends of an open line. */
  corners: P[];
  /** Straight edges, and the levers that steer the curves. */
  edges: [P, P][];
  levers: [P, P][];
  angles: number[];
  /** A regular shape sitting exactly on the middle of the board. */
  whole: boolean;
  /** Corner radius, or the radius of a circle. 0 when there is none to speak of. */
  radius: number;
}

const f = (v: number) => +v.toFixed(2);
const STEP = 4;

/** Evenly spaced points along a line. */
const resample = (pts: P[], closed: boolean): P[] => {
  const src = closed ? [...pts, pts[0]] : pts;
  const out: P[] = [src[0]];
  let left = STEP;
  for (let i = 1; i < src.length; i++) {
    let a = src[i - 1], l = dist(a, src[i]);
    while (l >= left) { const k = left / l; a = [a[0] + (src[i][0] - a[0]) * k, a[1] + (src[i][1] - a[1]) * k]; out.push(a); l -= left; left = STEP; }
    left -= l;
  }
  const end = src[src.length - 1];
  if (closed) { if (out.length > 3 && dist(out[out.length - 1], out[0]) < STEP * 0.6) out.pop(); } else if (dist(out[out.length - 1], end) > 0.5) out.push(end);
  return out;
};
/** Takes the tremor out. sigma is in px. Open ends stay where they are. */
const smooth = (pts: P[], sigma: number, closed: boolean): P[] => {
  let p = pts;
  const n = p.length;
  for (let k = Math.round(2 * (sigma / STEP) ** 2); k > 0; k--) {
    p = p.map((q, i) => {
      if (!closed && (i === 0 || i === n - 1)) return q;
      const a = p[(i - 1 + n) % n], b = p[(i + 1) % n];
      return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4] as P;
    });
  }
  return p;
};
const turn = (a: P, b: P, c: P) => { const x = Math.atan2(b[1] - a[1], b[0] - a[0]), y = Math.atan2(c[1] - b[1], c[0] - b[0]); return Math.atan2(Math.sin(y - x), Math.cos(y - x)); };

/** The line that best fits some points: a point on it and its direction. */
const fit = (q: P[]): [P, P] => {
  const n = q.length;
  const x = q.reduce((a, p) => a + p[0], 0) / n, y = q.reduce((a, p) => a + p[1], 0) / n;
  let xx = 0, xy = 0, yy = 0;
  q.forEach((p) => { xx += (p[0] - x) ** 2; yy += (p[1] - y) ** 2; xy += (p[0] - x) * (p[1] - y); });
  const t = Math.atan2(2 * xy, xx - yy) / 2;
  return [[x, y], [Math.cos(t), Math.sin(t)]];
};

/** Where the hand changed direction on purpose. */
const findCorners = (pts: P[], diag: number, closed: boolean): number[] => {
  const n = pts.length, k = Math.max(3, Math.round((diag * 0.08) / STEP));
  const at = (i: number) => pts[closed ? (i + n) % n : i];
  // Around every point, fit a bend plus a kink at the point itself: y = a + bx + cx² + d|x|. A curve is all bend, a corner is all kink.
  const w = Math.max(4, Math.round((diag * 0.12) / STEP));
  const bend = pts.map((o, i) => {
    if (!closed && (i < k || i > n - 1 - k)) return 0;
    const l = closed ? w : Math.min(w, i, n - 1 - i), a = at(i - l), b = at(i + l), u: P = [o[0] - a[0], o[1] - a[1]], v: P = [b[0] - o[0], b[1] - o[1]];
    const sharp = Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]));
    if (sharp > 1.9 || sharp < 0.35) return sharp > 1.9 ? sharp : 0;
    const t = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(t), s = Math.sin(t), m = Array.from({ length: 4 }, () => [0, 0, 0, 0, 0]);
    for (let j = -l; j <= l; j++) {
      const p = at(i + j), x = ((p[0] - o[0]) * c + (p[1] - o[1]) * s) / (l * STEP), y = ((p[1] - o[1]) * c - (p[0] - o[0]) * s) / (l * STEP), row = [1, x, x * x, Math.abs(x)];
      row.forEach((e, q) => { row.forEach((g, h) => { m[q][h] += e * g; }); m[q][4] += e * y; });
    }
    for (let q = 0; q < 4; q++) for (let h = q + 1; h < 4; h++) { const g = m[h][q] / (m[q][q] || 1e-9); for (let e = q; e < 5; e++) m[h][e] -= g * m[q][e]; }
    const kink = Math.abs(2 * Math.atan(m[3][4] / (m[3][3] || 1e-9)));
    return kink > 0.3 ? kink : 0;
  });
  const out: number[] = [];
  bend.map((b, i) => [b, i]).filter(([b]) => b > 0).sort((a, b) => b[0] - a[0]).forEach(([, i]) => {
    if (out.every((j) => { const g = Math.abs(i - j); return Math.min(g, closed ? n - g : g) > k * 1.5; })) out.push(i);
  });
  out.sort((a, b) => a - b);
  // A slight corner only counts between two straight pieces. Anywhere else it was a tight bend.
  const straight = (a: number, b: number) => {
    const c = Math.max(1, Math.round(k * 0.6)), from = a + c, e = (b <= a ? b + n : b) - c, p = at(from), q = at(e), l = dist(p, q) || 1;
    if (e - from < 3) return false;
    let bow = 0;
    for (let i = from; i <= e; i++) { const r = at(i); bow = Math.max(bow, Math.abs((q[0] - p[0]) * (p[1] - r[1]) - (p[0] - r[0]) * (q[1] - p[1])) / l); }
    return l > diag * 0.1 && bow < Math.max(3, l * 0.06);
  };
  for (;;) {
    const m = out.length, weak = out.map((i, j) => {
      const before = j ? out[j - 1] : closed ? out[m - 1] : 0, after = j < m - 1 ? out[j + 1] : closed ? out[0] : n - 1;
      return bend[i] < 1.02 && !(m > 1 && straight(before, i) && straight(i, after)) ? bend[i] : 9;
    });
    const least = Math.min(...weak);
    if (!m || least === 9) return out;
    out.splice(weak.indexOf(least), 1);
  }
};

/** Corners that nearly form a regular polygon or a star become one, standing straight. */
const regular = (nodes: P[]): P[] | null => {
  const n = nodes.length;
  if (n < 3 || n > 16) return null;
  const x = nodes.reduce((a, p) => a + p[0], 0) / n, y = nodes.reduce((a, p) => a + p[1], 0) / n;
  let area = 0; nodes.forEach((p, i) => { const q = nodes[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; });
  const way = area > 0 ? 1 : -1, step = (Math.PI * 2) / n, star = n >= 6 && n % 2 === 0, r = [0, 0];
  let c = 0, s = 0;
  nodes.forEach((p, i) => { const l = Math.hypot(p[0] - x, p[1] - y), a = Math.atan2(p[1] - y, p[0] - x) - way * step * i; c += Math.cos(a) * l; s += Math.sin(a) * l; r[star ? i % 2 : 0] += (l / n) * (star ? 2 : 1); });
  if (!star) r[1] = r[0];
  let t = Math.atan2(s, c);
  // Points up, or sits flat.
  const unit = step / 2, near = -Math.PI / 2 + snap(t + Math.PI / 2, unit);
  if (Math.abs(t - near) < 0.2) t = near;
  const out = nodes.map((_, i) => [x + Math.cos(t + way * step * i) * r[i % 2], y + Math.sin(t + way * step * i) * r[i % 2]] as P);
  return Math.max(...out.map((p, i) => dist(p, nodes[i]))) < Math.max(...r) * 0.17 ? out : null;
};

/** A smooth run of cubic curves through a line, with as few of them as its bends need. */
const curve = (pts: P[], closed: boolean, levers: [P, P][]): string => {
  const n = pts.length, at = (i: number) => pts[closed ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i))];
  let bends = 0;
  for (let i = closed ? 0 : 1; i < (closed ? n : n - 1); i++) bends += Math.abs(turn(at(i - 1), at(i), at(i + 1)));
  const spans = Math.max(closed ? 4 : 1, Math.min(24, Math.ceil(bends / 0.95)));
  const total = closed ? n : n - 1, w = Math.max(1, Math.round(total / spans / 5));
  const knots = Array.from({ length: spans + 1 }, (_, i) => Math.round((i * total) / spans));
  const dir = (i: number): P => { const a = at(i - w), b = at(i + w), l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  let d = '';
  for (let i = 0; i < spans; i++) {
    const a = knots[i], b = knots[i + 1], p = at(a), q = at(b), u = dir(a), v = dir(b);
    let len = 0; for (let j = a; j < b; j++) len += dist(at(j), at(j + 1));
    const h = len / 3, c1: P = [p[0] + u[0] * h, p[1] + u[1] * h], c2: P = [q[0] - v[0] * h, q[1] - v[1] * h];
    d += `C${f(c1[0])} ${f(c1[1])} ${f(c2[0])} ${f(c2[1])} ${f(q[0])} ${f(q[1])}`;
    levers.push([p, c1], [q, c2]);
  }
  return d;
};

const oval = (x: number, y: number, a: number, b: number, t: number) => {
  const c = Math.cos(t), s = Math.sin(t), K = 0.5523, m = (u: number, v: number) => `${f(x + u * a * c - v * b * s)} ${f(y + u * a * s + v * b * c)}`;
  return `M${m(1, 0)}C${m(1, K)} ${m(K, 1)} ${m(0, 1)}C${m(-K, 1)} ${m(-1, K)} ${m(-1, 0)}C${m(-1, -K)} ${m(-K, -1)} ${m(0, -1)}C${m(K, -1)} ${m(1, -K)} ${m(1, 0)}Z`;
};

/**
 * Trues up a freehand line without changing what it is. Round things become circles and ellipses, straight runs become
 * straight, near-level and near-diagonal edges become exact, and everything that was meant to curve still curves, minus the tremor.
 */
export function engineerShape(raw: P[], centre?: P): Shape | null {
  let len = 0;
  for (let i = 1; i < raw.length; i++) len += dist(raw[i - 1], raw[i]);
  const xs = raw.map((p) => p[0]), ys = raw.map((p) => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), diag = Math.hypot(x1 - x0, y1 - y0);
  if (diag < 12) return null;
  const closed = dist(raw[0], raw[raw.length - 1]) < Math.max(Math.min(28, diag * 0.4), Math.min(len * 0.14, diag * 0.24)) && len > diag * 1.7;
  let pts = raw;
  if (closed) {
    // The hand usually overshoots the start; cut the line where it passes closest.
    const from = Math.floor(raw.length * 0.8);
    let best = raw.length - 1;
    for (let i = from; i < raw.length; i++) if (dist(raw[i], raw[0]) < dist(raw[best], raw[0])) best = i;
    pts = raw.slice(0, best + 1);
  }
  pts = resample(pts, closed);
  if (pts.length < 4) return null;
  let cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  // A closed shape drawn over the middle of the board was meant to sit exactly on it.
  if (centre && closed && Math.hypot(cx - centre[0], cy - centre[1]) < Math.max(G * 0.6, diag * 0.06)) {
    const dx = centre[0] - cx, dy = centre[1] - cy;
    pts = pts.map(([x, y]) => [x + dx, y + dy] as P); [cx, cy] = centre;
  }
  const plain = smooth(pts, Math.min(5, diag * 0.02), closed);
  const made = (o: Partial<Shape> & Pick<Shape, 'kind' | 'd'>): Shape => ({ closed, raw, corners: [], edges: [], levers: [], angles: [], radius: 0, whole: false, ...o });

  let marks = findCorners(smooth(pts, 2, closed), diag, closed);
  if (closed && marks.length < 3) {
    const rs = plain.map((p) => Math.hypot(p[0] - cx, p[1] - cy)), mean = rs.reduce((a, b) => a + b, 0) / rs.length;
    if (Math.sqrt(rs.reduce((a, b) => a + (b - mean) ** 2, 0) / rs.length) / mean < 0.1) {
      const r = Math.max(G / 2, snap(mean, G / 2)), x = centre && cx === centre[0] ? cx : snap(cx, G / 2), y = centre && cy === centre[1] ? cy : snap(cy, G / 2);
      return made({ kind: 'circle', d: `M${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}Z`, radius: r, corners: [[x, y]] });
    }
    let sxx = 0, sxy = 0, syy = 0;
    const mx = plain.reduce((a, p) => a + p[0], 0) / plain.length, my = plain.reduce((a, p) => a + p[1], 0) / plain.length;
    plain.forEach(([x, y]) => { sxx += (x - mx) ** 2; syy += (y - my) ** 2; sxy += (x - mx) * (y - my); });
    const t = snap(Math.atan2(2 * sxy, sxx - syy) / 2, Math.PI / 12), c = Math.cos(t), s = Math.sin(t);
    const us = plain.map((p) => (p[0] - mx) * c + (p[1] - my) * s), vs = plain.map((p) => (p[1] - my) * c - (p[0] - mx) * s);
    const a = (Math.max(...us) - Math.min(...us)) / 2, b = (Math.max(...vs) - Math.min(...vs)) / 2, uo = (Math.max(...us) + Math.min(...us)) / 2, vo = (Math.max(...vs) + Math.min(...vs)) / 2;
    const off = us.reduce((q, u, i) => q + Math.abs(Math.hypot((u - uo) / a, (vs[i] - vo) / b) - 1), 0) / us.length;
    if (b > 5 && off < 0.07) {
      const x = mx + uo * c - vo * s, y = my + uo * s + vo * c, A = Math.max(G / 2, snap(a, G / 2)), B = Math.max(G / 2, snap(b, G / 2));
      return made({ kind: 'ellipse', d: oval(x, y, A, B, t), angles: [(Math.round((t * 180) / Math.PI) + 180) % 180], levers: [[[x - A * c, y - A * s], [x + A * c, y + A * s]], [[x + B * s, y - B * c], [x - B * s, y + B * c]]] });
    }
  }
  if (closed && !marks.length) {
    const levers: [P, P][] = [], soft = smooth(pts, diag * 0.045, true), d = curve(soft, true, levers);
    return made({ kind: 'curve', d: `M${f(soft[0][0])} ${f(soft[0][1])}${d}Z`, levers });
  }
  if (!closed) marks = [0, ...marks, plain.length - 1];

  // Cut the line at its corners and decide, piece by piece, whether it was meant to be straight.
  const n = plain.length, m = marks.length;
  let runs = marks.slice(0, closed ? m : m - 1).map((a, i) => {
    const b = marks[(i + 1) % m], end = closed && b <= a ? b + n : b;
    const run = Array.from({ length: end - a + 1 }, (_, j) => pts[(a + j) % n]);
    const p = run[0], q = run[run.length - 1], l = dist(p, q);
    // The ends of a run carry some of the corner with them, so judge the middle.
    const c = Math.floor(run.length * 0.14), core = run.slice(c, run.length - c), [o, u] = fit(core.length > 2 ? core : run);
    const bow = l < 1 ? 1e9 : Math.max(...core.map((r) => Math.abs((r[0] - o[0]) * u[1] - (r[1] - o[1]) * u[0])));
    const deg = (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI, near = snap(deg, 45);
    return { run, straight: bow < Math.max(3.6, l * 0.045), axis: Math.abs(deg - near) < 11 ? (near * Math.PI) / 180 : null };
  });
  let nodes = marks.map((i) => [...plain[i]] as P);
  // Smoothing rounds a corner off, so put each one back: where its two edges would meet, or where the hand really was.
  const fits = runs.map((q) => {
    const c = Math.floor(q.run.length * 0.18);
    return q.straight && q.run.length > 5 ? fit(q.run.slice(c, q.run.length - c)) : null;
  });
  nodes = nodes.map((p, i) => {
    const a = fits[i ? i - 1 : closed ? runs.length - 1 : -1], b = i < runs.length ? fits[i] : null;
    if (!closed && (i === 0 || i === m - 1)) return [...pts[marks[i]]] as P;
    if (a && b) {
      const x = a[1][0] * b[1][1] - a[1][1] * b[1][0];
      if (Math.abs(x) > 0.2) { const t = ((b[0][0] - a[0][0]) * b[1][1] - (b[0][1] - a[0][1]) * b[1][0]) / x, q: P = [a[0][0] + a[1][0] * t, a[0][1] + a[1][1] * t]; if (dist(p, q) < diag * 0.16) return q; }
    }
    return [...pts[marks[i]]] as P;
  });
  let shut = closed;
  if (closed && m === 2 && runs.every((r) => r.straight)) { shut = false; runs = runs.slice(0, 1); }
  const even = shut && runs.every((q) => q.straight) ? regular(nodes) : null;
  if (even) nodes = even;
  // Straight edges settle on the grid together: each pulls its two ends into line until all of them agree.
  const last = runs.length;
  for (let k = 0; k < 24 && !even; k++) runs.forEach((r, i) => {
    if (!r.straight || r.axis === null) return;
    const a = nodes[i], b = nodes[(i + 1) % nodes.length], c = Math.cos(r.axis), s = Math.sin(r.axis);
    const lift = (p: P) => p[1] * c - p[0] * s;
    let o = (lift(a) + lift(b)) / 2;
    if (Math.abs(s * c) < 0.01 && !(centre && cx === centre[0] && cy === centre[1])) o = snap(o, G / 2);
    [a, b].forEach((p) => { const e = o - lift(p); p[0] -= s * e; p[1] += c * e; });
  });
  nodes = nodes.map(([x, y]) => [f(x), f(y)]);
  const levers: [P, P][] = [], edges: [P, P][] = [], turns = new Set<number>();
  const count = nodes.length, legs = runs.map((r, i) => (r.straight ? dist(nodes[i], nodes[(i + 1) % count]) : 0));
  const least = Math.min(...legs.filter(Boolean), 1e9), radius = least > G * 3 ? G / 2 : least > G * 1.5 ? G / 4 : 0;
  // Only a corner between two straight edges gets a radius; a cusp stays a cusp.
  const soften = nodes.map((p, i) => {
    const before = i ? i - 1 : shut ? last - 1 : -1, after = i < last ? i : -1;
    if (!radius || before < 0 || after < 0 || !runs[before].straight || !runs[after].straight) return null;
    const a = nodes[(i - 1 + count) % count], b = nodes[(i + 1) % count], la = dist(a, p) || 1, lb = dist(b, p) || 1;
    const u: P = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], v: P = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))) / 2;
    if (half > 1.5) return null;
    const t = Math.min(radius / Math.tan(half), radius * 1.3, la * 0.4, lb * 0.4), q = t * Math.tan(half);
    return { a: [p[0] + u[0] * t, p[1] + u[1] * t] as P, b: [p[0] + v[0] * t, p[1] + v[1] * t] as P, r: q, way: u[0] * v[1] - u[1] * v[0] < 0 ? 1 : 0 };
  });
  const first = soften[0]?.b ?? nodes[0];
  let d = `M${f(first[0])} ${f(first[1])}`;
  runs.forEach((r, i) => {
    const j = (i + 1) % count, a = nodes[i], b = nodes[j], s = soften[j];
    if (r.straight) {
      const to = s?.a ?? b;
      d += `L${f(to[0])} ${f(to[1])}`;
      edges.push([a, b]); turns.add((Math.round((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI) + 360) % 180);
    } else {
      // Carry the piece from where it was drawn to where its ends have settled.
      const p = r.run[0], q = r.run[r.run.length - 1], l = dist(p, q), loop = l < 6;
      const k = loop ? 1 : dist(a, b) / l, w = loop ? 0 : Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.atan2(q[1] - p[1], q[0] - p[0]), c = Math.cos(w) * k, e = Math.sin(w) * k;
      const moved = r.run.map(([x, y]) => [a[0] + (x - p[0]) * c - (y - p[1]) * e, a[1] + (x - p[0]) * e + (y - p[1]) * c] as P);
      moved[moved.length - 1] = b;
      d += curve(smooth(moved, diag * 0.04, false), false, levers);
    }
    if (s) d += `A${f(s.r)} ${f(s.r)} 0 0 ${s.way} ${f(s.b[0])} ${f(s.b[1])}`;
  });
  const straight = runs.every((r) => r.straight);
  return made({ kind: straight ? 'straight' : edges.length ? 'mixed' : 'curve', d: d + (shut ? 'Z' : ''), closed: shut, whole: !!even && !!centre && cx === centre[0] && cy === centre[1], corners: nodes, edges, levers, angles: [...turns].sort((a, b) => a - b), radius: soften.some(Boolean) ? radius : 0 });
}

/** The same path turned around a point. Arcs are circular, so only their ends move. */
export const turned = (d: string, angle: number, [mx, my]: P) => {
  const c = Math.cos(angle), s = Math.sin(angle);
  return d.replace(/([MLCA])([^MLCAZ]*)/g, (_, k: string, rest: string) => {
    const v = rest.trim().split(/\s+/).map(Number), lead = k === 'A' ? v.splice(0, 5) : [], out: number[] = [];
    for (let i = 0; i < v.length; i += 2) { const x = v[i] - mx, y = v[i + 1] - my; out.push(f(mx + x * c - y * s), f(my + x * s + y * c)); }
    return k + [...lead, ...out].join(' ');
  });
};
