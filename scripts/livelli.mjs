// Generatore dei livelli dei prospetti e dell'arredo di Luco. L'ordine
// delle rettifiche coincide con il caricamento WebGL. Si codificano solo
// indici. Un finestrino, ad esempio, continua a usare gli stessi vertici.
import { capanna } from '../src/quartieri/Capanna.js';
import * as T from 'three';
import { MeshoptEncoder as enc, MeshoptSimplifier as simp } from 'meshoptimizer';
import { readFileSync as read, writeFileSync as write } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { trasposto } from '../src/avvio/decodifica.js';
import { suoloLuco } from '../src/sistemi/Suolo.js';
import { rettifica } from '../src/edifici.js';
import { rimuoviScala } from '../src/vicolo.js';
import { valeri } from '../src/valeri.js';
import { firmaIndici, leggiLivelli } from '../src/avvio/livelli.js';
import { strict as assert } from 'node:assert';
await Promise.all([enc.ready, simp.ready]);
function leggi() {
  const source = gunzipSync(read('assets/luco.bin'));
  const { glb } = trasposto(source.buffer.slice(source.byteOffset, source.byteOffset + source.length));
  const length = new DataView(glb).getUint32(12, true);
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(glb, 20, length)));
  const { terrain, alt } = suoloLuco(),
    root = new T.Group(),
    byName = new Map();
  function attr(id) {
    const a = doc.accessors[id],
      view = doc.bufferViews[a.bufferView];
    const Type = { 5121: Uint8Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }[
      a.componentType
    ];
    const n = a.type === 'VEC3' ? 3 : 1;
    return new T.BufferAttribute(
      new Type(glb, 28 + length + (view.byteOffset || 0) + (a.byteOffset || 0), a.count * n),
      n,
    );
  }
  for (const node of doc.nodes) {
    if (node.mesh == null || node.extensions) continue;
    const p = doc.meshes[node.mesh].primitives[0];
    const g = new T.BufferGeometry();
    g.setAttribute('position', attr(p.attributes.POSITION));
    g.setIndex(attr(p.indices));
    const o = new T.Mesh(g, new T.MeshBasicMaterial({ name: doc.materials[p.material].name }));
    o.userData.name = o.name = node.name;
    root.add(o);
    byName.set(o.name, g);
    if (o.name.startsWith('Suolo')) terrain(o);
  }
  rettifica(root);
  assert(rimuoviScala(T, byName));
  valeri(T, root, alt);
  capanna(root);
  return root;
}

// Componenti connesse dopo la saldatura virtuale delle sole posizioni.
// Le cuciture UV non devono far passare metà ruota a un altro livello.
function componenti(pos, idx) {
  const link = simp.generatePositionRemap(pos, 3);
  function repr(i) {
    while (link[i] !== i) {
      link[i] = link[link[i]];
      i = link[i];
    }
    return i;
  }
  for (let i = 0; i < idx.length; i += 3) {
    const a = repr(idx[i]);
    link[repr(idx[i + 1])] = a;
    link[repr(idx[i + 2])] = a;
  }
  const bounds = new Map();
  for (let i = 0; i < link.length; i++) {
    const k = (link[i] = repr(i));
    const x = pos[3 * i],
      z = pos[3 * i + 2];
    let b = bounds.get(k);
    if (!b) bounds.set(k, (b = [x, z, x, z]));
    if (x < b[0]) b[0] = x;
    if (x > b[2]) b[2] = x;
    if (z < b[1]) b[1] = z;
    if (z > b[3]) b[3] = z;
  }
  return { link, bounds };
}
function gruppi(pos, idx, step) {
  const { link, bounds } = componenti(pos, idx);
  const keys = new Map(),
    cells = [];
  const labels = new Uint16Array(idx.length / 3);

  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i],
      b = idx[i + 1],
      c = idx[i + 2];
    const box = bounds.get(link[a]);
    const largo = box[2] - box[0] > step * 2 || box[3] - box[1] > step * 2;
    const x = largo ? (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3 : (box[0] + box[2]) / 2;
    const z = largo ? (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3 : (box[1] + box[3]) / 2;
    const key = Math.floor(x / step) * 65536 + Math.floor(z / step);
    let group = keys.get(key);
    if (group === undefined) {
      group = cells.length;
      assert(group < 65536);
      keys.set(key, group);
      cells.push({ features: [], locked: false });
    }
    labels[i / 3] = group;
    const row = cells[group];
    row.features.push(a, b, c);
    if (largo) row.locked = true;
  }
  return { labels, cells };
}
const ratios = [0.57, 0.285, 0.11, 0.037];
const thresholds = [0.046, 0.105, 0.237, 0.49];
function riduci(pos, row, variant) {
  // Compatta solo la finestra di lavoro per evitare copie dell'intera città.
  const ids = row.features,
    remap = new Map(),
    origin = [];
  const reduced = new Uint32Array(ids.length);
  for (let i = 0; i < ids.length; i++) {
    const k = ids[i];
    let v = remap.get(k);
    if (v === undefined) {
      v = origin.length;
      origin.push(k);
      remap.set(k, v);
    }
    reduced[i] = v;
  }
  const vertices = new Float32Array(origin.length * 3);
  for (let i = 0; i < origin.length; i++) {
    const k = 3 * origin[i];
    vertices[i * 3] = pos[k];
    vertices[i * 3 + 1] = pos[k + 1];
    vertices[i * 3 + 2] = pos[k + 2];
  }
  let current = reduced;
  const result = [];
  const flags = ['ErrorAbsolute', 'Prune', 'Permissive'];
  if (row.locked) flags.push('LockBorder');
  for (let i = 0; i < 4; i++) {
    const target = 3 * Math.floor((ids.length / 3) * ratios[i]);
    if (current.length > target) {
      const [next] = simp.simplify(current, vertices, 3, target, thresholds[i] * variant, flags);
      current = next;
    }
    result.push(current.map((j) => origin[j]));
  }
  return result;
}

const root = leggi();
const table = [],
  bytes = [];
const volumes = [0, 0, 0, 0, 0];
let n = 0;
for (const m of root.children) {
  const g = m.geometry,
    name = m.name,
    mat = m.material.name;
  if (
    !/^(Finiture|Borgo|Casa Traversi|Spazio|Prospetti|Centro storico)/.test(name) ||
    !/^(Dettagli|Arredo|Vernice|Vernice auto|Cristalli auto|Villa|Siepe|Ferro|Pietre|Monumenti)$/.test(
      mat,
    ) ||
    g.index.count < 150
  )
    continue;
  const pos = g.attributes.position.array,
    idx = g.index.array;
  const { labels, cells } = gruppi(pos, idx, mat.includes('auto') ? 13 : 16);
  n += cells.length;
  const sets = cells.map((row) => riduci(pos, row, mat === 'Pietre' || mat === 'Siepe' ? 0.75 : 1));
  const lengths = [];
  volumes[0] += idx.length / 3;
  bytes.push(Buffer.from(labels.buffer));
  for (let i = 0; i < 4; i++) {
    const counts = new Uint32Array(sets.map((s) => s[i].length));
    const out = new Uint32Array(counts.reduce((a, b) => a + b, 0));
    let off = 0;
    for (const item of sets) {
      out.set(item[i], off);
      off += item[i].length;
    }
    const data = out.length ? enc.encodeIndexSequence(out, out.length, 4) : new Uint8Array();
    lengths.push(data.length);
    volumes[i + 1] += out.length / 3;
    bytes.push(Buffer.from(counts.buffer), data);
  }
  table.push([name, firmaIndici(idx), pos.length / 3, idx.length / 3, cells.length, lengths]);
}
const desc = Buffer.from(JSON.stringify(table));
const head = Buffer.alloc(8);
head.write('LOD1');
head.writeUInt32LE(desc.length, 4);
const full = Buffer.concat([head, desc, ...bytes]);
const pack = gzipSync(full, { level: 8 });
const check = await leggiLivelli(pack);
for (const [name, entry] of check) {
  const mesh = root.children.find((x) => x.name === name);
  assert.equal(entry.firma, firmaIndici(mesh.geometry.index.array));
  const n = mesh.geometry.attributes.position.count;
  const counts = new Uint32Array(entry.groups);
  for (const k of entry.labels) {
    assert(k < counts.length);
    counts[k] += 3;
  }
  for (const level of entry.lods) {
    assert.equal(level.counts.length, counts.length);
    for (let i = 0; i < counts.length; i++) {
      assert(level.counts[i] <= counts[i]);
      counts[i] = level.counts[i];
    }
    for (const x of level.indices) assert(x < n);
  }
}
console.log('Luco · livelli statici', table.length, n, volumes, full.length, pack.length);
write('assets/livelli.bin', pack);
