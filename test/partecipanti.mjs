// Client WebSocket per le prove di durata locali. I partecipanti passano
// dallo stesso endpoint del gioco, compresi limite di banda e riconnessione.
import WebSocket from 'ws';
import { PROTOCOLLO, mask } from '../src/online/Protocollo.js';
import { unpack } from '../src/online/Pacchetti.js';
import { CAMPIONI, comprimi, valido } from '../src/online/Segnale.js';
const delays = [0, 200, 75, 24, 140, 176, 110, 53];
const voices = Array.from({ length: 8 }, (_, id) =>
  Float32Array.from({ length: CAMPIONI }, (_, i) => 0.022 * Math.sin(((id + 4) * Math.PI * 2 * i) / 80)),
);
export class Compagno {
  constructor(id, origin, code, { audio = true, metric } = {}) {
    this.audio = audio;
    this.metric = metric;
    const url = new URL(origin);
    if (!['127.0.0.1', 'localhost'].includes(url.hostname) || url.protocol !== 'http:')
      throw Error('Il carico è previsto solo su localhost');
    this.origin = url.origin;
    this.url = 'ws://' + url.host + '/partita';
    this.slot = id;
    this.code = code;
    this.lag = delays[id];
    this.ready = false;
    this.frames = 0;
    this.voice = 0;
    this.connected = 0;
    this.errors = [];
    this.ack = 0;
    this.inB = 0;
    this.outB = 0;
    this.serial = 0;
    this.last = 0;
    this.lastLoaded = -1;
    this.voiceSerial = 0;
    this.go();
  }
  send(data, delayed = true) {
    const ws = this.ws;
    if (ws?.readyState !== 1) return;
    const body = ArrayBuffer.isView(data) ? data : JSON.stringify(data);
    const send = () => {
      if (this.ws === ws && ws.readyState === 1) {
        this.outB += Buffer.byteLength(body);
        ws.send(body);
      }
    };
    if (this.lag && delayed) setTimeout(send, this.lag / 2);
    else send();
  }
  go() {
    this.ready = false;
    this.live = false;
    this.lastLoaded = -1;
    const ws = (this.ws = new WebSocket(this.url, {
      origin: this.origin,
      headers: this.cookie ? { cookie: this.cookie } : {},
      perMessageDeflate: false,
    }));
    ws.on('upgrade', (res) => {
      const id = res.headers['set-cookie']?.[0].split(';')[0];
      if (id) this.cookie = id;
    });
    ws.on('open', () => this.send({ t: 'hi', v: PROTOCOLLO }));
    ws.on('error', (e) => this.errors.push(e.message));
    ws.on('close', (code) => {
      if (this.ws === ws && !this.closed && !this.expected) {
        this.ready = this.live = false;
        this.errors.push('chiusura ' + code);
      }
    });
    ws.on('message', (data, binary) => {
      this.inB += data.length;
      const process = () => {
        if (ws !== this.ws || ws.readyState !== 1) return;
        if (binary && valido(data)) {
          this.voice++;
          return;
        }
        const msg = binary
          ? unpack(data.buffer.slice(data.byteOffset, data.byteOffset + data.length))
          : JSON.parse(data);
        if (msg.t === 'hello') {
          if (!msg.dev) {
            this.errors.push('Richiesto il laboratorio');
            return this.close();
          }
          this.send(
            this.token
              ? { t: 'resume', token: this.token, code: this.code }
              : {
                  t: this.code ? 'join' : 'create',
                  code: this.code,
                  profile: { name: 'Viola Gianni Nina Aldo Rina Dani Bruno Ivo'.split(' ')[this.slot] },
                },
          );
        } else if (msg.t === 'seat') {
          if (this.id && this.id !== msg.id) this.errors.push('posto cambiato');
          this.serial = 0;
          this.id = msg.id;
          this.code = msg.room.code;
          this.token = msg.token;
          this.connected++;
          this.ready = true;
          if (this.audio) {
            this.send({ t: 'listen', value: true, opus: false, muted: [] });
            this.send({ t: 'mic', value: true });
          }
          if (msg.room.phase === 'lobby') this.send({ t: 'ready', value: true });
          this.room(msg.room);
        } else if (msg.t === 'room') this.room(msg);
        else if (msg.t === 'error' || msg.t === 'terminal') this.errors.push(msg.error);
        else if (msg.t === 'metrics') this.metric?.(msg);
        else if (msg.t === 'snap') {
          if (msg.n < this.last && msg.round === this.round) this.errors.push('ordine');
          this.frames++;
          this.last = msg.n;
          this.ack = msg.ack;
          this.z = msg.active;
          const member = msg.players.find((a) => a.id === this.id);
          if (member?.move !== undefined) this.move = member.move;
        }
      };
      if (this.lag) setTimeout(process, this.lag / 2);
      else process();
    });
  }
  room(r) {
    this.info = r;
    this.round = r.round;
    if (r.phase !== 'lobby' && r.round !== this.lastLoaded) {
      this.lastLoaded = r.round;
      this.send({ t: 'loaded', round: r.round });
    }
    if (r.phase === 'intro') this.send({ t: 'vote' });
    this.live = r.phase === 'play';
  }
  step(ms) {
    if (!this.live || !this.ready) return;
    const t = ms / 1000,
      k = this.slot,
      theta = t * 0.78 + k * 2.712;
    const held =
      mask.forward |
      (Math.sin(t * 0.59 + k) > 0.77 ? mask.sprint : 0) |
      ((ms + 170 * k) % 2400 < 130 ? mask.fire : 0);
    this.send({
      t: 'input',
      round: this.round,
      seq: ++this.serial,
      move: this.move,
      mask: held,
      press: this.luce ? mask.torch : 0,
      yaw: (theta % (Math.PI * 2)) - Math.PI,
      pitch: -0.026 + 0.097 * Math.sin(1.34 * t + k),
    });
    this.luce = false;
    // Brevi conversazioni sovrapposte con tratti di tutti i canali aperti.
    if (this.audio && ms >= this.voiceSerial) {
      if (ms % 30000 < 6500 || (ms / 1000 + k * 2.5) % 21 < 4) this.send(comprimi(voices[k], this.serial));
      this.voiceSerial = ms + 39;
    }
  }
  reconnect(waitMs) {
    this.live = this.ready = false;
    this.expected = true;
    this.ws.terminate();
    this.retry = setTimeout(() => {
      this.expected = false;
      this.go();
    }, waitMs);
  }
  close() {
    this.closed = true;
    clearTimeout(this.retry);
    this.send({ t: 'leave' }, false);
    this.ws?.close();
  }
}
