import { Contorni } from '../src/fisica/Contorni.js';
import { indiceStrada } from '../src/sistemi/Passaggi.js';
import * as T from 'three';
import { deserialize } from 'node:v8';
import { readFileSync } from 'node:fs';
import { suoloLuco } from '../src/sistemi/Suolo.js';
import { Superfici } from '../src/sistemi/Superfici.js';
import { collisions } from '../src/territorio.js';
import { limiteVicolo } from '../src/vicolo.js';
import { androne } from '../src/androni.js';
import { createLevel } from '../src/level.js';
const { floor, min, max, abs } = Math;
const V = () => new T.Vector3();
const a = V(),
  b = V(),
  c = V(),
  pt = V(),
  plane = new T.Triangle(a, b, c);
const key = (x, z) => x * 2048 + z;
let cached;
export function spazio() {
  if (cached) return cached;
  const { nodes, nav, extra } = deserialize(readFileSync(new URL('../dist/luco.coll', import.meta.url)));
  const { terrain, alt } = suoloLuco(),
    boxes = collisions(extra);
  const geo = nodes.map(({ m, soil, indices, xyz }) => {
    const geometry = new T.BufferGeometry().setIndex(new T.BufferAttribute(indices, 1));
    geometry.setAttribute('position', new T.BufferAttribute(xyz, 3));
    const obj = { isMesh: true, geometry, material: { name: m } };
    if (soil) terrain(obj);
    return obj;
  });
  const roofs = new Superfici({ traverse: (fn) => geo.forEach(fn) });
  function blocked(x, z) {
    if (x < -996 || x > 996 || z < -846 || z > 946) return true;
    const n = floor((z + 850) * 2) * 4000 + floor((x + 1000) * 2);
    return limiteVicolo(x, z, boxes(x, z) || (androne(x, z) ?? !!(nav[n >> 3] & (1 << (n % 8)))));
  }
  const cell = 8,
    byCell = new Map();
  // Riferimento compatto (indice gruppo, indice faccia). Solo i triangoli
  // attraversati dal segmento entrano nel test preciso del proiettile.
  nodes.forEach(({ xyz, indices }, n) => {
    for (let k = 0; k < indices.length; k += 3) {
      const i = indices[k] * 3,
        j = indices[k + 1] * 3,
        l = indices[k + 2] * 3;
      const x0 = floor(min(xyz[i], xyz[j], xyz[l]) / cell),
        x1 = floor(max(xyz[i], xyz[j], xyz[l]) / cell);
      const z0 = floor(min(xyz[i + 2], xyz[j + 2], xyz[l + 2]) / cell),
        z1 = floor(max(xyz[i + 2], xyz[j + 2], xyz[l + 2]) / cell);
      for (let x = x0; x <= x1; x++)
        for (let z = z0; z <= z1; z++) {
          const id = key(x, z);
          let arr = byCell.get(id);
          if (!arr) byCell.set(id, (arr = []));
          arr.push((n << 21) | k);
        }
    }
  });
  for (const [i, c] of byCell) byCell.set(i, Uint32Array.from(c));
  function hit(ray, reach = 190) {
    let { x, z } = ray.origin;
    const { x: dx, z: dz } = ray.direction;
    let i = floor(x / cell),
      j = floor(z / cell),
      u = dx > 0 ? 1 : -1,
      v = dz > 0 ? 1 : -1;
    const sx = dx ? cell / abs(dx) : Infinity,
      sz = dz ? cell / abs(dz) : Infinity;
    let tx = dx ? ((i + (dx > 0)) * cell - x) / dx : Infinity,
      tz = dz ? ((j + (dz > 0)) * cell - z) / dz : Infinity;
    let result = null;
    for (let count = 0; count < 84; count++) {
      const list = byCell.get(key(i, j));
      if (list)
        for (let s = 0; s < list.length; s++) {
          const r = list[s],
            { indices, xyz, m } = nodes[r >>> 21],
            k = r & 2097151;
          a.fromArray(xyz, indices[k] * 3);
          b.fromArray(xyz, indices[k + 1] * 3);
          c.fromArray(xyz, indices[k + 2] * 3);
          if (!ray.intersectTriangle(a, b, c, false, pt)) continue;
          const d = pt.distanceTo(ray.origin);
          if (d < 0.003 || d > reach) continue;
          reach = d;
          const normal = plane.getNormal(V());
          if (normal.dot(ray.direction) > 0) normal.negate();
          result = { point: pt.clone(), normal, material: m, distance: d };
        }
      if (min(tx, tz) > reach) break;
      if (tx < tz) {
        i += u;
        tx += sx;
      } else {
        j += v;
        tz += sz;
      }
    }
    return result;
  }
  const engine = {
    simulation: true,
    contorni: new Contorni(alt, true, roofs),
    scene: new T.Scene(),
    cam: new T.PerspectiveCamera(),
    alt,
    blocked,
    hit,
    roofs,
  };
  const level = createLevel(engine);
  engine.street = indiceStrada(nav, extra, level);
  return (cached = { level, engine });
}
export function ambiente() {
  const { level, engine } = spazio();
  // Gli accessi costruiscono le loro passerelle per ogni partita.
  const roofs = Object.assign(Object.create(Superfici.prototype), { ...engine.roofs, decks: [] });
  return { level, engine: { ...engine, roofs } };
}
