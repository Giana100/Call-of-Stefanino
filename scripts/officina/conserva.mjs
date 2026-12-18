import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import assert from 'node:assert/strict';
const dir = process.argv[2];
const input = readdirSync(dir)
  .filter((f) => /^[03]_\d+\.ao$/.test(f))
  .sort();
assert.equal(input.length, 168);
const output = gzipSync(
  Buffer.concat([Buffer.from('AOD1'), ...input.map((f) => readFileSync(join(dir, f)))]),
  { level: 9 },
);
writeFileSync('assets/contatti.bin', output);
console.log(input.length, 'sculture', output.byteLength, 'byte');
