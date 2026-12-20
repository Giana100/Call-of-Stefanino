// Un archivio verificabile per la rete e per l'HTML autonomo.
// I singoli blocchi hanno URL immutabili. Il manifesto fa parte dell'HTML rivalidato.
import { atlanti, ritagliaKTX, combinaBasi, estensione } from './taglie.mjs';
import { geometria } from './geometria.mjs';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

export const impronta = (bytes) => createHash('sha256').update(bytes).digest('hex');
export const blocco = 1024 * 1024;
function scheda(name, format, bytes, url) {
  const parts = [];
  for (let i = 0; i < bytes.length; i += blocco) parts.push(impronta(bytes.subarray(i, i + blocco)));
  return { name, format, size: bytes.length, parts, url };
}

export async function archivio(html, offline, files = []) {
  const directory = 'dist/risorse';
  mkdirSync(directory, { recursive: true });
  const indice = new Set(),
    web = [],
    statico = [],
    dati = [];
  const sorgenti = [
    { name: 'mappa', format: 'trasposto', url: 'assets/luco.bin', pack: geometria },
    {
      name: 'settori',
      format: 'json',
      url: 'src/settori.json',
      pack: (data) => ({ bytes: gzipSync(data, { level: 9 }), format: 'json.gz' }),
    },
    ...files,
  ];
  const ridotti = { 512: [], 1024: [], 2048: [] };
  const basi = new Map();
  function registra(nome, formato, bytes, taglia = 0) {
    const item = scheda(nome, formato, bytes);
    if (taglia) ridotti[taglia].push(item);
    else {
      web.push(item);
      if (offline) dati.push(bytes.toString('base64'));
    }
    for (const [i, hash] of item.parts.entries()) {
      if (indice.has(hash)) continue;
      writeFileSync(directory + '/' + hash + '.bin', bytes.subarray(i * blocco, (i + 1) * blocco));
      indice.add(hash);
    }
  }
  let immagini;
  for (const { name, format, url, pack } of sorgenti) {
    const original = readFileSync(url);
    const result = pack ? pack(original) : { bytes: original, format };
    if (!name.startsWith('pbr/')) registra(name, result.format, result.bytes);
    statico.push(scheda(name, format, original, url));
    if (result.immagini) immagini = result;
    if (name.startsWith('pbr/')) {
      const base = ritagliaKTX(result.bytes, 128);
      basi.set(name, base);
      registra(name, 'ktx2-a1', estensione(base, result.bytes));
      for (const px of [512, 1024]) {
        const mini = ritagliaKTX(result.bytes, px);
        if (mini.length < result.bytes.length) registra(name, 'ktx2-a1', estensione(base, mini), px);
      }
    }
  }
  registra('mip', 'ktx2-b1', combinaBasi(basi));
  registra('atlante', 'tla1', immagini.atlante);
  for (const { lato, bytes } of await atlanti(immagini.immagini)) registra('atlante', 'tla1', bytes, lato);
  const version = impronta(JSON.stringify({ web, ridotti }));
  const comune = { version, block: blocco, web };
  writeFileSync('dist/risorse.json', JSON.stringify({ version, keys: [...indice] }));
  const set = (page, data, payload) =>
    page
      .replace('>MANIFESTO<', () => '>' + JSON.stringify(data) + '<')
      .replace('>ARCHIVIO<', () => '>' + payload + '<');
  const online = set(html.replace('<head>', '<head><base href="/">'), { ...comune, statico, ridotti }, '');
  return { online, standalone: offline ? set(html, comune, JSON.stringify(dati)) : null };
}
