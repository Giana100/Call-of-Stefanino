import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import * as T from 'three';
import { cells } from '../src/cells.js';
import { createLevel } from '../src/level.js';

const unpacked = gunzipSync(readFileSync('assets/luco.bin'));
const glb = unpacked.subarray(12, 12 + unpacked.readUInt32LE(0));
const size = glb.readUInt32LE(12);
const desc = JSON.parse(glb.toString('utf8', 20, 20 + size));
for (const a of desc.accessors) {
  const b = desc.bufferViews[a.bufferView],
    stride = b.byteLength / a.count,
    off = 28 + size + (b.byteOffset || 0);
  const bytes = Uint8Array.from(glb.subarray(off, off + b.byteLength));
  for (let byte = 0; byte < stride; byte++) {
    let n = 0;
    for (let i = 0; i < a.count; i++) {
      const v = bytes[byte * a.count + i];
      n = a.type === 'SCALAR' ? (n + v) & 255 : v;
      glb[off + i * stride + byte] = n;
    }
  }
}
test('Integrità del GLB HD dopo la decompressione e validazione Khronos', async () => {
  const check = await validateBytes(new Uint8Array(glb));
  assert.equal(check.issues.numErrors, 0);
  assert.equal(check.issues.numWarnings, 0);
  const additions = desc.meshes.filter(({ name }) => name.startsWith('Prospetti9 | '));
  assert.equal(desc.meshes.length - additions.length, 472);
  assert.deepEqual(
    additions.map(({ name }) => name.split(' | ')[1]).sort(),
    ['Calce', 'Cotto', 'Dettagli', 'Ferro', 'Intonaco', 'Pietre', 'Sasso', 'Serramenti', 'Siepe'],
  );
  assert.equal(desc.nodes.filter((n) => n.extensions?.EXT_mesh_gpu_instancing).length, 47);
});
test('Mappa e 3 destinazioni utilizzabili', () => {
  const length = unpacked.readUInt32LE(4),
    mask = unpacked.subarray(12 + glb.length, 12 + glb.length + length);
  assert.equal(length, 1800000);
  assert.equal(unpacked.toString('ascii', 13 + glb.length + length, 16 + glb.length + length), 'PNG');
  for (const [x, z] of [
    [68.35661, -137.95406],
    [-156.1, 122.3],
    [78.716, -131.2],
  ]) {
    const k = Math.floor((z + 850) * 2) * 4000 + Math.floor((x + 1000) * 2);
    assert.equal(mask[k >> 3] & (1 << (k % 8)), 0);
  }
});
test('Luco · varchi percorribili e scala di Luco Campagna separata dal marciapiede', () => {
  const start = 12 + glb.length;
  const mask = unpacked.subarray(start, start + unpacked.readUInt32LE(4));
  function blocked(x, z) {
    const bit = Math.floor((z + 850) * 2) * 4000 + Math.floor((x + 1000) * 2);
    return !!(mask[bit >> 3] & (1 << (bit % 8)));
  }
  for (const [id, x, z] of [
    ['M0238', -403.79, 514.49],
    ['M0497', -170.84, 72.86],
    ['M0123', -314.73, 367.63],
    ['M0543', -312.42, 466.2],
    ['M0304', -62.56, 33.17],
  ]) {
    assert.equal(blocked(x, z), false, id);
  }
  assert.equal(blocked(18.34, 340.25), true, 'scala del villino A_0271');
  assert.equal(blocked(16.07, 341.68), false, 'marciapiede davanti alla scala');
  assert.equal(blocked(15.4, 342.1), false, 'carreggiata davanti al villino');
});
test('Occlusione sul triangolo più vicino prima e dopo il culling', () => {
  const scene = new T.Scene();
  for (const [z, m] of [
    [-8, 'Vetro'],
    [-3, 'Pietre'],
  ]) {
    const mesh = new T.Mesh(new T.BoxGeometry(2, 2, 0.5).translate(0, 0, z), new T.MeshBasicMaterial());
    mesh.material.name = m;
    scene.add(mesh);
  }
  const bin = cells(scene),
    ray = new T.Ray(new T.Vector3(), new T.Vector3(0, 0, -1));
  assert.equal(bin.hit(ray, 2), null);
  for (const q of [0, 1, 2]) {
    bin.cull(new T.PerspectiveCamera(), q);
    assert.equal(bin.hit(ray).distance, 2.75);
    assert.equal(bin.hit(ray).material, 'Pietre');
    assert.equal(bin.hit(ray).normal.z, 1);
  }
});
test('Piazzale, barriera, bersaglio e ostacolo davanti al bersaglio', () => {
  const ctx = { fillRect() {}, fillText() {} };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    let stop = false;
    const engine = {
      alt: () => 4,
      scene: new T.Scene(),
      model: new T.Group(),
      blocked: () => false,
      hit: () => (stop ? { distance: 2, material: 'Pietre' } : null),
    };
    const level = createLevel(engine),
      [x, z] = level.rangePoint,
      yaw = level.rangeYaw,
      pitch = level.rangePitch;
    const dir = new T.Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch),
    );
    const ray = new T.Ray(new T.Vector3(x, 5.68, z), dir);
    assert.equal(level.hit(ray).target, 2);
    assert.ok(level.vault(x + dir.x, z + dir.z, dir.x, dir.z));
    stop = true;
    assert.equal(level.hit(ray).material, 'Pietre');
  } finally {
    delete globalThis.document;
  }
});
