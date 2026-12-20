import { inviaTesori } from '../src/alba/Bottino.js';
import { aspetto } from '../src/brigata/Aspetto.js';
import { info, horde, pack, subset } from '../src/online/Pacchetti.js';
import { angolo } from '../src/online/Protocollo.js';
const { round } = Math;
const n = (x) => round((x || 0) * 1000) / 1000;
import { pacco as paccoBosco } from '../src/boscaioli/Stato.js';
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
    rimbalzi: s.rimbalzi,
    corsaMuro: n(s.corsaMuro),
    vx: n(s.vx),
    vz: n(s.vz),
    vertical: n(s.vertical),
    sprint: n(s.sprint),
    posture: s.posture,
    slide: n(s.slide),
    vault: n(s.vault),
    glideTime: n(s.glideTime),
    wading: !!s.wading,
    tVault: n(s.traverse?.t),
    hold: s.traverse?.entry
      ? [
          s.traverse.entry.mode,
          s.traverse.entry.n,
          n(s.traverse.axis),
          n(s.traverse.at),
          ...s.traverse.focus.toArray().map(n),
        ]
      : null,
    hand: s.action?.world ? s.action.world.toArray().map(n) : null,
    ladderPhase: s.climbing ? c.ladders.mode : '',
    ladderU: s.climbing ? n(c.ladders.u) : 0,
    ladderH: s.climbing ? n(c.ladders.height) : 0,
    ladderDir: s.climbing ? c.ladders.move : 0,
    ladderFast: !!(s.climbing && c.ladders.fast),
    ladderUp: !!(s.climbing && c.ladders.up),
    air: !s.onGround,
    layer: s.layer,
    climb: s.climbing,
    ads: n(s.ads),
    inspect: n(s.inspect),
    rare: s.inspect > 0 && s.rare ? 1 : undefined,
    phase: n(s.phase),
    dash: n(s.dashTime),
    weapon: s.weapon,
    aspetto: aspetto(s),
    reload: n(s.reload),
    fire: a.shot || 0,
    bread: !!r.timers.bread,
    health: n(r.hp),
    max: r.maxHp,
    shield: r.shield,
    armor: !!r.timers.armor,
    life: a.life,
    grace: n(r.timers.grace),
    bleed: n(a.bleed),
    ritorno: n(a.ritorno),
    limit: a.limit || 0,
    help: a.helping || 0,
    helper: a.helper || 0,
    progress: a.helping ? n(a.aidTime / a.duration) : 0,
    carry: a.carry || 0,
    carriedBy: a.carriedBy || 0,
    money: r.economy.balance,
    ready: p.loaded,
    action: s.action?.kind || s.rapida?.kind || '',
    rapido: s.rapida?.id ?? -1,
    torcia: !!s.torcia,
    cambio: n(s.swap),
    doing: s.action ? n(s.action.t / s.action.duration) : n(s.rapida?.t),
    ladder: s.climbing ? c.ladders.list.indexOf(c.ladders.active) : -1,
    eye: n(s.eye),
  };
}
export function persona(a) {
  const { c, s } = a,
    r = c.run;
  return {
    hint: a.hint || 0,
    consumed: c.loadout.consumed,
    weapons: c.loadout.items.slice(),
    scorte: { ...c.loadout.reserve },
    bombe: [...c.loadout.granate, ...c.loadout.qualita, c.loadout.selezione],
    tiers: [...c.loadout.levels],
    ammo: s.ammo,
    mag: Object.fromEntries(c.loadout.items.concat(s.weapon).map((id) => [id, s.mag[id]])),
    portate: a.portate,
    gruppo: s.gruppo,
    corazza: r.corazza,
    lv: r.lv,
    cimeli: r.cimeli,
    aiuto: r.aiuto,
    idromiele: r.idromiele || 0,
    offertaUsata: !!r.offertaUsata,
    earned: r.economy.earned,
    speedBonus: r.teamSpeed || 1,
    damageBonus: r.teamDamage || 1,
    hand: r.hand
      ? {
          id: a.offerID,
          special: r.hand.special,
          level: r.hand.level,
          cards: r.hand.cards.map((x) => x.id),
        }
      : null,
    rerolls: r.rerolls,
    freeRolls: r.freeRolls,
    lives: r.lives,
    dashes: r.dashes,
    timers: r.timers,
    level: r.level,
    xp: r.xp,
    combo: r.combo,
    pending: r.pending.length,
    reach: s.action?.world
      ? [s.action.kind, n(s.action.t), s.action.duration, ...s.action.world.toArray().map(n)]
      : null,
    steps: s.climbing
      ? [c.ladders.mode, c.ladders.up, n(c.ladders.u), n(c.ladders.height), s.autoDescend]
      : null,
  };
}
export function sequenza(sim) {
  return {
    piazza: sim.game.piazza?.quadro(),
    players: sim.people.map(giocatore),
    zombies: horde(sim.z.actors),
  };
}
export function fotografia(sim, p, full = false, batch = null) {
  if (p.peer.queued > 196608 && !full) {
    p.state = null;
    return;
  }
  const s = sim.state,
    a = p.actor;
  // Aggiornamento periodico sfalsato tra i posti. I dati di creazione
  // degli infetti già ricevuti sono immutabili. Non si riusano mai alla
  // prima connessione, al recupero esplicito o dopo un salto di coda.
  const known = !full && p.state && sim.n % 120 === p.slot * 14 ? p.state.z : null;
  full ||= !p.state || !!known;
  if (full) p.state = { z: new Set(), last: new Map() };
  const { z, last } = p.state;
  const spawn = [],
    gone = [],
    updates = [],
    visible = new Set();
  let reduced = 0;
  const observer =
    a.life === 'dead' ? sim.actors.get(a.observe)?.s || sim.people.find((q) => q.active)?.s || a.s : a.s;
  for (let i = 0; i < sim.z.actors.length; i++) {
    const target = sim.z.actors[i];
    if (!target.dead && target.simulation >= 2) reduced++;
    const id = target.serialNo,
      dist = (target.x - observer.x) ** 2 + (target.z - observer.z) ** 2;
    const fresh = !z.has(id);
    visible.add(id);
    if (fresh) spawn.push(known?.has(id) ? [id] : info(target));
    // Un solo divisore per distanza. Due filtri in cascata ridurrebbero a
    // un aggiornamento ogni otto secondi la cadenza oltre i 120 metri.
    const every =
      target.dead || target.boss || dist < 26 ** 2
        ? 1
        : dist < 50 ** 2
          ? 2
          : dist < 90 ** 2
            ? 4
            : dist < 120 ** 2
              ? 8
              : 15;
    if (fresh || (sim.n / 2) % every === id % every) updates.push(batch ? i : target);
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
    players: (batch?.players || sim.people.map(giocatore)).map((q) => ({ id: q.id, ...delta(q.id, q) })),
    you,
    time: n(sim.elapsed),
    seconds: n(s.seconds),
    danger: n(s.danger),
    chapter: s.chapter,
    finale: s.finale,
    scelta: s.scelta,
    secondaAlba: n(s.secondaAlba),
    estratto: s.estratto,
    phase: s.phase,
    ritmo: sim.game.regia.codice,
    active: s.active,
    reduced,
    timer: n(s.timer),
    boss: s.boss
      ? {
          ...(s.phase === 'warning'
            ? {
                line: s.boss.line,
                ability: s.boss.ability,
                mutation: s.boss.mutation,
                iteration: s.boss.iteration,
                duration: sim.game.config.warningSeconds,
                x: s.boss.x,
                y: s.boss.y,
                z: s.boss.z,
              }
            : {}),
          serial: s.boss.serialNo,
          richiamo: s.boss.special == null ? undefined : n(s.boss.special),
          id: s.boss.id,
          name: s.boss.name,
          ruolo: s.boss.ruolo,
          volto: s.boss.volto,
          hp: n(s.boss.hp),
          maxHp: s.boss.maxHp,
          color: s.boss.color,
          scale: s.boss.scale,
          phase: s.boss.downUntil ? 0 : sim.spells.reprise ? 2 : 1,
        }
      : null,
    piazza: batch?.piazza ?? sim.game.piazza?.quadro(),
    flights: sim.shots.packet(p, observer, full),
    sky: sim.climate.packet(p, full),
    market: sim.market.packet(),
    orbs: sim.experience.packet(p),
    spell: sim.spells.active,
    cast: sim.spells.cast,
    world: sim.world.packet(p, full),
    fiera: inviaTesori(sim.world.tesori, last, full, sim.n),
    guida: s.finale ? sim.guida() : undefined,
    bosco: paccoBosco(sim.world.bosco, a, observer, last, full, sim.n),
    spawn,
    gone,
  };
  p.peer.send(pack(data, batch ? subset(batch.zombies, updates) : horde(updates)));
}
