import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { setImmediate as turn } from 'node:timers/promises';
import { scarica, resourceKey, daBase64 } from '../src/avvio/archivio.js';

const key = (b) => createHash('sha256').update(b).digest('hex');
const block = 64;
function caso() {
  const raw = new Map(),
    data = new Map(),
    stored = new Map(),
    got = [];
  let active = 0,
    peak = 0;
  const files = ['mappa', 'settori', 'tessuti'].map((name, i) => {
    const bytes = Uint8Array.from(
      { length: 411 - i * 95 },
      (_, j) => (i * 14 + j * 7 + Math.floor(j / 63) * 69) & 255,
    );
    data.set(name, bytes);
    const parts = [];
    for (let off = 0; off < bytes.length; off += block) {
      const a = bytes.slice(off, off + block),
        hash = key(a);
      raw.set(resourceKey(hash), a);
      parts.push(hash);
    }
    return { name, size: bytes.length, parts };
  });
  const cache = {
    type: 'simulazione',
    async open(k) {
      return stored.get(k);
    },
    async put(k, b) {
      stored.set(k, b.slice());
    },
    async drop(k) {
      stored.delete(k);
    },
    async keys() {
      return [...stored.keys()];
    },
    close() {},
  };
  async function request(url) {
    assert(raw.has(url));
    got.push(url);
    peak = Math.max(peak, ++active);
    await turn();
    active--;
    return new Response(raw.get(url));
  }
  async function run(options = {}) {
    const stats = {},
      steps = [];
    const checked = await scarica({
      files,
      block,
      stats,
      request,
      cache,
      limit: 4,
      update: (stage, n) => steps.push([stage, n]),
      ...options,
    });
    assert.equal(stats.verified, raw.size);
    for (const [name, bytes] of data) assert.deepEqual(checked.get(name), bytes);
    for (const stage of [2, 3]) {
      const s = steps.filter((a) => a[0] === stage).map((q) => q[1]);
      assert.equal(s.at(-1), 1);
      assert(s.every((v, k) => Number.isFinite(v) && v >= 0 && v <= 1 && (!k || v >= s[k - 1])));
    }
    return { stats, peak };
  }
  return { files, run, raw, data, got, stored, cache, request };
}

test('Avvio · convalida ogni blocco, riusa la cache e aggiorna solo i segmenti cambiati', async () => {
  const { files, run, raw, stored, got } = caso();
  const { stats, peak } = await run();
  assert.equal(peak, 4);
  assert.equal(stats.hits, 0);
  assert.equal(stats.network, stats.total);
  assert.equal(raw.size, stored.size);
  got.length = 0;
  const warm = await run();
  assert.equal(warm.stats.hits, raw.size);
  assert.equal(got.length, 0);
  const [a, b] = files[0].parts;
  stored.delete(a);
  stored.get(b)[5] ^= 7;
  const repair = await run();
  assert.equal(repair.stats.hits, raw.size - 2);
  assert.deepEqual([...got].sort(), [resourceKey(a), resourceKey(b)].sort());
});

test('Avvio · riconosce anche un danno a parità di lunghezza e recupera il solo blocco alterato', async () => {
  const { run, files, raw, request } = caso();
  const name = resourceKey(files[0].parts[1]);
  let tries = 0;
  const { stats } = await run({
    request: async (url) => {
      if (url === name && ++tries === 1) {
        const bytes = raw.get(name).slice();
        bytes[6] ^= 127;
        return new Response(bytes);
      }
      return request(url);
    },
  });
  assert.equal(tries, 2);
  assert.equal(stats.errors, 1);
  assert.equal(stats.verified, raw.size);
});

test('Avvio · il disco esaurito o non accessibile non impedisce la partita', async () => {
  for (const mode of ['quota', 'manca', 'pieno']) {
    const { run, cache, stored } = caso();
    cache.put = async () => {
      throw Error('quota');
    };
    const { stats } = await run({
      free: mode === 'pieno' ? 0 : Infinity,
      cache: mode === 'manca' ? null : cache,
    });
    assert.equal(stats.reduced, true);
    assert.equal(stored.size, 0);
    assert.equal(stats.network, stats.total);
  }
});

test('Avvio · l’HTML autonomo verifica i dati incorporati e non contatta la rete', async () => {
  const { run, data, got } = caso();
  const embedded = [...data.values()].map((b) => Buffer.from(b).toString('base64'));
  assert.deepEqual(daBase64(embedded[0]), data.get('mappa'));
  const { stats } = await run({ embedded: embedded.slice(), cache: null });
  assert.equal(got.length, 0);
  assert.equal(stats.hits, stats.files);
  embedded[0] = embedded[0].replace(/^./, embedded[0][0] === 'A' ? 'B' : 'A');
  await assert.rejects(run({ embedded, cache: null }), /danneggiato/);
});

test('Avvio · hosting statico senza API, le sole risorse mancanti vengono recuperate', async () => {
  const { files, run, data, stored } = caso();
  let requests = [];
  for (const f of files) f.url = 'assets/' + f.name;
  const request = async (url) => {
    requests.push(url);
    return new Response(data.get(url.split('/')[1]));
  };
  await run({ request });
  assert.equal(requests.length, 3);
  requests = [];
  stored.delete(files[1].parts[0]);
  await run({ request });
  assert.deepEqual(requests, [files[1].url]);
});
