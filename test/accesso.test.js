import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accesso, sedi } from '../net/Accesso.js';
import { Stanze } from '../net/Stanze.js';
import { PROTOCOLLO, ROOM_RE } from '../src/online/Protocollo.js';

test('Distribuzione · HTTPS, domini e ultimo indirizzo inoltrato solo dal proxy configurato', () => {
  const req = {
    socket: { remoteAddress: '127.0.0.1' },
    headers: { 'x-forwarded-for': '203.0.113.30, 192.0.2.49', 'x-forwarded-proto': 'https' },
  };
  const local = accesso({ NODE_ENV: 'production' });
  assert(!local.secure(req));
  assert.equal(local.address(req), '127.0.0.1');
  assert(!local.valid('a/b'));
  assert(!local.valid('a\\b'));
  assert(local.valid('[::1]:8798'));
  for (const env of [{ DYNO: 'web.1' }, { TRUST_PROXY: '1', NODE_ENV: 'production' }]) {
    const rule = accesso({ ...env, LUCO_HOSTS: 'eu.test.invalid, example.invalid:8443' });
    assert(rule.production);
    assert(rule.valid('EU.test.invalid'));
    assert(!rule.valid('east.eu.test.invalid'));
    assert(!rule.valid('example.invalid:8444'));
    assert(rule.valid('example.invalid:8443'));
    assert(rule.secure(req));
    assert.equal(rule.address(req), '192.0.2.49');
    assert(!rule.secure({ ...req, headers: { 'x-forwarded-proto': 'https,http' } }));
    assert.equal(rule.address({ ...req, headers: { 'x-forwarded-for': 'bad' } }), '127.0.0.1');
  }
});

test('Sedi · codici distinti anche con due server che non condividono memoria', () => {
  const eu = ['E', 'Europa', ''],
    asia = ['A', 'Asia', 'https://asia.test.invalid'];
  const nodes = accesso({ LUCO_REGIONS: JSON.stringify([asia, eu]) });
  assert.equal(nodes.prefix, 'E');
  assert.equal(nodes.nodes[0].name, 'Europa');
  assert.equal(nodes.nodes[1].origin, 'https://asia.test.invalid');
  assert.deepEqual(sedi(''), []);
  for (const a of [
    [],
    [asia],
    [eu, eu],
    [eu, ['A', 'Asia', '']],
    [eu, ['I', 'Area', asia[2]]],
    [eu, ['A', '<script>', asia[2]]],
    ...[
      'https://test.invalid/',
      'http://test.invalid',
      'https://test.invalid?x=y',
      'https://user@test.invalid',
      '//test.invalid',
    ].map((v) => [eu, ['A', 'Zona', v]]),
  ])
    assert.throws(() => sedi(JSON.stringify(a)));
  const ids = new Set();
  for (const prefix of ['E', 'A']) {
    const hub = new Stanze({ prefix, limit: 128 });
    for (let i = 0; i < 128; i++) {
      const peer = { send() {} };
      hub.message(peer, { t: 'hi', v: PROTOCOLLO });
      hub.message(peer, { t: 'create' });
      const { code } = peer.player.room;
      assert(ROOM_RE.test(code));
      assert.equal(code[0], prefix);
      ids.add(code);
    }
  }
  assert.equal(ids.size, 256);
  assert.throws(() => new Stanze({ prefix: 'AX' }));
});
