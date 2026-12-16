import { build } from 'esbuild';
import { readFileSync as read, writeFileSync as save } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
const dir = process.argv[2];
const files = ['Luco_HD.glb', 'nav.bin', 'mappa.png'].map((f) => read(dir + '/' + f));
// Shuffle attribute bytes and use deltas for index streams before gzip.
const glb = files[0],
  size = glb.readUInt32LE(12);
const { accessors, bufferViews } = JSON.parse(glb.toString('utf8', 20, 20 + size));
for (const a of accessors) {
  const b = bufferViews[a.bufferView],
    stride = b.byteLength / a.count,
    off = 28 + size + (b.byteOffset || 0);
  if (a.byteOffset || b.byteStride || !Number.isInteger(stride))
    throw new Error('Occorre un buffer distinto per ogni attributo, come nel GLB incluso.');
  const orig = Buffer.from(glb.subarray(off, off + b.byteLength));
  for (let byte = 0; byte < stride; byte++) {
    let prev = 0;
    for (let i = 0; i < a.count; i++) {
      const val = orig[i * stride + byte];
      glb[off + byte * a.count + i] = a.type === 'SCALAR' ? (val - prev) & 255 : val;
      prev = val;
    }
  }
}
const head = Buffer.alloc(12);
files.forEach((file, i) => head.writeUInt32LE(file.length, 4 * i));
save('assets/luco.bin', gzipSync(Buffer.concat([head, ...files]), { level: 9 }));
