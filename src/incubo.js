import * as T from 'three';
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
    line: 'La strada è sempre la stessa. O forse no.',
    color: '#c4a0ff',
    ability: 'Smarrito',
  },
];

export const WAVE_CONFIG = {
  population: [
    [1, 8],
    [2, 12],
    [3, 18],
    [5, 30],
    [10, 55],
    [15, 85],
    [20, 120],
    [30, 180],
  ],
  restSeconds: 24,
  warningSeconds: 4.2,
  maxActive: 38,
};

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
}
const types = ['Smarrito', 'Corritore', 'Brumoso', 'Errante', 'Eco'];
const colorByType = ['#f5ab62', '#ffe9a4', '#94d5aa', '#dcd3ff', '#e67652'];

export class ZombieManager {
  constructor(engine, level, emit, rng, limit) {
    this.engine = engine;
    this.level = level;
    this.rng = rng;
    this.emit = emit;
    this.limit = limit;
    this.field = new FlowField(level);
    this.rig = new CharacterVariantSystem(engine, limit + 10);
    this.actors = [];
    this.pool = Array.from({ length: limit + 10 }, () => ({}));
    this.clear();
  }
  clear() {
    this.pool.push(...this.actors);
    this.actors.length = 0;
    this.rig.hide();
    this.field.clear();
    this.time = 0;
    this.cooldown = 0;
    this.shout = 1.85;
    this.serial = 0;
    this.player = null;
    this.flash = 0;
  }
  get count() {
    let n = 0;
    for (const a of this.actors) if (!a.dead) n++;
    return n;
  }
  add(p, wave, boss = null, placement = null) {
    const rnd = this.rng;
    if (!this.pool.length) return null;
    const first = wave === 1;
    const pos =
      placement ||
      this.field.pick(p, this.actors, boss ? 10 : first ? 8 : 10, boss ? 16 : first ? 17 : 23, rnd);
    if (!pos) return null;
    const stage = min(5, Math.floor(wave / 5)),
      rare = !boss && wave >= 3 && rnd() < min(0.55, 0.065 + wave * 0.018);
    const variant = rare ? 1 + Math.floor(rnd() * min(4, 1 + Math.floor((wave - 3) / 4))) : 0;
    const type = min(4, variant);
    const scale = boss
      ? 1.19 + stage * 0.057 + (boss.id === 'merenda' ? 0.11 : 0)
      : 0.93 + rnd() * 0.13 + (type === 2 ? 0.13 : 0);
    const hp = boss
      ? Math.round(280 + wave * 36 + Math.sqrt(wave) * 24)
      : Math.floor((42 + wave * 3.2) * (type === 2 ? 1.8 : type === 1 ? 0.78 : 1));
    const x = pos.x,
      z = pos.z;
    const actor = Object.assign(this.pool.pop(), {
      id: boss?.id || 'luco-' + ++this.serial,
      name: boss?.name || types[type],
      color: boss?.color || colorByType[type],
      line: boss?.line || '',
      ability: boss?.ability || '',
      type,
      stage,
      wave,
      boss: !!boss,
      dead: false,
      hp,
      maxHp: hp,
      scale,
      size: boss?.id === 'merenda' ? 1.31 : 0.89 + rnd() * 0.24,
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
        (boss ? 1.17 : type === 1 ? 1.53 : type === 2 ? 0.85 : 0.91 + rnd() * 0.22),
      seed: rnd() * 50,
      walk: rnd() * 6,
      step: 0,
      aim: 0,
      cool: 1,
      flinch: 0,
      pulse: 0,
      swing: 0,
      birth: 0,
      special: 2.75 + 2 * rnd(),
      cast: 0,
      activeSkill: 0,
      lost: 0,
      stuck: 0,
      age: 0,
      death: 0,
      ghost: 0,
      detail: false,
      index: this.serial,
      style: Math.floor(rnd() * 7),
      skin: Math.floor(rnd() * 5),
      pose: Math.floor(rnd() * 5),
      lastX: x,
      lastZ: z,
      playerDistance: hypot(p.x - x, p.z - z),
    });
    this.actors.push(actor);
    return actor;
  }
  collect(p, dt) {
    this.time += dt;
    this.cooldown -= dt;
    this.shout -= dt;
    this.flash = max(0, this.flash - dt);
    this.field.update(dt, p);
    for (let i = this.actors.length - 1; i >= 0; i--) {
      const a = this.actors[i];
      if (a.dead) {
        a.death += dt;
        if (a.death > 1.12) {
          this.actors.splice(i, 1);
          this.pool.push(a);
        }
      } else {
        a.step -= dt;
        a.age += dt;
        a.birth = min(1, a.birth + dt * 2.8);
        a.playerDistance = hypot(a.x - p.x, a.z - p.z);
        if (a.step <= 0) {
          a.step = 0.115 + this.rng() * 0.1;
          if (!this.field.steer(a, p)) a.lost += a.step;
          else a.lost = 0;
        }
      }
    }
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
          const pos = this.field.pick(p, this.actors, 5.8, 9.5, this.rng);
          if (pos) {
            a.ghostX = a.x;
            a.ghostZ = a.z;
            a.ghostY = a.y;
            a.ghost = 1.6;
            a.x = pos.x;
            a.z = pos.z;
            a.y = this.level.alt(a.x, a.z);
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
    this.emit('ability', eventData(a));
  }
  move(a, p, dt) {
    let dx = p.x - a.x,
      dz = p.z - a.z,
      d = a.playerDistance;
    a.flinch = max(0, a.flinch - dt * 5);
    a.pulse = max(0, a.pulse - dt * 1.08);
    a.ghost = max(0, a.ghost - dt);
    a.activeSkill = max(0, a.activeSkill - dt);
    a.cool -= dt;
    if (a.boss) {
      a.special -= dt;
      if (a.special < 0.84) a.cast = min(1, 1 - a.special / 0.84);
      if (a.special <= 0) {
        this.skill(a, p);
        return;
      }
    }
    if (this.shout <= 0 && d < 8 && a.age > 1) {
      this.shout = 2.25 + this.rng() * 4.35;
      this.emit('groan', eventData(a));
    }
    // Recover a lost pursuer only after it leaves the player's field or
    // the player fast-travels. Never walk an NPC through a closed gate.
    if (
      (d > 32 || a.lost > 1.8 || a.stuck > 3.7) &&
      (d > 24 || !this.field.clearLine(a.x, a.z, p.x, p.z))
    ) {
      const pos = this.field.pick(p, this.actors, 16, 24, this.rng);
      if (pos) {
        a.x = pos.x;
        a.z = pos.z;
        a.y = this.level.alt(a.x, a.z);
        a.lastX = a.x;
        a.lastZ = a.z;
        a.age = a.birth = a.stuck = a.lost = a.vx = a.vz = a.step = 0;
        a.cool = 1;
        return;
      }
    }
    const range = a.boss ? 1.68 : 1.24,
      near = d < range + 0.23;
    const reachable =
      near && Math.abs((p.feet ?? a.y) - a.y) < 1.37 && this.field.clearLine(a.x, a.z, p.x, p.z);
    if (near && reachable && a.cool <= 0 && a.age > 0.72 && a.cast <= 0 && a.swing <= 0) {
      a.swing = 1;
      a.cool = (a.boss ? 1.55 : 1.85) + 0.2 * this.rng() - min(0.29, a.wave * 0.012);
    }
    if (a.swing > 0) {
      const old = a.swing;
      a.swing = max(0, a.swing - dt * (a.boss ? 1.32 : 1.74));
      if (old > 0.49 && a.swing <= 0.49 && reachable && d <= range && this.cooldown <= 0) {
        this.cooldown = 0.48;
        const amount = Math.round((a.boss ? 18 : 8) + (a.type === 2 ? 3 : 0) + min(a.wave * 0.53, 19));
        this.emit('damage', { ...eventData(a), amount });
      }
    }
    dx = a.tx - a.x;
    dz = a.tz - a.z;
    const r = hypot(dx, dz);
    const gait = 1 + 0.135 * sin(a.walk * 2 + a.seed) + 0.075 * sin(a.age * 2.7);
    let speed =
      a.pace *
      gait *
      (a.activeSkill > 0 && !a.boss ? 1.42 : 1) *
      (1 - 0.55 * a.flinch) *
      (1 - 0.89 * a.cast);
    if (r < 0.015 || (reachable && d < range * 0.69)) speed = 0;
    if (a.type === 3 || a.id === 'nebbia') speed *= 1 + 0.22 * sin(a.age * 2.2);
    if (a.type === 4) speed *= 1 + 0.53 * max(0, sin(a.age * 4));
    const factor = speed / max(0.13, r);
    let vx = dx * factor,
      vz = dz * factor,
      open = 1;
    // Local avoidance in a small, capped active pool. Bosses get priority.
    for (const b of this.actors) {
      if (b === a || b.dead) continue;
      const x = a.x - b.x,
        z = a.z - b.z,
        sep = 0.34 * (a.scale + b.scale),
        distance2 = x * x + z * z;
      if (!a.boss && distance2 < (sep + 0.23) ** 2 && b.playerDistance < d - 0.075) {
        // Slow before reaching another back instead of compressing the line.
        const facing = -(x * dx + z * dz);
        if (facing > r * sep * 0.51) open = min(open, max(0.035, (Math.sqrt(distance2) - sep) * 4.3));
      }
      if (distance2 >= sep * sep) continue;
      const length = Math.sqrt(distance2) || 0.0001;
      const force = ((sep - length) * (a.boss ? 5 : b.boss ? 17 : 11)) / length;
      vx += x * force;
      vz += z * force;
    }
    vx -= (1 - open) * dx * factor;
    vz -= (1 - open) * dz * factor;
    if (d < 0.68 * a.scale) {
      const force = ((0.68 * a.scale - d) * 18) / max(0.001, d);
      vx += (a.x - p.x) * force;
      vz += (a.z - p.z) * force;
    }
    const smooth = 1 - exp(-dt * 12);
    a.vx += (vx - a.vx) * smooth;
    a.vz += (vz - a.vz) * smooth;
    const dist = hypot(a.vx, a.vz);
    const delta = min(dt, 0.115 / max(dist, 0.01)),
      u = a.x + a.vx * delta,
      v = a.z + a.vz * delta;
    const canX = !this.level.blocked(u, a.z),
      canZ = !this.level.blocked(a.x, v);
    if (canX) a.x = u;
    else a.vx = 0;
    if (canZ && !this.level.blocked(a.x, v)) a.z = v;
    else a.vz = 0;
    const y = this.level.alt(a.x, a.z);
    a.y += (y - a.y) * (1 - exp(-dt * 25));
    if (hypot(a.x - a.lastX, a.z - a.lastZ) > 0.46 || reachable) {
      a.stuck = 0;
      a.lastX = a.x;
      a.lastZ = a.z;
    } else a.stuck += dt;
    const dir = near ? Math.atan2(p.x - a.x, p.z - a.z) : Math.atan2(dx, dz);
    const angle = dir - a.yaw;
    if (r > 0.08 || near) a.yaw += Math.atan2(sin(angle), cos(angle)) * (1 - exp(-dt * 7.2));
    a.walk += dt * (1.75 + (dist * 3.61) / min(1.2, a.scale));
    a.aim += (min(1, dist * 1.1) - a.aim) * smooth;
  }
  nudge(a, dx, dz) {
    if (!this.level.blocked(a.x + dx, a.z + dz)) {
      a.x += dx;
      a.z += dz;
    } else if (!this.level.blocked(a.x + dx, a.z)) {
      a.x += dx;
    } else if (!this.level.blocked(a.x, a.z + dz)) {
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
        if (a.dead) continue;
        for (let j = i + 1; j < actors.length; j++) {
          const b = actors[j];
          if (b.dead) continue;
          const x = a.x - b.x,
            z = a.z - b.z,
            d2 = x * x + z * z,
            gap = 0.318 * (a.scale * a.size + b.scale * b.size);
          if (d2 >= gap * gap) continue;
          const d = Math.sqrt(d2);
          const step = Math.min(0.139, gap - d),
            dx = d ? (x / d) * step : step,
            dz = d ? (z / d) * step : 0;
          const share = a.boss ? 0.18 : b.boss ? 0.82 : 0.5;
          this.nudge(a, share * dx, share * dz);
          this.nudge(b, (share - 1) * dx, (share - 1) * dz);
        }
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
    for (const a of this.actors) if (!a.dead) this.move(a, p, dt);
    this.separate(p);
    this.rig.draw(this.actors, p, this.time);
  }
  hit(ray, reach, damage) {
    // Capsules reduced to a few smoothly overlapping spheres per actor,
    // tested against the nearest scenery distance already supplied by Luco.
    let closest = reach,
      target = null;
    const point = new T.Vector3(),
      normal = new T.Vector3(),
      test = new T.Vector3(),
      sphere = new T.Sphere();
    for (const a of this.actors) {
      if (a.dead) continue;
      const scale = a.scale,
        r = scale * a.size;
      for (let j = 0; j < 5; j++) {
        const high = j === 4;
        sphere.center.set(a.x, a.y + (0.24 + 0.345 * j) * scale, a.z);
        sphere.radius = (high ? 0.238 : j < 2 ? 0.245 : 0.327) * (high ? scale : r);
        if (high) {
          sphere.center.x += sin(a.yaw) * scale * 0.145;
          sphere.center.z += cos(a.yaw) * scale * 0.145;
        }
        if (ray.intersectSphere(sphere, test)) {
          const d = test.distanceTo(ray.origin);
          if (d <= closest) {
            closest = d;
            point.copy(test);
            normal.subVectors(point, sphere.center).normalize();
            target = a;
          }
        }
      }
    }
    if (!target) return null;
    const a = target;
    a.hp = max(0, a.hp - damage);
    if (damage > 0) a.flinch = 1;
    if (a.hp <= 0) {
      a.dead = true;
      a.death = 0;
      this.emit('kill', eventData(a));
    }
    return { distance: closest, point, normal, material: 'Infetto', boss: a.boss, killed: a.dead };
  }
}

function eventData(a) {
  return {
    id: a.id,
    name: a.name,
    line: a.line,
    color: a.color,
    ability: a.ability,
    x: a.x,
    y: a.y,
    z: a.z,
    boss: !!a.boss,
  };
}

export class Incubo {
  constructor(engine, level, emit = () => {}, config = {}, rng = Math.random) {
    this.config = { ...WAVE_CONFIG, ...config };
    this.emit = emit;
    this.waves = new WaveManager(this.config);
    this.bosses = new BossManager(rng);
    this.zombies = new ZombieManager(
      engine,
      level,
      (type, event) => {
        if (type === 'kill') {
          if (event.boss) {
            this.done = true;
            this.state.boss = null;
          } else this.state.remaining--;
          this.state.active--;
        }
        emit(type, event);
      },
      rng,
      this.config.maxActive,
    );
    this.state = this.waves.create(1);
    this.state.phase = 'idle';
    this.previewActors = [];
  }
  clear() {
    this.zombies.clear();
    this.bosses.clear();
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
  begin(wave, id) {
    this.state = this.waves.create(wave);
    this.nextBoss = this.bosses.next(id);
    this.done = this.warned = false;
    this.waiting = this.state.total;
    this.spawn = 0;
    this.emit('wave', { wave: this.state.wave, total: this.state.total });
  }
  summon(id) {
    const s = this.state;
    if (this.warned || s.phase !== 'wave') return;
    if (id && id !== this.nextBoss.id) this.nextBoss = this.bosses.next(id);
    this.warned = true;
    s.phase = 'warning';
    s.timer = this.config.warningSeconds;
    const z = this.zombies;
    this.pending = z.player ? z.field.pick(z.player, z.actors, 8, 15, z.rng) : null;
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
    if (s.phase === 'rest') {
      s.timer = max(0, s.timer - dt);
      if (z.actors.length) {
        z.collect(p, dt);
        z.rig.draw(z.actors, p, z.time);
      } else z.rig.hide();
      if (s.timer === 0) this.begin(s.wave + 1);
      return;
    }
    z.collect(p, dt);
    this.spawn -= dt;
    if (this.waiting > 0 && this.spawn <= 0 && z.count < min(this.config.maxActive, 8 + s.wave * 2)) {
      const a = z.add(p, s.wave);
      if (a) {
        this.waiting--;
        this.spawn = max(0.195, 1.04 - s.wave * 0.046) * (0.75 + z.rng() * 0.43);
      } else this.spawn = 0.19;
    }
    if (!this.warned && s.remaining <= Math.ceil(s.total * 0.5)) this.summon();
    if (s.phase === 'warning' && (s.timer = max(0, s.timer - dt)) === 0) {
      let loc = this.pending;
      if (
        loc &&
        (hypot(loc.x - p.x, loc.z - p.z) < 5 ||
          hypot(loc.x - p.x, loc.z - p.z) > 21 ||
          z.actors.some((a) => !a.dead && hypot(loc.x - a.x, loc.z - a.z) < 1.2))
      )
        loc = null;
      const boss = z.add(p, s.wave, this.nextBoss, loc);
      if (boss) {
        s.boss = boss;
        s.phase = 'boss';
        this.emit('boss', eventData(boss));
      }
    }
    s.active = z.count;
    z.update(dt, p);
    if (this.done && !s.remaining) {
      s.phase = 'rest';
      s.timer = this.config.restSeconds;
      this.emit('rest', { wave: s.wave, duration: s.timer });
    }
  }
  hit(ray, reach = 190, damage = 34) {
    return this.state.phase === 'idle' || this.state.phase === 'rest'
      ? null
      : this.zombies.hit(ray, reach, damage);
  }
}
