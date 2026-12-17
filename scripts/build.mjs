import './fisica.mjs';
import { archivio } from './archivio.mjs';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs';
const { outputFiles } = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  define: { __LUCO_LAB__: String(process.argv.includes('--lab')) },
  write: false,
  minify: true,
  target: 'es2021',
  legalComments: 'none',
});
const fonts = [
  ['barlow-condensed', '800'],
  ['barlow-condensed', '600'],
  ['barlow', '600'],
  ['ibm-plex-mono', '500'],
];
const txt = (file) => read(file, 'utf8'),
  base = (file) => read(file).toString('base64');
const license = ['barlow-condensed', 'barlow', 'ibm-plex-mono']
  .map((f) => txt('node_modules/@fontsource/' + f + '/LICENSE'))
  .join('\n');
const css =
  fonts
    .map(
      ([f, w]) =>
        '@font-face{font-family:' +
        f +
        ';src:url(data:font/woff2;base64,' +
        base('node_modules/@fontsource/' + f + '/files/' + f + '-latin-' + w + '-normal.woff2') +
        ');font-weight:' +
        w +
        ';font-display:swap}',
    )
    .join('\n') +
  txt('src/style.css') +
  txt('src/tramonto.css') +
  txt('src/avvio/attesa.css').replace(
    'PANORAMA',
    () => 'data:image/webp;base64,' + base('assets/panorama.webp'),
  ) +
  txt('src/vetrina.css') +
  txt('src/geodebug.css') +
  txt('src/survival.css') +
  txt('src/moto/studio.css') +
  txt('src/online/cooperativa.css') +
  txt('src/online/sala.css') +
  txt('src/online/squadra.css') +
  txt('src/online/radio.css') +
  txt('src/online/voce.css') +
  (process.argv.includes('--lab') ? txt('src/online/controllo.css') : '');
const code =
  '/*\n' +
  txt('assets/crediti.txt') +
  '\n' +
  txt('THREE-LICENSE.txt') +
  '\nmeshoptimizer\n' +
  txt('node_modules/meshoptimizer/LICENSE.md') +
  '\nfflate\n' +
  txt('FFLATE-LICENSE.txt') +
  '\n' +
  license +
  '\n*/\n' +
  outputFiles[0].text.replaceAll('</script', '<\\/script');
const decodeWorker = await build({
  entryPoints: ['src/avvio/worker.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2021',
  legalComments: 'none',
});
const page = txt('src/shell.html')
  .replace(
    '>DECODER<',
    () => '>' + decodeWorker.outputFiles[0].text.replaceAll('</script', '<\\/script') + '<',
  )
  .replace('/*CSS*/', () => css)
  .replace('/*CODE*/', () => code);
const chunks = JSON.parse(txt('src/settori.json'));
const table = {};
mkdirSync('dist/settori', { recursive: true });
for (const [k, chunk] of Object.entries(chunks)) {
  const data = JSON.stringify(chunk),
    hash = createHash('sha256').update(data).digest('hex').slice(0, 24);
  table[k] = hash;
  write('dist/settori/' + hash + '.json', data);
}
write('dist/settori-index.json', JSON.stringify(table));
const lab = process.argv.includes('--lab');
const release = !lab && !process.argv.includes('--fast');
const { online, standalone } = archivio(page, release);
write(lab ? 'dist/laboratorio.html' : 'index.html', online);
if (release) write('dist/Call_of_Stefanino.html', standalone);
