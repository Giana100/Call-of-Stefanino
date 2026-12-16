// Distribuzione dell'applicazione compilata. Le richieste non risolvono mai percorsi dal client.
import { createServer } from 'node:http';
import { readFileSync, statSync, createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { pipeline } from 'node:stream';
const assets = new Map();
function register(url, file, type, compress = false, download = false) {
  const path = fileURLToPath(new URL(file, import.meta.url)),
    length = statSync(path).size;
  const body = readFileSync(path),
    etag = '"' + createHash('sha256').update(body).digest('hex') + '"';
  const packed = compress ? gzipSync(body, { level: 7 }) : null;
  assets.set(url, { path, type, etag, length, packed, download });
}
register('/', 'index.html', 'text/html; charset=utf-8', true);
assets.set('/index.html', assets.get('/'));
register('/assets/luco.bin', 'assets/luco.bin', 'application/octet-stream');
register('/assets/valeri.jpg', 'assets/valeri.jpg', 'image/jpeg');
register('/crediti', 'assets/crediti.txt', 'text/plain; charset=utf-8', true);
register('/download', 'dist/Call_of_Stefanino.html', 'text/html; charset=utf-8', false, true);
const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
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
  const item = assets.get(path);
  if (!item) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Pagina non trovata');
    return;
  }
  const gzip = item.packed && /\bgzip\b/.test(req.headers['accept-encoding'] || '');
  const tag = 'W/' + item.etag;
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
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
  if (gzip) {
    res.end(item.packed);
    return;
  }
  pipeline(createReadStream(item.path), res, () => {});
});
server.listen(Number(process.env.PORT || 8798), process.env.PORT ? '0.0.0.0' : '127.0.0.1', () =>
  console.log('Call of Stefanino · ' + server.address().port),
);
process.on('SIGTERM', () => server.close());
