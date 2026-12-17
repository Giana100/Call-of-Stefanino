import * as T from 'three';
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
export const GRIPS = {
  pane: [[53, -106, -22], [-68, -109, -79], 0.24, 0.13, -0.17, 0.65],
  schiaccio: [[46, -109, -16], [-64, -111, -76], 0.52, 0.22, -0.26, 0.44],
  pizza: [[59, -111, -17], [-72, -115, -88], 0.55, 0.18, -0.19, 0.56],
  filone: [[3, -151, 17], [-18, -168, -215], 0.08, 0.13, -0.13, 0.63],
  mortadella: [[5, -168, 26], [-22, -189, -218], 0.07, 0.11, -0.12, 0.98],
  viola: [[12, -118, 0], [-187, -222, -136], 0.18, 0.62, -0.21, 0.19],
  pala: [[0, -161, 54], [-8, -50, -170], 0.13, 0.22, -0.41, 0.67],
  uvetta: [[3, -157, 17], [-19, -138, -236], 0.07, 0.16, -0.13, 0.19],
  fionda: [[11, -18, 74], [-5, -155, -10], 0.13, 0.15, -0.11, 0.47],
  cantucci: [[2, -150, 16], [-29, -138, -188], 0.1, 0.13, -0.1, 0.45],
  pecorino: [[77, -107, -32], [-77, -102, -55], 0.47, 0.3, -0.25, 0.72],
  grissini: [[0, -149, 17], [-15, -121, -194], 0.054, 0.14, -0.08, 0.41],
  prosciutto: [[7, -148, 28], [-55, -143, -195], 0.22, 0.26, -0.23, 0.83],
  zuppa: [[2, -167, 34], [-76, -107, -120], 0.14, 0.25, -0.11, 0.53],
  salame: [[14, -139, 36], [-173, -216, -183], 0.34, 0.24, -0.41, 0.285],
  fagioli: [[3, -153, 17], [-21, -145, -184], 0.094, 0.14, -0.12, 0.154],
  caffe: [[5, -124, 33], [-54, -172, -105], 0.154, 0.212, -0.123, 0.16],
  chianti: [[76, -129, -75], [-72, -154, -100], 0.27, 0.38, -0.27, 0.72],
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
    const reload = s.maintenance > 0 ? 1 - s.maintenance : s.reload < 0 ? 0 : s.reload;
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
        f = clamp(life / sec, 0, 1),
        beat = sin(f * PI);
      const hands =
        tool.melee ||
        [
          'pane',
          'pizza',
          'schiaccio',
          'prosciutto',
          'pecorino',
          'chianti',
          'lampredotto',
          'fionda',
          'viola',
        ].includes(k);
      const toss = [
        'pane',
        'pizza',
        'schiaccio',
        'pecorino',
        'chianti',
        'lampredotto',
        'prosciutto',
      ].includes(k);
      right = [...rr];
      left = [...ll];
      for (const mesh of kit.pieces) reset(mesh);
      const { cell, slide, pack } = kit;
      pack.visible = false;
      if (kit.raisins) kit.raisins.visible = false;
      const swing = wave(f, 0.05, 0.93),
        curve = wave(f, 0, 0.41),
        release = wave(f, 0.19, 0.88);
      const zoom = tool.index === 18 ? 0.62 : 1;
      const hold = k === 'mortadella' || k === 'grissini' || k === 'zuppa' || k === 'prosciutto';
      const centered = k === 'fionda' ? 0.09 : 0;
      rig.position.x += (hands ? 6 : 14) - check * 67 - aim * (centered * 100);
      rig.position.y += (hands ? 13 : 2) - aim * (hands ? 91 : 53) - raise * 27 + check * 17;
      rig.position.z += (hold ? -72 : 0) - check * (hold ? 143 : 68) - (1 - zoom) * 190;
      rig.rotation.x += (pitch - 0.091) * (1 - aim) - aim * 0.021;
      rig.rotation.y += (yaw - 0.151) * (1 - aim) + check * (0.13 - 0.013 * tool.index);
      rig.rotation.z += (bank + 0.095) * (1 - aim) + check * 0.23;
      const active = s.motionWeapon === s.weapon;
      const arc = active ? release : 0;
      if (toss) {
        const returnT = k === 'prosciutto' ? smooth(life, 1.14, 1.39) : smooth(f, 0.71, 0.95);
        const thrown = active ? smooth(f, 0.14, 0.37) * (1 - returnT) : 0;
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
        if (k === 'chianti') slide.visible = thrown < 0.88;
        if (k === 'pecorino') {
          rig.position.y -= 94 * arc;
          cell.rotation.x += arc * 2.4;
        }
        if (k === 'lampredotto') {
          slide.rotation.y = this.time * 1.6;
          slide.position.y += sin(this.time * 4.5) * 6 + beat * 45;
        }
      }
      if (k === 'pala' || k === 'salame') {
        const heavy = k === 'pala',
          side = heavy || s.shots % 2 ? 1 : -1;
        rig.rotation.y += side * (-0.8 * curve + 1.12 * arc);
        rig.rotation.x += (heavy ? 0.47 : 0.39) * curve - (heavy ? 0.84 : 0.5) * arc;
        rig.rotation.z -= side * 0.46 * arc;
        rig.position.x -= 156 * arc * side;
        rig.position.y += 112 * curve - 34 * arc;
        rig.position.z -= 93 * arc;
        if (!heavy) left[1] -= 88 + wave(f, 0.2, 1) * 43;
      }
      if (k === 'uvetta') {
        this.spin += dt * (0.23 + 18 * (s.kick || 0));
        slide.rotation.z = this.spin;
        const pour = smooth(reload, 0.24, 0.48) - smooth(reload, 0.64, 0.8);
        const lift = smooth(reload, 0.04, 0.28) - smooth(reload, 0.7, 0.94);
        rig.rotation.z += raise * 0.72;
        rig.rotation.y += raise * 0.16;
        pack.visible = reload > 0.05 && reload < 0.91;
        if (pack.visible) {
          pack.position.set(-241 + lift * 113 + pour * 56, -388 + lift * 459 + pour * 78, -115 - lift * 11);
          pack.rotation.z = -0.22 - 2.51 * pour;
          left = [pack.position.x - 30, pack.position.y + 4, pack.position.z - 3];
          lRot = -0.42 * pour;
          open = 1 - lift;
          if (!kit.raisins) {
            const raisins = new T.InstancedMesh(
              new T.IcosahedronGeometry(6.6, 1),
              new T.MeshStandardMaterial({ color: 0x59293a, roughness: 0.44 }),
              16,
            );
            kit.root.add(raisins);
            kit.raisins = raisins;
            raisins.frustumCulled = false;
            kit.seed = new T.Object3D();
          }
          const raisins = kit.raisins;
          raisins.visible = pour > 0.82;
          if (raisins.visible) {
            const p = kit.seed;
            for (let i = 0; i < 16; i++) {
              const t = (reload * 7 + i * 0.368) % 1;
              p.position.set(-41 + 38 * t + sin(i * 32) * 8, 107 - 79 * t * t, -127 + cos(i * 14) * 23);
              p.rotation.set(i, t * 4, i + t * 6);
              p.scale.set(0.78, 1.25, 1);
              p.updateMatrix();
              raisins.setMatrixAt(i, p.matrix);
            }
            raisins.instanceMatrix.needsUpdate = true;
          }
        }
      } else if (k === 'fionda') {
        const d = charge * 156 - 21 * beat;
        cell.position.z += d;
        slide.scale.z = 1 + d / 95;
        slide.position.z += d / 2;
        right[2] += d;
        right[0] += 17 * charge;
        rOpen = beat;
        rig.position.z -= charge * 69;
        rig.position.y += charge * 32;
        rig.rotation.y += charge * 0.078;
      } else if (k === 'viola') {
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
      } else if (!tool.melee && !toss) {
        const tube = smooth(reload, 0.05, 0.27) - smooth(reload, 0.64, 0.94);
        const retreat = wave(reload, 0.22, 0.77);
        open = wave(reload, 0, 0.34) + wave(reload, 0.69, 1);
        if (k === 'filone' || k === 'grissini') {
          slide.position.z += arc * 47 + raise * 39;
          cell.position.z += active ? -173 * wave(f, 0, 0.43) : 0;
          cell.position.y += 95 * tube;
          cell.position.x -= 177 * retreat;
          cell.rotation.z += raise * 0.35;
          left[1] += 202 * tube;
          left[0] -= 180 * retreat;
          if (k === 'grissini') {
            slide.scale.z = 1 - 0.52 * beat;
            slide.position.z -= 52 * beat;
          }
        } else if (k === 'mortadella') {
          slide.position.y -= beat * 14;
          cell.position.z -= 114 * arc;
          left[1] += beat * 112;
          rig.position.z += beat * 62;
        } else if (k === 'cantucci') {
          slide.position.z += beat * 49;
          left[2] += beat * 49;
          cell.position.y += 87 * retreat;
          left[1] += raise * 127;
          left[0] -= 56 * raise;
        } else if (k === 'zuppa') {
          slide.rotation.z = -1.2 * max(beat, tube);
          slide.position.y += max(beat, tube) * 98;
          slide.position.x -= 139 * max(beat, tube);
          left[1] += raise * 122;
          left[0] -= 106 * raise;
        } else if (k === 'fagioli') {
          slide.rotation.z = s.time * (1 + beat * 0.9);
          cell.position.y += 63 * raise;
          cell.rotation.y += raise * 2;
          left[1] += 184 * raise;
          left[2] += 127 * raise;
        } else if (k === 'caffe') {
          slide.rotation.x = -1.12 * tube - 0.11 * beat;
          slide.position.z += 49 * tube;
          slide.position.y += 32 * tube;
          cell.rotation.y += 3.68 * raise;
          left[1] += 120 * tube;
          rig.rotation.x += 0.11 * beat;
        }
      } else if (toss && raise) {
        cell.position.y -= 132 * raise;
        left[1] -= 120 * raise;
        right[1] -= 122 * raise;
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
    if (food || lean > 0.002) {
      L.pose(...left, open, lean, s.kick || 0, s.sprint || 0, this.time, lRot);
      R.pose(...right, rOpen, lean, s.kick || 0, s.sprint || 0, this.time, rRot);
      muzzle
        .set(0, k === 'caffe' ? -31 : k === 'viola' ? 6 : -78, kit.end)
        .applyQuaternion(rig.quaternion)
        .add(rig.position)
        .multiplyScalar(0.001);
      return true;
    }
    return false;
  }
}
