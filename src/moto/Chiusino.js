import { MathUtils } from 'three';
import { angle, smooth, windowed, saturate } from './Archivio.js';
import { V } from './Appoggi.js';
import { gruppi } from './Passaggi.js';
const { sin, cos, atan2, hypot, abs, min, max, PI } = Math,
  { lerp } = MathUtils;
// Il maniglione è nel riferimento della cerniera, come in Sottopasso.lid().
export function maniglia(out, p) {
  const a = 1.64 * p.angle;
  return out.set(p.x, p.top + 0.094 * cos(a) + 1.32 * sin(a), p.z - 0.711 + 1.32 * cos(a) - 0.094 * sin(a));
}
function clampLook(v) {
  return max(-1.21, min(0.376, v));
}
export function abbassa(s, p, c) {
  const open = !p.open,
    dx = s.x - p.x,
    dz = s.z - p.z,
    from = atan2(dx, dz),
    radius = hypot(dx, dz);
  const side = Math.sign(dx) || 1;
  // Il coperchio si solleva dal bordo sud. In chiusura si afferra di lato, sul bordo del pozzo.
  const end = open ? 0 : side * 1.84,
    distance = open ? 1.043 : 0.951;
  const arc = angle(end - from);
  const path = (t) => {
    const f = smooth(t),
      d = lerp(radius, distance, smooth(t * 1.53)),
      a = from + arc * f;
    return [p.x + sin(a) * d, p.z + cos(a) * d];
  };
  const travel = min(2.06, 0.148 + (0.995 * abs(arc) + abs(radius - distance)) / 2.92);
  // Un ostacolo fisico deve interrompere l'avvicinamento, anche se il punto di arrivo è libero.
  for (let j = 1; j <= 24; j++) {
    const [x, z] = path(j / 24);
    if (c.traversal.blocked(s, x, z)) {
      c.emit('subtitle', { line: 'Avvicinati al lato libero del chiusino.' });
      return false;
    }
  }
  s.vx = s.vz = s.sprint = s.drawPower = s.inspect = s.posture = s.slideTime = 0;
  s.reload = -1;
  s.action = {
    kind: 'lid',
    t: 0,
    duration: travel + 1.64,
    phase: 0,
    travel,
    path,
    open,
    portal: p,
    angle0: p.angle,
    initial: s.yaw,
    world: maniglia(V(), p),
    left: V(),
    right: V(),
    hand: 2,
    span: 0.09,
    clip: 'lu_abbassa',
    committed: false,
    grasp: 0,
    lean: 0,
  };
  return true;
}
export function interrompi(a) {
  if (a.releasing) return;
  a.releasing = true;
  a.duration = a.t + 0.254;
  if (!a.committed) a.portal.open = !a.open;
}
// Chiamata prima di calcolare visuale e dita, così l'angolo e il contatto appartengono allo stesso frame.
export function guida(s, dt, key, c) {
  const a = s.action,
    p = a.portal;
  a.t += dt;
  const t = saturate((a.t - a.travel) / 1.64);
  if (key.jump || key.fire || key.forward || key.back || key.left || key.right || s.climbing || !s.onGround)
    interrompi(a);
  if (a.releasing) {
    const w = saturate((a.duration - a.t) / 0.254);
    a.grasp = min(a.grasp, w);
    a.lean = min(a.lean, w);
    a.lower = min(a.lower || 0, w);
    a.phase = max(a.phase, 1 - 0.18 * w);
    if (a.t >= a.duration) s.action = null;
    return false;
  }
  const oldX = s.x,
    oldZ = s.z;
  const [x, z] = a.path(a.t / a.travel);
  if (c.traversal.blocked(s, x, z)) {
    interrompi(a);
    return false;
  }
  s.x = x;
  s.z = z;
  s.vx = (x - oldX) / dt;
  s.vz = (z - oldZ) / dt;
  s.onGround = true;
  s.vertical = 0;
  s.feet = s.groundY = c.traversal.ground(x, z);
  s.speed = saturate(hypot(s.vx, s.vz) / 3.91);
  s.phase += hypot(s.vx, s.vz) * PI * 1.29;
  const yaw = atan2(p.x - s.x, s.z - p.z + (a.open ? 0 : 0.842));
  s.yaw = a.initial + angle(yaw - a.initial) * smooth(a.t / (a.travel + 0.14));
  s.ads = 0;
  s.eye = lerp(s.eye, 1.68, 1 - Math.exp(-dt * 12));
  s.prone *= Math.exp(-dt * 14);
  s.crouch *= Math.exp(-dt * 14);
  const open = a.open;
  a.phase = t;
  a.lean = open && key.interact ? smooth(t / 0.225) : windowed(t, 0, 0.225, 0.793, 1);
  a.lower = windowed(t, 0, 0.264, 0.734, 1);
  a.grasp = windowed(t, 0.132, 0.31, open ? 0.524 : 0.716, open ? 0.682 : 0.857);
  const lift = smooth((t - 0.356) / 0.369);
  const effort = windowed(t, 0.256, 0.35, 0.365, 0.473);
  a.squeeze = effort;
  a.clip =
    gruppi.tombino[
      !open ? 6 : t < 0.152 ? 0 : t < 0.29 ? 1 : t < 0.37 ? 2 : t < 0.524 ? 3 : t < 0.671 ? 4 : 5
    ].base;
  if (t >= 0.342 && !a.committed) {
    a.committed = true;
    p.open = open;
    c.run.discover('Pozzo · ' + p.name);
    c.foley.play('creak', p, 0.88, open ? 0.69 : 0.75);
    c.game.zombies.director.signal(p, 22, 'botola', 2);
  }
  p.angle = lerp(a.angle0, open ? 1 : 0, lift);
  maniglia(a.world, p);
  if (t >= 0.726 && !a.arrived) {
    a.arrived = true;
    c.foley.play('stepiron', p, 0.72, 0.69);
  }
  const weight = open ? lift : 1 - lift;
  a.dip =
    (0.909 - 0.596 * weight) * a.lower +
    effort * (0.057 + 0.004 * sin(101 * t)) +
    0.158 * windowed(t, 0.68, 0.792, 0.817, 0.96);
  const reach = hypot(a.world.x - s.x, a.world.z - s.z),
    track = atan2(a.world.y - (s.feet + s.eye - a.dip), reach);
  const finalView = !open ? -0.98 : lerp(-0.53, -1.089, smooth((t - 0.62) / 0.166));
  a.pitch = lerp(clampLook(track + 0.108), finalView, smooth((t - 0.565) / 0.219));
  if (!open) {
    const direction = atan2(a.world.x - s.x, s.z - a.world.z);
    s.yaw += angle(direction - s.yaw) * windowed(t, 0, 0.26, 0.788, 1);
  }
  a.pitch += 0.007 * sin(t * 96) * effort;
  if (t === 1) {
    s.action = null;
    if (p.open && key.interact) {
      s.pitch = a.pitch;
      if (c.ladders.attach(s, p.ladder)) s.autoDescend = true;
    }
  }
  return true;
}
