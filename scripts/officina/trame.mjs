// Converte i quattro quadranti GPU in mappe ripetibili per Cycles e glTF.
// Ricompone la normale tangente dal canale rosso e dall'alfa, anche sul poro.
import sharp from 'sharp';
import { join } from 'node:path';
import { mkdir } from 'node:fs/promises';
const [root, out] = process.argv.slice(2);
const dir = join(out, 'trame');
await mkdir(dir, { recursive: true });
for (const [id, name] of ['frassino', 'rovere', 'acciaio', 'mollica'].entries()) {
  const lato = 500;
  const area = { left: (id % 2) * 512 + 6, top: Math.floor(id / 2) * 512 + 6, width: lato, height: lato };
  const a = await sharp(join(root, 'map.png')).extract(area).removeAlpha().raw().toBuffer();
  const n = await sharp(join(root, 'normal.png')).extract(area).raw().toBuffer();
  const m = await sharp(join(root, 'mask.png')).extract(area).raw().toBuffer();
  const map = Buffer.alloc(lato * lato * 3),
    norm = Buffer.alloc(map.length),
    arm = Buffer.alloc(map.length);
  for (let i = 0; i < lato * lato; i++) {
    const s = [0.69, 0.69, 0.17, 0.48][id],
      dx = n[4 * i] / 127.5 - 1,
      dy = n[4 * i + 3] / 127.5 - 1;
    norm.set(
      [
        127.5 + 127.5 * dx * s,
        127.5 + 127.5 * dy * s,
        127.5 * (1 + Math.sqrt(Math.max(0, 1 - s * s * (dx * dx + dy * dy)))),
      ].map(Math.round),
      3 * i,
    );
    const lum = m[4 * i + 3] / 255;
    for (let j = 0; j < 3; j++) {
      const c = a[i * 3 + j] / 255;
      const k =
        id < 2
          ? 0.86 * (0.35 + 1.15 * c) * (0.65 + 0.97 * lum)
          : id === 2
            ? 0.91 + 0.2 * c
            : 0.65 + 0.5 * lum;
      map[i * 3 + j] = Math.round(255 * Math.sqrt(Math.min(1, Math.max(0.06, k))));
    }
    const rug = m[4 * i + 1] / 255;
    arm.set(
      [Math.round(255 - 0.52 * (255 - m[4 * i])), Math.round(250 * (0.61 + 0.389 * rug)), 255],
      3 * i,
    );
  }
  for (const [k, b] of Object.entries({ map, norm, arm })) {
    await sharp(b, { raw: { width: lato, height: lato, channels: 3 } })
      .jpeg({ quality: k === 'norm' ? 94 : 89, chromaSubsampling: '4:4:4' })
      .toFile(join(dir, name + '-' + k + '.jpg'));
  }
}
