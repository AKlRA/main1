import { BufferAttribute, BufferGeometry, CanvasTexture, Color, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace, Mesh, PerspectiveCamera, Scene, ShaderMaterial, Vector2, WebGLRenderer } from 'three';
import { clamp01, damp, frameLoop, ramp } from './loop';

/** World height visible at z = 0. */
const VIEW = 6;
const CAM = 11;
const COLS = 14;
const ROWS = 7;
const SLOTS = 20;
const SUB = 10;
const ATLAS = 5;

const VERT = /* glsl */ `
attribute vec2 st;attribute vec4 cell;attribute vec2 slot;
uniform float uSpin,uTilt,uR,uMorph,uSel,uPick,uFlip,uSide;
uniform vec3 uGlobe,uRing;uniform vec2 uRad;
varying vec2 vSt,vCell;varying float vFace,vPick,vM,vKeep;
void main(){
  vSt=st;vCell=cell.zw;
  float lon=cell.x+(st.x-.5)*(6.28318/${COLS}.)*.9;
  float lat=cell.y+(st.y-.5)*.36*.9;
  vec3 n=vec3(cos(lat)*sin(lon+uSpin),sin(lat),cos(lat)*cos(lon+uSpin));
  float ct=cos(uTilt),s=sin(uTilt);
  n=vec3(n.x,ct*n.y-s*n.z,s*n.y+ct*n.z);
  vec3 g=n*uR+uGlobe;
  vFace=dot(n,normalize(vec3(0.,0.,${CAM}.)-g));
  float keep=slot.y;
  float m=smoothstep(slot.x/${SLOTS}.*.35,slot.x/${SLOTS}.*.35+.65,uMorph);
  float off=mod(slot.x-uSel+${SLOTS / 2}.,${SLOTS}.)-${SLOTS / 2}.;
  float pick=smoothstep(.75,.0,abs(off))*uPick*keep;
  float grow=1.+pick*.16;
  float ang=uSide-off*(6.28318/${SLOTS}.)-(st.x-.5)*(6.28318/${SLOTS}.)*.92*grow*uFlip;
  float rad=mix(uRad.x,uRad.y,.5)+(st.y-.5)*(uRad.y-uRad.x)*grow*uFlip+pick*.2;
  vec3 w=uRing+vec3(cos(ang)*rad,sin(ang)*rad,pick*.05);
  // Tiles that are not on the wheel fall away as the globe opens.
  vec3 gone=g*vec3(1.6,1.6,1.)+vec3(0.,0.,-6.*uMorph);
  vec3 p=mix(mix(gone,g,1.-uMorph),mix(g,w,m),keep);
  vPick=pick;vM=m*keep;vKeep=keep;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uAtlas;uniform float uMorph,uPick,uIn;uniform vec3 uFlood,uDeep;
varying vec2 vSt,vCell;varying float vFace,vPick,vM,vKeep;
void main(){
  float face=mix(vFace,1.,vM);
  if(face<.02)discard;
  float a=vKeep>.5?1.:1.-smoothstep(.0,.45,uMorph);
  if(a<.01)discard;
  vec2 e=vec2(.006);
  vec2 uv=(vCell+mix(e,1.-e,vSt))/${ATLAS}.;
  vec3 c=texture2D(uAtlas,uv).rgb;
  c=mix(uDeep,c,mix(smoothstep(.0,.6,face),1.,vM)*.94+.02);
  c=mix(c,mix(uFlood,c,.55),uPick*(1.-vPick)*vM);
  gl_FragColor=vec4(mix(uFlood,c,a*uIn),1.);
}`;

export interface WheelHandle {
  setProgress: (p: number) => void;
  dispose: () => void;
}

export interface WheelOptions {
  /** Every cover, for the globe. */
  covers: string[];
  /** Indices into covers that sit on the wheel, in order. */
  picks: number[];
  /** Called every frame with the selected position (fractional), how open the wheel is, and the wheel's hub in px. */
  onFrame: (sel: number, open: number, hub: { x: number; y: number; r: number }) => void;
}

/** A globe of project covers that rolls up, fills the view, then unrolls into a selector wheel. */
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
  const ctx = sheet.getContext('2d')!;
  ctx.fillStyle = '#0a2ab8';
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
      dirty = true;
    };
    im.src = src;
  });

  const col = (h: string) => ({ value: new Color().setStyle(h, LinearSRGBColorSpace) });
  const u = {
    uAtlas: { value: atlas }, uSpin: { value: 0 }, uTilt: { value: 0.1 }, uR: { value: 4 }, uMorph: { value: 0 }, uSel: { value: 0 }, uPick: { value: 0 },
    uFlip: { value: 1 }, uSide: { value: 0 }, uIn: { value: 0 }, uGlobe: { value: { x: 0, y: 0, z: 0 } }, uRing: { value: { x: 0, y: 0, z: 0 } }, uRad: { value: new Vector2(2, 2.6) },
    uFlood: col('#1540ee'), uDeep: col('#0a2ab8'),
  };
  const mat = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: 2 });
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
      const rise = ramp(0, 0.2, p);
      const zoom = ramp(0.13, 0.3, p);
      const morph = clamp01((p - 0.29) / 0.17);
      spin += dt * 0.09 * (1 - morph);
      const R = 3.7;
      u.uR.value = R;
      u.uGlobe.value = { x: 0, y: -(R + 0.35) * (1 - rise), z: -R + zoom * 4.6 * (1 - ramp(0.2, 0.9, morph)) };
      u.uSpin.value = spin + p * 3.4;
      u.uTilt.value = 0.38 * (1 - rise);
      u.uMorph.value = morph * morph * (3 - 2 * morph);
      u.uIn.value = fade;
      // Selection dwells on each project, then moves on.
      const raw = clamp01((p - 0.47) / 0.5) * last;
      const f = raw - Math.floor(raw);
      sel = damp(sel, Math.floor(raw) + ramp(0.22, 0.78, f), 11, dt);
      u.uSel.value = sel;
      u.uPick.value = ramp(0.42, 0.47, p);
      if (narrow) {
        const o = Math.min(vw * 0.6, VIEW * 0.285);
        u.uRad.value.set(o * 0.78, o);
        u.uRing.value = { x: 0, y: VIEW * 0.17, z: 0 };
        u.uSide.value = -Math.PI / 2;
        u.uFlip.value = -1;
      } else {
        u.uRad.value.set(1.98, 2.52);
        u.uRing.value = { x: -Math.min(vw * 0.22, 2.7), y: 0, z: 0 };
        u.uSide.value = 0;
        u.uFlip.value = 1;
      }
      const k = H / VIEW;
      opts.onFrame(sel, u.uPick.value, { x: W / 2 + u.uRing.value.x * k, y: H / 2 - u.uRing.value.y * k, r: (u.uRad.value.x - 0.12) * k });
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
