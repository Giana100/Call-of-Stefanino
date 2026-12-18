import * as T from 'three';
import { colpo } from '../moto/RegoleOrda.js';

// Local coordinates follow the same articulated joints that drive the instanced geometry.
// Indices 2 and 4 are the actor's right, facing the player's left.
export const ZONES = ['head', 'torso', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg'];
export const LABELS = [
  'Testa',
  'Torso',
  'Braccio destro',
  'Braccio sinistro',
  'Gamba destra',
  'Gamba sinistra',
];
const mult = [2.3, 1, 0.57, 0.57, 0.69, 0.69],
  thresholds = [0.38, 0.55, 0.37, 0.37, 0.46, 0.46];
const { max, min, sqrt } = Math;
const v0 = new T.Vector3(),
  v1 = new T.Vector3(),
  v2 = new T.Vector3();
const q1 = new T.Vector3(),
  q2 = new T.Vector3(),
  q3 = new T.Vector3(),
  q4 = new T.Vector3();
const epsilon = 1e-8;
function bubble(ray, c, r) {
  const rel = v0.subVectors(ray.origin, c),
    b = rel.dot(ray.direction),
    h = b * b - (rel.lengthSq() - r * r);
  if (h < 0) return Infinity;
  const t = sqrt(h);
  return -b + t < 0 ? Infinity : max(0, -b - t);
}
export function capsule(ray, u, v, r) {
  const ba = v1.subVectors(v, u),
    oa = v2.subVectors(ray.origin, u);
  const length2 = ba.lengthSq(),
    bd = ba.dot(ray.direction),
    bo = ba.dot(oa);
  const a = length2 - bd * bd,
    b = length2 * oa.dot(ray.direction) - bo * bd,
    c = length2 * (oa.lengthSq() - r * r) - bo * bo;
  const h = b * b - a * c;
  if (a > epsilon && h >= 0) {
    const d = (-b - sqrt(h)) / a,
      t = bo + d * bd;
    if (t >= 0 && t <= length2 && d >= 0) return d;
    if (c <= 0 && bo >= 0 && bo <= length2) return 0;
  }
  return min(bubble(ray, u, r), bubble(ray, v, r));
}
const radius = [0.139, 0.202, 0.18, 0.092, 0.095, 0.092, 0.095, 0.109, 0.105, 0.109, 0.105];
const zone = [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5];
const bind = [
  [0, 0, -3, 0, 0, 4.5, 1],
  [1, 0, 6, 0, 0, 26, 0],
  [2, 0, 28, 0, 0, 45, 0],
  [3, 0, -1, 0, 0, -28, 0],
  [4, 0, 0, 0, 0, -34, 1],
  [5, 0, -1, 0, 0, -28, 0],
  [6, 0, 0, 0, 0, -34, 1],
  [7, 0, 1, 0, 0, -41, 0],
  [8, 0, 0, 0, 0, -41, 1],
  [9, 0, 1, 0, 0, -41, 0],
  [10, 0, 0, 0, 0, -41, 1],
];
export function recordJoint(a, j, m) {
  const b = a.body;
  if (!b) return;
  const [i, x, y, z, X, Y, Z] = bind[j];
  const l = b.bones[i];
  l.matrix.copy(m);
  l.u.set(x, y, z).applyMatrix4(m);
  l.v.set(X, Y, Z).applyMatrix4(m);
}
export class LimbDamageSystem {
  constructor(z) {
    this.z = z;
  }
  init(a) {
    a.body ??= {
      damage: new Float32Array(6),
      removed: new Uint8Array(6),
      blink: new Float32Array(6),
      bones: bind.map(() => ({ u: new T.Vector3(), v: new T.Vector3(), matrix: new T.Matrix4() })),
    };
    const b = a.body;
    b.damage.fill(0);
    b.removed.fill(0);
    b.blink.fill(0);
    b.time = -1;
    b.x = NaN;
    b.direction = new T.Vector3(0, 0, -1);
    a.crawl = a.dragging = a.limp = a.wobble = a.bite = false;
    a.armLoss = 0;
    a.hitZone = -1;
    a.mass = 1;
    a.hitSide = 0;
    a.hitBone = -1;
    a.impulseX = a.impulseZ = 0;
    a.ragdoll = null;
    a.downed = a.sleep ? 1 : 0;
  }
  cast(ray, reach = 190, skip, padding = 0) {
    const rig = this.z.rig;
    let best = null,
      limit = reach;
    for (const a of this.z.actors) {
      if (a.dead || a === skip || skip?.has?.(a)) continue;
      const b = a.body;
      q1.set(a.x, a.y + 0.84 * a.scale, a.z);
      if (
        ray.distanceSqToPoint(q1) > (2.2 * a.scale) ** 2 ||
        q1.distanceToSquared(ray.origin) > (limit + 2.5 * a.scale) ** 2
      )
        continue;
      if (b.time !== this.z.time || b.x !== a.x || b.z !== a.z || b.y !== a.y) rig.sample(a, this.z.time);
      for (let j = 0; j < zone.length; j++) {
        const k = zone[j];
        if (b.removed[k]) continue;
        const l = b.bones[j];
        const distance = capsule(ray, l.u, l.v, radius[j] * a.scale * (k === 0 ? 1 : a.size) + padding);
        if (distance >= limit) continue;
        limit = distance;
        ray.at(distance, q1);
        const edge = q2.subVectors(l.v, l.u);
        const normal = q3.subVectors(q1, l.u);
        normal
          .addScaledVector(edge, -min(1, max(0, edge.dot(normal) / max(epsilon, edge.lengthSq()))))
          .normalize();
        if (!best) best = { point: new T.Vector3(), normal: new T.Vector3() };
        best.point.copy(q1);
        best.normal.copy(normal);
        best.actor = a;
        best.zone = k;
        best.bone = j;
        best.distance = distance;
      }
    }
    return best;
  }
  apply(a, damage, k = 1, options = {}) {
    if (!a || a.sospeso || a.dead || !Number.isFinite(damage) || damage < 0) return null;
    const b = a.body;
    const direct = !options.area;
    const armored = a.armor > 0 && (!a.piastre || k === 1);
    let factor = (direct ? mult[k] : 1) * (armored ? 1 - a.armor : 1);
    if (!a.boss && a.kind === 'fame' && options.food && a.grow < 0.65) {
      a.grow = min(0.65, a.grow + 0.099);
      factor *= 0.45;
      a.pulse = 0.84;
    }
    if (options.ink) {
      a.ink = max(a.ink, options.ink);
      a.translucent = false;
    }
    if (options.confuse) a.confused = max(a.confused, options.confuse);
    if (options.stun) a.stun = max(a.stun, options.stun * (a.boss && !options.ultimate ? 0.2 : 1));
    if (options.slow) a.snare = max(a.snare, options.slow);
    if (a.ink && !options.ink) factor *= 1.37;
    if (a.frozen || a.baked) factor *= 1.46;
    const amount = options.escluso ? a.hp : min(a.hp, max(0, Math.round(damage * factor)));
    const lastra = !!(amount && armored && a.piastre);
    if (lastra) {
      a.piastre = max(0, a.piastre - max(1, Math.floor(damage / 53)));
      if (!a.piastre) a.armor = 0;
    }
    if (amount || options.push) {
      b.direction.copy(options.dir || q4.set(-Math.sin(a.yaw), 0.1, -Math.cos(a.yaw)));
      const push = (options.push || 0.35) / (a.boss ? 3.2 : a.size);
      a.impulseX += b.direction.x * push;
      a.impulseZ += b.direction.z * push;
      a.hitSide =
        k > 1
          ? k % 2 === 0
            ? -1
            : 1
          : Math.sign(b.direction.x * Math.cos(a.yaw) - b.direction.z * Math.sin(a.yaw)) || 1;
      a.flinch = 1;
      a.hitZone = k;
      a.hitBone = options.bone ?? (k < 2 ? k : 3 + 2 * (k - 2));
      a.memory = 5.3;
      a.alert = 1;
      a.step = 0;
      a.tripped = k > 3 ? 0.39 : 0;
      a.reaction = 0.4;
      b.blink[k] = 1;
      b.damage[k] += direct ? damage : amount;
    }
    a.hp = max(0, a.hp - amount);
    let detached = false;
    if (k === 0 && amount > 0) {
      a.stun = max(a.stun, a.boss ? 0.075 : 0.22);
      a.swing = 0;
    }
    if (k === 1 && b.damage[1] > a.maxHp * thresholds[1]) a.wobble = true;
    if (k >= 4 && b.damage[k] > 0.16 * a.maxHp) a.limp = true;
    if (k > 1 && direct && !b.removed[k] && b.damage[k] >= max(12, a.maxHp * thresholds[k])) {
      b.removed[k] = 1;
      if (k >= 4) {
        a.crawl = true;
        a.dragging = b.removed[4] && b.removed[5];
      } else {
        a.armLoss = b.removed[2] + b.removed[3];
        a.bite = a.armLoss === 2;
      }
      if (k < 4 || a.crawl) {
        a.swing = 0;
        a.assalto = null;
      }
      detached = true;
      this.z.rig.detach(a, k, b.direction);
    }
    if (amount || options.push) colpo(a, amount, k, options, detached);
    if (a.hp <= 0 && !a.downUntil && (options.escluso || !this.z.team?.comeback(a))) {
      a.dead = true;
      a.death = 0;
      if (options.escluso) {
        a.lifeAfter = 0;
      } else {
        this.z.ai.onDeath(a);
        this.z.rig.fall(a, b.direction);
      }
      this.z.kill(a, options.weapon);
    }
    const info = {
      actor: a,
      weapon: options.weapon,
      material: 'Infetto',
      armored,
      lastra,
      materia: armored
        ? 'ferro'
        : a.frozen
          ? 'gelo'
          : a.baked
            ? 'crosta'
            : a.kind === 'gonfio' || a.spore
              ? 'spora'
              : k === 0
                ? 'osso'
                : 'tessuto',
      boss: a.boss,
      killed: a.dead,
      critical: k === 0 || !!options.critico,
      zone: ZONES[k],
      part: k,
      amount,
      detached,
    };
    if (amount)
      this.z.emit('impact', {
        ...info,
        point: options.point || q4.set(a.x, a.y + a.scale * 0.94, a.z).clone(),
      });
    return info;
  }
  hit(ray, reach, damage, options = {}) {
    const contact = this.cast(ray, reach, options.skip, options.padding);
    if (!contact) return null;
    const { actor: a, zone: k, bone, point, normal, distance } = contact;
    return {
      ...this.apply(a, damage, k, { ...options, dir: ray.direction, bone, point }),
      point,
      normal,
      distance,
    };
  }
}
