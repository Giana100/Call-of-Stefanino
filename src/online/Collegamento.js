import { PROTOCOLLO, errori, ROOM_RE } from './Protocollo.js';
import { unpack } from './Pacchetti.js';
const storage = 'stefanino.sessione12';
const key = 'stefanino.riapri',
  tab = 'stefanino.scheda12';
const ticks = () => Math.round(performance.timeOrigin + performance.now());
const size = (m) => m.byteLength ?? new TextEncoder().encode(m).length;
function previous(session = false) {
  try {
    const saved = JSON.parse(session ? sessionStorage.getItem(tab) : localStorage.getItem(storage));
    if (saved?.token && Date.now() - saved.at < 86400000) return saved;
  } catch {}
  return null;
}
export class Collegamento {
  constructor(rx, nodes = []) {
    this.nodes = nodes;
    this.home = nodes[0]?.id;
    this.rx = rx;
    this.prev = previous(true) || previous();
    this.last = 0;
    this.seq = this.delay = this.attempts = 0;
    this.live = false;
    this.busy = false;
    this.stats = {
      ping: 0,
      jitter: 0,
      errors: 0,
      linkErrors: 0,
      inBytes: 0,
      outBytes: 0,
      rx: 0,
      tx: 0,
      size: 0,
    };
    this.me = 0;
    this.offset = 0;
    this.sent = this.got = 0;
    this.since = ticks();
    // Un passaggio da Wi-Fi a rete mobile può lasciare una socket apparentemente
    // aperta. Riprendi subito un tentativo pendente al ritorno della connettività.
    globalThis.addEventListener?.('online', () => {
      if (!this.me || !this.prev || this.closing || performance.now() < this.blockedUntil) return;
      if (!this.busy && !this.live) {
        clearTimeout(this.retry);
        this.resume();
      } else if (this.live) this.echo();
    });
  }
  auto() {
    try {
      return this.prev && sessionStorage.getItem(key) === this.prev.token;
    } catch {
      return false;
    }
  }
  save() {
    const prev = this.prev;
    if (!prev) return;
    prev.at = Date.now();
    try {
      sessionStorage.setItem(tab, JSON.stringify(prev));
      sessionStorage.setItem(key, prev.token);
    } catch {}
    try {
      localStorage.setItem(storage, JSON.stringify(prev));
    } catch {}
  }
  forget(hereOnly = false) {
    try {
      if (!hereOnly && previous()?.token === this.prev?.token) localStorage.removeItem(storage);
    } catch {}
    try {
      sessionStorage.removeItem(key);
      sessionStorage.removeItem(tab);
    } catch {}
    this.prev = null;
  }
  now() {
    return ticks() + this.offset;
  }
  emit(t, data) {
    this.rx({ t, ...data });
  }
  async connect(command) {
    if (location.protocol === 'file:') {
      this.emit('error', { error: 'offline' });
      return;
    }
    // Solo gli indirizzi serviti con questa pagina. Mai dall'invito, dal
    // messaggio di un utente, da un redirect o dal salvataggio del browser.
    const creating = command.t === 'create';
    if (!creating && !ROOM_RE.test(command.code)) return this.emit('error', { error: 'code' });
    const id = creating ? this.home : command.code[0];
    const node = this.nodes.find((n) => n.id === id);
    if (this.nodes.length && !node) return this.emit('error', { error: 'region' });
    const origin = node?.origin || location.origin;
    if (command.t === 'resume' && origin !== (this.prev?.origin || location.origin))
      return this.emit('error', { error: 'region' });
    if (this.busy) return;
    if (this.socket && this.origin !== origin) {
      if (this.me) return;
      this.socket.close();
      this.stop();
    }
    this.origin = origin;
    if (this.live && this.socket?.readyState === 1) {
      this.recovering = command.t === 'resume';
      this.send(command);
      return;
    }
    this.busy = true;
    this.closing = false;
    const url = new URL('/partita', origin);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    clearTimeout(this.retry);
    this.recovering = command.t === 'resume';
    const ws = (this.socket = new WebSocket(url));
    this.emit('network', { status: 'connecting' });
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => {
      if (this.socket === ws) this.send({ t: 'hi', v: PROTOCOLLO });
    };
    ws.onmessage = (e) => {
      if (this.socket !== ws) return;
      this.got += size(e.data);
      const process = () => {
        if (this.socket !== ws) return;
        let data;
        try {
          if (typeof e.data === 'string') data = JSON.parse(e.data);
          else if (new Uint8Array(e.data)[0] === 83) {
            data = unpack(e.data);
            this.stats.size = e.data.byteLength;
          } else {
            this.audio?.(e.data);
            return;
          }
        } catch {
          this.stats.errors++;
          this.send({ t: 'state' });
          return;
        }
        if (data.t === 'hello') {
          this.live = true;
          this.dev = data.dev;
          this.busy = false;
          this.lastPong = ticks();
          clearTimeout(this.handshake);
          this.offset = data.now - ticks();
          this.best = Infinity;
          this.timer = setInterval(() => this.echo(), 1900);
          this.echo();
          this.send(command);
          return;
        }
        this.receive(data);
      };
      if (this.delay) setTimeout(process, this.delay / 2);
      else process();
    };
    ws.onerror = () => {
      if (this.socket === ws) this.stats.linkErrors++;
    };
    ws.onclose = this.disconnected = (e) => {
      if (this.socket !== ws) return;
      this.stop();
      if (this.closing) return;
      if ([4002, 4012, 4013, 4015].includes(e.code)) {
        this.forget(e.code === 4012);
        this.me = 0;
        return this.emit('terminal', { error: e.reason });
      }
      if (this.me && this.prev) {
        const n = ++this.attempts,
          ms = Math.min(5900, 400 * Math.pow(1.47, n - 1));
        this.emit('network', { status: 'retry', attempt: n });
        this.retry = setTimeout(
          () => this.resume(),
          Math.max(ms + Math.random() * 160, (this.blockedUntil || 0) - performance.now()),
        );
      } else this.emit('error', { error: 'connection' });
    };
    this.handshake = setTimeout(() => {
      if (ws === this.socket && !this.live) this.timeout();
    }, 13000);
  }
  timeout() {
    const ws = this.socket;
    if (!ws) return;
    // Non attendere il timeout TCP per ripristinare il posto. Il callback
    // scarta la chiusura tardiva appena la socket è stata sostituita.
    this.disconnected({ code: 4001, reason: 'timeout' });
    ws.close(4001, 'timeout');
  }
  resume() {
    if (this.prev) this.connect({ t: 'resume', code: this.prev.code, token: this.prev.token });
  }
  echo() {
    const ts = ticks(),
      dt = Math.max(1, ts - this.since);
    this.send({ t: 'echo', ts });
    if (dt >= 1000) {
      Object.assign(this.stats, {
        tx: Math.round((1000 * this.sent) / dt),
        rx: Math.round((1000 * this.got) / dt),
      });
      this.since = ts;
      this.sent = this.got = 0;
    }
    if (this.me && this.prev && Date.now() - this.prev.at > 60000) this.save();
    if (this.lastPong && ts - this.lastPong > 14000 && !document.hidden) this.timeout();
  }
  receive(data) {
    if (data.t === 'pong') {
      const ts = ticks(),
        rtt = ts - data.ts,
        stats = this.stats;
      this.lastPong = ts;
      if (rtt < 0 || rtt > 7000) return;
      const jitter = Math.abs((stats.ping || rtt) - rtt);
      stats.ping = rtt;
      stats.jitter += 0.27 * (jitter - stats.jitter);
      if (rtt < this.best * 1.21 + 7)
        this.offset += (data.now + rtt / 2 - ts - this.offset) * (this.best === Infinity ? 1 : 0.29);
      this.best = Math.min(this.best + 0.37, rtt);
      return;
    }
    if (data.t === 'seat') {
      this.recovering = false;
      this.prev = { code: data.room.code, token: data.token, origin: this.origin || location.origin };
      this.me = data.id;
      this.seq = 0;
      this.attempts = 0;
      this.save();
      this.emit('network', { status: 'online' });
    }
    if (data.t === 'error' && this.me && this.recovering && data.error === 'rate') {
      this.blockedUntil = performance.now() + 4750;
      this.timeout();
      return;
    }
    if (
      data.t === 'error' &&
      ['seat', 'expired', 'missing', 'kicked'].includes(data.error) &&
      (this.me || this.recovering)
    ) {
      this.recovering = false;
      this.forget();
      this.me = 0;
      this.emit('terminal', { error: data.error });
      return;
    }
    this.rx(data);
  }
  send(m) {
    const ws = this.socket;
    if (!ws || ws.readyState !== 1 || ws.bufferedAmount > 98304) return false;
    const data = ArrayBuffer.isView(m) ? m : JSON.stringify(m);
    const flush = () => {
      if (ws !== this.socket || ws.readyState !== 1) return;
      this.sent += size(data);
      ws.send(data);
    };
    if (this.delay) setTimeout(flush, this.delay / 2);
    else flush();
    return true;
  }
  act(what, p = {}, round) {
    const seq = ++this.seq;
    this.send({ ...p, t: 'act', seq, do: what, round });
    return seq;
  }
  stop() {
    clearInterval(this.timer);
    clearTimeout(this.retry);
    clearTimeout(this.handshake);
    this.live = this.busy = false;
    this.socket = null;
    this.disconnected = null;
    this.recovering = false;
    this.lastPong = 0;
  }
  leave(explicit = true) {
    this.closing = true;
    if (explicit && this.me) {
      if (this.socket?.readyState === 1) this.socket.send('{"t":"leave"}');
      this.forget();
    }
    this.me = 0;
    this.socket?.close();
    this.stop();
    this.attempts = 0;
  }
}
