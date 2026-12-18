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
// La griglia può riscrivere l'indice GPU ogni fotogramma. Filtra invece le
// celle sorgenti a tutti i livelli e conserva intatti gli indici del BVH.
const squarci = new WeakMap();
export function apriVarchi(bins, m) {
  if (!bins) return;
  let stato = squarci.get(bins);
  if (!stato) {
    stato = {
      aperti: new Set(),
      salvati: [],
      muri: bins.buckets.filter((b) => b.o.name.startsWith('Muri_')),
    };
    squarci.set(bins, stato);
  }
  if (stato.aperti.size === m.sfondati.size) {
    let uguali = true;
    for (const id of m.sfondati)
      if (!stato.aperti.has(id)) {
        uguali = false;
        break;
      }
    if (uguali) return;
  }
  const nuovi = [];
  for (const id of m.sfondati) if (!stato.aperti.has(id)) nuovi.push(steccati[id]);
  if (nuovi.length !== m.sfondati.size - stato.aperti.size) {
    for (const { k, b, levels } of stato.salvati) {
      k.levels = levels;
      b.dirty = true;
    }
    stato.salvati.length = 0;
    nuovi.length = 0;
    for (const id of m.sfondati) nuovi.push(steccati[id]);
  }
  stato.aperti = new Set(m.sfondati);
  if (!nuovi.length) return;
  for (const b of stato.muri) {
    for (const k of b.items) {
      const { min, max } = k.box;
      const vicino = nuovi.filter(
        (v) =>
          v &&
          v.x + v.r + 0.4 > min.x &&
          v.x - v.r - 0.4 < max.x &&
          v.z + v.r + 0.4 > min.z &&
          v.z - v.r - 0.4 < max.z,
      );
      if (!vicino.length) continue;
      const p = k.p,
        levels = k.levels;
      const varianti = levels.map((ids) => {
        let a = null,
          da = 0;
        for (let i = 0; i < ids.length; i += 3) {
          const x = (p.getX(ids[i]) + p.getX(ids[i + 1]) + p.getX(ids[i + 2])) / 3;
          const z = (p.getZ(ids[i]) + p.getZ(ids[i + 1]) + p.getZ(ids[i + 2])) / 3;
          if (!vicino.some((v) => dentro(v, x, z, 0.138, 0.016))) continue;
          a ??= [];
          for (let j = da; j < i; j++) a.push(ids[j]);
          da = i + 3;
        }
        if (!a) return ids;
        for (let j = da; j < ids.length; j++) a.push(ids[j]);
        return new ids.constructor(a);
      });
      if (varianti.every((v, i) => v === levels[i])) continue;
      if (!stato.salvati.some((r) => r.k === k)) stato.salvati.push({ b, k, levels });
      k.levels = varianti;
      b.dirty = true;
    }
  }
}
