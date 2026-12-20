// Strumenti riservati al server di sviluppo in ascolto sul loopback.
import { PROTOCOLLO, mask } from '../src/online/Protocollo.js';
import { EQUIPMENT } from '../src/sistemi/Dispensa.js';
import { banchi } from '../src/paese/Atlante.js';
import { sortilegi } from './Malefici.js';
const { min, max, hypot, atan2 } = Math;
function luogo(g, kind) {
  const w = g.world;
  const banco = banchi.find((b) => b.id === kind);
  if (banco) return { ...banco, m: Math.cos(banco.yaw), n: Math.sin(banco.yaw) };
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
  if (m.op === 'seme' && r.phase === 'lobby' && Number.isInteger(m.seed)) {
    r.prossimoSeme = m.seed >>> 0;
    return;
  }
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
  if (m.op === 'time' || m.op === 'boss' || m.op === 'load') {
    const sec = Number.isFinite(m.seconds) ? min(3600, max(0, m.seconds)) : 420;
    const id = g.z.physicalId;
    g.carico = null;
    g.game.start(sec, null, {}, g.seed);
    g.elapsed = sec;
    g.z.physicalId = id;
    g.spells.reset();
    if (m.op === 'boss') g.game.summon('specchio');
    for (const q of g.people) q.p.state = null;
    if (m.op === 'load') carico(g, m.count, m.incantesimo);
    r.changed = true;
  }
  if (m.op === 'spell' && sortilegi.includes(m.kind)) g.spells.warn(m.kind);
  // Il controllo a otto parte dal piede di una vera scala. Aggancio,
  // salita e sbarco sono gli stessi della partita e vengono comandati dal client.
  if (m.op === 'scala') {
    const scala = g.world.ladders.outdoor.find((l) => l.id === m.scala);
    if (!scala) return;
    a.player.moveTo(scala.lo.x, scala.lo.z, -scala.angle, 0.15);
    a.s.layer = 0;
    a.s.feet = a.s.groundY = scala.lo.y;
    a.moveID++;
    a.resetInput(true);
    a.c.engine.cam.updateMatrixWorld();
  }
  if (m.op === 'gita') {
    const o = g.world.incontri.attivi.find((o) => o.spec.id === m.kind);
    if (!o || !['gatto', 'idromiele', 'coltello', 'pane', 'scheda', 'custodia'].includes(m.kind)) return;
    for (const q of g.people) {
      if (m.kind === 'idromiele') {
        // Stato appena ferito. Evita che il recupero naturale cominci durante la verifica.
        q.c.run.hp = 38;
        q.c.run.lastDamage = 0;
      }
      vicino(q, { x: o.x, z: o.z, m: o.m, n: o.n }, q.slot, m.kind);
    }
  }
  if (m.op === 'place') {
    const o = luogo(g, m.kind);
    if (m.kind === 'chest') {
      o.open = true;
      o.taken = false;
      o.id = 20;
    }
    for (const a of g.people) vicino(a, o, a.slot, m.kind);
  }
  if (m.op === 'kit' && Number.isInteger(m.item) && EQUIPMENT[m.item]?.food) {
    a.c.loadout.pickup(EQUIPMENT[m.item], a.player, a.c.run);
    if (a.c.loadout.items.includes(m.item)) a.player.equip(m.item, true);
  }
  // Solo loopback. Colloca il collaudatore nella visuale prevista, senza
  // saltare i controlli di distanza e di attivazione del gioco.
  if (m.op === 'visita') {
    const { bosco, tesori } = g.world;
    const o =
      m.kind === 'amico'
        ? bosco.lista.find((q) => q.posto === 'Valeri')
        : m.kind === 'frigo'
          ? tesori.lista.find((q) => q.tipo === 'frigo' && !q.layer && !q.evento)
          : tesori.uscita;
    if (!o || o.layer) return;
    const phi = m.kind === 'frigo' ? o.yaw : 0;
    const x = o.x + Math.sin(phi) * 1.64,
      z = o.z + Math.cos(phi) * 1.64;
    a.player.moveTo(x, z, -phi, m.kind === 'frigo' ? -0.43 : -0.17);
    a.s.layer = 0;
    a.s.feet = a.s.groundY = g.world.level.alt(x, z);
    a.moveID++;
    a.resetInput(true);
    a.c.engine.cam.updateMatrixWorld();
  }
  if (m.op === 'esaurito' && a.life === 'down') a.bleed = 0.06;
  if (m.op === 'colpo' && g.state.phase === 'boss') {
    const t = g.state.boss;
    if (t?.ruolo === 'finale' && t.body && !t.dead) g.z.limbs.apply(t, 1e7, 1, { area: true });
  }
  if (m.op === 'money') for (const q of g.people) q.c.run.economy.balance = 5000;
  if (m.op === 'xp') g.experience?.earn(87);
  if (m.op === 'safe') for (const q of g.people) q.c.run.timer('grace', 240);
  if (m.op === 'down' || m.op === 'all')
    for (const t of m.op === 'all' ? g.people : [a]) {
      // Anche con schivata, immortalità e immunità ai danni già attive.
      if (!t.active) continue;
      t.c.run.timers.grace = 0;
      t.c.run.hp = t.c.run.lives = 0;
      g.aid.down(t);
    }
  if (m.op === 'weather') g.climate.force(m.kind || 'storm');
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

// Saturazione del server di collaudo, inclusi navigazione, radar e clima.
// Il modulo non viene importato nell'applicazione Heroku.
function carico(g, count, incantesimo) {
  const target = [100, 101, 150, 200].includes(count) ? count : 100;
  const actor = g.people.find((a) => a.active);
  if (!actor) return;
  const s = actor.s,
    z = g.z;
  g.orda.activate(s);
  g.orda.primaryTarget = s;
  z.field.update(1 / 30, s);
  g.game.ignoraTempo = true;
  g.game.spawn = Infinity;
  g.game.summon('specchio');
  g.state.timer = 0.01;
  g.market.uav = { x: s.x, z: s.z };
  g.market.radar.start({ duration: 180 });
  g.climate.force('storm');
  for (const a of g.people) a.c.run.timer('grace', 240);
  const create = () => {
    for (let attempt = 0; attempt < 28 && z.count < target; attempt++) {
      const p = g.people[attempt % g.people.length].s;
      z.add(p, g.state.danger);
    }
  };

  g.carico = () => {
    if (g.state.phase !== 'boss' || g.state.boss?.dead) {
      g.carico = null;
      return;
    }
    // La comparsa del boss azzera la rotazione dopo l'avviso iniziale.
    if (incantesimo) {
      if (sortilegi.includes(incantesimo)) g.spells.index = sortilegi.indexOf(incantesimo);
      incantesimo = null;
    }
    // Il boss resta presente per tutta la finestra di misura anche sotto il fuoco dei bot.
    if (g.state.boss.hp < g.state.boss.maxHp * 0.5 && !g.state.boss.downUntil)
      g.state.boss.hp = g.state.boss.maxHp;
    if (z.count < target) create();

    if (g.climate.storm < 5) g.climate.storm = 41;
    for (const a of g.people) if (a.life === 'up') a.c.run.timer('grace', 240);
  };
}
