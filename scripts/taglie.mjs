import { read, write } from 'three/addons/libs/ktx-parse.module.js';
import sharp from 'sharp';
import { strict as assert } from 'node:assert';

// Rimuoviamo alla fonte le risoluzioni che il dispositivo non userà.
// La compressione ETC1S, il dizionario e i mip rimanenti sono originali.
export function ritagliaKTX(bytes, limite) {
  const parti = [Buffer.from(bytes.subarray(0, 20))];
  assert.equal(bytes.toString('ascii', 0, 4), 'PBR1');
  let off = 20;
  for (let c = 0; c < 3; c++) {
    const n = bytes.readUInt32LE(8 + c * 4),
      src = bytes.subarray(off, off + n);
    const k = read(src);
    let out = src;
    if (Math.max(k.pixelWidth, k.pixelHeight) > limite) {
      const taglio = Math.ceil(Math.log2(Math.max(k.pixelWidth, k.pixelHeight) / limite));
      assert(
        k.levelCount > taglio && k.faceCount === 1 && k.globalData?.imageDescs.length === k.levelCount,
      );
      k.pixelWidth >>= taglio;
      k.pixelHeight >>= taglio;
      k.levelCount -= taglio;
      k.levels = k.levels.slice(taglio);
      k.globalData.imageDescs = k.globalData.imageDescs.slice(taglio);
      out = Buffer.from(write(k, { keepWriter: true }));
      const check = read(out);
      assert.equal(check.levelCount, k.levelCount);
      assert(check.levels.every((l, i) => Buffer.from(l.levelData).equals(k.levels[i].levelData)));
    }
    parti[0].writeUInt32LE(out.length, 8 + c * 4);
    parti.push(out);
    off += n;
  }
  assert.equal(off, bytes.length);
  return Buffer.concat(parti);
}

export function archivioFoto(immagini) {
  const testa = Buffer.alloc(8 + 4 * immagini.length);
  testa.writeUInt32LE(0x31414c54);
  testa.writeUInt32LE(immagini.length, 4);
  immagini.forEach((x, i) => testa.writeUInt32LE(x.length, 8 + 4 * i));
  return Buffer.concat([testa, ...immagini]);
}

export async function atlanti(immagini) {
  const collezione = new Map([512, 1024, 2048].map((k) => [k, []]));
  for (const input of immagini) {
    const meta = await sharp(input).metadata();
    for (const [px, foto] of collezione) {
      let out = input;
      if (Math.max(meta.width, meta.height) > px) {
        const ridotta = sharp(input).resize(px, px, { fit: 'inside', withoutEnlargement: true });
        if (meta.format === 'jpeg') out = await ridotta.jpeg({ quality: 85, mozjpeg: true }).toBuffer();
        else if (meta.format === 'png') {
          out = await ridotta.png({ compressionLevel: 9 }).toBuffer();
          if (out.length > input.length)
            out = await ridotta
              .png({ compressionLevel: 9, palette: true, colours: 128, dither: 0 })
              .toBuffer();
          if (out.length > input.length)
            out = await ridotta
              .png({ compressionLevel: 9, palette: true, colours: 16, dither: 0 })
              .toBuffer();
          if (out.length > input.length)
            out = await sharp(input)
              .resize(px, px, { fit: 'inside', kernel: 'nearest' })
              .png({ compressionLevel: 9, palette: true, dither: 0 })
              .toBuffer();
        } else throw Error('Formato immagine inatteso');
        if (out.length > input.length)
          throw Error(
            'Immagine più grande del previsto ' + [meta.width, meta.height, px, input.length, out.length],
          );
      }
      foto.push(out);
    }
  }
  return [...collezione].map(([lato, foto]) => ({ lato, bytes: archivioFoto(foto) }));
}

import { basiPBR, unisciPBR } from '../src/avvio/Strati.js';
export function combinaBasi(basi) {
  const idx = Buffer.from(JSON.stringify([...basi].map(([k, b]) => [k, b.length])));
  const lung = Buffer.alloc(4);
  lung.writeUInt32LE(idx.length);
  const b = Buffer.concat([lung, idx, ...basi.values()]);
  for (const [k, r] of basiPBR(b)) assert(basi.get(k).equals(r));
  return b;
}
export function estensione(base, alto) {
  const testa = Buffer.alloc(44),
    parti = [testa];
  testa.writeUInt32LE(0x31434d50);
  testa.writeUInt32LE(alto.length, 4);
  let a = 20,
    b = 20,
    p = 0;
  for (let i = 0; i < 3; i++) {
    const endA = a + base.readUInt32LE(8 + 4 * i),
      endB = b + alto.readUInt32LE(8 + 4 * i);
    const low = read(base.subarray(a, endA)),
      hi = read(alto.subarray(b, endB));
    const x = low.globalData.endpointsData.byteOffset - base.byteOffset;
    const y = hi.globalData.endpointsData.byteOffset - alto.byteOffset;
    const riuso = endA - x;
    assert(base.subarray(x, endA).equals(alto.subarray(y, y + riuso)));
    testa.writeUInt32LE(y - p, 8 + 12 * i);
    testa.writeUInt32LE(x, 12 + 12 * i);
    testa.writeUInt32LE(riuso, 16 + 12 * i);
    parti.push(alto.subarray(p, y));
    p = y + riuso;
    a = endA;
    b = endB;
  }
  parti.push(alto.subarray(p));
  const risultato = Buffer.concat(parti);
  assert(alto.equals(unisciPBR(base, risultato)));
  return risultato;
}
