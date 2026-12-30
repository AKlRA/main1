import { BufferAttribute, BufferGeometry } from 'three';

export type ModelName = 'horse' | 'shell' | 'crab' | 'octopus' | 'eagle' | 'lion' | 'lion-lo';

const cache = new Map<ModelName, Promise<BufferGeometry>>();

/** Layout: u32 vertices, u32 faces, i16 xyz (planar), i8 octahedral normals, u8 occlusion, u16 indices. */
function decode(buf: ArrayBuffer): BufferGeometry {
  const [n, faces] = new Uint32Array(buf, 0, 2);
  const p = new Int16Array(buf, 8, n * 3);
  const o = new Int8Array(buf, 8 + n * 6, n * 2);
  const a = new Uint8Array(buf, 8 + n * 8, n);
  const indexAt = 8 + n * 9 + ((n * 9) % 2);
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = p[i] / 32767;
    pos[i * 3 + 1] = p[n + i] / 32767;
    pos[i * 3 + 2] = p[2 * n + i] / 32767;
    let x = o[i] / 127;
    let y = o[n + i] / 127;
    const z = 1 - Math.abs(x) - Math.abs(y);
    if (z < 0) {
      const t = x;
      x = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1);
      y = (1 - Math.abs(t)) * (y >= 0 ? 1 : -1);
    }
    const l = Math.hypot(x, y, z) || 1;
    nor[i * 3] = x / l;
    nor[i * 3 + 1] = y / l;
    nor[i * 3 + 2] = z / l;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(pos, 3));
  g.setAttribute('normal', new BufferAttribute(nor, 3));
  g.setAttribute('ao', new BufferAttribute(a, 1, true));
  g.setIndex(new BufferAttribute(new Uint16Array(buf, indexAt, faces * 3), 1));
  return g;
}

const ARMS = 8;
const SEG = 72;
const RAD = 16;

/**
 * The octopus is generated, not scanned, so its arms can really move. Each vertex stores
 * which part it belongs to; the vertex shader poses it every frame.
 * part = (kind, a, b): kind 0..7 = arm index, 8 = body, 9/10 = eyes.
 */
function octopus(): BufferGeometry {
  const pos: number[] = [];
  const idx: number[] = [];
  const ao: number[] = [];
  const kind: number[] = [];
  const grid = (cols: number, rows: number, k: number, shade: (t: number) => number) => {
    const base = pos.length / 3;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        pos.push(j / rows, (i / cols) * Math.PI * 2, 0);
        ao.push(shade(j / rows));
        kind.push(k);
      }
    }
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const q = base + j * (cols + 1) + i;
        idx.push(q, q + 1, q + cols + 1, q + 1, q + cols + 2, q + cols + 1);
      }
    }
  };
  for (let a = 0; a < ARMS; a++) grid(RAD, SEG, a, (t) => 0.45 + 0.5 * Math.min(1, t * 4));
  grid(56, 48, 8, (t) => 0.5 + 0.45 * Math.min(1, t * 3));
  grid(18, 12, 9, () => 0.9);
  grid(18, 12, 10, () => 0.9);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('ao', new BufferAttribute(new Float32Array(ao), 1));
  g.setAttribute('kind', new BufferAttribute(new Float32Array(kind), 1));
  g.setIndex(idx);
  return g;
}

export function loadModel(name: ModelName): Promise<BufferGeometry> {
  let hit = cache.get(name);
  if (!hit) {
    hit =
      name === 'octopus'
        ? Promise.resolve(octopus())
        : fetch(`/models/${name}.bin`).then((r) => {
            if (!r.ok) throw new Error(`Model ${name}: ${r.status}`);
            return r.arrayBuffer();
          }).then(decode);
    hit.catch(() => cache.delete(name));
    cache.set(name, hit);
  }
  return hit;
}
