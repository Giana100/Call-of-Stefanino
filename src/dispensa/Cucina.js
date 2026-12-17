import { M, ACCIAIO, ORO, CREMA, ROSSO, LEGNO, SCURO, TAU } from './Impasto.js';
const { sin, cos, PI, max, min, sqrt } = Math;
// Piatto, involucro e contrassegno sul fianco rivolto alla mano di appoggio.
export function fascia(g, p, R, length, ang = -0.34) {
  g.locale(p, [0, 0, ang], () => {
    g.tubo([0, 0, 0], R, R * 0.953, length, CREMA, M.avorio, 'z', 48);
    const r = R + 1.2;
    for (const side of [-1, 1]) {
      if (side < 0 || g.mid)
        g.stampa(
          [r * side, 0, 0],
          length * 0.947,
          min(r * 2.64, length * 0.844),
          [0, side * PI * 0.5, 0],
          side > 0,
          -r,
        );
      if (g.mid) g.anello([0, 0, side * (length * 0.5 - 1.77)], R, 1.7, ROSSO, M.rosso, 'z', 42, 6);
      if (g.hi) g.anello([0, 0, side * (length * 0.5 - 5.87)], R, 0.91, ORO, M.ottone, 'z', 49, 6);
    }
  });
}
export function bollo(g, [x, y, z], r, c = ROSSO, s = M.rosso) {
  g.cilindro([x, y, z], r, 3.4, c, s, 'z', 32, 1);
  if (g.mid) g.anello([x, y, z + 1.5], r * 0.89, 1.42, ORO, M.ottone, 'z', 36, 7);
  g.stampa([x, y, z + 1.89], r * 1.55, r * 1.18);
}
export function marchio(g, p, w = 89, rot = [0, 0, 0]) {
  g.locale(p, rot, () => {
    g.scatola([0, 0, 0], [w + 3, w * 0.249 + 4, 2.3], ORO, M.ottone, 1.25);
    g.stampa([0, 0, 1.38], w, w * 0.248, [], false, 0, true);
  });
}
export function manico(g, base = [0, -145, 18], h = 133, r = 22, col = LEGNO, stile = M.legno, a = -0.18) {
  g.locale(base, [a, 0, 0], () => {
    const d = h * 0.5;
    g.giro(
      [0, 0, 0],
      [
        [-d - 6, 0],
        [-d - 5, r * 0.71],
        [-d, r * 1.12],
        [-d + 6, r * 1.12],
        [-d + 12, r * 0.95],
        [0, r * 0.916],
        [d - 12, r],
        [d - 9, r * 1.14],
        [d, r * 1.14],
        [d, 0],
      ],
      col,
      stile,
      'y',
      24,
    );
    g.cilindro([0, d + 8, 0], r * 0.83, 27, 0x81673e, M.ottone, 'y', 21, 2);
    for (const sign of [-1, 1]) {
      g.cilindro([0, (d - 6) * sign, 0], 1.16 * r, 8, ORO, M.ottone, 'y', 24, 1);
      if (g.hi)
        for (let i = 0; i < 3; i++)
          g.anello([0, sign * (d - 17 - i * 5), 0], r, 1.06, SCURO, M.pelle, 'y', 24, 6);
    }
  });
}
export function presa(g, z = -190, y = -125, len = 125, r = 22) {
  g.grip = z;
  g.cilindro([0, y, z], r, len, LEGNO, M.legno, 'z', 26, 4);
  for (const j of [-1, 1]) {
    const x = z + j * (len * 0.5 - 8);
    g.cilindro([0, y, x], r + 2.3, 12, ORO, M.ottone, 'z', 22, 1.24);
    g.scatola([0, y + 25, x], [25, 48, 13], ACCIAIO, M.inox, 3);
  }
  if (g.hi)
    for (let j = -5; j <= 5; j++)
      g.anello([0, y, z + j * len * 0.06], r, 1.3, 0x6d3c22, M.legno, 'z', 24, 5);
}
// Barattolo di latta con cordoni, coperchio incassato, linguetta e fascia di carta.
export function latta(g, [x, y, z], r, h, c = ACCIAIO, label = true, aperto = false) {
  g.locale([x, y, z], [], () => {
    const d = h * 0.5,
      inner = aperto ? 0.12 * h : d;
    g.giro(
      [0, 0, 0],
      [
        [-d, 0],
        [-d, r * 0.94],
        [-d + 4, r],
        [d - 4, r],
        [d, r * 0.986],
        [d, r * 0.927],
        [inner - 2, r * 0.91],
        [inner - 2, 0],
      ],
      c,
      M.inox,
      'y',
      44,
    );
    for (const j of [-1, 1]) {
      g.anello([0, j * (d - 2.1), 0], r, 2.5, c, M.inox, 'y', 40, 7);
      if (g.hi)
        for (let i = 0; i < 3; i++)
          g.anello([0, j * (d - 9 - i * 4.82), 0], r, 1.44, c, M.inox, 'y', 44, 6);
    }
    if (!aperto && g.mid) {
      g.anello([0, d - 0.7, 0], r * 0.74, 1.32, 0x64655e, M.inox, 'y', 36, 7);
      g.gruppo(2, () => {
        g.anello([0, d + 1, 5], r * 0.213, 3.62, ORO, M.ottone, 'y', 19, 6);
        g.cilindro([0, d + 1, -7], 5.7, 6.4, ACCIAIO, M.inox, 'y', 14);
      });
    }
    if (label) {
      const l = min(r * 2.55, h * 1.21),
        h0 = min(l * 0.87, h - 21);
      g.cilindro([0, 0, 0], r + 1, h0 + 3, CREMA, M.avorio, 'y', 44);
      g.stampa([0, 0, r + 2.25], l, h0, [], false, r + 2.25);
      if (g.mid) g.stampa([0, 0, -r - 2.25], l, h0, [0, PI, 0], true, r + 2.25);
    }
  });
}
export function pacco(g, p, [a, b, c], tipo = 0) {
  g.locale(p, [], () => {
    const w = a / 2,
      h = b / 2,
      d = c / 2;
    if (tipo === 1) {
      g.giro(
        [0, 0, 0],
        [
          [-h, 0],
          [-h, w * 0.91, d * 0.82],
          [-h + 11, w, d],
          [0, w * 1.03, d * 1.07],
          [h - 27, w, d],
          [h - 6, w * 0.98, 4],
          [h, w * 0.98, 1],
          [h, 0],
        ],
        CREMA,
        M.carta,
        'y',
        24,
        (q, t) => 1 + 0.064 * sin(q * 7 + t * 0.04),
      );
    } else {
      g.scatola([0, 0, 0], [a, b, c], CREMA, M.carta, 2);
      if (tipo === 2)
        g.giro(
          [0, h, 0],
          [
            [0, w * 1.24, d * 1.23],
            [22, w, 3],
            [23, 0],
          ],
          ROSSO,
          M.rosso,
          'y',
          4,
        );
    }
    if (tipo === 1) {
      g.scatola([0, h - 3, 0], [a * 1.062, 13, 9], ROSSO, 16);
      if (g.hi)
        for (let i = 0; i < 19; i++)
          g.scatola([(i - 9) * w * 0.106, h - 3, 0], [1.26, 10, 11], 0xe5b984, M.carta, 0.2);
    }
    for (const a0 of [-1, 1]) {
      const c = tipo === 1 ? d * 1.163 : d + 1;
      if (a0 > 0 || g.mid)
        g.stampa(
          [0, tipo === 1 ? -7 : 0, a0 * c],
          a * 0.972,
          min(b * 0.725, a * 0.92),
          [0, a0 > 0 ? 0 : PI, 0],
          a0 < 0,
          tipo === 1 ? w * 1.38 : 0,
        );
      if (tipo !== 1) {
        g.scatola([0, (h - 6) * a0, 0], [a + 1, 11, 2 * d + 1], ROSSO, 16);
        if (g.mid)
          g.stampa(
            [a0 * (w + 0.47), 0, 0],
            b * 0.76,
            min(c * 1.4, b * 0.216),
            [0, (a0 * PI) / 2, (a0 * PI) / 2],
            false,
            0,
            true,
          );
      }
    }
  });
}
export function bottiglia(g, p, l, r, c = 0x506037, label = true, stappata = false) {
  g.locale(p, [], () => {
    const a = l * 0.5;
    g.giro(
      [0, 0, 0],
      [
        [-a + 3, 0],
        [-a + 3, 0.16 * r],
        [-a, 0.21 * r],
        [-a, 0.43 * r],
        [-a + 11, 0.45 * r],
        [-a + 15, 0.36 * r],
        [-a + 0.255 * l, r * 0.415],
        [-a + 0.31 * l, r * 0.5],
        [-a + 0.355 * l, r * 0.89],
        [-a + 0.4 * l, r * 0.98],
        [a - 16, r],
        [a - 5, r * 0.995],
        [a, r * 0.907],
        [a, r * 0.79],
        [a - 3, r * 0.74],
        [a - 5, r * 0.63],
        [a - 11, r * 0.41],
        [a - 13, 0],
      ],
      c,
      M.vetro,
      'z',
      52,
    );
    for (const i of [0, 1])
      g.anello([0, 0, -a + 6 + 9 * i], r * 0.428, r * 0.043, ORO, M.ottone, 'z', 36, 6);
    if (!stappata)
      g.gruppo(2, () => {
        g.cilindro([0, 0, -a - 3], r * 0.394, 16, 0xb68b59, M.crosta);
        g.anello([0, 0, -a - 11], r * 0.346, r * 0.047, ORO, M.ottone);
      });
    if (label) fascia(g, [0, 0, l * 0.153], r + 1, min(2.48 * r, l * 0.39));
    if (g.mid) {
      for (let i = 0; i < 4; i++) g.anello([0, 0, a - 7 - i * 3.44], r - 0.7, 1.29, c, M.vetro, 'z', 44, 6);
      for (let i = 0; i < 4; i++)
        g.anello([0, 0, -a + 0.184 * l + i * 3], r * 0.414, 0.8, ORO, M.ottone, 'z', 26, 5);
    }
    g.cilindro([0, 0, a - 5], r * 0.713, 3, c, M.liquido, 'z', 31);
  });
}
export function spago(g, p, r, n = 1) {
  for (let j = 0; j < n; j++) {
    g.anello([p[0], p[1], p[2] + j * 3.29], r, 2.06, CREMA, M.tessuto, 'z', 32, 7);
    if (g.hi)
      g.arco(
        (t) => [
          (r + 1.4) * cos(TAU * t) + p[0],
          (r + 1.4) * sin(TAU * t) + p[1],
          p[2] + j * 3.29 + 0.94 * sin(t * 124),
        ],
        0.91,
        0xccac84,
        M.tessuto,
        90,
        4,
      );
  }
}
export function sigillo(g, p, rot = [], size = 52) {
  g.locale(p, rot, () => {
    g.corda(
      [
        [0, 24, -29],
        [0, 19, -5],
        [0, 0, 0],
      ],
      1.4,
      CREMA,
      M.tessuto,
    );
    g.cartellino([0, -0.34 * size, 0], [], size);
  });
}
