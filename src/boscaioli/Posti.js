import { stream } from '../sistemi/bilanciamento.js';
import { placeNear } from '../sistemi/InteractionManager.js';
import { BOSCAIOLI } from './Nomi.js';
const { hypot, cos, sin, max, abs, atan2 } = Math;
export const dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
export const xyz = (o) => ({ x: o.x, y: o.y ?? o.feet, z: o.z, layer: o.layer ?? 0 });
export const CAMPO = { x: 68.38, z: -137.86, layer: 0 };
export const COMUNE = { x: -79.25, z: 66.03, layer: 0 };
export function mescola(a, rnd) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function quota(w, x, z, layer = 0) {
  if (layer < 0) return w.under.floor(x, z);
  if (layer > 0) return w.engine.roofs.roof(x, z) + 0.041;
  return max(w.level.alt(x, z), w.notte.dentro(x, z)?.y ?? -Infinity);
}
export function libero(w, x, z, l = 0, y = quota(w, x, z, l)) {
  if (!Number.isFinite(y)) return false;
  if (l === 1)
    return Number.isFinite(w.engine.roofs.roof(x, z)) && abs(y - w.engine.roofs.roof(x, z)) < 0.92;
  if (l < 0) return !w.under.blocked(x, z, 0.29) && !w.interactions.pathBlocked(x, z, -1);
  return !(w.passaggi?.blocked(x, z) ?? w.level.blocked(x, z));
}
// Spiralizzazione attorno all'ancora. Tetto, strada e tombino rimangono distinti.
// Le ante socchiuse e i mobili bassi non vanno occupati nemmeno se l'orda può superarli.
export function spazio(w, p, usati = [], r = 3.2, larghezza = 0.29) {
  const l = p.layer || 0;
  for (let i = 0; i < (r ? r * 31 : 1); i++) {
    const d = i === 0 ? 0 : 0.38 + i / 31;
    const x = p.x + cos(i * 2.39996323) * d,
      z = p.z + sin(i * 2.39996323) * d;
    const y = quota(w, x, z, l);
    if (!libero(w, x, z, l, y)) continue;
    if (p.interno && w.notte.dentro(x, z) !== p.interno) continue;
    if (l === 1 && abs(y - p.y) > 0.53) continue;
    if (usati.some((q) => q.layer === l && hypot(q.x - x, q.z - z) < (q.raggio || 1.7))) continue;
    if (!l && w.under.portals.some((q) => hypot(q.x - x, q.z - z) < 1.51)) continue;
    if (
      l < 1 &&
      w.interactions.solids.some(
        (q) =>
          q.layer === l &&
          !q.ghost &&
          !q.disabled &&
          q.solid &&
          q.h + q.y > y + 0.075 &&
          q.y < y + 1.73 &&
          abs((x - q.x) * q.m - (z - q.z) * q.n) < q.hw + larghezza &&
          abs((x - q.x) * q.n + (z - q.z) * q.m) < q.hd + larghezza,
      )
    )
      continue;
    if (
      larghezza &&
      [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ].some(([a, b]) => {
        const X = x + a * larghezza,
          Z = z + b * larghezza;
        return !libero(w, X, Z, l, y) || abs(quota(w, X, Z, l) - y) > 0.37;
      })
    )
      continue;
    return { x, y, z, layer: l, yaw: p.yaw || 0 };
  }
}
export function negozio(w, nome, d = 2.7) {
  const b = w.notte.locali.find((b) => b.name === nome),
    p = b.porte.find((p) => p.kind !== 'window');
  return { x: p.x + b.n * d, z: p.z + b.m * d, yaw: atan2(b.n, b.m), layer: 0 };
}
export function inBottega(b, dx, dz) {
  const p = placeNear(b, b.mid + dx, -b.depth + dz);
  return { x: p.x, z: p.z, yaw: atan2(b.n, b.m), layer: 0, interno: b };
}
export function bottega(w, nome) {
  return w.notte.locali.find((b) => b.name === nome);
}
export function tetti(w, centro = CAMPO) {
  return w.ladders.outdoor
    .filter(
      (q) =>
        q.hi?.layer === 1 &&
        q.lo?.layer === 0 &&
        dist(centro, q.lo) < 175 &&
        Number.isFinite(quota(w, q.hi.x, q.hi.z, 1)),
    )
    .sort((a, b) => dist(a.lo, centro) - dist(b.lo, centro));
}
export const piazze = [
  [66, -139.5],
  [69, -144.4],
  [71.04, -134.63],
  [76.3, -147.1],
  [65.11, -119.34],
  [50.92, -104.88],
  [39.61, -84.91],
  [12.25, -67.47],
  [4.82, -41.99],
  [-48.5, 17.03],
  [-79.25, 66.03],
  [-141.45, 102.3],
  [-149.43, 126.66],
  [-117.75, 123.03],
  [-109.25, -49.97],
  [-152.75, 123.03],
  [-16.39, 19.1],
  [147.05, -268.36],
  [214.05, -205.34],
  [237.78, -37.42],
  [226.33, -316.66],
  [-389.02, -71.64],
].map(([x, z]) => ({ x, z, layer: 0 }));
export function capo(seed) {
  const rnd = stream(seed ^ 0x47dd190e);
  const gruppo = BOSCAIOLI.filter((q) => !['cassano', 'matteo'].includes(q.id));
  return gruppo[Math.floor(rnd() * gruppo.length)].id;
}
export function posti(w, seed) {
  const rnd = stream(seed ^ 0x23aab48);
  const list = [];
  const banco = bottega(w, 'jimmy');
  const add = (posto, p, tipo, id = null, caso = 0.71, a = 0, r = 3.5) => {
    const pos = spazio(w, p, list, r);
    if (!pos) return;
    list.push({ ...pos, posto, tipo, id, caso, dal: a, scelta: rnd() });
  };
  add('Valeri', piazze[0], rnd() < 0.52 ? 'seduto' : 'attesa', null, 0.79, 0, 1.3);
  add('Jimmy', inBottega(banco, 0.79, 2.72), 'sorso', 'niccolo', 0.84);
  add('Edicola', negozio(w, 'edicola', 2.86), 'guardia', rnd() < 0.42 ? 'npc4' : null);
  const car = w.parking.cars[0];
  if (car) {
    const p = placeNear(car, -1.25, 0.01);
    add(
      'i10',
      { x: p.x, z: p.z, yaw: atan2(-car.m, car.n) },
      'auto',
      rnd() < 0.5 ? 'francesco' : 'simone',
      0.77,
      0,
      1.91,
    );
  }
  add('Via Traversi', piazze[4], 'passo', list.at(-1)?.id === 'francesco' ? 'simone' : 'francesco');
  const aperture = mescola(tetti(w).slice(0, 19), rnd);
  for (let i = 0; i < 2; i++) {
    const a = aperture[i];
    if (a)
      add(
        'Tetti',
        { ...a.hi, x: a.hi.x - 1.6 * a.n, z: a.hi.z - 1.6 * a.m, yaw: atan2(a.n, a.m) },
        'guardia',
        i === 0 ? 'lorenzo' : null,
        0.74,
      );
  }
  for (const [i, p] of mescola(w.under.portals.slice(0, 6), rnd).slice(0, 2).entries()) {
    const q = p.ladder.lo;
    add('Sottosuolo', { ...q, x: q.x + 0.84, z: q.z - 2.01 }, 'paura', i === 0 ? 'npc3' : null, 0.79);
  }
  for (const b of mescola(
    w.notte.locali.filter((b) => b.name === 'fondo' && dist(b, CAMPO) < 185),
    rnd,
  ).slice(0, 3)) {
    add('Casa', inBottega(b, -0.33, b.depth * 0.48), 'paura', null, 0.68, (b.dal || 0) + 6);
  }
  for (const [i, p] of mescola(piazze.slice(5), rnd).slice(0, 10).entries()) {
    add(
      i % 3 === 1 ? 'Giardini' : 'Paese',
      { ...p, yaw: 6.28 * rnd() },
      ['fuga', 'guardia', 'passo', 'attesa'][i % 4],
      i === 1 ? 'stefano' : i === 2 ? 'italo' : null,
      0.64,
    );
  }
  return list;
}
