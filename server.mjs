// Distribuzione dell'applicazione compilata. Le richieste non risolvono mai percorsi dal client.
import { createServer } from 'node:http';
import { rete } from './net/Rete.js';
import { accesso } from './net/Accesso.js';
import { Partita } from './net/Partita.js';
import { spazio } from './net/Spazio.js';
import { readFileSync, createReadStream, openSync, closeSync, readSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync, brotliCompressSync, constants } from 'node:zlib';
import { PROTOCOLLO } from './src/online/Protocollo.js';
import { fileURLToPath } from 'node:url';
import { pipeline } from 'node:stream';
const site = accesso();
const local = process.env.LUCO_DEV === '1' && !site.production;
const assets = new Map();
const manifesto = JSON.parse(readFileSync(new URL('dist/risorse.json', import.meta.url), 'utf8'));
function register(url, file, type, compress = false, download = false) {
  const path = fileURLToPath(new URL(file, import.meta.url));
  if (!compress) {
    // Le risorse grandi vengono servite in streaming. Anche durante l'avvio
    // calcola il digest senza portare l'intero download o la mappa in RAM.
    const h = createHash('sha256'),
      buffer = Buffer.allocUnsafe(128 * 1024);
    const fd = openSync(path, 'r');
    let length = 0;
    try {
      for (;;) {
        const n = readSync(fd, buffer, 0, buffer.length, null);
        if (!n) break;
        h.update(buffer.subarray(0, n));
        length += n;
      }
    } finally {
      closeSync(fd);
    }
    assets.set(url, { path, type, etag: '"' + h.digest('hex') + '"', length, download });
    return;
  }
  const original = readFileSync(path);
  // Pubblica soltanto il catalogo configurato dal gestore. Il file offline non lo contiene.
  const inline =
    url === '/'
      ? Buffer.from(
          original
            .toString('utf8')
            .replace(
              '<head>',
              () =>
                '<head><meta name="luco-rete" content="' +
                manifesto.version +
                '">' +
                (site.nodes.length
                  ? '<meta name="luco-regioni" content="' +
                    encodeURIComponent(JSON.stringify(site.nodes)) +
                    '">'
                  : ''),
            ),
        )
      : null;
  const body = inline || original,
    length = body.length,
    etag = '"' + createHash('sha256').update(body).digest('hex') + '"';
  const packed = gzipSync(body, { level: 7 });
  const br =
    url === '/' || url.startsWith('/client/')
      ? brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } })
      : null;
  assets.set(url, { path, type, etag, length, packed, br, download, inline });
}
register('/', local ? 'dist/client-lab.html' : 'dist/client.html', 'text/html; charset=utf-8', true);
const client = assets.get('/').inline.toString('utf8');
for (const [, hash, ext] of client.matchAll(/"\/client\/([a-f0-9]{64})\.(js|css)"/g)) {
  const url = '/client/' + hash + '.' + ext;
  register(url, 'dist' + url, (ext === 'js' ? 'text/javascript' : 'text/css') + '; charset=utf-8', true);
  const item = assets.get(url);
  if (item.etag !== '"' + hash + '"') throw Error('Risorsa del client danneggiata');
  item.immutable = true;
}
assets.set('/index.html', assets.get('/'));
register('/luco.webmanifest', 'dist/luco.webmanifest', 'application/manifest+json; charset=utf-8', true);
register('/luco-sw.js', 'dist/luco-sw.js', 'text/javascript; charset=utf-8', true);
for (const taglia of [180, 192, 512])
  register(`/luco-${taglia}.png`, `dist/luco-${taglia}.png`, 'image/png');
for (const hash of manifesto.keys) {
  if (!/^[0-9a-f]{64}$/.test(hash)) throw Error('Indice risorse illeggibile');
  const url = '/assets/' + hash + '.bin';
  register(url, 'dist/risorse/' + hash + '.bin', 'application/octet-stream');
  const file = assets.get(url);
  if (file.etag !== '"' + hash + '"') throw Error('Risorsa non valida ' + hash);
  file.immutable = true;
}
register('/assets/luco.bin', 'assets/luco.bin', 'application/octet-stream');
// Only this manifest is revalidated. Completed pieces can be reused across sessions and code releases.
const pack = assets.get('/assets/luco.bin');
pack.version = pack.etag.slice(1, -1);
const partBytes = 1024 * 1024;
for (let start = 0; start < pack.length; start += partBytes) {
  const index = start / partBytes;
  const length = Math.min(pack.length - start, partBytes);
  assets.set(`/assets/luco-${pack.version}-${index}.bin`, {
    path: pack.path,
    type: pack.type,
    length,
    etag: `"${pack.version}-${index}"`,
    range: { start, end: start + length - 1 },
  });
}
const packets = JSON.parse(readFileSync(new URL('dist/settori-index.json', import.meta.url), 'utf8'));
for (const hash of Object.values(packets)) {
  const route = '/assets/settori/' + hash + '.json';
  register(route, 'dist/settori/' + hash + '.json', 'application/json', true);
  assets.get(route).immutable = true;
}
register('/src/settori.json', 'src/settori.json', 'application/json', true);
register('/assets/valeri.jpg', 'assets/valeri.jpg', 'image/jpeg');
register('/crediti', 'assets/crediti.txt', 'text/plain; charset=utf-8', true);
if (!local) register('/download', 'dist/Call_of_Stefanino.html', 'text/html; charset=utf-8', false, true);
const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  if (path !== '/healthz') {
    if (!site.valid(req.headers.host) || !req.url.startsWith('/') || /[\\\x00-\x20]/.test(req.url)) {
      res.writeHead(400);
      res.end();
      return;
    }
    if (site.production && !site.secure(req)) {
      res.writeHead(308, { Location: 'https://' + req.headers.host + req.url });
      res.end();
      return;
    }
  }
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=(self)');
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end();
    return;
  }
  if (path === '/healthz') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('ok');
    return;
  }
  if (path === '/presenze') {
    let count = 0;
    for (const room of live.hub.rooms.values())
      for (const p of room.players.values()) if (p.peer && !p.peer.fake) count++;
    const info = JSON.stringify({ players: count, v: PROTOCOLLO, version: manifesto.version });
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'Content-Length': Buffer.byteLength(info),
    });
    res.end(req.method === 'HEAD' ? undefined : info);
    return;
  }
  const invite = /^\/join\/[A-Za-z0-9]{6}\/?$/.test(path);
  const item = assets.get(invite ? '/' : path);
  if (!item) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Pagina non trovata');
    return;
  }
  const accepted = req.headers['accept-encoding'] || '';
  const supports = (alg) =>
    accepted.split(',').some((term) => {
      const [name, quality] = term.trim().split(';');
      return name === alg && (!quality || Number(quality.trim().replace(/^q\s*=\s*/, '')) > 0);
    });
  const encoding = item.br && supports('br') ? 'br' : item.packed && supports('gzip') ? 'gzip' : '';
  const bytes = encoding === 'br' ? item.br : encoding ? item.packed : null;
  const tag = 'W/' + item.etag;
  res.setHeader(
    'Cache-Control',
    item.range || item.immutable
      ? 'public, max-age=31536000, immutable'
      : 'public, max-age=0, must-revalidate',
  );
  if (item.version) res.setHeader('X-Luco-Version', item.version);
  res.setHeader('ETag', tag);
  if (item.packed) res.setHeader('Vary', 'Accept-Encoding');
  if (req.headers['if-none-match'] === tag) {
    res.writeHead(304);
    res.end();
    return;
  }
  if (encoding) res.setHeader('Content-Encoding', encoding);
  if (item.download) res.setHeader('Content-Disposition', 'attachment; filename="Call_of_Stefanino.html"');
  res.writeHead(200, {
    'Content-Type': item.type,
    'Content-Length': bytes?.length ?? item.length,
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  if (bytes || item.inline) {
    res.end(bytes || item.inline);
    return;
  }
  pipeline(createReadStream(item.path, item.range), res, () => {});
});
spazio();

const lab = local ? await import('./net/Collaudo.js') : null;
const live = rete(
  server,
  { game: (room) => new Partita(room), dev: lab?.prova, auto: lab?.autoInput },
  site,
);
const port = Number(process.env.PORT || 8798);
const localOnly = local || !process.env.PORT || port === 0 || process.env.LUCO_LOOPBACK === '1';
server.listen(port, localOnly ? '127.0.0.1' : '0.0.0.0', () =>
  console.log('Call of Stefanino · ' + server.address().port),
);
process.on('SIGTERM', () => {
  live.close();
  server.close();
});
