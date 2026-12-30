import { damp, frameLoop } from '../scenes/loop';

export interface Layer {
  src: string;
  /** Where the picture sits in the drawing. */
  box: [number, number, number, number];
}
export interface Figure<S> {
  /** The part of the drawing shown in the canvas: x, y, w, h. */
  view: [number, number, number, number];
  layers: Layer[];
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

/** Draws a flat illustration on a fine net and bends the net, so an arm or a trunk moves without a seam. */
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
  let target: { x: number; y: number } | null = null;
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
  const seen = { x: 0, y: 0, at: -1 };
  const move = (e: PointerEvent) => { if (e.pointerType !== 'touch' || e.type === 'pointerdown') { seen.x = e.clientX; seen.y = e.clientY; seen.at = performance.now(); } };
  window.addEventListener('pointermove', move, { passive: true });
  window.addEventListener('pointerdown', move, { passive: true });
  const stop = frameLoop(canvas, (dt, time) => {
    if (opts.reduced) return;
    target = null;
    if (seen.at > 0 && performance.now() - seen.at < 6000) {
      const b = canvas.getBoundingClientRect();
      const fx = (seen.x - b.left) / b.width;
      target = { x: fig.view[0] + (opts.mirror ? 1 - fx : fx) * fig.view[2], y: fig.view[1] + ((seen.y - b.top) / b.height) * fig.view[3] };
    }
    fig.update(state, target, dt, time);
    render();
  }, size);
  return () => {
    stop();
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerdown', move);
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

/** Apollo Belvedere, after Hendrick Goltzius, c. 1592 (Cleveland Museum of Art, CC0). The arm points; the cloak hangs from it. */
export const APOLLO: Figure<{ up: number; fore: number; head: number; lag: number; v: number; t: number }> = {
  view: [190, 40, 850, 600],
  layers: [{ src: '/art/apollo.webp', box: [190, 60, 844, 740] }],
  state: () => ({ up: 0, fore: 0, head: 0, lag: 0, v: 0, t: 0 }),
  update(s, t, dt, time) {
    let up = Math.sin(time * 0.6) * 0.05 - 0.02, fore = Math.sin(time * 0.6 - 0.8) * 0.05, head = Math.sin(time * 0.4) * 0.02;
    if (t) {
      const a = wrap(Math.atan2(t.y - 300, t.x - 612));
      const front = Math.abs(a) < 2;
      up = front ? clamp(-0.36, 0.3, a * 0.62) : up;
      const ex = 612 + Math.cos(up + 0.29) * 155, ey = 300 + Math.sin(up + 0.29) * 155;
      fore = front ? clamp(-0.42, 0.42, wrap(Math.atan2(t.y - ey, t.x - ex) + 0.155) - up) : fore;
      head = clamp(-0.1, 0.12, a * 0.16);
    }
    const old = s.up;
    s.up = damp(s.up, up, 4.2, dt); s.fore = damp(s.fore, fore, 5, dt); s.head = damp(s.head, head, 2.6, dt);
    // The cloth swings after the arm, like a loose spring.
    s.v += ((s.up - old) * 900 - s.lag * 46 - s.v * 5) * dt;
    s.lag += s.v * dt;
    s.t = time;
  },
  bend(s, _k, x, y, o) {
    o.x = x; o.y = y;
    const arm = (p: { x: number; y: number }, px: number) => { rot(p, 760, 345, s.fore * ss(725, 835, px)); rot(p, 612, 300, s.up * ss(588, 700, px)); };
    if (x > 588) {
      arm(o, x);
      const under = x < 760 ? 385 : x < 845 ? 352 : 372;
      const k = ss(under - 4, under + 74, y);
      if (k > 0) {
        const mid = x < 760 ? 300 + ((x - 612) / 148) * 45 : 345 - ((x - 760) / 255) * 40;
        const a = { x, y: mid };
        arm(a, x);
        const deep = Math.max(0, y - under);
        const w = ss(600, 760, x);
        const hx = x + (a.x - x) + (s.lag * 4 + Math.sin(s.t * 1.3 + x * 0.012 + y * 0.006) * 0.012) * deep * w;
        const hy = y + (a.y - mid);
        o.x += (hx - o.x) * k; o.y += (hy - o.y) * k;
      }
    } else if (x < 505) {
      rot(o, 428, 268, s.head * (1 - ss(196, 282, y)));
    }
  },
};

/** Indian elephant, from a coloured etching of the Zoological Society's elephant (Wellcome Collection, public domain). */
export const ELEPHANT: Figure<{ b: number[]; nod: number; ear: number; t: number }> = {
  view: [-250, -30, 1200, 740],
  layers: [
    { src: '/art/ele_tail.webp', box: [896, 230, 40, 370] },
    { src: '/art/ele_body.webp', box: [150, 40, 790, 664] },
    { src: '/art/ele_ear.webp', box: [376, 96, 128, 226] },
    { src: '/art/ele_trunk.webp', box: [150, 225, 120, 390] },
    { src: '/art/ele_tusk.webp', box: [150, 335, 120, 100] },
  ],
  state: () => ({ b: [0, 0, 0, 0], nod: 0, ear: 0, t: 0 }),
  update(s, t, dt, time) {
    const goal = [Math.sin(time * 0.7) * 0.1 + 0.04, Math.sin(time * 0.7 - 0.7) * 0.14, Math.sin(time * 0.7 - 1.4) * 0.18, Math.sin(time * 0.7 - 2) * 0.2];
    let nod = Math.sin(time * 0.5) * 0.012;
    if (t) {
      const d = Math.hypot(t.x - 225, t.y - 310);
      const a = wrap(Math.atan2(t.y - 310, t.x - 225) - 1.72); // from hanging straight down
      if (d < 1500 && a > -0.7) {
        // Far targets straighten the trunk; near ones curl it back to its own length.
        const curl = clamp(0, 1.3, (290 - d) / 170);
        const lift = clamp(-0.25, 2.5, a);
        goal[0] = lift * 0.34 - curl * 0.25; goal[1] = lift * 0.36 + curl * 0.5; goal[2] = lift * 0.26 + curl * 0.7; goal[3] = lift * 0.16 + curl * 0.6;
        nod = clamp(-0.03, 0.05, lift * 0.03);
      }
    }
    for (let i = 0; i < 4; i++) s.b[i] = damp(s.b[i], goal[i], 4.6 - i * 0.6, dt);
    s.nod = damp(s.nod, nod, 3, dt);
    s.ear = 0.5 + 0.5 * Math.sin(time * 1.25) * Math.sin(time * 0.41);
    s.t = time;
  },
  bend(s, k, x, y, o) {
    o.x = x; o.y = y;
    if (k === 0) { rot(o, 914, 240, (Math.sin(s.t * 1.1) * 0.09 - 0.07) * ss(235, 420, y)); return; }
    if (k === 2) { const w = ss(396, 486, x) * ss(100, 180, y); o.x += w * s.ear * 20; o.y += w * s.ear * 5; }
    if (k === 3) {
      // Points in the curled tip all ride on the last joint.
      const e = y + ss(188, 204, x) * ss(520, 545, y) * (620 - y);
      rot(o, 186, 540, s.b[3] * ss(500, 580, e));
      rot(o, 184, 470, s.b[2] * ss(425, 520, e));
      rot(o, 198, 395, s.b[1] * ss(345, 450, e));
      rot(o, 226, 318, s.b[0] * ss(296, 385, e));
    }
    const w = (1 - ss(300, 480, x)) * (k === 1 ? 1 - ss(350, 450, y) : 1);
    rot(o, 440, 210, s.nod * w);
  },
};
