// GLB per applicazioni che non usano il materiale procedurale del gioco.
// Esterni statici in un'unica mesh, colori e patina campionati sui vertici.
import fs from 'node:fs';
import { resolve } from 'node:path';
import { validateBytes } from 'gltf-validator';
import * as T from 'three';
import { M } from '../../src/dispensa/Impasto.js';
import { FOOD } from '../../src/sistemi/Dispensa.js';
import { creaScultura } from '../../src/officina.js';
const out = resolve(process.argv.slice(2).find((p) => !p.startsWith('--')) || 'dist/Dispensa/GLB');
fs.mkdirSync(out, { recursive: true });
const word = (n) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n);
  return b;
};
const chunk = (b, kind) => {
  const padding = Buffer.alloc((4 - (b.length % 4)) % 4, kind === 'JSON' ? 32 : 0);
  return Buffer.concat([word(b.length + padding.length), Buffer.from(kind), b, padding]);
};
for (const spec of FOOD) {
  const { root } = creaScultura(new T.Group(), spec);
  const name = String(spec.number).padStart(2, '0') + '_' + spec.name.replaceAll(' ', '_');
  const verts = [],
    normal = [],
    color = [],
    groups = new Map(),
    used = new Map();
  root.updateMatrixWorld(true);
  for (const m of root.children) {
    if (!m.isMesh || !m.visible) continue;
    const { position: p, normal: n, ricetta: c } = m.geometry.attributes;
    for (const i of m.geometry.index.array) {
      const style = Math.round(c.getW(i) * 255);
      const metal = [1, 2].includes(style) ? 192 : 3;
      const rough = [1, 2, 7, 8, 24, 25].includes(style)
        ? 59
        : [4, 10, 12, 13, 22].includes(style)
          ? 208
          : 137;
      const id = [metal, rough, style].join('-');
      if (!groups.has(id)) groups.set(id, { idx: [], metal, rough, style });
      const xyz = new T.Vector3()
        .fromBufferAttribute(p, i)
        .applyMatrix4(m.matrixWorld)
        .multiplyScalar(0.001)
        .toArray();
      const dir = new T.Vector3().fromBufferAttribute(n, i);
      if (dir.lengthSq() === 0) dir.y = 1;
      const norm = dir.normalize().toArray();
      const rgb = new T.Color(c.getX(i), c.getY(i), c.getZ(i))
        .convertSRGBToLinear()
        .toArray()
        .map((v) => Math.round(v * 255));
      const hash = [...xyz, ...norm, ...rgb].join('|');
      if (!used.has(hash)) {
        used.set(hash, verts.length / 3);
        verts.push(...xyz);
        normal.push(...norm);
        color.push(...rgb, 255);
      }
      groups.get(id).idx.push(used.get(hash));
    }
  }
  const accessors = [],
    bufferViews = [],
    parts = [],
    materials = [],
    primitives = [];
  let offset = 0;
  function attr(row, type, componentType, count, extra = {}) {
    const part = Buffer.from(row.buffer);
    const pad = Buffer.alloc((4 - (part.length % 4)) % 4);
    parts.push(part, pad);
    const bufferView =
      bufferViews.push({
        buffer: 0,
        byteOffset: offset,
        byteLength: part.length,
        target: type === 'SCALAR' ? 34963 : 34962,
      }) - 1;
    offset += part.length + pad.length;
    return accessors.push({ bufferView, componentType, count, type, ...extra }) - 1;
  }
  const size = verts.length / 3,
    box = new T.Box3().setFromArray(verts);
  const attributes = {
    POSITION: attr(new Float32Array(verts), 'VEC3', 5126, size, {
      min: box.min.toArray(),
      max: box.max.toArray(),
    }),
    NORMAL: attr(new Float32Array(normal), 'VEC3', 5126, size),
    COLOR_0: attr(new Uint8Array(color), 'VEC4', 5121, size, { normalized: true }),
  };
  for (const { metal, rough, idx, style } of groups.values()) {
    const glass = style === M.vetro;
    const pbrMetallicRoughness = {
      metallicFactor: metal / 255,
      roughnessFactor: rough / 255,
      baseColorFactor: [1, 1, 1, glass ? 0.89 : 1],
    };
    const material =
      materials.push({
        name: Object.keys(M).find((k) => M[k] === style) || 'Dispensa',
        pbrMetallicRoughness,
        ...(glass ? { alphaMode: 'BLEND' } : {}),
      }) - 1;
    const indices =
      size < 65536
        ? attr(new Uint16Array(idx), 'SCALAR', 5123, idx.length)
        : attr(new Uint32Array(idx), 'SCALAR', 5125, idx.length);
    primitives.push({ attributes, indices, material });
  }
  const doc = {
    asset: { version: '2.0', generator: 'DISPENSA™ / Luco' },
    scenes: [{ nodes: [0] }],
    scene: 0,
    nodes: [{ mesh: 0, name }],
    meshes: [{ name, primitives }],
    bufferViews,
    accessors,
    buffers: [{ byteLength: offset }],
    materials,
  };
  const json = chunk(Buffer.from(JSON.stringify(doc)), 'JSON'),
    bin = chunk(Buffer.concat(parts), 'BIN\0');
  const data = Buffer.concat([
    Buffer.from('glTF'),
    word(2),
    word(12 + json.length + bin.length),
    json,
    bin,
  ]);
  const { issues } = await validateBytes(data, { maxIssues: 5 });
  if (issues.numErrors + issues.numWarnings > 0) throw new Error(JSON.stringify(issues));
  // I nomi interni conservano punteggiatura e simboli. I file devono
  // poter essere estratti anche su Windows, compreso «BUT WHY?».
  const filename = name.replace(/[<>:"/\\|?*]/g, '');
  fs.writeFileSync(resolve(out, filename + '.glb'), data);
  console.log(name, size, data.length, issues.numErrors, issues.numWarnings);
}
