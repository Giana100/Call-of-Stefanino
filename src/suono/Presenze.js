import { caratteri, passoBoss } from '../notte/Carattere.js';
import { oggetto } from './Dispensa.js';
import { EQUIPMENT } from '../sistemi/Dispensa.js';
const { hypot, min, max, sqrt, abs } = Math;
export function statoMusicale({ boss, mode, phase, team, active }) {
  if (mode === 'over') return 'fine';
  if (mode !== 'night') return mode;
  if (phase === 'rest') return 'sollievo';
  if (boss) return 'boss';
  if (!team) return active > 14 ? 'orda' : 'presenza';
  if (team.ultimo) return 'ultimo';
  if (team.vicini >= 6 || team.inseguono > 8) return 'orda';
  if (team.vicini >= 2 || team.minimo < 5 || team.feriti) return 'caccia';
  if (team.minimo < 18 || team.inseguono) return 'presenza';
  if (team.solo) return 'solo';
  return 'esplora';
}
export const livelli = {
  esplora: [0.04, 0.019],
  solo: [0.12, 0.23],
  presenza: [0.31, 0.37],
  caccia: [0.58, 0.56],
  orda: [0.86, 0.69],
  boss: [1, 0.78],
  ultimo: [0.88, 0.7],
  fine: [0.07, 0.31],
  sollievo: [0.035, 0.155],
};

// Si misura il tragitto effettivo, non il numero di snapshot. Nessun rullo
// di passi quando un pacchetto tarda, un corpo dorme o una replica si riallinea.
export function contatto(mem, s, dt) {
  const d = hypot(s.x - mem.x, s.z - mem.z);
  mem.x = s.x;
  mem.z = s.z;
  mem.attesa = max(0, (mem.attesa || 0) - dt);
  if (
    !Number.isFinite(d) ||
    d > 1.75 ||
    s.dead ||
    s.sleep ||
    s.air ||
    s.climb ||
    s.climbing ||
    s.carriedBy
  ) {
    mem.dist = 0;
    return false;
  }
  mem.dist = (mem.dist || 0) + d;
  const speed = d / max(0.005, dt);
  const stride = (s.crawl ? 0.56 : s.posture ? 0.54 : 0.65) + min(1.11, speed * 0.116);
  if (mem.dist < stride || mem.attesa) return false;
  mem.dist %= stride;
  mem.attesa = 0.176;
  return true;
}
function piede(c, a, d, z) {
  const position = { x: a.x, y: a.y + 0.069, z: a.z };
  const mat = a.layer < 0 ? 'water' : a.layer > 0 ? 'tile' : c.level.surface(a.x, a.z);
  c.audio.play('step', {
    position,
    material: mat,
    intensity: z ? (a.boss ? 0.98 : 0.56) : a.posture ? 0.24 : 0.58,
    rate: z
      ? a.boss
        ? (caratteri[a.id]?.tono ?? 0.54)
        : a.crawl
          ? 0.67
          : 0.745 + 0.055 * (a.type % 5)
      : 1.01,
    reference: z ? (a.boss ? 9 : 3.6) : 3,
    priority: d < 6 ? 5 : 3,
    velocity: { x: a.vx, z: a.vz },
  });
  if (z && a.boss) passoBoss(c.audio, a, position, Math.round(a.walk / Math.PI));
  else if (z && d < 6) c.audio.presa?.('cloth', { position, intensity: 0.24, rate: 0.64 });
}
export function compagno(obj, c, s, dt) {
  const m = (obj.orecchio ??= {});
  const x = c.player.s;
  const d = hypot(s.x - x.x, s.z - x.z);
  const step = contatto(m, s, dt);
  if (d < 25 && s.life === 'up') {
    const p = { x: s.x, y: s.y + 1.27, z: s.z };
    if (step) piede(c, s, d, false);
    if (m.w !== undefined && m.w !== s.weapon) oggetto(c.audio, EQUIPMENT[s.weapon], 'estrai', p);
    if (s.reload >= 0 && m.reload < 0) oggetto(c.audio, EQUIPMENT[s.weapon], 'ricarica', p);
    if (s.action && m.action !== s.action) c.audio.presa?.('latch', { position: p, intensity: 0.39 });
    if (!s.air && m.air)
      c.audio.play('land', {
        position: { ...p, y: s.y + 0.03 },
        material: c.level.surface(p.x, p.z),
        intensity: 0.44,
      });
  }
  m.w = s.weapon;
  m.reload = s.reload;
  m.air = s.air;
  m.action = s.action;
}
export class Presenze {
  constructor() {
    this.orologi = new WeakMap();
    this.passo = 0;
    this.stato = {};
    this.reset();
  }
  reset() {
    this.passo = 0;
    this.stato = {};
    this.orologi = new WeakMap();
    this.hurt = 0;
    this.hp = 1;
    this.rec = 0;
    this.regen = false;
  }
  tick(c, s, dt) {
    const out = this.stato,
      run = c.run,
      z = c.game.zombies;
    if (!run || !run.night) return null;
    const hp = run.hp / run.maxHp;
    this.hurt = max(0, this.hurt - dt);
    this.rec = max(0, this.rec - dt);
    if (hp < this.hp - 0.005) {
      this.hurt = 2.4;
      this.regen = false;
    }
    if (hp > this.hp && this.hp < 0.85 && !this.rec && !this.regen) {
      this.regen = true;
      this.rec = 3;
      c.audio.presa?.('release', { intensity: 0.31, rate: 1.02 });
      c.foley.play('tone', null, 0.3, 1.05, 3, 0.06);
    }
    this.hp = hp;
    let d2 = Infinity,
      near = 0,
      pursuit = 0,
      maxPassi = c.low ? 2 : 4;
    this.passo = max(0, this.passo - dt);
    if (!this.passo) {
      this.passo = 0.069;
      this.quota = maxPassi;
    }
    for (const a of z.actors) {
      if (a.dead || a.sleep || a.dormiente) continue;
      const d = (a.x - s.x) ** 2 + (a.z - s.z) ** 2 + (a.y - s.feet) ** 2;
      d2 = min(d, d2);
      if (d < 8 * 8) near++;
      if (d > 29 * 29) continue;
      if (a.vx * a.vx + a.vz * a.vz > 3 && d < 20 * 20) pursuit++;
      let m = this.orologi.get(a);
      if (!m || m.id !== a.serialNo) {
        m = { id: a.serialNo };
        this.orologi.set(a, m);
      }
      if (contatto(m, a, dt) && (d < 36 || a.boss || this.quota > 0)) {
        if (d >= 36 && !a.boss) this.quota--;
        piede(c, a, sqrt(d), true);
      }
      const arm = a.swing > 0.12 && a.swing < 0.748;
      const mancato = a.assalto?.esito === 2;
      if (mancato && !m.mancato && d < 27 && this.quota > 0) {
        this.quota--;
        c.audio.presa?.('swipe', { position: a, rate: a.boss ? 0.57 : 0.94, intensity: 0.47, priority: 5 });
        c.audio.presa?.('cloth', { position: a, rate: 0.774, intensity: 0.28, delay: 0.085 });
      }
      m.mancato = mancato;
      if (arm && !m.arm && d < 37 && this.quota > 0) {
        this.quota--;
        c.audio.presa?.('jaw', {
          position: { x: a.x, y: a.y + 1.35, z: a.z },
          follow: a,
          rate: a.boss ? 0.47 : 0.66 + 0.04 * (a.serialNo % 5),
          intensity: 0.58,
          priority: 5,
        });
      }
      m.arm = arm;
    }
    let n = 0,
      viventi = 0,
      dist = Infinity,
      feriti = this.hurt > 0;
    const r = c.coop;
    if (r?.members)
      for (const member of r.members.values()) {
        const p = member.last;
        if (!p?.ready) continue;
        n++;
        if (p.life === 'up') viventi++;
        else feriti = true;
        if (p !== r.me && p.life === 'up') {
          dist = min(dist, hypot(p.x - s.x, p.z - s.z));
          if (p.health < 0.26 * (p.max || 100)) feriti = true;
        }
      }
    return Object.assign(out, {
      minimo: sqrt(d2),
      vicini: near,
      inseguono: pursuit,
      feriti,
      solo: dist > 32,
      ultimo: n > 1 && viventi === 1,
      hp,
    });
  }
}
