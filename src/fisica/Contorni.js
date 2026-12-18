import geo from '../geo.json' with { type: 'json' };
import dati from '../muri.json' with { type: 'json' };
import fermate from '../fermate.json' with { type: 'json' };
import rilievo from './rilievo.json' with { type: 'json' };
import { filari } from '../quartieri/Filari.js';
import { androne } from '../androni.js';
import { limiteVicolo, paretiVicolo } from '../vicolo.js';

export const RAGGIO = 0.214,
  BORDI = { ovest: -996, est: 996, nord: -846, sud: 946 };
const { abs, floor, ceil, min, max, hypot } = Math;
const cell = 6,
  vuoto = Object.freeze([]);
const chiave = (x, z) => floor(x / cell) * 2048 + floor(z / cell);
export const fuori = (x, z, r = 0) =>
  x < BORDI.ovest + r || x > BORDI.est - r || z < BORDI.nord + r || z > BORDI.sud - r;
export function profilo(o, x, z, r = 0) {
  const a = x - o.x,
    b = z - o.z;
  if (abs(a) > o.radius + r || abs(b) > o.radius + r) return false;
  const dx = abs(a * o.m - b * o.n) - o.hw,
    dz = abs(a * o.n + b * o.m) - o.hd;
  if (dx >= r || dz >= r) return false;
  return dx <= 0 || dz <= 0 || dx * dx + dz * dz < r * r;
}
export function quota(o, x, z) {
  return o.y + o.h + (o.pendenza ? o.pendenza * ((x - o.x) * o.m - (z - o.z) * o.n) : 0);
}
export function interno(p, x, z) {
  let on = false;
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1],
      b = p[i];
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) on = !on;
  }
  return on;
}
export function passaggio(x, z) {
  const a = androne(x, z);
  if (a !== undefined) return a;
  if (x >= -265 && x <= -253 && z >= 24 && z <= 36) {
    const b = limiteVicolo(x, z, true);
    if (b === limiteVicolo(x, z, false)) return b;
  }
}
function registra(grid, o, x, z, w, d) {
  for (let i = floor((x - w) / cell); i <= floor((x + w) / cell); i++)
    for (let j = floor((z - d) / cell); j <= floor((z + d) / cell); j++) {
      const k = 2048 * i + j;
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(o);
    }
}
const materiali = {
  pietra: ['Pietre', 0.38],
  pali: ['Rete', 0.098],
  ferro: ['Ferro', 0.27],
  cancello: ['Ferro', 0.05],
  rete: ['Rete', 0.05],
  rete_bassa: ['Ferro', 0.38],
  verde: ['Siepe', 0.48],
  rossa: ['Siepe', 0.48],
  cimitero: ['Intonaco', 0.326],
  staccionata: ['Legno', 0.12],
};
const giardini = [
  'rete_bassa',
  'rete_bassa',
  'ferro',
  'ferro',
  'ferro',
  'ferro',
  'verde',
  'verde',
  'cancello',
  'cancello',
  'pietra',
  'pietra',
  'pietra',
  'pietra',
  'pietra',
  'rossa',
  'rossa',
  'cancello',
  'cancello',
];
function muro(o, extra) {
  if (extra) {
    const [, code, t, , w] = extra;
    return [
      t === 'staccionata' ? 'Legno' : code === '0502' ? 'Rete' : code === '0503' ? 'Siepe' : 'Pietre',
      w,
    ];
  }
  if (o.id.startsWith('PT-')) return ['Ferro', 0.038];
  const index = parseInt(o.id.slice(1), 10);
  const t =
    o.id[0] === 'M'
      ? rilievo.tipi[index]
      : o.id[0] === 'G'
        ? giardini[index - 1]
        : o.id[0] === 'C'
          ? 'cimitero'
          : o.id[0] === 'S'
            ? 'rete'
            : 'pietra';
  return materiali[t] ?? materiali.pietra;
}
// Coordinate in metri. La griglia indicizza le sagome, non decide il contatto.
// La posizione finale si misura sul bordo effettivo, incluse le estremità tonde.
export class Contorni {
  constructor(alt, crea = true, tetti = null) {
    this.alt = alt;
    this.celle = new Map();
    this.immobili = new Map();
    this.elenco = [];
    this.automobili = [];
    if (crea) this.luco();
    if (tetti) this.gronde(tetti);
  }
  gronde(tetti) {
    // La quota massima catastale può appartenere a un altro corpo di
    // fabbrica. Accetta una gronda solo dove la superficie in cotto è
    // continua e la retta campionata descrive tutta la facciata.
    let tot = 0;
    for (const o of this.elenco) {
      if (o.kind !== 'facciata' || o.w < 0.86) continue;
      const quota = (u) => tetti.tile(o.x + u * o.m, o.z - u * o.n);
      const t = o.hw - 0.12;
      const a = quota(-t),
        b = quota(t),
        h = (a + b) * 0.5;
      if (!Number.isFinite(h) || h < o.y + 1.97 || h > o.y + o.h + 0.26 || abs(a - b) > 1.88) continue;
      const p = (b - a) / (2 * t);
      let ok = true;
      for (let u = -t + 0.47; u < t; u += 0.47)
        if (!(abs(quota(u) - h - p * u) < 0.092)) {
          ok = false;
          break;
        }
      if (!ok) continue;
      const base = min(o.y, o.y - abs(o.pendenza - p) * o.hw);
      o.y = base;
      o.pendenza = p;
      o.h = h - base;
      tot++;
    }
    this.grondeMisurate = tot;
  }
  aggiungi(o) {
    const l = hypot(o.n || 0, o.m ?? 1) || 1;
    o.n = (o.n || 0) / l;
    o.m = (o.m ?? 1) / l;
    o.hw = o.w / 2;
    o.hd = o.d / 2;
    o.radius = hypot(o.hw, o.hd);
    o.y ??= this.alt(o.x, o.z);
    o.layer ??= 0;
    o.solid = true;
    this.elenco.push(o);
    registra(
      this.celle,
      o,
      o.x,
      o.z,
      abs(o.m) * o.hw + abs(o.n) * o.hd + 0.56,
      abs(o.n) * o.hw + abs(o.m) * o.hd + 0.56,
    );
    return o;
  }
  linea(ax, az, bx, bz, d, h, extra) {
    const l = hypot(bx - ax, bz - az);
    if (l < 0.015) return;
    const ya = this.alt(ax, az),
      yb = this.alt(bx, bz);
    this.aggiungi({
      x: (ax + bx) / 2,
      z: (az + bz) / 2,
      y: (ya + yb) / 2,
      w: l,
      n: (az - bz) / l,
      m: (bx - ax) / l,
      d,
      h,
      pendenza: (yb - ya) / l,
      ...extra,
    });
  }
  casa(o) {
    const xs = o.p.map((v) => v[0]),
      zs = o.p.map((v) => v[1]),
      xmin = min(...xs),
      xmax = max(...xs),
      zmin = min(...zs),
      zmax = max(...zs);
    registra(this.immobili, o, (xmax + xmin) / 2, (zmax + zmin) / 2, (xmax - xmin) / 2, (zmax - zmin) / 2);
    for (let i = 1; i < o.p.length; i++) {
      const a = o.p[i - 1],
        b = o.p[i];
      this.linea(...a, ...b, 0.036, o.h, {
        id: o.id,
        kind: 'facciata',
        material: 'Muratura',
        edificio: true,
      });
    }
  }
  // Via Traversi. Il catasto include le logge sotto gronda. Sezione del
  // modello dedicato di Blender (gruppo Villa) alle altezze 0,50 / 1,25 / 2,30.
  villa(o) {
    const c = 0.770376,
      s = 0.63759;
    const pos = (u, v) => [8.9 - u * c - v * s, 0.72 - u * s + v * c];
    const box = (a, b, A, B, y, H, kind, material = 'Muratura') => {
      const [x, z] = pos((a + A) / 2, (b + B) / 2);
      this.aggiungi({ x, y, z, w: A - a, d: B - b, h: H - y, m: c, n: -s, id: o.id, material, kind });
    };
    const p = [
      [0.916, 0],
      [15.58, 0],
      [15.58, 1.51],
      [20.25, 1.51],
      [20.25, 9.91],
      [15.58, 9.91],
      [15.58, 9.72],
      [3.83, 9.72],
      [3.83, 10.64],
      [0.916, 10.64],
      [0.916, 0],
    ];
    this.casa({ ...o, p: p.map((a) => pos(...a)) });
    for (const [a, b, A, B] of [
      [0, 0, 0.92, 10.64],
      [15.56, 0, 20.25, 1.52],
      [3.83, 9.71, 15.58, 12.79],
      [15.58, 9.9, 20.25, 10.53],
    ]) {
      box(a, b, A, B, -0.65, 0.322, 'pedana', 'Pietra');
    }
    box(3.76, 9.64, 3.926, 12.8, 0.12, 3.08, 'muro');
    box(15.42, 9.79, 15.61, 12.8, 0.12, 3.08, 'muro');
    box(3.83, 12.69, 15.54, 12.81, 0.23, 1.357, 'recinto', 'Ferro');
    for (const [u, v] of [
      [0.023, 0.029],
      [0.023, 5.32],
      [0.023, 10.51],
      [20.19, 0.09],
    ]) {
      box(u - 0.123, v - 0.123, u + 0.123, v + 0.123, -0.52, 3.31, 'palo');
    }
  }
  luco() {
    for (const o of geo.buildings)
      if (o.id === '104174') this.villa(o);
      else this.casa(o);
    const assi = new Map(dati.assi.map((d) => [d[0], d]));
    for (const o of [...geo.walls, ...paretiVicolo.filter((v) => !geo.walls.some((o) => o.id === v.id))]) {
      const extra = assi.get(o.id),
        [material, w] = muro(o, extra);
      const p = extra?.[6] || o.p,
        h = extra?.[3] || o.h;
      for (let i = 1; i < p.length; i++) {
        const a = p[i - 1],
          b = p[i],
          x = b[0] - a[0],
          z = b[1] - a[1],
          l = hypot(x, z);
        const n = ceil(l / 2.35);
        for (let j = 0; j < n; j++) {
          const t = j / n,
            u = (j + 1) / n;
          this.linea(a[0] + x * t, a[1] + z * t, a[0] + x * u, a[1] + z * u, w, h, {
            id: o.id,
            kind: material === 'Rete' || material === 'Ferro' || material === 'Legno' ? 'recinto' : 'muro',
            material,
            cede: !!extra && (extra[1] === '0502' || extra[2] === 'staccionata'),
          });
        }
      }
    }
    for (const [ax, az, bx, bz, y, top, glass] of rilievo.vetrine)
      this.linea(ax, az, bx, bz, 0.052, top - y, {
        y,
        pendenza: 0,
        kind: 'infisso',
        material: glass ? 'Vetro' : 'Legno',
        edificio: true,
      });
    for (const [id, x, z, t, w, h] of dati.punti)
      this.aggiungi({ id, x, z, w, d: w, h, kind: 'palo', material: 'Ferro' });
    for (const { id, x, z } of fermate)
      this.aggiungi({ id, x, z, w: 0.083, d: 0.083, h: 2.4, kind: 'palo', material: 'Ferro' });
    for (const { x, z, id, h } of filari)
      this.aggiungi({
        x,
        z,
        id,
        w: 0.204,
        d: 0.204,
        h: Math.min(3.85, h * 0.807),
        kind: 'tronco',
        material: 'Legno',
      });
    for (const p of geo.props) {
      const t = p.type;
      if (t === 'Albero DBT' || t === 'Cestini' || t === 'Dissuasori') {
        const albero = t === 'Albero DBT',
          w = albero ? 0.216 : t === 'Cestini' ? 0.42 : 0.118;
        this.aggiungi({
          id: p.id,
          x: p.x,
          z: p.z,
          w,
          d: w,
          h: albero ? 3.8 : t === 'Cestini' ? 0.9 : 0.668,
          kind: albero ? 'tronco' : t === 'Cestini' ? 'cestino' : 'paletto',
          material: albero ? 'Legno' : 'Metallo',
        });
      }
    }
    for (const [x, z, n, m, w, d, h, t, length] of rilievo.auto) {
      const carro = { x, z, w: w * 0.903, d, h: h * 0.587, n, m, kind: 'cofano', material: 'Metallo' };
      this.aggiungi(carro);
      this.aggiungi({
        x: x + n * t,
        z: z + m * t,
        y: carro.y,
        w: w * 0.824,
        d: min(length + 0.084, d - 0.21),
        n,
        m,
        h,
        kind: 'car',
        material: 'Metallo',
        parent: carro,
      });
      this.automobili.push(carro);
    }
  }
  zona(x, z) {
    return this.celle.get(chiave(x, z)) || vuoto;
  }
  vicini(x, z, r, out = new Set()) {
    for (let i = floor((x - r) / cell); i <= floor((x + r) / cell); i++)
      for (let j = floor((z - r) / cell); j <= floor((z + r) / cell); j++) {
        const row = this.celle.get(i * 2048 + j);
        if (row)
          for (const o of row) if ((o.x - x) ** 2 + (o.z - z) ** 2 <= (o.radius + r) ** 2) out.add(o);
      }
    return out;
  }
  edificio(x, z) {
    const row = this.immobili.get(chiave(x, z));
    if (row) for (const o of row) if (interno(o.p, x, z)) return o;
  }
  occupato(x, z, r = RAGGIO, escludi = null) {
    if (fuori(x, z, r)) return true;
    const accesso = passaggio(x, z);
    if (accesso !== undefined) return accesso;
    const row = this.zona(x, z);
    for (let i = 0; i < row.length; i++) {
      const o = row[i];
      if (
        o.h > 0.3 &&
        profilo(o, x, z, r) &&
        !(escludi && escludi(o, x, z)) &&
        !(o.kind === 'pedana' && quota(o, x, z) <= this.alt(x, z) + 0.3)
      )
        return true;
    }
    const b = this.edificio(x, z);
    return !!b && !(escludi && escludi(b, x, z));
  }
}
