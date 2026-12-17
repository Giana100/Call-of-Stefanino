// Particelle in coordinate mondo. I buffer restano della stessa dimensione per tutta la partita.
import * as T from 'three';
import { surface } from './audio.js';

const V = () => new T.Vector3(),
  TAU = Math.PI * 2,
  R = Math.random;
const rnd = (a, b) => a + R() * (b - a);
const profile = {
  // colore dei frammenti, fumo, scintille, schegge, dimensione del segno
  energia: [0x77d8b7, 0x77d8b7, 9, 0, 0],
  metal: [0x989b98, 0x8b8581, 17, 6, 0.064],
  glass: [0xbbdddc, 0xadc8ce, 5, 14, 0.144],
  grass: [0x5f733e, 0xb1ad7e, 0, 14, 0],
  dirt: [0x7d6149, 0xb09275, 0, 11, 0.11],
  stone: [0xafa38b, 0xc7bcae, 3, 10, 0.086],
  brick: [0xaa634b, 0xd4a58a, 2, 13, 0.094],
  wood: [0xa4754d, 0xc5a280, 0, 11, 0.059],
  water: [0xa8cddd, 0xcbecff, 0, 16, 0],
  road: [0x6a6760, 0xaaa297, 5, 9, 0.078],
};

function pool(n) {
  let cursor = 0;
  const items = Array.from({ length: n }, () => ({
    p: V(),
    v: V(),
    right: V(),
    up: V(),
    age: 0,
    ttl: 0,
    c: new T.Color(),
    radius: 0,
    angle: 0,
    spin: 0,
    gravity: 0,
    opacity: 0,
    scale: 0,
    bounces: 0,
    floor: 0,
    alive: false,
  }));
  return {
    items,
    acquire(ttl) {
      const e = items[cursor];
      cursor = (cursor + 1) % n;
      e.age = 0;
      e.ttl = ttl;
      e.alive = true;
      return e;
    },
  };
}

// Texture originali piccole, indipendenti da canvas 2D e risorse esterne.
function stamp(kind) {
  const n = kind === 'mark' ? 128 : 64,
    a = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const x = (2 * (i % n) + 1) / n - 1,
      y = (2 * Math.floor(i / n) + 1) / n - 1;
    let d = Math.hypot(x, y),
      h = Math.atan2(y, x),
      alpha = 0,
      gray = 255;
    if (kind === 'glow') alpha = Math.max(0, 1 - d) ** 2;
    if (kind === 'smoke') {
      const f =
        0.8 +
        0.14 * Math.sin(9 * y + 5 * Math.sin(x * 5)) +
        0.13 * Math.sin(x * 10 - 7 * y) +
        0.11 * Math.cos(x * 20 + y * 11) +
        0.1 * (R() - 0.5);
      alpha = Math.pow(Math.max(0, 1 - d * d), 2) * f;
    }
    if (kind === 'mark') {
      d *=
        1 +
        0.12 * Math.sin(9 * h) +
        0.037 * Math.sin(21 * h) +
        0.055 * Math.cos(17 * h) +
        0.16 * (R() - 0.5);
      const seam = Math.abs(Math.sin(3 * h + 0.08 * Math.sin(30 * d) + 0.12 * d));
      alpha = d < 0.29 ? 0.96 : d < 0.49 ? 0.78 * Math.pow(1.5 - d, 2) : Math.max(0, 1 - d) ** 2 * 2.64;
      gray = d < 0.29 ? 16 + R() * 14 : d < 0.42 ? 95 + R() * 105 : 48 + R() * 45;
      if (seam < 0.025 / (0.1 + d) && d > 0.42 && d < 0.89) {
        gray = 21;
        alpha = 0.8 * (1 - d);
      }
    }
    a[4 * i] = a[4 * i + 1] = a[4 * i + 2] = gray;
    a[4 * i + 3] = Math.round(255 * Math.min(1, alpha));
  }
  const map = new T.DataTexture(a, n, n);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// Una sola chiamata di disegno per ciascuna famiglia di effetti visibili.
function batch(root, kind, max, order) {
  const geometry = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(max * 12), 3).setUsage(T.DynamicDrawUsage);
  const color = new T.BufferAttribute(new Float32Array(max * 16), 4).setUsage(T.DynamicDrawUsage);
  const uv = new Float32Array(max * 8),
    indices = new Uint16Array(max * 6);
  for (let i = 0; i < max; i++) {
    const j = 4 * i;
    uv.set([0, 0, 1, 0, 1, 1, 0, 1], 8 * i);
    indices.set([j, j + 1, j + 2, j, j + 2, j + 3], 6 * i);
  }
  geometry.setIndex(new T.BufferAttribute(indices, 1));
  geometry.setAttribute('position', positions);
  geometry.setAttribute('color', color);
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
  const glow = kind === 'glow',
    decal = kind === 'mark';
  const material = new T.MeshBasicMaterial({
    map: kind === 'chips' ? null : stamp(kind),
    transparent: true,
    depthWrite: false,
    vertexColors: true,
    blending: glow ? T.AdditiveBlending : T.NormalBlending,
    side: T.DoubleSide,
    forceSinglePass: true,
    toneMapped: !glow,
    polygonOffset: decal,
    polygonOffsetFactor: -1.2,
    polygonOffsetUnits: -2,
  });
  const obj = new T.Mesh(geometry, material);
  obj.name = 'FX ' + kind;
  obj.frustumCulled = false;
  obj.renderOrder = order;
  obj.visible = false;
  obj.raycast = () => {};
  root.add(obj);
  let count = 0;
  function quad(p, r, u, c, alpha) {
    if (alpha < 0.004 || count >= max) return;
    for (let k = 0; k < 4; k++) {
      const a = k === 0 || k === 3 ? -1 : 1,
        b = k < 2 ? -1 : 1;
      positions.setXYZ(
        4 * count + k,
        p.x + r.x * a + u.x * b,
        p.y + r.y * a + u.y * b,
        p.z + r.z * a + u.z * b,
      );
      color.setXYZW(4 * count + k, c.r, c.g, c.b, alpha);
    }
    count++;
  }
  function flush() {
    obj.visible = count > 0;
    geometry.setDrawRange(0, count * 6);
    if (count) {
      positions.clearUpdateRanges();
      positions.addUpdateRange(0, count * 12);
      positions.needsUpdate = true;
      color.clearUpdateRanges();
      color.addUpdateRange(0, count * 16);
      color.needsUpdate = true;
    }
    count = 0;
  }
  return { quad, flush };
}

// Celle di energia con una mesh condivisa e anelli luminosi.
export function createEffects(scene, ground, audio) {
  const root = new T.Group();
  root.name = 'Impulsi e superfici';
  scene.add(root);
  const particles = pool(288),
    smoke = pool(96),
    marks = pool(88),
    flashes = pool(16);
  const surfaceMarks = batch(root, 'mark', 88, 30),
    chips = batch(root, 'chips', 288, 31);
  const fog = batch(root, 'smoke', 96, 32),
    light = batch(root, 'glow', 384, 33);
  const eye = V(),
    right = V(),
    up = V(),
    forward = V(),
    r = V(),
    u = V(),
    p = V(),
    n = V(),
    flight = V(),
    scratch = V();
  const white = new T.Color(1.45, 1.39, 1.25);
  let prevFloor = 0;
  function axes(cam) {
    cam.getWorldPosition(eye);
    cam.getWorldDirection(forward);
    right.set(1, 0, 0).applyQuaternion(cam.quaternion);
    up.set(0, 1, 0).applyQuaternion(cam.quaternion);
  }
  function groundAt(p, fallback) {
    if (typeof ground !== 'function') return fallback;
    const h = ground(p.x, p.z);
    return Number.isFinite(h) ? h : fallback;
  }
  function puff(point, velocity, duration, size, color, amount) {
    const e = smoke.acquire(duration);
    e.p.copy(point);
    e.v.copy(velocity);
    e.c.set(color).multiplyScalar(rnd(0.78, 1.15));
    e.radius = size;
    e.opacity = amount;
    e.angle = R() * TAU;
    e.spin = rnd(-1.5, 1.5);
  }
  function hit(point, normal, material, isTarget = false, tint = 0xffc269) {
    if (!point) return;
    const type = isTarget ? 'metal' : material === 'Infetto' ? 'energia' : surface(material);
    const [dust, smokeColor, sparks, bits, scar] = profile[type];
    n.copy(normal || forward);
    if (n.lengthSq() < 0.001) n.copy(forward).negate();
    n.normalize();
    if (n.dot(scratch.subVectors(point, eye)) > 0) n.negate();
    const d = eye.distanceTo(point),
      mult = 1 + Math.min(2.75, d * 0.028);
    if (scar && !isTarget && material !== 'Infetto' && d < 104) {
      const mark = marks.acquire(rnd(24, 32));
      mark.p.copy(point).addScaledVector(n, 0.004);
      mark.c.set(
        type === 'glass' ? 0xc3f6ff : type === 'wood' ? 0xbd864e : type === 'brick' ? 0xcf967a : 0xcfc9bf,
      );
      mark.opacity = type === 'glass' ? 0.65 : 0.93;
      const radius = scar * rnd(0.87, 1.27);
      scratch.set(0, 1, 0);
      if (Math.abs(n.y) > 0.87) scratch.set(0, 0, 1);
      mark.right
        .crossVectors(n, scratch)
        .normalize()
        .applyAxisAngle(n, R() * TAU)
        .multiplyScalar(radius);
      mark.up.crossVectors(n, mark.right).multiplyScalar(type === 'wood' ? 0.36 : rnd(0.74, 1.07));
    }
    const flash = flashes.acquire(isTarget ? 0.119 : 0.076);
    flash.p.copy(point).addScaledVector(n, 0.033);
    flash.c.set(tint).multiplyScalar(2.2);
    flash.radius = (isTarget ? 0.34 : 0.206) * mult;
    const pezzi = Math.ceil((bits + sparks) * (scene.userData.particelle ?? 1));
    for (let i = 0; i < pezzi; i++) {
      const hot = i < sparks;
      const e = particles.acquire(rnd(0.19, 0.47) * (hot ? 0.77 : 1));
      e.p.copy(point).addScaledVector(n, 0.028);
      e.v.randomDirection();
      if (e.v.dot(n) < 0) e.v.reflect(n);
      e.v
        .addScaledVector(n, 0.29)
        .normalize()
        .multiplyScalar(rnd(0.71, hot ? 6.61 : 3.36));
      e.v.y += 0.51;
      e.gravity = type === 'grass' ? 5.8 : 9.8;
      e.angle = R() * TAU;
      e.spin = rnd(-14, 18);
      e.opacity = hot ? 1 : rnd(0.65, 1);
      e.radius = (hot ? 0.0091 : rnd(0.009, 0.027)) * mult;
      e.scale = type === 'wood' ? 3.4 : 1.72;
      e.hot = hot;
      e.c.set(hot ? tint : dust);
      if (hot) e.c.lerp(white, R() * 0.74).multiplyScalar(2.1);
      else e.c.multiplyScalar(rnd(0.49, 1.14));
    }
    for (let i = 0; i < (isTarget ? 2 : 5); i++) {
      flight.copy(n).multiplyScalar(rnd(0.14, 0.72));
      flight.y += rnd(0.29, 0.64);
      flight.x += rnd(-0.23, 0.23);
      flight.z += rnd(-0.17, 0.17);
      puff(
        point,
        flight,
        rnd(0.37, 0.84),
        rnd(0.17, 0.34) * mult,
        smokeColor,
        type === 'water' ? 0.142 : 0.27,
      );
    }
  }
  function billboard(batch, e, size, alpha, stretch = 1) {
    const a = Math.cos(e.angle),
      b = Math.sin(e.angle);
    r.copy(right).multiplyScalar(a).addScaledVector(up, b).multiplyScalar(size);
    u.copy(up)
      .multiplyScalar(a)
      .addScaledVector(right, -b)
      .multiplyScalar(size * stretch);
    batch.quad(e.p, r, u, e.c, alpha);
  }
  // Le scie sono nastri nello spazio della scena.
  function streak(center, axis, radius, color, opacity) {
    r.subVectors(eye, center).cross(axis);
    if (r.lengthSq() < 1e-12) r.copy(right);
    r.normalize().multiplyScalar(radius);
    light.quad(center, r, axis, color, opacity);
  }
  function update(dt, s, cam) {
    axes(cam);
    prevFloor = Number.isFinite(s.groundY) ? s.groundY : eye.y - 1.68;
    dt = Math.min(0.095, Math.max(0, dt));
    for (const e of marks.items) {
      if (!e.alive) continue;
      if ((e.age += dt) > e.ttl) {
        e.alive = false;
        continue;
      }
      if (e.p.distanceToSquared(eye) < 104 * 104)
        surfaceMarks.quad(e.p, e.right, e.up, e.c, e.opacity * Math.min(1, (e.ttl - e.age) / 4));
    }
    for (const e of flashes.items) {
      if (!e.alive) continue;
      const t = e.age / e.ttl;
      if (t >= 1) {
        e.alive = false;
        continue;
      }
      billboard(light, e, e.radius * (0.84 + 0.45 * t), 1 - t);
      e.age += dt;
    }
    for (const e of particles.items) {
      if (!e.alive) continue;
      const t = (e.age += dt) / e.ttl;
      if (t >= 1) {
        e.alive = false;
        continue;
      }
      e.v.y -= e.gravity * dt;
      e.p.addScaledVector(e.v, dt);
      e.angle += e.spin * dt;
      if (e.hot) {
        u.copy(e.v).multiplyScalar(0.016 * (1 - t));
        streak(e.p, u, e.radius, e.c, 1 - t * t);
      } else billboard(chips, e, e.radius * (1 - t * t), e.opacity * (1 - t * t), e.scale);
    }
    for (const e of smoke.items) {
      if (!e.alive) continue;
      const t = (e.age += dt) / e.ttl;
      if (t >= 1) {
        e.alive = false;
        continue;
      }
      e.angle += dt * e.spin;
      e.p.addScaledVector(e.v, dt);
      e.p.x += dt * t * 0.23;
      e.v.multiplyScalar(Math.exp(-1.06 * dt));
      billboard(fog, e, e.radius * (0.41 + t * 1.48), e.opacity * (1 - t) * (1 - t), 1.16);
    }
    surfaceMarks.flush();
    chips.flush();
    light.flush();
    fog.flush();
  }
  function dispose() {
    root.removeFromParent();
    for (const o of root.children) {
      o.material.map?.dispose();
      o.geometry.dispose();
      o.material.dispose();
      if (o.isInstancedMesh) o.dispose();
    }
  }
  function reset() {
    for (const pool of [particles, smoke, marks, flashes]) for (const e of pool.items) e.alive = false;
    for (const o of root.children) o.visible = false;
  }
  return { root, update, hit, dispose, reset };
}
