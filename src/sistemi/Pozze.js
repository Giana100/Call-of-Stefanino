import * as T from 'three';
import { V } from './Scena.js';

const { min, max, sin, cos, abs, hypot, atan2 } = Math;
// Una sola texture di gocce a bordo irregolare. Il centro lascia trasparire
// asfalto e mattoni, le increspature restano visibili anche di notte.
function texture() {
  const n = 192,
    map = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const x = (((i % n) + 0.5) * 2) / n - 1,
      z = ((Math.floor(i / n) + 0.5) * 2) / n - 1;
    const r = hypot(x, z),
      a = atan2(z, x);
    const q =
      sin(28 * x + cos(12 * z)) * 0.37 +
      sin(17 * z + cos(27 * x)) * 0.29 +
      sin(59 * z + cos(52 * x)) * 0.13;
    const edge = 0.82 - r + 0.074 * cos(6 * a) + 0.029 * sin(a * 13) + q * 0.108;
    const swirl = sin(42 * edge + q * 2);
    const ink = min(1, max(0, edge * 14)) * (0.56 + 0.17 * q + 0.12 * swirl);
    const wet = max(0, 1 - abs(edge - 0.074) * 11);
    const shine = max(0, cos(151 * x + 48 * z + sin(9 * a)) + cos(145 * z) - 1.36);
    const bright = min(255, 175 + wet * 80 + swirl * 27 + shine * 86);
    map.set(
      [
        bright,
        bright,
        bright,
        255 * min(1, max(0, ink + 0.42 * wet + 0.98 * shine * min(1, max(0, (1 - r) * 7)))),
      ],
      4 * i,
    );
  }
  const tex = new T.DataTexture(map, n, n);
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
const cells = 10,
  stride = cells + 1,
  vertices = stride * stride,
  slots = 56;
const tint = new T.Color(),
  p = V();
// La quota di ogni vertice viene campionata solo al primo impatto. Le
// pozze seguono le falde dei tetti e le pendenze senza un render target.
export class Pozze {
  constructor(context) {
    this.c = context;
    this.cache = new WeakMap();
    const geo = new T.BufferGeometry(),
      count = vertices * slots;
    const uv = new Float32Array(count * 2),
      indices = [];
    for (let slot = 0; slot < slots; slot++)
      for (let j = 0; j < vertices; j++) {
        const x = j % stride,
          z = Math.floor(j / stride),
          i = slot * vertices + j;
        uv[2 * i] = x / cells;
        uv[2 * i + 1] = z / cells;
        if (x < cells && z < cells) indices.push(i, i + stride, i + 1, i + 1, i + stride, i + stride + 1);
      }
    geo.setIndex(indices);
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    this.positions = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
    this.colors = new T.BufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage);
    geo.setAttribute('position', this.positions);
    geo.setAttribute('color', this.colors);
    const material = new T.MeshBasicMaterial({
      map: texture(),
      vertexColors: true,
      depthWrite: false,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    this.mesh = new T.Mesh(geo, material);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'Dispensa · tracce a terra';
    context.root.add(this.mesh);
    this.n = 0;
    this.flush();
  }
  sample(zone, r) {
    const pos = zone.pos || zone;
    const a = this.cache.get(zone) ?? {
      xyz: new Float32Array(3 * vertices),
      fade: new Float32Array(vertices),
    };
    if (a.r === r && a.revision === zone.revision && a.x === pos.x && a.z === pos.z && a.y === pos.y)
      return a;
    this.cache.set(zone, a);
    Object.assign(a, { x: pos.x, y: pos.y, z: pos.z, r, revision: zone.revision });
    const angle = (pos.x * 1.31 + pos.z) * 0.7,
      u = sin(angle),
      v = cos(angle);
    for (let j = 0; j < vertices; j++) {
      const x = (((j % stride) * 2) / cells - 1) * r,
        z = ((Math.floor(j / stride) * 2) / cells - 1) * r;
      p.set(pos.x + x * v - z * u, pos.y + 0.236, pos.z + x * u + z * v);
      const y = this.c.floor(p),
        diff = abs(pos.y - y);
      const valid = Number.isFinite(y) && diff < 0.56 + 0.36 * hypot(x, z);
      a.xyz[3 * j] = p.x;
      a.xyz[3 * j + 1] = (valid ? y : pos.y) + 0.044;
      a.xyz[3 * j + 2] = p.z;
      a.fade[j] = valid ? min(1, max(0, (0.56 + 0.36 * hypot(x, z) - diff) * 4)) : 0;
    }
    return a;
  }
  add(zone, r, color, alpha) {
    if (this.n >= slots) return;
    const a = this.sample(zone, r),
      start = this.n++ * vertices;
    tint.set(color);
    this.positions.array.set(a.xyz, start * 3);
    for (let j = 0; j < vertices; j++)
      this.colors.setXYZW(start + j, tint.r, tint.g, tint.b, a.fade[j] * alpha);
  }
  flush() {
    const m = this.mesh;
    m.visible = !!this.n;
    if (this.n) {
      m.geometry.setDrawRange(0, this.n * cells * cells * 6);
      for (const a of [this.positions, this.colors]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, this.n * vertices * a.itemSize);
        a.needsUpdate = true;
      }
    }
    this.n = 0;
  }
}
