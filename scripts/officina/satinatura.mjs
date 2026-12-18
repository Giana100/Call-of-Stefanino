// Uso: node scripts/officina/satinatura.mjs <fonti_CC0> [anteprime]
// Tre quadranti con fotografie PBR, quarto con il rilievo di lievitazione.
// Strati equivalenti al contratto PBR1. I bordi sono estesi di 6 campioni.
import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { alea } from '../../src/dispensa/Filiera.js';
import { createHash } from 'node:crypto';
const [src, preview] = process.argv.slice(2);
if (!src) throw Error('Specificare le fonti');
const P = 512,
  N = 2 * P,
  B = 6,
  reg = P - 2 * B;
const sorgenti = ['fine_grained_wood', 'oak_veneer_02', 'galvanized_sheet_metal'];
const planes = [Buffer.alloc(N * N * 3), Buffer.alloc(N * N * 4), Buffer.alloc(N * N * 4)];
const lettera = (v) => Math.max(0, Math.min(255, Math.round(v)));
function pixel(i, r, g, b, nx, ny, occ, rough, met, h) {
  planes[0].set([r, g, b].map(lettera), i * 3);
  planes[1].set([nx, nx, nx, ny].map(lettera), i * 4);
  planes[2].set([occ, rough, met, h].map(lettera), i * 4);
}
const indirizzo = (t, x, y) => x + (t % 2) * P + (y + (t >> 1) * P) * N;
const bordo = (x) => (x - B + reg) % reg;
for (const [t, f] of sorgenti.entries()) {
  const files = JSON.parse(readFileSync(join(src, f + '.json')));
  const [d, n, a] = await Promise.all(
    ['Diffuse', 'nor_gl', 'arm'].map(async (k) => {
      const path = join(src, f + '_' + k + '.jpg'),
        buf = readFileSync(path);
      if (files[k]['1k'].jpg.md5 !== createHash('md5').update(buf).digest('hex')) throw Error(path);
      return sharp(buf).resize(reg, reg).removeAlpha().toColourspace('srgb').raw().toBuffer();
    }),
  );
  for (let y = 0; y < P; y++)
    for (let x = 0; x < P; x++) {
      const i = 3 * (bordo(x) + reg * bordo(y));
      pixel(
        indirizzo(t, x, y),
        d[i],
        d[i + 1],
        d[i + 2],
        n[i],
        n[i + 1],
        a[i],
        a[i + 1],
        a[i + 2],
        0.24 * d[i] + 0.63 * d[i + 1] + 0.13 * d[i + 2],
      );
    }
}
const rng = alea(835),
  L = reg * reg,
  H = new Float32Array(L),
  hash = (x, y) => ((x + reg) % reg) + ((y + reg) % reg) * reg;
for (let i = 0; i < L; i++) H[i] = 0.69 + 0.058 * (rng() - 0.5);
for (const [n, rmax, prof] of [
  [87, 11, 0.58],
  [700, 5, 0.36],
  [2300, 2, 0.215],
  [3300, 1.68, 0.116],
]) {
  for (let i = 0; i < n; i++) {
    const X = rng() * reg,
      Y = rng() * reg,
      a = rng() * 6.28,
      k = 0.37 + rng() * 0.62,
      r = 1 + rmax * rng() ** 1.75,
      profondita = prof * (0.55 + rng() * 0.45);
    const c = Math.cos(a),
      s = Math.sin(a);
    for (let y = Math.floor(Y - r * 1.3); y < Y + r * 1.3; y++)
      for (let x = Math.floor(X - r * 1.3); x < X + r * 1.3; x++) {
        const u = (x - X) * c - (y - Y) * s,
          v = ((x - X) * s + (y - Y) * c) / k;
        const f =
          (Math.hypot(u, v) / r) * (1 + 0.12 * Math.sin(Math.atan2(v, u) * 3 + i) + 0.15 * (rng() - 0.5));
        if (f < 1.22)
          H[hash(x, y)] +=
            (f > 0.88 ? 0.134 * Math.sin(((f - 0.88) * Math.PI) / 0.34) : -(1 - f * f)) * profondita;
      }
  }
}
for (let y = 0; y < P; y++)
  for (let x = 0; x < P; x++) {
    const u = bordo(x),
      v = bordo(y),
      h = H[hash(u, v)];
    const nx = H[hash(u - 1, v)] - H[hash(u + 1, v)],
      ny = H[hash(u, v + 1)] - H[hash(u, v - 1)];
    pixel(
      indirizzo(3, x, y),
      138 + 147 * h,
      79 + 154 * h,
      37 + 136 * h,
      128 + 240 * nx,
      128 + 240 * ny,
      95 + 219 * h,
      235 - 84 * h,
      0,
      h * 255,
    );
  }
const dir = mkdtempSync(join(tmpdir(), 'dispensa-'));
const bin = './node_modules/@gpu-tex-enc/basis/bin/' + process.platform + '-' + process.arch + '/basisu';
try {
  const head = Buffer.alloc(20);
  head.write('PBR1');
  head.set([161, 128, 97], 4);
  const parts = [head];
  if (preview) mkdirSync(preview, { recursive: true });
  for (const [i, data] of planes.entries()) {
    const p = join(dir, 'input.png'),
      d = join(dir, 'out.ktx2');
    await sharp(data, { raw: { width: N, height: N, channels: i ? 4 : 3 } })
      .png()
      .toFile(p);
    if (preview) writeFileSync(join(preview, ['map', 'normal', 'mask'][i] + '.png'), readFileSync(p));
    execFileSync(
      bin,
      [
        '-ktx2',
        '-mipmap',
        '-no_multithreading',
        '-comp_level',
        '1',
        '-q',
        '184',
        ...(i ? ['-linear', '-force_alpha'] : ['-no_alpha']),
        '-file',
        p,
        '-output_file',
        d,
      ],
      { timeout: 150000, stdio: 'pipe' },
    );
    const blob = readFileSync(d);
    if (blob.readUInt32LE(0) !== 0x58544bab || blob.readUInt32LE(40) < 10) throw Error('Mip incompleti');
    head.writeUInt32LE(blob.length, 8 + i * 4);
    parts.push(blob);
  }
  const out = Buffer.concat(parts);
  writeFileSync('assets/superfici/dispensa.bin', out);
  console.log(out.length, 'byte');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
