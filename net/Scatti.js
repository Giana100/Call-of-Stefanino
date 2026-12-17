import { info, horde, pack } from '../src/online/Pacchetti.js';
import { angolo } from '../src/online/Protocollo.js';
const { round } = Math;
const n = (x) => round((x || 0) * 1000) / 1000;
export function giocatore(a) {
  const { s, c, p, stats } = a,
    r = c.run;
  return {
    id: a.id,
    move: a.moveID,
    x: n(s.x),
    y: n(s.feet),
    z: n(s.z),
    yaw: n(angolo(s.yaw)),
    pitch: n(s.pitch),
    crouch: n(s.crouch),
    prone: n(s.prone),
    stamina: n(s.stamina),
    slideTime: n(s.slideTime),
    airJumps: s.airJumps,
    vx: n(s.vx),
    vz: n(s.vz),
    vertical: n(s.vertical),
    sprint: n(s.sprint),
    posture: s.posture,
    slide: n(s.slide),
    vault: n(s.vault),
    air: !s.onGround,
    layer: s.layer,
    climb: s.climbing,
    ads: n(s.ads),
    inspect: n(s.inspect),
    phase: n(s.phase),
    dash: n(s.dashTime),
    weapon: s.weapon,
    reload: n(s.reload),
    fire: a.shot || 0,
    health: n(r.hp),
    max: r.maxHp,
    shield: r.shield,
    life: a.life,
    grace: n(r.timers.grace),
    bleed: n(a.bleed),
    money: r.economy.balance,
    ready: p.loaded,
    action: s.action?.kind || '',
    eye: n(s.eye),
  };
}
export function persona(a) {
  const { c, s } = a,
    r = c.run;
  return {
    consumed: c.loadout.consumed,
    weapons: c.loadout.items,
    tiers: [...c.loadout.levels],
    ammo: s.ammo,
    mag: s.mag,
    lv: r.lv,
    lives: r.lives,
    dashes: r.dashes,
    timers: r.timers,
    level: r.level,
    xp: r.xp,
    combo: r.combo,
    pending: r.pending.length,
  };
}
export function fotografia(sim, p, full = false) {
  if (p.peer.queued > 196608 && !full) {
    p.state = null;
    return;
  }
  const s = sim.state,
    a = p.actor;
  full ||= !p.state || sim.n % 120 === 0;
  if (full) p.state = { z: new Set(), last: new Map() };
  const { z, last } = p.state;
  const spawn = [],
    gone = [],
    updates = [],
    visible = new Set();
  const observer = a.s;
  for (const target of sim.z.actors) {
    const id = target.serialNo,
      dist = (target.x - observer.x) ** 2 + (target.z - observer.z) ** 2;
    const fresh = !z.has(id);
    if (!full && dist > 14400 && !target.boss && !target.dead && !fresh && sim.n % 30 !== (id % 15) * 2) {
      visible.add(id);
      continue;
    }
    visible.add(id);
    if (fresh) spawn.push(info(target));
    const every =
      target.dead || target.boss || dist < 26 ** 2 ? 1 : dist < 50 ** 2 ? 2 : dist < 90 ** 2 ? 4 : 8;
    if (fresh || (sim.n / 2) % every === id % every) updates.push(target);
  }
  for (const k of z) if (!visible.has(k)) gone.push(k);
  p.state.z = visible;
  const delta = (key, obj) => {
    const prev = last.get(key);
    last.set(key, obj);
    if (!prev) return obj;
    const out = {};
    for (const k of Object.keys(obj)) if (prev[k] !== obj[k]) out[k] = obj[k];
    return out;
  };
  const personal = persona(a),
    you = {};
  for (const k of Object.keys(personal)) {
    const sig = JSON.stringify(personal[k]);
    if (last.get(k) !== sig) {
      you[k] = personal[k];
      last.set(k, sig);
    }
  }
  const data = {
    t: 'snap',
    at: sim.room.hub.now(),
    n: sim.n,
    full,
    round: sim.room.round,
    ack: a.ack,
    players: sim.people.map((q) => ({ id: q.id, ...delta(q.id, giocatore(q)) })),
    you,
    time: n(sim.elapsed),
    wave: s.wave,
    phase: s.phase,
    total: s.total,
    active: s.active,
    remaining: s.remaining,
    timer: n(s.timer),
    boss: s.boss
      ? {
          serial: s.boss.serialNo,
          id: s.boss.id,
          name: s.boss.name,
          hp: n(s.boss.hp),
          maxHp: s.boss.maxHp,
          color: s.boss.color,
        }
      : null,
    world: sim.world.packet(p, full),
    spawn,
    gone,
  };
  p.peer.send(pack(data, horde(updates)));
}
