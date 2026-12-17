// GLB per applicazioni che non usano il materiale procedurale del gioco.
// Esterni statici in un'unica mesh, colori e patina campionati sui vertici.
import fs from 'node:fs';
import { resolve } from 'node:path';
import { validateBytes } from 'gltf-validator';
import * as T from 'three';
import { luci } from '../../src/catalogo.js';
import { FOOD } from '../../src/sistemi/Dispensa.js';
import { creaScultura } from '../../src/officina.js';
const dispensa = process.argv.includes('--dispensa');
const out = resolve(
  process.argv.slice(2).find((p) => !p.startsWith('--')) ||
    (dispensa ? 'dist/Dispensa/GLB' : 'dist/Officina'),
);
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
for (const spec of dispensa ? FOOD : luci) {
  const { root } = creaScultura(new T.Group(), spec);
  const name = String((spec.index ?? spec.id) + 1).padStart(2, '0') + '_' + spec.name.replaceAll(' ', '_');
  const verts = [],
    normal = [],
    color = [],
    groups = new Map(),
    used = new Map();
  root.updateMatrixWorld(true);
  for (const m of root.children) {
    if (!m.isMesh || !m.visible) continue;
    const { position: p, normal: n, color: c, finitura: f } = m.geometry.attributes;
    for (let i = 0; i < p.count; i++) {
      const metal = Math.round(f.getX(i) * 255),
        rough = Math.round(f.getY(i) * 255),
        style = Math.round(f.getZ(i) * 255);
      const id = [metal, rough, style].join('-');
      if (!groups.has(id)) groups.set(id, { idx: [], metal, rough, style });
      const xyz = new T.Vector3()
        .fromBufferAttribute(p, i)
        .applyMatrix4(m.matrixWorld)
        .multiplyScalar(0.001)
        .toArray();
      const norm = [n.getX(i), n.getY(i), n.getZ(i)];
      const wear = 0.126 * f.getW(i);
      const rgb = [c.getX(i), c.getY(i), c.getZ(i)].map((v, k) =>
        Math.round(Math.min(1, v * (1 - wear) + [0.32, 0.29, 0.24][k] * wear) * 255),
      );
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
    const glass = style === 6;
    const pbrMetallicRoughness = {
      metallicFactor: metal / 255,
      roughnessFactor: rough / 255,
      baseColorFactor: [1, 1, 1, glass ? 0.17 : 1],
    };
    const material =
      materials.push({
        name:
          [
            'Smalto',
            'Metallo',
            'Gomma',
            'Legno',
            'Tela',
            'Stampa',
            'Vetro',
            'Crosta',
            'Impasto',
            'Farcitura',
            'Lucido',
          ][style] || 'Dispensa',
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
    asset: { version: '2.0', generator: dispensa ? 'Dispensa / Mugello Warfare' : 'Officina / Luco' },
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
  fs.writeFileSync(resolve(out, name + '.glb'), data);
  console.log(name, size, data.length, issues.numErrors, issues.numWarnings);
}
