import { GESTO } from '../sistemi/Contatto.js';
import { bestia, scena, faseSalute } from './Morsi.js';
import { wrap } from './Archivio.js';
import { passo } from './Appoggi.js';
const { sin, cos, floor, min, max, hypot, abs } = Math;
const effetti = {
  lambrusco: [0.66, 1.89, 11],
  gorgonzola: [0.45, 1.12, 10],
  pala: [1.4, 1.07, 3],
  pizza: [0.74, 0.89, 4],
  filone: [1.16, 0.84, 1],
  pane: [1.21, 0.74, 9],
  mortadella: [1.58, 1.58, 0],
  grissini: [0.91, 1.32, 5],
  caffe: [0.84, 1.68, 8],
  prosciutto: [1.1, 1.55, 2],
  pecorino: [1.53, 0.89, 4],
  uvetta: [0.59, 0.79, 1],
  schiaccio: [0.87, 1.74, 6],
  cantucci: [0.9, 1.16, 5],
};
const normale = [1, 1, 0];
export function inizio(a) {
  const m = (a.film ??= {});
  const v = wrap(a.seed * 0.10743 + a.volition);
  Object.assign(m, {
    v,
    bias: sin(a.seed * 8.12),
    step: 0.82 + v * 0.31,
    flex: wrap(a.seed * 0.371),
    offset: wrap(a.walkPhase / 6.283),
    clock: 0,
    speed: 0,
    dx: 0,
    dz: 0,
    lastX: a.x,
    lastZ: a.z,
    seen: -5,
    look: false,
    voice: -4,
    shock: -4,
    bump: -4,
    collapse: -4,
    strike: 0,
    beats: 0,
    rebound: 0,
    stage: 0,
    change: -5,
    cast: 0,
    pain: 0,
    stun: 0,
    stood: -4,
    take: 0,
    howl: 0,
    dxHit: 0,
    dzHit: -1,
    dyHit: 0,
    force: 0,
    twist: 1,
    injury: 0,
    fall: 0,
    lean: floor(12 * v),
    ending: 0,
    sweep: 0,
    hand: 0,
    alarm: 0,
    mirror: false,
    gleam: 0.62 + 0.57 * wrap(a.seed * 0.752),
    impactZone: 1,
  });
  a.sees = false;
  a.apparition = false;
  a.lifeAfter = a.boss ? 1.84 : 1.12;
  a.motion?.reset();
  return m;
}
export function colpo(a, amount, zone, opt, detached) {
  const m = a.film;
  if (!m) return;
  const dir = a.body.direction,
    dx = cos(a.yaw) * dir.x - sin(a.yaw) * dir.z,
    dz = sin(a.yaw) * dir.x + cos(a.yaw) * dir.z;
  const [kick, twist, lean] = effetti[opt.weapon] || normale;
  const dose = amount / max(1, a.maxHp),
    push = (opt.push || 0.35) / a.size;
  const force = min(
    2.36,
    (0.42 + min(1, dose * 2.7) + 0.092 * push + 0.059 * m.speed + 0.12 * +a.limp) * kick,
  );
  m.dxHit = dx;
  m.dyHit = dir.y;
  m.dzHit = dz;
  m.force = force;
  m.twist = twist;
  m.impactZone = zone;
  m.lean = lean;
  m.shock = a.age;
  m.take++;
  const az = abs(dx) > 0.54 ? 1 : dz > 0.14 ? 2 : 0;
  m.injury = zone <= 1 ? zone * 4 + (abs(dir.y) > 0.39 ? 3 : az) : 8 + 3 * (zone - 2) + az;
  const lateral = az === 1;
  m.fall = lateral ? (dx > 0 ? 2 : 3) : dz > 0 ? 0 : 1;
  if (m.take % 3 === 2) m.fall += 4;
  if (m.take % 3 === 0) m.fall += 8;
  m.ending = (m.fall + 3 * a.fallStyle + (zone === 0 ? 1 : zone > 3 ? 6 : 0) + lean) % 15;
  m.pain = min(0.73, 0.18 + 0.28 * dose + 0.12 * force);
  // La caduta non deve bloccare la simulazione in movimento. È riservata a chi ha perso
  // l'appoggio oppure a uno stordimento già provocato dall'oggetto.
  if (
    !a.boss &&
    !a.edge &&
    !a.leap &&
    !a.sleep &&
    a.kind !== 'strisciante' &&
    ((a.stun > 0.58 && force > 1.06) || (detached && zone >= 4))
  ) {
    m.collapse = a.age;
    m.rebound = a.crawl ? 0.316 : min(0.63, a.stun * 0.54);
  }
  if (detached) m.hand = a.body.removed[2] ? 1 : 0;
}
export function urto(a, x, z, wall) {
  const m = a.film;
  if (!m || a.dead || a.sleep || a.leap || a.edge || m.bump + 0.56 > a.age || a.age < 0.2) return;
  const n = hypot(x, z);
  if (n < 0.00001) return;
  m.bump = a.age;
  m.brace = wall ? 6 : 7;
  m.braceX = (cos(a.yaw) * x - sin(a.yaw) * z) / n;
  m.braceZ = (sin(a.yaw) * x + cos(a.yaw) * z) / n;
  if (wall && m.collapse + 0.54 > a.age) m.fall = 10;
}
// Orologi con passo della simulazione, indipendenti da visibilità e frequenza della posa.
export function ritmo(a, dt) {
  const m = a.film;
  if (a.dead || !m || dt <= 0) return;
  const dx = a.x - m.lastX,
    dz = a.z - m.lastZ;
  m.lastX = a.x;
  m.lastZ = a.z;
  const d = hypot(dx, dz),
    move = d < 0.65 && !a.edge;
  const gain = 1 - Math.exp(-dt * 11);
  m.dx += ((move ? dx / dt : 0) - m.dx) * gain;
  m.dz += ((move ? dz / dt : 0) - m.dz) * gain;
  m.speed = hypot(m.dx, m.dz) / a.scale;
  const fast = min(1, max(0, (m.speed - 2.7) / 2.1));
  m.stride = a.scale * m.step * (a.crawl || a.type === 5 ? 0.84 : passo(m.speed, 0, fast));
  if (move && d > 0.0001) m.clock += d / m.stride;
  if (a.sees && !m.look && a.age - m.seen > 1.39) {
    m.seen = a.age;
    m.alarm++;
  }
  m.look = !!a.sees;
  if (a.chant > m.howl) {
    m.voice = a.age;
    m.beats++;
  }
  m.howl = a.chant;
  if (a.swing > m.strike) {
    m.sweep++;
    m.hand = a.armLoss ? +a.body.removed[2] : m.sweep % 2;
  }
  m.strike = a.swing;
  if (a.boss) {
    const level = faseSalute(a);
    if (level !== m.stage) {
      m.change = a.age;
      m.stage = level;
    }
    if (!m.stun && a.stun) m.stood = -5;
    if (m.stun && !a.stun) m.stood = a.age;
    m.stun = a.stun;
    if (a.cast && !m.cast) m.beats++;
    m.cast = a.cast;
  }
}
function use(m, entry, t) {
  m.g = entry;
  m.t = entry.loop ? wrap(t) : min(1, max(0, t));
  return entry;
}
export function azione(a, m) {
  const speed = m.speed,
    sec = a.age,
    k = m.v;
  const cycle = m.clock + m.offset;
  const idle = sec * 0.29 * m.gleam + m.offset;
  const shock = sec - m.shock,
    down = sec - m.collapse;
  if (a.boss) {
    const b = scena[a.id] || scena.specchio,
      phase = m.stage;
    const i = phase >= 2 ? 1 : 0;
    const j = ((a.iteration || 1) + floor(k * 6)) % 2;
    if (a.dead) return use(m, b.end[(m.ending + j) % 2], a.death / a.lifeAfter);
    if (a.stun && a.stun > 0.08) return use(m, b.stun[i], min(0.86, shock / 0.58));
    if (a.swing) return use(m, b.strike[(a.attackStyle + i) % 2], 1 - a.swing);
    if (shock < 0.39) return use(m, b.hit[(m.take + i) % 2], shock / 0.39);
    if (a.cast) return use(m, b.cast[(m.beats + i) % 2], a.cast);
    if (sec - m.change < 0.91) return use(m, b.phase[i], (sec - m.change) / 0.91);
    if (sec - m.stood < 0.71) return use(m, b.rise[i], (sec - m.stood) / 0.71);
    if (!a.apparition) {
      if (sec < 0.72) return use(m, b.intro[j], sec / 0.72);
      if (sec < 1.36) return use(m, b.turn[j], (sec - 0.72) / 0.64);
      if (sec < 2.04) return use(m, b.enter[j], (sec - 1.36) / 0.68);
    }
    const line = sec - m.voice;
    if (line < 0.81) return use(m, b.cry[(m.beats + i) % 2], line / 0.81);
    const post = a.activeSkill > 0 && a.pulse > 0;
    if (post) return use(m, b.laugh[(i + m.beats) % 2], 1 - a.pulse);
    if (a.special > 0.84 && a.special < 2.2)
      return use(m, b.taunt[(i + m.beats) % 2], 1 - (a.special - 0.84) / 1.36);
    return speed > 0.17 ? use(m, speed > 2.42 ? b.rush[i] : b.hunt[i], cycle) : use(m, b.still[i], idle);
  }
  const pick = (kind, index = floor(k * bestia[kind].length)) => bestia[kind][index % bestia[kind].length];
  if (a.dead) return use(m, pick('end', m.ending), a.death / a.lifeAfter);
  if (a.sleep) return use(m, pick('belly', 8), 0.143);
  if (a.wake && a.riposo === 6) return use(m, pick('rise'), 1 - a.wake / 0.66);
  if (a.dormiente || (a.riposo && a.wake)) return use(m, pick('still', a.gait), idle * 0.31);
  if (a.vault && !a.edge) return use(m, pick('vault'), a.animazioneVarco || 0);
  if (a.climbing && !a.edge) return use(m, pick('climb'), a.y * 1.45);
  if (a.edge)
    return use(m, pick(a.climbing ? 'climb' : 'vault'), a.climbing ? (a.y - a.edge.y) * 1.45 : a.edge.t);
  if (a.leap) return use(m, pick('vault', 4 + (a.index % 2)), 1 - a.leap / 0.68);
  if (down < m.rebound) return use(m, pick('fall', m.fall), down / m.rebound);
  if (!a.crawl && down < m.rebound + 0.65)
    return use(m, pick('rise', (m.take + a.gait) % 8), (down - m.rebound) / 0.65);
  if (a.swing) {
    if (a.assalto) {
      const { tipo, mano } = a.assalto;
      const variante = a.attackStyle + a.gait;
      if (tipo === GESTO.presa) return use(m, pick('grab', variante % 8), 1 - a.swing);
      const k =
        tipo === GESTO.morso
          ? variante % 2
            ? 4
            : 18
          : tipo === GESTO.porta
            ? mano
              ? 5
              : 0
            : [
                [0, 2, 6, 8, 10, 12, 14, 16],
                [1, 3, 5, 7, 9, 11, 15, 17, 19],
              ][mano][variante % (mano ? 9 : 8)];
      return use(m, pick('strike', k), 1 - a.swing);
    }
    const bite = a.bite,
      grab = !bite && (m.sweep + floor(8 * k)) % 4 === 1;
    const n = bite
      ? m.sweep % 2
        ? 4
        : 18
      : grab
        ? (a.attackStyle + 3 * m.sweep) % 8
        : a.attackStyle + 5 * ((a.gait + m.sweep) % 4);
    return use(m, pick(grab ? 'grab' : 'strike', n), 1 - a.swing);
  }
  if (shock < m.pain) return use(m, pick('hit', m.injury), shock / m.pain);
  if (a.crawl || a.type === 5 || a.type === 3)
    return use(m, pick('belly', a.type === 3 ? 2 : floor(k * 10)), cycle);
  if (a.tripped) return use(m, pick('trip', (m.take + a.gait) % 8), 1 - a.tripped / 0.39);
  if (a.stun || a.confused || sec - m.bump < 0.5 || (shock < m.pain + 0.32 && m.force > 1.05)) {
    const bump = sec - m.bump < 0.5,
      stagger = a.stun || a.confused;
    return use(
      m,
      pick('reel', bump ? m.brace : stagger ? m.lean : (a.runStyle + m.take) % 12),
      bump
        ? (sec - m.bump) / 0.5
        : stagger
          ? wrap(m.offset + (shock < 1.46 ? shock : sec) * 1.32)
          : (shock - m.pain) / 0.32,
    );
  }
  if (sec - m.voice < 0.81) return use(m, pick('cry', (a.index + m.beats) % 10), (sec - m.voice) / 0.81);
  if (sec < 0.59 && !a.apparition) return use(m, pick('turn'), sec / 0.59);
  if (sec - m.seen < 1.13)
    return use(m, pick('see', (a.index + m.alarm) % 10), max(0, sec - m.seen - 0.36) / 0.77);
  if (speed < 0.15) {
    if (a.wobble && sin(sec * 1.73 + a.seed) > 0.58) return use(m, pick('reel'), idle);
    return use(m, pick('still', (floor(k * 15) + floor(sec / 7.4)) % 15), idle);
  }
  const drive =
    a.rush || speed > 4.18
      ? 'charge'
      : speed > 2.29
        ? 'rush'
        : speed > 1.38 && a.intent === 'chase'
          ? 'hunt'
          : 'drag';
  return use(m, pick(drive), cycle);
}
