import {
  Color, DataTexture, LinearFilter, LinearSRGBColorSpace, Mesh, NearestFilter, OrthographicCamera, PerspectiveCamera,
  PlaneGeometry, RGBAFormat, Scene, ShaderMaterial, Vector2, WebGLRenderTarget, WebGLRenderer,
} from 'three';
import { loadModel, type ModelName } from './mesh';
import { FRAG, QUAD_VERT, TILE_FRAG, VERT } from './shaders';

export interface Pose {
  model: ModelName;
  /** Euler rotation at rest. */
  rot: [number, number, number];
  scale: number;
  offset?: [number, number];
  /** Engraved lines per unit. */
  density?: number;
  /** How far, in radians, the figure sways around the vertical axis; for figures with no movement of their own. */
  sway?: number;
}

export interface PlateOptions {
  /** Tile size in CSS px, or 0 for a plain, untiled plate. */
  cell: (w: number, h: number) => number;
  /** Tiles that stay reversed, as fractions of the canvas. */
  accents?: [number, number][];
  /** Chance, 0..1, that a tile near the bottom edge stays blank, so the figure dissolves into the grid. */
  dissolve?: number;
  reduced: boolean;
}

export const INK = { paper: '#ffffff', wash: '#c8d7ff', mid: '#7f9fff', ink: '#1540ee', deep: '#071c86' };

const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function engravingMaterial(model: ModelName) {
  const key = model.replace('-lo', '').toUpperCase();
  return new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    defines: { [`M_${key}`]: 1 },
    side: model === 'octopus' ? 2 : 0,
    uniforms: {
      uTime: { value: 0 }, uLook: { value: new Vector2() }, uPace: { value: 2.4 }, uD: { value: 62 }, uFlat: { value: 0 },
    },
  });
}

interface Figure { mesh: Mesh; mat: ShaderMaterial; pose: Pose }

interface Tile { show: number; showAt: number; inv: number; sw: number; swAt: number; heat: number; idle: number; accent: boolean; blank: boolean }

/** A live engraved figure, printed through a grid of turning tiles. */
export class Plate {
  private r: WebGLRenderer;
  private scene = new Scene();
  private cam = new PerspectiveCamera(26, 1, 0.1, 30);
  private quadScene = new Scene();
  private quadCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private quad: ShaderMaterial;
  private a: WebGLRenderTarget;
  private b: WebGLRenderTarget;
  private tex = new DataTexture(new Uint8Array(4), 1, 1, RGBAFormat);
  private tiles: Tile[] = [];
  private cols = 1;
  private rows = 1;
  private w = 1;
  private h = 1;
  private figures = new Map<ModelName, Figure>();
  private current: Figure | null = null;
  private next: Figure | null = null;
  private wanted: ModelName | null = null;
  private queued: Pose | null = null;
  private raf = 0;
  private last = 0;
  private time = 0;
  private look = new Vector2();
  private lookTo = new Vector2();
  private pointer = { x: -1e4, y: -1e4, on: false };
  private ro: ResizeObserver;
  private io: IntersectionObserver;
  private visible = false;
  private dead = false;
  private slow = 0;
  private dpr = Math.min(window.devicePixelRatio || 1, 2);
  private born = 0;
  private canvas: HTMLCanvasElement;
  private opts: PlateOptions;
  onReady?: () => void;

  constructor(canvas: HTMLCanvasElement, opts: PlateOptions) {
    this.canvas = canvas;
    this.opts = opts;
    this.r = new WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
    this.r.outputColorSpace = LinearSRGBColorSpace;
    this.r.setClearColor(0, 0);
    this.cam.position.z = 5.2;
    const rt = () => new WebGLRenderTarget(4, 4, { samples: 4, minFilter: LinearFilter, magFilter: LinearFilter });
    this.a = rt();
    this.b = rt();
    const c = (hex: string) => ({ value: new Color().setStyle(hex, LinearSRGBColorSpace) });
    this.quad = new ShaderMaterial({
      vertexShader: QUAD_VERT,
      fragmentShader: TILE_FRAG,
      depthTest: false,
      uniforms: {
        uA: { value: this.a.texture }, uB: { value: this.b.texture }, uTiles: { value: this.tex },
        uGrid: { value: new Vector2(1, 1) }, uCell: { value: new Vector2(1, 1) }, uTiled: { value: 1 }, uReverse: { value: 0 },
        uPaper: c(INK.paper), uWash: c(INK.wash), uMid: c(INK.mid), uInk: c(INK.ink), uDeep: c(INK.deep),
      },
    });
    this.quadScene.add(new Mesh(new PlaneGeometry(2, 2), this.quad));
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.io = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.start();
    }, { rootMargin: '80px' });
    this.io.observe(canvas);
    this.resize();
    window.addEventListener('pointermove', this.move, { passive: true });
    document.addEventListener('visibilitychange', this.start);
  }

  /** Show a figure. If one is already on the plate, the tiles turn over in a wave to reveal the new one. */
  async show(pose: Pose) {
    if (this.wanted === pose.model) return;
    this.wanted = pose.model;
    const geo = await loadModel(pose.model);
    if (this.dead || this.wanted !== pose.model) return;
    if (this.next) { this.queued = pose; return; }
    let fig = this.figures.get(pose.model);
    if (!fig) {
      const mat = engravingMaterial(pose.model);
      const mesh = new Mesh(geo, mat);
      mesh.frustumCulled = false;
      fig = { mesh, mat, pose };
      this.figures.set(pose.model, fig);
      this.scene.add(mesh);
      mesh.visible = false;
    }
    if (fig === this.current) return;
    if (!this.current) {
      this.current = fig;
      this.born = this.time;
      this.wave('show', -0.1, 1.05);
      this.onReady?.();
    } else if (this.opts.reduced || !this.tiles.length) {
      this.current = fig;
    } else {
      this.next = fig;
      this.wave('sw', 1.1, 0.5);
    }
    this.start();
  }

  private wave(kind: 'show' | 'sw', fromX: number, fromY: number) {
    this.tiles.forEach((t, i) => {
      const x = (i % this.cols) / this.cols;
      const y = Math.floor(i / this.cols) / this.rows;
      const at = this.time + Math.hypot(x - fromX, (y - (1 - fromY)) * 0.8) * (kind === 'show' ? 1.0 : 0.6) + hash(i, 3) * 0.3;
      if (kind === 'show') t.showAt = this.opts.reduced ? 0 : at;
      else { t.swAt = at; t.sw = 0; }
    });
  }

  private move = (e: PointerEvent) => {
    if (e.pointerType === 'touch' || !this.visible) return;
    const b = this.canvas.getBoundingClientRect();
    this.pointer.x = e.clientX - b.left;
    this.pointer.y = e.clientY - b.top;
    this.pointer.on = true;
    const cx = b.left + b.width / 2;
    const cy = b.top + b.height / 2;
    this.lookTo.set(
      Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.5))),
      Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.6))),
    );
  };

  private resize() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.w = w;
    this.h = h;
    this.r.setPixelRatio(this.dpr);
    this.r.setSize(w, h, false);
    this.a.setSize(w * this.dpr, h * this.dpr);
    this.b.setSize(w * this.dpr, h * this.dpr);
    this.cam.aspect = w / h;
    // Fit the figure to the shorter side.
    this.cam.zoom = Math.min(1, w / h);
    this.cam.updateProjectionMatrix();
    const cell = this.opts.cell(w, h);
    this.quad.uniforms.uTiled.value = cell ? 1 : 0;
    if (cell) {
      const cols = Math.max(1, Math.round(w / cell));
      const rows = Math.max(1, Math.round(h / cell));
      if (cols !== this.cols || rows !== this.rows || !this.tiles.length) {
        const live = !!this.current;
        this.cols = cols;
        this.rows = rows;
        this.tiles = Array.from({ length: cols * rows }, (_, i) => {
          const y = Math.floor(i / cols) / Math.max(1, rows - 1);
          const drop = Math.max(0, (y - 0.62) / 0.38) * (this.opts.dissolve ?? 0);
          return { show: live ? 1 : 0, showAt: live ? 0 : Infinity, inv: 0, sw: 0, swAt: Infinity, heat: 0, idle: 0, accent: false, blank: hash(i % cols, Math.floor(i / cols)) < drop };
        });
        this.opts.accents?.forEach(([x, y]) => {
          const t = this.tiles[Math.min(rows - 1, Math.floor(y * rows)) * cols + Math.min(cols - 1, Math.floor(x * cols))];
          if (t) { t.accent = true; t.blank = false; }
        });
        if (this.next) { this.current = this.next; this.next = null; }
        this.tex.dispose();
        this.tex = new DataTexture(new Uint8Array(cols * rows * 4), cols, rows, RGBAFormat);
        this.tex.minFilter = this.tex.magFilter = NearestFilter;
        this.quad.uniforms.uTiles.value = this.tex;
        this.quad.uniforms.uGrid.value.set(cols, rows);
      }
      this.quad.uniforms.uCell.value.set((w / this.cols) * this.dpr, (h / this.rows) * this.dpr);
    }
    this.start();
    if (this.opts.reduced) this.frame(performance.now());
  }

  private start = () => {
    if (this.raf || this.dead || !this.visible || document.hidden) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  };

  private stepTiles(dt: number) {
    const data = this.tex.image.data as Uint8Array;
    const cw = this.w / this.cols;
    const ch = this.h / this.rows;
    const reach = Math.max(cw, ch) * 1.15;
    let swapping = false;
    if (!this.opts.reduced && this.current && Math.random() < dt * 1.1) {
      const t = this.tiles[(Math.random() * this.tiles.length) | 0];
      if (!t.blank && !t.accent) t.idle = 1.6 + Math.random() * 1.6;
    }
    for (let i = 0; i < this.tiles.length; i++) {
      const t = this.tiles[i];
      const col = i % this.cols;
      const row = (i / this.cols) | 0;
      if (this.time >= t.showAt) t.show = this.opts.reduced ? 1 : damp(t.show, 1, 5, dt);
      if (this.pointer.on) {
        const d = Math.hypot((col + 0.5) * cw - this.pointer.x, (row + 0.5) * ch - this.pointer.y);
        if (d < reach) t.heat = Math.max(t.heat, 1.15 - d / reach);
      }
      t.heat = Math.max(0, t.heat - dt * 0.9);
      t.idle = Math.max(0, t.idle - dt);
      const on = t.accent !== (t.heat > 0.3 || t.idle > 0);
      t.inv = this.opts.reduced ? Number(t.accent) : damp(t.inv, on ? 1 : 0, 6.5, dt);
      if (this.next) {
        if (this.time >= t.swAt) t.sw = Math.min(1, t.sw + dt * 1.9);
        if (t.sw < 1) swapping = true;
      }
      const ease = t.sw * t.sw * (3 - 2 * t.sw);
      const o = ((this.rows - 1 - row) * this.cols + col) * 4;
      data[o] = t.blank && !t.accent ? t.inv * t.show * 255 : t.show * 255;
      data[o + 1] = Math.min(1, t.inv * 1.02) * 255;
      data[o + 2] = ease * 255;
      data[o + 3] = Math.min(1, t.heat * 1.5) * 255;
    }
    this.tex.needsUpdate = true;
    if (this.next && !swapping) {
      this.current = this.next;
      this.next = null;
      this.tiles.forEach((t) => { t.sw = 0; t.swAt = Infinity; });
      for (let i = 2; i < data.length; i += 4) data[i] = 0;
      const q = this.queued;
      this.queued = null;
      if (q && q.model !== this.current.pose.model) { this.wanted = null; void this.show(q); }
    }
  }

  private print(fig: Figure, target: WebGLRenderTarget) {
    const { mesh, mat, pose } = fig;
    this.figures.forEach((f) => { f.mesh.visible = f === fig; });
    mat.uniforms.uTime.value = this.time;
    mat.uniforms.uLook.value.copy(this.look);
    mat.uniforms.uD.value = pose.density ?? 62;
    const settle = this.opts.reduced ? 0 : Math.exp(-(this.time - this.born) * 1.1) * 0.5;
    mesh.rotation.set(pose.rot[0] + this.look.y * 0.1, pose.rot[1] + this.look.x * 0.3 - settle + Math.sin(this.time * 0.45) * (pose.sway ?? 0), pose.rot[2]);
    mesh.scale.setScalar(pose.scale);
    mesh.position.set(pose.offset?.[0] ?? 0, (pose.offset?.[1] ?? 0) + Math.sin(this.time * 0.7) * 0.012, 0);
    this.r.setRenderTarget(target);
    this.r.clear();
    this.r.render(this.scene, this.cam);
  }

  private frame = (now: number) => {
    this.raf = 0;
    if (this.dead) return;
    const raw = (now - this.last) / 1000;
    const dt = Math.min(0.05, Math.max(0, raw));
    this.last = now;
    // Drop resolution, once or twice, if the device can't keep up.
    if (raw > 0.03 && raw < 0.4) this.slow++;
    else this.slow = Math.max(0, this.slow - 1);
    if (this.slow > 45 && this.dpr > 1) { this.dpr = Math.max(1, this.dpr - 0.5); this.slow = 0; this.resize(); }
    if (!this.opts.reduced) this.time += dt;
    this.look.x = damp(this.look.x, this.lookTo.x, 3.2, dt);
    this.look.y = damp(this.look.y, this.lookTo.y, 3.2, dt);
    if (this.current) {
      if (this.tiles.length) this.stepTiles(dt);
      this.print(this.current, this.a);
      if (this.next) this.print(this.next, this.b);
      this.r.setRenderTarget(null);
      this.r.render(this.quadScene, this.quadCam);
    }
    if (this.visible && !document.hidden && !(this.opts.reduced && this.current)) this.raf = requestAnimationFrame(this.frame);
  };

  dispose() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    this.io.disconnect();
    window.removeEventListener('pointermove', this.move);
    document.removeEventListener('visibilitychange', this.start);
    this.figures.forEach((f) => f.mat.dispose());
    this.quad.dispose();
    this.tex.dispose();
    this.a.dispose();
    this.b.dispose();
    this.r.dispose();
  }
}
