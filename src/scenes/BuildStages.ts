import { Color, LinearSRGBColorSpace, LineBasicMaterial, LineSegments, Mesh, PerspectiveCamera, Points, Scene, ShaderMaterial, Vector2, WebGLRenderer, WebGLRenderTarget, WireframeGeometry, LinearFilter, PlaneGeometry, OrthographicCamera, type BufferGeometry, type Object3D } from 'three';
import { loadModel } from '../engrave/mesh';
import { engravingMaterial, INK } from '../engrave/Plate';
import { QUAD_VERT, TILE_FRAG } from '../engrave/shaders';
import { damp, frameLoop } from './loop';

const DOT_VERT = /* glsl */ `uniform float uDpr;varying float vF;void main(){vec3 n=normalize(normalMatrix*normal);vF=n.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=2.6*uDpr;}`;
const DOT_FRAG = /* glsl */ `precision mediump float;uniform vec3 uInk;varying float vF;void main(){if(vF<0.)discard;float a=smoothstep(.5,.3,length(gl_PointCoord-.5));gl_FragColor=vec4(uInk*a,a);}`;

/** One sculpture, four times, at the four stages of being made: points, structure, drawing, finished plate. */
export async function buildStages(canvas: HTMLCanvasElement, frames: HTMLElement[]) {
  const [full, lo] = await Promise.all([loadModel('lion'), loadModel('lion-lo')]);
  const r = new WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true });
  r.outputColorSpace = LinearSRGBColorSpace;
  r.setClearColor(0, 0);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  r.setPixelRatio(dpr);
  const cam = new PerspectiveCamera(24, 1, 0.1, 30);
  cam.position.z = 5.3;
  const ink = new Color().setStyle(INK.ink, LinearSRGBColorSpace);
  const scenes: Scene[] = [];
  const figs: Object3D[] = [];
  const add = (o: Object3D) => { const s = new Scene(); s.add(o); scenes.push(s); figs.push(o); o.frustumCulled = false; };

  const dots = new ShaderMaterial({ vertexShader: DOT_VERT, fragmentShader: DOT_FRAG, uniforms: { uDpr: { value: dpr }, uInk: { value: ink } }, transparent: true, premultipliedAlpha: true });
  add(new Points(lo, dots));

  // Structure: the wire frame, with its far side hidden by an invisible solid.
  const wire = new WireframeGeometry(lo as BufferGeometry);
  const wireMat = new LineBasicMaterial({ color: ink });
  const lines = new LineSegments(wire, wireMat);
  const solid = new ShaderMaterial({ vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(0.);}', colorWrite: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
  lines.add(new Mesh(lo, solid));
  lines.children[0].renderOrder = -1;
  add(lines);

  const draw = engravingMaterial('lion');
  add(new Mesh(full, draw));
  const done = engravingMaterial('lion');
  add(new Mesh(full, done));

  const target = new WebGLRenderTarget(4, 4, { samples: 4, minFilter: LinearFilter, magFilter: LinearFilter });
  const c = (h: string) => ({ value: new Color().setStyle(h, LinearSRGBColorSpace) });
  const comp = new ShaderMaterial({
    vertexShader: QUAD_VERT, fragmentShader: TILE_FRAG, depthTest: false, transparent: true, premultipliedAlpha: true,
    uniforms: { uReverse: { value: 0 }, uA: { value: target.texture }, uB: { value: null }, uTiles: { value: null }, uGrid: { value: new Vector2(1, 1) }, uCell: { value: new Vector2(1, 1) }, uTiled: { value: 0 }, uPaper: c('#ffffff'), uWash: c('#ffffff'), uMid: c('#ffffff'), uInk: c(INK.ink), uDeep: c(INK.deep) },
  });
  const quad = new Scene();
  quad.add(new Mesh(new PlaneGeometry(2, 2), comp));
  const flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const lookTo = new Vector2();
  const look = new Vector2();
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    lookTo.set((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1);
  };
  window.addEventListener('pointermove', move, { passive: true });
  let W = 1, H = 1;
  r.autoClear = false;

  const stop = frameLoop(
    canvas,
    (dt, time) => {
      look.x = damp(look.x, lookTo.x, 3, dt);
      look.y = damp(look.y, lookTo.y, 3, dt);
      const base = canvas.getBoundingClientRect();
      r.setRenderTarget(null);
      r.setScissorTest(false);
      r.clear();
      frames.forEach((el, i) => {
        const b = el.getBoundingClientRect();
        const x = b.left - base.left, y = b.top - base.top, w = b.width, h = b.height;
        if (b.bottom < -40 || b.top > window.innerHeight + 40 || w < 2) return;
        cam.aspect = w / h;
        cam.zoom = Math.min(1, (w / h) * 1.45);
        cam.updateProjectionMatrix();
        const f = figs[i];
        f.rotation.set(0.04 + look.y * 0.08, -0.45 + look.x * 0.55 + Math.sin(time * 0.35) * 0.12, 0);
        if (i >= 2) {
          const m = i === 2 ? draw : done;
          m.uniforms.uTime.value = time;
          m.uniforms.uLook.value.copy(look);
          m.uniforms.uD.value = 56;
          const tw = Math.round(w * dpr), thh = Math.round(h * dpr);
          if (target.width !== tw || target.height !== thh) target.setSize(tw, thh);
          // The finished plate is reversed: white line on solid ink.
          comp.uniforms.uReverse.value = i === 3 ? 1 : 0;
          r.setRenderTarget(target);
          r.setScissorTest(false);
          r.clear();
          r.render(scenes[i], cam);
          r.setRenderTarget(null);
        }
        r.setViewport(x, H - y - h, w, h);
        r.setScissor(x, H - y - h, w, h);
        r.setScissorTest(true);
        r.render(i >= 2 ? quad : scenes[i], i >= 2 ? flat : cam);
      });
      r.setViewport(0, 0, W, H);
    },
    (w, h) => { W = w; H = h; r.setSize(w, h, false); },
  );

  return () => {
    stop();
    window.removeEventListener('pointermove', move);
    [dots, wireMat, solid, draw, done, comp].forEach((m) => m.dispose());
    wire.dispose();
    target.dispose();
    r.dispose();
  };
}
