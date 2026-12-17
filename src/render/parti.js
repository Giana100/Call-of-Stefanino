import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const up = new T.Vector3(0, 1, 0);
const cube = new T.BoxGeometry();
const ball = new T.SphereGeometry(1, 9, 6);
const round = new Map();
export function circolo(sides = 9, taper = 1) {
  const k = sides + '_' + taper;
  if (!round.has(k)) round.set(k, new T.CylinderGeometry(taper, 1, 1, sides));
  return round.get(k);
}
export function pezzi() {
  const pile = [];
  const a = new T.Vector3(),
    b = new T.Vector3(),
    q = new T.Quaternion(),
    c = new T.Color();
  function forma(shape, x, y, z, w, h, d, tint, dir = 0, tilt = 0, roll = 0) {
    const g = shape.clone();
    g.scale(w, h, d);
    if (tilt) g.rotateX(tilt);
    if (roll) g.rotateZ(roll);
    if (typeof dir === 'number') {
      if (dir) g.rotateY(dir);
    } else g.applyQuaternion(dir);
    g.translate(x, y, z);
    const p = g.attributes.position;
    if (!g.index) g.setIndex(Array.from({ length: p.count }, (_, i) => i));
    const rgb = new Float32Array(p.count * 3);
    c.set(tint);
    for (let i = 0; i < p.count; i++) {
      const t = 0.91 + 0.09 * g.attributes.normal.getY(i);
      rgb[3 * i] = c.r * t;
      rgb[3 * i + 1] = c.g * t;
      rgb[3 * i + 2] = c.b * t;
    }
    g.setAttribute('color', new T.BufferAttribute(rgb, 3));
    pile.push(g);
  }
  function asta(A, B, r, t, n = 6, ratio = 1) {
    a.fromArray(A);
    b.fromArray(B);
    const h = b.sub(a).length();
    if (h < 0.0001) return;
    a.addScaledVector(b, 0.5);
    q.setFromUnitVectors(up, b.normalize());
    forma(circolo(n, ratio), a.x, a.y, a.z, r, h, r, t, q);
  }
  return {
    forma,
    asta,
    box: (...args) => forma(cube, ...args),
    ellisse: (...args) => forma(ball, ...args),
    cilindro: (x, y, z, r, h, tint, n = 10, ratio = 1) => forma(circolo(n, ratio), x, y, z, r, h, r, tint),
    unisci() {
      const g = mergeGeometries(pile);
      pile.length = 0;
      return g;
    },
  };
}

// I modelli piccoli e le fronde partecipano alla stessa selezione spaziale
// di Luco. Una matrice di posa per esemplare, una mesh per famiglia.
export function ferramenta(model, rows) {
  const shared = new T.MeshStandardMaterial({
    name: 'Minuterie',
    vertexColors: true,
    roughness: 0.67,
    metalness: 0.13,
  });
  const catalog = new Map();
  const mat = new T.Matrix4();
  const batch = (nome, crea, distanza = 28, material = shared, ruolo = 'finitura', ombra = true) => {
    const rec = { nome, crea, distanza, material, ruolo, ombra, poses: [] };
    catalog.set(nome, rec);
    return (x, y, z, ux = 1, uz = 0, sx = 1, sy = sx, sz = sx, salita = 0, pendenza = 0) => {
      mat.set(ux * sx, 0, -uz * sz, x, salita, sy, pendenza, y, uz * sx, 0, ux * sz, z, 0, 0, 0, 1);
      mat.toArray(rec.poses, rec.poses.length);
    };
  };
  return {
    batch,
    chiudi() {
      let count = 0;
      const stats = {};
      for (const { nome, crea, distanza, material, ruolo, ombra, poses } of catalog.values()) {
        if (!poses.length) continue;
        const g = crea(),
          n = poses.length / 16;
        const o = new T.InstancedMesh(g, material, n);
        o.name = nome;
        o.frustumCulled = false;
        o.castShadow = ombra;
        o.receiveShadow = true;
        o.instanceMatrix.setUsage(T.DynamicDrawUsage);
        const a = new Float32Array(poses);
        o.instanceMatrix.array.set(a);
        o.userData.ruolo = ruolo;
        o.userData.distanza = distanza;
        o.matrixAutoUpdate = false;
        rows.push({ o, a, distanza, ruolo });
        model.add(o);
        stats[nome] = [n, g.index.count / 3];
        count += n;
      }
      catalog.clear();
      return { count, stats };
    },
  };
}
export const valeri = [61.41447, -141.14438, 0.55179772, -0.83397799];
export const jimmy = [-167.98552561, 126.43562023, 0.58889317, -0.80821088];
export function fronte([x, z, ux, uz], u, d) {
  return [x + ux * u - uz * d, z + uz * u + ux * d];
}
export function locale(base, place, u, d, h, turn = 0, scale = 1) {
  const [x, z] = fronte(base, u, d),
    a = Math.atan2(base[3], base[2]) + turn;
  place(x, h, z, Math.cos(a), Math.sin(a), scale);
}
