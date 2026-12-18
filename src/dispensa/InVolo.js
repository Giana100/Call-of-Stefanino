import { BufferGeometry, BufferAttribute, Color } from 'three';
import { stampo } from './Modello.js';
import { Model } from '../sistemi/Scena.js';
import { PRODUCTS_BY_ID } from '../sistemi/Dispensa.js';
import { traiettorie } from './Lanci.js';

// Il baricentro della porzione coincide con la traiettoria calcolata dal server.
// Dimensioni leggermente aumentate per seguire il lancio anche a distanza.
export function porzione(w, indice = 1) {
  const parti = stampo(w, 2).parts;
  const b = parti[indice],
    g = new BufferGeometry(),
    color = new Color();
  const rgb = new Float32Array(b.pos.length);
  for (let i = 0; i < b.col.length / 4; i++) {
    color.setRGB(b.col[4 * i] / 255, b.col[4 * i + 1] / 255, b.col[4 * i + 2] / 255).convertSRGBToLinear();
    if (b.col[4 * i + 3] === 15) color.set(0xa83627);
    color.toArray(rgb, 3 * i);
  }
  g.setAttribute(
    'position',
    new BufferAttribute(
      b.pos.map((x) => x * 0.00149),
      3,
    ),
  );
  g.setAttribute('normal', new BufferAttribute(b.n.slice(), 3, true));
  g.setAttribute('color', new BufferAttribute(rgb, 3));
  g.setIndex(new BufferAttribute(b.idx, 1));
  if (indice !== 1) g.translate(...b.pivot.map((x, i) => (x - parti[1].pivot[i]) * 0.00149));
  if (w.key === 'pecorino') g.rotateZ(Math.PI / 2);
  return g;
}
export function inVolo() {
  const m = {};
  for (const key of Object.keys(traiettorie)) {
    const w = PRODUCTS_BY_ID[key];
    if (w.throwable) m[key] = porzione(w);
  }
  const a = [0, 0, 0];
  // La stessa porzione della rastrelliera e delle mani, con il pivot della
  // traiettoria mantenuto al centro e le estremità anteriore/posteriore in asse.
  m.filone = porzione(PRODUCTS_BY_ID.filone).rotateY(Math.PI);
  m.vetroGazzosa = porzione(PRODUCTS_BY_ID.gazzosa, 6);
  m.chianti = new Model()
    .oval(a, [0.217, 0.196, 0.307], 0x852136, null, 12)
    .oval([0.056, 0.021, 0.123], [0.105, 0.099, 0.18], 0xc53a65)
    .oval([-0.063, 0.081, 0.09], [0.132, 0.093, 0.17], 0xb83a4f);
  m.zuppa = new Model()
    .oval(a, [0.28, 0.253, 0.28], 0xb07c2d)
    .box([0.084, 0.084, 0], [0.082, 0.059, 0.051], 0x525921);
  m.cavatappi = new Model().drum(a, 0.036, 0.18, 0xa16b38, [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 19; i++) {
    const q = (n) => [0.043 * Math.cos(n), 0.043 * Math.sin(n), 0.008 * n];
    m.cavatappi.pipe(q(i), q(i + 1), 0.008, 0xe3c38c, 5);
  }
  {
    const key = 'guidato';
    const c = 0xd7ae55;
    const p = (m[key] = new Model()
      .box(a, [0.266, 0.045, 0.282], c)
      .oval([0, 0.016, 0], [0.211, 0.124, 0.219], 0xf4ca75));
    for (let i = -2; i <= 2; i++)
      for (let s of [-1, 1]) p.box([i * 0.051, 0.026, s * 0.119], [0.028, 0.008, 0.054], 0xfbecc1);
    p.box([0, 0.025, -0.136], [0.383, 0.025, 0.076], 0x995832);
  }
  m.panettone = new Model()
    .drum(a, 0.153, 0.197, 0x7f4127, null, 14)
    .oval([0, 0.092, 0], [0.33, 0.231, 0.33], 0xcf7e31, null, 12);
  m.cacciucco = new Model()
    .drum(a, 0.09, 0.12, 0x7b2618, null, 13, 0.155)
    .oval([0, 0.066, 0], [0.29, 0.109, 0.29], 0xc9502d)
    .oval([0, 0.083, 0.051], [0.085, 0.078, 0.24], 0xaeb1a3);
  for (let i = 0; i < 14; i++) {
    const t = i * 2.4;
    m.panettone.oval(
      [0.118 * Math.sin(t), 0.155, 0.11 * Math.cos(t)],
      [0.032, 0.035, 0.035],
      i % 3 ? 0x582629 : 0xf58423,
    );
  }
  return m;
}
