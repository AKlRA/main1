import { BufferAttribute, BufferGeometry, Color, LinearSRGBColorSpace, OrthographicCamera, Points, Scene, ShaderMaterial, Vector2, WebGLRenderer } from 'three';
import { damp, frameLoop, ramp } from './loop';

const COUNT = 11000;
/** Bengaluru. */
const HOME = { lat: 12.97, lon: 77.59 };

const VERT = /* glsl */ `
attribute vec3 text;attribute vec4 seed;
uniform float uSpin,uTilt,uR,uBurst,uForm,uTime,uDpr,uIn;
uniform vec2 uCentre,uPointer;
varying float vA;
void main(){
  vec3 p=position;
  float c=cos(uSpin),s=sin(uSpin);
  p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
  float ct=cos(uTilt),st=sin(uTilt);
  p=vec3(p.x,ct*p.y-st*p.z,st*p.y+ct*p.z);
  float front=smoothstep(-.15,.55,p.z);
  vec2 globe=p.xy*uR*mix(1.35,1.,uIn)+uCentre;
  // Each particle leaves and arrives in its own time, so the shape dissolves instead of snapping.
  float m=smoothstep(seed.x*.45,seed.x*.45+.55,uForm);
  float b=sin(3.14159*m);
  float a=seed.y*6.28318+uTime*.25+m*2.4;
  vec2 drift=vec2(cos(a),sin(a*1.3+seed.z*4.))*uR*(.25+seed.w*.85)*b;
  vec2 q=mix(globe,text.xy,m)+drift+normalize(p.xy+.001)*uBurst*uR*.12*seed.w*(1.-m);
  q+=vec2(sin(uTime*1.1+seed.y*40.),cos(uTime*.9+seed.z*40.))*mix(.7,.45,m);
  vec2 d=q-uPointer;float l=length(d);
  q+=d/max(l,1.)*38.*exp(-l*l/5200.);
  vA=mix(mix(.1,.95,front)*text.z,1.,m)*uIn;
  vA=mix(vA,.55,b*.7);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(q,0.,1.);
  gl_PointSize=mix(mix(1.7,2.7,front),2.4,m)*uDpr;
}`;
const FRAG = /* glsl */ `
precision mediump float;uniform vec3 uInk;varying float vA;
void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.32,d)*vA;gl_FragColor=vec4(uInk*a,a);}`;

export interface GlobeHandle {
  setProgress: (p: number) => void;
  dispose: () => void;
}

/** A dotted globe that turns to Bengaluru, comes apart, and settles into words. */
export async function particleGlobe(canvas: HTMLCanvasElement, marker: HTMLElement, lines: { wide: string[]; narrow: string[] }): Promise<GlobeHandle> {
  const [buf] = await Promise.all([
    fetch('/models/land.bin').then((r) => { if (!r.ok) throw new Error('land'); return r.arrayBuffer(); }),
    document.fonts.load("500 100px 'Host Grotesk Variable'"),
  ]);
  const land = new Int16Array(buf);
  const r = new WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true });
  r.outputColorSpace = LinearSRGBColorSpace;
  r.setClearColor(0, 0);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  r.setPixelRatio(dpr);
  const scene = new Scene();
  const cam = new OrthographicCamera(-1, 1, 1, -1, -10, 10);

  const pos = new Float32Array(COUNT * 3);
  const text = new Float32Array(COUNT * 3);
  const seed = new Float32Array(COUNT * 4);
  const nLand = land.length / 2;
  for (let i = 0; i < COUNT; i++) {
    let x: number, y: number, z: number;
    if (i < nLand) {
      const lon = (land[i * 2] / 180) * (Math.PI / 180);
      const lat = (land[i * 2 + 1] / 360) * (Math.PI / 180);
      x = Math.cos(lat) * Math.sin(lon);
      y = Math.sin(lat);
      z = Math.cos(lat) * Math.cos(lon);
    } else {
      // The rest mark the sea, evenly and faintly.
      const k = i - nLand;
      const n = COUNT - nLand;
      y = 1 - (2 * (k + 0.5)) / n;
      const a = k * 2.399963;
      const q = Math.sqrt(1 - y * y);
      x = Math.cos(a) * q;
      z = Math.sin(a) * q;
    }
    pos.set([x, y, z], i * 3);
    text[i * 3 + 2] = i < nLand ? 1 : 0.22;
    seed.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  const textAttr = new BufferAttribute(text, 3);
  g.setAttribute('text', textAttr);
  g.setAttribute('seed', new BufferAttribute(seed, 4));
  const u = {
    uSpin: { value: 0 }, uTilt: { value: 0.22 }, uR: { value: 200 }, uBurst: { value: 0 }, uForm: { value: 0 }, uTime: { value: 0 },
    uDpr: { value: dpr }, uIn: { value: 0 }, uCentre: { value: new Vector2() }, uPointer: { value: new Vector2(-1e5, -1e5) },
    uInk: { value: new Color().setStyle('#1540ee', LinearSRGBColorSpace) },
  };
  const mat = new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthTest: false, premultipliedAlpha: true });
  const points = new Points(g, mat);
  points.frustumCulled = false;
  scene.add(points);

  let W = 1;
  let H = 1;
  const setText = () => {
    const c = document.createElement('canvas');
    const k = 1;
    c.width = W * k;
    c.height = H * k;
    const ctx = c.getContext('2d', { willReadFrequently: true })!;
    const rows = W < 720 ? lines.narrow : lines.wide;
    ctx.font = "500 100px 'Host Grotesk Variable'";
    ctx.letterSpacing = '-4px';
    const widest = Math.max(...rows.map((l) => ctx.measureText(l).width));
    const size = Math.min(((W * 0.88) / widest) * 100, (H * 0.62) / rows.length);
    ctx.font = `500 ${size}px 'Host Grotesk Variable'`;
    ctx.letterSpacing = `${-0.04 * size}px`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    rows.forEach((l, i) => ctx.fillText(l, W / 2, H * 0.46 + (i - (rows.length - 1) / 2) * size * 0.98));
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    const hits: number[] = [];
    const step = W < 720 ? 1 : 2;
    for (let y = 0; y < c.height; y += step) for (let x = 0; x < c.width; x += step) if (px[(y * c.width + x) * 4 + 3] > 140) hits.push(x, y);
    const n = hits.length / 2;
    if (!n) return;
    // Walk the letters with a coprime stride so the dots spread evenly over them.
    for (let i = 0; i < COUNT; i++) {
      const j = Math.floor(((i * 0.618033988749895) % 1) * n);
      text[i * 3] = hits[j * 2] - W / 2 + (Math.random() - 0.5) * step;
      text[i * 3 + 1] = H / 2 - hits[j * 2 + 1] + (Math.random() - 0.5) * step;
    }
    textAttr.needsUpdate = true;
  };

  let target = 0;
  let p = 0;
  let intro = 0;
  let idle = 0;
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    const b = canvas.getBoundingClientRect();
    u.uPointer.value.set(e.clientX - b.left - b.width / 2, b.height / 2 - (e.clientY - b.top));
  };
  window.addEventListener('pointermove', move, { passive: true });

  const homeSpin = -HOME.lon * (Math.PI / 180);
  const stop = frameLoop(
    canvas,
    (dt, time) => {
      p = damp(p, target, 7, dt);
      intro = damp(intro, 1, 2.2, dt);
      idle += dt * 0.12 * (1 - ramp(0.0, 0.2, p));
      const turn = ramp(0, 0.34, p);
      u.uTime.value = time;
      u.uIn.value = intro;
      const from = homeSpin + 3.6 + (idle % (Math.PI * 2));
      u.uSpin.value = from + (homeSpin - from) * turn;
      u.uTilt.value = 0.42 - 0.2 * turn;
      u.uBurst.value = ramp(0.34, 0.5, p);
      u.uForm.value = ramp(0.38, 0.8, p);
      const R = Math.min(W * 0.4, H * 0.36) * (1 + 0.22 * turn);
      u.uR.value = R;
      u.uCentre.value.set(0, H * 0.03);
      // Pin the label to Bengaluru once the globe has turned to face us.
      const lat = HOME.lat * (Math.PI / 180);
      const lon = HOME.lon * (Math.PI / 180) + u.uSpin.value;
      const y = Math.sin(lat), z = Math.cos(lat) * Math.cos(lon), x = Math.cos(lat) * Math.sin(lon);
      const t = u.uTilt.value;
      const yy = Math.cos(t) * y - Math.sin(t) * z;
      const show = ramp(0.2, 0.3, p) * (1 - ramp(0.36, 0.42, p));
      marker.style.transform = `translate3d(${W / 2 + x * R}px, ${H / 2 - yy * R - H * 0.03}px, 0)`;
      marker.style.opacity = String(show);
      r.render(scene, cam);
    },
    (w, h) => {
      W = w;
      H = h;
      r.setSize(w, h, false);
      cam.left = -w / 2; cam.right = w / 2; cam.top = h / 2; cam.bottom = -h / 2;
      cam.updateProjectionMatrix();
      setText();
    },
  );

  return {
    setProgress: (v) => { target = v; },
    dispose() {
      stop();
      window.removeEventListener('pointermove', move);
      g.dispose();
      mat.dispose();
      r.dispose();
    },
  };
}
