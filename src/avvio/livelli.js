import { MeshoptDecoder as decoder } from 'meshoptimizer/decoder';

export function firmaIndici(idx) {
  let h = 0x811c9dc5;
  for (let i = 0; i < idx.length; i++) h = Math.imul(h ^ idx[i], 0x01000193);
  return h >>> 0;
}

export async function leggiLivelli(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  const buffer = await new Response(stream).arrayBuffer();
  await decoder.ready;
  const view = new DataView(buffer);
  if (view.getUint32(0) !== 0x4c4f4431) throw Error('Indice dei livelli non valido');
  const length = view.getUint32(4, true);
  const table = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, length)));
  let cursor = 8 + length;
  function chunk(n) {
    const part = new Uint8Array(buffer, cursor, n);
    cursor += n;
    return part;
  }
  const result = new Map();
  for (const [name, firma, n, tri, groups, lengths] of table) {
    const labels = new Uint16Array(chunk(2 * tri).slice().buffer);
    const lods = [];
    for (const length of lengths) {
      const counts = new Uint32Array(chunk(4 * groups).slice().buffer);
      const total = counts.reduce((a, b) => a + b, 0);
      if (total > tri * 3 || total % 3) throw Error('Livello irregolare');
      const indices = n <= 65535 ? new Uint16Array(total) : new Uint32Array(total);
      const data = chunk(length);
      if (total)
        decoder.decodeIndexSequence(new Uint8Array(indices.buffer), total, indices.BYTES_PER_ELEMENT, data);
      lods.push({ counts, indices });
    }
    result.set(name, { labels, groups, n, firma, lods });
  }
  if (cursor !== buffer.byteLength) throw Error('Gerarchia incompleta');
  return result;
}
