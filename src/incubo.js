import { andatura, richiamo } from './notte/Carattere.js';
import * as T from 'three';
import { attacca, interrompi, distanzaAssalto, orienta } from './sistemi/Contatto.js';
import { inizio, ritmo, urto } from './moto/RegoleOrda.js';
import { WAVE_CONFIG } from './sistemi/bilanciamento.js';
import { ZombieAIController, chooseType } from './sistemi/ZombieAIController.js';
import { LimbDamageSystem } from './sistemi/LimbDamageSystem.js';
import { RegiaOrda } from './sistemi/RegiaOrda.js';
import { HordeDirector, mutateBoss } from './sistemi/HordeDirector.js';
export { WAVE_CONFIG };
import { FlowField } from './infettiNav.js';
import { CharacterVariantSystem } from './infettiRig.js';
export { CharacterVariantSystem };

const { min, max, sin, cos, hypot, exp } = Math;
export const BOSSES = [
  {
    id: 'specchio',
    name: 'Stefanino · Il doppio',
    line: 'Ti sei vestito proprio come me.',
    color: '#ff9047',
    ability: 'Specchio rotto',
  },
  {
    id: 'campanaro',
    name: 'Il Campanaro',
    line: 'Son già le sei. Da trent’anni.',
    color: '#ffc85c',
    ability: 'Rintocco',
  },
  {
    id: 'merenda',
    name: 'Il Re della Merenda',
    line: 'Il conto lo segno a te, vero?',
    color: '#b7ec57',
    ability: 'L’ultimo boccone',
  },
  {
    id: 'edicola',
    name: 'La Prima Pagina',
    line: 'Edizione straordinaria. Sei rimasto solo!',
    color: '#5eeae6',
    ability: 'Fuori stampa',
  },
  {
    id: 'nebbia',
    name: 'La Nebbia del Mulinaccio',
    line: 'La strada è sempre la stessa. O forse no?',
    color: '#c4a0ff',
    ability: 'Smarrito',
  },
];

export class WaveManager {
  constructor(config = WAVE_CONFIG) {
    this.config = config;
  }
  count(wave) {
    const p = this.config.population;
    for (let i = 1; i < p.length; i++) {
      const [a, n] = p[i - 1],
        [b, m] = p[i];
      if (wave <= b) return Math.round(n + ((m - n) * (wave - a)) / (b - a));
    }
    const [last, total] = p.at(-1);
    return total + 6 * (wave - last);
  }
  create(wave) {
    wave = max(1, Math.floor(Number(wave) || 1));
    const total = this.count(wave);
    return { wave, total, remaining: total, active: 0, boss: null, timer: 0, phase: 'wave' };
  }
}

// Shuffle bag. A forced selection is consumed from the bag when present.
export class BossManager {
  constructor(rng = Math.random) {
    this.random = rng;
    this.clear();
  }
  clear() {
    this.bag = [];
    this.last = null;
    this.seen = new Map();
  }
  next(id) {
    if (!this.bag.length) this.bag = BOSSES.slice();
    const options = this.bag.filter((v) => v !== this.last);
    const choice =
      BOSSES.find((v) => v.id === id) || options[Math.floor(this.random() * options.length)] || this.bag[0];
    this.last = choice;
    this.bag = this.bag.filter((v) => v !== choice);
    return choice;
  }
  prepare(wave, id) {
    const picked = this.next(id),
      previous = this.seen.get(picked.id) || { count: 0 };
    const current = mutateBoss(picked, wave, previous.count);
    if (previous.mutation && previous.mutation === current.mutation?.id)
      Object.assign(current, mutateBoss(picked, wave, previous.count + 1), {
        iteration: previous.count + 1,
      });
    return current;
  }
  appeared(boss) {
    this.seen.set(boss.id, { count: boss.iteration, mutation: boss.mutation?.id });
  }
}
export class ZombieManager {
  constructor(engine, level, emit, rng, limit) {
    this.engine = engine;
    this.level = level;
    this.rng = rng;
    this.emit = emit;
    this.limit = limit;
    this.field = new FlowField(level);
    // La stessa istanza grafica può mostrare anche una partita da otto.
    const capacity = !engine.rig && engine.renderer ? Math.max(228, limit + 10) : limit + 10;
    this.rig = engine.rig || new CharacterVariantSystem(engine, capacity);
    this.actors = [];
    this.rig.alt = (a, x, z) => this.paths?.floor(x, z, a) ?? level.alt(x, z);
    this.ai = new ZombieAIController(this);
    this.limbs = new LimbDamageSystem(this);
    this.director = new HordeDirector();
    this.pool = Array.from({ length: capacity }, () => ({}));
    this.clear();
  }
  clear() {
    this.pool.push(...this.actors);
    this.actors.length = 0;
    this.rig.hide();
    this.rig.physics.reset();
    this.ai.reset();
    this.director.clear();
    this.navTarget = this.presagio = null;
    this.field.clear();
    this.time = 0;
    this.cooldown = 0;
    this.shout = 1.85;
    this.physicalId = this.serial = 0;
    this.player = null;
    this.flash = 0;
  }
  get count() {
    let n = 0;
    for (const a of this.actors) if (!a.dead) n++;
    return n;
  }
  add(p, wave, boss = null, placement = null, forced = null) {
    const rnd = this.rng;
    if (!this.pool.length) return null;
    const first = wave === 1;
    const pos =
      placement ||
      this.field.pick(
        this.navTarget || p,
        this.actors,
        boss ? 10 : first ? 8 : 10,
        boss ? 16 : first ? 17 : 23,
        rnd,
      );
    if (!pos) return null;
    const a = this.forma(
      this.pool.pop(),
      p,
      wave,
      boss,
      pos,
      forced,
      rnd,
      boss ? this.serial : ++this.serial,
    );
    a.serialNo = ++this.physicalId;
    this.team?.spawn(a);
    this.ai.nasce(a, p, !placement);
    inizio(a);
    this.actors.push(a);
    return a;
  }
  // I personaggi estranei all'orda non sottraggono posti agli infetti,
  // non ricevono collisioni e non avanzano il seme della simulazione.
  forma(oggetto, p, wave, boss, pos, forced, rnd, index) {
    const first = wave === 1;
    const stage = min(5, Math.floor(wave / 5));
    const chosen = chooseType(wave, rnd, boss ? 0 : (forced ?? this.forceType));
    const type = chosen.index;
    const scale = boss
      ? 1.19 + stage * 0.057 + (boss.id === 'merenda' ? 0.11 : 0)
      : 0.93 + rnd() * 0.13 + (type === 2 ? 0.13 : 0);
    const hp = boss
      ? Math.round(
          (280 + wave * 36 + Math.sqrt(wave) * 24) *
            (boss.mutation?.boost || 1) *
            (1 + 0.07 * ((boss.iteration || 1) - 1)),
        )
      : Math.floor((42 + wave * 3.2) * chosen.hp * (this.redMoon ? 1.26 : 1));
    const x = pos.x,
      z = pos.z;
    const actor = Object.assign(oggetto, {
      id: boss?.id || 'luco-' + index,
      name: boss?.name || chosen.name,
      color: boss?.color || chosen.color,
      line: boss?.line || '',
      ability: boss?.ability || '',
      type,
      stage,
      wave,
      boss: !!boss,
      mutation: boss?.mutation?.id || '',
      iteration: boss?.iteration || 1,
      dead: false,
      hp,
      maxHp: hp,
      scale,
      size: boss?.id === 'merenda' ? 1.31 : chosen.width * (0.93 + rnd() * 0.14),
      x,
      z,
      y: this.level.alt(x, z),
      yaw: Math.atan2(p.x - x, p.z - z),
      tx: x,
      tz: z,
      vx: 0,
      vz: 0,
      pace:
        (first ? 0.92 : 1.04 + min(1.83, wave * 0.073)) *
        (boss ? 1.17 : chosen.pace * (0.91 + rnd() * 0.22)) *
        (this.redMoon ? 1.18 : 1),
      seed: rnd() * 50,
      walk: rnd() * 6,
      step: 0,
      aim: 0,
      cool: 1,
      flinch: 0,
      pulse: 0,
      swing: 0,
      assalto: null,
      birth: 0,
      special: 2.75 + 2 * rnd(),
      cast: 0,
      activeSkill: 0,
      lost: 0,
      bash: 0,
      stuck: 0,
      recoveryAt: 0,
      age: 0,
      death: 0,
      ghost: 0,
      detail: false,
      index,
      style: type ? chosen.style : Math.floor(rnd() * 7),
      skin: Math.floor(rnd() * 5),
      pose: Math.floor(rnd() * 5),
      lastX: x,
      lastZ: z,
      playerDistance: hypot(p.x - x, p.z - z),
    });
    this.ai.init(actor, chosen, p, wave, rnd);
    this.limbs.init(actor);
    actor.piastre =
      !actor.boss && actor.kind === 'muratore' && wave >= 3 ? Math.min(3, 1 + Math.floor(wave / 6)) : 0;
    if (actor.piastre) actor.armor = 0.49;
    actor.layer = pos.layer ?? this.navTarget?.layer ?? 0;
    actor.y = pos.y ?? this.paths?.floor(actor.x, actor.z, actor) ?? actor.y;
    actor.translucent = false;
    return actor;
  }
  disegna(p) {
    const extra = this.piazza?.azioni;
    if ((!extra?.length && !this.figura && !this.presagio) || !this.engine.renderer)
      return this.rig.draw(this.actors, p, this.time);
    const tutti = (this.folla ??= []);
    tutti.length = 0;
    tutti.push(...this.actors);
    if (this.figura) tutti.push(this.figura);
    if (this.presagio) tutti.push(this.presagio);
    for (let q of extra || []) {
      if (q.fine || !['amico', 'corteo', 'retro', 'ieri'].includes(q.k)) continue;
      if (tutti.length >= this.rig.capacity || hypot(p.x - q.x, p.z - q.z) > 155) continue;
      const memoria = q.k === 'retro' || q.k === 'ieri';
      const ombra = q.k === 'ieri',
        info = q.info;
      let a = q.comparsa;
      if (!a) {
        const tipo = memoria ? info[3] : info[1];
        let stato = q.id;
        const rnd = () => (stato = (Math.imul(stato, 1664525) + 1013904223) >>> 0) / 4294967296;
        a = q.comparsa = this.forma({}, p, 3, null, q, tipo || 0, rnd, 10000 + q.id);
        a.serialNo = 1000000 + q.id;
        a.birth = 1;
        a.sleep = false;
        a.downed = 0;
        a.skin = memoria ? (ombra ? info[1] : (info[5] ?? info[1])) : info[0];
        a.scale = memoria ? info[0] : info[2];
        a.style = (memoria ? info[4] : info[5]) ?? a.style;
        if (!memoria && info[3] && info[6]) {
          a.id = info[6];
          a.boss = true;
        }
        a.translucent = memoria;
        inizio(a);
      }
      const dt = max(0, min(0.125, q.t - a.age));
      a.walk += hypot(a.x - q.x, a.z - q.z) * 4.5;
      a.x = q.x;
      a.y = q.y;
      a.z = q.z;
      a.yaw = q.yaw;
      a.age = q.t;
      a.aim = q.k === 'amico' ? 0.67 : 0;
      if (ombra) a.scale = info[0] * max(0.012, 1 - (q.t / q.vita) ** 3);
      a.playerDistance = hypot(p.x - a.x, p.z - a.z);
      ritmo(a, dt);
      tutti.push(a);
    }
    this.rig.draw(tutti, p, this.time);
  }
  collect(p, dt) {
    this.time += dt;
    this.cooldown -= dt;
    this.shout -= dt;
    this.flash = max(0, this.flash - dt);
    this.director.tick(dt);
    this.ai.tick(dt, p);
    this.rig.stepPhysics(dt, this.level, this.paths);
    if (this.team) this.team.prepare(dt, p);
    else {
      this.navTarget = this.paths?.anchor(p) ?? p;
      this.field.update(dt, this.navTarget);
    }
    for (let i = this.actors.length - 1; i >= 0; i--) {
      const a = this.actors[i];
      if (a.dead) {
        a.death += dt;
        if (a.death > a.lifeAfter) {
          this.actors.splice(i, 1);
          this.pool.push(a);
        }
      } else {
        a.step -= dt;
        a.age += dt;
        a.birth = min(1, a.birth + dt * 2.8);
        const follow = this.team?.target(a) || p;
        a.playerDistance = hypot(a.x - follow.x, a.z - follow.z);
        this.ai.step(a, dt);
        if (!a.regia) this.ai.schedule(a, follow);
      }
    }
    this.team?.primary(p);
  }
  skill(a, p) {
    a.cast = 0;
    a.pulse = 1;
    a.activeSkill = 1.85 + a.stage * 0.21;
    a.special = 7.6 - min(4, a.wave * 0.145) + this.rng() * 1.7;
    switch (a.id) {
      case 'specchio':
        // An echo remains at the original position, while the double
        // reappears on another reachable branch of the same street network.
        {
          const pos = this.field.pick(this.navTarget || p, this.actors, 5.8, 9.5, this.rng);
          if (pos) {
            a.ghostX = a.x;
            a.ghostZ = a.z;
            a.ghostY = a.y;
            a.ghost = 1.6;
            a.x = pos.x;
            a.z = pos.z;
            a.layer = this.navTarget?.layer || 0;
            a.y = this.paths?.floor(a.x, a.z, a) ?? this.level.alt(a.x, a.z);
            a.step = 0;
            a.cool = 0.92;
            a.vx = a.vz = 0;
          }
        }
        break;
      case 'campanaro':
        for (const b of this.actors) if (!b.dead && !b.boss) b.activeSkill = 2.65 + a.stage * 0.32;
        break;
      case 'merenda':
        a.hp = min(a.maxHp, a.hp + Math.round(a.maxHp * 0.052));
        break;
      case 'edicola':
        for (const b of this.actors)
          if (!b.dead && !b.boss && hypot(a.x - b.x, a.z - b.z) < 12) {
            b.hp = min(b.maxHp, b.hp + b.maxHp * 0.38);
            b.pulse = 0.65;
          }
        break;
      case 'nebbia':
        for (const b of this.actors) if (!b.dead) b.ghost = 1.85 + a.stage * 0.22;
        break;
    }
    if (a.mutation === 'echo') this.ai.call(a, 'howl', 28, 4.1);
    if (a.mutation === 'frost' && this.effects) this.effects.timer('frost', 3);
    if (a.mutation === 'lantern') for (const b of this.actors) if (!b.boss && !b.dead) b.rush = 1.7;
    if (a.mutation === 'crust') a.hp = min(a.maxHp, a.hp + a.maxHp * 0.028);
    this.emit('ability', eventData(a));
  }
  move(a, p, dt) {
    if (a.regia) {
      interrompi(a);
      a.cast = a.leap = a.above = 0;
      return;
    }
    if (a.downUntil && this.team) {
      a.downed = 1;
      return;
    }
    let dx = p.x - a.x,
      dz = p.z - a.z,
      d = a.playerDistance;
    a.flinch = max(0, a.flinch - dt * 5);
    a.pulse = max(0, a.pulse - dt * 1.08);
    a.ghost = max(0, a.ghost - dt);
    a.activeSkill = max(0, a.activeSkill - dt);
    a.cool -= dt;
    if (a.honey || a.baked || a.frozen) {
      a.vx = a.vz = a.impulseX = a.impulseZ = 0;
      a.rush = a.leap = 0;
    }
    if (a.baked || a.frozen) {
      interrompi(a);
      a.cast = a.chant = 0;
      return;
    }
    if (!a.honey && this.paths?.advance(a, p, dt, this)) return;
    if (a.boss && !a.stun && !a.disarmato && !a.swing) {
      const cue = this.team && !a.echo && a.special >= 0.84;
      a.special -= dt * richiamo(a);
      if (cue && a.special < 0.84) this.emit('omen', eventData(a));
      if (a.special < 0.84) a.cast = min(1, 1 - a.special / 0.84);
      if (a.special <= 0) {
        this.skill(a, p);
        return;
      }
    }
    if (!a.sleep && !a.dormiente && this.shout <= 0 && d < 8 && a.age > 1) {
      this.shout = 2.25 + this.rng() * 4.35;
      a.film.voice = a.age;
      a.film.beats++;
      this.emit('groan', eventData(a));
    }
    // Recover a lost pursuer only after it leaves the player's field or
    // the player fast-travels. Never walk an NPC through a closed gate.
    // La seconda fila può restare ferma a lungo pur vedendo il giocatore.
    // Controlla i dispersi a intervalli sfalsati e mai durante un attacco.
    if (
      !a.edge &&
      !a.swing &&
      !a.sleep &&
      !a.dormiente &&
      !a.stun &&
      !a.wake &&
      (d > 52 ||
        (!a.sees && (a.lost > 4.7 || a.stuck > 7.2 || (a.age > 21 && a.age - a.ultimoContatto > 18)))) &&
      a.age >= a.recoveryAt &&
      (!this.paths || this.paths.canRecover(a, p)) &&
      this.canRelocate(a, p, d)
    ) {
      const pos = this.field.pick(this.navTarget || p, this.actors, 16, 24, this.rng);
      if (
        pos &&
        !this.osservato(
          {
            ...pos,
            scale: a.scale,
            layer: this.navTarget?.layer || 0,
            y: this.paths?.floor(pos.x, pos.z, this.navTarget || a) ?? this.level.alt(pos.x, pos.z),
          },
          p,
          12,
        )
      ) {
        a.x = pos.x;
        a.z = pos.z;
        a.layer = this.navTarget?.layer || 0;
        a.y = this.paths?.floor(a.x, a.z, a) ?? this.level.alt(a.x, a.z);
        a.lastX = a.x;
        a.lastZ = a.z;
        a.stuck = a.lost = a.vx = a.vz = a.step = a.birth = 0;
        a.recoveryAt = a.age + 17.4;
        a.percorso = a.pista = a.indizio = a.visto = a.sentito = null;
        a.attesa = 0;
        a.sees = false;
        a.ultimoContatto = a.age;
        this.ai.nasce(a, p);
        a.cool = 1;
        return;
      }
    }
    const range = distanzaAssalto(a),
      near = d < range + 0.286;
    attacca(this, a, p, dt);
    const reachable =
      near &&
      a.sees &&
      Math.abs(a.y - (p.feet ?? a.y)) < 1.15 &&
      a.layer === (p.layer || 0) &&
      !a.sleep &&
      !a.wake;
    dx = a.tx - a.x;
    dz = a.tz - a.z;
    const r = hypot(dx, dz);
    const gait = 1 + 0.135 * sin(a.walk * 2 + a.seed) + 0.075 * sin(a.age * 2.7);
    let speed =
      a.pace *
      (a.boss ? andatura(a, d) : 1) *
      a.speedFactor *
      gait *
      (a.activeSkill > 0 && !a.boss ? 1.42 : 1) *
      (1 - 0.55 * a.flinch) *
      (1 - 0.89 * a.cast);
    if (r < 0.015 || (reachable && d < range * 0.786)) speed = 0;
    if (a.assalto) speed *= a.swing > 0.76 ? 0.329 : a.swing < 0.17 ? 0.246 : 0;
    if (a.type === 3 || a.id === 'nebbia') speed *= 1 + 0.22 * sin(a.age * 2.2);
    if (a.type === 4) speed *= 1 + 0.53 * max(0, sin(a.age * 4));
    const factor = speed / max(0.13, r);
    let vx = dx * factor,
      vz = dz * factor,
      open = 1,
      sidestep = 0;
    // Local avoidance in a small, capped active pool. Bosses get priority.
    for (const b of this.director.neighbors(a)) {
      const x = a.x - b.x,
        z = a.z - b.z,
        sep = 0.34 * (a.scale + b.scale),
        distance2 = x * x + z * z;
      if (!a.boss && distance2 < (sep + 0.23) ** 2 && b.playerDistance < d - 0.075) {
        // Slow before reaching another back instead of compressing the line.
        const facing = -(x * dx + z * dz);
        if (facing > r * sep * 0.51) {
          const gap = max(0.035, (Math.sqrt(distance2) - sep) * 4.3);
          if (gap < open) {
            open = gap;
            const side = z * dx - x * dz;
            sidestep = Math.abs(side) > 0.036 * r ? Math.sign(side) : a.volition > 0.5 ? 1 : -1;
          }
        }
      }
      if (distance2 >= sep * sep) continue;
      const length = Math.sqrt(distance2) || 0.0001;
      const force = ((sep - length) * (a.boss ? 5 : b.boss ? 17 : 11)) / length;
      vx += x * force;
      vz += z * force;
    }
    vx -= (1 - open) * dx * factor;
    vz -= (1 - open) * dz * factor;
    if (sidestep && a.sees && d < 7 && d > range * 0.76 && a.intent === 'chase') {
      // Chi segue devia verso la spalla libera invece di fare la coda.
      const drift = (1 - open) * factor * sidestep * 0.77;
      vx -= drift * dz;
      vz += drift * dx;
    }
    if (d < 0.68 * a.scale && a.layer === (p.layer || 0) && Math.abs((p.feet ?? a.y) - a.y) < 1.6) {
      const force = ((0.68 * a.scale - d) * 18) / max(0.001, d);
      vx += (a.x - p.x) * force;
      vz += (a.z - p.z) * force;
    }
    const smooth = 1 - exp(-dt * 12);
    a.vx += (vx - a.vx) * smooth;
    a.vz += (vz - a.vz) * smooth;
    if (Math.abs(a.impulseX) + Math.abs(a.impulseZ) > 0.01) {
      a.vx += a.impulseX * (1 - exp(-dt * 40));
      a.vz += a.impulseZ * (1 - exp(-dt * 40));
      a.impulseX *= exp(-dt * 40);
      a.impulseZ *= exp(-dt * 40);
    }
    const dist = hypot(a.vx, a.vz);
    const delta = min(dt, 0.115 / max(dist, 0.01)),
      u = a.x + a.vx * delta,
      v = a.z + a.vz * delta;
    const canX = !this.blocked(a, u, a.z),
      canZ = !this.blocked(a, a.x, v);
    if ((!canX || !canZ) && dist > 1.24) urto(a, canX ? 0 : -a.vx, canZ ? 0 : -a.vz, true);
    if (canX) a.x = u;
    else a.vx = 0;
    if (canZ && !this.blocked(a, a.x, v)) a.z = v;
    else a.vz = 0;
    const y = (this.paths?.floor(a.x, a.z, a) ?? this.level.alt(a.x, a.z)) + a.above;
    a.y += (y - a.y) * (1 - exp(-dt * 25));
    if (hypot(a.x - a.lastX, a.z - a.lastZ) > 0.46 || reachable || speed < 0.12 || a.swing) {
      a.stuck = 0;
      a.lastX = a.x;
      a.lastZ = a.z;
    } else a.stuck += dt;
    const real = hypot(a.vx, a.vz);
    const dir = Number.isFinite(a.guarda)
      ? a.guarda
      : reachable
        ? Math.atan2(p.x - a.x, p.z - a.z)
        : r > 0.069
          ? Math.atan2(dx, dz)
          : NaN;
    if (!a.sleep && !a.dormiente && !a.stun) orienta(a, p, dir, dt);
    a.walk += dt * a.walkSpeed * (1.75 + (real * 3.61) / min(1.2, a.scale));
    a.aim += (min(1, real * 1.1) - a.aim) * smooth;
  }
  osservato(a, p, r) {
    for (const s of this.team?.targets || [p]) {
      const x = a.x - s.x,
        z = a.z - s.z,
        d = hypot(x, z);
      if (a.layer < 0 !== s.layer < 0) continue;
      if (d < r) return true;
      if (d > max(50, this.visibilita || 120)) continue;
      if (
        (!Number.isFinite(s.yaw) || x * sin(s.yaw) - z * cos(s.yaw) > d * 0.168) &&
        !this.ai.sensi.ostacolo(a, s)
      )
        return true;
    }
    return false;
  }
  canRelocate(a, p, d) {
    a.recoveryAt = a.age + 0.354 + 0.194 * a.volition;
    return !this.osservato(a, p, 6);
  }
  blocked(a, x, z) {
    return this.paths?.blocked(a, x, z) ?? this.level.blocked(x, z);
  }
  nudge(a, dx, dz) {
    if (a.edge) return;
    if (!this.blocked(a, a.x + dx, a.z + dz)) {
      a.x += dx;
      a.z += dz;
    } else if (!this.blocked(a, a.x + dx, a.z)) {
      a.x += dx;
    } else if (!this.blocked(a, a.x, a.z + dz)) {
      a.z += dz;
    }
  }
  // Resolve the remaining penetrations after the velocity-based steering.
  // Two short passes keep the front row outside the camera in tight streets.
  separate(p) {
    const actors = this.actors;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        if (a.dead || a.regia) continue;
        for (const b of this.director.neighbors(a, a.serialNo)) {
          if (b.regia) continue;
          const x = a.x - b.x,
            z = a.z - b.z,
            d2 = x * x + z * z,
            gap = 0.318 * (a.scale * a.size + b.scale * b.size);
          if (d2 >= gap * gap) continue;
          const d = Math.sqrt(d2);
          const step = Math.min(0.139, gap - d),
            dx = d ? (x / d) * step : step,
            dz = d ? (z / d) * step : 0;
          if (!pass && step > 0.041 && hypot(a.vx - b.vx, a.vz - b.vz) > 1.26) {
            urto(a, x, z, false);
            urto(b, -x, -z, false);
          }
          const share = a.boss ? 0.18 : b.boss ? 0.82 : 0.5;
          this.nudge(a, share * dx, share * dz);
          this.nudge(b, (share - 1) * dx, (share - 1) * dz);
        }
        if (this.team) p = this.team.focus(a);
        if (a.layer !== (p.layer || 0) || Math.abs(a.y - (p.feet ?? a.y)) > 1.7) continue;
        const x = a.x - p.x,
          z = a.z - p.z,
          gap = 0.4 + 0.403 * a.scale;
        if (x * x + z * z < gap * gap) {
          const d = hypot(x, z),
            step = Math.min(0.105, gap - d);
          this.nudge(a, d ? (step * x) / d : step, d ? (step * z) / d : 0);
        }
      }
    }
  }
  update(dt, p) {
    this.director.index(this.actors);
    for (const a of this.actors) if (!a.dead) this.move(a, this.team?.focus(a) || p, dt);
    this.director.index(this.actors);
    this.separate(p);
    for (const a of this.actors) ritmo(a, dt);
    this.disegna(p);
  }
  hit(ray, reach, damage, options) {
    return this.limbs.hit(ray, reach, damage, options);
  }
  kill(a, weapon) {
    if (a.echo && this.team) return;
    const d = eventData(a);
    if (weapon != null) d.weapon = weapon;
    this.emit('kill', d);
  }
}

function eventData(a) {
  return {
    id: a.id,
    serial: a.serialNo,
    name: a.name,
    line: a.line,
    color: a.color,
    ability: a.ability,
    x: a.x,
    y: a.y,
    z: a.z,
    boss: !!a.boss,
    kind: a.kind,
    tier: a.tier,
    layer: a.layer,
    hz: a.hz,
    mutation: a.mutation,
  };
}

export class Incubo {
  constructor(engine, level, emit = () => {}, config = {}, rng = Math.random) {
    this.config = { ...WAVE_CONFIG, ...config };
    this.director = new HordeDirector(this.config);
    this.regia = new RegiaOrda();
    this.emit = emit;
    this.waves = new WaveManager(this.config);
    this.bosses = new BossManager(rng);
    this.zombies = new ZombieManager(
      engine,
      level,
      (type, event) => {
        if (type === 'kill') {
          this.regia.contatto();
          if (event.boss) {
            this.fineBoss();
            this.defeated++;
          } else this.state.remaining = max(0, this.state.remaining - 1);
          this.state.active = max(0, this.state.active - 1);
        }
        emit(type, event);
      },
      rng,
      this.config.maxActive,
    );
    this.zombies.director = this.director;
    this.state = this.waves.create(1);
    this.state.phase = 'idle';
    this.previewActors = [];
  }
  clear() {
    this.piazza?.pulisci();
    this.zombies.clear();
    this.bosses.clear();
    this.director.clear();
    this.regia.reset();
    this.nextBoss = null;
    this.defeated = 0;
    this.previewActors.length = 0;
    this.state = { ...this.waves.create(1), remaining: 0, total: 0, phase: 'idle' };
  }
  preview(dt, profile, placements = []) {
    const v = this.zombies;
    if (!placements.length) {
      v.rig.hide();
      return;
    }
    v.rig.profile(profile);
    v.time += dt;
    for (let i = 0; i < min(5, placements.length); i++) {
      const pose = placements[i];
      let a = this.previewActors[i];
      if (!a) a = this.previewActors[i] = v.add(pose, 1, i < 2 ? BOSSES[i] : null, pose);
      a.x = pose.x;
      a.z = pose.z;
      a.y = pose.y ?? v.level.alt(a.x, a.z);
      a.yaw = pose.yaw || 0;
      a.scale = pose.scale || 1;
      a.birth = 1;
      a.age += dt;
      a.apparition = true;
      a.aim = 0.75;
      a.walk += dt * 4.82;
    }
    while (this.previewActors.length > min(5, placements.length)) {
      const old = this.previewActors.pop();
      v.actors.splice(v.actors.indexOf(old), 1);
      v.pool.push(old);
    }
    v.rig.draw(this.previewActors, null, v.time);
  }
  start(wave = 1, forcedBossId = null, profile = {}) {
    this.clear();
    this.zombies.rig.profile(profile);
    this.begin(wave, forcedBossId);
  }
  // Scenario F9. Stesso campo di navigazione e stessi limiti della partita.
  stress(p, rng) {
    const z = this.zombies,
      s = this.state;
    z.field.update(0.016, p);
    const before = z.rng;
    if (rng) z.rng = rng;
    const capacity = this.director.capacity(s.wave);
    try {
      for (let i = 0; i < 3 * capacity && this.waiting > 0 && z.count < capacity; i++) {
        if (z.add(p, s.wave)) this.waiting--;
      }
    } finally {
      z.rng = before;
    }
    s.active = z.count;
  }
  begin(wave, id) {
    this.state = this.waves.create(wave);
    this.zombies.team?.scale(this.state);
    const every = this.config.bossEvery,
      next = Math.ceil(this.state.wave / every) * every;
    this.hasBoss = !!id || this.state.wave % every === 0;
    if (id || !this.nextBoss || this.nextBoss.wave !== next)
      this.nextBoss = this.bosses.prepare(id ? this.state.wave : next, id);
    this.done = !this.hasBoss;
    this.warned = false;
    this.waiting = this.state.total;
    this.spawn = 0;
    this.regia.onda(this.state);
    this.emit('wave', { wave: this.state.wave, total: this.state.total });
  }
  fineBoss() {
    // Oltre al boss previsto possono esserci invitati da un'altra
    // ondata o figure ricomposte da una foto (anche dello stesso tipo).
    if (this.state.phase === 'warning') return;
    const ancora = this.zombies.actors.find((a) => a.boss && !a.dead && !a.echo);
    this.state.boss = ancora || null;
    this.done = !ancora && (!this.hasBoss || this.warned);
  }
  summon(id, player) {
    const s = this.state;
    if (this.warned || s.phase !== 'wave') return;
    if (!this.hasBoss && !id) return;
    this.hasBoss = true;
    this.done = false;
    if (id && id !== this.nextBoss.id) this.nextBoss = this.bosses.prepare(s.wave, id);
    this.warned = true;
    s.phase = 'warning';
    s.timer = this.config.warningSeconds;
    const z = this.zombies;
    if (player && !z.team && !z.player) {
      z.player = player;
      z.navTarget = z.paths?.anchor(player) ?? player;
      z.field.update(0.016, z.navTarget);
    }
    this.pending = z.player
      ? (!z.team && z.field.radura(z.player, z.actors)) ||
        z.field.pick(z.navTarget || z.player, z.actors, 8, 15, z.rng)
      : null;
    const { x, z: north } = this.pending || z.player || { x: 68.35661, z: -137.95406 };
    const data = { ...this.nextBoss, boss: true, x, y: z.level.alt(x, north), z: north };
    s.boss = { ...data, hp: 0, maxHp: 0 };
    this.emit('warning', data);
  }
  update(dt, p) {
    if (this.state.phase === 'idle' || p.indoor) {
      this.zombies.rig.hide();
      return;
    }
    const s = this.state,
      z = this.zombies;
    dt = min(dt, 0.1);
    z.player = p;
    this.regia.aggiorna(dt, this, p);
    if (s.phase === 'rest') {
      s.timer = max(0, s.timer - dt);
      if (z.actors.length || z.piazza?.azioni.length || z.figura || z.presagio) {
        z.collect(p, dt);
        z.disegna(p);
      } else z.rig.hide();
      if (s.timer === 0) this.begin(s.wave + 1);
      return;
    }
    z.collect(p, dt);
    this.spawn -= dt;
    if (this.waiting > 0 && this.spawn <= 0 && z.count < this.regia.limite) {
      const a = z.add(p, s.wave);
      if (a) {
        this.waiting--;
        this.spawn = this.director.interval(s.wave, z.rng) * (this.cadence || 1) * this.regia.attesa;
      } else this.spawn = 0.19;
    }
    if (this.hasBoss && !this.warned && !s.remaining && !s.boss) this.summon();
    if (s.phase === 'warning' && (s.timer = max(0, s.timer - dt)) === 0) {
      let loc = this.pending;
      if (
        loc &&
        (hypot(loc.x - p.x, loc.z - p.z) < 5 ||
          (loc.layer === 0 && (z.level.blocked(loc.x, loc.z) || p.layer)) ||
          hypot(loc.x - p.x, loc.z - p.z) > 21 ||
          z.actors.some((a) => !a.dead && hypot(loc.x - a.x, loc.z - a.z) < 1.2))
      )
        loc = null;
      z.presagio = null;
      const boss = z.add(p, s.wave, this.nextBoss, loc);
      if (boss) {
        s.boss = boss;
        this.bosses.appeared(this.nextBoss);
        s.phase = 'boss';
        this.emit('boss', eventData(boss));
      }
    }
    s.active = z.count;
    z.update(dt, p);
    if (this.done && !s.remaining) {
      s.phase = 'rest';
      s.timer =
        this.hasBoss && s.wave % this.config.bossEvery === 0
          ? this.config.bossRestSeconds
          : this.config.restSeconds;
      if (this.hasBoss)
        this.nextBoss = this.bosses.prepare(
          (Math.floor(s.wave / this.config.bossEvery) + 1) * this.config.bossEvery,
        );
      this.emit('rest', { wave: s.wave, duration: s.timer, boss: this.hasBoss });
    }
  }
  hit(ray, reach = 190, damage = 34, options) {
    return this.state.phase === 'idle' || this.state.phase === 'rest'
      ? null
      : this.zombies.hit(ray, reach, damage, options);
  }
}
