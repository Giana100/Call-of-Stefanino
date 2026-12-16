import test from 'node:test';
import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';
import { statSync } from 'node:fs';
import * as T from 'three';
import archive from '../assets/officina.js';
import { creaScultura } from '../src/officina.js';
import { luci } from '../src/catalogo.js';

// Controllo della libreria in Blender prima della conversione.
const triangles = [
  19172, 12356, 14292, 17840, 11976, 21628, 14936, 17060, 14600, 16124, 18652, 19456, 12280, 17188, 18200,
];
const unpack = (x) => inflateSync(Buffer.from(x, 'base64'));
test('Officina · tutte le forme hanno indici validi e occlusione per vertice', () => {
  const forms = JSON.parse(unpack(archive.forms));
  assert.equal(archive.version, 3);
  assert.equal(archive.catalogue.length, luci.length);
  assert.ok(statSync('assets/officina.js').size < 340000);
  for (const [xyz, faces] of forms) {
    assert.equal(xyz.length % 3, 0);
    assert.ok(xyz.length > 0 && xyz.every(Number.isFinite));
    assert.equal(faces.length % 4, 0);
    for (let i = 0; i < faces.length; i += 4) {
      const [a, b, c] = faces.slice(i, i + 3);
      assert.ok(a !== b && a !== c && c !== b);
      assert.ok([a, b, c].every((v) => Number.isInteger(v) && v >= 0 && 3 * v < xyz.length));
    }
  }
  let objects = 0;
  for (const entry of luci) {
    const [name, end, grip, data, ambient] = archive.catalogue[entry.id];
    assert.equal(name, entry.name);
    assert.ok([end, grip].every(Number.isFinite));
    const rows = JSON.parse(unpack(data)),
      ao = unpack(ambient);
    let size = 0;
    for (const row of rows) {
      const [form, material, part] = row;
      assert.ok(
        forms[form] && archive.palette[material] && Number.isInteger(part) && part >= 0 && part < 4,
      );
      assert.equal(row.length, 9);
      assert.ok(row.every(Number.isFinite));
      size += forms[form][0].length / 3;
    }
    objects += rows.length;
    assert.equal(ao.length, size, name);
    assert.ok(ao.some((v) => v > 0) && ao.every((v) => v <= 15), name);
  }
  assert.equal(objects, 4786);
});
test('Officina · quattro mesh per modello, normali e geometrie finite senza superfici emissive', () => {
  const rig = new T.Group();
  for (const spec of luci) {
    const { root, cell, slide } = creaScultura(rig, spec);
    assert.equal(root.name, spec.name);
    assert.equal(root.children.length, 4);
    assert.equal(cell.parent, root);
    assert.equal(slide.parent, root);
    assert.equal(new Set(root.children.map((v) => v.material)).size, 2);
    let n = 0;
    for (const part of root.children) {
      const { geometry: g, material: m } = part;
      assert.equal(m.emissive.getHex(), 0);
      const { position, normal, color, finitura } = g.attributes;
      assert.ok(position.count > 0 && position.count % 3 === 0);
      for (const a of [position, normal, color, finitura]) {
        assert.equal(position.count, a.count);
        assert.ok(a.array.every(Number.isFinite), spec.name);
      }
      assert.equal(finitura.itemSize, 4);
      assert.ok(finitura.normalized);
      assert.ok(color.array.every((v) => v >= 0 && v <= 1));
      assert.ok(Number.isFinite(g.boundingSphere.radius) && g.boundingSphere.radius > 0);
      for (let i = 0; i < normal.count; i += 3) {
        const v = normal.array,
          k = i * 3;
        assert.ok(Math.abs(Math.hypot(v[k], v[k + 1], v[k + 2]) - 1) < 0.0001, spec.name);
      }
      n += position.count / 3;
    }
    assert.equal(n, triangles[spec.id], spec.name);
    rig.remove(root);
  }
});
test('Officina · i gesti della copia in partita non alterano la vetrina', () => {
  const a = creaScultura(new T.Group(), luci[0]),
    b = creaScultura(new T.Group(), luci[0]);
  const before = new T.Box3().setFromObject(b.root);
  a.cell.position.y -= 10;
  a.slide.rotation.x = 0.58;
  a.root.scale.setScalar(2);
  assert.ok(new T.Box3().setFromObject(b.root).equals(before));
  assert.notEqual(a.root.children[0].material, b.root.children[0].material);
});
