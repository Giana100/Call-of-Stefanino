import * as T from 'three';
import { Impasto, M } from '../dispensa/Impasto.js';
import { seme } from '../dispensa/Filiera.js';
// Un pezzo di cornicione con mollica, pomodoro e fiordilatte. È legato al
// gesto, con lo stesso impasto e lo stesso materiale del prodotto sul piatto.
export function boccone(kit, gruppo) {
  const g = new Impasto({ number: 56, id: -1 }, 0);
  g.parts[0].fulcro = [0, 0, 0];
  seme(g, 'briciola', [-0.9, 0, -0.5], [13.3, 9.1, 11.4], 0xe29544, M.crosta, [0.1, -0.44, -0.02], 0, 51);
  seme(g, 'briciola', [3, 0.9, -1], [12.2, 7.6, 9], 0xebc385, M.mollica, [0.13, 0.13, 0.16], 1, 91);
  seme(g, 'pomodoro', [6, -0.6, 2], [9.5, 5.7, 11], 0xb42910, M.pomodoro, [0.11, 0.36, 0.12], 1, 7);
  seme(g, 'fiordilatte', [4, 2, 4], [9.6, 10.5, 4.8], 0xffecb3, M.fiordilatte, [-1.47, 0.42, 0.81], 0, 71);
  seme(g, 'fiordilatte', [7, -4, 4], [7, 6, 5.4], 0xffdf8e, M.fiordilatte, [-1.23, 0.96, 0.71], 1, 57);
  seme(g, 'basilico', [7, 6.72, 4], [3.7, 1.5, 5.6], 0x457730, M.foglia, [-0.12, 0.96, 0.31], 2, 4);
  const b = g.finisci().parts[0],
    geo = new T.BufferGeometry();
  for (const [att, a, n] of [
    ['position', b.pos, 3],
    ['normal', b.n, 3],
    ['ricetta', b.col, 4],
    ['uv', b.uv, 2],
  ])
    geo.setAttribute(att, new T.BufferAttribute(a, n, att !== 'position'));
  geo.setIndex(new T.BufferAttribute(b.idx, 1));
  const m = new T.Mesh(geo, kit.cell.material);
  m.name = 'Pizzicotto · cornicione';
  gruppo.add(m);
  return m;
}
const asse = new T.Vector3(0, 1, 0),
  vec = new T.Vector3(),
  a = new T.Vector3(),
  b = new T.Vector3();
export function mozzarella(fx, cell, tip, t) {
  const fetta = fx.slice;
  fetta.visible = true;
  fetta.position.fromArray(tip);
  fetta.rotation.set(0.08 * t, 0.25 * t, 0.14 * t);
  // I punti di partenza corrispondono alla chiazza effettiva di mozzarella.
  // I due tratti di ogni filo si assottigliano e flettono sotto il loro peso.
  for (let j = 0; j < 4; j++) {
    const inviluppo =
      j < 2 ? 1 : 1 - T.MathUtils.smoothstep(t, 0.75 + 0.085 * (j - 2), 0.927 + 0.068 * (j - 2));
    a.set(-59 + 2.28 * j, 9.1, 17 + 3.66 * j)
      .applyQuaternion(cell.quaternion)
      .add(cell.position);
    b.set(4.95 + 1.19 * j, -3.46, 3.07 * j - 3.6)
      .applyQuaternion(fetta.quaternion)
      .add(fetta.position);
    b.lerp(a, 1 - inviluppo);
    const r = (1.89 - 0.32 * j) * (1 - 0.68 * t);
    const caduta = Math.min(12, a.distanceTo(b) * 0.12) * (1.08 - 0.13 * j);
    for (let k = 0; k < 3; k++) {
      const m = fx.cheese[j * 3 + k],
        u = k / 3,
        v = (k + 1) / 3;
      m.visible = inviluppo > 0.005;
      if (!m.visible) continue;
      m.position.lerpVectors(a, b, (u + v) * 0.5);
      const h1 = 4 * u * (1 - u),
        h2 = 4 * v * (1 - v);
      m.position.y -= caduta * (h1 + h2) * 0.5;
      vec.subVectors(b, a).multiplyScalar(1 / 3);
      vec.y -= caduta * (h2 - h1);
      const w = r * (k === 1 ? 0.79 : 1);
      m.scale.set(w, vec.length() + r * 0.84, w);
      m.quaternion.setFromUnitVectors(asse, vec.normalize());
    }
  }
}
