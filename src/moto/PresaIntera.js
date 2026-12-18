import { Quaternion, Vector3, MathUtils } from 'three';
import profili from '../../assets/guantiSquadra.json' with { type: 'json' };

const { smoothstep, lerp } = MathUtils;
const asse = new Quaternion(),
  d = new Vector3(),
  polo = new Vector3();
const riposo = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -1.07);
const ok = (p, off) => p?.[off] ?? 0;
// Polsi e falangi del corpo intero. Manteniamo ferme le prese nel
// riferimento dell'attrezzo e risolviamo l'estensione prima dei gomiti.
export class PresaIntera {
  constructor() {
    this.polsi = [new Quaternion(), new Quaternion()];
    this.dita = [new Array(5), new Array(5)];
    this.mani = [new Vector3(), new Vector3()];
  }
  applica(p, object, kit, key, ricarica = 0, libera = 0) {
    const prese = profili[key];
    if (!prese) return false;
    const v = p.v;
    asse.multiplyQuaternions(object.quaternion, kit.root.quaternion);
    const r = smoothstep(ricarica, 0, 0.88);
    for (let k = 0; k < 2; k++) {
      const a = prese[k],
        w = this.polsi[k],
        goal = this.mani[k],
        f = this.dita[k];
      const l = a ? (k ? Math.max(r, libera) : 0) : 1;
      for (let j = 0; j < 5; j++) f[j] = lerp(ok(a, j + 7), 0.26, l);
      if (!a) {
        w.copy(riposo);
        goal.copy(v[1]).add(d.set(0.281, -0.273, 0.276));
        continue;
      }
      w.fromArray(a, 3);
      goal.fromArray(a);
      if (key === 'doppi') {
        const nodo = k ? kit.slide : kit.cell;
        goal.sub(nodo.userData.home).applyQuaternion(nodo.quaternion).add(nodo.position);
        w.premultiply(nodo.quaternion);
      }
      w.premultiply(asse).slerp(riposo, l * 0.67);
      goal.multiplyScalar(0.001).applyQuaternion(asse).add(object.position).sub(v[0]);
      if (l > 0) {
        goal.x += l * 0.105;
        goal.y -= l * 0.128;
        if (libera) goal.lerp(d.copy(v[1]).add(polo.set(0.26, -0.23, 0.251)), libera);
      }
    }
    // Proiezione sulle due sfere raggiungibili. La correzione è una sola
    // traslazione rigida della scultura, anche sui modelli molto lunghi.
    for (let pass = 0; pass < 2; pass++)
      for (let k = 0; k < 2; k++) {
        if (!prese[k] || (k && (libera > 0.05 || r > 0.27))) continue;
        d.subVectors(this.mani[k], v[4 + k]);
        const l = d.length();
        if (l <= 0.599) continue;
        d.multiplyScalar((0.599 - l) / l);
        object.position.add(d);
        this.mani[0].add(d);
        if (prese[1]) this.mani[1].add(d);
      }
    for (let k = 0; k < 2; k++) {
      const g = this.mani[k],
        spalla = v[4 + k],
        est = g.distanceTo(spalla);
      if (est > 0.55) spalla.lerp(g, Math.min(0.13, (est - 0.55) / est));
      p.arto(k, false, g, polo.set(k ? 0.67 : -0.69, -0.64, -0.153));
    }
    return true;
  }
}
