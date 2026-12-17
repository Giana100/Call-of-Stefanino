// Conversione offline di mappe PBR CC0. Non accede alla rete.
// npm run materiali -- ../work/v13/fonti [pietra coppi ...]
import sharp from 'sharp';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { FloatType } from 'three';
import { campagna } from './campagna.mjs';
import { readFileSync as read, writeFileSync as write, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
const root = process.argv[2],
  only = process.argv.slice(3);
if (!root) throw Error('Indica la directory dei materiali di partenza');
const target = 'assets/superfici/';
mkdirSync(target, { recursive: true });
sharp.concurrency(2);
sharp.cache({ memory: 32, files: 6, items: 4 });
const bin = './node_modules/@gpu-tex-enc/basis/bin/' + process.platform + '-' + process.arch + '/basisu';
const dir = mkdtempSync(join(tmpdir(), 'luco-texture-'));
const names = {
  pietra: ['stone_wall', 2048],
  coppi: ['clay_roof_tiles', 2048],
  calce: ['plastered_wall', 2048],
  asfalto: ['road_damaged_clean', 2048],
  porfido: ['pavimento', 1024],
  macchie: ['worn_cracked_plaster', 1024],
  cemento: ['concrete_wall_008', 1024],
  lamiera: ['rusty_painted_metal', 1024],
  legno: ['legno', 1024],
  maglia: ['cotton_jersey', 1024],
  terra: ['park_dirt', 1024],
  prato: ['grass_path_2', 1024],
  corteccia: ['jolcham_oak_bark_01', 1024],
  crepe: ['asphalt', 1024],
  usura: ['worn_asphalt', 1024],
};
const other = {
  pavimento: [
    'PavingStones019_2K-JPG_',
    'Color.jpg',
    'NormalGL.jpg',
    'Displacement.jpg',
    'AmbientOcclusion.jpg',
    'Roughness.jpg',
  ],
  legno: ['Wood08_2K_', 'BaseColor.png', 'Normal.png', 'Height.png', '', 'Roughness.png'],
  asphalt: [
    'ground_0003_',
    'color_2k.jpg',
    'normal_opengl_2k.png',
    'height_2k.png',
    'ao_2k.jpg',
    'roughness_2k.jpg',
  ],
};
async function encode(image, opt) {
  const src = join(dir, 'source.png'),
    dest = join(dir, 'out.ktx2');
  await image.png().toFile(src);
  execFileSync(
    bin,
    [
      '-ktx2',
      '-mipmap',
      '-no_multithreading',
      '-comp_level',
      '1',
      ...opt,
      '-file',
      src,
      '-output_file',
      dest,
    ],
    { timeout: 120000, encoding: 'utf8' },
  );
  const blob = read(dest);
  if (blob.readUInt32LE(0) !== 0x58544bab || blob.readUInt32LE(40) < 10) throw Error('Mip incompleti');
  return blob;
}

async function superficie(id, source, size) {
  const [prefix, c, n, h, a, r] = other[source] || [
    source + '_',
    'diff_2k.jpg',
    'nor_gl_2k.jpg',
    'disp_2k.jpg',
    'arm_2k.jpg',
  ];
  const image = (s, w) =>
    sharp(join(root, source, prefix + s))
      .resize(w, w)
      .removeAlpha()
      .toColourspace('srgb');
  const color = image(c, size);
  const preview = await color.clone().resize(1, 1).raw().toBuffer();
  const albedo = await encode(color, ['-q', '185', '-no_alpha']);
  // Gli assi della normale sono codificati separatamente (R e A). Si
  // ricostruisce Z nello shader dopo il campionamento dei due canali.
  const w = Math.min(1024, size);
  const xy = await image(n, w).raw().toBuffer();
  const vector = Buffer.allocUnsafe(w * w * 4);
  for (let i = 0; i < w * w; i++) {
    vector[i * 4] = vector[i * 4 + 1] = vector[i * 4 + 2] = xy[i * 3];
    vector[i * 4 + 3] = xy[i * 3 + 1];
  }
  const normal = await encode(sharp(vector, { raw: { width: w, height: w, channels: 4 } }), [
    '-q',
    '168',
    '-linear',
    '-force_alpha',
  ]);
  const width = 512;
  const arm = a ? await image(a, width).raw().toBuffer() : null;
  const rough = r ? await image(r, width).raw().toBuffer() : null;
  const depth = await image(h, width).raw().toBuffer();
  const mask = Buffer.allocUnsafe(width * width * 4);
  for (let i = 0; i < width * width; i++) {
    mask[i * 4] = arm ? arm[i * 3] : 255;
    mask[i * 4 + 1] = rough ? rough[i * 3] : arm[i * 3 + 1];
    mask[i * 4 + 2] = r ? 0 : arm[i * 3 + 2];
    mask[i * 4 + 3] = depth[i * 3];
  }
  const surface = await encode(sharp(mask, { raw: { width, height: width, channels: 4 } }), [
    '-q',
    '162',
    '-linear',
    '-force_alpha',
  ]);
  const header = Buffer.alloc(20);
  header.write('PBR1');
  preview.copy(header, 4);
  [albedo, normal, surface].forEach((b, i) => header.writeUInt32LE(b.length, 8 + i * 4));
  const file = Buffer.concat([header, albedo, normal, surface]);
  write(target + id + '.bin', file);
  console.log(id, size, albedo.length, normal.length, surface.length, file.length, preview.toString('hex'));
}

// Media in luce lineare per la sonda speculare. Conserva l'intervallo HDR.
function panoramica() {
  const bytes = read(join(root, 'rural_landscape_1k.hdr'));
  const { data, width, height } = new HDRLoader()
    .setDataType(FloatType)
    .parse(Uint8Array.from(bytes).buffer);
  const raw = campagna({ data, width, height });
  write(target + 'campagna.f16.gz', gzipSync(raw, { level: 9 }));
}
try {
  panoramica();
  write(
    target + 'basis.wasm.gz',
    gzipSync(read('node_modules/three/examples/jsm/libs/basis/basis_transcoder.wasm'), { level: 9 }),
  );
  for (const [id, [source, size]] of Object.entries(names))
    if (!only.length || only.includes(id)) await superficie(id, source, size);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
