// Distribuzione dell'applicazione compilata. Le richieste non risolvono mai percorsi dal client.
import { createServer } from 'node:http';
import { rete } from './net/Rete.js';
import { accesso } from './net/Accesso.js';
import { Partita } from './net/Partita.js';
import { spazio } from './net/Spazio.js';
import { readFileSync, createReadStream, openSync, closeSync, readSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { pipeline } from 'node:stream';
const site = accesso();
const local = process.env.LUCO_DEV === '1' && !site.production;
const assets = new Map();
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
    url === '/' && site.nodes.length
      ? Buffer.from(
          original
            .toString('utf8')
            .replace(
              '<head>',
              () =>
                '<head><meta name="luco-regioni" content="' +
                encodeURIComponent(JSON.stringify(site.nodes)) +
                '">',
            ),
        )
      : null;
  const body = inline || original,
    length = body.length,
    etag = '"' + createHash('sha256').update(body).digest('hex') + '"';
  const packed = gzipSync(body, { level: 7 });
  assets.set(url, { path, type, etag, length, packed, download, inline });
}
register('/', local ? 'dist/laboratorio.html' : 'index.html', 'text/html; charset=utf-8', true);
assets.set('/index.html', assets.get('/'));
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
  const invite = /^\/join\/[A-Za-z0-9]{6}\/?$/.test(path);
  const item = assets.get(invite ? '/' : path);
  if (!item) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Pagina non trovata');
    return;
  }
  const gzip = item.packed && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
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
  if (gzip) res.setHeader('Content-Encoding', 'gzip');
  if (item.download) res.setHeader('Content-Disposition', 'attachment; filename="Call_of_Stefanino.html"');
  res.writeHead(200, {
    'Content-Type': item.type,
    'Content-Length': gzip ? item.packed.length : item.length,
  });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  if (gzip || item.inline) {
    res.end(gzip ? item.packed : item.inline);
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
