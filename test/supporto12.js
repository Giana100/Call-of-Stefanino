import { Stanze } from '../net/Stanze.js';
import { Partita } from '../net/Partita.js';
import { PROTOCOLLO, mask } from '../src/online/Protocollo.js';
import { spazio } from '../net/Spazio.js';
import * as T from 'three';
export function squadra(N = 2, seed = 37531, settings = {}) {
  let time = 150000,
    tick = 0;
  const hub = new Stanze({ game: (r) => new Partita(r), now: () => time });
  let list = [],
    room;
  function connect() {
    let n = list.length;
    const p = {
      device: n,
      ping: 28,
      bytes: 0,
      queued: 0,
      events: [],
      send(m) {
        if (m.t) this.events.push(m);
        else this.buf = m;
        this.bytes += m.byteLength || JSON.stringify(m).length;
        if (m.t === 'snap') this.pack = m;
        if (m.t === 'event') this.event = m;
      },
      close(code, reason) {
        console.log('closed', code, reason);
      },
      write(t, data) {
        hub.message(this, { ...data, t });
      },
    };
    p.write('hi', { v: PROTOCOLLO });
    p.write(n ? 'join' : 'create', { code: room?.code, profile: { name: 'test' + n } });
    list.push(p);
    room ??= p.player.room;
    return p;
  }
  function make(n = 2) {
    for (let i = 0; i < n; i++) connect().write('ready', { value: true });
    list[0].write('settings', { value: settings });
    list[0].write('start');
    for (const p of list) p.write('loaded', { round: room.round });
    room.seed = seed;
    time += 5001;
    hub.tick();
    time += 6000;
    hub.tick();
    return room.game;
  }
  const step = (n = 1) => {
    for (let i = 0; i < n; i++) {
      time += 1000 / 30;
      tick++;
      room.logica();
    }
  };
  const send = (i, m = {}, k = 0) => {
    let p = list[i];
    p.write('input', {
      round: room.round,
      seq: ++p.seq || (p.seq = 1),
      press: 0,
      mask: k,
      yaw: 0,
      pitch: 0,
      ...m,
    });
  };

  return { g: make(N), room, list, hub, connect, send, step };
}
