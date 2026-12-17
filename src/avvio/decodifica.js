// Codice identico nel Worker e nella via di riserva per i browser che lo bloccano.
import { leggiLivelli } from './livelli.js';
import { MeshoptDecoder as decoder } from 'meshoptimizer/decoder';

export function ricostruisci(buffer) {
  const header = new Int32Array(buffer, 0, 5);
  const [magic, total, n, m, count] = header;
  if (
    magic !== 0x3331554c ||
    total < 1 ||
    total > 512 * 1024 * 1024 ||
    n < 1 ||
    m < 1 ||
    count < 1 ||
    count > 65536
  )
    throw Error('Formato della mappa non valido');
  const records = new Int32Array(buffer, 20, count * 3),
    raw = new Uint8Array(total);
  let start = records.byteLength + 20,
    dest = 0;
  for (let i = 0; i < records.length; i += 3) {
    const len = records[i],
      width = records[i + 1],
      size = records[i + 2];
    if (len < 1 || len > total - dest || size < 1) throw Error('Flusso di vertici non valido');
    const payload = new Uint8Array(buffer, start, size),
      target = raw.subarray(dest, dest + len);
    if (!width) target.set(payload);
    else if (width > 0) decoder.decodeVertexBuffer(target, len / width, width, payload);
    else decoder.decodeIndexSequence(target, len / -width, -width, payload);
    start += size;
    dest += len;
  }
  if (start + n + m !== buffer.byteLength || dest !== total) throw Error('Mappa incompleta');
  return {
    glb: raw.buffer,
    nav: new Uint8Array(buffer.slice(start, start + n)),
    map: new Uint8Array(buffer.slice(start + n)),
  };
}

export async function espandi(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).arrayBuffer();
}

export function trasposto(buffer) {
  const sizes = new Uint32Array(buffer, 0, 3);
  if (12 + sizes[0] + sizes[1] + sizes[2] !== buffer.byteLength)
    throw Error('Archivio geografico non valido');
  const glb = buffer.slice(12, 12 + sizes[0]);
  const raw = new Uint8Array(glb),
    view = new DataView(glb);
  const jsonSize = view.getUint32(12, true);
  const { accessors, bufferViews } = JSON.parse(new TextDecoder().decode(raw.subarray(20, 20 + jsonSize)));
  for (const a of accessors) {
    const b = bufferViews[a.bufferView],
      stride = b.byteLength / a.count;
    const off = 28 + jsonSize + (b.byteOffset || 0);
    const input = raw.slice(off, off + b.byteLength);
    for (let byte = 0; byte < stride; byte++) {
      let prev = 0;
      for (let i = 0; i < a.count; i++) {
        const value = input[byte * a.count + i];
        prev = a.type === 'SCALAR' ? (prev + value) & 255 : value;
        raw[off + i * stride + byte] = prev;
      }
    }
  }
  // Due copie piccole esplicite evitano di trattenere 85 MB per la navigazione.
  const nav = new Uint8Array(buffer.slice(12 + sizes[0], 12 + sizes[0] + sizes[1]));
  const map = new Uint8Array(buffer.slice(12 + sizes[0] + sizes[1]));
  return { glb, nav, map };
}

export async function paese(input) {
  const [data, json, livelli] = await Promise.all([
    espandi(input.mappa),
    input.gzip ? espandi(input.settori) : input.settori,
    input.livelli ? leggiLivelli(input.livelli) : new Map(),
  ]);
  const catalog = JSON.parse(new TextDecoder().decode(json));
  const compressed = input.formato === 'meshopt-1';
  if (compressed) await decoder.ready;
  const result = compressed ? ricostruisci(data) : trasposto(data);
  return { ...result, catalog, livelli };
}
