import { Vector3, MathUtils } from 'three';
import { wrap, smooth, saturate, expFade, angle } from './Archivio.js';
const { min, max, abs, sin, cos, hypot, sqrt, PI } = Math;
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
const axis = V(0, 1, 0),
  pole = V(),
  point = V(),
  v = V(),
  p = V(),
  tip = V();

function foot() {
  return {
    world: V(),
    start: V(),
    target: V(),
    local: V(),
    normal: V(0, 1, 0),
    contact: false,
    phase: 0,
    turn: 1,
    yaw: 0,
  };
}
export function toLocal(out, world, ref) {
  return out.copy(world).sub(ref.at).applyAxisAngle(axis, -ref.yaw);
}
export function toWorld(out, pt, ref) {
  return out.copy(pt).applyAxisAngle(axis, ref.yaw).add(ref.at);
}
export function passo(speed, low = 0, sprint = 0) {
  return MathUtils.lerp(min(3.49, 1.12 + speed * 0.298 + sprint * 0.176), 1.08, low);
}
// Campionamento in spazio mondo. I piedi in carico conservano posizione e orientamento finché
// non inizia il trasferimento successivo. Per rotazioni sul posto si sposta un piede alla volta.
export class Appoggi {
  constructor() {
    this.feet = [foot(), foot()];
    this.at = V();
    this.speed = 0;
    this.yaw = 0;
    this.reset();
  }
  reset() {
    this.init = false;
    this.turning = -1;
    this.fall = 0;
    this.lastY = 0;
  }
  terrain(x, z, y, planted = false) {
    const alt = this.alt ? this.alt(x, z, y, planted) : y;
    return Number.isFinite(alt) && Math.abs(alt - y) < 0.47 ? alt : y;
  }
  tick(pose, dt, x, y, z, yaw, vx, vz, phase, options = {}) {
    const {
      low = 0,
      sprint = 0,
      scale = 1,
      calm = false,
      leg = 0,
      alt = null,
      offset = 0,
      cheap = false,
      grounded = true,
      turn = false,
      contact = 1,
    } = options;
    this.alt = alt;
    const q = pose.v,
      body = q[0];
    const reset =
      !this.init || (x - this.at.x) ** 2 + (z - this.at.z) ** 2 > 1.96 || abs(y - this.at.y) > 0.8;
    this.at.set(x, y, z);
    this.yaw = yaw;
    if (!grounded || contact <= 0) {
      this.reset();
      return;
    }
    const speed = (this.speed = hypot(vx, vz));
    const walk = speed > 0.115;
    const step = options.stride ?? passo(speed / scale, low, sprint) * scale;
    const stance = min(0.54, max(0.18, 0.46 - (0.019 * speed) / scale - 0.077 * sprint + 0.054 * low, 0));
    const support = min(
      stance,
      ((0.543 - (0.116 * abs(cos(yaw) * vx + -sin(yaw) * vz)) / max(0.001, speed)) * scale) / step,
    );
    const dx = walk ? vx / speed : 0,
      dz = walk ? vz / speed : 0,
      co = cos(yaw),
      si = sin(yaw);
    let limit = 0.938;
    let yRest = 0,
      weights = 0;
    if (reset) this.turning = -1;
    for (let k = 0; k < 2; k++) {
      const a = this.feet[k],
        sgn = k ? 1 : -1,
        cu = wrap(phase + 0.5 * k);
      const lateral = (0.122 + 0.057 * low + 0.012 * calm) * sgn;
      const back = offset + (walk ? 0.024 : 0.087) * sgn;
      const homeX = x + scale * (co * lateral + si * back),
        homeZ = z + scale * (-si * lateral + co * back);
      let planted = false,
        h = 0;
      const moved = (homeX - a.world.x) ** 2 + (homeZ - a.world.z) ** 2;
      if (reset) {
        const bias = walk ? MathUtils.clamp((0.5 * support - cu) * step, -0.29 * scale, 0.29 * scale) : 0;
        a.world.set(homeX + dx * bias, y + 0.081 * scale, homeZ + dz * bias);
        a.start.copy(a.world);
        a.target.copy(a.world);
        a.contact = true;
        a.turn = 1;
        a.yaw = yaw;
        a.phase = cu;
      }
      const lift = (0.105 + 0.038 * low + 0.085 * sprint) * scale;
      if (walk) {
        this.turning = -1;
        const swing = saturate((cu - support) / (1 - support));
        if (cu < support) {
          // Appoggio del tallone. Corregge la posizione solo al cambio di contatto.
          if (!a.contact && !reset) {
            a.world.copy(a.target);
            a.yaw = yaw;
          }
          planted = true;
        } else {
          if (a.contact || reset) a.start.copy(a.world);
          const u = MathUtils.lerp(smooth(swing), swing, min(0.64, (speed * 0.104) / scale));
          const front = step * (support * 0.5 + 1 - cu);
          a.target.set(homeX + dx * front, y, homeZ + dz * front);
          a.target.y = this.terrain(a.target.x, a.target.z, y) + 0.081 * scale;
          if (reset) {
            a.start.set(homeX + dx * (front - step) * 0.93, a.world.y, homeZ + dz * (front - step) * 0.93);
          }
          a.world.lerpVectors(a.start, a.target, u);
          h = lift * sin(PI * swing) * (1 + 0.32 * sprint * cos(PI * swing)) * (leg === k + 1 ? 0.16 : 1);
          h += max(0, q[14 + k].y + body.y - 0.115) * 0.54 * scale * sin(PI * u);
          a.world.y += h;
          a.yaw += angle(yaw - a.yaw) * u;
        }
      } else {
        if (
          this.turning < 0 &&
          (moved > (turn ? 0.064 : 0.128) ** 2 * scale * scale || abs(angle(yaw - a.yaw)) > 0.45)
        ) {
          this.turning = k;
          a.turn = 0;
          a.start.copy(a.world);
        }
        if (this.turning === k) {
          a.turn = min(1, a.turn + dt * 5.28);
          a.target.set(homeX, this.terrain(homeX, homeZ, y) + 0.081 * scale, homeZ);
          a.world.lerpVectors(a.start, a.target, smooth(a.turn));
          a.world.y += sin(PI * a.turn) * 0.072 * scale;
          a.yaw += angle(yaw - a.yaw) * smooth(a.turn);
          if (a.turn === 1) this.turning = -1;
        }
        planted = this.turning !== k;
      }
      if (planted) {
        if (!a.contact || reset)
          a.world.y =
            max(
              this.terrain(a.world.x, a.world.z, y, true),
              this.terrain(
                a.world.x + 0.099 * sin(a.yaw) * scale,
                a.world.z + 0.099 * cos(a.yaw) * scale,
                y,
                true,
              ),
            ) +
            0.081 * scale;
        if ((a.world.x - homeX) ** 2 + (a.world.z - homeZ) ** 2 > (0.58 * scale) ** 2) {
          // Cambio di direzione oltre la lunghezza raggiungibile. Rilascia il contatto.
          a.world.lerp(point.set(homeX, y + 0.081 * scale, homeZ), min(1, dt * 19));
          planted = false;
          a.start.copy(a.world);
          a.target.copy(a.world);
        }
      }
      if (!a.contact && planted && !reset) options.onStep?.(k);
      a.phase = cu;
      a.contact = planted;
      toLocal(a.local, a.world, this).multiplyScalar(1 / scale);
      const range = (a.local.x - body.x - q[10 + k].x) ** 2 + (a.local.z - body.z - q[10 + k].z) ** 2;
      const load = planted ? 1 : walk ? smooth((cu - 0.741) / 0.236) : 0;
      if (load) {
        limit = min(
          limit,
          a.local.y - q[10 + k].y + sqrt(max(0.154, 0.833 ** 2 - range)) + 0.138 * (1 - load),
        );
        if (walk && planted) {
          // Anticipo di un fotogramma sulla gamba che si distende, anche su pendenza.
          const ahead = min(0.026, (max(0, support - cu) * step) / speed);
          const dx = ((vx * co - vz * si) * ahead) / scale,
            dz = ((vz * co + vx * si) * ahead) / scale;
          const r =
            (a.local.x - body.x - q[10 + k].x - dx) ** 2 + (a.local.z - body.z - q[10 + k].z - dz) ** 2;
          const climb = reset
            ? 0
            : (MathUtils.clamp((y - this.lastY) / max(0.004, dt), -1.5, 1.5) * ahead) / scale;
          limit = min(limit, a.local.y - q[10 + k].y + sqrt(max(0.154, 0.833 ** 2 - r)) - climb + 0.022);
        }
        if (planted) {
          yRest += a.local.y - 0.081;
          weights++;
        }
      }
    }
    this.lastY = y;
    this.init = true;
    const requested = body.y;
    const delta = MathUtils.clamp(
      min(limit, requested + MathUtils.clamp(yRest / max(1, weights), -0.133, 0.067) * (1 - low)) -
        requested,
      -0.51,
      0.12,
    );
    this.fall = reset ? delta : MathUtils.lerp(this.fall, delta, expFade(delta < this.fall ? 32 : 12, dt));
    body.y = MathUtils.lerp(requested, min(limit, requested + this.fall), contact);
    for (let k = 0; k < 2; k++) {
      const a = this.feet[k],
        sgn = k ? 1 : -1,
        ankle = q[14 + k],
        toe = q[16 + k];
      point.copy(a.local).sub(body);
      pole.set(sgn * (0.095 + 0.41 * low) + 0.45 * (q[12 + k].x - q[10 + k].x), -0.27, 1);
      tip.subVectors(toe, ankle);
      p.copy(ankle).lerp(point, contact);
      pose.arto(k, true, p, pole);
      const theta = angle(a.yaw - yaw) + sgn * 0.062;
      let slope = 0;
      if (a.contact && alt && !cheap) {
        const tx = a.world.x + 0.168 * sin(a.yaw) * scale,
          tz = a.world.z + 0.168 * cos(a.yaw) * scale;
        slope = MathUtils.clamp((this.terrain(tx, tz, y, true) - a.world.y) / scale + 0.081, -0.095, 0.114);
      }
      v.set(0.169 * sin(theta), -0.054 + slope, 0.169 * cos(theta));
      if (!a.contact) v.lerp(tip, 0.31);
      toe.copy(ankle).add(tip.lerp(v, contact).setLength(0.181));
    }
  }
}
