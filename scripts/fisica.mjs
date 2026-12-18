// Esporta solo la geometria usata dal simulatore. Nessuna texture o dipendenza WebGL nel dyno.
import { capanna } from '../src/quartieri/Capanna.js';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { rilievo } from './rilievo.mjs';
import { serialize } from 'node:v8';
import { gunzipSync } from 'node:zlib';
import * as T from 'three';
import { suoloLuco } from '../src/sistemi/Suolo.js';
import { aggiungiEdifici } from '../src/edifici.js';
import { aggiungiMuri } from '../src/muri.js';
import { correggiVicolo } from '../src/vicolo.js';
import { botteghe } from '../src/botteghe.js';
import fermate from '../src/fermate.json' with { type: 'json' };
const b = gunzipSync(readFileSync(new URL('../assets/luco.bin', import.meta.url)));
const start = 12 + b.readUInt32LE(0),
  size = b.readUInt32LE(24);
const nav = new Uint8Array(b.subarray(start, start + b.readUInt32LE(4)));
const g = JSON.parse(b.subarray(32, 32 + size)),
  scene = new T.Group();
function extract(id) {
  const a = g.accessors[id],
    s = g.bufferViews[a.bufferView];
  const n = s.byteLength / a.count;
  const off = 40 + size + (s.byteOffset || 0),
    raw = b.subarray(off, off + s.byteLength);
  const out = new Uint8Array(raw.length);
  for (let j = 0; j < n; j++) {
    let prev = 0;
    for (let i = 0; i < a.count; i++) {
      const el = raw[j * a.count + i];
      out[i * n + j] = a.type === 'SCALAR' ? (prev = (prev + el) & 255) : el;
    }
  }
  const Type = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[
    a.componentType
  ];
  return new T.BufferAttribute(new Type(out.buffer), a.type === 'VEC3' ? 3 : 1);
}
const { terrain, alt } = suoloLuco();
const materials = new Set([
  'Cotto',
  'Calce',
  'Muratura',
  'Intonaco',
  'Pietra a vista',
  'Pietre',
  'Sasso',
  'Siepe',
  'Ferro',
  'Porte',
  'Serramenti',
  'Marciapiedi',
  'Villa',
  'Annessi',
  'Vetro botteghe',
  'Portoni',
  'Rete',
  'Monumenti',
  'Loggiato',
  'Laterizio',
  'Arredo',
  'Vernice auto',
  'Cristalli auto',
  'Dettagli',
  'Persiane in legno',
  'Persiane verdi',
  'Persiane chiuse',
]);
for (const node of g.nodes) {
  if (node.mesh == null || node.extensions?.EXT_mesh_gpu_instancing) continue;
  for (const p of g.meshes[node.mesh].primitives) {
    const mat = g.materials[p.material].name;
    const soil = node.name.startsWith('Suolo');
    if (!soil && !materials.has(mat) && !node.name.startsWith('Borgo') && !node.name.startsWith('Finiture'))
      continue;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', extract(p.attributes.POSITION));
    geo.setIndex(extract(p.indices));
    const o = new T.Mesh(geo, new T.MeshBasicMaterial({ name: mat }));
    o.name = node.name;
    o.userData.name = o.name;
    scene.add(o);
    if (soil) terrain(o);
  }
}
const extra = aggiungiEdifici(T, scene, alt, scene, []);
extra.push(...aggiungiMuri(T, scene, alt));
botteghe(T, scene, alt, extra);
for (const { x, z, id } of fermate) extra.push({ x, z, id, a: 0, w: 0.083, d: 0.083 });
correggiVicolo(T, scene, alt);
capanna(scene);
if (process.argv.includes('--rilievo')) {
  mkdirSync('dist', { recursive: true });
  rilievo(scene, alt);
}
const nodes = [];
scene.traverse((o) => {
  const m = o.material?.name,
    soil = o.name.startsWith('Suolo');
  if (
    !o.isMesh ||
    o.isInstancedMesh ||
    !o.geometry.index ||
    (!soil && !materials.has(m)) ||
    /^(Finiture|Strade5)/.test(o.name)
  )
    return;
  if (o.geometry.index.count > 2 ** 21 || nodes.length >= 2048)
    throw new Error('Triangoli oltre il limite della griglia di Spazio');
  nodes.push({ m, soil, indices: o.geometry.index.array, xyz: o.geometry.attributes.position.array });
});
if (nav.length !== 1800000 || Math.abs(alt(68, -130) - 3.63) > 0.3) throw Error('Mappa fisica non valida');
mkdirSync('dist', { recursive: true });
const bin = serialize({ version: 1, nav, nodes, extra });
writeFileSync('dist/luco.coll', bin);
console.info(
  'Luco · ' +
    nodes.length +
    ' gruppi · ' +
    extra.length +
    ' volumi · ' +
    Math.round(bin.length / 1024) +
    ' KiB per la simulazione',
);
