import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { setImmediate } from 'node:timers/promises';
import { downloadScene } from '../src/download.js';

const asset = 'assets/luco.bin';
const block = 1 << 20;
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

function scene(size, respond) {
  const bytes = new Uint8Array(size);
  for (let i = 0; i < size; i++) bytes[i] = (i * 37 + (i >>> 20) * 71) & 255;
  const version = hash(bytes);
  const attempts = Array(Math.ceil(size / block)).fill(0);
  const urls = attempts.map((_, i) => `assets/luco-${version}-${i}.bin`);
  async function request(url, { method = 'GET' } = {}) {
    if (method === 'HEAD' && url === asset) {
      return new Response(null, { headers: { 'Content-Length': size, 'X-Luco-Version': version } });
    }
    assert.equal(method, 'GET');
    const i = urls.indexOf(url);
    assert.ok(i >= 0, url);
    return respond(i, bytes.subarray(i * block, (i + 1) * block), ++attempts[i]);
  }
  return { bytes, attempts, request };
}

async function verify(request, bytes) {
  const progress = [];
  const result = await downloadScene((n) => progress.push(n), request);
  assert.ok(result instanceof Uint8Array);
  assert.equal(result.length, bytes.length);
  assert.equal(hash(result), hash(bytes));
  let last = 0;
  for (const n of progress) {
    assert.ok(Number.isFinite(n) && n >= last && n <= 100, `Avanzamento ${last} → ${n}`);
    last = n;
  }
  assert.equal(last, 100);
  return progress;
}

test('Ricompone blocchi arrivati fuori ordine con al massimo quattro richieste concorrenti', async () => {
  let active = 0;
  let peak = 0;
  const order = [];
  const { request, bytes, attempts } = scene(6 * block + 217, async (i, part) => {
    peak = Math.max(peak, ++active);
    if (i === 0) await setImmediate();
    await setImmediate();
    order.push(i);
    active--;
    return new Response(part);
  });
  const progress = await verify(request, bytes);
  assert.ok(progress.some((n) => n > 0 && n < 100));
  assert.ok(peak > 1 && peak <= 4);
  assert.notEqual(order[0], 0);
  assert.deepEqual(attempts, [1, 1, 1, 1, 1, 1, 1]);
});

test('Ritenta solo il blocco troncato o temporaneamente indisponibile', async () => {
  const { request, bytes, attempts } = scene(3 * block, (i, part, attempt) => {
    if (i === 1 && attempt === 1) return new Response(part.subarray(0, 128));
    if (i === 1 && attempt === 2) return new Response(null, { status: 503 });
    return new Response(part);
  });
  await verify(request, bytes);
  assert.deepEqual(attempts, [1, 3, 1]);
});

test('Interrompe il caricamento dopo tre tentativi falliti sullo stesso blocco', async () => {
  const { request, attempts } = scene(block + 17, (i, part) => {
    if (i === 1) throw new TypeError('Connessione interrotta');
    return new Response(part);
  });
  await assert.rejects(downloadScene(() => {}, request));
  assert.deepEqual(attempts, [1, 3]);
});

for (const scenario of ['hosting statico', 'HEAD 405', 'HEAD non raggiungibile']) {
  test(`Scarica il file intero in caso di ${scenario}`, async () => {
    const bytes = new Uint8Array([31, 139, 8, 124, 3, 0, 153]);
    const calls = [];
    await verify(async (url, { method = 'GET' } = {}) => {
      calls.push([method, url]);
      const headers = { 'Content-Length': bytes.length };
      if (method === 'HEAD') {
        if (scenario === 'HEAD 405') return new Response(null, { status: 405 });
        if (scenario === 'HEAD non raggiungibile') throw new TypeError('HEAD rifiutato');
        return new Response(null, { headers });
      }
      return new Response(bytes, scenario === 'hosting statico' ? { headers } : {});
    }, bytes);
    assert.deepEqual(calls, [['HEAD', asset], ['GET', asset]]);
  });
}
