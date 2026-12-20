// I file serviti usano Meshopt. I dati geografici sorgente rimangono intatti
// per la generazione delle superfici fisiche e per l'hosting statico diretto.
import { archivioFoto } from './taglie.mjs';
import { applicaAtlante } from '../src/avvio/Atlante.js';
import { gunzipSync, gzipSync } from 'node:zlib';
import { MeshoptEncoder as encoder } from 'meshoptimizer/encoder';
import { MeshoptDecoder as decoder } from 'meshoptimizer/decoder';
import { trasposto, ricostruisci } from '../src/avvio/decodifica.js';
import { strict as assert } from 'node:assert';
await Promise.all([encoder.ready, decoder.ready]);

export function geometria(source) {
  const input = gunzipSync(source);
  const { glb, nav, map } = trasposto(
    input.buffer.slice(input.byteOffset, input.byteOffset + input.length),
  );
  const raw = new Uint8Array(glb);
  const jsonSize = new DataView(glb).getUint32(12, true);
  const doc = JSON.parse(new TextDecoder().decode(raw.subarray(20, 20 + jsonSize)));
  const immagini = doc.images.map((img) => {
    const v = doc.bufferViews[img.bufferView],
      inizio = 28 + jsonSize + v.byteOffset;
    const copia = Buffer.from(raw.subarray(inizio, inizio + v.byteLength));
    raw.fill(0, inizio, inizio + v.byteLength);
    return copia;
  });
  const rows = doc.accessors
    .map((a) => {
      const view = doc.bufferViews[a.bufferView];
      const offset = 28 + jsonSize + (view.byteOffset || 0);
      const width = view.byteLength / a.count;
      return { offset, length: view.byteLength, width, count: a.count, index: a.type === 'SCALAR' };
    })
    .sort((a, b) => a.offset - b.offset);
  const header = [0x3331554c, glb.byteLength, nav.byteLength, map.byteLength, 0],
    pieces = [];
  function block(rawLength, width, payload) {
    if (!rawLength) return;
    // Segno negativo per le sequenze di indici. L'ordine delle facce deve
    // restare identico per selezione, decal e correzioni catastali.
    header.push(rawLength, width, payload.byteLength);
    pieces.push(payload);
  }
  let tail = 0;
  for (const { offset, length, width, count, index } of rows) {
    if (offset < tail) throw Error('Vista GLB sovrapposta');
    if (offset > tail) block(offset - tail, 0, raw.subarray(tail, offset));
    const data = raw.subarray(offset, offset + length);
    if (width === 1) block(length, 0, data);
    else {
      const encoded = index
        ? encoder.encodeIndexSequence(data, count, width)
        : encoder.encodeVertexBuffer(data, count, width);
      block(length, index ? -width : width, encoded);
    }
    tail = offset + length;
  }
  block(raw.length - tail, 0, raw.subarray(tail));
  header[4] = pieces.length;
  const bytes = Buffer.concat([new Uint8Array(new Int32Array(header).buffer), ...pieces, nav, map]);
  const check = ricostruisci(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
  const atlante = archivioFoto(immagini);
  applicaAtlante(check.glb, atlante);
  doc.images.forEach((img, i) =>
    raw.set(immagini[i], 28 + jsonSize + doc.bufferViews[img.bufferView].byteOffset),
  );
  assert(Buffer.from(check.glb).equals(raw), 'GLB differente');
  assert(Buffer.from(check.nav).equals(nav), 'Navigazione differente');
  assert(Buffer.from(check.map).equals(map), 'Mappa differente');
  const packed = gzipSync(bytes, { level: 6 });
  console.log(
    'Luco · Meshopt verificato su ' +
      rows.length +
      ' accessori · ' +
      source.length +
      ' → ' +
      packed.length +
      ' byte',
  );
  return { bytes: packed, format: 'meshopt-1', immagini, atlante };
}
