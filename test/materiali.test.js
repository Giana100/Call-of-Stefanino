import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync, inflateSync } from 'node:zlib';
import { formati, livello, panoramica } from '../src/avvio/texture.js';
import { riduci } from '../scripts/chiavi.mjs';
import { interpolaChiavi } from '../src/moto/Chiavi.js';
import bank from '../assets/moto/banca.json' with { type: 'json' };
const folder = 'assets/superfici/';

test('Le tre texture KTX2 di ogni materiale hanno le dimensioni previste e la catena completa di mip', () => {
  const files = readdirSync(folder).filter((f) => f.endsWith('.bin'));
  assert.equal(files.length, 16);
  for (const name of files) {
    const body = readFileSync(folder + name);
    assert.equal(body.toString('ascii', 0, 4), 'PBR1');
    let offset = 20;
    for (let p = 0; p < 3; p++) {
      const len = body.readUInt32LE(8 + p * 4);
      const plane = body.subarray(offset, offset + len);
      assert.equal(plane.subarray(0, 12).toString('hex'), 'ab4b5458203230bb0d0a1a0a', name);
      const w = plane.readUInt32LE(20);
      if (name === 'dispensa.bin') assert.equal(w, 1024);
      else if (!p) assert.ok([1024, 2048].includes(w));
      else assert.equal(w, p === 1 ? 1024 : 512);
      assert.equal(plane.readUInt32LE(24), w);
      assert.equal(plane.readUInt32LE(40), Math.log2(w) + 1);
      assert.equal(plane.readUInt32LE(44), 1, 'ETC1S');
      offset += len;
    }
    assert.equal(offset, body.length);
  }
  const wasm = gunzipSync(readFileSync(folder + 'basis.wasm.gz'));
  assert.ok(WebAssembly.validate(wasm));
  assert.ok(wasm.equals(readFileSync('node_modules/three/examples/jsm/libs/basis/basis_transcoder.wasm')));
});
test('Riflessi · la sonda HDR contiene sei facce GGX con energia emisferica coerente', async () => {
  const t = await panoramica(readFileSync(folder + 'campagna.f16.gz'));
  assert.equal(t.isPMREMTexture, true);
  assert.equal(t.image.length, 6);
  for (const face of t.image) {
    assert.deepEqual(
      face.mipmaps.map((m) => m.width),
      [128, 64, 32, 16, 8],
    );
    for (const mip of face.mipmaps) {
      assert.equal(mip.data.length, mip.width ** 2 * 4);
      assert.ok(mip.data.every((n) => n < 0x7c00));
    }
  }
  const mean = (k) => t.image[k].mipmaps.at(-1).data.reduce((s, n, i) => (i % 4 === 1 ? s + n : s), 0);
  assert.ok(mean(2) > mean(3));
});
test('Il formato GPU rispetta le estensioni e il colore sRGB anche col limite di memoria', () => {
  for (const [prefix, expected] of [
    ['s3tc', 'BC1/3'],
    ['astc', 'ASTC'],
    ['etc', 'ETC2'],
    ['nessuna', 'RGBA'],
  ])
    assert.equal(formati((x) => x.includes(prefix)).mode, expected);
  assert.equal(formati((x) => x.endsWith('s3tc')).mode, 'RGBA');
  const chain = [2048, 1024, 512, 256].map((width) => ({ width }));
  assert.deepEqual(
    [4096, 2048, 1200, 512, 128].map((x) => livello(chain, x)),
    [0, 0, 1, 2, 3],
  );
});
test('Fotogrammi di 289 clip ricostruiti senza perdita e senza cambiare metadati o appoggi', () => {
  const { record, size, original } = riduci(bank);
  assert.equal(Object.keys(record).length, 289);
  assert.ok(size < original * 0.85);
  const decode = (row) => inflateSync(Buffer.from(row[4], 'base64'));
  for (const [key, row] of Object.entries(record)) {
    assert.deepEqual(row.slice(0, 4), bank[key].slice(0, 4));
    const raw = decode(row);
    if (row[5]) interpolaChiavi(raw);
    assert.ok(raw.equals(decode(bank[key])), key);
  }
});

test('Luce indiretta · tre quote con occlusione decrescente, terreno del Valeri e luce restituita', () => {
  const probe = gunzipSync(readFileSync('assets/sonde.bin'));
  const offset = 4 * 1024 * 1024;
  assert.equal(probe.length, 2 * offset);
  let shade = 0,
    lit = 0;
  for (let k = 0; k < offset; k += 4) {
    assert.ok(probe[k + 3] >= probe[k + offset + 2] && probe[k + offset + 2] >= probe[k + offset + 3]);
    if (probe[k + 3] > 56) shade++;
    if (probe[k + 3] < 2) lit++;
    assert.ok(probe[k] <= probe[k + 3] && probe[k + 1] <= probe[k + 3] && probe[k + 2] <= probe[k + 3]);
  }
  assert.ok(lit > 500000 && shade > 35000 && shade < 80000);
  const p = 4 * (Math.floor((68.35 + 1024) / 2) + 1024 * Math.floor((974 - 137.95) / 2));
  assert.ok(Math.abs(probe[p + offset] / 1.6 - 55 - 3.87) < 1);
});
