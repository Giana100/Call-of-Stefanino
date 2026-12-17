import dati from '../muri.json' with { type: 'json' };
import { V } from './Piazza.js';
const { min, max, hypot, abs, floor, ceil } = Math;
// Le stesse campate di muri.js numerate stabilmente per stanza, senza
// mutare la mappa statica che il server condivide fra partite diverse.
export const steccati = [];
for (const [id, code, tipo, h, w, hex, coords] of dati.assi) {
  const legno = tipo === 'staccionata';
  if (!legno && code !== '0502') continue;
  for (let i = 1; i < coords.length; i++) {
    const [x, z] = coords[i - 1],
      dx = coords[i][0] - x,
      dz = coords[i][1] - z,
      l = hypot(dx, dz);
    if (l < 0.001) continue;
    const n = ceil(l / (legno ? 2.44 : 2.35));
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n;
      steccati.push({
        id,
        x: x + t * dx,
        z: z + t * dz,
        ux: dx / l,
        uz: dz / l,
        h,
        w,
        r: l / n / 2,
        legno,
      });
    }
  }
}
export function dentro(v, x, z, spessore = 0.28, bordo = 0) {
  const dx = x - v.x,
    dz = z - v.z;
  return abs(dx * v.ux + dz * v.uz) <= v.r + bordo && abs(dz * v.ux - dx * v.uz) < v.w * 0.5 + spessore;
}
export function varco(m, x, z) {
  if (m?.sfondati.size)
    for (const k of m.sfondati) if (dentro(steccati[k], x, z, 0.32, -0.031)) return true;
  return false;
}
export function sfonda(b, o, dir, w) {
  if (o.interaction?.recinto) {
    b.c.interactions.strike(o.interaction, dir, 720);
    return true;
  }
  if (o.interaction || !['Rete', 'Arredo', 'Legno'].includes(o.material)) return false;
  const { x, z } = o.point;
  let sì = false;
  for (const [i, v] of steccati.entries()) {
    if (!dentro(v, x, z, 0.18, 1.23)) continue;
    sì = true;
    if (b.m.sfondati.has(i)) continue;
    b.m.sfondati.add(i);
    b.crea('assi', V(v.x, b.c.level.alt(v.x, v.z), v.z), 2.89, null, {
      yaw: -Math.atan2(v.uz, v.ux),
      info: +v.legno,
    });
  }
  return sì;
}
export function filtraVarchi(m, ray, limite, wall, next) {
  if (!m?.sfondati.size) return wall;
  let d = 0;
  for (let j = 0; wall && j < 10; j++) {
    if (
      wall.interaction ||
      !['Rete', 'Arredo', 'Legno'].includes(wall.material) ||
      !varco(m, wall.point.x, wall.point.z)
    )
      break;
    d += wall.distance + 0.083;
    if (d >= limite) return null;
    const r = ray.clone();
    r.origin = ray.at(d, V());
    wall = next(r, limite - d);
  }
  if (d && wall) wall.distance += d;
  return wall;
}
export function apriVarchi(scene, m) {
  const a = (scene.userData.squarci ??= new Map());
  if (a.size === m.sfondati.size && [...a.keys()].every((i) => m.sfondati.has(i))) return;
  for (const righe of a.values())
    for (const [ix, j, y, z] of righe) {
      ix.array[j + 1] = y;
      ix.array[j + 2] = z;
      ix.needsUpdate = true;
    }
  a.clear();
  for (const i of m.sfondati) {
    const v = steccati[i],
      righe = [];
    scene.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.name?.startsWith('Muri_') || !o.geometry?.index) return;
      const ix = o.geometry.index,
        attr = o.geometry.attributes.position;
      for (let j = 0; j < ix.count; j += 3) {
        let x = 0,
          z = 0;
        for (let l = j; l < j + 3; l++) {
          x += attr.getX(ix.array[l]);
          z += attr.getZ(ix.array[l]);
        }
        if (!dentro(v, x / 3, z / 3, 0.129, 0.012)) continue;
        righe.push([ix, j, ix.array[j + 1], ix.array[j + 2]]);
        ix.array[j + 1] = ix.array[j + 2] = ix.array[j];
      }
      if (righe.length) ix.needsUpdate = true;
    });
    a.set(i, righe);
  }
}
