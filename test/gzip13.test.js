import test from 'node:test';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { espandi } from '../src/avvio/gzip.js';

test('Luco offline · decompressione diretta di viste con offset anche senza Blob.stream in un Worker', async (t) => {
  const stream = t.mock.method(Blob.prototype, 'stream', () => {
    throw Error('Lettura locale non disponibile');
  });
  const dati = Buffer.alloc(680000);
  let x = 1974;
  for (let i = 0; i < dati.length; i++) {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    dati[i] = x >>> 24;
  }
  const archivio = gzipSync(dati);
  assert(archivio.byteLength > 512 * 1024);
  const file = Buffer.concat([Buffer.alloc(7), archivio, Buffer.alloc(9)]);
  const porzione = new Uint8Array(file.buffer, file.byteOffset + 7, archivio.length);
  const risultati = await Promise.all([
    espandi(porzione),
    espandi(porzione.slice().buffer),
    espandi(gzipSync('Luco')),
  ]);
  assert(Buffer.from(risultati[0]).equals(dati));
  assert(Buffer.from(risultati[1]).equals(dati));
  assert.equal(Buffer.from(risultati[2]).toString(), 'Luco');
  assert.equal(stream.mock.callCount(), 0);
  assert(Buffer.from(porzione).equals(archivio));
});
test('Luco offline · il decoder respinge flussi incompleti e corrotti', async () => {
  const archivio = gzipSync('Luco di Mugello');
  await assert.rejects(espandi(archivio.subarray(0, -5)));
  archivio[archivio.length - 8] ^= 127;
  await assert.rejects(espandi(archivio));
});
