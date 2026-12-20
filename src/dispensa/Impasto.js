// Coordinate locali in millimetri. +Z verso l'operatore, +Y in alto.
// Lo stesso profilo viene campionato separatamente per primo piano, compagno e bottino.
const { PI, min, max, sin, cos, sqrt, round, hypot, abs } = Math;
export const TAU = 2 * PI;
export const M = {
  smalto: 0,
  inox: 1,
  ottone: 2,
  gomma: 3,
  crosta: 4,
  carne: 5,
  formaggio: 6,
  vetro: 7,
  liquido: 8,
  legno: 9,
  carta: 10,
  crema: 11,
  foglia: 12,
  tessuto: 13,
  luce: 14,
  etichetta: 15,
  rosso: 16,
  avorio: 17,
  frutta: 18,
  ceramica: 19,
  pasta: 20,
  pelle: 21,
  mollica: 22,
  salume: 23,
  porcellana: 24,
  pruina: 25,
  cristallo: 26,
  mosto: 27,
  alluminio: 28,
  sughero: 29,
  olio: 30,
  etichettaOro: 31,
  uva: 32,
  farina: 33,
  pomodoro: 34,
  fiordilatte: 35,
  spezia: 36,
};
export const CREMA = 0xefdfba,
  ROSSO = 0x9d2524,
  ACCIAIO = 0xb9b8af,
  ORO = 0xd29a4b,
  SCURO = 0x44342b,
  LEGNO = 0x9d582f;
const coseno = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
function matrice(m, [x, y, z], [a = 0, b = 0, c = 0]) {
  const i = cos(a),
    j = sin(a),
    k = cos(b),
    l = sin(b),
    u = cos(c),
    v = sin(c);
  const n = [
    k * u,
    -k * v,
    l,
    x,
    j * l * u + i * v,
    i * u - j * l * v,
    -j * k,
    y,
    j * v - i * l * u,
    i * l * v + j * u,
    i * k,
    z,
  ];
  return n.map((_, t) => {
    const row = t & ~3,
      col = t % 4;
    return (
      m[row] * n[col] + m[row + 1] * n[col + 4] + m[row + 2] * n[col + 8] + (col === 3 ? m[row + 3] : 0)
    );
  });
}
import distanziali from '../../assets/distanziali.json' with { type: 'json' };
import appoggi from '../../assets/appoggi.json' with { type: 'json' };
import { rifinisci } from './Cuciture.js';
class Insieme {
  constructor() {
    this.p = [];
    this.col = [];
    this.uv = [];
    this.idx = [];
  }
  finisci() {
    const { p, col, idx, uv } = this;
    if (!p.length) return null;
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity],
      N = new Float32Array(p.length);
    for (let i = 0; i < p.length; i++) {
      const a = i % 3;
      b[a] = min(b[a], p[i]);
      b[a + 3] = max(b[a + 3], p[i]);
    }
    if (!b.every((x) => Number.isFinite(x) && abs(x) <= 1600))
      throw new RangeError('Dimensioni di stampo fuori scala (mm) ' + b.join(', '));
    const pivot = this.fulcro ?? [0, 1, 2].map((i) => (b[i] + b[i + 3]) * 0.5);
    for (let k = 0; k < idx.length; k += 3) {
      const a = 3 * idx[k],
        d = 3 * idx[k + 1],
        e = 3 * idx[k + 2];
      const ax = p[d] - p[a],
        ay = p[d + 1] - p[a + 1],
        az = p[d + 2] - p[a + 2];
      const bx = p[e] - p[a],
        by = p[e + 1] - p[a + 1],
        bz = p[e + 2] - p[a + 2];
      const x = ay * bz - az * by,
        y = az * bx - ax * bz,
        z = ax * by - ay * bx;
      // Peso proporzionale alla radice dell'area, per non far prevalere
      // i piccoli triangoli dei raccordi sui fianchi e le facce piane.
      const f = 1 / sqrt(sqrt(max(1e-20, x * x + y * y + z * z)));
      for (let j = k; j < k + 3; j++) {
        const t = 3 * idx[j];
        N[t] += x * f;
        N[t + 1] += y * f;
        N[t + 2] += z * f;
      }
    }
    const n = new Int8Array(p.length),
      pos = new Float32Array(p.length);
    for (let j = 0; j < N.length; j += 3) {
      const k = 127 / sqrt(max(1e-20, N[j] ** 2 + N[j + 1] ** 2 + N[j + 2] ** 2));
      for (let i = 0; i < 3; i++) {
        n[j + i] = round(N[j + i] * k);
        pos[j + i] = p[j + i] - pivot[i];
      }
    }
    const fine = rifinisci(this, pos, n);
    return {
      pivot,
      ...fine,
      col: new Uint8Array(col),
      uv: new Uint16Array(uv),
      ...(this.dosi ? { dosi: this.dosi } : {}),
      ...(this.trasparente ? { trasparente: true, padre: this.padre } : {}),
      idx: fine.pos.length > 65535 * 3 ? new Uint32Array(idx) : new Uint16Array(idx),
    };
  }
}
export class Impasto {
  constructor(w, level) {
    this.w = w;
    this.uso = level;
    this.hero = level === 3;
    this.lod = [0, 1, 2, 0, 2, 2, 1][level] ?? 2;
    this.hi = this.lod === 0;
    this.mid = this.lod <= 1;
    this.tasso = [0.902, 0.438, 0.195, 1.34, 0.321, 0.138, 0.56][level] ?? 0.255;
    this.seed = 2372 + w.number * 13;
    this.m = coseno;
    this.part = 0;
    this.parts = Array.from({ length: 4 }, () => new Insieme());
    this.end = -345;
    this.grip = -184;
  }
  rnd() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  n(n, floor = 4) {
    return max(floor, round(n * this.tasso * (this.uso === 0 && n >= 28 ? 0.91 : 1)));
  }
  locale(p, rot, fn) {
    const m = this.m;
    this.m = matrice(m, p, rot);
    fn(this);
    this.m = m;
  }
  gruppo(i, fn) {
    const p = this.part;
    while (this.parts.length <= i) this.parts.push(new Insieme());
    this.part = i;
    fn(this);
    this.part = p;
  }
  v(x, y, z, c, s, u = 0, v = 0) {
    const { p, col, uv } = this.parts[this.part],
      m = this.m;
    const j = p.length / 3;
    p.push(
      x * m[0] + y * m[1] + z * m[2] + m[3],
      x * m[4] + y * m[5] + z * m[6] + m[7],
      x * m[8] + y * m[9] + z * m[10] + m[11],
    );
    col.push((c >> 16) & 255, (c >> 8) & 255, c & 255, s);
    uv.push(round(u * 43690), round(v * 65535));
    return j;
  }
  fasce(a, b, n, loop = true) {
    const idx = this.parts[this.part].idx;
    for (let i = 0; i < n; i++) {
      const j = loop ? (i + 1) % n : i + 1;
      if (a.length === 1) idx.push(a[0], b[j], b[i]);
      else if (b.length === 1) idx.push(a[i], a[j], b[0]);
      else idx.push(a[i], a[j], b[j], a[i], b[j], b[i]);
    }
  }
  // Dal profilo assiale a un solido di rotazione. I raggi possono essere
  // ellittici o dipendere dall'angolo per rappresentare torsioni e nervature.
  giro([x, y, z], P, col, s = 0, axis = 'z', sides = 32, shape) {
    const n = this.n(sides, 5);
    let last, first;
    const fine = P[P.length - 1];
    const chiuso =
      P[0][1] &&
      !shape &&
      P[0].length === fine.length &&
      P[0].every((v, i) => Math.abs(v - fine[i]) < 1e-7);
    for (let j = 0; j < P.length; j++) {
      if (chiuso && j === P.length - 1) {
        this.fasce(last, first, n);
        break;
      }
      // Le sezioni hanno da due a cinque coordinate. Leggi direttamente
      // quelle presenti, senza creare un iteratore per ogni anello su iOS.
      const sez = P[j],
        d = sez[0],
        r = sez[1],
        l = sez[2] === undefined ? r : sez[2],
        cc = sez[3] === undefined ? col : sez[3],
        ss = sez[4] === undefined ? s : sez[4],
        row = [];
      for (let i = 0; i < (r || l ? n : 1); i++) {
        const a = (i * TAU) / n,
          t = shape ? shape(a, d, j, r) : 1;
        const u = r * cos(a) * t,
          v = l * sin(a) * t;
        row.push(
          axis === 'y'
            ? this.v(x + u, y + d, z - v, cc, ss)
            : axis === 'x'
              ? this.v(x + d, y + v, z - u, cc, ss)
              : this.v(x + u, y + v, z + d, cc, ss),
        );
      }
      first ??= row;
      if (last) this.fasce(last, row, n);
      last = row;
    }
  }
  cilindro(p, r, h, c, s = 0, axis = 'z', n = 28, b = 0) {
    if (this.lod === 2 && r < (this.uso === 5 ? 4.9 : 2.38) && h < 16) return;
    const d = h / 2,
      l = min(b, r * 0.41, d * 0.89);
    const P =
      this.hi && l > 0
        ? [
            [-d, 0],
            [-d, r - l],
            [-d + l * 0.28, r - l * 0.29],
            [-d + l, r],
            [d - l, r],
            [d - l * 0.28, r - l * 0.29],
            [d, r - l],
            [d, 0],
          ]
        : [
            [-d, 0],
            [-d, r],
            [-d + min(0.3, d * 0.13), r],
            [d - min(0.3, d * 0.13), r],
            [d, r],
            [d, 0],
          ];
    if ((!this.hi && (n < 24 || this.lod === 2)) || (!this.hero && !l && h < 3)) {
      P.splice(2, 2);
    }
    this.giro(p, P, c, s, axis, n);
  }
  oliva(p, [a, b, d], c, s = 0, n = 20, forma) {
    if (this.lod === 2 && max(a, b, d) < (this.uso === 5 ? 6.5 : 3.5)) return;
    const m = this.n(round(n * 0.55), 3),
      P = [[-d, 0]];
    for (let j = 1; j < m; j++) {
      const t = (j * PI) / m;
      P.push([-d * cos(t), a * sin(t), b * sin(t)]);
    }
    P.push([d, 0]);
    this.giro(p, P, c, s, 'z', n, forma);
  }
  anello(p, r, t, c, s = 0, axis = 'z', n = 30, m = 8) {
    if ((this.uso === 5 && t < 2.95 && r <= 50) || (this.uso === 2 && t < 1.78 && r < 23)) return;
    const P = [],
      k = this.n(m - (this.hi && m >= 6 ? 1 : 0), 3);
    for (let j = 0; j <= k; j++) {
      const a = (TAU * j) / k;
      P.push([t * sin(a), r + t * cos(a)]);
    }
    this.giro(p, P, c, s, axis, n);
  }
  tubo(p, ro, ri, l, c, s = 0, axis = 'z', n = 32) {
    const h = l * 0.5,
      e = min(0.96, l * 0.1, (ro - ri) * 0.35);
    this.giro(
      p,
      this.hi
        ? [
            [-h, ri + e],
            [-h, ro - e],
            [-h + e, ro],
            [h - e, ro],
            [h, ro - e],
            [h, ri + e],
            [h - e, ri],
            [-h + e, ri],
            [-h, ri + e],
          ]
        : [
            [-h, ri],
            [-h, ro],
            [h, ro],
            [h, ri],
            [-h, ri],
          ],
      c,
      s,
      axis,
      n,
    );
  }
  // Scatola a raccordi continui. Gli otto spigoli hanno vertici di tangenza.
  scatola([x, y, z], [l, h, d], c, s = 0, b = 2) {
    const r = min(l * 0.44, h * 0.44, d * 0.44, max(b, 0.08)),
      n = this.hi
        ? this.hero
          ? r > 4
            ? 6
            : 3
          : r > 4
            ? 3
            : r > 1
              ? 2
              : 1
        : this.mid && r >= 1.61
          ? 1
          : 0;
    const e = n ? min(r, d * 0.16) : 0.03,
      px = l * 0.5,
      py = h * 0.5,
      pz = d * 0.5;
    const prof = n
      ? [
          [-pz, 0.04],
          [-pz + 0.27 * e, 0.72],
          [-pz + e, 1],
          [pz - e, 1],
          [pz - 0.27 * e, 0.72],
          [pz, 0.04],
        ]
      : [
          [-pz, 0],
          [pz, 0],
        ];
    if (n && !this.hi) {
      prof.splice(4, 1);
      prof.splice(1, 1);
    }
    let last, first;
    for (const [k, q] of prof) {
      const row = [];
      for (let j = 0; j < 4; j++) {
        const ox = (j === 0 || j === 3 ? 1 : -1) * (px - (n ? r : 0)),
          oy = (j < 2 ? 1 : -1) * (py - (n ? r : 0));
        for (let t = 0; t <= n; t++) {
          const a = PI * 0.5 * (j + t / (n || 1));
          row.push(this.v(x + ox + r * q * cos(a), y + oy + r * q * sin(a), z + k, c, s));
        }
      }
      first ??= row;
      if (last) this.fasce(last, row, row.length);
      last = row;
    }
    this.fasce([this.v(x, y, z - pz, c, s)], first, first.length);
    this.fasce(last, [this.v(x, y, z + pz, c, s)], last.length);
  }

  // Un riferimento trasportato lungo la curva evita capovolgimenti sulle eliche.
  corda(path, r, c, s = 0, sides = 9) {
    if (this.uso === 5 && r <= 2.17 && path.length < 14 && !path[0][3]) return;
    const n = this.n(sides, 3);
    const end = path[path.length - 1],
      loop = path.length > 3 && path[0].slice(0, 3).every((v, i) => abs(v - end[i]) < 1e-5);
    const count = path.length - Number(loop),
      segmenti = [],
      assi = [],
      sezione = [];
    for (let j = 1; j < path.length; j++) {
      const u = path[j - 1],
        v = path[j],
        x = v[0] - u[0],
        y = v[1] - u[1],
        z = v[2] - u[2],
        l = hypot(x, y, z) || 1;
      segmenti.push([x / l, y / l, z / l, l]);
    }
    // Tangenti bisettrici indipendenti dalla lunghezza dei due tratti.
    // La proiezione di una sezione sul tratto vale R sin(angolo / 2).
    for (let j = 0; j < count; j++) {
      const u = segmenti[j === 0 && loop ? count - 1 : max(j - 1, 0)],
        v = segmenti[min(j, segmenti.length - 1)];
      let dx = u[0] + v[0],
        dy = u[1] + v[1],
        dz = u[2] + v[2];
      const w = hypot(dx, dy, dz);
      if (w < 1e-6) {
        dx = v[0];
        dy = v[1];
        dz = v[2];
      } else {
        dx /= w;
        dy /= w;
        dz /= w;
      }
      assi.push([dx, dy, dz, sqrt(max(0, 1 - w * w * 0.25))]);
      sezione.push(path[j][3] ?? r);
    }
    for (let j = 0; j < segmenti.length; j++) {
      const k = (j + 1) % count;
      const estensione = assi[j][3] * sezione[j] + assi[k][3] * sezione[k],
        margine = segmenti[j][3] * 0.93;
      if (estensione > margine) {
        const scala = margine / estensione;
        sezione[j] *= scala;
        sezione[k] *= scala;
      }
    }
    let first,
      a = 0,
      b = 1,
      d = 0,
      last;
    for (let j = 0; j < count; j++) {
      const [x, y, z] = path[j],
        R = sezione[j],
        [dx, dy, dz] = assi[j];
      if (j) {
        // Trasporto parallelo discreto. Evita l'inversione del binormale
        // che si ottiene proiettando direttamente il riferimento precedente.
        const [u, v, w] = assi[j - 1];
        const scala = (a * dx + b * dy + d * dz) / max(1e-8, 1 + u * dx + v * dy + w * dz);
        a -= scala * (u + dx);
        b -= scala * (v + dy);
        d -= scala * (w + dz);
      }
      const dot = a * dx + b * dy + d * dz;
      a -= dot * dx;
      b -= dot * dy;
      d -= dot * dz;
      if (a * a + b * b + d * d < 0.00001) {
        a = -dy;
        b = dx;
        d = 0;
        if (!a && !b) a = 1;
      }
      const k = hypot(a, b, d);
      a /= k;
      b /= k;
      d /= k;
      const rx = dy * d - dz * b,
        ry = dz * a - dx * d,
        rz = dx * b - dy * a;
      const row = [];
      for (let i = 0; i < n; i++) {
        const t = (TAU * i) / n,
          h = R * cos(t),
          w = R * sin(t);
        row.push(this.v(x + h * a + w * rx, y + h * b + w * ry, z + h * d + w * rz, c, s));
      }
      first ??= row;
      if (last || !loop) this.fasce(last || [this.v(x, y, z, c, s)], row, n);
      last = row;
      if (!loop && j === count - 1) this.fasce(last, [this.v(x, y, z, c, s)], n);
    }
    if (loop) {
      // Riduci la torsione della cucitura sull'intero anello, anche quando
      // in prospettiva un vertice è vicino al lato opposto della sezione.
      const p = this.parts[this.part].p;
      let migliore = Infinity,
        shift = 0;
      for (let k = 0; k < n; k++) {
        let errore = 0;
        for (let i = 0; i < n; i++)
          for (let j = 0; j < 3; j++) errore += (p[3 * first[(i + k) % n] + j] - p[3 * last[i] + j]) ** 2;
        if (errore < migliore) {
          migliore = errore;
          shift = k;
        }
      }
      this.fasce(last, first.slice(shift).concat(first.slice(0, shift)), n);
    }
  }
  arco(f, r, c, s = 0, n = 24, sides = 9, minimo = 3) {
    const k = this.n(n, minimo);
    this.corda(
      Array.from({ length: k + 1 }, (_, i) => f(i / k)),
      r,
      c,
      s,
      sides,
    );
  }
  // Terza pagina dell'atlante della Compagnia. Riquadri in pixel, origine in alto.
  timbro(p, w, h, rot = [], sezione = 0) {
    // Il terminale, la scheda di voto, la foto e il tessuto a quadretti
    // sono superfici dell'oggetto. Le altre incisioni misurano meno di 3 cm.
    const aGrandezzaNaturale =
      (sezione === 0 && ['meganavi', 'sondaggio', 'foto', 'usucapione'].includes(this.w.key)) ||
      (sezione === 2 && this.w.key === 'proloco');
    if (!aGrandezzaNaturale) {
      const fattore = min(1, 29 / w, 17 / h);
      w *= fattore;
      h *= fattore;
    }
    const [x, y, l, a] = Array.isArray(sezione)
      ? sezione
      : [
          [0, 0, 1024, 576],
          [0, 576, 1024, 224],
          [0, 800, 1024, 224],
        ][sezione];
    this.locale(p, rot, () => {
      const r = [[], []];
      for (let j = 0; j <= 1; j++)
        for (let i = 0; i <= 1; i++)
          r[j].push(
            this.v(
              (i - 0.5) * w,
              (j - 0.5) * h,
              0,
              CREMA,
              M.etichetta,
              1 + (x + 4 + i * (l - 8)) / 2048,
              1 - (y + 4 + (1 - j) * (a - 8)) / 1024,
            ),
          );
      this.fasce(r[0], r[1], 1, false);
    });
  }
  // Campanaccio in ottone sospeso allo spago.
  campana(p, rot = [0, 0, -0.1], size = 64) {
    if (!this.mid) return;
    const r = min(13, size * 0.18);
    this.locale(p, rot, () => {
      const y = 0.34 * size;
      this.corda(
        [
          [0, y, 0],
          [1, r, 1],
          [0, 0, 0],
        ],
        1.7,
        CREMA,
        M.tessuto,
        6,
      );
      this.giro(
        [0, 0, 0],
        [
          [r * 0.23, 0],
          [r * 0.23, r * 0.36],
          [-r * 0.65, r * 0.72],
          [-r, r * 0.86],
          [-r, r],
          [-r * 0.8, r * 0.96],
          [0, 0.66 * r],
          [0.52 * r, 0.52 * r],
          [0.64 * r, 0],
        ],
        ORO,
        M.ottone,
        'y',
        15,
      );
      this.cilindro([0, -r * 0.36, 0], r * 0.096, r * 1.31, 0x674026, M.ottone, 'y', 8);
      this.oliva([0, -r, 0], [r * 0.36, r * 0.41, r * 0.36], ROSSO, M.rosso, 9);
    });
  }
  finisci() {
    const parts = this.parts.map((b, i) => (i === 3 && [2, 5, 6].includes(this.uso) ? null : b.finisci()));
    const id = this.w.id * 8 + this.uso;
    for (const elenco of [appoggi[id], distanziali[id]])
      if (elenco && !this.grezzo)
        for (const [i, n, x, y, z, ...coppie] of elenco) {
          const b = parts[i];
          if (!b || b.pos.length !== 3 * n) continue;
          // Lo spostamento è rigido in mm e riguarda solo gli intervalli di
          // vertici solidali. Il pivot dell'animazione rimane invariato.
          for (let j = 0; j < coppie.length; j += 2)
            for (let k = coppie[j] * 3; k < coppie[j + 1] * 3; k += 3) {
              b.pos[k] += x;
              b.pos[k + 1] += y;
              b.pos[k + 2] += z;
            }
        }
    return {
      end: this.end,
      grip: this.grip,
      inserti: this.inserzioni || 0,
      parts,
    };
  }
}
