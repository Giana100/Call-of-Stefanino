import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Collegamento } from '../src/online/Collegamento.js';

function store() {
  const entries = new Map();
  return {
    getItem(k) {
      return entries.get(k) ?? null;
    },
    setItem(k, v) {
      entries.set(k, v);
    },
    removeItem(k) {
      entries.delete(k);
    },
  };
}
function stage(t) {
  const old = new Map(),
    events = [],
    sockets = [],
    listeners = new EventTarget();
  class Transport {
    constructor(url) {
      this.url = url;
      this.bufferedAmount = 0;
      this.readyState = 0;
      this.sent = [];
      sockets.push(this);
    }
    open() {
      this.readyState = 1;
      this.onopen();
      this.in({ t: 'hello', now: Date.now() });
    }
    send(m) {
      this.sent.push(JSON.parse(m));
    }
    in(m) {
      this.onmessage({ data: JSON.stringify(m) });
    }
    seat(token = 'secret', code = '456MNP') {
      this.in({ t: 'seat', id: 3, room: { code }, token });
    }
    close() {
      this.readyState = 2;
    }
    end(code = 1006, reason = 'offline') {
      this.readyState = 3;
      this.onclose({ code, reason });
    }
  }
  for (const [name, value] of Object.entries({
    localStorage: store(),
    sessionStorage: store(),
    addEventListener: listeners.addEventListener.bind(listeners),
    location: new URL('https://test.invalid/'),
    WebSocket: Transport,
    document: { hidden: false },
  })) {
    old.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { configurable: true, value, writable: true });
  }
  const all = [];
  t.after(() => {
    for (const c of all) c.leave(false);
    for (const [k, d] of old)
      if (d) Object.defineProperty(globalThis, k, d);
      else delete globalThis[k];
  });
  function create() {
    const net = new Collegamento((m) => events.push(m));
    all.push(net);
    return net;
  }
  const link = create();
  link.connect({ t: 'create' });
  const a = sockets.at(-1);
  a.open();
  a.seat();
  return { link, a, sockets, events, create, listeners };
}

test('Connessione · perdita dei pong, nuova rete e chiusura TCP tardiva', (t) => {
  const { link, a, events, sockets, listeners } = stage(t);
  assert.equal(a.url.protocol, 'wss:');
  link.lastPong = Date.now() - 15000;
  link.echo();
  assert.equal(a.readyState, 2);
  assert.equal(events.at(-1).status, 'retry');
  listeners.dispatchEvent(new Event('online'));
  assert.equal(sockets.length, 2);
  const b = sockets.at(-1);
  b.open();
  assert.deepEqual(b.sent.at(-1), { t: 'resume', token: 'secret', code: '456MNP' });
  b.seat();
  a.end();
  a.in({ t: 'error', error: 'seat' });
  assert.equal(link.socket, b);
  assert.equal(link.me, 3);
  assert.equal(link.attempts, 0);
  assert.equal(link.live, true);
  link.leave();
  listeners.dispatchEvent(new Event('online'));
  assert.equal(sockets.length, 2);
  assert.equal(b.sent.at(-1).t, 'leave');
});
test('Connessione · il ricaricamento recupera la stanza della scheda anche dopo un secondo invito', (t) => {
  const { link, a, create } = stage(t);
  const own = sessionStorage;
  sessionStorage = store();
  const other = create();
  assert(!other.auto());
  other.receive({ t: 'seat', id: 7, token: 'other', room: { code: '78K4PF' } });
  const second = sessionStorage;
  sessionStorage = own;
  const reload = create();
  assert.equal(reload.prev.code, '456MNP');
  assert(reload.auto());
  a.end(4012, 'conflict');
  assert.equal(link.prev, null);
  assert.equal(own.getItem('stefanino.riapri'), null);
  sessionStorage = second;
  assert.equal(create().prev.token, 'other');
  assert(create().auto());
  sessionStorage = store();
  assert.equal(create().prev.token, 'other');
});
test('Connessione · una prenotazione scaduta si cancella anche dal rientro manuale', (t) => {
  const { link, create, sockets, events } = stage(t);
  link.leave(false);
  sessionStorage = store();
  const manual = create();
  manual.resume();
  const ws = sockets.at(-1);
  ws.open();
  ws.in({ t: 'error', error: 'expired' });
  assert.equal(manual.prev, null);
  assert.equal(events.at(-1).t, 'terminal');
  assert.equal(create().prev, null);
});

test('Sedi · il codice determina la sede, il menu sceglie solo dove creare', (t) => {
  const { link, sockets, a, events } = stage(t);
  link.leave();
  link.nodes = [
    { id: 'E', name: 'Europa', origin: '' },
    { id: 'A', name: 'Asia', origin: 'https://asia.test.invalid' },
  ];
  link.home = 'E';
  link.connect({ t: 'peek', code: 'AKM456' });
  const remote = sockets.at(-1);
  assert.equal(remote.url.href, 'wss://asia.test.invalid/partita');
  remote.open();
  assert.deepEqual(remote.sent.at(-1), { t: 'peek', code: 'AKM456' });
  link.connect({ t: 'join', code: 'AKM456' });
  assert.equal(remote.sent.at(-1).t, 'join');
  remote.seat('tokenA', 'AKM456');
  remote.end();
  link.resume();
  const recovery = sockets.at(-1);
  assert.equal(recovery.url.href, remote.url.href);
  recovery.open();
  assert.deepEqual(recovery.sent.at(-1), { t: 'resume', code: 'AKM456', token: 'tokenA' });
  recovery.seat('tokenA', 'AKM456');
  link.leave(false);
  link.nodes[1].origin = 'https://replacement.test.invalid';
  link.resume();
  assert.equal(events.at(-1).error, 'region');
  assert.equal(sockets.length, 3);
  link.connect({ t: 'peek', code: 'BKM456' });
  assert.equal(events.at(-1).error, 'region');
  link.connect({ t: 'peek', code: 'AA/KM4' });
  assert.equal(events.at(-1).error, 'code');
  link.connect({ t: 'create' });
  const local = sockets.at(-1);
  assert.equal(local.url.href, a.url.href);
  local.open();
  assert.equal(local.sent.at(-1).t, 'create');
  assert(!JSON.stringify(local.sent).includes('tokenA'));
});

test('Sedi · una ricerca non trattiene la connessione quando cambio server', (t) => {
  const { link, sockets } = stage(t);
  link.leave();
  link.nodes = [
    { id: 'A', origin: 'https://asia.test.invalid' },
    { id: 'E', origin: '' },
  ];
  link.home = 'A';
  link.connect({ t: 'peek', code: 'EKM456' });
  const local = sockets.at(-1);
  local.open();
  link.connect({ t: 'create' });
  const remote = sockets.at(-1);
  assert.equal(local.readyState, 2);
  local.end();
  remote.open();
  assert.equal(remote.url.host, 'asia.test.invalid');
  assert.equal(link.socket, remote);
  assert.equal(remote.sent.at(-1).t, 'create');
});
