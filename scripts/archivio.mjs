// Un archivio verificabile per la rete e per l'HTML autonomo.
// I singoli blocchi hanno URL immutabili. Il manifesto fa parte dell'HTML rivalidato.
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

export function archivio(html, offline, files = []) {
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
  for (const { name, format, url, pack } of sorgenti) {
    const original = readFileSync(url);
    const result = pack ? pack(original) : { bytes: original, format };
    const bytes = result.bytes;
    const item = scheda(name, result.format, bytes);
    web.push(item);
    statico.push(scheda(name, format, original, url));
    for (let i = 0; i < item.parts.length; i++) {
      const hash = item.parts[i];
      if (!indice.has(hash)) {
        const part = bytes.subarray(i * blocco, (i + 1) * blocco);
        writeFileSync(directory + '/' + hash + '.bin', part);
        indice.add(hash);
      }
    }
    if (offline) dati.push(bytes.toString('base64'));
  }
  const version = impronta(JSON.stringify(web));
  const comune = { version, block: blocco, web };
  writeFileSync('dist/risorse.json', JSON.stringify({ version, keys: [...indice] }));
  const set = (page, data, payload) =>
    page
      .replace('>MANIFESTO<', () => '>' + JSON.stringify(data) + '<')
      .replace('>ARCHIVIO<', () => '>' + payload + '<');
  const online = set(html.replace('<head>', '<head><base href="/">'), { ...comune, statico }, '');
  return { online, standalone: offline ? set(html, comune, JSON.stringify(dati)) : null };
}
