import * as T from 'three';
import { WAVE_CONFIG } from './bilanciamento.js';
const { min, max, sin, cos } = Math;
const v = new T.Vector3(),
  d = new T.Vector3(),
  q = new T.Quaternion(),
  rot = new T.Matrix4();
const links = [
  [2, 1, 1, 0, 0.03],
  [1, 1, 0, 0, 0.18],
  [2, 1, 3, 0, 0.2],
  [2, 1, 5, 0, 0.2],
  [3, 0, 5, 0, 0.405],
  [3, 1, 4, 0, 0],
  [5, 1, 6, 0, 0],
  [1, 0, 7, 0, 0.115],
  [1, 0, 9, 0, 0.115],
  [7, 0, 9, 0, 0.192],
  [7, 1, 8, 0, 0],
  [9, 1, 10, 0, 0],
  [7, 0, 3, 0, 0.47],
  [9, 0, 5, 0, 0.47],
  [0, 0, 3, 0, 0.285],
  [0, 0, 5, 0, 0.285],
];
function node() {
  return { p: new T.Vector3(), v: new T.Vector3(), old: new T.Vector3() };
}
function bone() {
  return {
    first: node(),
    last: node(),
    length: 0,
    initial: new T.Vector3(),
    base: new T.Matrix4(),
    local: new T.Vector3(),
    out: new T.Matrix4(),
  };
}
function make(n) {
  return {
    bones: Array.from({ length: n }, bone),
    nodes: [],
    holds: [],
    anchors: Array.from({ length: n === 2 ? 1 : links.length }, () => [null, null, 0]),
    active: false,
    age: 0,
    still: 0,
    sleeping: false,
  };
}
function bind(body, first, last, length) {
  const edge = body.anchors[body.holds.length];
  edge[0] = first;
  edge[1] = last;
  edge[2] = length;
  body.holds.push(edge);
}
function connect(a, b, len) {
  const change = d.subVectors(b.p, a.p),
    length = change.length();
  if (length < 0.00001) return;
  change.multiplyScalar(0.5 * (1 - len / length));
  a.p.add(change);
  b.p.sub(change);
}
// Animated bind matrices are sampled at the impact frame. The endpoints switch to
// constrained particles with impulses, collision response and finite sleep time.
export class RagdollPool {
  constructor() {
    this.full = Array.from({ length: WAVE_CONFIG.maxCadavers }, () => make(11));
    this.parts = Array.from({ length: WAVE_CONFIG.maxDebris }, () => make(2));
    this.bodies = [...this.full, ...this.parts];
    this.last = 0;
  }
  reset() {
    for (const r of this.bodies) {
      r.active = false;
      r.owner = null;
    }
    this.last = 0;
  }
  drop(a, dir, k) {
    const detached = k != null,
      pool = detached ? this.parts : this.full;
    let body = pool.find((r) => !r.active);
    if (!body) body = pool.reduce((a, b) => (a.age > b.age ? a : b));
    if (body.owner?.ragdoll === body) body.owner.ragdoll = null;
    body.active = true;
    body.age = body.still = 0;
    body.sleeping = false;
    body.k = k;
    body.y = a.y;
    body.x = a.x;
    body.z = a.z;
    body.size = a.scale;
    body.layer = a.layer;
    body.owner = detached ? null : a;
    body.style = a.style;
    body.skin = a.skin;
    body.nodes.length = body.holds.length = 0;
    body.lifetime = detached ? 1.65 : (a.lifeAfter ?? 1.12);
    body.lead = detached ? 0 : a.boss ? 0.482 : 0.048;
    const from = detached ? 3 + 2 * (k - 2) : 0;
    const f = a.fallStyle;
    const push = (detached ? 3.8 : 1.15) + 0.25 * f,
      side = detached ? (k % 2 ? 1 : -1) * 2.3 : f === 1 ? 1.8 : f === 3 ? -1.8 : 0.22;
    for (let i = 0; i < body.bones.length; i++) {
      const original = a.body.bones[from + i],
        b = body.bones[i];
      const zone = i < 3 ? (i === 0 ? 0 : 1) : 2 + Math.floor((i - 3) / 2);
      b.active = detached || !a.body.removed[zone];
      if (!b.active) continue;
      b.first.p.copy(original.u);
      b.last.p.copy(original.v);
      b.initial.subVectors(original.v, original.u);
      b.length = b.initial.length();
      b.initial.normalize();
      b.base.copy(original.matrix);
      b.out.copy(b.base);
      b.local.subVectors(original.u, v.setFromMatrixPosition(b.base));
      for (const n of [b.first, b.last]) {
        body.nodes.push(n);
        n.old.copy(n.p);
        n.floor = a.y;
        const gain = detached ? 1 : i === a.hitBone ? 1.42 : i > 6 ? 0.35 : 0.97;
        n.v.copy(dir).multiplyScalar(push * gain);
        n.v.x += a.vx * 0.36 + side * cos(a.yaw) * gain;
        n.v.z += a.vz * 0.36 - side * sin(a.yaw) * gain;
        n.v.y +=
          (detached ? 1.5 + sin(a.walk + i) : f === 4 ? 1.8 : f === 0 ? -1 : 0.05) +
          0.17 * (n === b.first ? 1 : -1);
      }
    }
    if (!detached) {
      for (const [i, hi, j, hj, distance] of links) {
        const m = body.bones[i],
          n = body.bones[j];
        if (!m.active || !n.active) continue;
        bind(body, hi ? m.last : m.first, hj ? n.last : n.first, distance * a.scale);
      }
      a.ragdoll = body;
    } else bind(body, body.bones[0].last, body.bones[1].first, 0.006);
    return body;
  }
  simulate(dt, ground, blocked) {
    const steps = Math.min(5, Math.ceil(dt * 72));
    if (steps < 1) return;
    const h = dt / steps;
    for (const r of this.bodies) {
      if (!r.active) continue;
      if ((r.age += dt) >= r.lifetime) {
        r.active = false;
        if (r.owner?.ragdoll === r) r.owner.ragdoll = null;
        continue;
      }
      if (r.age < r.lead) continue;
      if (r.sleeping || r.age > r.lead + (this.gravity < 0.8 ? 1.47 : 0.98)) {
        r.sleeping = true;
        const sink = 1.58 * (max(0, r.age - r.lifetime + 0.25) - max(0, r.age - dt - r.lifetime + 0.25));
        if (sink) for (const b of r.bones) if (b.active) b.out.elements[13] -= sink;
        continue;
      }
      let resting = true,
        grounded = false;
      for (let i = 0; i < steps; i++) {
        for (const n of r.nodes) {
          n.old.copy(n.p);
          n.v.y -= h * 12.6 * (this.gravity ?? 1);
          n.p.addScaledVector(n.v, h);
          if (i === 0) {
            if (blocked?.(n.p.x, n.p.z, r)) {
              n.p.x = n.old.x;
              n.p.z = n.old.z;
            }
            const alt = ground?.(n.p.x, n.p.z, r);
            n.floor = Number.isFinite(alt) && Math.abs(alt - r.y) < 2.35 ? alt : r.y;
          }
        }
        for (let pass = 0; pass < 4; pass++) {
          for (const b of r.bones) if (b.active) connect(b.first, b.last, b.length);
          for (const edge of r.holds) connect(edge[0], edge[1], edge[2]);
          for (const n of r.nodes) if (n.p.y < n.floor + 0.07) n.p.y = n.floor + 0.07;
        }
        for (const n of r.nodes) {
          n.v
            .subVectors(n.p, n.old)
            .multiplyScalar(0.992 / h)
            .clampLength(0, 9);
          if (n.p.y <= n.floor + 0.071) {
            grounded = true;
            n.v.x *= 0.58;
            n.v.z *= 0.58;
            if (n.v.y < 0) n.v.y *= -0.19;
          }
          if (n.v.lengthSq() > 0.0256) resting = false;
        }
      }
      r.still = resting && grounded ? r.still + dt : 0;
      if (r.still > 0.13) r.sleeping = true;
      for (const b of r.bones)
        if (b.active) {
          const edge = d.subVectors(b.last.p, b.first.p);
          if (edge.lengthSq() > 0.00000001) q.setFromUnitVectors(b.initial, edge.normalize());
          else q.identity();
          b.out.multiplyMatrices(rot.makeRotationFromQuaternion(q), b.base);
          v.copy(b.local).applyQuaternion(q).negate().add(b.first.p);
          v.y -= max(0, r.age - r.lifetime + 0.25) * 1.58;
          b.out.setPosition(v);
        }
    }
  }
}
