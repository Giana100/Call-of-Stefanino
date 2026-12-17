import { MathUtils, Quaternion } from 'three';
import {
  Canale,
  Posa,
  indice,
  wrap,
  saturate,
  smooth,
  windowed,
  angle,
  expFade,
  ossa,
} from './Archivio.js';
import { V, Appoggi, passo, toLocal } from './Appoggi.js';
const { sin, cos, atan2, abs, max, min, hypot, PI, floor } = Math;
const { clamp, damp, lerp } = MathUtils;
const tau = 2 * PI,
  x = V(1),
  y = V(0, 1),
  z = V(0, 0, 1),
  u = V(),
  w = V(),
  v = V(),
  turn = new Quaternion();
const common = 'xs_Neutral_FW',
  standing = 'xs_Neutral_ID',
  jog = 'xs_Neutral_FR';
export const gesti = [],
  perStato = {};
function line(key, title, ids, desc, seconds, loop = true, dirs = []) {
  const list = (perStato[key] = []);
  desc.split('|').forEach((name, i) => {
    const id = ids[i % ids.length],
      track = indice[id];
    if (!track) throw Error('Fonte mancante ' + id);
    const entry = {
      id: 'passo.' + key + '.' + i,
      classe: 'Locomozione',
      persona: 'Stefanino',
      name: title + ' · ' + name,
      base: id,
      mode: key,
      n: i,
      seconds: seconds || track.duration,
      loop,
      dir: dirs[i % dirs.length] || 0,
    };
    list.push(entry);
    gesti.push(entry);
  });
}
line(
  'idle',
  'Attesa',
  [
    standing,
    'xs_Followed_ID',
    'ky_Idle_A',
    'xs_Proud_ID',
    'xs_Depressed_ID',
    'ky_Idle_B',
    'xs_Angry_ID',
    'xs_InTheDark_ID',
    'xs_Akimbo_ID',
    'xs_Heavyset_ID',
  ],
  'respiro|controllo alle spalle|cambio piede|petto aperto|capo chino|verifica presa|teso|all’erta|riposo di lato|affaticato',
);
line(
  'fwd',
  'Passo',
  [common, 'xs_Followed_FW', 'ky_Walking_B', 'xs_Proud_FW', 'xs_Tiptoe_FW', 'xs_InTheDark_FW'],
  'normale|controllato|sciolto|disteso|sulle punte|al buio',
  0.85,
);
line(
  'back',
  'Indietro',
  ['xs_Neutral_BW', 'ky_Walking_Backwards', 'xs_Neutral_BR'],
  'tallone|ritirata|evasione',
  0.78,
  true,
  [4],
);
line(
  'side',
  'Laterale',
  ['xs_Neutral_SW', 'ky_Running_Strafe_Right', 'ky_Running_Strafe_Left', 'xs_Neutral_SR'],
  'aperto a sinistra|incrocio a destra|incrocio a sinistra|aperto a destra',
  0.79,
  true,
  [-2, 2, -2, 2],
);
line(
  'diag',
  'Diagonale',
  ['xs_CrossOver_FW', 'xs_Balance_FW', 'ky_Walking_Backwards', 'xs_Neutral_BW'],
  'avanti destra|avanti sinistra|arretra a destra|arretra a sinistra',
  0.8,
  true,
  [1, -1, 3, -3],
);
line(
  'jog',
  'Corsa',
  [jog, 'ky_Running_A', 'ky_Running_HoldingRifle', 'xs_Heavyset_FR', 'xs_Rushed_FR', 'xs_Followed_FR'],
  'regolare|rilassata|stretta|carica|rapida|inseguito',
  0.695,
);
line(
  'sprint',
  'Scatto',
  ['xs_Angry_FR', 'xs_HighKnees_FR', 'ky_Running_B', 'ke_Run', 'xs_WildArms_FR'],
  'in spinta|ginocchia alte|allungo|inclinato|evasivo',
  0.49,
);
line(
  'start',
  'Partenza',
  [
    'ky_Walking_A',
    'xs_Neutral_BW',
    'ky_Running_Strafe_Right',
    'ky_Running_Strafe_Left',
    'ky_Jump_Start',
    'xs_Crouched_FR',
  ],
  'punta|tallone|spalla destra|spalla sinistra|esplosiva|bassa',
  0.265,
  false,
  [0, 4, 2, -2, 0, 0],
);
line(
  'stop',
  'Arresto',
  ['xs_WideLegs_FW', 'ky_Dodge_Backward', 'ky_Dodge_Right', 'ky_Dodge_Left', 'lu_abbassa'],
  'puntello|arretrando|esterno destro|esterno sinistro|frenata bassa',
  0.32,
  false,
  [0, 4, 2, -2, 0],
);
line(
  'cut',
  'Cambio passo',
  ['lu_svolta', 'ky_Dodge_Left', 'ky_Dodge_Right', 'lu_spallata', 'ky_Dodge_Backward', 'ky_Dodge_Forward'],
  'taglio destro|taglio sinistro|perno destro|perno sinistro|contropiede|ripartenza',
  0.355,
  false,
  [1, -1, 2, -2, 4, 0],
);
line(
  'turn',
  'Rotazione',
  ['cmu_127_04', 'cmu_127_05', 'lu_svolta', 'xs_Balance_ID'],
  'quarto destro|quarto sinistro|inversione destra|inversione sinistra',
  0.4,
  false,
  [2, -2, 4, -4],
);
line(
  'crouch',
  'Accovacciato',
  ['xs_Crouched_ID', 'ky_Crouching', 'ke_Crouch', 'lu_abbassa'],
  'vigile|ginocchio giù|sulle punte|riparo',
  2.16,
);
line(
  'creep',
  'Passo basso',
  ['xs_Crouched_FW', 'xs_Crouched_BW', 'ky_Sneaking', 'xs_Crouched_SW', 'xs_Crouched_FR', 'ky_Crouching'],
  'avanti|indietro|fianco destro|fianco sinistro|diagonale destra|diagonale sinistra',
  0.7,
  true,
  [0, 4, 2, -2, 1, -1],
);
line(
  'prone',
  'A terra',
  ['ky_Crawling', standing, 'ky_Ranged_2H_Aiming', 'lu_copriti'],
  'avambracci|testa bassa|in appoggio|protezione laterale',
  2.42,
);
line(
  'crawl',
  'Strisciamento',
  ['ky_Crawling', 'xs_Crouched_BW', 'ky_Sneaking', 'xs_Crouched_SW'],
  'spinta|indietro|rotola a destra|rotola a sinistra',
  1.18,
  true,
  [0, 4, 2, -2],
);
line(
  'jump',
  'Salto',
  [
    'cmu_127_25',
    'ky_Jump_Full_Long',
    'ky_Jump_Full_Short',
    'ky_Jump_Idle',
    'ky_Jump_Start',
    'ky_Spawn_Air',
  ],
  'da fermo|lungo|veloce|spinta in aria|basso|planata',
  0.62,
  false,
);
line(
  'land',
  'Atterraggio',
  ['ky_Jump_Land', 'cmu_127_25', 'lu_tetto', 'lu_discesa', 'lu_abbassa', 'ky_Dodge_Forward'],
  'morbido|di tallone|spiovente|dall’alto|raccolto|in corsa',
  0.37,
  false,
);
line(
  'slide',
  'Scivolata',
  ['lu_scivolata', 'ky_Sit_Floor_Down', 'lu_sbilanciato'],
  'gamba destra|gamba sinistra|in curva',
  0.71,
  false,
);
line(
  'off',
  'Sbilanciamento',
  ['lu_sbilanciato', 'lu_impatto', 'ky_Hit_A', 'ky_Hit_B', 'lu_spallata'],
  'torsione|da sinistra|indietro|in avanti|da destra',
  0.34,
  false,
);
line(
  'recover',
  'Recupero',
  ['lu_ripresa', 'ky_Jump_Land', 'lu_pesa', 'ky_Dodge_Backward', 'xs_Balance_FW'],
  'spalla|piega|appoggio|passo indietro|braccia larghe',
  0.47,
  false,
);

// Un ottavo di giro a destra corrisponde a +1 nel sistema della visuale.
export function settore(fx, fz, yaw) {
  const d = angle(atan2(fx, -fz) - yaw);
  return Math.round((d * 4) / PI);
}
export function stabilizza(p) {
  const a = p.v;
  // Ricalibrazione delle lunghezze del busto dopo il retarget e il blending.
  u.copy(a[1]).setLength(0.499).sub(a[1]);
  for (let i = 1; i <= 9; i++) a[i].add(u);
  u.subVectors(a[2], a[1]);
  u.setLength(0.239).add(a[1]).sub(a[2]);
  a[2].add(u);
  a[3].add(u);
  return p.ricomponi();
}
function running(mode) {
  return ['jog', 'sprint', 'fwd', 'diag', 'back', 'side', 'creep', 'crawl'].includes(mode);
}
function bias(q, k, weight) {
  // Peso sull'anca interna, bacino che anticipa la spalla e ginocchio esterno aperto.
  const a = q.v,
    d = k * 0.081 * weight;
  a[0].x -= d;
  a[1].x -= d * 0.71;
  a[2].x -= d * 0.68;
  a[3].x -= d * 0.66;
  q.ruota(turn.setFromAxisAngle(y, k * 0.27 * weight), ossa.busto);
}
function aTerra(q, t, dir, n, moving) {
  const a = q.v,
    c = cos(t * tau),
    b = sin(t * tau),
    side = -sin((dir * PI) / 4),
    d = moving ? cos((dir * PI) / 4) : 0;
  a[0].set(moving ? 0.042 * b : 0.013 * (n - 1.5), 0.173 + (moving ? 0.035 * c : 0.012 * b), -0.652);
  a[1].set(0.02 * b, 0.094 - 0.036 * (n === 1), 0.488);
  a[2].set(0.023 * b, 0.253, 0.67);
  a[3].copy(a[2]).add(v.set(0, 0, 0.14));
  for (let k = 0; k < 2; k++) {
    const g = k ? 1 : -1,
      h = moving ? max(0, g * c) : 0;
    a[10 + k].set(0.095 * g, 0.017 * g * b, 0);
    a[4 + k].copy(a[1]).add(v.set(0.191 * g, 0.032 * g * b, 0.023 * h));
    a[12 + k].set(g * (0.17 + 0.145 * h) + 0.112 * side, -0.075, -0.404 + 0.237 * h);
    a[14 + k].set(g * (0.18 + 0.196 * h) + 0.175 * side, -0.09, -0.8 + 0.23 * h + 0.061 * d * g * b);
    a[16 + k].copy(a[14 + k]).add(v.set(g * 0.046, -0.04, -0.17));
    a[6 + k].set(0.304 * g, -0.065, 0.666 + 0.126 * g * b);
    a[8 + k].set(0.184 * g, 0.088, 0.866 + 0.091 * g * b);
  }
  q.ricomponi();
}
function slitta(q, t, n) {
  const a = q.v,
    d = n === 1 ? -1 : 1,
    h = sin(PI * t);
  a[0].set(d * 0.074, 0.267 + 0.049 * (1 - h), -0.145);
  a[1].set(d * -0.088, 0.443, n === 2 ? 0.219 : -0.185);
  a[2].copy(a[1]).add(v.set(0.018 * d, 0.202, 0.121));
  a[3].copy(a[2]).add(v.set(0, 0, 0.14));
  for (let k = 0; k < 2; k++) {
    const g = k ? 1 : -1;
    a[4 + k].copy(a[1]).add(v.set(0.191 * g, 0.04 * g * d, 0.012));
    a[10 + k].set(0.094 * g, 0, 0);
    q.arto(
      k,
      true,
      v.set(g * (0.13 + 0.055 * n), 0.082 - a[0].y, g === d ? 0.36 + 0.062 * h : 0.771),
      w.set(g * 0.37, 1, 0.07),
    );
    a[16 + k].copy(a[14 + k]).add(v.set(0.033 * g, 0.128, 0.123));
  }
}

function stile(p, ref, t, phase, weight = 1) {
  const { mode: m, n, dir } = ref,
    a = p.v,
    mark = sin(PI * t) * weight,
    side = dir === 0 ? (n % 2 ? 1 : -1) : Math.sign(dir),
    lean = cos((dir * PI) / 4);
  if (m === 'prone' || m === 'crawl') {
    aTerra(p, phase, dir, n, m === 'crawl');
    return;
  }
  if (m === 'slide') {
    slitta(p, t, n);
    return;
  }
  if (m === 'jump') {
    a[0].y = clamp(a[0].y, 0.79, 0.933) - 0.078 * mark;
    a[0].z = clamp(a[0].z, -0.153, 0.11);
    const d = sin(PI * t);
    for (let k = 0; k < 2; k++) {
      const g = k ? -1 : 1;
      a[14 + k].y += 0.075 * d * (1 + g * 0.55);
      a[14 + k].z += 0.121 * d * (k === n % 2 ? 1 : -1);
    }
    p.ricomponi();
    return;
  }
  if (m === 'idle') {
    a[0].x += 0.032 * sin(t * tau) * ((n % 3) - 1);
    if (n === 1 || n === 7)
      p.ruota(
        turn.setFromAxisAngle(y, (n === 1 ? -0.62 : 0.45) * windowed(t, 0.06, 0.33, 0.57, 0.92)),
        ossa.capo,
        1,
      );
    if (n === 4 || n === 9) a[1].y -= 0.05 * weight;
    if (n === 8) a[0].x -= 0.035;
  } else if (m === 'land') {
    a[0].y -= mark * [0.109, 0.18, 0.132, 0.236, 0.253, 0.12][n];
    if (n === 2 || n === 1) bias(p, side, mark);
    p.ruota(turn.setFromAxisAngle(x, mark * (0.19 + 0.065 * n)), ossa.busto);
  } else if (m === 'start' || m === 'stop') {
    const dose = m === 'stop' ? -1 : 1;
    a[0].y -= (0.059 + 0.016 * n) * mark;
    a[0].z += 0.041 * lean * mark * dose;
    p.ruota(turn.setFromAxisAngle(x, mark * lean * dose * (0.24 + 0.03 * n)), ossa.busto);
    bias(p, sin((dir * PI) / 4), mark * dose);
  } else if (m === 'turn' || m === 'cut') {
    bias(p, side, mark * (m === 'cut' ? 1.3 : 0.65));
    a[0].y -= 0.069 * mark;
    p.ruota(turn.setFromAxisAngle(y, -side * (0.23 + 0.085 * n) * mark), ossa.gambe);
  } else if (m === 'off' || m === 'recover') {
    const f = m === 'off' ? 1 : -0.62;
    bias(p, side, f * mark);
    p.ruota(turn.setFromAxisAngle(z, f * mark * 0.219 * side), ossa.busto);
    a[0].y -= (0.08 + 0.018 * n) * mark;
  } else if (m === 'creep' || m === 'crouch') {
    const low = m === 'creep';
    a[0].y = low
      ? 0.554 + 0.026 * sin(phase * 2 * tau)
      : [0.553, 0.445, 0.509, 0.475][n] + 0.012 * sin(t * tau);
    a[0].x = clamp(a[0].x, -0.046, 0.046);
    a[0].z = -0.095;
    const forward = low ? 0.224 : 0.166 + 0.042 * n;
    v.set(-0.056 * sin((dir * PI) / 4), 0.447, forward).sub(a[1]);
    for (let j = 1; j <= 9; j++) a[j].add(v);
  } else if (running(m)) {
    const roll = sin(phase * tau),
      r = m === 'sprint' ? 1 : m === 'jog' ? 0.63 : 0.29;
    const d = sin((dir * PI) / 4);
    a[0].x += 0.018 * roll;
    a[0].y -= r * 0.035;
    p.ruota(turn.setFromAxisAngle(y, -d * 0.197 + roll * (0.049 + 0.074 * r)), ossa.gambe);
    p.ruota(turn.setFromAxisAngle(x, r * 0.152 * lean), ossa.busto);
    bias(p, -d, 0.56 + 0.12 * roll);
  }
}

export class Locomozione {
  constructor() {
    this.base = new Canale();
    this.add = new Canale();
    this.p = new Posa();
    this.before = new Posa();
    this.lower = new Posa();
    this.last = new Posa();
    this.feet = new Appoggi();
    this.origin = V();
    this.hit = V();
    this.kick = V();
    this.reset();
  }
  reset() {
    this.base.reset();
    this.add.reset();
    this.feet.reset();
    this.key = null;
    this.exp = 0;
    this.yaw = null;
    this.dir = 0;
    this.idle = 0;
    this.serial = 0;
    this.airAge = 0;
    this.height = 0;
    this.ankle = 0;
    this.clock = 0;
    this.speed = 0;
    this.whirl = 0;
    this.go = 0;
    this.accent = null;
    this.age = 0;
    this.fade = 0;
    this.tired = 0;
    this.side = 0;
    this.hit.set(0, 0, 0);
    this.kick.set(0, 0, 0);
  }
  event(key, index = 0) {
    const refs = perStato[key];
    this.accent = refs[index % refs.length];
    this.age = 0;
  }
  impact(strength, side = 1) {
    this.kick.add(v.set(-side * 1.64, 0, -3.9).multiplyScalar(strength)).clampLength(0, 4);
    if (strength > 0.21) this.event('off', side < 0 ? 1 : strength > 0.7 ? 2 : 4);
  }
  decide(dt, s, speed, dir, spin) {
    const amount = abs(dir),
      moving = speed > 0.175,
      was = this.speed > 0.175;
    const delta = angle(((dir - this.dir) * PI) / 4);
    const aim = s.ads > 0.42,
      low = s.crouch > 0.48;
    const edge = (n) => (n === 0 ? 0 : abs(n) === 4 ? 1 : n > 0 ? 2 : 3);
    const active = s.onGround && !s.climbing && !s.traverse;
    if (!s.onGround && !s.climbing) {
      if (!this.airAge || s.airJumps !== this.extra) {
        this.airKind = s.airJumps ? 3 : speed > 5 ? 1 : speed > 2 ? 2 : s.vertical < 0 ? 4 : 0;
        this.airAge = 0.001;
        this.extra = s.airJumps;
      }
      this.airAge += dt;
      this.lastAir = s.vertical;
      return perStato.jump[s.glideTime && s.vertical < 0 ? 5 : this.airKind];
    }
    if (active) {
      if (this.airAge) {
        this.event(
          'land',
          s.layer > 0 ? 2 : this.lastAir < -7.5 ? 3 : low ? 4 : speed > 3 ? 5 : this.airAge > 0.45 ? 1 : 0,
        );
        this.airAge = 0;
      } else if (moving && !was) {
        this.serial++;
        this.event('start', low ? 5 : s.sprint > 0.26 ? 4 : edge(dir));
      } else if (!moving && was) {
        this.event('stop', low ? 4 : edge(this.dir));
        this.idle = 0;
      } else if (moving && abs(delta) > 1.16 && this.go <= 0) {
        this.go = 0.22;
        this.event(
          'cut',
          abs(delta) > 2.6 ? 4 + (dir === 0 ? 1 : 0) : (delta < 0 ? 1 : 0) + (abs(delta) > 1.8 ? 2 : 0),
        );
      } else if (!moving && abs(spin) > 1.57 && this.go <= 0) {
        this.go = 0.29;
        this.event('turn', (spin < 0 ? 1 : 0) + (abs(spin) > 4.2 ? 2 : 0));
      }
    }
    if (moving) this.dir = dir;
    const pick = (key, n = this.serial) => perStato[key][n % perStato[key].length];
    this.idle += dt;
    if (s.slide > 0.35) return pick('slide', this.serial % 3);
    if (s.prone > 0.4)
      return moving ? pick('crawl', edge(dir)) : pick('prone', aim ? 2 : floor(this.idle / 5));
    if (low)
      return moving
        ? pick('creep', amount === 1 ? (dir > 0 ? 4 : 5) : edge(dir))
        : pick('crouch', floor(this.idle / 4));
    if (!moving) return pick('idle', this.tired > 0.5 ? 9 : floor(this.idle / 4.25));
    if (s.sprint > 0.48 || speed > 5.1) return pick('sprint');
    if (amount === 4) return pick('back');
    if (amount === 2) return pick('side', (dir < 0 ? 0 : 1) + (this.serial % 2) * 2);
    if (amount === 1 || amount === 3) return pick('diag', (dir > 0 ? 0 : 1) + (amount === 3 ? 2 : 0));
    return speed > 3.27 ? pick('jog') : pick('fwd', aim ? 4 : s.wading ? 5 : this.serial % 4);
  }
  tick(dt, s, opt = {}) {
    const first = this.yaw === null,
      phase = s.phase / tau,
      refyaw = PI - s.yaw;
    const speed = hypot(s.vx, s.vz),
      dir = settoreAttivo(s, speed),
      a = this.p.v;
    const spin = first ? 0 : angle(refyaw - this.yaw) / max(dt, 0.00001);
    this.go = max(0, this.go - dt);
    this.tired = damp(this.tired, 1 - s.stamina, 1.28, dt);
    this.whirl = damp(this.whirl, clamp(spin, -6, 6), 13, dt);
    this.exp += dt * (1.87 + this.tired * 1.8 + s.sprint * 1.7);
    const preview = opt.entry;
    const g = preview || this.decide(dt, s, speed, dir, this.whirl);
    const m = g.mode;
    this.yaw = refyaw;
    this.origin.set(s.x, s.feet, s.z);
    if (this.key !== g.id) {
      if (this.key) {
        this.before.copia(this.lower);
        this.fade = 1;
      }
      this.key = g.id;
      this.clock = 0;
      this.duration =
        m === 'jump' ? 0.116 : m === 'slide' ? 0.146 : m === 'prone' || m === 'crawl' ? 0.315 : 0.198;
    }
    this.clock += dt;
    const t = preview
      ? opt.t
      : running(m)
        ? wrap(phase)
        : m === 'slide'
          ? 1 - s.slideTime / 0.71
          : m === 'jump'
            ? saturate(this.airAge / (0.62 + 0.08 * s.airJumps))
            : wrap(this.clock / g.seconds);
    const p = this.p.leggi(g.base, t, g.loop);
    this.ref = g;
    this.progress = t;
    a[0].x = clamp(a[0].x, -0.064, 0.064);
    a[0].y = clamp(a[0].y, 0.75, 0.922);
    a[0].z = clamp(a[0].z, -0.07, 0.053);
    if (m !== 'jump') a[0].y = lerp(a[0].y, 0.875 + 0.014 * cos(tau * 2 * (phase - 0.14)), 0.65);
    stile(p, g, t, phase);
    if (this.fade) {
      this.fade = max(0, this.fade - dt / this.duration);
      p.interpola(this.before, smooth(this.fade));
    }
    this.lower.copia(p);
    if (!preview && this.accent) {
      this.age += dt;
      if (this.age < this.accent.seconds) {
        const g2 = this.accent,
          r = this.age / g2.seconds,
          mask = windowed(r, 0, 0.3, 0.64, 1);
        const e = this.add.leggi(g2.base, r, dt, 0.12, false);
        if (m !== 'crawl' && m !== 'prone' && m !== 'slide' && m !== 'jump') {
          p.interpola(e, 0.24 * mask, ossa.busto);
          stile(p, g2, r, phase, 1 - 0.57 * s.prone);
        }
      } else if (this.accent.mode === 'off') this.event('recover', this.accent.n);
      else this.accent = null;
    }
    const accel = clamp(((speed - this.speed) / max(0.001, dt)) * 0.027, -0.64, 0.62);
    this.side = damp(this.side, accel, 8, dt);
    this.speed = speed;
    this.kick.addScaledVector(this.hit, -152 * dt).multiplyScalar(Math.exp(-17 * dt));
    this.hit.addScaledVector(this.kick, dt);
    if (m !== 'crawl' && m !== 'prone') {
      a[0].z += 0.027 * this.side;
      p.ruota(
        turn.setFromAxisAngle(z, -0.026 * this.whirl + 0.007 * sin(this.exp) + this.hit.x),
        ossa.busto,
      );
      p.ruota(turn.setFromAxisAngle(x, 0.176 * this.side + 0.106 * this.tired + this.hit.z), ossa.busto);
      const air = (0.006 + 0.008 * this.tired + 0.003 * s.sprint) * sin(this.exp);
      for (let j = 1; j <= 9; j++) {
        a[j].y += air * (j === 2 || j === 3 ? 0.6 : 1);
        a[j].z += 0.57 * air;
      }
    }
    if (!preview || opt.aim) {
      p.ruota(turn.setFromAxisAngle(y, clamp(this.whirl * 0.038, -0.24, 0.24)), ossa.capo, 1);
      p.ruota(turn.setFromAxisAngle(x, -s.pitch * 0.58), ossa.capo, 1);
      const h = s.pitch * 0.16 * (1 - s.prone);
      p.ruota(turn.setFromAxisAngle(x, -h), ossa.busto);
    }
    if (opt.correct) opt.correct(p, s);
    stabilizza(p);
    a[0].z += opt.offset || 0;
    this.feet.tick(p, dt, s.x, s.feet, s.z, refyaw, s.vx, s.vz, phase, {
      alt: opt.alt,
      low: max(s.crouch, s.action?.lower || 0),
      sprint: s.sprint,
      calm: s.ads > 0.3,
      offset: opt.offset || 0,
      grounded: s.onGround && !s.climbing && !s.traverse && m !== 'jump',
      contact: (1 - smooth((s.prone - 0.026) / 0.43)) * (1 - smooth((s.slide - 0.04) / 0.48)),
      turn: abs(this.whirl) > 0.36,
    });
    return p;
  }
}
function settoreAttivo(s, speed) {
  return speed > 0.05 ? settore(s.vx, s.vz, s.yaw) : 0;
}
