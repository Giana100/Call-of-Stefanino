// Dal banco di Blender al pacchetto condiviso fra tutti gli articoli.
// Gli indici restano separati sugli spigoli vivi. Posizioni a 1/128 di mm.
import { readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync } from 'node:zlib';
import assert from 'node:assert/strict';
const { pezzi, colori } = JSON.parse(readFileSync(process.argv[2] + '/matrici.json'));
const input = [];
function varint(n) {
  let x = (n << 1) ^ (n >> 31);
  while (x > 127) {
    input.push((x & 127) | 128);
    x >>>= 7;
  }
  input.push(x);
}
const nomi = Object.keys(pezzi);
let costo = 0;
for (const k of nomi) {
  const [pts, idx] = pezzi[k];
  assert.ok(idx.length && idx.length % 3 === 0 && Math.max(...idx) < pts.length);
  varint(pts.length);
  varint(idx.length);
  for (let axis = 0; axis < 4; axis++) {
    let last = 0;
    for (const point of pts) {
      assert.ok(Number.isInteger(point[axis]) && Math.abs(point[axis]) < 32768);
      varint(point[axis] - last);
      last = point[axis];
    }
  }
  let last = 0;
  for (const id of idx) {
    varint(id - last);
    last = id;
  }
  costo += idx.length / 3;
}
const js =
  '// Generato con scripts/officina/matrice.py e pressa.mjs.\nexport const nomi=' +
  JSON.stringify(nomi) +
  ',colori=' +
  JSON.stringify(colori) +
  ',dati="' +
  Buffer.from(input).toString('base64') +
  '";\n';
writeFileSync('assets/matrici.js', js);
console.log(
  nomi.length,
  'matrici',
  costo,
  'triangoli',
  js.length,
  'byte',
  brotliCompressSync(js).length,
  'Brotli',
);
