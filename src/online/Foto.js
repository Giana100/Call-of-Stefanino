import { Vector3, Ray } from 'three';
const { PI, tan, max, min, sin, cos, hypot, abs } = Math;
// Il telefono gira verso il lato dal quale i volti si coprono meno.
// Nessun giocatore cambia posizione per comporre la foto.
export function inquadratura(focus, group, heading, cam, cast) {
  const ry = tan((cam.getEffectiveFOV() * PI) / 360) * 0.81,
    rx = ry * cam.aspect;
  const choices = [];
  const pitch = group.length > 4 ? 0.27 : 0.16,
    cp = cos(pitch),
    sp = sin(pitch);
  const offsets = [
    0,
    0.18,
    -0.18,
    0.36,
    -0.36,
    0.6,
    -0.6,
    0.9,
    -0.9,
    1.28,
    -1.28,
    1.63,
    -1.63,
    2.05,
    -2.05,
    2.53,
    -2.53,
    PI,
  ];
  for (const offset of offsets) {
    const az = heading + offset,
      s = sin(az),
      c = cos(az);
    const points = [];
    let reach = 1.92;
    for (const v of group) {
      const dx = v.x - focus.x,
        dz = v.z - focus.z;
      const side = dx * c + dz * s,
        front = dx * s - dz * c;
      const h = v.y + 1.63 - focus.y;
      const z = front * cp + h * sp,
        y = h * cp - front * sp;
      reach = max(reach, z + 0.8, z + (abs(side) + 0.5) / rx, z + (y + 0.56) / ry, z + (1.12 - y) / ry);
      points.push({ side, y, z });
    }
    let loss = abs(offset) * 0.12 + reach * 0.18;
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        d = reach - a.z;
      for (let j = 0; j < i; j++) {
        const b = points[j],
          q = reach - b.z;
        const dx = a.side / d - b.side / q,
          dy = a.y / d - b.y / q;
        const sep = hypot(dx, dy * 0.7) * min(d, q);
        loss += max(0, 0.54 - sep) ** 2 * 9;
      }
    }
    choices.push({ reach, loss, axis: new Vector3(s * cp, sp, -c * cp) });
  }
  choices.sort((a, b) => a.loss - b.loss);
  const ray = new Ray(),
    head = new Vector3(),
    eye = new Vector3();
  let best = Infinity,
    found;
  for (const { reach, loss, axis } of choices) {
    if (loss >= best) break;
    ray.set(focus, axis);
    const hit = cast(ray, reach + 0.22);
    const d = hit ? min(reach, hit.distance - 0.22) : reach;
    if (d < max(1.24, reach * 0.8)) continue;
    ray.at(d, eye);
    let cost = loss + (reach - d) * 4;
    for (const v of group) {
      head.set(v.x, v.y + 1.63, v.z);
      ray.origin.copy(eye);
      ray.direction.subVectors(head, eye).normalize();
      if (cast(ray, head.distanceTo(eye) - 0.24)) cost += 2;
      if (cost >= best) break;
    }
    if (cost < best) {
      best = cost;
      found = eye.clone();
    }
  }
  return found;
}
