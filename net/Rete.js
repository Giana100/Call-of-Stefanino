import { PerformanceObserver } from 'node:perf_hooks';
import { randomBytes } from 'node:crypto';
import { WebSocketServer, WebSocket } from 'ws';
import { inoltraVoce } from './Fonia.js';
import { Stanze } from './Stanze.js';
import { HZ } from '../src/online/Protocollo.js';
const int = (s, d, min, max) => (Number.isInteger(+s) && +s >= min && +s <= max ? +s : d);
export function locale(h) {
  return /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(h);
}
function bucket(limit, speed) {
  let at = performance.now(),
    units = limit;
  return (cost = 1) => {
    const now = performance.now();
    units = Math.min(limit, units + ((now - at) * speed) / 1000);
    at = now;
    if (units < cost) return false;
    units -= cost;
    return true;
  };
}
const cookie = () => randomBytes(18).toString('base64url');
export function rete(server, opts = {}) {
  const env = process.env,
    production = !!env.DYNO || env.NODE_ENV === 'production';
  const debug = !production && env.LUCO_DEV === '1';
  const extraOrigins = new Set((env.LUCO_ORIGINS || '').split(',').filter((s) => s.startsWith('https://')));
  const hub = new Stanze({
    hold: int(env.LUCO_HOLD, 120, 90, 1800) * 1000,
    abandoned: int(env.LUCO_ABANDON, 240, 90, 3600) * 1000,
    limit: int(env.LUCO_ROOMS, 36, 1, 500),
    capacity: int(env.LUCO_MATCHES, production ? 2 : 8, 1, 128),
    ...opts,
    debug,
  });
  const wss = new WebSocketServer({ noServer: true, perMessageDeflate: false, maxPayload: 4096 });
  const rates = new Map();
  const stats = {
    incoming: 0,
    outgoing: 0,
    errors: 0,
    ticks: 0,
    slips: 0,
    tps: 0,
    peak: 0,
    peakGC: 0,
    peakDelay: 0,
    p95: 0,
    p99: 0,
    dropped: 0,
    cpu: 0,
    up: 0,
    down: 0,
  };
  // Campioni dei soli tempi di calcolo. Una pausa del processo o del GC
  // viene registrata a parte senza raccogliere identificativi dei giocatori.
  const times = [];
  const gc = new PerformanceObserver((list) => {
    for (const e of list.getEntries()) stats.peakGC = Math.max(stats.peakGC, e.duration);
  });
  gc.observe({ entryTypes: ['gc'] });
  const stamp = performance.now();
  let mark = stamp,
    lastIn = 0,
    lastOut = 0,
    oldCpu = process.cpuUsage(),
    last = stamp,
    bank = 0;
  function sample() {
    return {
      rooms: hub.rooms.size,
      running: [...hub.rooms.values()].filter((r) => r.phase === 'play').length,
      players: [...hub.rooms.values()].reduce((s, r) => s + r.online.length, 0),
      peers: wss.clients.size,
      entities: [...hub.rooms.values()].reduce(
        (sum, r) =>
          sum +
          r.players.size +
          (r.game?.count || 0) +
          (r.game?.experience?.orbs?.size || 0) +
          (r.game?.shots?.entities || 0) +
          (r.game?.world?.traffic?.driver?.pool?.filter((p) => p.active).length || 0),
        0,
      ),
      zombies: [...hub.rooms.values()].reduce((s, r) => s + (r.game?.count || 0), 0),
      memoryMB: Math.round(process.memoryUsage().rss / 1048576),
      hz: stats.tps,
      slips: stats.slips,
      errors: stats.errors,
      msMax: stats.peak,
      msP95: stats.p95,
      msP99: stats.p99,
      delayMax: Math.round(stats.peakDelay * 100) / 100,
      gcMax: Math.round(stats.peakGC * 100) / 100,
      droppedMs: Math.round(stats.dropped),
      cpu: stats.cpu,
      txBps: stats.up,
      rxBps: stats.down,
    };
  }
  hub.metrics = sample;
  if (debug) {
    hub.dev = opts.dev;
    hub.auto = opts.auto;
  }
  const step = 1000 / HZ;
  const timer = setInterval(() => {
    const now = performance.now();
    const gap = now - last;
    stats.peakDelay = Math.max(stats.peakDelay, gap - 8);
    bank += gap;
    last = now;
    // Limita il recupero a due turni ravvicinati per non affamare I/O e voce.
    if (bank > step * 8) {
      stats.dropped += bank - step * 8;
      stats.slips++;
      bank = step * 8;
    }
    for (let n = 0; bank >= step && n < 4; n++) {
      const start = performance.now();
      hub.tick();
      const duration = Math.round((performance.now() - start) * 100) / 100;
      times.push(duration);
      stats.peak = Math.max(stats.peak, duration);
      stats.ticks++;
      bank -= step;
    }
    if (now - mark >= 2000) {
      times.sort((a, b) => a - b);
      stats.p95 = times[Math.floor(times.length * 0.95)] ?? 0;
      stats.p99 = times[Math.floor(times.length * 0.99)] ?? 0;
      times.length = 0;
      const seconds = (now - mark) / 1000;
      stats.tps = Math.round((stats.ticks / seconds) * 10) / 10;
      stats.ticks = 0;
      const cpu = process.cpuUsage(oldCpu);
      oldCpu = process.cpuUsage();
      stats.cpu = Math.round((cpu.user + cpu.system) / seconds / 1000) / 10;
      stats.up = Math.round((stats.outgoing - lastOut) / seconds);
      stats.down = Math.round((stats.incoming - lastIn) / seconds);
      lastOut = stats.outgoing;
      lastIn = stats.incoming;
      mark = now;
      if (debug) {
        const metrics = { t: 'metrics', ...sample() };
        for (const s of wss.clients) if (s.peer?.player) s.peer.send(metrics);
      }
    }
  }, 8).unref();
  const report = setInterval(() => {
    if (wss.clients.size || hub.rooms.size || stats.errors)
      console.info('luco ' + JSON.stringify(sample()));
    stats.peak = stats.errors = stats.peakDelay = stats.peakGC = 0;
    for (const [addr, entry] of rates) if (Date.now() - entry.seen > 120000) rates.delete(addr);
  }, 30000).unref();
  const beat = setInterval(() => {
    const now = Date.now();
    for (const socket of wss.clients) {
      const p = socket.peer;
      if (!p) continue;
      if (now - p.last > 16000 || (!p.player && now - p.lastCmd > 300000)) {
        socket.terminate();
        continue;
      }
      if (socket.readyState === WebSocket.OPEN) {
        p.sent = now;
        socket.ping();
      }
    }
  }, 4000).unref();
  wss.on('headers', (headers, req) => {
    if (req.fresh)
      headers.push(
        'Set-Cookie: luco-id=' +
          req.device +
          '; Path=/; Max-Age=172800; HttpOnly; SameSite=Strict' +
          (production ? '; Secure' : ''),
      );
  });
  server.on('upgrade', (req, socket, head) => {
    const fail = (status) =>
      socket.end('HTTP/1.1 ' + status + '\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
    const origin = req.headers.origin || '',
      host = req.headers.host || '';
    const loop =
      locale(host) && ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
    const secure =
      req.socket.encrypted ||
      ((env.DYNO || env.TRUST_PROXY === '1') && req.headers['x-forwarded-proto'] === 'https');
    if (req.url !== '/partita' || req.method !== 'GET') return fail('404 Not Found');
    if ((production && !secure) || (debug && !loop)) return fail('403 Forbidden');
    if (!(
      origin === 'https://' + host ||
      (!production && loop && origin === 'http://' + host) ||
      extraOrigins.has(origin)
    ))
      return fail('403 Forbidden');
    const ip =
      (env.DYNO ? req.headers['x-forwarded-for']?.split(',').at(-1)?.trim() : null) ||
      req.socket.remoteAddress;
    if (!rates.has(ip)) {
      if (rates.size >= 8192) return fail('503 Unavailable');
      rates.set(ip, { handshake: bucket(68, 1), room: bucket(54, 0.58) });
    }
    const limits = rates.get(ip);
    limits.seen = Date.now();
    if (!limits.handshake() || wss.clients.size >= hub.limit * POST_LIMIT + 64)
      return fail('429 Too Many Requests');
    req.device = req.headers.cookie?.match(/(?:^|;\s*)luco-id=([A-Za-z0-9_-]{24})(?:;|$)/)?.[1];
    if (!req.device) {
      req.fresh = true;
      req.device = cookie();
    }
    socket.setNoDelay(true);
    wss.handleUpgrade(req, socket, head, (ws) => {
      const msg = bucket(121, 70),
        control = bucket(44, 13),
        voice = bucket(82, 56);
      const p = (ws.peer = {
        device: req.device,
        last: Date.now(),
        lastCmd: Date.now(),
        sent: Date.now(),
        ping: null,
        close: (code, reason) => ws.close(code, reason),
        get queued() {
          return ws.bufferedAmount;
        },
        send(packet) {
          if (ws.readyState !== WebSocket.OPEN) return;
          if (ws.bufferedAmount > 1048576) {
            ws.terminate();
            return;
          }
          const data =
            typeof packet === 'string' || ArrayBuffer.isView(packet) ? packet : JSON.stringify(packet);
          stats.outgoing += Buffer.byteLength(data);
          ws.send(data);
        },
      });
      ws.on('pong', () => {
        p.last = Date.now();
        p.ping = Math.max(0, p.last - p.sent);
      });
      ws.on('error', () => stats.errors++);
      ws.on('close', () => hub.leave(p));
      ws.on('message', (data, binary) => {
        const now = Date.now();
        stats.incoming += data.length;
        if (binary) {
          if (!voice()) {
            ws.close(4008, 'rate');
            return;
          }
          if (p.player?.mic && p.player.peer === p) inoltraVoce(p.player, data);
          return;
        }
        if (!msg()) {
          ws.close(4008, 'rate');
          return;
        }
        let m;
        try {
          m = JSON.parse(data);
        } catch {
          ws.close(4000, 'invalid');
          return;
        }
        if (m?.t !== 'input' && m?.t !== 'echo' && !control()) return;
        if (['peek', 'create', 'join', 'resume'].includes(m?.t)) {
          limits.seen = now;
          if (!limits.room()) {
            p.send({ t: 'error', error: 'rate' });
            return;
          }
        }
        if (m?.t !== 'echo') p.lastCmd = now;
        try {
          hub.message(p, m);
        } catch (e) {
          stats.errors++;
          console.error('Comando non accettato', e.stack?.slice(0, 570));
          ws.close(4000, 'invalid');
        }
      });
      ws.ping();
    });
  });
  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    gc.disconnect();
    clearInterval(beat);
    clearInterval(report);
    clearInterval(timer);
    for (const s of wss.clients) s.close(1012, 'service restart');
    const reap = setTimeout(() => {
      for (const ws of wss.clients) ws.terminate();
    }, 1500);
    reap.unref();
    wss.close();
  }
  server.once('close', close);
  return { hub, wss, sample, close, production };
}
const POST_LIMIT = 8;
