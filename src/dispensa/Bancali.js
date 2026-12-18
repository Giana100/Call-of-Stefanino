import { BoxGeometry, Ray } from 'three';
import { FAMIGLIE } from './Scorte.js';
import { Batch, Model, group, lit, steel, place, V, distance2 } from '../sistemi/Scena.js';
import { signboard } from '../sistemi/Botteghe.js';

const crema = 0xece2bc,
  verde = 0x486e60,
  ottone = 0xbd9151,
  acciaio = 0xbfc9bd,
  ferro = 0x2b3732,
  vetro = 0x455f65;
const { sin, atan2 } = Math;

// Sportello a battente di un banco frigo. I prodotti e il vetro sono separati
// dal guscio per poter mostrare il prelievo senza caricare altre texture.
export function frigo(root, o) {
  const base = group(root, 'Frigo del latte');
  base.position.set(o.x, o.y, o.z);
  base.rotation.y = atan2(o.n, o.m);
  const m = new Model(),
    v = new Model(),
    a = new Model(),
    d = new Model();
  m.box([0, 0.8, -0.233], [0.82, 1.67, 0.241], verde);
  for (const k of [-1, 1]) {
    m.box([k * 0.376, 0.808, 0.015], [0.066, 1.57, 0.574], verde);
    m.box([k * 0.362, 0.8, 0.307], [0.032, 1.49, 0.022], ottone);
    m.box([0, 0.838 + k * 0.759, 0], [0.799, 0.147, 0.658], crema);
    for (let n = 0; n < 2; n++) m.box([k * 0.33, 0.006, n * 0.474 - 0.227], [0.067, 0.124, 0.061], ferro);
  }
  m.box([0, 1.565, 0.338], [0.597, 0.154, 0.023], verde);
  for (let j = 0; j < 9; j++) m.box([(j - 4) * 0.064, 0.09, 0.334], [0.032, 0.075, 0.014], ferro);
  place(base, signboard('LATTE', '#eee4b9', '#2c483d', 0.536, 0.123), 0, 1.568, 0.351);
  for (let j = 0; j < 4; j++) {
    const y = 0.202 + j * 0.325;
    m.box([0, y, 0.102], [0.677, 0.023, 0.386], acciaio);
    m.box([0, y + 0.041, 0.284], [0.664, 0.034, 0.014], crema);
    for (let k = 0; k < 5; k++) {
      const x = (k - 2) * 0.124,
        col = j % 2 ? (k % 2 ? verde : ottone) : crema;
      if (j === 1 || j === 2) {
        v.drum([x, y + 0.108, 0.113], 0.052, 0.193, col);
        v.drum([x, y + 0.149, 0.113], 0.053, 0.073, 0x9b473a);
        v.drum([x, y + 0.218, 0.113], 0.048, 0.044, col, null, 9, 0.023);
        v.drum([x, y + 0.25, 0.113], 0.026, 0.024, verde);
      } else {
        v.box([x, y + 0.117, 0.111], [0.108, 0.211, 0.168], col);
        v.box([x, y + 0.19, 0.111], [0.111, 0.029, 0.17], j ? crema : verde);
        v.box([x, y + 0.102, 0.197], [0.061, 0.048, 0.009], 0xb35a38);
      }
    }
  }
  // Telaio e riflessi nella guarnizione, griglia inferiore ventilata.
  a.box([0.332, 0, 0], [0.638, 1.283, 0.043], vetro);
  for (const k of [-1, 1]) {
    a.box([0.338, 0.644 * k, 0], [0.696, 0.058, 0.058], crema);
    a.box([0.338 + 0.312 * k, 0, 0], [0.05, 1.271, 0.058], crema);
    a.box([0.584, k * 0.138, 0.062], [0.021, 0.02, 0.083], acciaio);
  }
  a.drum([0.584, 0, 0.106], 0.023, 0.324, ottone);
  for (let j = 0; j < 3; j++)
    a.box([0.13 + j * 0.033, 0.292, 0.024], [0.012, 0.551, 0.006], 0x668080, [0, 0, -0.138]);
  d.box([0.299, 0.783, 0.345], [0.022, 0.076, 0.012], 0xceffd7);
  m.mesh(base, steel, true);
  const merce = v.mesh(base),
    luce = d.mesh(base, lit);
  const anta = place(base, a.mesh(null, steel, true), -0.339, 0.829, 0.336);
  return (aperto, pieno, mostra) => {
    base.visible = mostra;
    if (!mostra) return;
    merce.visible = luce.visible = pieno;
    anta.rotation.y = -1.425 * aperto;
  };
}
function cassetta() {
  const m = new Model(),
    legno = 0x93623f;
  m.box([0, 0.028, 0], [0.57, 0.049, 0.37], legno);
  for (const j of [-1, 1]) {
    for (const k of [-1, 1]) m.box([k * 0.253, 0.109, j * 0.164], [0.061, 0.19, 0.049], legno);
    for (const y of [0.073, 0.156]) {
      m.box([0, y, 0.198 * j], [0.579, 0.071, 0.032], 0xbd8c55);
      m.box([0.282 * j, y, 0], [0.025, 0.071, 0.367], legno);
    }
    m.box([0, 0.115, 0.219 * j], [0.236, 0.111, 0.015], crema);
    m.box([0, 0.124, 0.228 * j], [0.189, 0.04, 0.006], verde);
    for (let q = -2; q <= 2; q++) {
      const x = q * 0.094;
      if (j === 1) {
        m.drum([x, 0.134, 0.055], 0.044, 0.196, q % 2 ? 0x9b3932 : verde, null, 7);
        m.drum([x, 0.235, 0.055], 0.046, 0.019, acciaio, null, 7);
      } else m.box([x, 0.159, -0.067], [0.082, 0.239, 0.098], q % 2 ? crema : ottone, [q * 0.05, 0, 0]);
    }
  }
  return m;
}
function confezione() {
  const m = new Model();
  m.box([0, 0.081, 0], [0.322, 0.136, 0.219], 0xb79767);
  m.box([0, 0.144, 0], [0.327, 0.031, 0.217], crema);
  m.box([0, 0.16, -0.103], [0.326, 0.033, 0.029], 0xa27f50, [0.43, 0, 0]);
  for (const k of [-1, 1]) {
    m.box([k * 0.096, 0.093, 0], [0.013, 0.155, 0.225], 0x654730);
    m.box([0.151 * k, 0.085, 0], [0.026, 0.115, 0.174], 0x74502d, [0, 0, 0.26 * k]);
    m.box([0, 0.083, k * 0.111], [0.089, 0.068, 0.013], crema);
  }
  m.box([0, 0.17, 0.02], [0.107, 0.019, 0.132], 0x454536);
  return m;
}

export class Bancali {
  constructor(c) {
    this.c = c;
    const root = (this.root = group(c.root, 'Dispensa · scorte'));
    this.pacco = new Batch(root, confezione(), 84);
    this.cassa = new Batch(root, cassetta(), 48);
    this.fascia = new Batch(root, new BoxGeometry(0.135, 0.014, 0.137), 84, lit, true);
    this.filo = new Batch(root, new BoxGeometry(0.055, 0.012, 0.012), 128, lit, true);
    this.ray = new Ray(V(), V(0, -1, 0));
  }
  posa(o) {
    const h = o.y;
    if (o.layer || o.tipo === 'scaffale') return h + 0.011;
    this.ray.origin.set(o.x, h + 0.43, o.z);
    const p = this.c.level.hit(this.ray, 0.86);
    return (p && p.normal.y > 0.6 ? p.point.y : h) + 0.01;
  }
  mostra(s, list, t) {
    this.root.visible = !s.indoor;
    for (const p of list) {
      if (p.quanti === 0 || p.layer !== s.layer || p.tipo === 'frigo') continue;
      const x = p.x,
        y = (p.quota ??= this.posa(p)),
        z = p.z,
        ang = p.angle || 0;
      const c = FAMIGLIE[p.f]?.tinta ?? 0xace3d8;
      const big = p.tipo === 'cassetta' || p.tipo === 'boss';
      if (big) this.cassa.at(x, y, z, ang);
      else {
        this.pacco.at(x, y, z, ang);
        this.fascia.at(x, y + 0.185, z, ang, 1, 1, 1, 0, 0, c);
      }
      if (distance2(s, p) < 17 ** 2) {
        const h = y + (big ? 0.407 : 0.307) + 0.019 * sin(t * 2.48 + x);
        this.filo.at(x, h, z, -s.yaw, 1, 1, 1, 0, 0, c);
        this.filo.at(x, h, z, -s.yaw, 1, 1, 1, 0, Math.PI * 0.5, c);
      }
    }
    this.pacco.flush();
    this.cassa.flush();
    this.fascia.flush();
    this.filo.flush();
  }
}
