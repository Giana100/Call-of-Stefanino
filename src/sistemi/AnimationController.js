import * as T from 'three';
import { aggiornaDosatore, creaPioggia } from '../moto/Dosatore.js';
import { aggancio, riponi, afferraBoccone, secondaPresa, trattieni } from '../moto/Prese.js';
import { cerniere } from '../moto/Cerniere.js';
import { distanzaPolsi } from '../moto/Percorsi.js';
import esposizione from '../../assets/esposizione.json' with { type: 'json' };
import { Manualita } from '../moto/Manualita.js';
const { sin, cos, min, max, PI, exp } = Math;
const { clamp, lerp } = T.MathUtils;
const axis = new T.Vector3(),
  bend = new T.Vector3();
// Soluzione geometrica del braccio a due segmenti. Il polo sceglie il lato della piega.
export function solveArm(origin, hand, pole, upper, lower, out) {
  axis.subVectors(hand, origin);
  const d = axis.length();
  if (d < 0.001) return out.copy(origin).addScaledVector(bend.set(0, -1, 0), upper);
  axis.multiplyScalar(1 / d);
  const reachable = clamp(d, Math.abs(upper - lower) + 0.0001, upper + lower - 0.0001);
  const along = (upper * upper - lower * lower + reachable * reachable) / (2 * reachable);
  bend.subVectors(pole, origin);
  bend.addScaledVector(axis, -bend.dot(axis));
  if (bend.lengthSq() < 0.00001) bend.set(0, 1, 0).cross(axis);
  if (bend.lengthSq() < 0.00001) bend.set(1, 0, 0).cross(axis);
  return out
    .copy(origin)
    .addScaledVector(axis, along)
    .addScaledVector(bend.normalize(), Math.sqrt(max(0, upper * upper - along * along)));
}
// Contatti della mano destra e della sinistra, assetto e inviluppo del singolo gesto.

const presa = (y, z, v, u, p = 0.09, a = 0.145, b = -0.115, t = 0.31, x = 0, l = -12) => [
  [x, y, z],
  [l, v, u],
  p,
  a,
  b,
  t,
];
export const GRIPS = {
  pistacchio: presa(-132, -12, -151, -22, 0.176, 0.22, -0.158, 0.245, 2, -29),
  spicchi: presa(-148, -8, -139, -22, 0.146, 0.225, -0.112, 0.326, 1, -26),
  cannolo: presa(-135, -9, -113, -90, 0.14, 0.22, -0.16, 0.431, 5, -31),
  doppi: presa(-135, -9, -133, -9, 0.105, 0.03, -0.04, 0.462, 127, -126),
  comune: presa(-165, 22, -148, -218, 0.062, 0.151, -0.103, 0.32),
  pastina: presa(-145, 18, -119, -229, 0.086, 0.121, -0.1, 0.173),
  spuma: presa(-139, 28, -102, -132, 0.104, 0.187, -0.124, 0.21, 0, -37),
  dado: presa(-139, 13, -129, -42, 0.142, 0.199, -0.164, 0.37, 5, -29),
  mimetico: presa(-148, 13, -119, -202, 0.084, 0.192, -0.144, 0.48, 0, -14),
  meganavi: presa(-173, 10, -146, -193, 0.05, 0.124, -0.09, 0.24),
  popcorn: presa(-172, -1, -113, -164, 0.079, 0.16, -0.115, 0.234, 1, -42),
  rigatoni: presa(-156, 22, -126, -229, 0.086, 0.139, -0.116, 0.23),
  proloco: presa(-163, 15, -150, -185, 0.045, 0.119, -0.056, 0.185),
  nonci: presa(-136, 16, -134, -19, 0.17, 0.22, -0.153, 0.39, 7, -26),
  tortello: presa(-155, 22, -144, -235, 0.06, 0.13, -0.122, 0.307),
  fune: presa(-148, 21, -136, -223, 0.076, 0.155, -0.156, 0.447),
  cavatappi: presa(-139, 4, -124, -179, 0.072, 0.18, -0.125, 0.336),
  teseo: presa(-151, 16, -129, -212, 0.072, 0.131, -0.085, 0.28),
  mulino: presa(-178, 22, -152, -218, 0.054, 0.14, -0.105, 0.238),
  pepe: presa(-156, 0, -109, -242, 0.055, 0.181, -0.119, 0.23, 0, -32),
  lasagna: presa(-188, 22, -171, -231, 0.053, 0.13, -0.112, 0.269),
  pinguino: presa(-155, 16, -146, -207, 0.076, 0.144, -0.077, 0.54),
  foto: presa(-106, -28, -113, -66, 0.19, 0.236, -0.143, 0.62, 92, -98),
  yogurt: presa(-167, 19, -126, -211, 0.041, 0.156, -0.122, 0.19),
  reggiano: presa(-168, 9, -119, -174, 0.09, 0.158, -0.163, 0.49, 1, -45),
  olio: presa(-169, 22, -145, -227, 0.124, 0.152, -0.148, 0.54),
  vinsanto: presa(-175, 22, -159, -273, 0.036, 0.108, -0.077, 0.52),
  usucapione: presa(-148, 14, -130, -234, 0.044, 0.126, -0.069, 0.58),
  occhio: presa(-158, 22, -143, -231, 0.056, 0.125, -0.072, 0.454),
  magnum: presa(-168, 22, -151, -258, 0.037, 0.125, -0.073, 0.675),
  balsamico: presa(-182, 22, -166, -232, 0.036, 0.137, -0.085, 0.736),
  retro: presa(-152, 17, -133, -225, 0.047, 0.104, -0.076, 0.56),
  divano: presa(-166, 16, -148, -225, 0.02, 0.1, -0.07, 0.65),
  guidato: presa(-176, 22, -162, -212, 0.046, 0.121, -0.118, 0.684),
  nofly: presa(-183, 14, -148, -251, 0.037, 0.146, -0.084, 0.56),
  quattordici: presa(-177, 26, -155, -206, 0.048, 0.128, -0.093, 0.71),
  panettone: presa(-197, 22, -168, -244, 0.023, 0.117, -0.088, 0.923),
  cinghiale: presa(-169, 18, -144, -249, 0.048, 0.14, -0.105, 0.51),
  cacciucco: presa(-161, 4, -94, -144, 0.083, 0.223, -0.151, 0.78, 0, -97),
  nduja: presa(-171, 22, -149, -214, 0.078, 0.154, -0.112, 0.178),
  gelato: presa(-138, -9, -116, -29, 0.137, 0.211, -0.218, 0.411, 13, -38),
  prosecco: presa(-145, -13, -81, -212, 0.09, 0.215, -0.139, 0.372, 2, -28),
  miele: presa(-146, 0, -133, -202, 0.104, 0.165, -0.143, 0.439),
  mozzarella: presa(-106, -25, -109, -74, 0.31, 0.21, -0.174, 0.61, 46, -49),
  uovo: presa(-98, -12, -169, -114, 0.25, 0.25, -0.207, 0.53, 34, -127),
  farina: presa(-95, -25, -100, -67, 0.15, 0.2, -0.133, 0.71, 66, -64),
  burrata: presa(-106, -23, -110, -87, 0.231, 0.202, -0.169, 0.63, 51, -57),
  gazzosa: presa(-115, -23, -85, -65, 0.21, 0.154, -0.196, 0.61, 32, -43),
  anguria: presa(-115, -31, -107, -105, 0.181, 0.26, -0.183, 0.84, 82, -88),
  undici: presa(-135, 13, -100, -93, 0.22, 0.28, -0.38, 0.63, 2, -18),
  tornio: presa(-164, 18, -147, -156, 0.139, 0.24, -0.233, 0.47),
  mattarello: presa(-139, 34, -46, -314, 0.179, 0.25, -0.38, 0.434, 4, -54),
  padella: presa(-139, 34, -178, -133, 0.251, 0.31, -0.36, 0.622, 3, -151),
  cinque: presa(-139, 34, -56, -143, 0.126, 0.258, -0.339, 0.681, 0, -61),
  sondaggio: presa(-139, 0, -104, -78, 0.223, 0.248, -0.142, 0.59, 51, -65),
  cucchiaio: presa(-139, 34, -69, -139, 0.203, 0.24, -0.381, 0.435, 4, -15),
  mucca: presa(115, -63, -110, -122, 0.086, 0.2, -0.127, 0.982, 52, -101),
  forno: presa(-171, 22, -145, -219, 0.042, 0.127, -0.135, 0.971),
  sagra: presa(-163, 22, -142, -211, 0.049, 0.125, -0.093, 0.961),
  cinta: presa(-166, 22, -151, -216, 0.087, 0.173, -0.114, 0.916),
  pane: [[53, -106, -22], [-68, -109, -79], 0.24, 0.13, -0.17, 0.65],
  schiaccio: [[46, -109, -16], [-64, -111, -76], 0.52, 0.22, -0.26, 0.44],
  pizza: [[59, -111, -17], [-72, -115, -88], 0.55, 0.18, -0.19, 0.56],
  filone: [[3, -151, 17], [-18, -168, -215], 0.08, 0.13, -0.13, 0.63],
  mortadella: [[5, -168, 26], [-22, -189, -218], 0.07, 0.11, -0.12, 0.98],
  gorgonzola: [[12, -118, 0], [-187, -222, -136], 0.18, 0.62, -0.21, 0.19],
  pala: [[0, -161, 54], [-8, -50, -170], 0.13, 0.22, -0.41, 0.67],
  uvetta: [[3, -157, 17], [-19, -138, -236], 0.07, 0.16, -0.13, 0.19],
  viola: [[9, -115, -13], [-178, -192, -149], 0.143, 0.49, -0.18, 0.18],
  fionda: [[8, -10, 79], [0, -155, -12], 0.112, 0.18, -0.115, 0.52],
  chianti: [[72, -120, -73], [-71, -138, -94], 0.211, 0.394, -0.18, 0.78],
  balestra: [[0, -142, 23], [-12, -129, -184], 0.063, 0.146, -0.075, 0.54],
  brodo: [[84, -101, -45], [-88, -104, -87], 0.29, 0.32, -0.117, 0.84],
  ceci: [[11, -18, 74], [-5, -155, -10], 0.13, 0.15, -0.11, 0.47],
  cantucci: [[2, -150, 16], [-29, -138, -188], 0.1, 0.13, -0.1, 0.45],
  pecorino: [[77, -107, -32], [-77, -102, -55], 0.47, 0.3, -0.25, 0.72],
  grissini: [[0, -149, 17], [-15, -121, -194], 0.054, 0.14, -0.08, 0.41],
  prosciutto: [[7, -148, 28], [-55, -143, -195], 0.22, 0.26, -0.23, 0.83],
  zuppa: [[2, -167, 34], [-76, -107, -120], 0.14, 0.25, -0.11, 0.53],
  salame: [[14, -139, 36], [-173, -216, -183], 0.34, 0.24, -0.41, 0.285],
  fagioli: [[3, -153, 17], [-21, -145, -184], 0.094, 0.14, -0.12, 0.154],
  caffe: [[5, -124, 33], [-54, -172, -105], 0.154, 0.212, -0.123, 0.16],
  lambrusco: [[76, -129, -75], [-72, -154, -100], 0.27, 0.38, -0.27, 0.72],
  parmigiano: [[56, -105, -3], [-58, -105, -3], 0.41, 0.55, -0.25, 0.42],
  lampredotto: [[71, -111, -49], [-81, -113, -73], 0.25, 0.28, -0.12, 0.9],
};
const wave = (x, a, b) => sin(PI * clamp((x - a) / (b - a), 0, 1));
const smooth = (x, a, b) => T.MathUtils.smoothstep(x, a, b);
const reset = (m) => {
  if (!m.userData.home) return;
  m.position.copy(m.userData.home);
  m.rotation.set(0, 0, 0);
  m.scale.setScalar(1);
  m.visible = true;
};
export class AnimationController {
  constructor() {
    this.manualita = new Manualita();
    this.time = 0;
    this.swayX = 0;
    this.swayY = 0;
    this.inertia = new T.Vector3();
    this.last = new T.Vector3();
    this.roll = 0;
    this.spin = 0;
    this.prevShots = 0;
    this.travel = 0;
    this.block = 0;
    this.pivot = new T.Vector3();
    this.inverse = new T.Quaternion();
  }
  prepare(dt, s, rig) {
    const a = 1 - exp(-dt * 12);
    this.time += dt * (1 + 0.28 * (s.sprint || 0) + 0.36 * (1 - (s.stamina ?? 1)));
    this.swayX = lerp(this.swayX, clamp(s.lookX / max(dt, 0.003) || 0, -4, 4), a);
    this.swayY = lerp(this.swayY, clamp(s.lookY / max(dt, 0.003) || 0, -4, 4), a);
    this.inertia.x += clamp((s.vx || 0) - this.last.x, -2, 2);
    this.inertia.z += clamp((s.vz || 0) - this.last.z, -2, 2);
    this.inertia.multiplyScalar(exp(-dt * 9));
    this.last.set(s.vx || 0, 0, s.vz || 0);
    const lateral = this.inertia.x * cos(s.yaw || 0) + this.inertia.z * sin(s.yaw || 0);
    const fore = this.inertia.x * sin(s.yaw || 0) - this.inertia.z * cos(s.yaw || 0);
    this.roll = lerp(this.roll, lateral, 0.43 * a);
    const aim = 1 - 0.79 * (s.ads || 0);
    rig.position.x -= lateral * 3.2 * aim;
    rig.position.y += (-fore * 2.4 + 1.6 * sin(this.time * 2.6)) * aim - (s.landForce || 0) * 17;
    rig.rotation.z += this.roll * 0.031 * aim - (s.slide || 0) * 0.45;
    rig.rotation.x += 0.015 * fore - 0.079 * (s.landForce || 0);
    rig.position.z += clamp(fore * 4, -22, 22);
    rig.position.y -= (s.showtime || 0) * 139;
    rig.rotation.x -= (s.showtime || 0) * 0.28;
    this.travel = lerp(this.travel, s.grips?.weight ?? (s.grips || s.climbing ? 1 : 0), 1 - exp(-dt * 29));
  }
  pose(dt, s, rig, kit, tool, L, R, muzzle, aspect) {
    this.prepare(dt, s, rig);
    const food = tool.food,
      k = tool.key;
    const charge = s.drawPower || 0;
    const life = s.motionAge ?? 5;
    const check = sin((s.inspect || 0) * PI) ** 2;
    const reload = s.maintenance > 0 ? 1 - s.maintenance : !(s.reload > 0) ? 0 : s.reload;
    const raise = wave(reload, 0.035, 0.97);
    const q = s.ads || 0;
    const grab = s.action,
      act = grab ? (grab.phase ?? clamp(grab.t / grab.duration, 0, 1)) : 0;
    const over = grab?.kind === 'lid' ? grab.lean : sin(act * PI);
    const ladder = s.grips;
    const mantle = s.mantle || 0;
    const lean = max(over, s.vault || 0, mantle, this.travel, ladder?.weight || 0, s.autoDescend ? 1 : 0);
    const aim = q * (1 - raise) * (1 - lean);
    let left = [-10, -154, kit.grip],
      right = [0, -153, 17];
    let open = 0,
      rOpen = 0,
      lRot = 0,
      rRot = 0;
    if (food) {
      const [rr, ll, pitch, yaw, bank, sec] = GRIPS[k],
        lancio = s.rapida?.kind === 'grenade' && s.rapida.id === s.weapon,
        f = lancio ? clamp((s.rapida.t - 0.208) / 0.64, 0, 1) : clamp(life / sec, 0, 1),
        beat = sin(f * PI);
      const toss = tool.throwable || k === 'lampredotto';
      const hands = tool.melee || toss || tool.carica || k === 'gelato' || k === 'mucca';
      right = [...rr];
      left = [...ll];
      for (const mesh of kit.pieces) reset(mesh);
      const { cell, slide, pack } = kit;
      pack.visible = false;
      if (kit.raisins) kit.raisins.visible = false;
      const swing = wave(f, 0.05, 0.93),
        curve = wave(f, 0, 0.41),
        release = wave(f, 0.19, 0.88);
      const zoom =
        tool.category === 6 || (tool.category === 10 && !hands) || k === 'mucca'
          ? 0.48
          : tool.category === 3
            ? 0.7
            : 1;
      const hold =
        k === 'mortadella' || k === 'grissini' || k === 'balestra' || k === 'zuppa' || k === 'prosciutto';
      const centered = tool.carica ? 0.09 : 0;
      rig.position.x += (hands ? 6 : 14) - check * 67 - aim * (centered * 100);
      rig.position.y += (hands ? 13 : 2) - aim * (hands ? 91 : 53) - raise * 27 + check * 17;
      rig.position.z += (hold ? -72 : 0) - check * (hold ? 143 : 68) - (1 - zoom) * 190;
      rig.rotation.x += (pitch - 0.091) * (1 - aim) - aim * 0.021;
      rig.rotation.y += (yaw - 0.151) * (1 - aim) + check * (0.13 - 0.013 * tool.index);
      rig.rotation.z += (bank + 0.095) * (1 - aim) + check * 0.23;
      if (k === 'doppi') rig.position.x -= 134 * (1 - aim);
      if (k === 'mucca' || (tool.category === 10 && !hands)) rig.position.y -= 85;
      if (kit.movimento)
        kit.movimento.set(
          this.time,
          clamp(this.inertia.x * 0.025, -0.072, 0.072),
          beat + charge,
          Math.max(raise, check * 0.3),
        );
      const active = s.motionWeapon === s.weapon;
      const arc = active ? release : 0;
      if (toss) {
        const returnT = k === 'prosciutto' ? smooth(life, 1.14, 1.39) : smooth(f, 0.71, 0.95);
        const thrown = lancio
          ? smooth(s.rapida.t, s.rapida.contact - 0.041, s.rapida.contact + 0.016)
          : active
            ? smooth(f, 0.14, 0.37) * (1 - returnT)
            : 0;
        rig.rotation.y += -0.49 * curve + 0.37 * arc;
        rig.rotation.x += 0.36 * curve - 0.44 * arc;
        rig.position.z += 88 * curve - 128 * arc;
        rig.position.x += 128 * curve - 181 * arc;
        rig.position.y += 79 * curve - 54 * arc;
        rOpen = thrown;
        open = thrown;
        cell.scale.setScalar(1 - 0.99 * thrown);
        cell.visible = thrown < 0.97;
        left[0] -= thrown * 84;
        right[0] += 51 * thrown;
        if (k === 'pizza' || k === 'schiaccio') cell.rotation.y = thrown * (k === 'pizza' ? 3.2 : 5);
        if (k === 'lampredotto') slide.visible = thrown < 0.88;
        if (k === 'pecorino') {
          rig.position.y -= 94 * arc;
          cell.rotation.x += arc * 2.4;
        }
        if (k === 'lampredotto') {
          slide.rotation.y = 0.023 * sin(this.time * 1.6);
          slide.position.y += sin(this.time * 4.5) * 6 + beat * 45;
        }
      }
      if (tool.melee && k !== 'parmigiano' && k !== 'tornio') {
        const heavy = tool.grams > 1800 || k === 'pala',
          side = heavy || s.shots % 2 ? 1 : -1;
        rig.rotation.y += side * (-0.8 * curve + 1.12 * arc);
        rig.rotation.x += (heavy ? 0.47 : 0.39) * curve - (heavy ? 0.84 : 0.5) * arc;
        rig.rotation.z -= side * 0.46 * arc;
        rig.position.x -= 156 * arc * side;
        rig.position.y += 112 * curve - 34 * arc;
        rig.position.z -= 93 * arc;
        if (!heavy && k === 'salame') left[1] -= 88 + wave(f, 0.2, 1) * 43;
      }
      if (k === 'uvetta') {
        aggiornaDosatore(kit, reload, s.ammo ?? s.mag?.[tool.id]);
        this.spin += dt * (0.23 + 18 * (s.kick || 0));
        slide.rotation.z = this.spin;
        const pour = smooth(reload, 0.24, 0.48) - smooth(reload, 0.64, 0.8);
        const lift = smooth(reload, 0.096, 0.31) - smooth(reload, 0.68, 0.903);
        rig.rotation.z += raise * 0.72;
        rig.rotation.y += raise * 0.16;
        pack.visible = reload > 0.096 && reload < 0.905;
        if (pack.visible) {
          pack.position.set(-232 + lift * 69 + pour * 130, -498 + lift * 732 + pour * 3, -115 - lift * 11);
          pack.rotation.z = -0.22 - 2.51 * pour;
          // Il vincolo della presa viene risolto sul volume della confezione.
          lRot = 0;
          open = 0;
          if (!kit.raisins) {
            const raisins = creaPioggia();
            kit.root.add(raisins);
            kit.raisins = raisins;
            raisins.frustumCulled = false;
            kit.seed = new T.Object3D();
          }
          const raisins = kit.raisins;
          raisins.visible = pour > 0.82;
          if (raisins.visible) {
            const p = kit.seed;
            for (let i = 0; i < raisins.count; i++) {
              const t = (reload * 7 + i * 0.368) % 1;
              p.position.set(
                pack.position.x - 43 * sin(pack.rotation.z) + sin(i * 32) * 12 + 9 * t,
                186 - (193 - (s.ammo || 0) * 1.95) * t * t,
                -126 + cos(i * 14) * 16,
              );
              p.rotation.set(i, t * 4, i + t * 6);
              p.scale.set(0.78, 1.25, 1);
              p.updateMatrix();
              raisins.setMatrixAt(i, p.matrix);
            }
            raisins.instanceMatrix.needsUpdate = true;
          }
        }
      } else if (tool.carica) {
        const d = charge * 156 - 21 * beat;
        cell.position.y -= 9 * charge;
        if (k === 'fionda') cell.position.z += d;
        slide.scale.z = 1 + d / 156;
        slide.position.z += d / 2;
        right[2] += d;
        right[0] += 17 * charge;
        rOpen = beat;
        rig.position.z -= charge * 69;
        rig.position.y += charge * 32;
        rig.rotation.y += charge * 0.078;
      } else if (k === 'gorgonzola' || k === 'viola') {
        slide.position.y -= 5 * beat;
        rig.rotation.z += 0.34 * raise;
        left[1] -= 99 * (1 - raise);
        left[0] += 133 * raise;
        cell.rotation.y = raise * 4;
      } else if (k === 'parmigiano') {
        const guard = s.guarding ? 1 : 0;
        this.block = lerp(this.block, guard, 1 - exp(-dt * 17));
        rig.rotation.x += this.block * 0.031;
        rig.rotation.y -= this.block * 0.08;
        rig.position.y += this.block * 81 + beat * 24;
        rig.position.x -= 37 * this.block;
        rig.position.z -= 146 * arc;
        cell.scale.setScalar(0.8 + 0.2 * clamp((s.shield ?? 180) / 180, 0, 1));
      } else if (!tool.melee && !toss && !tool.gruppo) {
        const tube = smooth(reload, 0.05, 0.27) - smooth(reload, 0.64, 0.94);
        const retreat = wave(reload, 0.22, 0.77);
        open = wave(reload, 0, 0.34) + wave(reload, 0.69, 1);
        if (k === 'filone' || k === 'grissini' || k === 'balestra') {
          slide.position.z += arc * 47 + raise * 39;
          cell.position.z += active ? -173 * wave(f, 0, 0.43) : 0;
          if (k === 'filone' && reload) {
            const carica = smooth(reload, 0.242, 0.389) - smooth(reload, 0.614, 0.782);
            cell.position.y += 115 * carica;
            cell.position.x -= 171 * retreat;
            cell.rotation.z += 0.21 * carica;
            open = lRot = 0;
          } else if (k !== 'filone') {
            cell.position.y += 95 * tube;
            cell.position.x -= 177 * retreat;
            cell.rotation.z += raise * 0.35;
            left[1] += 202 * tube;
            left[0] -= 180 * retreat;
          }
          if (k === 'grissini' || k === 'balestra') {
            slide.scale.z = 1 - 0.52 * beat;
            slide.position.z -= 52 * beat;
          }
        } else if (k === 'mortadella') {
          slide.rotation.z += beat * 0.155;
          cell.position.z -= 114 * arc;
          open = 0; // La maniglia è avvitata al telaio.
          rig.position.z += beat * 62;
        } else if (k === 'cantucci') {
          slide.position.z += beat * 49;
          left[2] += beat * 2;
          // Il vassoio resta nella guida. Si reinserisce il singolo cantuccio.
          if (reload) open = lRot = 0;
        } else if (k === 'zuppa') {
          slide.rotation.z = -1.2 * max(beat, tube);
          slide.position.y += max(beat, tube) * 98;
          slide.position.x -= 139 * max(beat, tube);
          left[1] += raise * 122;
          left[0] -= 106 * raise;
        } else if (k === 'fagioli') {
          slide.rotation.z = this.time * (1 + beat * 0.9);
          cell.position.y += 63 * raise;
          cell.rotation.y += raise * 2;
          left[1] += 184 * raise;
          left[2] += 127 * raise;
        } else if (k === 'vinsanto') {
          cell.position.z -= 11 * beat + 8 * raise;
          left[1] += 82 * raise;
          left[0] -= 50 * raise;
        } else if (k === 'doppi') {
          slide.position.z += arc * 31;
          slide.rotation.x += arc * 0.095;
          left[2] += 31 * arc;
          right[2] += 26 * arc;
        } else if (k === 'caffe') {
          slide.rotation.x = -1.12 * tube - 0.11 * beat;
          slide.position.z += 49 * tube;
          slide.position.y += 32 * tube;
          cell.rotation.y += 3.68 * raise;
          left[1] += 120 * tube;
          rig.rotation.x += 0.11 * beat;
        } else {
          slide.position.z += arc * (tool.force * 170 + 7);
          if (k === 'mulino' || k === 'pepe') slide.rotation.z = ((s.shots || 0) * PI) / 3 + arc * 1.2;
          if (k === 'forno') slide.position.y -= 43 * arc;
          if (k === 'mucca') slide.rotation.z += Math.sin(25 * life) * beat * 0.57;
          left[0] -= 83 * retreat;
          left[1] -= 65 * tube;
          left[2] += 55 * tube;
          cell.position.y -= 52 * retreat;
          rig.rotation.z += 0.31 * raise;
        }
      } else if (toss && raise) {
        cell.position.y -= 47 * raise;
        // Le due prese viaggiano con il cartoccio, anche in manutenzione.
      }
      if (k === 'salame') {
        slide.rotation.y = 0.2 * sin(this.time * 4.3);
        slide.position.y += 2.5 * sin(this.time * 4);
      }
      const state = this.manualita.applica(
        dt,
        s,
        rig,
        kit,
        tool,
        { left, right, open, rOpen, lRot, rRot },
        lean,
      );
      ({ open, rOpen, lRot, rRot } = state);
      cerniere(kit, k, s.motionWeapon === s.weapon ? life : 8, reload, s.inspect, s.rare);
      // Completa il gesto portando il pezzo sopra il bordo del quadro.
      // La correzione precede i due polsi, non sposta la camera del mondo.
      const posa = esposizione[k];
      if (posa && (reload > 0 || s.inspect > 0) && lean < 0.002) {
        const indice = reload > 0 ? 0 : 2,
          t = reload > 0 ? reload : 1 - s.inspect;
        if (posa[indice] || posa[indice + 1]) {
          const v = smooth(t, 0.015, indice ? 0.222 : 0.201) * (1 - smooth(t, 0.776, 0.995));
          rig.position.y += v * posa[indice];
          rig.position.z -= v * posa[indice + 1];
        }
      }
      rig.position.x *= clamp(aspect / 1.05, 0.6, 1);
    }
    if (lean > 0.002) {
      kit.root.position.y = -335 * lean;
      kit.root.rotation.x = -0.5 * lean;
      if (ladder) {
        this.inverse.copy(rig.quaternion).invert();
        const snap = (target, out) => {
          if (!target) return;
          this.pivot.copy(target).sub(rig.position).applyQuaternion(this.inverse);
          for (let j = 0; j < 3; j++)
            out[j] = lerp(out[j], this.pivot.getComponent(j), ladder.weight ?? this.travel);
        };
        snap(ladder.left, left);
        snap(ladder.right, right);
        open = ladder.openL;
        rOpen = ladder.openR;
        lRot = 1.35;
        rRot = -1.35;
      } else {
        const shift =
          grab?.kind === 'lid' ? 127 : grab?.kind === 'lever' ? 55 : grab?.kind === 'window' ? 83 : 0;
        left[0] = lerp(left[0], -145, lean);
        left[1] = lerp(left[1], 7 + shift * (act - 0.48), lean);
        left[2] = lerp(left[2], -210, lean);
        right[0] = lerp(right[0], 95, lean);
        right[1] = lerp(right[1], -131 + 118 * max(mantle, s.vault || 0), lean);
        open = wave(act, 0, 0.47) + wave(act, 0.64, 1) + max(mantle, s.vault || 0);
        rOpen = max(mantle, s.vault || 0);
        if (grab?.kind === 'lid' && grab.target) {
          this.inverse.copy(rig.quaternion).invert();
          for (const [hand, target] of [
            [left, grab.left],
            [right, grab.right],
          ]) {
            this.pivot.copy(target).sub(rig.position).applyQuaternion(this.inverse);
            for (let j = 0; j < 3; j++) hand[j] = lerp(hand[j], this.pivot.getComponent(j), grab.grasp);
          }
          open = rOpen = clamp(1 - grab.grasp + 0.32 * wave(act, 0.491, 0.743), 0.02, 1);
          kit.root.position.y -= 247 * lean;
        } else if (grab?.target) {
          this.inverse.copy(rig.quaternion).invert();
          this.pivot.copy(grab.target).sub(rig.position).applyQuaternion(this.inverse);
          for (let j = 0; j < 3; j++) left[j] = lerp(left[j], this.pivot.getComponent(j), over);
        }
        lRot = lean * 1.05;
        rRot = -lean * (grab?.kind === 'lid' ? 1.073 : 0.52);
      }
    } else {
      kit.root.position.set(0, 0, 0);
      kit.root.rotation.set(0, 0, 0);
    }
    // Anche la ritrazione dietro l'ottica precede il calcolo dei polsi.
    if (tool.zoom) {
      rig.position.y -= 155 * smooth(s.ads || 0, 0.32, 0.81);
      rig.position.x += 81 * smooth(s.ads || 0, 0.14, 0.73);
    }
    if (food || lean > 0.002) {
      if (s.rapida?.kind === 'melee') {
        const t = s.rapida.t,
          carica = wave(t, 0, 0.292),
          colpo = wave(t, 0.148, 0.59),
          rientro = wave(t, 0.4, 0.97);
        rig.position.x += 24 * carica - 141 * colpo + 37 * rientro;
        rig.position.y += 21 * carica + 70 * colpo - 43 * rientro;
        rig.position.z += 72 * carica - 138 * colpo + 13 * rientro;
        rig.rotation.y += 0.21 * carica - 0.77 * colpo;
        rig.rotation.z += 0.22 * carica - 0.96 * colpo - 0.32 * rientro;
        rig.rotation.x += -0.18 * carica + 0.23 * colpo;
        left[2] -= colpo * 17;
        left[1] += 17 * colpo;
        rRot -= 0.28 * colpo;
      }
      if (s.swap) {
        const v = s.swap * s.swap;
        left[0] -= 104 * v;
        left[1] -= 41 * v;
        left[2] += 83 * v;
        open = Math.max(open, 0.76 * v);
        lRot += v * 0.54;
        rig.position.y -= v * 40;
      }
      const [rr, ll] = GRIPS[k];
      if (k === 'foto' && life < 1.1 && s.motionWeapon === s.weapon && !(s.inspect > 0 || reload > 0)) {
        left[0] = ll[0];
        left[1] = ll[1];
        left[2] = ll[2];
        open = 0;
      }
      let vs = aggancio(tool, 1, left, ll, lean, open);
      if (vs && kit.details?.pinza && lean < 0.002) vs = afferraBoccone(vs, left, kit.details.pinza);
      let vd = aggancio(tool, 0, right, rr, lean, rOpen);
      if (lean < 0.002 && vs && (k === 'uvetta' || k === 'cantucci' || k === 'filone'))
        vs = secondaPresa(vs, left, k, kit, reload, s.inspect || 0);
      if (lean < 0.002 && (tool.throwable || k === 'lampredotto') && reload) {
        const dy = kit.cell.position.y - kit.cell.userData.home.y;
        left[1] += dy;
        right[1] += dy;
      }
      if (lean < 0.002) {
        vs = trattieni(k, 1, vs, left, kit, reload, s.inspect > 0 ? 1 - s.inspect : 0, s.rare);
        if (k === 'doppi') vd = trattieni(k, 0, vd, right, kit, reload, 0, false);
      }
      kit.root.visible = true;
      if (lean > 0.002 && !grab && !ladder) {
        // Prima del distacco l'intero utensile ha oltrepassato il bordo
        // inferiore, anche nel caso della pala. Ora è riposto.
        kit.root.visible = lean < 0.54;
        this.inverse.copy(rig.quaternion).invert();
        kit.root.rotation.set(0, 0, 0);
        kit.root.position
          .set(0, -912 * T.MathUtils.smoothstep(lean, 0, 0.67), 0)
          .applyQuaternion(this.inverse);
        vs = riponi(tool, 1, left, ll, vs, kit.root, lean);
        vd = riponi(tool, 0, right, rr, vd, kit.root, lean);
      }
      if (lean < 0.002 && !s.taratura) distanzaPolsi(s, tool, reload, left, right);
      L.pose(...left, open, lean, s.kick || 0, s.sprint || 0, this.time, lRot, vs);
      R.pose(...right, rOpen, lean, s.kick || 0, s.sprint || 0, this.time, rRot, vd);
      muzzle
        .set(0, k === 'caffe' ? -31 : k === 'gorgonzola' || k === 'viola' ? 6 : -78, kit.end)
        .applyQuaternion(rig.quaternion)
        .add(rig.position)
        .multiplyScalar(0.001);
      return true;
    }
    return false;
  }
}
