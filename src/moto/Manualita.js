import { cucina } from './Cucina.js';
import { compagnia } from './Compagnia.js';
import { MathUtils } from 'three';
import { maniere, ricetta } from './Repertorio.js';
import { Dettagli } from './Dettagli.js';
import { smooth, saturate, windowed, wrap } from './Archivio.js';
const { sin, cos, PI, abs, max, min, exp } = Math,
  { lerp, clamp } = MathUtils;
const pulse = (u, a, b) => sin(PI * saturate((u - a) / (b - a)));
const arc = (u, a, b, c, d) => windowed(u, a, b, c, d);
function move(hand, amount, x, y, z) {
  hand[0] = lerp(hand[0], x, amount);
  hand[1] = lerp(hand[1], y, amount);
  hand[2] = lerp(hand[2], z, amount);
}
// Posizioni di presentazione misurate con il FOV verticale costante delle mani.
// La traiettoria della mano fuori presa deve lasciare visibile il meccanismo.
const presentazione = {
  brodo: [71, -54, -592, 0.32, 0.36, -0.16],
  viola: [33, 13, -427, 0.28, 0.36, -0.28],
  fionda: [85, 33, -415, 0.14, 0.56, -0.11],
  mucca: [108, -45, -569, 0.19, 0.56, -0.21],
  padella: [126, 15, -636, 0.21, 0.777, -0.211],
  panettone: [124, -21, -634, 0.125, 0.657, -0.12],
  anguria: [39, 10, -504, 0.311, 0.39, -0.066],
  uovo: [63, 41, -507, 0.11, 0.43, -0.09],
  magnum: [91, -12, -554, 0.21, 0.466, -0.23],
  cavatappi: [105, 8, -556, 0.16, 0.624, -0.124],
  gelato: [73, 8, -593, 0.164, 0.569, -0.08],
  foto: [68, 33, -428, 0.26, 0.52, -0.03],
  dado: [41, 24, -454, 0.169, 0.83, -0.05],
  meganavi: [127, -16, -589, 0.22, 0.63, -0.16],
  mimetico: [73, -6, -518, 0.31, 0.77, -0.21],
  usucapione: [103, -14, -596, 0.081, 0.74, -0.14],
  cinghiale: [99, -17, -531, 0.24, 0.95, -0.14],
  pinguino: [72, -27, -449, 0.25, 0.73, -0.094],
  retro: [112, -46, -622, 0.15, 0.69, -0.17],
  tornio: [122, -9, -524, 0.255, 0.66, -0.23],
  divano: [110, 19, -533, 0.33, 0.56, -0.06],
  yogurt: [94, -29, -514, 0.31, 0.56, -0.1],
  proloco: [88, -32, -592, 0.25, 0.61, -0.12],
  sondaggio: [31, 17, -398, 0.19, 0.67, -0.1],
  undici: [126, 44, -649, 0.04, 0.59, -0.16],
  pizza: [52, 23, -452, 0.657, 0.071, -0.083],
  gorgonzola: [82, 97, -508, 0.14, 0.23, 0.172],
  pala: [124, -38, -592, 0.05, 0.67, -0.196],
  pecorino: [43, 34, -487, 0.443, 0.156, 0.039],
  lambrusco: [74, 49, -599, 0.051, 0.114, -0.229],
  cantucci: [79, 12, -495, 0.211, 0.451, 0.069],
  schiaccio: [47, 47, -477, 0.59, 0.244, 0.088],
  uvetta: [117, 27, -512, 0.067, 0.48, 0.047],
  pane: [24, 22, -429, 0.33, 0.211, 0.034],
  lampredotto: [53, -7, -529, 0.47, 0.231, -0.119],
  prosciutto: [121, 7, -581, 0.19, 0.558, 0.191],
  caffe: [92, 39, -516, 0.15, 0.38, -0.071],
  parmigiano: [73, 16, -515, 0.11, 0.328, -0.08],
  grissini: [121, -21, -615, 0.15, 0.407, -0.09],
  fagioli: [97, 14, -507, 0.18, 0.54, -0.083],
  salame: [72, -7, -524, 0.313, 0.77, -0.107],
  ceci: [67, -62, -566, 0.14, 0.47, 0.081],
  zuppa: [83, -12, -581, 0.41, 0.277, -0.074],
  filone: [143, 22, -491, 0.207, 0.568, -0.063],
  mortadella: [167, 7, -607, 0.029, 0.611, 0.064],
};
const carica = {
  // Il rifornimento espone di lato il contenitore. Il piano delle mani
  // resta solidale al telaio, anche se si ruota un pezzo nel suo alloggio.
  mortadella: [177, 63, -653, 0.09, 0.16, -0.161],
  comune: [94, -12, -491, 0.23, 0.58, 0.092],
  proloco: [106, -2, -524, 0.22, 0.54, -0.17],
  tornio: [143, 35, -559, 0.111, 0.52, -0.141],
  mattarello: [125, -24, -601, 0.32, 0.52, -0.169],
  cucchiaio: [131, -19, -627, 0.151, 0.56, -0.174],
  cinque: [133, 23, -588, 0.117, 0.52, -0.104],
  pala: [147, -81, -691, 0.099, 0.614, -0.185],
  padella: [88, 51, -469, 0.389, 0.25, 0.149],
  parmigiano: [24, 35, -532, 0.242, 0.43, 0.22],
  salame: [113, -21, -558, 0.272, 0.53, 0.176],
  undici: [143, 46, -593, 0.06, 0.5, 0.152],
  mucca: [128, 3, -665, 0.183, 0.584, -0.091],
  sagra: [134, 63, -667, 0.28, 0.56, -0.066],
  forno: [142, 25, -675, 0.174, 0.55, 0.063],
  cinta: [146, 26, -665, 0.218, 0.45, 0.132],
  yogurt: [194, -2, -518, 0.204, 0.43, 1.23],
  sondaggio: [82, -20, -513, 0.284, 0.41, 0.152],
  chianti: [155, -63, -581, 0.127, 0.41, 0.23],
  brodo: [119, -37, -571, 0.143, 0.37, 0.21],
  retro: [162, 125, -609, 0.131, 0.512, -0.251],
  usucapione: [174, 103, -620, 0.169, 0.522, -0.093],
  teseo: [178, 115, -624, 0.112, 0.474, -0.103],
  gorgonzola: [157, 109, -536, 0.203, 0.481, 0.045],
  lambrusco: [182, 72, -556, 0.17, 0.46, 0.059],
  caffe: [81, -58, -556, 0.277, 0.33, 0.064],
  filone: [149, 8, -537, 0.11, 0.521, 0.021],
  uvetta: [128, -106, -533, 0.072, 0.421, 0.021],
  cantucci: [115, -26, -534, 0.272, 0.345, 0.119],
};
function mira(P, A, pose, k) {
  for (let j = 0; j < 3; j++) P.setComponent(j, lerp(P.getComponent(j), pose[j], k));
  A.set(lerp(A.x, pose[3], k), lerp(A.y, pose[4], k), lerp(A.z, pose[5], k), 'YXZ');
}
// Le prese sono misurate nello spazio locale di ogni scultura. Tutti gli scostamenti in millimetri.
export class Manualita {
  constructor() {
    this.tool = -1;
    this.lastAge = 0;
    this.lastCheck = 1;
    this.lastFill = 1;
    this.weight = 0;
    this.flex = 0;
    this.speed = 0;
  }
  applica(dt, s, rig, kit, tool, params, lean) {
    const { left: L, right: R } = params;
    const item = tool.key,
      [mass, handle, rebound, side, turn] = maniere[item];
    const fx = (kit.details ??= new Dettagli(kit, item));
    fx.clear();
    const { cell, slide } = kit,
      P = rig.position,
      A = rig.rotation;
    // Queste impugnature hanno una guardia chiusa. Il contraccolpo
    // muove il telaio con la mano e la presa parte già dal lato interno.
    const avvolta =
      item === 'divano' ||
      item === 'nonci' ||
      item === 'comune' ||
      item === 'quattordici' ||
      item === 'nofly' ||
      item === 'fune' ||
      item === 'meganavi' ||
      item === 'undici' ||
      item === 'pinguino' ||
      item === 'pastina' ||
      item === 'usucapione' ||
      item === 'caffe' ||
      item === 'panettone';
    const preview = ricetta(s),
      event = preview?.kind,
      t = preview ? saturate(preview.t / preview.duration) : 0;
    const reload = s.maintenance > 0 ? 1 - s.maintenance : s.reload > 0 ? s.reload : 0,
      m = s.motionWeapon === s.weapon ? (s.motionAge ?? 5) : 5;
    const inspect = s.inspect > 0 ? 1 - s.inspect : 0;
    const check = arc(inspect, 0.012, 0.238, 0.742, 0.984) * (1 - lean) * (1 - (s.ads || 0));
    const rare = !!s.rare && check > 0;
    const air = s.air || 0,
      gait = s.speed || 0,
      run = s.sprint || 0,
      phase = s.phase || 0,
      wind = 1 - (s.stamina ?? 1),
      now = s.time || 0;
    const safety = (1 - 0.93 * (s.ads || 0)) * (1 - lean);
    if (this.tool !== tool.id) {
      this.tool = tool.id;
      this.lastAge = 0;
      this.lastCheck = this.lastFill = 0;
      this.flex = this.speed = 0;
    }
    const cue = (name, level, pitch, which, at) => {
      const old = which === 0 ? this.lastCheck : which === 1 ? this.lastFill : this.lastAge;
      const current = which === 0 ? inspect : which === 1 ? reload : m;
      if ((old > current || old < at) && current >= at && current - at < 0.16)
        s.clack?.(name, level, pitch);
    };
    // La massa agisce sui tre assi, inclusa la presa opposta e il ritardo elastico.
    const shape = sin(phase + side),
      step = cos(phase * 2 - 0.52),
      breathe = sin(now * (2.39 + 1.87 * wind) + side);
    const tension = (s.kick || 0) * rebound + (s.landForce || 0) * mass + (s.lookY || 0) * 2.4;
    this.speed += dt * (80 * (tension - this.flex) - 12 * this.speed);
    this.flex = clamp(this.flex + this.speed * dt, -0.41, 1.72);
    A.z +=
      safety * (0.012 * side * cos(now * 1.83) + 0.057 * shape * gait * turn + 0.029 * side * this.flex);
    A.x +=
      safety *
      (0.021 * wind * breathe * mass -
        0.044 * this.flex * mass -
        0.129 * air * turn -
        0.099 * (s.land || 0) * mass);
    A.y +=
      safety *
      ((side * 0.099 + 0.085 * turn) * run +
        0.016 * turn * cos(phase) * gait -
        0.029 * wind * cos(now * 2.71));
    P.x +=
      safety *
      (side * 5 * sin(now * 1.67) +
        gait * (mass * 6 * step + side * 11 * shape) +
        side * (s.swap || 0) * 72);
    P.y +=
      safety *
      ((1.4 + wind * (4 + mass * 2)) * breathe +
        (3.29 * step - mass * 4.19 * shape) * gait -
        9 * this.flex +
        air * 19 * side);
    P.z +=
      safety *
      ((s.swap || 0) * handle * 0.28 +
        gait * shape * side * 8 +
        wind * 10 * breathe -
        run * handle * 0.156);
    params.lRot += safety * (0.052 * breathe * mass + side * (0.177 * run + 0.05 * air));
    const b = sin(PI * t),
      arcUp = arc(t, 0, 0.29, 0.56, 1);
    if (event) {
      // Il parmigiano poggia con tutto il suo peso sulla sinistra.
      const sostiene = item === 'parmigiano';
      switch (event) {
        case 'vesti': {
          const h = 1 - smooth(t / 0.78);
          P.x += h * (56 + 62 * side);
          P.y -= h * (277 + handle * 0.31);
          P.z += h * 75;
          A.z += 0.74 * side * h;
          A.x += h * (0.38 - 0.22 * turn) + 0.11 * pulse(t, 0.62, 0.94);
          if (
            !sostiene &&
            item !== 'undici' &&
            item !== 'foto' &&
            item !== 'proloco' &&
            item !== 'fagioli'
          ) {
            L[1] -= 111 * pulse(t, 0.32, 0.84);
            params.open = max(params.open, 1 - smooth(t * 2));
          }
          break;
        }
        case 'estrae': {
          const h = 1 - smooth(t / 0.83);
          P.x -= h * (73 + 59 * side);
          P.y -= h * (181 + 34 * mass);
          P.z += b * 48;
          A.z -= h * turn * 0.764;
          A.x += 0.134 * mass * b;
          if (!sostiene) L[2] += handle * h * 0.61;
          break;
        }
        case 'assetto':
          P.z += b * handle * 0.35;
          P.x -= b * mass * 17;
          A.y += 0.29 * side * b;
          A.z += 0.174 * b;
          if (!sostiene) {
            L[1] -= handle * 0.35 * b;
            params.open = max(params.open, 0.74 * b);
          }
          break;
        case 'urto':
          A.z += sin(t * 7) * b * rebound * 0.55 * side;
          A.x += 0.19 * arcUp * rebound;
          P.x += side * 53 * b;
          P.z += 0.47 * handle * arcUp;
          P.y -= b * 21 * mass;
          R[0] += (avvolta ? 1.2 : 10) * b;
          break;
        case 'vuoto':
          A.y -= 0.53 * turn * b;
          A.z += side * b * 0.416;
          P.y += b * 35;
          if (!sostiene) {
            L[0] -= b * 81;
            L[1] -= 52 * b;
            params.open = max(params.open, b);
            params.lRot += 0.46 * b;
          }
          break;
        case 'raccogli':
          A.y += b * 0.218 * turn;
          A.z -= 0.43 * side * b;
          A.x -= b * 0.422;
          P.z -= handle * 0.34 * b;
          P.y -= b * 123;
          P.x -= b * 82;
          R[0] += b * (avvolta ? 1.6 : 32);
          params.rOpen = (avvolta ? 0.18 : 1) * b;
          break;
        case 'lascia': {
          const h = smooth(t / 0.718);
          P.x -= h * (104 + 36 * side);
          P.z -= h * 127;
          P.y -= h * (handle * 0.39 + 184);
          A.z += h * 0.69 * side;
          A.x -= 0.33 * h;
          params.open = params.rOpen = smooth((t - 0.31) / 0.21);
          break;
        }
        case 'annulla':
          A.z += side * 0.37 * arcUp;
          P.y -= 57 * b;
          P.x += mass * 31 * b;
          P.z += 0.377 * b * handle;
          L[1] -= 85 * arcUp;
          L[2] += 74 * side * b;
          break;
      }
    }
    if (check > 0) {
      const sign = side > 0 ? 1 : -1,
        roll = sin(2 * PI * inspect);
      A.x += check * (-0.22 + roll * 0.176 * rebound);
      A.y += check * (0.308 * turn + 0.313 * side * roll);
      A.z += check * (-0.171 * turn * sign + roll * 0.14);
      P.x -= check * (64 + 21 * sign);
      P.z -= check * (14 + 18 * mass);
      P.y += check * (11 + side * 18);
      params.lRot += check * 0.185 * sign;
    }
    if (check)
      mira(
        P,
        A,
        presentazione[item] ?? [
          tool.throwable ? 38 : 119,
          tool.throwable ? 45 : 10,
          tool.throwable ? -464 : tool.compact ? -512 : -637,
          tool.throwable ? 0.38 : 0.127,
          tool.throwable ? 0.19 : 0.663,
          -0.092,
        ],
        check * 0.887,
      );
    if (reload > 0) {
      const salita = arc(reload, 0, 0.231, 0.748, 1);
      if (carica[item]) mira(P, A, carica[item], salita);
      if (tool.throwable || item === 'lampredotto') {
        mira(P, A, presentazione[item] || [68, 31, -443, 0.39, 0.25, -0.131], salita * 0.89);
        A.z += 0.23 * sin(PI * reload * 2) * salita;
      }
    }
    const tap = (a, b) => pulse(inspect, a, a + 0.086) + 0.83 * pulse(inspect, b, b + 0.097);
    const maintenance = reload ? sin(reload * PI) : 0;
    switch (item) {
      case 'pane': {
        const squeeze = tap(0.311, 0.533);
        cell.scale.y *= 1 - 0.119 * squeeze;
        R[0] -= 6 * squeeze;
        L[0] += 16 * squeeze;
        L[1] += 33 * check;
        params.lRot += 0.212 * squeeze;
        fx.crumbs([-66, -70, -57], (inspect - 0.35) * 2.02, rare ? 1.71 : 1);
        if (rare) {
          cell.scale.y *= 1 - 0.245 * pulse(inspect, 0.507, 0.84);
          A.x += 0.26 * pulse(inspect, 0.552, 0.84);
        }
        cue('crumb', 0.45, 0.9, 0, 0.373);
        cue('crumb', 0.39, 0.84, 0, 0.577);
        break;
      }
      case 'schiaccio': {
        const w = arc(inspect, 0.201, 0.347, 0.589, 0.769);
        cell.rotation.y += smooth((inspect - 0.23) / 0.5) * PI * 2 * (rare ? 2 : 1);
        cell.rotation.z += 0.12 * w * sin(13 * inspect);
        cell.position.y += w * (rare ? 90 : 19);
        cell.rotation.x += rare ? 2 * PI * smooth((inspect - 0.31) / 0.4) : 0;
        move(R, w, -1, -141, -45);
        R[0] += 32 * Math.sin(w * PI);
        R[1] -= 36 * Math.sin(w * PI);
        move(L, w, -121, -157, -76);
        params.rOpen = w * 0.62;
        params.open = w;
        params.rRot += 0.65 * w;
        if (m < 0.2) cell.rotation.y += smooth(m / 0.2) * 2 * PI;
        fx.crumbs([-3, -92, -51], (inspect - 0.51) * 3.15, 0.68);
        cue('flick', 0.44, 1.39, 0, 0.358);
        break;
      }
      case 'pizza': {
        const reach = arc(inspect, 0.162, 0.32, 0.638, 0.829),
          pull = arc(inspect, 0.315, 0.573, 0.658, 0.737);
        const tip = [-84 - 66 * pull, -66 + 96 * pull, -37 + 23 * pull];
        P.y -= 24 * reach;
        if (reach > 0) fx.pinza = { tip, reach };
        fx.filante(cell, tip, pull);
        const catchUp = sin(PI * saturate(m / 0.18));
        cell.rotation.z += 0.137 * catchUp;
        if (rare) {
          const bite = arc(inspect, 0.496, 0.61, 0.647, 0.74);
          P.z += 201 * bite;
          P.y -= 67 * bite;
          A.x += 0.64 * bite;
          P.x -= 56 * bite;
          const hide = arc(inspect, 0.731, 0.806, 0.907, 0.988);
          A.y += sin(31 * inspect) * 0.14 * hide;
          cell.rotation.y += PI * sin(PI * smooth((inspect - 0.769) / 0.202));
          fx.bite.value = arc(inspect, 0.605, 0.631, 0.92, 1);
          fx.crumbs([-19, -78, 49], (inspect - 0.632) * 3.4, 0.91);
          cue('crumb', 0.84, 0.73, 0, 0.62);
        } else cue('flick', 0.31, 0.66, 0, 0.389);
        break;
      }
      case 'filone': {
        const sospeso = arc(reload, 0.34, 0.457, 0.602, 0.718);
        cell.position.z += 66 * sospeso;
        cell.rotation.y += 0.289 * sospeso;
        const lock = pulse(reload, 0.544, 0.696);
        P.y -= 17 * lock;
        A.x += 0.116 * lock;
        fx.steam(
          [-5, 8, -196],
          reload * 3.4,
          max(pulse(reload, 0.566, 0.893), rare ? pulse(inspect, 0.257, 0.786) * 1.55 : 0),
          -1,
        );
        fx.crumbs([-5, -53, -226], (reload - 0.589) * 3.06, 1.18);
        if (check) {
          L[2] -= (66 + 48 * sin(inspect * 15)) * check;
          A.y += check * 0.24;
          params.lRot += 0.29 * check;
        }
        cue('crumb', 0.67, 0.81, 1, 0.602);
        break;
      }
      case 'gorgonzola': {
        const wave = sin(69 * inspect),
          shake = arc(inspect, 0.177, 0.268, 0.59, 0.714);
        P.x -= 36 * shake * wave;
        P.y += 57 * shake * wave;
        A.z -= 0.294 * wave * shake;
        A.x += 0.177 * wave * shake;
        move(L, check, -189, -288, -158);
        R[1] -= 12 * shake;
        for (let i = 0; i < 10; i++) cue('ball', 0.51, 0.87 + 0.061 * (i % 3), 0, 0.204 + 0.046 * i);
        const hiss = max(pulse(m, 0, 0.22), rare ? pulse(inspect, 0.634, 0.866) : 0);
        fx.steam([0, -4, -24], now * 4.6, hiss, 1);
        slide.position.y -= hiss * 6;
        break;
      }

      case 'pala': {
        const flip = arc(inspect, 0.176, 0.38, 0.611, 0.88),
          plant = pulse(m, 0.05, 0.54);
        const arcW = rare ? sin(17 * inspect) * 0.52 : 0.0;
        move(L, flip, -11, -69, -134);
        move(R, flip, 22, -129, -16);
        params.rRot -= flip * 1.07;
        params.lRot += 0.57 * flip;
        A.z += flip * (0.5 + arcW);
        A.y += flip * 0.7;
        P.z -= 148 * flip;
        P.y -= 72 * plant;
        if (reload) {
          L[2] -= 128 * maintenance;
          params.open = 0.53 * maintenance;
          A.x += 0.64 * maintenance;
        }
        cue('flick', 0.43, 0.78, 0, 0.37);
        break;
      }
      case 'uvetta': {
        for (const [i, f] of fx.flaps.entries())
          f.rotation.z = (i ? -1 : 1) * 2.19 * arc(reload, 0.158, 0.263, 0.753, 0.86);
        const meter = arc(inspect, 0.266, 0.436, 0.623, 0.738);
        move(L, meter, -112, 8, -128);
        params.lRot += 0.628 * meter;
        A.z += 0.45 * meter;
        if (rare) fx.crumbs([0, 34, -123], (inspect - 0.384) * 2.21, 1.3, 1.86);
        cue('paper', 0.58, 0.91, 1, 0.239);
        cue('seed', 0.58, 1.08, 1, 0.45);
        cue('ball', 0.39, 0.68, 0, 0.419);
        break;
      }
      case 'cantucci': {
        const arm = arc(inspect, 0.176, 0.295, 0.756, 0.901),
          grab = Math.max(arc(inspect, 0.294, 0.477, 0.55, 0.752), arc(reload, 0.274, 0.406, 0.573, 0.787)),
          eat = rare ? arc(inspect, 0.423, 0.523, 0.564, 0.71) : 0;
        const dolce = fx.cookie;
        const h = dolce.userData.home;
        const pos = [
          h.x - 119 * grab * grab,
          h.y + 83 * grab - 98 * eat + cell.position.y - cell.userData.home.y,
          h.z + 50 * grab * grab + eat * 284,
        ];
        dolce.position.fromArray(pos);
        dolce.visible = !rare || inspect < 0.584 || inspect > 0.928;
        dolce.rotation.set(0.54 * grab, 0.087 * grab, (reload ? 0.46 : -0.16) * grab);
        // Il polso sinistro segue il biscotto dal bordo del cartoccio.
        params.lRot += 0.66 * arm;
        A.z += 0.463 * check;
        if (rare) {
          cue('crumb', 0.8, 1.19, 0, 0.535);
          fx.crumbs(pos, (inspect - 0.56) * 2.67, 1.32);
        } else cue('paper', 0.42, 0.87, 0, 0.295);
        break;
      }
      case 'pecorino': {
        const tapW = tap(0.318, 0.495),
          w = arc(inspect, 0.144, 0.26, 0.658, 0.789);
        move(L, w, -83, 4 - 48 * tapW, -57);
        params.lRot += 0.671 * w;
        A.x -= tapW * 0.058;
        P.y -= tapW * 6;
        R[0] += 7 * check;
        if (rare) {
          const sniff = pulse(inspect, 0.591, 0.888);
          P.z += 159 * sniff;
          A.x += 0.35 * sniff;
        }
        cue('tap', 0.74, 0.779, 0, 0.362);
        cue('tap', 0.54, 0.82, 0, 0.544);
        break;
      }
      case 'lambrusco': {
        const roll = sin(2 * PI * inspect) * check;
        fx.liquid.visible = cell.visible;
        fx.liquid.rotation.z = -A.z + 0.101 * this.flex;
        fx.liquid.position.y = 17 + 6 * sin(15 * inspect) * check + 4 * this.flex;
        A.z += roll * 0.51;
        P.z -= check * 49;
        const cork = rare ? arc(inspect, 0.362, 0.512, 0.67, 0.778) : pulse(inspect, 0.281, 0.643) * 0.16;
        slide.position.y += 62 * cork;
        slide.rotation.y += 3.31 * cork;
        move(L, arc(inspect, 0.137, 0.31, 0.735, 0.873), -52, 49 + 51 * cork, -84);
        params.lRot += 0.74 * check;
        fx.steam([0, 68, -76], inspect * 3.7, rare ? pulse(inspect, 0.415, 0.711) : 0);
        cue('cork', rare ? 0.69 : 0.33, rare ? 1.13 : 0.81, 0, 0.438);
        break;
      }
      case 'caffe': {
        const place = arc(reload, 0.17, 0.362, 0.52, 0.681),
          press = arc(reload, 0.322, 0.471, 0.62, 0.75);
        const u = fx.pod;
        u.visible = reload > 0.061 && reload < 0.563;
        u.position.set(-223 + 223 * place, -213 + 271 * place - 94 * press, -15 - 74 * place);
        u.rotation.z = 0.27 * (1 - place);
        u.scale.setScalar(arc(reload, 0.05, 0.147, 0.496, 0.558));
        move(L, arc(reload, 0.067, 0.24, 0.433, 0.582), u.position.x - 57, u.position.y - 6, u.position.z);
        params.open = max(params.open, pulse(reload, 0.43, 0.56));
        const vent = max(
          pulse(m, 0, 0.39),
          pulse(reload, 0.579, 0.956),
          rare ? pulse(inspect, 0.274, 0.809) * 1.57 : 0,
        );
        fx.steam([-39, -11, -179], now * 1.794, vent);
        slide.position.y += tap(0.332, 0.604) * 9;
        cue('flick', 0.58, 0.91, 1, 0.477);
        cue('hiss', 0.59, 1.05, 1, 0.667);
        if (rare) cue('hiss', 0.81, 0.77, 0, 0.395);
        break;
      }
      case 'mortadella': {
        const dance = check || arc(reload, 0.05, 0.284, 0.624, 0.92);
        A.y += dance * 0.56;
        A.z += 0.488 * dance;
        P.z -= 93 * dance;
        cell.position.z += 42 * dance;
        cell.position.y += 1.2 * dance;
        cell.rotation.z += dance * 2.82;
        // La forma scorre sulla culla. Il telaio resta su entrambe le
        // impugnature e l'operatore lo inclina per mostrare la targhetta.
        params.lRot += 0.065 * dance;
        if (rare) {
          P.y -= pulse(inspect, 0.416, 0.722) * 68;
          A.x += 0.46 * pulse(inspect, 0.411, 0.792);
        }
        fx.steam([0, 11, -141], now * 1.152, dance * 0.41);
        cue('chord', 0.81, 0.728, 0, 0.343);
        break;
      }
      case 'prosciutto': {
        const incoming = arc(m, 1.114, 1.217, 1.371, 1.545);
        cell.rotation.y = PI * 2 * smooth((m - 1.097) / 0.318);
        cell.position.z -= 121 * pulse(m, 1.08, 1.372);
        cell.rotation.z -= 0.274 * incoming;
        R[0] += 31 * incoming;
        L[1] -= 19 * incoming;
        P.z += 46 * incoming;
        params.rRot -= 0.31 * incoming;
        A.y += check * (0.7 + 0.3 * sin(inspect * 14));
        P.x -= 75 * check;
        A.z += 0.31 * maintenance;
        if (rare) {
          A.y += 0.61 * sin(17 * inspect) * check;
          P.z -= 121 * check;
        }
        cue('tap', 0.81, 0.58, 2, 1.333);
        break;
      }
      case 'ceci': {
        const stretch = check * (0.37 + 0.13 * sin(33 * inspect)) * (rare ? 1.9 : 1),
          d = 116 * stretch;
        slide.scale.z += d / 99;
        slide.position.z += d * 0.51;
        cell.position.z += d;
        R[2] += d;
        params.rRot += 0.41 * stretch;
        cue('flick', 0.41, 1.61, 0, 0.421);
        break;
      }
      case 'grissini': {
        const u = arc(inspect, 0.213, 0.33, 0.68, 0.812);
        move(L, u, -202 + 32 * sin(13 * inspect), -75, -221);
        params.open = u * 0.44;
        A.y -= 0.39 * u;
        A.x += 0.413 * u;
        P.z -= 72 * check;
        slide.rotation.x += 0.061 * sin(96 * inspect) * u * (rare ? 4 : 1);
        fx.crumbs([-43, -39, -244], (inspect - 0.532) * 2.48, rare ? 1.5 : 0.56);
        cue('flick', 0.57, rare ? 0.61 : 1.37, 0, 0.514);
        break;
      }
      case 'zuppa': {
        const lid = arc(inspect, 0.142, 0.333, 0.669, 0.889);
        slide.position.x -= 115 * lid;
        slide.position.y += 73 * lid;
        slide.rotation.z -= 0.87 * lid;
        move(L, lid, -147, 8, -111);
        const steam = max(maintenance, check, pulse(m, 0.09, 0.581));
        fx.steam([0, -43, -129], now * 1.323, steam * (rare ? 1.6 : 1));
        if (rare) {
          P.y -= 43 * tap(0.42, 0.641);
          A.x += 0.29 * lid;
        }
        cue('hiss', 0.53, 0.81, 0, 0.342);
        break;
      }
      case 'salame': {
        const wave = check * sin(inspect * (rare ? 31 : 14));
        A.y += wave * (rare ? 0.63 : 0.24);
        A.x += 0.31 * wave;
        P.y += wave * 39;
        P.x += wave * 47;
        slide.rotation.x += wave * 1.29;
        move(L, maintenance, -19, -46, -177);
        params.open = max(params.open, 0.59 * maintenance);
        break;
      }
      case 'fagioli': {
        const r = check * sin(inspect * 47);
        cell.position.y += 18 * check - 11 * r;
        A.x += 0.13 * r;
        P.x -= 23 * r;
        move(L, check, -49, -11, -74);
        if (rare) fx.crumbs([0, 25, -76], (inspect - 0.463) * 2.43, 0.84);
        cue('seed', 0.49, 0.68, 0, 0.349);
        break;
      }
      case 'parmigiano': {
        const r = tap(0.27, 0.521);
        A.y -= 0.38 * check;
        A.z += r * 0.211;
        move(L, check, -137 + 42 * r, -31, -115);
        params.lRot += 0.681 * check;
        if (rare) fx.crumbs([-117, -27, -126], (inspect - 0.533) * 2.472);
        if (reload) {
          A.x += 0.51 * maintenance;
          // La sinistra resta chiusa sul manico mentre inclina la forma.
          L[0] -= 1.6 * maintenance;
        }
        cue('tap', 0.58, 0.568, 0, 0.319);
        cue('tap', 0.63, 0.574, 0, 0.577);
        break;
      }
      case 'lampredotto': {
        const raise = arc(inspect, 0.136, 0.319, 0.633, 0.879);
        slide.position.y += 41 * raise;
        slide.rotation.z -= 0.299 * raise;
        P.z += 22 * raise;
        // La sinistra accompagna la calotta dal lato del taglio.
        move(L, raise, -124.8, 24, -68);
        fx.steam([-43, 10, -49], now * 1.31, raise * 0.84);
        if (rare) {
          P.x += 39 * sin(inspect * 41) * check;
          fx.crumbs([-79, -12, -75], (inspect - 0.496) * 2.14);
        }
        cue('hiss', 0.23, 0.642, 0, 0.448);
        break;
      }
    }
    if (tool.gruppo) compagnia(dt, s, kit, tool, params, fx, P, A, check, inspect, m, reload, rare, cue);
    else cucina(s, kit, tool, params, fx, P, A, check, inspect, m, reload, rare, cue);
    this.lastAge = m;
    this.lastCheck = inspect;
    this.lastFill = reload;
    return params;
  }
}
