// Pagina autonoma generata con i dati e le geometrie correnti, senza servizi di rete.
import fs from 'node:fs';
import { join, resolve } from 'node:path';
import { buildSync } from 'esbuild';
import { LISTINO } from '../../../src/dispensa/Ricette.js';
import { prepara } from '../../../src/dispensa/Stampi.js';
const base = import.meta.dirname;
const image = resolve(process.argv[2] || 'dist/Dispensa/schede');
const out = resolve(process.argv[3] || 'dist/Dispensa');
fs.mkdirSync(out, { recursive: true });
const read = (f) => fs.readFileSync(join(base, f), 'utf8');
const data = (f) => fs.readFileSync(f).toString('base64');
const font = (name, n) =>
  '@font-face{font-family:' +
  name +
  ';font-weight:' +
  n +
  ';font-style:normal;src:url(data:font/woff2;base64,' +
  data(resolve('node_modules', '@fontsource', name, 'files', name + '-latin-' + n + '-normal.woff2')) +
  ') format("woff2")}';
const fonts = [500, 600]
  .map((i) => font('barlow', i))
  .concat(
    [700, 800, 900].map((i) => font('barlow-condensed', i)),
    [500, 600, 700].map((i) => font('ibm-plex-mono', i)),
  )
  .join('\n');
const cover = LISTINO.map((w) => 'data:image/webp;base64,' + data(join(image, w.number + '.webp')));
const geometry = LISTINO.map((w) =>
  [0, 1, 2].map((lod) => prepara(w, lod).parts.reduce((n, p) => n + (p ? p.idx.length / 3 : 0), 0)),
);
const js = buildSync({
  entryPoints: [join(base, 'catalogo.js')],
  bundle: true,
  minify: true,
  charset: 'utf8',
  write: false,
  legalComments: 'inline',
}).outputFiles[0].text;
const credits=['three','@fontsource/barlow','@fontsource/barlow-condensed','@fontsource/ibm-plex-mono'].map(lib=>lib+'\n'+fs.readFileSync(join('node_modules',lib,'LICENSE'),'utf8')).join('\n\n');
const html = read('catalogo.html').replace('</body>',()=>'<template id="licenze"><pre>'+credits.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre></template></body>')
  .replace('/*CSS*/', () => read('catalogo.css'))
  .replace('/*FONT*/', () => fonts)
  .replace('/*JS*/', () =>
    (
      'const ANTEPRIME=' +
      JSON.stringify(cover) +
      ',TRIANGOLI=' +
      JSON.stringify(geometry) +
      ';\n' +
      js
    ).replace(/<\/script/gi, '<\\/script'),
  );
fs.writeFileSync(join(out, 'Dispensa.html'), html);
console.log('Prodotti', cover.length, '•', Buffer.byteLength(html), 'byte');
