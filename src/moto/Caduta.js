import { V } from './Appoggi.js';
import { Posa, padri, smooth } from './Archivio.js';
const d = V(),
  dv = V();
const { max, min, abs } = Math;
// Integratore di Verlet per il banco prova, in metri nello spazio della pedana.
// Impulso applicato alla parte colpita, limiti di estensione e vincoli trasversali.
export class Caduta {
  constructor() {
    this.input = new Posa();
    this.old = Array.from({ length: 18 }, () => V());
    this.nodes = this.old.map(() => V());
    this.active = false;
    this.constraints = [];
    this.stop();
  }
  start(p, idx = 1, power = 1) {
    this.age = 0;
    this.active = true;
    this.input.copia(p);
    const v = this.nodes;
    for (let i = 0; i < v.length; i++) {
      v[i].copy(p.v[i]);
      if (i) v[i].add(p.root);
      const z = i === idx ? 0.144 : 0.017;
      this.old[i].copy(v[i]).addScaledVector(d.set(-0.24, -0.1, 1), power * z);
    }
    this.constraints.length = 0;
    const link = (a, b, f) => this.constraints.push([a, b, v[a].distanceTo(v[b]), f]);
    padri.forEach((k, i) => {
      if (k >= 0) link(k, i, 1);
    });
    for (const [a, b] of [
      [0, 4],
      [0, 5],
      [1, 10],
      [1, 11],
      [10, 11],
      [4, 5],
      [4, 11],
      [5, 10],
      [4, 2],
      [5, 2],
      [1, 3],
      [2, 0],
      [3, 4],
      [3, 5],
      [12, 16],
      [13, 17],
    ])
      link(a, b, 0.87);
    this.lock = 0;
  }
  stop() {
    this.active = false;
    this.age = 0;
  }
  tick(p, dt) {
    if (!this.active) return;
    this.age += dt;
    const h = 1 / 120;
    this.lock = min(0.15, this.lock + dt);
    while (this.lock >= h && this.age < 5) {
      this.lock -= h;
      for (let i = 0; i < 18; i++) {
        const a = this.nodes[i],
          old = this.old[i];
        dv.subVectors(a, old).multiplyScalar(0.995);
        old.copy(a);
        a.add(dv);
        a.y -= 9.81 * h * h;
      }
      for (let it = 0; it < 7; it++) {
        for (const [i, j, size, f] of this.constraints) {
          const a = this.nodes[i],
            b = this.nodes[j];
          d.subVectors(a, b);
          const n = max(0.0001, d.length());
          d.multiplyScalar((1 - size / n) * f * 0.5);
          a.sub(d);
          b.add(d);
        }
        for (let i = 0; i < 18; i++) {
          const a = this.nodes[i],
            old = this.old[i],
            floor = i < 3 ? 0.107 : i >= 16 ? 0.035 : 0.054;
          if (a.y < floor) {
            a.y = floor;
            old.x += 0.158 * (a.x - old.x);
            old.z += 0.158 * (a.z - old.z);
            if (old.y < floor) old.y = floor;
          }
        }
      }
    }
    p.root.copy(this.nodes[0]);
    for (let i = 1; i < 18; i++) p.v[i].subVectors(this.nodes[i], p.root);
    p.interpola(this.input, 1 - smooth(this.age / 0.149));
  }
}
