import { indole, ricorda, Sensi, stato } from './Sensi.js';
import { Tracce } from './Tracce.js';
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
export function chooseType(danger, rng, forced) {
  if (forced != null) return INFECTED[forced] || INFECTED.find((o) => o.id === forced) || INFECTED[0];
  if (danger < 2 || rng() > min(0.68, 0.04 + (danger - 2) * 0.034)) return INFECTED[0];
  const available = INFECTED.filter((c) => c.index && c.from <= danger);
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
    this.sensi = new Sensi(z);
    this.tracce = new Tracce(z);
    this.patches = [];
    this.tiers = new Uint16Array(5);
    this.reset();
  }
  reset() {
    this.patches.length = 0;
    this.tiers.fill(0);
    this.delayed = this.thought = 0;
  }
  init(a, kind, p, danger, random = this.z.rng) {
    Object.assign(a, {
      simulation: 0,
      kind: kind.id,
      tier: kind.tier,
      hz: kind.hz,
      aggression: 0.73 + random() * 0.55,
      perception: 15 + random() * 9,
      memory: 3.6 + random() * 3.3,
      seekX: a.x,
      seekZ: a.z,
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
      a.hz = 60 + danger;
    }
    indole(a);
  }
  posa(a, sposta = false) {
    if (!a.dormiente || a.riposo !== 2) return;
    // La spalla si appoggia soltanto a una parete realmente presente.
    a.riposo = 1;
    const m = this.z.paths?.c?.engine?.contorni || this.z.engine?.contorni;
    if (!m || a.layer !== 0) return;
    let best = sposta ? 1.95 : 0.427,
      posizione;
    for (const o of m.vicini(a.x, a.z, best)) {
      if (o.h < 1.46 || o.w < 1.14 || o.ghost || o.disabled) continue;
      const u = (a.x - o.x) * o.m - (a.z - o.z) * o.n;
      const v = (a.x - o.x) * o.n + (a.z - o.z) * o.m;
      const d = Math.abs(v) - o.hd;
      if (
        Math.abs(u) > o.hw - 0.38 ||
        d > best ||
        d < 0.182 ||
        this.z.paths?.c?.fisica?.escluso(o, a.x, a.z)
      )
        continue;
      const s = Math.sign(v);
      const spazio = min(d, 0.312);
      const x = a.x - s * (d - spazio) * o.n,
        z = a.z - s * (d - spazio) * o.m;
      if (
        d > spazio &&
        (this.z.field.level.blocked(x, z) ||
          !this.z.field.clearLine(a.x, a.z, x, z) ||
          this.z.actors.some((b) => !b.dead && hypot(b.x - x, b.z - z) < 1.01))
      )
        continue;
      a.riposo = 2;
      best = d;
      posizione = { x, z };
      a.riparo = spazio;
      a.yaw = Math.atan2(s * o.n, s * o.m);
    }
    if (posizione && sposta) {
      a.x = a.lastX = a.tx = posizione.x;
      a.z = a.lastZ = a.tz = posizione.z;
      a.y = this.z.paths?.floor(a.x, a.z, a) ?? a.y;
    }
  }
  nasce(a, p, sposta = false) {
    // Il richiamo di apertura dà una direzione generale alla pattuglia
    // entrante. La posizione non viene più aggiornata dopo la nascita.
    this.posa(a, sposta);
    if (a.dormiente || a.sleep) return;
    const d = hypot(p.x - a.x, p.z - a.z);
    const t = min(0.75, 12 / max(1, d)),
      w = (a.volition - 0.5) * min(d, 5);
    const x = a.x + (p.x - a.x) * t + cos(a.yaw) * w,
      z = a.z + (p.z - a.z) * t - sin(a.yaw) * w;
    ricorda(a, { x, z, layer: a.layer, feet: a.y }, 'pattuglia', 6 + a.tenacia);
  }
  fermo(a) {
    a.tx = a.x;
    a.tz = a.z;
    return true;
  }
  scala(a, gate, sale, fonte) {
    const fine = sale ? gate.hi : gate.lo;
    const q = ricorda(a, fine, fonte, a.tenacia + 1.67 + gate.height * 0.31);
    q.scala = gate;
    return q;
  }
  muovi(a, p, vivo = false) {
    const z = this.z;
    if (a.edge || a.atterrato) return true;
    if (vivo) {
      if (z.paths?.steer(a, p, z)) return true;
      if (z.field.clearLine(a.x, a.z, p.x, p.z)) {
        a.tx = p.x;
        a.tz = p.z;
        return true;
      }
      if (z.field.steer(a, z.navTarget || p)) return true;
    }
    if (z.paths && a.layer !== (p.layer || 0)) {
      return z.paths.indaga(a, p, this.tracce);
    }
    if (!vivo && z.paths?.salta?.(a, p)) return true;
    return this.tracce.segue(a, p);
  }
  esplora(a) {
    const vaga = a.ultimoContatto < 0 || a.age - a.ultimoContatto > a.tenacia + 5;
    const scarto = hypot(a.x - a.seekX, a.z - a.seekZ);
    if (!a.pista || a.pista.fino < a.age || scarto < 0.51 || a.stuck > 1.1 || a.lost > 0.52) {
      if (a.pista && a.pista.fino > a.age && scarto < 0.51 && !a.stuck && !a.lost && a.sosta <= 0)
        a.sosta = a.age + 0.68 + 1.21 * a.volition;
      if (a.sosta > a.age) {
        a.intent = 'idle';
        stato(a, 'inattivo');
        a.guarda = a.yaw + sin(a.age * 2.5 + a.seed) * 0.51;
        return this.fermo(a);
      }
      a.sosta = 0;
      a.stuck = 0;
      const d = (vaga ? 3.25 : 2.74) + 1.45 * sin(a.age + 0.15 * a.seed);
      for (let i = 0; i < 5; i++) {
        const k = a.yaw + sin(a.seed * 0.55 + a.age) * 1.93 + 2.39996 * i;
        const x = a.x + sin(k) * d,
          z = a.z + cos(k) * d;
        if (a.layer === 1 && !this.z.paths?.roofLine(a.x, a.z, x, z)) continue;
        if (a.layer === -1 && this.z.paths?.under?.blocked(x, z)) continue;
        if (!a.layer && this.z.level.blocked(x, z)) continue;
        a.seekX = x;
        a.seekZ = z;
        break;
      }
      a.pista = { x: a.seekX, z: a.seekZ, layer: a.layer, feet: a.y, fino: a.age + 2.6 + a.volition * 2 };
    }
    a.intent = vaga ? 'wander' : 'search';
    stato(a, vaga ? 'vaga' : 'cerca');
    a.alert = vaga ? 0.14 : 0.35;
    return this.muovi(a, a.pista);
  }
  near(a, p, elapsed) {
    const z = this.z,
      d = a.playerDistance;
    const ghost = z.effects?.timers?.ghost > 0;
    a.guarda = NaN;
    if (a.stun || a.confused || a.frozen || a.baked) {
      a.sees = false;
      a.intent = 'dazed';
      stato(a, 'stordito');
      if (a.confused) {
        if (!a.tempoStato || hypot(a.x - a.tx, a.z - a.tz) < 0.6) {
          const theta = a.yaw + 2.46 + sin(a.age + a.seed);
          a.tx = a.x + 3.6 * sin(theta);
          a.tz = a.z + 3.6 * cos(theta);
        }
        return true;
      }
      return this.fermo(a);
    }
    const vedeva = a.sees;
    const vede = this.sensi.vede(a, p, d, ghost, true);
    const passi = this.sensi.passi(a, p, d, ghost);
    const sound = z.director.attention(a, this.sensi);
    if (sound) {
      a.lastSound = sound.id;
    }
    if (a.sleep || a.dormiente) {
      const urlo = sound && (sound.loudness > 19 || (a.dormiente && sound.loudness > 11));
      if (
        (vede && (d < (a.sleep ? 4.6 : 7.43) || a.luce)) ||
        passi > 1.83 ||
        urlo ||
        a.hp < a.maxHp ||
        a.berserk ||
        a.age > 13 + 8 * a.volition
      ) {
        a.sleep = a.dormiente = false;
        a.wake = 0.66;
        a.rush = 1.62;
        a.ultimoSegnale = a.age;
        z.emit('wake', this.data(a));
      } else {
        a.sees = false;
        a.intent = 'ambush';
        stato(a, 'inattivo');
        return this.fermo(a);
      }
    }
    if (a.swing) {
      a.intent = 'attack';
      stato(a, 'attacca');
      a.sees = vede;
      return true;
    }
    const distrazione =
      sound && ['allarme', 'campane', 'pressione', 'consegna', 'motore', 'richiamo'].includes(sound.kind);
    const richiamo = sound && (sound.kind === 'howl' || sound.kind === 'bell');
    const lascia = !a.boss && d > 3.73 && (a.distracted > 0 || (distrazione && sound.loudness >= 26));
    a.sees = vede && !lascia;
    if (a.sees) {
      if (!vedeva && a.age - (a.visto?.tempo ?? -5) > 0.64) {
        a.attesa = a.riflessi * (d < 2.92 ? 0.33 : a.luce ? 0.67 : 1);
        if (a.carattere === 'osservatore' && d > 5.6) a.attesa += 0.76 + a.volition;
        if (a.carattere === 'opportunista' && a.berserk) a.attesa = 0.034;
        a.attivoDa = a.age;
      }
      const vista = ricorda(a, p, 'vista', a.tenacia + 0.65);
      const scale = z.paths?.c?.ladders;
      if (p.climbing && scale?.active) {
        const su = scale.mode === 'hold' ? scale.move > 0 : scale.up;
        this.scala(a, scale.active, su, 'vista');
        a.visto = vista;
      }
      a.distracted = 0;
      a.pista = null;
      a.intent = 'chase';
      a.alert = 1;
      if (a.attesa > 0) {
        a.guarda = Math.atan2(p.x - a.x, p.z - a.z);
        stato(a, 'avvista');
        return this.fermo(a);
      }
      stato(a, 'insegue');
      if (a.carattere === 'opportunista' && a.age - a.ultimoSegnale > 0.8) {
        a.ultimoSegnale = a.age;
        a.impeto = z.director.neighbors(a).some((b) => b.sees && b.intent === 'chase') ? 0.86 : 0;
      }
      if (a.indizio.scala && a.layer !== a.indizio.layer) return this.muovi(a, a.indizio);
      return this.muovi(a, p, true);
    }
    a.attesa = 0;
    if (vedeva && a.persoDa < 0) {
      a.persoDa = a.age;
    }
    if (!lascia && sound?.scala) {
      this.scala(a, sound.scala, sound.sale, 'scala');
      a.ultimoSegnale = a.age;
    } else if (!lascia && passi > 0 && (!sound || sound.loudness < 16)) {
      if (a.age - a.ultimoSegnale > 0.37 || a.indizio?.fonte !== 'passi') {
        const scala = z.paths?.c?.ladders;
        if (p.climbing && scala?.active)
          this.scala(a, scala.active, scala.mode === 'hold' ? scala.move > 0 : scala.up, 'scala');
        else ricorda(a, p, 'passi', a.tenacia * 0.68, min(1.02, d * 0.106));
        a.ultimoSegnale = a.age;
      }
    } else if (
      sound &&
      (!richiamo || !a.memory || a.carattere === 'opportunista') &&
      (!lascia || distrazione)
    ) {
      if (distrazione && !a.boss) a.distracted = min(3.8, sound.ttl + 1.2);
      ricorda(a, sound, sound.kind, a.tenacia * (a.carattere === 'curioso' ? 1.19 : 0.84));
      a.ultimoSegnale = a.age;
      if (a.carattere === 'opportunista' && richiamo) a.impeto = 2;
    }
    if (a.memory > 0 && a.indizio) {
      const q = a.indizio,
        patrol = q.fonte === 'pattuglia';
      const resto = hypot(a.x - q.x, a.z - q.z);
      const ascolta = !patrol && q.fonte !== 'vista';
      a.intent = ascolta ? 'listen' : 'track';
      a.alert = patrol ? 0.32 : 0.66;
      const perso = q.fonte === 'vista' && a.age - q.tempo < 0.71;
      stato(
        a,
        patrol
          ? 'vaga'
          : perso
            ? 'perso'
            : ascolta
              ? a.age - q.tempo < 0.31
                ? 'sente'
                : 'indaga'
              : 'cerca',
      );
      if (a.layer !== q.layer || resto > 0.58) {
        a.pista = null;
        if (ascolta && a.tempoStato < 0.29) a.guarda = Math.atan2(q.x - a.x, q.z - a.z);
        return this.muovi(a, q);
      }
      if (!patrol && a.tempoStato < 0.87) {
        a.guarda = a.yaw + sin(a.seed + a.tempoStato * 6) * 0.23;
        return this.fermo(a);
      }
      a.memory = 0;
    }
    return this.esplora(a);
  }

  // Intervalli sfalsati in tempo di gioco. Se un altro gruppo arriva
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
    if (!this.near(a, p, dt)) a.lost += dt;
    else a.lost = 0;
    if (a.sleep || a.dormiente || a.stun || a.wake || a.edge || a.boss || a.swing || a.attesa || !a.sees)
      return;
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
      if (
        b !== a &&
        !b.dead &&
        a.layer === b.layer &&
        this.sensi.ascolta(b, a, hypot(b.x - a.x, b.z - a.z), radius) > 0
      ) {
        b.berserk = seconds;
        b.pulse = 0.7;
        b.step = min(b.step, 0.22);
        if (!b.sees && !b.distracted) ricorda(b, a, kind, seconds + 2);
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
    this.tracce.tick(dt, this.z.actors.length);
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
    a.tempoStato += dt;
    const stordito = !!a.stun;
    for (const k of cooldowns) if (a[k]) a[k] = max(0, a[k] - dt);
    a.howl -= dt;
    if (stordito && !a.stun && a.carattere === 'rabbioso' && !a.crawl) {
      a.berserk = 2.44;
      a.rush = 1.1;
      a.step = 0;
      a.ultimoSegnale = a.age;
      this.z.emit('sprint', this.data(a));
    }
    if (a.stun || a.frozen || a.baked) stato(a, 'stordito');
    else if (a.swing) stato(a, 'attacca');
    if (
      a.age >= a.inciampo &&
      a.sees &&
      !a.boss &&
      a.film?.speed > 2.24 &&
      !a.swing &&
      !a.edge &&
      !a.rush &&
      !a.crawl &&
      !a.stun
    ) {
      if (
        a.carattere === 'instabile' ||
        a.carattere === 'imprevedibile' ||
        sin(a.age * 1.487 + a.seed) > 0.857
      )
        a.tripped = 0.39;
      a.inciampo = a.age + 6.1 + 6.2 * a.volition;
    }
    const sguardo = (a.carattere === 'osservatore' || a.stato === 'sente') && a.attesa > 0.29;
    if (!a.sleep && !a.dormiente && !a.wake && sguardo) a.riposo = 5;
    const fermo = a.sleep || a.dormiente || sguardo;
    const val = fermo ? 1 : 0;
    const passo = dt * (a.wake ? 1.84 : a.stun ? 6.4 : 3.7);
    a.pesoRiposo += max(-passo, min(passo, val - a.pesoRiposo));
    if (!a.pesoRiposo && !fermo && !a.wake) a.riposo = 0;
    if (a.crawl) a.downed = min(1, a.downed + 3.1 * dt);
    for (let i = 0; i < 6; i++) a.body.blink[i] = max(0, a.body.blink[i] - dt * 5.1);
    if (a.kind === 'ombra')
      a.translucent = !a.ink && a.flinch < 0.4 && a.swing < 0.15 && sin(a.age * 1.2 + a.seed) < 0.72;
    if (a.kind === 'fame' && a.grow > 0) a.size += min(dt * 0.63, max(0, 1.18 + a.grow - a.size));
    if (!a.espropriato && a.boss && a.mutation === 'crust') a.armor = sin(a.age * 1.6) > 0.54 ? 0.5 : 0;
    let speed =
      a.sleep || a.wake || a.stun || a.chant ? 0 : a.rush ? 2.14 : a.leap ? 2.9 : a.berserk ? 1.49 : 1;
    if (a.atterrato || a.dormiente || a.attesa || a.stato === 'inattivo') speed = 0;
    if (!a.boss && !a.rush && !a.leap && !a.berserk) {
      const onda = sin(a.seed + a.age * (1.67 + a.volition));
      let v =
        a.stato === 'vaga'
          ? a.indizio?.fonte === 'pattuglia' && a.memory
            ? 0.93
            : 0.55
          : a.stato === 'cerca'
            ? 0.77
            : 1;
      if (a.carattere === 'aggressivo' && a.sees) v *= 1.09;
      if (a.carattere === 'esitante' && a.playerDistance > 2.33 && onda > 0.76) v *= 0.035;
      if (a.carattere === 'curioso' && a.intent === 'listen') v *= 1.28;
      if (a.carattere === 'instabile') v *= onda > 0.83 ? 0 : onda < -0.36 ? 1.52 : 1;
      if (a.carattere === 'opportunista' && a.impeto > 0) v *= 1.29;
      if (a.carattere === 'imprevedibile') v *= 0.96 + 0.42 * sin(a.age * 4.268 + a.seed) + 0.2 * onda;
      a.ritmo += (v - a.ritmo) * (1 - Math.exp(-dt * 7.3));
      speed *= a.ritmo;
    }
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
  'atterrato',
  'attesa',
  'impeto',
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
