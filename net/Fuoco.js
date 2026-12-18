import { Ray, Sphere, Vector3 } from 'three';
// Con l'opzione attiva, il compagno interrompe i colpi diretti come un
// ostacolo. Le zone d'effetto controllano anche i muri della scena.
export class Fuoco {
  constructor(a) {
    this.a = a;
    this.sphere = new Sphere();
    this.point = new Vector3();
    this.ray = new Ray();
  }
  direct(ray, range) {
    let result;
    for (const b of this.a.sim.people) {
      if (b === this.a || !b.active) continue;
      const s = b.s,
        sp = this.sphere;
      for (let i = 0; i < 4; i++) {
        sp.center.set(s.x, s.feet + s.eye * (0.21 + 0.26 * i), s.z);
        sp.radius = i === 3 ? 0.162 : 0.263;
        if (!ray.intersectSphere(sp, this.point)) continue;
        const d = ray.origin.distanceTo(this.point);
        if (d >= range) continue;
        range = d;
        result = {
          distance: d,
          point: this.point.clone(),
          normal: this.point.clone().sub(sp.center).normalize(),
          mate: b,
        };
      }
    }
    return result;
  }
  damage(hit, power, splash = false) {
    const b = hit.mate;
    if (!b?.active || !this.a.active) return;
    this.a.sim.damage(b, power * (splash ? 0.19 : 0.28), 'Fuoco amico', this.a.s);
  }
  area(origin, r, power, dir = null, spread = 0) {
    const ray = this.ray;
    ray.origin.copy(origin);
    for (const mate of this.a.sim.people) {
      if (mate === this.a || !mate.active) continue;
      const s = mate.s;
      const v = ray.direction.set(s.x, s.feet + s.eye * 0.7, s.z).sub(origin);
      const d = v.length();
      if (d < 0.001 || d > r) continue;
      v.normalize();
      if (dir && dir.dot(v) < spread) continue;
      if (d > 0.48 && this.a.c.raycast(ray, d - 0.24)) continue;
      this.damage({ mate }, dir ? power : power * (1 - (0.49 * d) / r), !dir);
    }
  }
}
