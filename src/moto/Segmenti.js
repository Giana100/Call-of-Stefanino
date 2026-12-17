import { Matrix4, Quaternion } from 'three';
import { V } from './Appoggi.js';
import { smooth } from './Archivio.js';
import { recordJoint } from '../sistemi/LimbDamageSystem.js';

const y = V(0, 1),
  x = V(1),
  v = V(),
  w = V(),
  u = V(),
  foot = V(),
  origin = V(),
  at = V(),
  size = V();
const q = new Quaternion(),
  base = new Quaternion(),
  spin = new Quaternion();
const pose = new Matrix4(),
  root = new Matrix4();
function set(m, pos, dir, sx, sy, sz) {
  pose.compose(pos, dir, size.set(sx, sy, sz));
  return m.multiplyMatrices(root, pose);
}
function physical(m, b, t) {
  if (t >= 0.99999) {
    m.copy(b);
    return;
  }
  if (t <= 0) return;
  m.decompose(at, base, size);
  b.decompose(v, q, w);
  m.compose(at.lerp(v, t), base.slerp(q, t), size.lerp(w, t));
}
function limb(m, a, b, len, width, previous) {
  v.subVectors(a, b);
  const d = v.length();
  if (d < 1e-6) v.set(0, 1, 0);
  else v.multiplyScalar(1 / d);
  u.copy(y).applyQuaternion(previous);
  if (u.dot(v) < -0.984)
    q.setFromAxisAngle(w.copy(x).applyQuaternion(previous), Math.PI).multiply(previous);
  else q.setFromUnitVectors(u, v).multiply(previous);
  return set(m, a, q, width, Math.max(0.9, Math.min(1.13, d / len)), width);
}
function eye(m, a, b, tilt = 0) {
  u.subVectors(b, a).normalize();
  v.crossVectors(y, u);
  if (v.lengthSq() < 0.0001) v.set(1, 0, 0);
  else v.normalize();
  w.crossVectors(u, v);
  q.setFromRotationMatrix(pose.makeBasis(v, w, u));
  if (tilt) q.multiply(spin.setFromAxisAngle(w.set(0, 0, 1), tilt));
  return set(m, a, q, 1, 1, 1);
}
const axis = new Quaternion(),
  upright = new Quaternion();
export function articolazioni(out, p, a, t, visual = false) {
  const r = p.v,
    ratio = a.size;
  const alive = !a.dead,
    rag = a.dead && a.ragdoll?.active ? a.ragdoll.bones : null;
  base.setFromAxisAngle(y, a.yaw);
  at.set(a.x, a.y, a.z).add(v.copy(r[0]).applyQuaternion(base).multiplyScalar(a.scale));
  if (a.dead && !rag) at.y -= Math.max(0, a.death - a.lifeAfter + 0.231) * 1.84;
  root.compose(at, base, size.setScalar(a.scale));
  v.subVectors(r[5], r[4]).normalize();
  w.copy(r[1]).normalize();
  u.crossVectors(v, w);
  if (u.lengthSq() < 0.00001) u.set(0, 0, 1);
  else u.normalize();
  v.crossVectors(w, u);
  axis.setFromRotationMatrix(pose.makeBasis(v, w, u));
  set(out[1], origin, axis, ratio, 1.079, 1);
  out[2].copy(out[1]);
  // Il collo si flette in modo da congiungere la nuca al colletto anche in torsione.
  at.copy(r[1]).lerp(r[2], 0.805);
  eye(out[0], at, r[3], a.motion?.tilt || 0);
  const width = 0.56 + 0.44 * ratio;
  for (let i = 0; i < 2; i++) {
    const k = 3 + i * 2,
      l = k + 4;
    limb(out[k], r[4 + i], r[6 + i], 0.29, width, axis);
    limb(out[k + 1], r[6 + i], r[8 + i], 0.262, 1, axis);
    limb(out[l], r[10 + i], r[12 + i], 0.42, width, upright);
    limb(out[l + 1], r[12 + i], r[14 + i], 0.411, width, upright);
    foot.subVectors(r[16 + i], r[14 + i]);
    foot.y += 0.054;
    foot.add(r[14 + i]);
    eye(out[11 + i], r[14 + i], foot);
  }
  // Gli asset del paese sono in centimetri, le pose sono in metri.
  for (let j = 0; j < 13; j++) out[j].scale(size.setScalar(0.01));
  if (rag) {
    const f = a.death / (a.boss ? 0.84 : 0.29);
    const fade = smooth(f);
    for (let i = 0; i < 11; i++) {
      if (!rag[i].active) continue;
      if (i === 1) {
        // La giacca è un pezzo solo anche se il busto ha due capsule fisiche.
        const h = rag[1].first.p,
          b = rag[2].last.p;
        rag[1].out.decompose(at, base, size);
        w.copy(y).applyQuaternion(base);
        v.subVectors(b, h).normalize();
        q.setFromUnitVectors(w, v).multiply(base);
        at.copy(h).addScaledVector(v, -6 * size.y);
        pose.compose(at, q, size);
        physical(out[i], pose, fade);
      } else physical(out[i], rag[i].out, fade);
    }
  } else if (alive && !visual) {
    for (let i = 0; i < 11; i++) recordJoint(a, i, out[i]);
    a.body.x = a.x;
    a.body.y = a.y;
    a.body.z = a.z;
    a.body.time = t;
  }
  return out;
}
export const segmenti = () => Array.from({ length: 13 }, () => new Matrix4());
