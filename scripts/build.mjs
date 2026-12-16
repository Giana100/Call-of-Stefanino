import { build } from 'esbuild';
import { readFileSync as read, writeFileSync as write, mkdirSync } from 'node:fs';
const { outputFiles } = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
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
    .join('\n') + txt('src/style.css');
const code =
  '/*\n' +
  txt('THREE-LICENSE.txt') +
  '\n' +
  license +
  '\n*/\n' +
  outputFiles[0].text.replaceAll('</script', '<\\/script');
const page = txt('src/shell.html')
  .replace('/*CSS*/', () => css)
  .replace('/*CODE*/', () => code);
write('index.html', page.replace('>DATA<', '><'));
if (!process.argv.includes('--fast')) {
  mkdirSync('dist', { recursive: true });
  const offline = page
    .replace('>DATA<', () => '>' + base('assets/luco.bin') + '<')
    .replace('assets/valeri.jpg', () => 'data:image/jpeg;base64,' + base('assets/valeri.jpg'));
  write('dist/Call_of_Stefanino.html', offline);
}
