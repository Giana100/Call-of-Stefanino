import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from 'three';
import { correggiVicolo } from '../src/vicolo.js';
import geo from '../src/geo.json' with { type: 'json' };

const mondo = (s, d) => [
  -262.16492112 + s * 0.72177152 - d * 0.6921314,
  24.54588605 + s * 0.6921314 + d * 0.72177152,
];
const nomi = [
  'Borgo | Dettagli',
  'Borgo | Ferro',
  'Finiture -3_0 | Dettagli',
  'Borgo | Calce',
  'Borgo | Sasso',
  'Suolo | Marciapiedi',
];
function fixture() {
  const raw = gunzipSync(readFileSync(new URL('../assets/luco.bin', import.meta.url)));
  const n = raw.readUInt32LE(24),
    gltf = JSON.parse(raw.toString('utf8', 32, 32 + n));
  const nav = raw.subarray(12 + raw.readUInt32LE(0), 12 + raw.readUInt32LE(0) + raw.readUInt32LE(4));
  const mask = (x, z) => {
    const k = Math.floor((z + 850) * 2) * 4000 + Math.floor((x + 1000) * 2);
    return !!(nav[k >> 3] & (1 << (k & 7)));
  };
  function attribute(id) {
    const a = gltf.accessors[id],
      b = gltf.bufferViews[a.bufferView];
    const start = 40 + n + (b.byteOffset || 0),
      stride = b.byteLength / a.count;
    const bytes = new Uint8Array(b.byteLength);
    for (let c = 0; c < stride; c++) {
      let last = 0;
      for (let j = 0; j < a.count; j++) {
        const v = raw[start + c * a.count + j];
        last = a.type === 'SCALAR' ? (v + last) & 255 : v;
        bytes[stride * j + c] = last;
      }
    }
    const Type = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array, 5121: Uint8Array }[
      a.componentType
    ];
    return new T.BufferAttribute(new Type(bytes.buffer), a.type === 'SCALAR' ? 1 : 3);
  }
  const model = new T.Group();
  for (const name of nomi) {
    const node = gltf.nodes.find((n) => n.name === name);
    const p = gltf.meshes[node.mesh].primitives[0],
      g = new T.BufferGeometry();
    g.setAttribute('position', attribute(p.attributes.POSITION));
    g.setIndex(attribute(p.indices));
    const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide }));
    mesh.userData.name = name;
    mesh.name = T.PropertyBinding.sanitizeNodeName(name);
    mesh.material.name = gltf.materials[p.material].name;
    model.add(mesh);
  }
  return { model, mask };
}

test('Via Farnocchia · via libera dal suolo al primo piano, confine continuo sul lato sinistro', () => {
  const { model, mask } = fixture();
  const count = () => model.children.reduce((sum, o) => sum + o.geometry.index.count / 3, 0);
  const prima = count();
  const scala = model.children.slice(0, 3),
    ray = new T.Raycaster();
  const attraversa = (s, d, y, dir, dist) => {
    const [x, z] = mondo(s, d);
    ray.set(new T.Vector3(x, y, z), dir);
    ray.far = dist;
  };
  attraversa(3.2, 0.7, 0, new T.Vector3(0, -1, 0), 3.27);
  assert.ok(ray.intersectObjects(scala).length > 0);
  const ripetuti = [{ ruolo: 'prato', a: new Float32Array(32) }];
  for (const [i, d] of [5, 12].entries()) {
    const [x, z] = mondo(4, d);
    ripetuti[0].a.set([x, -3.42, z], i * 16 + 12);
  }
  const collisione = correggiVicolo(T, model, () => -3.42, ripetuti);
  assert.equal(ripetuti[0].a.length, 16);
  assert.ok(Math.abs(ripetuti[0].a[12] - mondo(4, 12)[0]) < 0.001);
  assert.equal(ray.intersectObjects(scala).length, 0);
  assert.ok(count() - prima < 900);
  const hit = (s, d) => {
    const [x, z] = mondo(s, d);
    return collisione(x, z, mask(x, z));
  };
  for (let s = 0.28; s < 9.29; s += 0.1) {
    for (const d of [0.48, 1.44, 2.36]) assert.equal(hit(s, d), false);
    assert.equal(hit(s, 2.93), true);
    assert.equal(hit(s, 0.05), true);
    attraversa(s, 1, -1.82, new T.Vector3(-0.6921314, 0, 0.72177152), 2.1);
    const muro = ray.intersectObjects(model.children)[0];
    assert.ok(muro.distance > 1.78 && muro.distance < 1.81);
  }
  assert.equal(geo.walls.filter((w) => w.id.startsWith('RT02020902000968')).length, 2);
  for (const [x, z] of [mondo(13.6, 0.2), [25, 0], mondo(5, 6)]) {
    for (const blocked of [false, true]) assert.equal(collisione(x, z, blocked), blocked);
  }
});
