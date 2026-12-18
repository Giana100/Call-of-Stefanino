// Esegui con Node 24 dalla cartella principale del progetto.
const { resolve, join } = require('node:path');
const { openSync, closeSync, writeSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { createRequire } = require('node:module');
const req = createRequire(resolve('package.json'));
const { buildSync } = req('esbuild');
const { M } = req('./src/dispensa/Impasto.js');
const { LISTINO, VARIANTI } = req('./src/dispensa/Ricette.js');
const { prepara } = req('./src/dispensa/Stampi.js');
const { installaContatti, contatti } = req('./src/dispensa/Occlusione.js');
const lod = Number(process.env.PROFILO || 0);
const ombre = !process.env.SENZA_CONTATTI && !process.env.STAMPO_GREZZO && (lod === 0 || lod === 3);
if (ombre) {
  const ao = require('node:zlib').gunzipSync(readFileSync('assets/contatti.bin'));
  installaContatti(ao.buffer.slice(ao.byteOffset, ao.byteOffset + ao.byteLength));
}
const out = resolve(process.argv[2] || 'dist/Dispensa/Dati');
const { chromium } = process.env.SENZA_INCHIOSTRO
  ? {}
  : process.env.LUCO_PLAYWRIGHT
    ? require(resolve(process.env.LUCO_PLAYWRIGHT))
    : req('playwright');
const dir = join(out, 'etichette');
mkdirSync(dir, { recursive: true });
const fd = openSync(join(out, 'geometrie.bin'), 'w');
let offset = 0,
  total = 0;
function part(b, i, id) {
  if (!b) return null;
  const info = { pivot: b.pivot, padre: b.padre, i, dosi: b.dosi };
  for (const name of ['pos', 'n', 'col', 'uv', 'idx']) {
    const a = name === 'uv' && ombre ? contatti(id, lod, i, b) || b[name] : b[name];
    info[name] = [offset, a.length, a.BYTES_PER_ELEMENT];
    offset += writeSync(fd, a);
  }
  total += b.idx.length / 3;
  return info;
}
const filtro = process.env.NUMERI?.split(',').map(Number);
const modelli = LISTINO.filter((w) => !filtro || filtro.includes(w.number)).map((w) => {
  const { parts, end, grip } = prepara(
    w,
    Number(process.env.PROFILO || 0),
    true,
    !!process.env.STAMPO_GREZZO,
  );
  return {
    id: w.id,
    numero: w.number,
    nome: w.name,
    chiave: w.key,
    famiglia: w.family,
    autore: w.gruppo?.autore,
    descrizione: w.description,
    end,
    grip,
    parti: parts.map((b, i) => part(b, i, w.id)).filter(Boolean),
  };
});
closeSync(fd);
writeFileSync(
  join(out, 'matrici.json'),
  JSON.stringify({ modelli, total, profilo: lod, ombre, M, lacca: VARIANTI[0].slice(1) }),
);
console.log(modelli.length, offset, total);
if (process.env.SENZA_INCHIOSTRO) process.exit(0);
const js = buildSync({
  stdin: {
    contents: `import {disegna} from './src/dispensa/Etichetta.js';
import {LISTINO} from './src/dispensa/Ricette.js';
const perNumero = new Map(LISTINO.map(w=>[w.number,w]));
window.stampa=i=>disegna(perNumero.get(i),0,1024).toDataURL('image/png');`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  minify: true,
  write: false,
});
(async () => {
  const app = await chromium.launch({
    channel: process.env.LUCO_CHROME || 'chrome',
    headless: true,
    args: ['--disable-gpu'],
  });
  try {
    const p = await app.newPage();
    await p.setContent(
      '<!doctype html><html lang="it"><meta charset="utf-8"><title>Tipografia di Luco</title></html>',
    );
    for (const name of ['barlow-condensed', 'ibm-plex-mono']) {
      const path = resolve('node_modules', '@fontsource', name, 'files', name + '-latin-700-normal.woff2');
      await p.evaluate(
        async ([name, data]) => {
          const f = new FontFace(name, 'url(data:font/woff2;base64,' + data + ')', { weight: '700' });
          document.fonts.add(await f.load());
          await document.fonts.ready;
        },
        [name, readFileSync(path).toString('base64')],
      );
    }
    await p.addScriptTag({ content: js.outputFiles[0].text });
    for (const { numero, nome } of modelli) {
      const data = await p.evaluate((i) => stampa(i), numero);
      writeFileSync(join(dir, numero + '.png'), Buffer.from(data.split(',')[1], 'base64'));
      if (numero % 10 === 0) console.log(numero, nome);
    }
  } finally {
    await app.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
