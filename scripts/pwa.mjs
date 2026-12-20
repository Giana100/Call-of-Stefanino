import sharp from 'sharp';
import { writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
export async function preparaPWA(html) {
  const logo = readFileSync('src/avvio/emblema.svg');
  const misure = [180, 192, 512];
  for (const px of misure)
    await sharp(logo, { density: 168 }).resize(px, px).png().toFile(`dist/luco-${px}.png`);
  const manifest = {
    id: '/',
    start_url: '/',
    scope: '/',
    lang: 'it',
    name: 'Call of Stefanino',
    short_name: 'Stefanino',
    description: 'Esplora Luco di Mugello e resisti fino all’alba. Da solo o in squadra con gli amici.',
    background_color: '#111814',
    theme_color: '#151a1c',
    display: 'standalone',
    categories: ['games'],
    icons: misure
      .slice(1)
      .flatMap((px) =>
        ['any', 'maskable'].map((purpose) => ({
          src: `/luco-${px}.png`,
          sizes: `${px}x${px}`,
          type: 'image/png',
          purpose,
        })),
      ),
  };
  writeFileSync('dist/luco.webmanifest', JSON.stringify(manifest));
  const head =
    '<link rel="manifest" href="/luco.webmanifest"><link rel="apple-touch-icon" href="/luco-180.png"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="Stefanino"><link rel="icon" href="/luco-192.png">';
  const page = html.replace('<link rel="icon" href="data:,">', head);
  const statici = [
    '/luco.webmanifest',
    ...misure.map((px) => `/luco-${px}.png`),
    ...[...page.matchAll(/"(\/client\/[a-f0-9]{64}\.(?:js|css))"/g)].map((q) => q[1]),
  ];
  const versione = createHash('sha256')
    .update(page)
    .update(logo)
    .update(JSON.stringify(manifest))
    .digest('hex')
    .slice(0, 24);
  const sw = readFileSync('src/avvio/servizio.js', 'utf8')
    .replace('__LUCO_SHELL__', versione)
    .replace('/*STATICI*/', JSON.stringify(statici).slice(1, -1));
  writeFileSync('dist/luco-sw.js', sw);
  return page;
}
