import { BufferAttribute, BufferGeometry, CanvasTexture, Color, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Mesh, PerspectiveCamera, Scene, ShaderMaterial, Vector2, WebGLRenderer } from 'three';
import { clamp01, damp, frameLoop, ramp } from './loop';

/** World height visible at z = 0. */
const VIEW = 6;
const CAM = 11;
const COLS = 14;
const ROWS = 7;
const SLOTS = 20;
const SUB = 8;
const ATLAS = 5;

const VERT = /* glsl */ `
attribute vec2 st;attribute vec4 cell;attribute vec2 slot;
uniform float uSpin,uTilt,uR,uMorph;uniform float uSel,uPick;
uniform vec3 uGlobe,uRing;uniform vec2 uRad;
varying vec2 vSt,vCell,vN;varying float vFace,vM,vKeep;
void main(){
  vSt=st;vCell=cell.zw;
  float lon=cell.x+(st.x-.5)*(6.28318/${COLS}.)*.93;
  float lat=cell.y+(st.y-.5)*.36*.93;
  vec3 n=vec3(cos(lat)*sin(lon+uSpin),sin(lat),cos(lat)*cos(lon+uSpin));
  float ct=cos(uTilt),s=sin(uTilt);
  n=vec3(n.x,ct*n.y-s*n.z,s*n.y+ct*n.z);
  vec3 g=n*uR+uGlobe;
  vN=n.xy;
  vFace=dot(n,normalize(vec3(0.,0.,${CAM}.)-g));
  float keep=slot.y;
  float m=smoothstep(slot.x/${SLOTS}.*.35,slot.x/${SLOTS}.*.35+.65,uMorph);
  float off=mod(slot.x-uSel+${SLOTS / 2}.,${SLOTS}.)-${SLOTS / 2}.;
  // The next project comes down from above, the way the crane's feet push the wheel.
  float ang=off*(6.28318/${SLOTS}.)-(st.x-.5)*(6.28318/${SLOTS}.)*.94;
  float rad=mix(uRad.x,uRad.y,.5)+(st.y-.5)*(uRad.y-uRad.x);
  vec3 w=uRing+vec3(cos(ang)*rad,sin(ang)*rad,0.);
  vec3 lift=vec3(0.,0.,sin(3.14159*m)*1.6);
  vec3 p=mix(g,mix(g,w,m)+lift,keep);
  vM=m*keep;vKeep=keep;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uAtlas;uniform float uMorph,uIn;uniform vec3 uInk,uWash;
varying vec2 vSt,vCell,vN;varying float vFace,vM,vKeep;
void main(){
  float face=mix(vFace,1.,vM);
  if(face<.02)discard;
  // Squares that are not on the wheel shrink away inside their frames.
  float gone=(1.-vKeep)*smoothstep(0.,.5,uMorph);
  vec2 c0=abs(vSt-.5);
  if(max(c0.x,c0.y)>.5*(1.-gone)||gone>.99)discard;
  vec2 e=vec2(.006);
  vec2 uv=(vCell+mix(e,1.-e,vSt))/${ATLAS}.;
  vec3 c=texture2D(uAtlas,uv).rgb;
  // Flat wash and a hatch on the side away from the light, as on the other drawings.
  float tone=clamp(.55-dot(vN,vec2(-.5,.62))*.55-(face-.6)*.5,0.,1.)*(1.-vM);
  c=mix(c,c*uWash,smoothstep(.42,.5,tone));
  float h=abs(fract((gl_FragCoord.x+gl_FragCoord.y)/9.)-.5)*2.;
  c=mix(c,uInk,smoothstep(.62,.95,tone)*step(h,.62)*.9);
  gl_FragColor=vec4(c,1.)*uIn;
}`;

/** Redraws a screenshot as an engraving: ink lines on paper that swell where the picture is dark. */
function engrave(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number) {
  const im = ctx.getImageData(x0, y0, w, h);
  const d = im.data;
  const L = new Float32Array(w * h);
  let mean = 0;
  for (let i = 0; i < L.length; i++) { L[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255; mean += L[i]; }
  // Dark sites print as their negative, so every plate stays mostly paper.
  if (mean / L.length < 0.45) for (let i = 0; i < L.length; i++) L[i] = 1 - L[i];
  const sorted = Float32Array.from(L).sort();
  const lo = sorted[Math.floor(L.length * 0.03)], hi = Math.max(lo + 0.2, sorted[Math.floor(L.length * 0.8)]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    const dark = 1 - Math.min(1, Math.max(0, (L[i] - lo) / (hi - lo)));
    const v = ((y + Math.sin(x * 0.035) * 2.2) / 5) % 1;
    const line = Math.abs((v + 1) % 1 - 0.5) * 2;
    const solid = Math.max(0, (dark - 0.72) / 0.28);
    const ink = Math.max(solid, Math.min(1, Math.max(0, (dark * 1.05 - line) * 3)));
    d[i * 4] = 255 - ink * 224; d[i * 4 + 1] = 255 - ink * 192; d[i * 4 + 2] = 255 - ink * 17;
  }
  ctx.putImageData(im, x0, y0);
  ctx.strokeStyle = '#1f3fee'; ctx.lineWidth = 5; ctx.strokeRect(x0 + 4, y0 + 4, w - 8, h - 8);
}

export interface Dial {
  /** Fractional position in the list of picks. */
  sel: number;
  /** 0 globe, 1 wheel. */
  morph: number;
  open: number;
  progress: number;
  /** Hub of the wheel and its inner and outer edge, in px. */
  x: number; y: number; inner: number; outer: number;
  /** The globe as seen, in px. */
  globe: { x: number; y: number; r: number };
}
export interface WheelHandle {
  setProgress: (p: number) => void;
  dispose: () => void;
}

export interface WheelOptions {
  /** Every cover, for the globe. */
  covers: string[];
  /** Indices into covers that sit on the wheel, in order. */
  picks: number[];
  onFrame: (d: Dial, dt: number) => void;
}

/** A globe papered with engraved project covers, which peel off and settle into a dial. */
export function workWheel(canvas: HTMLCanvasElement, opts: WheelOptions): WheelHandle {
  const r = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  r.outputColorSpace = LinearSRGBColorSpace;
  r.setClearColor(0, 0);
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new Scene();
  const cam = new PerspectiveCamera((2 * Math.atan(VIEW / 2 / CAM) * 180) / Math.PI, 1, 0.1, 60);
  cam.position.z = CAM;

  const st: number[] = [];
  const cell: number[] = [];
  const slot: number[] = [];
  const idx: number[] = [];
  const mid = (ROWS - 1) / 2;
  let extra = 0;
  // The wheel's tiles start on the rows nearest the middle of the globe.
  const order = Array.from({ length: COLS * ROWS }, (_, i) => i).sort((a, b) => Math.abs(Math.floor(a / COLS) - mid) - Math.abs(Math.floor(b / COLS) - mid));
  order.forEach((t, rank) => {
    const row = Math.floor(t / COLS);
    const col = t % COLS;
    const onWheel = rank < SLOTS;
    const cover = onWheel ? opts.picks[rank % opts.picks.length] : (extra++ * 7 + 3) % opts.covers.length;
    const base = st.length / 2;
    for (let j = 0; j <= SUB; j++) {
      for (let i = 0; i <= SUB; i++) {
        st.push(i / SUB, j / SUB);
        cell.push((col / COLS) * Math.PI * 2 + (row % 2 ? Math.PI / COLS : 0), (row - mid) * 0.36, cover % ATLAS, ATLAS - 1 - Math.floor(cover / ATLAS));
        slot.push(onWheel ? rank : 0, onWheel ? 1 : 0);
      }
    }
    for (let j = 0; j < SUB; j++) for (let i = 0; i < SUB; i++) {
      const q = base + j * (SUB + 1) + i;
      idx.push(q, q + 1, q + SUB + 1, q + 1, q + SUB + 2, q + SUB + 1);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array((st.length / 2) * 3), 3));
  g.setAttribute('st', new BufferAttribute(new Float32Array(st), 2));
  g.setAttribute('cell', new BufferAttribute(new Float32Array(cell), 4));
  g.setAttribute('slot', new BufferAttribute(new Float32Array(slot), 2));
  g.setIndex(idx);

  const tw = 460;
  const th = 288;
  const sheet = document.createElement('canvas');
  sheet.width = tw * ATLAS;
  sheet.height = th * ATLAS;
  const ctx = sheet.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#dfe7ff';
  ctx.fillRect(0, 0, sheet.width, sheet.height);
  const atlas = new CanvasTexture(sheet);
  atlas.minFilter = LinearMipmapLinearFilter;
  atlas.magFilter = LinearFilter;
  atlas.anisotropy = r.capabilities.getMaxAnisotropy();
  let dirty = false;
  let dead = false;
  opts.covers.forEach((src, i) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => {
      if (dead) return;
      ctx.drawImage(im, (i % ATLAS) * tw, Math.floor(i / ATLAS) * th, tw, th);
      engrave(ctx, (i % ATLAS) * tw, Math.floor(i / ATLAS) * th, tw, th);
      dirty = true;
    };
    im.src = src;
  });

  const col = (h: string) => ({ value: new Color().setStyle(h, LinearSRGBColorSpace) });
  const u = {
    uAtlas: { value: atlas }, uSpin: { value: 0 }, uTilt: { value: 0.1 }, uR: { value: 4 }, uMorph: { value: 0 }, uSel: { value: 0 }, uPick: { value: 0 },
    uIn: { value: 0 }, uGlobe: { value: { x: 0, y: 0, z: 0 } }, uRing: { value: { x: 0, y: 0, z: 0 } }, uRad: { value: new Vector2(2, 2.6) },
    uInk: col('#1f3fee'), uWash: col('#bccbff'),
  };
  const mat = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: 2, transparent: true, premultipliedAlpha: true });
  const mesh = new Mesh(g, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);

  let W = 1, H = 1, target = 0, p = 0, spin = 0, sel = 0, fade = 0;
  const last = opts.picks.length - 1;

  const stop = frameLoop(
    canvas,
    (dt) => {
      if (dirty) { atlas.needsUpdate = true; dirty = false; }
      p = damp(p, target, 8, dt);
      fade = damp(fade, 1, 3, dt);
      const aspect = W / H;
      const narrow = aspect < 0.9;
      const vw = VIEW * aspect;
      const rise = ramp(0.02, 0.26, p);
      const morph = clamp01((p - 0.28) / 0.16);
      spin -= dt * 0.12 * (1 - morph);
      // The wheel: beside the list on a wide screen, above it on a narrow one.
      const outer = narrow ? Math.min(vw * 0.37, VIEW * 0.24) : Math.min(VIEW * 0.415, vw * 0.235);
      const inner = outer * 0.755;
      const hx = narrow ? -vw * 0.09 : -vw * 0.5 + outer + Math.max(0.42, vw * 0.045);
      const hy = narrow ? VIEW * 0.12 : -0.14;
      const R0 = narrow ? Math.min(3.7, vw * 0.85) : 3.7;
      const R = R0 + (inner * 0.86 - R0) * rise;
      const gx = hx * rise;
      const gy = -(R0 + (narrow ? 0.9 : 0.55)) * (1 - rise) + (hy - inner * 0.95) * rise;
      u.uR.value = R;
      u.uGlobe.value = { x: gx, y: gy, z: 0 };
      u.uSpin.value = spin - p * 7;
      u.uTilt.value = 0.3;
      u.uMorph.value = morph * morph * (3 - 2 * morph);
      u.uIn.value = fade;
      // Selection dwells on each project, then moves on.
      const raw = clamp01((p - 0.47) / 0.5) * last;
      const f = raw - Math.floor(raw);
      sel = damp(sel, Math.floor(raw) + ramp(0.25, 0.75, f), 11, dt);
      u.uSel.value = sel;
      u.uRad.value.set(inner, outer);
      u.uRing.value = { x: hx, y: hy, z: 0 };
      const k = H / VIEW;
      const seen = CAM / Math.sqrt(CAM * CAM - R * R);
      opts.onFrame({
        sel, morph: u.uMorph.value, open: ramp(0.42, 0.47, p), progress: p,
        x: W / 2 + hx * k, y: H / 2 - hy * k, inner: inner * k, outer: outer * k,
        globe: { x: W / 2 + gx * k, y: H / 2 - gy * k, r: R * seen * k },
      }, dt);
      r.render(scene, cam);
    },
    (w, h) => {
      W = w; H = h;
      r.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    },
  );

  return {
    setProgress: (v) => { target = v; },
    dispose() {
      dead = true;
      stop();
      g.dispose(); mat.dispose(); atlas.dispose(); r.dispose();
    },
  };
}
