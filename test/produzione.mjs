// Il proxy è simulato solo su loopback. Il test non contatta il sito pubblico.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { WebSocket } from 'ws';
import { avvia } from './locale.mjs';
import { PROTOCOLLO } from '../src/online/Protocollo.js';

const digest = (a) => createHash('sha256').update(a).digest('hex');
const production = {
  NODE_ENV: 'production',
  LUCO_DEV: '1',
  TRUST_PROXY: '1',
  LUCO_REGIONS: JSON.stringify([
    ['E', 'Europa', ''],
    ['A', 'Asia', 'https://asia.example.invalid'],
  ]),
};
await avvia(
  async (origin) => {
    const signal = AbortSignal.timeout(14000);
    const headers = { 'x-forwarded-proto': 'https' };
    const req = (path, options = {}) =>
      fetch(origin + path, { signal, redirect: 'manual', headers, ...options });
    const secure = origin.replace('http:', 'https:');
    const redirect = await req('/join/E9ZXPQ?test=1', { headers: {} });
    assert.equal(redirect.status, 308);
    assert.equal(redirect.headers.get('location'), secure + '/join/E9ZXPQ?test=1');
    const invite = await req('/join/E9ZXPQ');
    assert.equal(invite.status, 200);
    const page = await invite.text();
    assert(!/networkLab|lagSelect|window\.L=/.test(page));
    const bundles = [
      ...page.matchAll(/"(\/client\/([a-f0-9]{64})\.(js|css))" integrity="sha256-([^"]+)"/g),
    ];
    assert.equal(bundles.length, 2);
    assert(page.length < 200000);
    for (const [, url, hash, ext, check] of bundles) {
      const resp = await req(url, { headers: { ...headers, 'accept-encoding': 'br, gzip' } });
      assert.equal(resp.headers.get('content-encoding'), 'br');
      assert.match(resp.headers.get('cache-control'), /immutable/);
      assert.match(resp.headers.get('content-type'), ext === 'js' ? /javascript/ : /css/);
      const code = Buffer.from(await resp.arrayBuffer());
      assert.equal(digest(code), hash);
      assert.equal(Buffer.from(hash, 'hex').toString('base64'), check);
      assert(!/networkLab|lagSelect|window\.L=/.test(code.toString()));
      assert.equal((await req('/client/' + 'f'.repeat(64) + '.' + ext)).status, 404);
    }
    const m = JSON.parse(page.match(/id="manifesto">([^<]+)/)[1]);
    const manifest = JSON.parse(readFileSync('dist/risorse.json'));
    assert.equal(m.version, manifest.version);
    const presence = await req('/presenze');
    assert.equal(presence.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await presence.json(), { v: PROTOCOLLO, version: m.version, players: 0 });
    assert(m.web.some((x) => x.name === 'mappa' && x.format === 'meshopt-1'));
    assert.equal(
      manifest.keys.length,
      new Set([...m.web, ...Object.values(m.ridotti).flat()].flatMap((f) => f.parts)).size,
    );
    const compressed = await req('/', { headers: { ...headers, 'accept-encoding': 'br, gzip' } });
    assert.equal(compressed.headers.get('content-encoding'), 'br');
    assert.equal(await compressed.text(), page);
    for (const hash of manifest.keys) {
      const url = '/assets/' + hash + '.bin',
        res = await req(url);
      assert.equal(res.status, 200);
      assert.match(res.headers.get('cache-control'), /immutable/);
      assert.equal(digest(Buffer.from(await res.arrayBuffer())), hash);
    }
    assert.equal((await req('/assets/' + '0'.repeat(64) + '.bin')).status, 404);
    const list = page.match(/name="luco-regioni" content="([^"]+)"/);
    assert(list);
    assert.equal(JSON.parse(decodeURIComponent(list[1]))[1].origin, 'https://asia.example.invalid');
    const plain = await req('/', { headers: { ...headers, 'accept-encoding': 'identity' } });
    assert.equal(await plain.text(), page);
    const tag = invite.headers.get('etag');
    assert.equal(tag, 'W/"' + digest(page) + '"');
    assert.equal((await req('/', { headers: { ...headers, 'if-none-match': tag } })).status, 304);
    assert.equal((await req('/', { method: 'POST' })).status, 405);
    for (const path of [
      '/net/Collaudo.js',
      '/dist/laboratorio.html',
      '/join/ABC',
      '/partita',
      '/assets/luco.coll',
      '/.env',
    ]) {
      assert.equal((await req(path)).status, 404, path);
    }
    const file = await req('/download', { method: 'HEAD' });
    assert.equal(file.status, 200);
    assert.equal(
      file.headers.get('etag'),
      'W/"' + digest(readFileSync('dist/Call_of_Stefanino.html')) + '"',
    );
    assert(file.headers.get('content-disposition').includes('attachment'));
    const url = origin.replace('http:', 'ws:') + '/partita';
    const peers = [];
    const dial = async (opts) => {
      const ws = new WebSocket(url, opts);
      peers.push(ws);
      const response = once(ws, 'upgrade', { signal });
      const ready = once(ws, 'open', { signal });
      const [[head]] = await Promise.all([response, ready]);
      assert.match(head.headers['set-cookie'][0], /HttpOnly; SameSite=Strict; Secure/);
      ws.on('message', (data, isBinary) => {
        if (!isBinary) {
          const m = JSON.parse(data);
          ws.emit('rx:' + m.t, m);
        }
      });
      ws.ask = async (msg, type) => {
        const done = once(ws, 'rx:' + type, { signal });
        ws.send(JSON.stringify(msg));
        return (await done)[0];
      };
      assert.equal((await ws.ask({ t: 'hi', v: PROTOCOLLO }, 'hello')).dev, false);
      return ws;
    };
    try {
      await assert.rejects(dial({ origin: secure }), /403/);
      await assert.rejects(dial({ origin: 'https://foreign.invalid', headers }), /403/);
      const a = await dial({ origin: secure, headers });
      const { room } = await a.ask({ t: 'create' }, 'seat');
      assert.equal(room.code[0], 'E');
      assert.equal(room.settings.max, 8);
      assert.equal((await a.ask({ t: 'dev', op: 'bots', count: 7 }, 'error')).error, 'invalid');
      const b = await dial({ origin: secure, headers });
      const second = await b.ask({ t: 'join', code: room.code.toLowerCase() }, 'seat');
      assert.equal(second.room.players.length, 2);
      assert.equal((await (await req('/presenze')).json()).players, 2);
      const transferred = once(b, 'rx:event', { signal });
      a.close();
      assert.equal((await transferred)[0].kind, 'lost');
      const deadline = performance.now() + 3600;
      while (performance.now() < deadline) {
        const [view] = await once(b, 'rx:room', { signal });
        if (view.leader === second.id) {
          await b.ask({ t: 'leave' }, 'left');
          return;
        }
      }
      assert.fail('Caposquadra assente');
    } finally {
      for (const ws of peers) ws.terminate();
    }
  },
  production,
  process.cwd(),
);
console.log(
  'Produzione · inoltro HTTPS, pagina e download, origini, prefisso, comando riservato e subentro OK',
);
