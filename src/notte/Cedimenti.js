import { steccati } from '../brigata/Varchi.js';
import { luci } from '../brigata/Piazza.js';
import { Model, group, soloFisica } from '../sistemi/Scena.js';

// Campate con almeno 3 m liberi da entrambi i lati. Le assi spezzate si
// appoggiano al suolo, senza creare una seconda parete nella breccia.
const campate = [
  [2, 164, 11, 161],
  [3, 447, 77],
  [4, 472, 693],
  [5, 871, 195],
  [6, 489, 76],
  [7, 664, 1063],
  [8, 944, 92],
  [9, 497, 657],
  [10, 958, 48],
  [11, 783, 498],
  [12, 62, 587],
  [13, 353, 940],
  [14, 933, 594],
  [15, 728, 530],
  [16, 993, 282],
  [18, 899, 832],
  [20, 256, 1007],
];

function spezzata(c, root, apreA, id) {
  const v = steccati[id],
    y = c.level.alt(v.x, v.z),
    n = -v.uz,
    m = v.ux;
  const node = group(root, 'Breccia · ' + v.id);
  const colore = v.legno ? 0x74553e : 0x525953;
  node.position.set(v.x, y, v.z);
  node.rotation.y = Math.atan2(n, m);
  const x1 = c.level.alt(v.x - v.r * m, v.z + v.r * n),
    x2 = c.level.alt(v.x + v.r * m, v.z - v.r * n);
  const pendenza = (x2 - x1) / (2 * v.r);
  if (!soloFisica()) {
    const g = new Model();
    for (let i = 0; i < 2; i++) {
      const x = i ? v.r * 0.46 : -v.r * 0.46;
      const p = (u, z, h) => [
        x + u,
        c.level.alt(v.x + (x + u) * m + z * n, v.z - (x + u) * n + z * m) - y + h,
        z,
      ];
      const w = v.r * 0.467;
      const z = i ? 0.22 : -0.16;
      for (const side of [-1, 1]) {
        const a = p(-w, z * side, 0.036),
          b = p(w, z * side * 0.43, 0.074);
        g.beam(a, b, 0.058, 0.062, colore);
      }
      for (let j = 0; j < 9; j++) {
        const u = (j * 0.25 - 1) * w;
        g.beam(p(u, -z, 0.051), p(u + j * 0.004, z - 0.04, 0.083), v.legno ? 0.052 : 0.017, 0.027, colore);
      }
      g.beam(p(-w, 0.49, 0.067), p(w, 0.194, 0.128), 0.06, 0.076, v.legno ? 0xb68859 : 0x794e39);
      for (let k = 0; k < 7; k++)
        g.oval(
          p(Math.sin(i + k * 23) * w, 0.482 * Math.cos(k * 5.61), 0.025),
          [0.084 + 0.016 * k, 0.072, 0.126],
          k % 2 ? 0x9c8a72 : 0x5d544c,
          [0, k, 0],
          5,
        );
    }
    g.mesh(node);
  }
  node.visible = false;
  const assi = c.interactions.add({
    x: v.x,
    z: v.z,
    n,
    m,
    y: y - 0.041,
    w: v.r * 1.97,
    d: 0.51,
    h: 0.127,
    layer: 0,
    kind: 'calcinacci',
    material: v.legno ? 'Legno' : 'Ferro',
    pendenza,
    step: true,
    hit: true,
    gradinoNav: true,
    disabled: true,
  });
  let lampada = -1,
    dist = 53;
  for (const [j, p] of luci.entries()) {
    const d = Math.hypot(p.x - v.x, p.z - v.z);
    if (d < dist) {
      dist = d;
      lampada = j;
    }
  }
  return { apreA, id, v, node, assi, lampada };
}

export class Cedimenti {
  constructor(c, root) {
    this.c = c;
    this.punti = campate.flatMap(([apreA, ...ids]) =>
      ids.map((id) => spezzata(c, root, (apreA - 1) * 36, id)),
    );
    this.reset();
  }
  reset() {
    for (const a of this.punti) {
      a.node.visible = false;
      a.assi.disabled = true;
    }
  }
  avanza(prima, n) {
    const c = this.c;
    const piazza = c.game.piazza;
    let vicino = null,
      d = 42;
    for (const a of this.punti) {
      if (a.apreA > n || a.apreA <= prima) continue;
      if (!c.coop && piazza) {
        piazza.sfondati.add(a.id);
        if (a.lampada >= 0) piazza.buio.add(a.lampada);
        c.game.zombies.director.signal(a.assi, 24, 'crollo');
      }
      a.assi.disabled = false;
      if (!c.sim && c.player && prima && prima + 1 === n) {
        const s = c.player.s,
          l = Math.hypot(s.x - a.v.x, s.z - a.v.z);
        if (!s.layer && l < d) {
          vicino = a;
          d = l;
        }
      }
    }
    if (vicino) {
      c.foley.play('stepiron', vicino.assi, 0.84, 0.53, 5);
      c.foley.play('creak', vicino.assi, 0.64, 0.63);
      for (let i = 0; i < 14; i++) c.fx.piece(vicino.node.position, 0x907352, 2.76, 0.056, 0.587);
    }
    // La pressione dell'acquedotto sblocca una paratia alla volta. È sempre
    // possibile aprirla a mano prima dell'evento e richiuderla in seguito.
    if (!c.coop)
      for (const [i, o] of (c.pumps?.seals || []).entries()) {
        const quando = 108 + i * 144;
        if (quando <= prima || quando > n || o.open) continue;
        o.open = true;
        o.turn = 1;
        c.foley.play('creak', o, 0.79, 0.61);
        c.game.zombies.director.signal(o, 21, 'paratia');
      }
  }
  mostra(s) {
    for (const q of this.punti)
      q.node.visible =
        !q.assi.disabled && !s.layer && Math.abs(s.x - q.v.x) < 45 && Math.abs(s.z - q.v.z) < 45;
  }
}
