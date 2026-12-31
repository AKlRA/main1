import { frameLoop } from '../scenes/loop';

export interface Layer {
  src: string;
  /** Where the picture sits in the drawing. */
  box: [number, number, number, number];
}
export interface Figure<S> {
  /** The part of the drawing shown in the canvas: x, y, w, h. */
  view: [number, number, number, number];
  layers: Layer[];
  /** Points it reaches for, in drawing units. It drifts between them in no fixed order. */
  wander?: [number, number][];
  state: () => S;
  /** Move the joints towards a target given in drawing units, or towards rest when there is none. */
  update: (s: S, target: { x: number; y: number } | null, dt: number, time: number) => void;
  /** Where a point of layer i goes. Writes into out. */
  bend: (s: S, layer: number, x: number, y: number, out: { x: number; y: number }) => void;
}

const VS = 'attribute vec2 p;attribute vec2 t;uniform vec4 v;varying vec2 u;void main(){u=t;gl_Position=vec4((p-v.xy)/v.zw*2.-1.,0.,1.);gl_Position.y*=-1.;}';
const FS = 'precision mediump float;uniform sampler2D s;varying vec2 u;void main(){gl_FragColor=texture2D(s,u);}';
const STEP = 13;

interface Mesh { rest: Float32Array; pos: Float32Array; pb: WebGLBuffer; tb: WebGLBuffer; ib: WebGLBuffer; n: number; tex: WebGLTexture }

const loadImage = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

/** Draws a flat illustration on a fine net and bends the net, so an arm or a cloak moves without a seam. */
export async function bender<S>(canvas: HTMLCanvasElement, fig: Figure<S>, opts: { mirror: boolean; reduced: boolean }) {
  const images = await Promise.all(fig.layers.map((l) => loadImage(l.src)));
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
  if (!gl) throw new Error('webgl');
  const prog = gl.createProgram()!;
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);
  const aP = gl.getAttribLocation(prog, 'p'), aT = gl.getAttribLocation(prog, 't');
  gl.uniform4f(gl.getUniformLocation(prog, 'v'), ...fig.view);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  const probe = document.createElement('canvas');
  const meshes: Mesh[] = images.map((im, k) => {
    const [x0, y0, w, h] = fig.layers[k].box;
    const nx = Math.max(2, Math.ceil(w / STEP)), ny = Math.max(2, Math.ceil(h / STEP));
    // Leave out the empty squares of the net.
    probe.width = nx; probe.height = ny;
    const c = probe.getContext('2d', { willReadFrequently: true })!;
    c.clearRect(0, 0, nx, ny); c.drawImage(im, 0, 0, nx, ny);
    const px = c.getImageData(0, 0, nx, ny).data;
    const has = (i: number, j: number) => i >= 0 && j >= 0 && i < nx && j < ny && px[(j * nx + i) * 4 + 3] > 0;
    const rest: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { rest.push(x0 + (i / nx) * w, y0 + (j / ny) * h); uv.push(i / nx, j / ny); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      if (!(has(i, j) || has(i - 1, j) || has(i + 1, j) || has(i, j - 1) || has(i, j + 1))) continue;
      const q = j * (nx + 1) + i;
      idx.push(q, q + 1, q + nx + 1, q + 1, q + nx + 2, q + nx + 1);
    }
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    const pb = gl.createBuffer()!, tb = gl.createBuffer()!, ib = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(uv), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    return { rest: new Float32Array(rest), pos: new Float32Array(rest.length), pb, tb, ib, n: idx.length, tex };
  });

  const state = fig.state();
  const out = { x: 0, y: 0 };
  const render = () => {
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    meshes.forEach((m, k) => {
      for (let i = 0; i < m.rest.length; i += 2) { fig.bend(state, k, m.rest[i], m.rest[i + 1], out); m.pos[i] = out.x; m.pos[i + 1] = out.y; }
      gl.bindBuffer(gl.ARRAY_BUFFER, m.pb); gl.bufferData(gl.ARRAY_BUFFER, m.pos, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, m.tb); gl.enableVertexAttribArray(aT); gl.vertexAttribPointer(aT, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.bindTexture(gl.TEXTURE_2D, m.tex);
      gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
    });
  };
  const size = (w: number, h: number) => {
    const d = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
    gl.viewport(0, 0, canvas.width, canvas.height);
    render();
  };
  // It picks a point, eases over to it, stays a moment, and picks another.
  const spots = fig.wander;
  const aim = { x: 0, y: 0, vx: 0, vy: 0 };
  let spot = 0, left = 0;
  if (spots) { spot = Math.floor(Math.random() * spots.length); [aim.x, aim.y] = spots[spot]; }
  const stop = frameLoop(canvas, (dt, time) => {
    if (opts.reduced) return;
    if (spots) {
      left -= dt;
      if (left <= 0) { spot = (spot + 1 + Math.floor(Math.random() * (spots.length - 1))) % spots.length; left = 1.8 + Math.random() * 2.4; }
      [aim.x, aim.vx] = spring(aim.x, aim.vx, spots[spot][0], 2.4, dt); [aim.y, aim.vy] = spring(aim.y, aim.vy, spots[spot][1], 2.4, dt);
    }
    fig.update(state, spots ? aim : null, dt, time);
    render();
  }, size);
  return () => {
    stop();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
}

const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (a: number, b: number, x: number) => Math.min(b, Math.max(a, x));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const rot = (o: { x: number; y: number }, cx: number, cy: number, a: number) => {
  if (!a) return;
  const c = Math.cos(a), s = Math.sin(a), x = o.x - cx, y = o.y - cy;
  o.x = cx + c * x - s * y; o.y = cy + s * x + c * y;
};

/** A cloth hung from an arm: a pendulum in two links, so the hem trails the fold above it. Values are slopes, dx per unit of drop. */
interface Hang { a: number; b: number; va: number; vb: number }
const hang = (): Hang => ({ a: 0, b: 0, va: 0, vb: 0 });
/** push is how fast the arm carries the cloth sideways, in drawing units per second. */
const swing = (h: Hang, push: number, breeze: number, dt: number) => {
  const n = Math.max(1, Math.ceil(dt / 0.008)), d = dt / n;
  const a = clamp(-0.13, 0.13, -push * 0.00042) + breeze;
  for (let i = 0; i < n; i++) {
    h.va += ((a - h.a) * 38 - h.va * 8.4) * d; h.a += h.va * d;
    h.vb += ((h.a - h.b) * 26 - h.vb * 5.6) * d; h.b += h.vb * d;
  }
};

interface ApolloState { up: number; fore: number; head: number; vu: number; vf: number; vh: number; x: number; cloth: Hang; t: number }
/** Critically damped spring: starts and stops without a jerk, unlike a plain ease towards the target. */
const spring = (x: number, v: number, to: number, w: number, dt: number): [number, number] => {
  const e = Math.exp(-w * dt), d = x - to, q = (v + w * d) * dt;
  return [to + (d + q) * e, (v - w * q) * e];
};
const APOLLO_ARM = (s: ApolloState, p: { x: number; y: number }, px: number) => { rot(p, 760, 345, s.fore * ss(715, 845, px)); rot(p, 612, 300, s.up * ss(580, 712, px)); };
/** The arm's underside, where the cloth leaves it: one unbroken line, so no part of the cloak can tear from its neighbour. */
const under = (x: number) => 352 + 24 * ss(700, 560, x) + 14 * ss(850, 960, x);

/** Apollo Belvedere, after Hendrick Goltzius, c. 1592 (Cleveland Museum of Art, CC0). The arm points; the cloak hangs from it. */
/** How far the arm is lifted at rest, in radians: enough to clear the words in the hero. */
const RAISE = 0.3;
export const APOLLO: Figure<ApolloState> = {
  view: [190, 40, 850, 600],
  wander: [[1000, 60], [960, 150], [1010, 250], [890, 20], [980, 330], [1030, 110]],
  layers: [{ src: '/art/apollo.webp', box: [190, 60, 844, 740] }],
  state: () => ({ up: -RAISE, fore: -RAISE * 1.15, head: 0, vu: 0, vf: 0, vh: 0, x: 0, cloth: hang(), t: 0 }),
  update(s, t, dt, time) {
    let up = Math.sin(time * 0.55) * 0.045 - 0.02 - RAISE, fore = Math.sin(time * 0.55 - 0.8) * 0.045 - RAISE * 1.15, head = Math.sin(time * 0.4) * 0.02;
    if (t) {
      const a = wrap(Math.atan2(t.y - 300, t.x - 612));
      const front = Math.abs(a) < 2;
      up = front ? clamp(-0.36, 0.26, a * 0.62) : up;
      const ex = 612 + Math.cos(up + 0.29) * 155, ey = 300 + Math.sin(up + 0.29) * 155;
      fore = front ? clamp(-0.4, 0.36, wrap(Math.atan2(t.y - ey, t.x - ex) + 0.155) - up) : fore;
      head = clamp(-0.12, 0.12, a * 0.17 + 0.03 + Math.sin(time * 0.37) * 0.05);
    }
    [s.up, s.vu] = spring(s.up, s.vu, up, 6.2, dt); [s.fore, s.vf] = spring(s.fore, s.vf, fore, 7.4, dt); [s.head, s.vh] = spring(s.head, s.vh, head, 4, dt);
    const wrist = { x: 900, y: 330 };
    APOLLO_ARM(s, wrist, 900);
    swing(s.cloth, (wrist.x - (s.x || wrist.x)) / Math.max(dt, 0.004), Math.sin(time * 0.8) * 0.007, dt);
    s.x = wrist.x; s.t = time;
  },
  bend(s, _k, x, y, o) {
    o.x = x; o.y = y;
    if (x > 505) {
      const line = under(x);
      const drop = Math.max(0, y - line);
      // On the arm: carried rigidly. Below it: the cloth hangs straight down from the point of the arm above it.
      APOLLO_ARM(s, o, x);
      if (drop > 0) {
        const a = { x, y: line };
        APOLLO_ARM(s, a, x);
        const free = ss(560, 800, x), far = drop / 430;
        // Cloth keeps its length: what the arm lifts, the hem follows, but the end tied at the shoulder barely moves.
        const lean = s.cloth.a + (s.cloth.b - s.cloth.a) * Math.min(1, far * 1.3);
        const fold = Math.sin(s.t * 1.1 - drop * 0.011 + x * 0.008) * 2.2 * far;
        const hx = a.x + (lean * drop + fold) * free, hy = a.y + drop;
        const k = ss(0, 90, drop);
        o.x += (hx - o.x) * k; o.y += (hy - o.y) * k;
        // Across the chest the cloak is pinned to the body.
        const pin = 1 - ss(585, 720, x);
        const q = pin * ss(0, 60, drop);
        o.x += (x - o.x) * q; o.y += (y - o.y) * q;
      }
    }
    if (x < 560) rot(o, 428, 268, s.head * (1 - ss(196, 282, y)) * (1 - ss(505, 560, x)));
  },
};

interface MuseState { up: number; fore: number; hand: number; vu: number; vf: number; vh: number; lean: number; vl: number; t: number }
/** What the reaching arm is after: a point in drawing units. */
export interface Lure { x: number; y: number; on: number }

/** A woman pointing to the sky, engraved after Thomas Stothard (Wellcome Collection, public domain). Shoulder, elbow and wrist follow the target. */
export const muse = (lure: Lure): Figure<MuseState> => {
  const S = { x: 712, y: 640 }, E = { x: 905, y: 535 }, W = { x: 985, y: 262 }, T = { x: 1100, y: 130 };
  const L1 = Math.hypot(E.x - S.x, E.y - S.y), L2 = Math.hypot(T.x - E.x, T.y - E.y);
  const A1 = Math.atan2(E.y - S.y, E.x - S.x), A2 = Math.atan2(T.y - E.y, T.x - E.x);
  const across = (x: number, y: number, p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }, w: number) => {
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy);
    return ss(-w, w, ((x - p.x) * dx + (y - p.y) * dy) / l);
  };
  return {
    view: [200, -190, 1290, 1470],
    layers: [{ src: '/art/muse.webp', box: [200, 70, 980, 1360] }],
    state: () => ({ up: 0, fore: 0, hand: 0, vu: 0, vf: 0, vh: 0, lean: 0, vl: 0, t: 0 }),
    update(s, t, dt, time) {
      const goal = t ?? (lure.on > 0.01 ? lure : null);
      let up = Math.sin(time * 0.6) * 0.05, fore = Math.sin(time * 0.6 - 0.7) * 0.07 + 0.1, hand = Math.sin(time * 0.6 - 1.5) * 0.08, lean = Math.sin(time * 0.5) * 0.006;
      if (goal) {
        // Two bones and a target: the elbow opens as the hand has further to go.
        const dx = goal.x - S.x + Math.sin(time * 0.7) * 10, dy = goal.y - S.y + Math.sin(time * 1.1) * 12;
        const d = clamp(Math.abs(L1 - L2) + 90, (L1 + L2) * 0.985, Math.hypot(dx, dy));
        const a = Math.atan2(dy, dx);
        const q = Math.acos(clamp(-1, 1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
        const e = Math.acos(clamp(-1, 1, (L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)));
        up = clamp(-0.55, 1.15, wrap(a + q - A1));
        fore = clamp(-0.45, 1.15, wrap(a + q - (Math.PI - e) - A2) - up);
        hand = clamp(-0.3, 0.42, (up + fore) * 0.16 + Math.sin(time * 1.3) * 0.07 + Math.sin(time * 0.47) * 0.09);
        lean = clamp(-0.02, 0.035, (a + 0.7) * 0.03);
      }
      [s.up, s.vu] = spring(s.up, s.vu, up, 6, dt); [s.fore, s.vf] = spring(s.fore, s.vf, fore, 7, dt);
      [s.hand, s.vh] = spring(s.hand, s.vh, hand - clamp(-0.22, 0.22, (s.vu + s.vf) * 0.1), 9, dt); [s.lean, s.vl] = spring(s.lean, s.vl, lean, 3.4, dt);
      s.t = time;
    },
    bend(s, _k, x, y, o) {
      o.x = x; o.y = y;
      // The arm starts right of the shoulder blade; the hair above it and the body below never bend with it.
      const arm = ss(655, 760, x) * (1 - ss(690, 760, y - Math.max(0, x - 700) * 0.1)) * Math.max(ss(705, 735, x), ss(564, 582, y));
      if (arm > 0) {
        const f = across(x, y, E, S, W, 62) * arm;
        if (y < 330) {
          const h = across(x, y, W, E, T, 26);
          rot(o, 1010, 205, Math.sin(s.t * 1.7) * 0.05 * ss(1050, 1140, x) * h);
          rot(o, W.x, W.y, s.hand * h);
        }
        rot(o, E.x, E.y, s.fore * f);
        rot(o, S.x, S.y, s.up * arm);
      } else if (x < 440 && y > 850) {
        // The loose end of the scarf.
        const d = (y - 850) / 400; o.x += Math.sin(s.t * 0.9 - d * 2) * 5 * d * (1 - ss(330, 440, x));
      }
      rot(o, 560, 1300, s.lean * (1 - ss(900, 1300, y)));
      if (y < 620 && x < 700) rot(o, 520, 600, (s.lean * 1.5 + s.up * 0.035) * (1 - ss(520, 620, y)) * (1 - ss(690, 700, x)));
    },
  };
};

interface IronState { a: number; b: number; c: number; g: number; va: number; vb: number; vc: number; vg: number; t: number }
/** A sixteenth-century iron arm (Wellcome Collection, public domain). It opens at the elbow and closes its hand near the target. */
export const IRON: Figure<IronState> = (() => {
  // The print shows it hanging. Here it is turned to stand on its elbow, so drawing units are the print's, rotated.
  const TURN = 1, E = { x: 1130, y: 590 }, W = { x: 455, y: 930 }, G = { x: 262, y: 1070 }, TH = { x: 330, y: 930 };
  const L = Math.hypot(W.x - E.x, W.y - E.y) + 260;
  const A = Math.atan2(W.y - E.y, W.x - E.x) + TURN;
  // Around its own reach, near enough to grasp at and too far to.
  const at = (turn: number, far: number): [number, number] => [E.x + Math.cos(A + turn) * L * far, E.y + Math.sin(A + turn) * L * far];
  return {
    view: [20, -440, 1480, 1240],
    wander: [at(-0.25, 1), at(0.1, 1.3), at(0.32, 1.02), at(-0.08, 0.96), at(0.2, 1.35), at(-0.32, 1.3)],
    layers: [{ src: '/art/iron.webp', box: [60, 0, 1290, 1160] }],
    state: () => ({ a: 0, b: 0, c: 0, g: 0, va: 0, vb: 0, vc: 0, vg: 0, t: 0 }),
    update(s, t, dt, time) {
      let a = Math.sin(time * 0.5) * 0.07, b = 0, c = Math.sin(time * 0.5 - 0.9) * 0.1, g = 0.12 + Math.sin(time * 0.8) * 0.14;
      if (t) {
        const to = wrap(Math.atan2(t.y - E.y, t.x - E.x) - A);
        a = clamp(-0.5, 0.75, to * 0.86);
        b = clamp(-0.12, 0.12, to * 0.14);
        c = clamp(-0.34, 0.34, (to - a) * 0.8);
        const d = Math.hypot(t.x - E.x, t.y - E.y) - L;
        g = Math.abs(d) < 190 && Math.abs(to) < 1 ? 0.5 + 0.2 * Math.sin(time * 5) : -0.1;
      }
      [s.a, s.va] = spring(s.a, s.va, a, 5, dt); [s.b, s.vb] = spring(s.b, s.vb, b, 3.4, dt);
      [s.c, s.vc] = spring(s.c, s.vc, c - clamp(-0.2, 0.2, s.va * 0.1), 8, dt); [s.g, s.vg] = spring(s.g, s.vg, g, 9, dt);
      s.t = time;
    },
    bend(s, _k, x, y, o) {
      o.x = x; o.y = y;
      const along = ((x - W.x) * -675 + (y - W.y) * 340) / 756;
      if (along > -60) {
        // Fingers close from the knuckles, the thumb comes to meet them.
        const finger = ss(275, 150, x) * ss(925, 960, y);
        const thumb = (1 - ss(925, 955, y)) * ss(330, 250, x);
        if (finger) { rot(o, 125, 1035, s.g * 0.6 * ss(1070, 985, y) * finger); rot(o, G.x, G.y, s.g * 0.85 * finger); }
        if (thumb) rot(o, TH.x, TH.y, -s.g * 0.4 * thumb);
        rot(o, W.x, W.y, s.c * ss(-60, 60, along));
      }
      // The bellows give across the whole elbow, on the line that halves it.
      const e = ss(-115, 115, (x - E.x) * -0.52 + (y - E.y) * 0.85);
      rot(o, E.x, E.y, s.a * e);
      rot(o, E.x, E.y, TURN);
      rot(o, 1500, 300, s.b * 0.5);
    },
  };
})();
