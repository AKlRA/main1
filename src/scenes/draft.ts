import { INK, NIGHT, SPARK, ink } from '../art/palette';
import { G, dist, engineerShape, snap, turned, type P, type Shape } from './geometry';
import { frameLoop, ramp } from './loop';

/** Thickness of an open line. Closed shapes are filled. */
const PEN = 14;
/** A shape on the board, and which of its turned copies are different from each other. */
type Placed = Shape & { length: number; born: number; copies: number[]; path: Path2D; spots: P[] };

const around = (fn: (a: number) => P, n = 64): P[] => Array.from({ length: n }, (_, i) => fn((i / n) * Math.PI * 2));
/** Marks it draws by itself until someone picks up the pen. Points are in grid squares from the middle. */
const DEMOS: { turns: number; strokes: P[][] }[] = [
  { turns: 6, strokes: [around((a) => [2.7 * Math.sin(a) * Math.sin(a / 2), -0.6 - 3.9 * (1 - Math.cos(a))])] },
  { turns: 8, strokes: [around((a) => [1.9 * Math.sin(a), -4.4 + 3.9 * Math.cos(a)]), around((a) => [2 * Math.sin(a), 2 * Math.cos(a)])] },
  { turns: 4, strokes: [[[-7.8, 0.1], [-4.9, -3.1], [-1.1, -2.9], [-3.9, 0.2]], [[-2.1, 1.2], [-1.0, 0.1], [-0.1, 1.1], [-1.1, 2.1]]] },
];

export interface Readout { input: string; output: string; angles: string; radius: string; ms: string }
export interface Board { turns: (n: number) => void; undo: () => void; clear: () => void; svg: () => string | null; dispose: () => void }

/** A drafting board. Draw loosely; on release the line is trued up, repeated around the middle, and is inked in. */
export function board(canvas: HTMLCanvasElement, opts: { reduced: boolean; onShape: (r: Readout) => void; onUser: () => void; onTurns: (n: number) => void; onCount: (n: number) => void }): Board {
  const ctx = canvas.getContext('2d')!;
  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  let W = 1, H = 1, d = 1, now = 0, turns = DEMOS[0].turns, shapes: Placed[] = [], pen: P[] | null = null, user = false, fade = 1, leaving = false;
  const at = { x: -1, y: -1, gx: -1, gy: -1, on: 0 };
  const mid = (): P => [snap(W / 2), snap(H / 2)];
  const count = () => opts.onCount(shapes.length);

  /** A shape that already repeats itself around the middle must not be laid over its own copies. */
  const sort = (s: Placed) => {
    // A star or a square drawn on the middle is already finished.
    if (s.whole) { s.copies = [0]; return; }
    const [mx, my] = mid(), slack = Math.max(6, Math.max(...s.spots.map((p) => Math.hypot(p[0] - mx, p[1] - my))) * 0.07);
    const same = Array.from({ length: turns }, (_, j) => {
      const c = Math.cos((j / turns) * Math.PI * 2), e = Math.sin((j / turns) * Math.PI * 2);
      return s.spots.every(([x, y]) => { const q: P = [mx + (x - mx) * c - (y - my) * e, my + (x - mx) * e + (y - my) * c]; return s.spots.some((p) => dist(p, q) < slack); });
    });
    s.copies = [];
    for (let j = 0; j < turns; j++) if (!s.copies.some((i) => same[j - i])) s.copies.push(j);
  };
  const commit = (raw: P[]) => {
    const t0 = performance.now(), s = engineerShape(raw, mid()), ms = performance.now() - t0;
    if (!s) return;
    probe.setAttribute('d', s.d);
    const length = probe.getTotalLength();
    const spots = Array.from({ length: 90 }, (_, i) => { const p = probe.getPointAtLength((i / 89) * length); return [p.x, p.y] as P; });
    const placed: Placed = { ...s, length, born: opts.reduced ? now - 9 : now, copies: [], path: new Path2D(s.d), spots };
    sort(placed); shapes.push(placed); count();
    const n = s.corners.length;
    opts.onShape({
      input: `${raw.length} points, freehand`,
      output: s.kind === 'circle' ? 'Circle' : s.kind === 'ellipse' ? 'Ellipse' : s.closed ? (n ? `${n} ${n === 1 ? 'corner' : 'corners'}, closed` : 'Smooth curve, closed') : s.kind === 'straight' ? `${s.edges.length} ${s.edges.length === 1 ? 'line' : 'lines'}, open` : 'Smooth curve, open',
      angles: s.angles.length ? s.angles.slice(0, 4).map((a) => `${a}°`).join('  ') : s.kind === 'circle' ? '360°' : 'Free curve', radius: s.radius ? `R ${s.radius}` : 'None', ms: `${Math.max(0.1, ms).toFixed(1)} ms`,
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

  const outline = (s: Placed, k: number) => { ctx.setLineDash([s.length * k, s.length]); ctx.stroke(s.path); ctx.setLineDash([]); };
  const layer = document.createElement('canvas'), lx = layer.getContext('2d')!;
  const text = (t: string, x: number, y: number, align: CanvasTextAlign = 'left') => { ctx.textAlign = align; ctx.fillText(t, x, y); };
  const draw = () => {
    ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, W, H);
    const [mx, my] = mid();
    ctx.lineWidth = 1;
    for (const [every, a] of [[G, 0.06], [G * 5, 0.13]]) {
      ctx.strokeStyle = ink(a); ctx.beginPath();
      for (let x = mx % every; x < W; x += every) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); }
      for (let y = my % every; y < H; y += every) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
      ctx.stroke();
    }
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(mx - 7, my); ctx.lineTo(mx + 7, my); ctx.moveTo(mx, my - 7); ctx.lineTo(mx, my + 7); ctx.stroke();
    ctx.font = "500 12px 'Special Gothic Variable', sans-serif"; ctx.textBaseline = 'middle';
    // Closed shapes print so that ink on ink turns back to paper: overlapping copies interlace instead of clotting.
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, layer.width, layer.height);
    lx.setTransform(d, 0, 0, d, 0, 0); lx.lineJoin = 'round'; lx.lineCap = 'round'; lx.fillStyle = INK; lx.strokeStyle = INK;
    const each = (s: Placed, fn: (k: number, f: number) => void, c: CanvasRenderingContext2D) => {
      const a = now - s.born;
      s.copies.forEach((j) => {
        const w = j * (0.5 / turns), k = ramp(0.25 + w * 1.4, 1.05 + w * 1.4, a), f = ramp(1 + w * 1.4, 1.35 + w * 1.4, a);
        if (k <= 0) return;
        c.save(); c.translate(mx, my); c.rotate((j / turns) * Math.PI * 2); c.translate(-mx, -my); fn(k, f); c.restore();
      });
    };
    shapes.forEach((s) => { if (s.closed) each(s, (_, f) => { if (f > 0) { lx.globalCompositeOperation = 'xor'; lx.globalAlpha = f; lx.fill(s.path, 'evenodd'); } }, lx); });
    // Open lines cross over one another with a sliver of paper in between.
    shapes.forEach((s) => { if (!s.closed) each(s, (_, f) => { if (f > 0) { lx.globalAlpha = 1; lx.globalCompositeOperation = 'destination-out'; lx.lineWidth = (PEN + 8) * f; lx.stroke(s.path); lx.globalCompositeOperation = 'source-over'; lx.lineWidth = PEN * f; lx.stroke(s.path); } }, lx); });
    ctx.globalAlpha = fade;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(layer, 0, 0); ctx.restore();
    ctx.lineWidth = 1.5; ctx.strokeStyle = INK;
    shapes.forEach((s) => each(s, (k, f) => { if (f < 1) outline(s, k); }, ctx));
    const s = shapes[shapes.length - 1], a = s ? now - s.born : 0, show = s ? ramp(0, 0.3, a) * (1 - ramp(3.2, 4.4, a) * (user ? 0.85 : 0)) : 0;
    if (s && show > 0) {
      ctx.save(); ctx.globalAlpha *= show;
      // Construction: the hand's line, the rules that box the shape in, its corners or levers, and a dimension.
      ctx.strokeStyle = SPARK; ctx.setLineDash([1, 5]); ctx.lineWidth = 1.6; ctx.beginPath(); s.raw.forEach((p, k) => (k ? ctx.lineTo(...p) : ctx.moveTo(...p))); ctx.stroke(); ctx.setLineDash([]);
      const xs = s.spots.map((p) => p[0]), ys = s.spots.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), sweep = ramp(0, 0.7, a);
      ctx.strokeStyle = ink(0.3); ctx.lineWidth = 1; ctx.beginPath();
      [x0, x1].forEach((x) => { ctx.moveTo(x, 0); ctx.lineTo(x, H * sweep); });
      [y0, y1].forEach((y) => { ctx.moveTo(0, y); ctx.lineTo(W * sweep, y); });
      ctx.stroke();
      ctx.globalAlpha *= ramp(0.6, 1, a);
      ctx.strokeStyle = SPARK; ctx.fillStyle = SPARK; ctx.beginPath(); s.levers.forEach(([p, q]) => { ctx.moveTo(...p); ctx.lineTo(...q); }); ctx.stroke();
      s.levers.forEach(([, q]) => { ctx.beginPath(); ctx.arc(q[0], q[1], 2.4, 0, Math.PI * 2); ctx.fill(); });
      s.corners.forEach((p) => ctx.fillRect(p[0] - 3, p[1] - 3, 6, 6));
      ctx.strokeStyle = INK; ctx.fillStyle = INK;
      // The width is measured on whichever side is further from the middle, clear of the other copies.
      const up = (y0 + y1) / 2 < my, y = up ? Math.max(16, y0 - 18) : Math.min(H - 16, y1 + 18);
      ctx.beginPath(); ctx.moveTo(x0, y - 5); ctx.lineTo(x0, y + 5); ctx.moveTo(x1, y - 5); ctx.lineTo(x1, y + 5); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
      text(`${Math.round(x1 - x0)}`, (x0 + x1) / 2, y + (up ? -10 : 11), 'center');
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (pen && pen.length > 1) { ctx.strokeStyle = NIGHT; ctx.lineWidth = 2; ctx.beginPath(); pen.forEach((p, i) => { if (!i) ctx.moveTo(...p); else { const q = pen![i - 1]; ctx.quadraticCurveTo(q[0], q[1], (q[0] + p[0]) / 2, (q[1] + p[1]) / 2); } }); ctx.stroke(); }
    if (at.on > 0.02) {
      ctx.globalAlpha = at.on; ctx.strokeStyle = ink(0.42); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(at.x, 0); ctx.lineTo(at.x, H); ctx.moveTo(0, at.y); ctx.lineTo(W, at.y); ctx.stroke();
      ctx.fillStyle = SPARK; ctx.fillRect(at.x - 4.5, at.y - 4.5, 9, 9);
      const r = at.x > W - 130; ctx.fillStyle = INK; if (user) text(`x ${((at.x - mx) / G).toFixed(1)}  y ${((my - at.y) / G).toFixed(1)}`, at.x + (r ? -14 : 14), at.y + (at.y > H - 30 ? -16 : 16), r ? 'right' : 'left');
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
    canvas.width = layer.width = Math.round(w * d); canvas.height = layer.height = Math.round(h * d);
    if (first && opts.reduced) DEMOS[0].strokes.forEach((s) => commit(Array.from({ length: 60 }, (_, i) => along(s, i / 59))));
    draw();
  });
  return {
    turns(n) { turns = n; shapes.forEach(sort); if (opts.reduced) draw(); },
    undo() { shapes.pop(); count(); },
    clear() { shapes = []; count(); if (!user) { user = true; pen = null; trail = []; at.on = 0; opts.onUser(); } },
    svg() {
      if (!shapes.length) return null;
      const [mx, my] = mid();
      const put = (s: Placed) => s.copies.map((j) => turned(s.d, (j / turns) * Math.PI * 2, [mx, my]));
      const solid = shapes.filter((s) => s.closed).flatMap(put).join(''), lines = shapes.filter((s) => !s.closed).flatMap(put);
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(W)} ${Math.round(H)}">${solid && `<path d="${solid}" fill="${INK}" fill-rule="evenodd"/>`}${lines.length ? `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${lines.map((l) => `<path d="${l}" stroke="#fff" stroke-width="${PEN + 8}"/><path d="${l}" stroke="${INK}" stroke-width="${PEN}"/>`).join('')}</g>` : ''}</svg>`;
    },
    dispose() { stop(); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', drag); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('pointerleave', out); },
  };
}
