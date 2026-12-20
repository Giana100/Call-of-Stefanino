// La cartella con i riferimenti è di sola lettura. La build distribuisce solo
// le derivazioni Blender, i pesi e i ritratti renderizzati dai modelli.
import { readFileSync as leggi, writeFileSync as scrivi, mkdirSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { extname, join, basename, resolve, relative } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { MeshoptEncoder as enc } from 'meshoptimizer/encoder';
import { MeshoptDecoder as dec } from 'meshoptimizer/decoder';
const [archivio, riferimenti] = process.argv.slice(2);
if (!archivio)
  throw Error(
    'Indicare la cartella prodotta da atelier.py e, facoltativamente, i riferimenti da verificare.',
  );
const dir = join(archivio, 'grezzo');
const elenco = JSON.parse(leggi(join(dir, 'anagrafe.json')));
assert.equal(elenco.length, 21);
const id = new Set(elenco.map((x) => x.id));
assert.equal(id.size, 21);
if (riferimenti) await analizza(resolve(riferimenti));
const out = 'assets/boscaioli';
mkdirSync(out, { recursive: true });
await Promise.all([enc.ready, dec.ready]);
const quote = [];
for (const fine of [false, true]) {
  const schede = [],
    blocchi = [];
  let o = 0;
  function blocco(b) {
    const pos = [o, b.byteLength];
    o += b.byteLength;
    blocchi.push(b);
    return pos;
  }
  for (const { id, nome, ossa, azioni, size, oggetto } of elenco) {
    const r = fine ? { id } : { id, nome, ossa, azioni, size, oggetto };
    if (!fine)
      r.png = blocco(
        await sharp(join(archivio, 'ritratti', id + '.webp'))
          .resize(256)
          .webp({ quality: 84 })
          .toBuffer(),
      );
    assert(ossa.length < 64 && ossa.length > 16);
    for (const lod of fine ? [0] : [1, 2]) {
      const raw = leggi(join(dir, id + '.' + lod + '.bin'));
      const nv = raw.readUInt32LE(0),
        ni = raw.readUInt32LE(4);
      const v = raw.subarray(8, 8 + nv * 16),
        indices = raw.subarray(8 + nv * 16);
      assert.equal(ni * 2, indices.byteLength);
      for (let i = 0; i < nv; i++) {
        assert(v[i * 16 + 12] < ossa.length && v[i * 16 + 13] < ossa.length);
      }
      const ve = enc.encodeVertexBuffer(v, nv, 16);
      const ie = enc.encodeIndexBuffer(indices, ni, 2);
      const check = Buffer.alloc(v.length),
        checkI = Buffer.alloc(indices.length);
      dec.decodeVertexBuffer(check, nv, 16, ve);
      dec.decodeIndexBuffer(checkI, ni, 2, ie);
      assert(v.equals(check));
      for (let i = 0; i < ni; i += 3) {
        // L'encoder può scegliere un altro vertice di partenza ma mantiene il verso.
        let a = checkI.readUInt16LE(i * 2);
        let k = [0, 1, 2].find((k) => indices.readUInt16LE((i + k) * 2) === a);
        assert.notEqual(k, undefined);
        for (let q = 1; q <= 2; q++)
          assert.equal(indices.readUInt16LE((i + ((k + q) % 3)) * 2), checkI.readUInt16LE((i + q) * 2));
      }
      r[lod] = [nv, ni, ...blocco(ve), ...blocco(ie)];
      quote.push({ id, lod, nv, triangoli: ni / 3 });
    }
    schede.push(r);
  }
  const info = Buffer.from(JSON.stringify({ v: 1, schede })),
    h = Buffer.alloc(8);
  h.write('LBC1');
  h.writeUInt32LE(info.length, 4);
  const file = gzipSync(Buffer.concat([h, info, ...blocchi]), { level: 9 });
  const name = fine ? 'vicini' : 'compagnia';
  scrivi(join(out, name + '.bin'), file);
  console.log(name, file.length);
}
scrivi(join(archivio, 'livelli.json'), JSON.stringify(quote, null, 2));
async function analizza(root) {
  const dati = [];
  const canon = (s) =>
    s
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  async function scan(p) {
    for (const entry of readdirSync(p, { withFileTypes: true })) {
      const f = join(p, entry.name);
      if (entry.isSymbolicLink() || entry.name.startsWith('.')) continue;
      if (entry.isDirectory()) {
        await scan(f);
        continue;
      }
      const ext = extname(f).slice(1).toLowerCase(),
        bytes = leggi(f);
      const percorso = relative(root, f);
      const candidati = elenco.filter((c) => canon(percorso).includes(canon(c.nome)));
      const persona =
        candidati.length === 1
          ? candidati[0]
          : candidati.find((c) => c.id === (p === root ? 'simone' : 'atleta'));
      let tipo = 'altro',
        format = ext,
        width,
        height;
      if (['fbx', 'glb', 'gltf', 'blend', 'obj', 'dae', 'usdz', 'mtl'].includes(ext)) tipo = 'modello';
      else if (['bvh', 'anim', 'vmd', 'action'].includes(ext)) tipo = 'movimento';
      else if (['mp3', 'm4a', 'aac', 'ogg', 'opus', 'wav', 'flac'].includes(ext)) tipo = 'audio';
      else if (ext === 'txt') tipo = 'note';
      else {
        try {
          const meta = await sharp(bytes).metadata();
          format = meta.format === 'heif' && meta.compression === 'av1' ? 'avif' : meta.format;
          width = meta.width;
          height = meta.height;
          tipo = /rough|texture|diffuse|normal|albedo|metallic/i.test(basename(f)) ? 'texture' : 'immagine';
        } catch {}
      }
      dati.push({
        nome: (persona?.nome || tipo) + ' ' + String(dati.length + 1),
        format,
        tipo,
        id: persona?.id,
        width,
        height,
        hash: createHash('sha256').update(bytes).digest('hex'),
      });
    }
  }
  await scan(root);
  scrivi(join(archivio, 'inventario-locale.json'), JSON.stringify(dati, null, 2));
  const immagini = dati.filter((r) => r.tipo === 'immagine');
  for (const c of elenco)
    assert(
      immagini.some((i) => i.id === c.id),
      'Mancano riferimenti per ' + c.nome,
    );
  assert(
    immagini.every((r) => r.id),
    'Foto senza associazione, vedi inventario locale',
  );
  const altri = dati.filter((r) => !['immagine', 'note'].includes(r.tipo));
  if (altri.length)
    throw Error(
      'Nuove risorse oltre alle fotografie. Rivedere le associazioni e il rig prima di produrre la versione per il web. Vedi inventario locale.',
    );
  console.log('Riferimenti', immagini.length, 'soggetti', elenco.length);
}
