import './fisica.mjs';
import { chiavi } from './chiavi.mjs';
import { preparaPWA } from './pwa.mjs';
import { archivio } from './archivio.mjs';
import { createHash } from 'node:crypto';
import { build } from 'esbuild';
import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs';
const basis =
  read('node_modules/three/examples/jsm/libs/basis/basis_transcoder.js', 'utf8') +
  '\n' +
  read('src/avvio/basis.js', 'utf8');
const { outputFiles } = await build({
  entryPoints: ['src/main.js'],
  plugins: [chiavi],
  bundle: true,
  define: { __LUCO_BASIS__: JSON.stringify(basis), __LUCO_LAB__: String(process.argv.includes('--lab')) },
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
  txt('src/paese/paese.css') +
  txt('src/brigata/compagnia.css') +
  txt('src/geodebug.css') +
  txt('src/survival.css') +
  txt('src/moto/studio.css') +
  txt('src/online/cooperativa.css') +
  txt('src/online/sala.css') +
  txt('src/online/squadra.css') +
  txt('src/online/radio.css') +
  txt('src/online/voce.css') +
  txt('src/video/video.css') +
  txt('src/paese/banchi.css') +
  txt('src/paese/menu.css') +
  txt('src/dispensa/studio.css') +
  txt('src/boscaioli/album.css') +
  txt('src/boscaioli/compagnia.css') +
  txt('src/alba/fiera.css') +
  txt('src/alba/rapporto.css') +
  txt('src/tocco/comandi.css') +
  txt('src/tocco/editor.css') +
  txt('src/tocco/schermi.css') +
  txt('src/tocco/insieme.css') +
  (process.argv.includes('--lab') ? txt('src/online/controllo.css') : '');
const code =
  '/*\n' +
  txt('assets/crediti.txt') +
  '\n' +
  txt('THREE-LICENSE.txt') +
  '\nBasis Universal, Binomial LLC\n' +
  txt('assets/BASIS-LICENSE.txt') +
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
  .replace('VERSIONE_LUCO', JSON.parse(txt('package.json')).version)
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
const superfici = [
  'pietra',
  'coppi',
  'calce',
  'asfalto',
  'porfido',
  'macchie',
  'cemento',
  'lamiera',
  'legno',
  'maglia',
  'terra',
  'prato',
  'corteccia',
  'crepe',
  'usura',
  'dispensa',
];
const { online, standalone } = await archivio(page, release, [
  { name: 'livelli', format: 'lod1', url: 'assets/livelli.bin' },
  { name: 'vociBosco', format: 'ima1', url: 'assets/boscaioli/voci.bin' },
  { name: 'compagnia', format: 'lbc1.gz', url: 'assets/boscaioli/compagnia.bin' },
  { name: 'vicini', format: 'lbc1.gz', url: 'assets/boscaioli/vicini.bin' },
  { name: 'paese', format: 'ima1', url: 'assets/suono/paese.bin' },
  { name: 'battute', format: 'ima1', url: 'assets/suono/battute.bin' },
  { name: 'campioni', format: 'ima1', url: 'assets/suono/luco.bin' },
  { name: 'sonde', format: 'gi-rgba.gz', url: 'assets/sonde.bin' },
  { name: 'basis', format: 'wasm.gz', url: 'assets/superfici/basis.wasm.gz' },
  { name: 'contatti', format: 'aod1.gz', url: 'assets/contatti.bin' },
  { name: 'campagna', format: 'ggx16f.gz', url: 'assets/superfici/campagna.f16.gz' },
  ...superfici.map((name) => ({
    name: 'pbr/' + name,
    format: 'ktx2',
    url: 'assets/superfici/' + name + '.bin',
  })),
]);
write(lab ? 'dist/laboratorio.html' : 'index.html', online);
if (release) write('dist/Call_of_Stefanino.html', standalone);

// In rete separa i due file più grandi dall'indice rivalidato. Le versioni per
// file:// e hosting statico rimangono autonome, anche con il decoder locale.
mkdirSync('dist/client', { recursive: true });
function risorsa(ext, text) {
  const digest = createHash('sha256').update(text).digest();
  const name = digest.toString('hex') + '.' + ext;
  write('dist/client/' + name, text);
  return '"/client/' + name + '" integrity="sha256-' + digest.toString('base64') + '"';
}
const browser = online
  .replace('<style>' + css + '</style>', () => '<link rel="stylesheet" href=' + risorsa('css', css) + '>')
  .replace('<script>' + code + '</script>', () => '<script src=' + risorsa('js', code) + '></script>');
if (browser.includes('/*CODE*/') || browser.length >= online.length / 2)
  throw Error('Indice browser incompleto');
write(lab ? 'dist/client-lab.html' : 'dist/client.html', await preparaPWA(browser));
