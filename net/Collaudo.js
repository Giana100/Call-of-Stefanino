// Strumenti riservati al server di sviluppo in ascolto sul loopback.
import { PROTOCOLLO, mask } from '../src/online/Protocollo.js';
import { sortilegi } from './Malefici.js';
const { min, max, hypot, atan2 } = Math;
function luogo(g, kind) {
  const w = g.world;
  const q = w.interactions.all.find((o) => o.kind === kind || o.id === kind);
  if (q) return q.anchor || q;
  if (kind === 'chest') return w.loot.all[450];
  if (kind === 'lid') return w.under.portals[0];
  if (kind === 'ladder') return w.ladders.outdoor[0].lo;
  return { x: 68.39, z: -137.86 };
}
function vicino(a, o, slot, kind) {
  const cam = a.c.engine.cam,
    s = a.s;
  const m = o.m ?? 1,
    n = o.n ?? 0;
  const u = (slot % 4) * 0.54 - 0.26,
    v = (o.spec ? 1.97 : kind === 'lid' ? 1.09 : 1.23) + Math.floor(slot / 4) * 0.65;
  const x = o.x + m * u + n * v,
    z = o.z - n * u + m * v;
  a.player.moveTo(x, z, atan2(o.x - x, z - o.z), kind === 'chest' || kind === 'lid' ? -0.91 : -0.36);
  a.moveID++;
  a.resetInput(true);
  cam.updateMatrixWorld();
}
function artificial(room, p) {
  const peer = { device: 'lab-' + room.serial, ping: 79, queued: 0, send() {}, close() {}, fake: true };
  room.hub.message(peer, { t: 'hi', v: PROTOCOLLO });
  const i = room.serial % 8;
  room.admit(peer, {
    level: 1 + i * 4,
    profile: {
      name: ['Gino', 'Martina', 'Renzo', 'Caterina', 'Giacomo', 'Dario', 'Mauro', 'Piero'][i],
      outfit: i,
      face: i % 3,
      gear: i % 3,
      hair: (i + 1) % 3,
      accessory: (i + 1) % 3,
      beard: i % 3,
      cloth: ['#3d5747', '#425c67', '#745345', '#818571', '#637767', '#825837', '#696556', '#2c384b'][i],
      vest: i % 2 ? '#312e22' : '#243837',
      accent: i % 2 ? '#9db8aa' : '#de8a41',
    },
  });
  if (!peer.player) return;
  peer.player.ready = true;
  if (room.game) room.loaded(peer.player);
}
export function prova(p, m) {
  const r = p.room,
    g = r.game;
  if (!r.hub.debug || p.id !== r.leader) return;
  if (m.op === 'bots') {
    const count = min(r.settings.max, max(1, Number.isInteger(m.count) ? m.count : 8));
    for (let i = r.players.size; i < count; i++) artificial(r, p);
    r.changed = true;
    return;
  }
  if (m.op === 'leader') {
    r.leader = r.online.find((q) => q !== p && !q.peer.fake)?.id || p.id;
    r.changed = true;
    return;
  }
  if (!g || r.phase !== 'play') return;
  const a = g.actors.get(m.id) || p.actor;
  if (m.op === 'wave' || m.op === 'boss' || m.op === 'load') {
    const wave = Number.isInteger(m.wave) ? min(100, max(1, m.wave)) : 10;
    const id = g.z.physicalId;
    g.game.start(wave);
    g.z.physicalId = id;
    g.spells.reset();
    if (m.op === 'boss') g.game.summon('specchio');
    for (const q of g.people) q.p.state = null;
    if (m.op === 'load') g.stress?.(m.count);
    r.changed = true;
  }
  if (m.op === 'spell' && sortilegi.includes(m.kind)) g.spells.warn(m.kind);
  if (m.op === 'place') {
    const o = luogo(g, m.kind);
    if (m.kind === 'chest') {
      o.open = true;
      o.taken = false;
      o.id = 20;
    }
    for (const a of g.people) vicino(a, o, a.slot, m.kind);
  }
  if (m.op === 'money') for (const q of g.people) q.c.run.economy.balance = 5000;
  if (m.op === 'xp') g.experience?.earn(87);
  if (m.op === 'safe') for (const q of g.people) q.c.run.timer('grace', 240);
  if (m.op === 'down' || m.op === 'all')
    for (const t of m.op === 'all' ? g.people : [a]) {
      t.c.run.timers.grace = 0;
      t.c.run.lives = 0;
      g.damage(t, 10000, 'Collaudo');
    }
  if (m.op === 'weather') g.climate?.force('storm');
}
export function autoInput(p, clock) {
  if (!p.actor || !p.loaded) return;
  const seq = p.actor.received + 1;
  const phase = clock / 30 + p.slot * 17;
  p.actor.input({
    seq,
    yaw: phase % 6.283,
    pitch: -0.14,
    mask: mask.forward | (clock % 60 < 9 ? mask.fire : 0),
    press: 0,
  });
}
