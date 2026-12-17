const { sin, cos, hypot, min, max } = Math;
export const INFECTED = [
  ['paesano', 'Il Paesano', '#e9ab71', 1, 1, 1, 'common', 1, 1, 92],
  ['cento', 'Il Centometrista', '#ffe06e', 0.83, 1.26, 0.9, 'special', 2, 2, 143],
  ['muratore', 'Il Muratore', '#ff863c', 1.9, 0.78, 1.18, 'special', 3, 3, 66],
  ['ragno', 'Il Ragno', '#7ecbd3', 1.07, 1.48, 0.84, 'special', 4, 4, 213],
  ['urlo', 'L’Urlatore', '#ff715d', 1.08, 0.95, 1, 'special', 3, 0, 244],
  ['strisciante', 'Lo Strisciante', '#c0d68f', 0.77, 1.15, 1.02, 'special', 3, 2, 111],
  ['contadino', 'Il Contadino', '#ddb765', 1.62, 0.89, 1.11, 'special', 4, 1, 75],
  ['gonfio', 'Il Gonfio', '#a6ee5a', 2.1, 0.72, 1.4, 'elite', 5, 6, 56],
  ['ombra', 'L’Invisibile', '#a4bcea', 1.08, 1.14, 0.96, 'special', 6, 5, 166],
  ['gemello', 'Il Gemello', '#85f3ed', 1.62, 1, 1.03, 'elite', 7, 4, 127],
  ['salto', 'Il Saltatore', '#ec88db', 1.2, 1.19, 0.94, 'special', 5, 0, 151],
  ['campana', 'Il Campanaro', '#ffb158', 2, 0.91, 1.12, 'elite', 8, 5, 82],
  ['fame', 'Il Mortadellaro', '#ff93a7', 2.65, 0.79, 1.18, 'elite', 9, 0, 52],
  ['finto', 'Il Finto Morto', '#9daca2', 1.17, 1.35, 0.93, 'special', 4, 3, 101],
].map(([id, name, color, hp, pace, width, tier, from, style, hz], index) => ({
  id,
  name,
  color,
  hp,
  pace,
  width,
  tier,
  from,
  style,
  hz,
  index,
}));
export function chooseType(wave, rng, forced) {
  if (forced != null) return INFECTED[forced] || INFECTED.find((o) => o.id === forced) || INFECTED[0];
  if (wave <= 1 || rng() > min(0.68, 0.15 + wave * 0.027)) return INFECTED[0];
  const available = INFECTED.filter((c) => c.index && c.from <= wave);
  return available[Math.floor(rng() * available.length)] || INFECTED[0];
}
// Frequenze di decisione, indipendenti dal LOD visivo anche sul server.
// Voli, transizioni di piano, colpi ed effetti temporizzati sono continui.
export const AI_RATES = [0.163, 0.27, 0.446, 0.768, 1.187];
export function frequenza(a) {
  const d = a.playerDistance;
  return a.boss || a.swing || a.edge || a.leap || a.flinch > 0.25 || d < 15
    ? 0
    : d < 40
      ? 1
      : d < 80
        ? 2
        : d < 150
          ? 3
          : 4;
}
export class ZombieAIController {
  constructor(z) {
    this.z = z;
    this.patches = [];
    this.tiers = new Uint16Array(5);
    this.reset();
  }
  reset() {
    this.patches.length = 0;
    this.tiers.fill(0);
    this.delayed = this.thought = 0;
  }
  init(a, kind, p, wave, random = this.z.rng) {
    Object.assign(a, {
      simulation: 0,
      kind: kind.id,
      tier: kind.tier,
      hz: kind.hz,
      aggression: 0.73 + random() * 0.55,
      perception: 15 + random() * 9,
      memory: 3.6 + random() * 3.3,
      seekX: p.x,
      seekZ: p.z,
      lastSound: 0,
      intent: 'track',
      alert: 1,
      sleep: kind.id === 'finto' && !a.boss,
      wake: 0,
      dodgeAngle: random() * 6.28,
      layer: 0,
      access: null,
      edge: null,
      climbing: false,
      leap: 0,
      vault: 0,
      above: 0,
      rush: 0,
      chant: 0,
      howl: 1 + random() * 3.6,
      decoy: 0,
      stun: 0,
      confused: 0,
      ink: 0,
      spore: 0,
      snare: 0,
      grow: 0,
      drag: 0,
      glide: 0,
      tripped: 0,
      distracted: 0,
      berserk: 0,
      variant: a.boss ? 'boss' : kind.id,
      armor: 0,
      reaction: 0,
      shootAt: 0,
      speedFactor: 1,
      extinguish: 0,
      frozen: 0,
      regia: null,
      disarmato: false,
      espropriato: false,
      sospeso: false,
      volante: false,
      ritorno: 0,
      ricomposto: false,
      baked: 0,
      honey: 0,
      gelo: 0,
      gelTimer: 0,
      float: 0,
      lastBeat: 0,
      gait: Math.floor(random() * 8),
      runStyle: Math.floor(random() * 6),
      attackStyle: Math.floor(random() * 5),
      fallStyle: Math.floor(random() * 5),
      volition: random(),
      walkPhase: random() * 6.28,
      walkSpeed: 0.89 + random() * 0.32,
    });
    if (a.boss) {
      a.kind = a.id;
      a.tier = 'boss';
      a.sleep = false;
      a.hz = 60 + wave;
    }
  }
  near(a, p, elapsed) {
    const z = this.z,
      d = a.playerDistance;
    const deltaX = p.x - a.x,
      deltaZ = p.z - a.z;
    const same = a.layer === (p.layer || 0);
    const forward = (sin(a.yaw) * deltaX + cos(a.yaw) * deltaZ) / max(0.01, d);
    const vert = Math.abs(a.y - (p.feet ?? a.y));
    const hidden = p.hidden || z.effects?.timers?.ghost > 0;
    const visibility = (p.posture === 2 ? 0.65 : p.posture === 1 ? 0.86 : 1) * (z.blind ? 0.65 : 1);
    const sees =
      same &&
      (!hidden || d < 1.3) &&
      d <= a.perception * visibility &&
      vert < 4 &&
      (forward > -0.24 || d < 3.7) &&
      (z.paths?.line(a, p) ?? z.field.clearLine(a.x, a.z, p.x, p.z));
    a.sees = sees;
    if (a.sleep) {
      if ((d < 4.6 && sees) || a.hp < a.maxHp || a.age > 12 || z.count < 3 || !same) {
        a.sleep = false;
        a.wake = 0.66;
        a.rush = 1.96;
        z.emit('wake', this.data(a));
      } else {
        a.intent = 'ambush';
        a.tx = a.x;
        a.tz = a.z;
        return true;
      }
    }
    const sound = z.director.attention(a);
    if (sound) a.lastSound = sound.id;
    if (a.confused > 0) {
      if (a.intent !== 'dazed' || d < 2.8 || hypot(a.x - a.tx, a.z - a.tz) < 0.6) {
        const theta = a.yaw + 2.46 + sin(a.age + a.seed);
        a.tx = a.x + 3.6 * sin(theta);
        a.tz = a.z + 3.6 * cos(theta);
      }
      a.intent = 'dazed';
      return true;
    }
    const loud = sound && hypot(a.x - sound.x, a.z - sound.z) < sound.loudness;
    const moveSound =
      same && ((p.speed || 0) > 0.24 || p.sprint > 0.25) && d < (p.sprint > 0.25 ? 12 : 5.5);
    const hunt = sees ? 1 + a.aggression * 0.4 + min(2, 2.2 / max(0.6, d)) : 0;
    const listen = loud ? min(1.92, sound.loudness / 16) * (!a.boss ? 1 : 0.31) : 0;
    const investigating = a.distracted > 0 && d > 3.6 && !a.boss;
    if (listen > hunt && (!a.boss || !sees)) {
      a.intent = 'listen';
      a.distracted = min(3.8, sound.ttl + 1.2);
      a.seekX = sound.x;
      a.seekZ = sound.z;
      a.memory = 3.9;
    } else if ((sees || moveSound) && !investigating) {
      a.intent = sees ? 'chase' : 'track';
      a.seekX = p.x;
      a.seekZ = p.z;
      a.memory = sees ? 5.4 : 3.9;
      if (sees) a.distracted = 0;
    } else if (a.memory > 0) {
      a.intent = investigating ? 'listen' : 'track';
    } else {
      // Quando perdono la traccia indagano una diramazione laterale e poi si ricongiungono al gruppo.
      if (a.intent !== 'search' || hypot(a.x - a.seekX, a.z - a.seekZ) < 0.45) {
        const k = sin(a.age * 0.72 + a.seed) * 4;
        a.seekX = a.x + cos(k) * 3;
        a.seekZ = a.z + sin(k) * 3;
      }
      a.intent = 'search';
    }
    a.alert = a.intent === 'chase' ? 1 : a.intent === 'search' ? 0.19 : 0.63;
    if (z.paths?.steer(a, p, z)) return true;
    // La percezione ha già convalidato l'intero segmento fino al giocatore.
    if (sees && a.intent === 'chase') {
      a.tx = p.x;
      a.tz = p.z;
      return true;
    }
    const targetDistance = hypot(a.x - a.seekX, a.z - a.seekZ);
    if (
      a.intent !== 'chase' &&
      targetDistance > 0.31 &&
      (a.intent !== 'search' || a.age % 4 < 1.1 || hidden) &&
      z.field.clearLine(a.x, a.z, a.seekX, a.seekZ)
    ) {
      a.tx = a.seekX;
      a.tz = a.seekZ;
      return true;
    }
    if (hidden && !sees && a.memory <= 0) {
      a.tx = a.x;
      a.tz = a.z;
      return true;
    }
    return z.field.steer(a, z.navTarget || p);
  }
  // Intervalli sfalsati in tempo di gioco. Se una nuova ondata arriva
  // insieme, si spalma la ricerca dei lontani su più tick con scadenza.
  schedule(a, p) {
    const i = frequenza(a);
    if (i < a.simulation) a.step = 0;
    a.simulation = i;
    this.tiers[i]++;
    if (a.step > 0) return;
    if (i && this.available <= 0 && a.step > -0.05 - i * 0.035) {
      this.delayed++;
      return;
    }
    if (i) this.available--;
    this.thought++;
    this.think(a, p);
  }
  think(a, p) {
    const i = a.simulation ?? frequenza(a);
    const dt = (a.playerDistance < 7 ? 0.075 : AI_RATES[i]) * (0.82 + 0.35 * a.volition);
    a.step = dt;
    if (
      i === 4 &&
      !a.sleep &&
      !a.stun &&
      a.layer === (p.layer || 0) &&
      a.layer === 0 &&
      !a.distracted &&
      !this.z.director.noises.length
    ) {
      // Oltre la griglia di navigazione manteniamo l'intento di
      // ricongiungimento. Lo spostamento testa sempre le collisioni.
      a.sees = false;
      a.tx = a.seekX;
      a.tz = a.seekZ;
      a.intent = 'track';
      return;
    }
    if (!this.near(a, p, dt)) a.lost += dt;
    else a.lost = 0;
    if (a.sleep || a.stun || a.wake || a.edge || a.boss) return;
    const d = a.playerDistance;
    if (a.howl <= 0 && d < 14 && a.kind === 'urlo') {
      this.call(a, 'howl', 24, 3.6);
      a.howl = 8.3;
    } else if (a.howl <= 0 && a.kind === 'campana') {
      this.call(a, 'bell', 31, 4.5);
      a.howl = 9.1;
    } else if (a.kind === 'gemello' && a.howl <= 0) {
      a.decoy = 3.6;
      a.howl = 7 + 2 * a.volition;
      this.z.emit('echo', this.data(a));
    } else if (a.kind === 'cento' && a.howl <= 0 && a.sees && d > 2) {
      a.rush = 1.48;
      a.howl = 3 + 3 * a.volition;
      this.z.emit('sprint', this.data(a));
    } else if (a.kind === 'salto' && a.howl <= 0 && a.sees && d > 1.9 && d < 6.4) {
      a.leap = 0.68;
      a.howl = 3.78;
      this.z.emit('leap', this.data(a));
    }
  }
  call(a, kind, radius, seconds) {
    a.chant = 0.81;
    a.pulse = 1;
    this.z.director.signal(a, radius, kind, 1.1);
    this.z.emit(kind, this.data(a));
    for (const b of this.z.actors)
      if (!b.dead && a.layer === b.layer && hypot(b.x - a.x, b.z - a.z) < radius) {
        b.berserk = seconds;
        b.pulse = 0.7;
        b.memory = seconds + 2;
        b.step = min(b.step, 0.22);
        b.seekX = this.z.player.x;
        b.seekZ = this.z.player.z;
        b.cool = min(b.cool, 0.48);
      }
  }
  data(a) {
    return { id: a.id, x: a.x, y: a.y, z: a.z, layer: a.layer, hz: a.hz, color: a.color };
  }
  onDeath(a) {
    if (a.kind === 'gonfio') {
      this.patches.push({ ...this.data(a), r: 3.3, duration: 5, active: 0 });
      this.z.emit('cloud', this.data(a));
    }
  }
  tick(dt, p) {
    this.tiers.fill(0);
    this.delayed = this.thought = 0;
    this.available = max(8, Math.ceil(this.z.actors.length * dt * 6));
    for (let i = this.patches.length - 1; i >= 0; i--) {
      const v = this.patches[i];
      if ((v.duration -= dt) <= 0) {
        this.patches.splice(i, 1);
        continue;
      }
      v.active -= dt;
      if (v.active <= 0)
        for (const target of this.z.team?.targets || [p]) {
          if (hypot(target.x - v.x, target.z - v.z) >= v.r || Math.abs((target.feet ?? 0) - v.y) >= 2.2)
            continue;
          v.active = 0.7;
          this.z.emit('damage', { ...v, amount: 7, name: 'Nube del Gonfio', to: target.member });
        }
    }
  }
  step(a, dt) {
    for (const k of cooldowns) if (a[k]) a[k] = max(0, a[k] - dt);
    a.howl -= dt;
    if (a.crawl) a.downed = min(1, a.downed + 3.1 * dt);
    for (let i = 0; i < 6; i++) a.body.blink[i] = max(0, a.body.blink[i] - dt * 5.1);
    if (a.kind === 'ombra')
      a.translucent = !a.ink && a.flinch < 0.4 && a.swing < 0.15 && sin(a.age * 1.2 + a.seed) < 0.72;
    if (a.kind === 'fame' && a.grow > 0) a.size += min(dt * 0.63, max(0, 1.18 + a.grow - a.size));
    if (!a.espropriato && a.boss && a.mutation === 'crust') a.armor = sin(a.age * 1.6) > 0.54 ? 0.5 : 0;
    let speed =
      a.sleep || a.wake || a.stun || a.chant ? 0 : a.rush ? 2.14 : a.leap ? 2.9 : a.berserk ? 1.49 : 1;
    if (a.tripped > 0) speed *= 0.25;
    if (!a.gelTimer) a.gelo = 0;
    if (a.honey || a.frozen || a.baked) speed = 0;
    if (a.snare > 0) speed *= 0.44;
    if (a.ink > 0) speed *= 0.78;
    if (a.mutation === 'surge' && a.activeSkill > 0) speed *= 1.85;
    if (a.limp) speed *= 0.73 + 0.26 * sin(a.walk);
    if (a.crawl) speed *= a.dragging ? 0.48 : 0.63;
    if (a.wobble) speed *= 0.75 + 0.22 * cos(a.walk);
    a.speedFactor = speed * (0.73 + 0.27 * a.aggression) * (this.z.effects?.timers?.slow ? 0.5 : 1);
    a.above = a.float
      ? (0.74 + 0.33 * sin(a.age * 4)) * min(1, a.float * 7)
      : a.leap
        ? sin((Math.PI * a.leap) / 0.68) * 1.18
        : 0;
  }
}
const cooldowns = [
  'honey',
  'frozen',
  'baked',
  'gelTimer',
  'float',
  'rush',
  'chant',
  'leap',
  'memory',
  'decoy',
  'ink',
  'spore',
  'confused',
  'distracted',
  'snare',
  'berserk',
  'stun',
  'reaction',
  'wake',
  'tripped',
];
