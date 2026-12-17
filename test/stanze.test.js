import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import { rete } from '../net/Rete.js';
import { Stanze } from '../net/Stanze.js';
import { PROTOCOLLO, ROOM_RE, daInvito } from '../src/online/Protocollo.js';
function prove() {
  let now = 100000;
  const hub = new Stanze({
    now: () => now,
    game: (room) => ({
      summary() {
        return {};
      },
      start() {},
      snapshot() {},
      tick() {},
      exit() {},
      enter() {},
      dispose() {},
    }),
  });
  let serial = 0;
  function connect() {
    const p = {
      device: ++serial,
      out: [],
      send(m) {
        this.out.push(m);
      },
      close(code) {
        this.code = code;
      },
      write(t, data) {
        hub.message(this, { ...data, t });
        return this.out.at(-1);
      },
    };
    p.write('hi', { v: PROTOCOLLO });
    return p;
  }
  const a = connect();
  a.write('create', { profile: { name: 'Ada', face: 911, skin: 'url()' } });
  const room = a.player.room,
    code = room.code;
  return {
    hub,
    a,
    room,
    connect,
    code,
    add: (dt) => {
      now += dt;
      hub.tick();
    },
  };
}
test('Stanza · 8 posti, inviti, profilo, limiti e permessi', () => {
  const { a, room, connect, code } = prove();
  assert.match(code, ROOM_RE);
  assert.equal(room.settings.max, 8);
  assert.equal(a.player.profile.face, 0);
  assert.notEqual(a.player.profile.skin, 'url()');
  const b = connect();
  assert.equal(b.write('peek', { code: code.toLowerCase() }).t, 'preview');
  b.write('join', { code });
  assert.equal(b.write('kick', { id: 1 }).error, 'denied');
  assert.equal(b.write('settings', { value: { max: 2 } }).error, 'denied');
  assert.equal(a.write('start').error, 'ready');
  a.write('settings', { value: { locked: true } });
  assert.equal(connect().write('join', { code }).error, 'closed');
  a.write('settings', { value: { locked: false } });
  for (let i = 2; i < 8; i++) connect().write('join', { code });
  assert.equal(room.players.size, 8);
  assert.equal(connect().write('join', { code }).error, 'full');
  assert.equal(new Set(room.view().players.map((p) => p.slot)).size, 8);
  assert.equal(JSON.stringify(room.view()).includes(a.player.token), false);
  a.write('kick', { id: 2 });
  assert.equal(b.code, 4013);
  assert.equal(b.write('join', { code }).error, 'kicked');
});
test('Stanza · barriera di caricamento, countdown, migrazione e rientro senza reset', () => {
  const { connect, a, code, hub, room, add } = prove();
  const b = connect();
  b.write('join', { code });
  for (const p of [a, b]) p.write('ready', { value: true });
  a.write('start');
  add(300);
  assert.equal(room.phase, 'countdown');
  a.write('loaded', { round: 1 });
  add(6100);
  assert.equal(room.until, 0);
  b.write('loaded', { round: 1 });
  add(4999);
  assert.equal(room.phase, 'countdown');
  add(1);
  assert.equal(room.phase, 'intro');
  add(6000);
  assert.equal(room.phase, 'play');
  const id = a.player.id,
    token = a.player.token;
  hub.leave(a);
  assert.equal(room.leader, 2);
  add(90500);
  assert.equal(room.phase, 'play');
  const c = connect();
  assert.equal(c.write('resume', { code, token: 'fake' }).error, 'seat');
  c.write('resume', { code, token });
  assert.equal(c.player.id, id);
  assert.equal(room.leader, 2);
  hub.leave(c);
  hub.leave(b);
  add(122000);
  // Il primo posto è ancora recuperabile oltre la riserva individuale
  // perché nel frattempo tutta la stanza è rimasta senza rete.
  const d = connect();
  d.write('resume', { code, token });
  assert.equal(d.player.id, id);
  assert.equal(room.phase, 'play');
  hub.leave(d);
  add(hub.abandoned + 1);
  assert.equal(connect().write('join', { code }).error, 'expired');
});
test('Rete · otto socket veri, due stanze isolate, versione e origine', async (t) => {
  const server = createServer();
  const host = rete(server);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const url = '127.0.0.1:' + server.address().port;
  const sockets = [];
  t.after(() => {
    for (const c of sockets) c.terminate();
    host.close();
    server.close();
  });
  async function user(v = PROTOCOLLO, origin = 'http://' + url) {
    const socket = new WebSocket('ws://' + url + '/partita', { origin });
    sockets.push(socket);
    await once(socket, 'open');
    socket.seen = [];
    socket.on('message', (data) => {
      const m = JSON.parse(data);
      socket.seen.push(m);
      socket.emit('m:' + m.t, m);
    });
    socket.ask = async (data, type) => {
      const wait = once(socket, 'm:' + type, { signal: AbortSignal.timeout(2500) });
      socket.send(JSON.stringify(data));
      return (await wait)[0];
    };
    const a = await socket.ask({ t: 'hi', v }, v === PROTOCOLLO ? 'hello' : 'error');
    if (v !== PROTOCOLLO) assert.equal(a.error, 'version');
    return socket;
  }
  await assert.rejects(user(PROTOCOLLO, 'https://example.org'), /403/);
  await user(-1);
  const [a, ...all] = await Promise.all(Array.from({ length: 9 }, () => user()));
  const seat = await a.ask({ t: 'create' }, 'seat'),
    code = seat.room.code;
  const other = all.pop(),
    room = await other.ask({ t: 'create' }, 'seat');
  assert.notEqual(code, room.room.code);
  for (const p of all) await p.ask({ t: 'join', code }, 'seat');
  const preview = await all.at(-1).ask({ t: 'chat', line: '<hello>' }, 'event');
  assert.equal(preview.d.line, 'hello');
  assert.equal(other.seen.filter((m) => m.kind === 'chat').length, 0);
  assert.equal(host.hub.rooms.get(code).online.length, 8);
  assert.equal(host.sample().rooms, 2);
});

test('Stanza · omonimi in squadra, chat, rientro e cambio divisa', () => {
  const { a, room, connect, code, hub } = prove();
  const b = connect();
  b.write('join', { code, profile: { name: 'Ada' } });
  const token = b.player.token;
  assert.equal(b.player.profile.name, 'Ada #2');
  b.write('chat', { line: 'Qui al Valeri' });
  assert.equal(room.history.at(-1).d.name, 'Ada #2');
  hub.leave(b);
  const c = connect();
  c.write('join', { code, profile: { name: 'ADA' } });
  assert.equal(c.player.profile.name, 'ADA #3');
  const b2 = connect();
  b2.write('resume', { code, token });
  assert.equal(b2.player.profile.name, 'Ada #2');
  a.write('profile', { profile: { name: 'Ada', face: 1 } });
  assert.equal(a.player.profile.name, 'Ada');
  for (let i = 3; i < 8; i++) connect().write('join', { code, profile: { name: '🎮'.repeat(21) } });
  const labels = room.view().players.map((p) => p.profile.name);
  assert.equal(new Set(labels.map((x) => x.toLowerCase())).size, 8);
  assert.ok(labels.every((x) => Array.from(x).length <= 20));
});

test('Invito · link incollato, messaggio condiviso e separatori senza cambio di dominio', () => {
  assert.equal(daInvito(' 2KM-9DP '), '2KM9DP');
  assert.equal(
    daInvito('Ci troviamo al Valeri.\nhttps://esempio.invalid/join/2km9dp/?fonte=app'),
    '2KM9DP',
  );
  assert.equal(daInvito('/join/2km9dp/'), '2KM9DP');
  assert.equal(daInvito('https://esempio.invalid/join/2km9dp7'), '');
  assert.equal(daInvito('https://esempio.invalid/?q=/join/2km9dp'), '');
  assert.equal(daInvito('https://esempio.invalid/join/OOOOOO'), '');
});
test('Attesa · un invito segue apertura e avvio senza ricevere eventi privati o occupare posti', () => {
  const { a, connect, code, room, add, hub } = prove(),
    b = connect();
  a.write('settings', { value: { locked: true } });
  const first = b.write('peek', { code, watch: true });
  assert.equal(first.settings.locked, true);
  assert.equal(first.players.length, 1);
  assert.equal(first.players[0].name, 'Ada');
  a.write('chat', { line: 'Riservato' });
  a.write('settings', { value: { locked: false } });
  add(100);
  assert.equal(b.out.at(-1).settings.locked, false);
  a.write('ready', { value: true });
  a.write('start');
  a.write('loaded', { round: room.round });
  assert.equal(b.out.at(-1).phase, 'countdown');
  assert.equal(b.write('join', { code }).error, 'countdown');
  add(5300);
  assert.equal(b.out.at(-1).phase, 'intro');
  add(5800);
  assert.equal(b.out.at(-1).phase, 'play');
  assert.equal(room.players.size, 1);
  assert(!JSON.stringify(b.out).includes('Riservato'));
  assert(!JSON.stringify(b.out).includes(a.player.token));
  assert(b.out.every((m) => !m.board && !m.players?.[0]?.profile));
  b.write('join', { code });
  assert.equal(room.waiting.size, 0);
  assert.equal(room.players.size, 2);
  const c = connect();
  c.write('peek', { code, watch: true });
  hub.leave(c);
  assert.equal(room.waiting.size, 0);
  a.write('kick', { id: b.player.id });
  assert.equal(b.write('peek', { code, watch: true }).error, 'kicked');
});
test('Attesa · cambia codice, rinuncia e scadenza interrompono gli aggiornamenti', () => {
  const { connect, code, room, add, a } = prove(),
    b = connect(),
    c = connect();
  c.write('create');
  b.write('peek', { code, watch: true });
  b.write('peek', { code: c.player.room.code, watch: true });
  assert.equal(room.waiting.size, 0);
  b.write('unwatch');
  assert.equal(c.player.room.waiting.size, 0);
  b.write('peek', { code, watch: true });
  a.write('leave');
  add(1);
  assert.equal(b.out.at(-1).error, 'expired');
  assert.equal(b.watching, null);
});
