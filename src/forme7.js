// Collezione di proiettori di luce immaginari. I riferimenti sono quelli del rig
// di animazione. Le forme statiche confluiscono nei due batch, tinta e luce.
import * as T from 'three';

const ink = 0x12171a,
  graphite = 0x252c2f,
  rubber = 0x1a1f21,
  pewter = 0x565d5c;
const nickel = 0x888c85,
  copper = 0x976b49,
  light = 0xffffff;
const { sin, cos, PI } = Math;
const shade = (c, k) => new T.Color(c).multiplyScalar(k).getHex();
const models = [
  // In ordine di ID. Profilo anteriore, forma del visore, volume posteriore, numero segmenti
  [448, 38, 30, 4.5, 142, 7],
  [269, 32, 26, 6.0, 98, 5],
  [301, 36, 25, 3.1, 108, 4],
  [413, 42, 27, 5.8, 139, 9],
  [316, 31, 31, 2.0, 102, 8],
  [465, 38, 28, 3.4, 145, 6],
  [284, 35, 27, 4.0, 106, 8],
  [408, 33, 32, 2.6, 152, 4],
  [275, 32, 30, 2.0, 95, 6],
  [327, 37, 30, 3.2, 114, 5],
  [476, 35, 32, 2.0, 158, 12],
  [478, 34, 34, 2.0, 151, 10],
  [299, 36, 25, 5.5, 111, 7],
  [437, 42, 29, 4.2, 163, 11],
  [391, 42, 30, 3.5, 134, 9],
];

// La sezione è definita da z, semilarghezza, minimo e massimo verticali e smusso.
function section([z, r, b, t, k], x = 0) {
  k = Math.min(k, r - 0.01, (t - b) * 0.5 - 0.01);
  return [
    [x + r, b + k, z],
    [x + r, t - k, z],
    [x + r - k, t, z],
    [x - r + k, t, z],
    [x - r, t - k, z],
    [x - r, b + k, z],
    [x - r + k, b, z],
    [x + r - k, b, z],
  ];
}
// Lofts a facce piane, con normali separate per conservare le linee di luce sugli spigoli.
function hull(batch, c, slices, closed = false) {
  const pos = [],
    ix = [];
  function quad(a, b, c, d) {
    const n = pos.length / 3;
    pos.push(...a, ...b, ...c, ...d);
    ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  for (let j = 0; j < slices.length - 1 + Number(closed); j++) {
    const prev = slices[j],
      next = slices[(j + 1) % slices.length];
    for (let i = 0; i < prev.length; i++) {
      const k = (i + 1) % prev.length;
      quad(prev[i], prev[k], next[k], next[i]);
    }
  }
  if (!closed) {
    for (const cap of [[...slices[0]].reverse(), slices.at(-1)]) {
      const n = pos.length / 3;
      for (const p of cap) pos.push(...p);
      for (let i = 1; i < cap.length - 1; i++) ix.push(n, n + i, n + i + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setIndex(ix);
  g.computeVertexNormals();
  batch.put(g, c, 0, 0, 0);
}
function cable(batch, c, r, points) {
  const spline = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  batch.put(new T.TubeGeometry(spline, 18, r, 7, false), c, 0, 0, 0);
}

function visor(core, leds, spec, style, w, h, p, trim) {
  const compact = style === 'Compatte',
    prism = style === 'Prisma';
  const depth = compact ? 12 : prism ? (spec.id === 11 ? 49 : 33) : 19;
  const count = 32;
  const outline = (pad, z) => {
    const signedPow = (t) => Math.sign(t) * Math.abs(t) ** (2 / p);
    return Array.from({ length: count }, (_, i) => {
      const a = (i * 2 * PI) / count;
      return [(w + pad) * signedPow(cos(a)), (h + pad) * signedPow(sin(a)), z];
    });
  };
  const loop = (c, coords) =>
    hull(
      core,
      c,
      coords.map(([pad, z]) => outline(pad, z)),
      true,
    );
  loop(graphite, [
    [5, -depth - 3],
    [7, -depth],
    [7, depth - 3],
    [4, depth],
    [0.3, depth],
    [-0.5, depth - 1],
    [-0.5, -depth - 3],
  ]);
  loop(ink, [
    [7.1, -depth + 2],
    [8.8, -depth + 4],
    [8.8, -depth + 10],
    [7.1, -depth + 12],
    [6, -depth + 10],
    [6, -depth + 2],
  ]);
  loop(rubber, [
    [4, depth - 0.5],
    [5.2, depth + 1],
    [5.2, depth + 3],
    [3.7, depth + 5],
    [0, depth + 5],
    [-1, depth + 4],
    [-1, depth - 0.5],
  ]);
  loop(pewter, [
    [3.7, depth + 5.06],
    [3.1, depth + 5.06],
    [3.1, depth + 4],
    [3.7, depth + 4],
  ]);
  if (prism)
    for (const z of [depth - 15, depth - 7]) {
      loop(trim, [
        [7.4, z - 4],
        [8.6, z - 3],
        [8.6, z],
        [6.5, z],
        [6.5, z - 4],
      ]);
    }
  for (const sign of [-1, 1]) {
    core.box(ink, sign * (w - 6), -31, 0, 12, 23, depth * 1.75, 3, [0, 0, -sign * 0.28]);
    core.box(trim, sign * (w + 6), -6, 0, 10, 24, depth * 1.4, 3);
    core.box(rubber, sign * (w + 11), -6, 0, 4, 15, depth * 0.95, 1);
    core.cyl(nickel, sign * (w + 13.3), -5, 0, 3.6, 1, 'x', 6);
    core.box(ink, sign * (w - 8), -h, depth, 14, 9, 11, 1);
    leds.box(light, sign * (w - 8), -h + 1, depth + 5.8, 6, 1.5, 1);
  }
  const shape = new T.Shape(outline(0, 0).map(([x, y]) => new T.Vector2(x, y)));
  return new T.ShapeGeometry(shape);
}

export function proiettore({ core, leds, moving, cap, wheel, prism, spec }) {
  const { id, compact: s, shell, family: style } = spec;
  const [length, w, h, p, tail, n] = models[id];
  const end = -length,
    back = s ? 79 : 106,
    grip = s ? -134 : -227,
    watch = s ? -134 : -206;
  const dark = shade(shell, 0.48),
    trim = shade(shell, 1.38);
  const jacket = (col, slices, x) =>
    hull(
      core,
      col,
      slices.map((row) => section(row, x)),
    );
  const isFlow = style === 'Flusso',
    isPrism = style === 'Prisma';
  const reach = s ? 170 : 289,
    mid = s ? 133 : 201;
  const b = isFlow ? -143 : isPrism ? -112 : -124;
  // Il corpo centrale porta l'unità estraibile, il display e le due prese del rig.
  jacket(graphite, [
    [-reach, 27, -103, -48, 7],
    [-mid, 36, -112, -39, 12],
    [-86, 40, b, -36, 10],
    [36, 40, b, -36, 10],
    [back - 18, 38, -109, -40, 8],
    [back - 4, 32, -93, -42, 6],
  ]);
  jacket(shell, [
    [-reach + 3, 29, -90, -46, 8],
    [-mid, 38, -98, -34, 9],
    [-86, 42, -104, -33, 9],
    [26, 42, -99, -33, 9],
    [54, 38, -94, -43, 7],
  ]);
  jacket(ink, [
    [-83, 18, -44, -32, 4],
    [34, 25, -44, -29, 5],
    [48, 18, -45, -38, 3],
  ]);
  const { box, cyl, ring } = core;
  box(rubber, 0, -150, 35, 45, 106, 58, 11, [-0.17, 0, 0]);
  box(dark, 0, -200, 44, 47, 14, 63, 5);
  box(shell, -10, -115, grip + 5, 65, 34, 63, 10, [0, 0, -0.28]);
  box(rubber, -22, -156, grip, 42, 82, 47, 10);
  box(graphite, -22, -192, grip, 47, 12, 55, 4);
  const bands = isPrism ? 3 : isFlow ? 6 : s ? 4 : 5;
  for (let j = 0; j < bands; j++) {
    const fraction = j / (bands - 1);
    box(isPrism ? dark : graphite, -22, -133 - fraction * 48, grip, 44, isPrism ? 10 : 4, 48, 1);
    box(ink, 0, -131 - fraction * 52, 30 + fraction * 9.2, 46, isPrism ? 8 : 4, 58, 1, [-0.17, 0, 0]);
  }
  // Profilo posteriore con bordo d'urto, matricola e indicatori laterali.
  jacket(ink, [
    [back - 29, 37, -91, -43, 7],
    [back - 5, 40, -90, -41, 8],
    [back, 37, -87, -44, 5],
  ]);
  jacket(dark, [
    [48, 36, -110, -85, 5],
    [back - 5, 36, -117, -83, 8],
    [tail - 6, s ? 32 : 28, -128, -94, 7],
    [tail, s ? 30 : 26, -123, -98, 4],
  ]);
  for (const q of [-1, 1]) {
    box(shell, q * 36, -66, back - 14, 11, 36, 28, 3);
    box(rubber, q * 37, -65, back - 1, 9, 33, 6, 2);
    for (const y of [-54, -76]) {
      cyl(nickel, q * 36, y, back + 2.6, 2.5, 1.6, 'z', 8);
      cyl(ink, q * 36, y, back + 3.5, 1.3, 0.4, 'z', 6);
    }
    box(pewter, 0, -64 + q * 15, back, 57, 1, 1);
    box(graphite, q * 42, -66, -22, 6, 56, 126, 3);
    box(dark, q * 45, -56, -16, 4, 30, 125, 2);
    for (const z of [-69, 36]) {
      cyl(ink, q * 47, -56, z, 4.1, 1.5, 'x', 10);
      cyl(nickel, q * 48, -56, z, 2.7, 1.2, 'x', 6);
      cyl(graphite, q * 48.8, -56, z, 1.4, 0.6, 'x', 6);
    }
    for (let j = 0; j < 4; j++) box(ink, q * 46, -77, 14 + j * 8, 4, 14, 4, 0, [0.25, 0, 0]);
    moving.box(rubber, q * 25, -38, -68, 10, 20, 77, 2);
    for (let i = 0; i < 3; i++) moving.box(i === 0 ? trim : pewter, q * 25, -27, -61 + i * 9, 9, 2, 4);
  }
  for (let i = 0; i < 6; i++)
    box(rubber, 0, -103 - i * 0.7, back - 11 + (i * (tail - back + 5)) / 6, 58, 24, 3, 1);
  // Piccola unità a induzione portatile, con chiusura in gomma e spia di stato.
  cap.box(ink, 0, 0, 0, 31, 60, 52, 6);
  cap.box(shell, -7, -4, 0, 30, 55, 51, 5);
  cap.box(graphite, -20, -5, 0, 7, 44, 44, 3);
  cap.box(rubber, -21, -7, 0, 7, 28, 42, 3);
  for (let i = -1; i <= 1; i++) {
    cap.box(pewter, -24, -7, i * 10, 2, 17, 2);
    cap.box(i === 0 ? copper : pewter, -6, 4 + i * 6, 26, 18, 2, 2);
  }
  // Indicatore di carica laterale a segmenti.
  const span = s ? 56 : 98;
  box(ink, -41, -58, watch, 13, 20, span + 15, 3);
  box(pewter, -48, -58, watch, 2, 9, span + 4);
  box(ink, -49, -58, watch, 2, 7, span + 3);
  for (let i = -2; i <= 2; i++) box(rubber, -51.5, -58, watch + i * span * 0.195, 2, 9, 1.4);
  // I cinque profili anteriori generano sagome diverse anche in controluce.
  const join = s ? -168 : -283;
  const len = join - end;
  const center = end + len / 2;
  const faceR = style === 'Eco' ? 45 : isPrism ? 25 : isFlow ? 37 : s ? 30 : 31;
  cyl(graphite, 0, -83, center + 13, faceR - 4, len + 20, 'z', n * 2);
  cyl(ink, 0, -83, end + 14, faceR, 22, 'z', n * 2);
  cyl(pewter, 0, -83, end + 4, faceR - 1, 5, 'z', n * 2);
  cyl(ink, 0, -83, end + 2, faceR * 0.89, 3, 'z', n * 2);
  // Prisma rotante, visibile sotto il bordo ottagonale della finestra.
  wheel.cyl(graphite, 0, 0, 0, faceR * 0.81, 2, 'z', n * 2);
  wheel.ring(pewter, 0, 0, -1, faceR * 0.68, 1.4, 'z', n * 2);
  prism.cyl(light, 0, 0, -1.3, faceR * 0.25, 1, 'z', n);
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * PI) / n;
    const radial = faceR * 0.47;
    prism.box(light, cos(a) * radial, sin(a) * radial, -1.5, faceR * 0.21, 1.3, 1, 0, [0, 0, a + 0.14]);
  }
  const vent = (x, y, z, span, count, angle) => {
    box(ink, x, y, z, 3, 22, span + 10, 1);
    for (let j = 0; j < count; j++)
      box(pewter, x + Math.sign(x) * 2, y, z + span * ((j + 0.5) / count - 0.5), 2, 18, 3, 0, [
        angle,
        0,
        0,
      ]);
  };
  switch (style) {
    case 'Impulso': {
      if (id === 0) {
        jacket(shell, [
          [end + 31, 31, -103, -54, 8],
          [end + 55, 42, -114, -33, 10],
          [-320, 42, -114, -33, 10],
          [join + 48, 37, -101, -37, 9],
        ]);
        jacket(graphite, [
          [end + 29, 32, -119, -90, 7],
          [end + 56, 41, -135, -93, 7],
          [-313, 41, -134, -90, 7],
          [join, 33, -109, -89, 6],
        ]);
        for (const sign of [-1, 1]) {
          vent(sign * 42, -64, center + 8, 93, 7, -0.44);
          box(dark, sign * 27, -34, center + 22, 10, 9, 112, 2);
          box(ink, sign * 41, -100, center + 12, 6, 9, 106, 1);
          leds.box(light, sign * 44, -100, center + 12, 1.5, 2, 87);
        }
      } else if (id === 5) {
        for (const sign of [-1, 1]) {
          jacket(
            shell,
            [
              [end + 8, 7, -92, -65, 5],
              [end + 70, 15, -113, -39, 6],
              [join + 12, 16, -113, -39, 6],
              [join + 32, 13, -103, -54, 6],
            ],
            sign * 33,
          );
          vent(sign * 48, -75, center + 32, 88, 5, 0.4);
          cable(core, rubber, 5, [
            [sign * 31, -47, join + 55],
            [sign * 35, -34, join],
            [sign * 38, -34, center],
            [sign * 35, -51, end + 44],
          ]);
          for (let k = 0; k < 3; k++) box(nickel, sign * 34, -35, center + 25 + k * 21, 13, 7, 4, 1);
        }
        for (let i = 0; i < 7; i++)
          ring(i === 3 ? copper : pewter, 0, -83, center + i * 15 - 43, 30, 2, 'z', 12);
      } else {
        jacket(shell, [
          [end + 17, 31, -112, -58, 5],
          [end + 28, 39, -131, -45, 7],
          [end + 68, 41, -131, -45, 7],
          [end + 74, 32, -111, -65, 5],
        ]);
        jacket(trim, [
          [join - 15, 37, -92, -47, 8],
          [join + 12, 39, -103, -33, 8],
          [join + 42, 31, -103, -33, 8],
        ]);
        for (const sign of [-1, 1]) {
          box(dark, sign * 26, -39, center + 24, 14, 19, 113, 4);
          box(graphite, sign * 20, -122, center + 8, 16, 13, 109, 2);
          vent(sign * 41, -88, end + 49, 31, 4, 0);
        }
        for (let j = 0; j < 3; j++) leds.ring(light, 0, -83, end + 81 + j * 10, 28, 1.1, 'z', 14);
      }
      break;
    }
    case 'Compatte': {
      const spread = id === 1 ? 31 : id === 2 ? 45 : 40;
      const top = id === 1 ? -40 : id === 2 ? -29 : -35;
      const low = id === 1 ? -119 : id === 2 ? -110 : -136;
      jacket(shell, [
        [end + 15, 24, -105, -59, 8],
        [end + 35, spread, low, top - (id === 2 ? 24 : 0), 8],
        [join - 11, spread, low, top, 12],
        [join + 27, 33, -111, -37, 8],
      ]);
      for (const sign of [-1, 1]) {
        vent(sign * spread, -77, center + 10, len * 0.38, n, id === 2 ? -0.51 : 0.35);
        if (id === 2) {
          box(graphite, sign * 30, -45, center + 20, 17, 25, len - 30, 4, [-0.19, 0, 0]);
          for (let j = 0; j < 3; j++) box(trim, sign * 30, -34 - j * 3, join - 9 - j * 16, 14, 5, 6);
        }
        if (id === 1) box(graphite, sign * 28, -114, center + 27, 15, 19, 105, 5);
      }
      if (id === 8)
        for (let j = 0; j < 3; j++) box(j === 2 ? trim : ink, 0, -38, center + j * 15, 62, 9, 9, 1);
      break;
    }
    case 'Flusso': {
      jacket(dark, [
        [end + 17, 33, -116, -56, 9],
        [end + 33, 40, -121, -43, 11],
        [join + 28, 40, -126, -39, 9],
      ]);
      const r = id === 10 ? 58 : id === 3 ? 42 : 47;
      const z = id === 10 ? center + 13 : id === 3 ? join - 32 : center + 10;
      for (const sign of [-1, 1]) {
        cyl(rubber, sign * 38, -90, z, r, 27, 'x', 24);
        cyl(shell, sign * 52, -90, z, r - 3, 11, 'x', 24);
        cyl(ink, sign * 57, -90, z, r * 0.71, 6, 'x', 24);
        cyl(pewter, sign * 60, -90, z, r * 0.55, 3, 'x', 16);
        cyl(dark, sign * 62, -90, z, r * 0.48, 4, 'x', n);
        cyl(copper, sign * 64, -90, z, r * 0.22, 3, 'x', n);
        for (let i = 0; i < n; i++) {
          const a = (i * 2 * PI) / n;
          box(graphite, sign * 58, -90 + r * 0.83 * sin(a), z + r * 0.83 * cos(a), 2, 5, r * 0.18, 0, [
            -a,
            0,
            0,
          ]);
        }
        if (id === 13) {
          cable(core, copper, 4.8, [
            [sign * 42, -70, end + 25],
            [sign * 42, -40, center - 55],
            [sign * 36, -33, center],
            [sign * 39, -41, join + 12],
            [sign * 39, -76, join + 20],
          ]);
          box(shell, sign * 18, -36, center + 4, 22, 20, len - 38, 4);
        } else {
          box(id === 3 ? trim : graphite, sign * 21, -41, center + 11, 29, 19, len - 21, 4);
          for (let i = 0; i < 6; i++) box(rubber, sign * 22, -31, center + 42 - i * 16, 23, 5, 6);
        }
      }
      if (id === 10)
        for (let j = 0; j < 4; j++)
          ring(j === 1 ? copper : graphite, 0, -83, end + 25 + j * 9, 47, 3, 'z', 16);
      if (id === 3) for (let j = 0; j < 2; j++) ring(pewter, 0, -83, end + 36 + j * 16, 45, 4, 'z', 16);
      break;
    }
    case 'Prisma': {
      const radius = id === 9 ? 35 : id === 11 ? 31 : 28;
      const neck = join - len * (id === 9 ? 0.45 : 0.32);
      jacket(shell, [
        [neck - 12, 24, -104, -62, 5],
        [neck, radius, -117, -36, 7],
        [join + 32, 32, -117, -39, 5],
      ]);
      for (let j = 0; j < n; j++)
        ring(
          j === n - 1 ? copper : graphite,
          0,
          -83,
          end + 24 + ((neck - end - 36) * j) / n,
          24,
          2.2,
          'z',
          12,
        );
      for (const sign of [-1, 1]) {
        const lean = id === 4 ? 0.1 : id === 9 ? -0.13 : 0;
        box(ink, sign * 21, -55, center + 7, 9, 11, len - 21, 2, [lean, 0, 0]);
        box(trim, sign * 21, -51, center + 7, 9, 7, len - 23, 2, [lean, 0, 0]);
        if (id === 11) {
          box(dark, sign * 19, -116, center + 29, 12, 14, len - 57, 2);
          vent(sign * 31, -77, join - 12, 38, 4, 0.22);
        }
        if (id === 9) box(ink, sign * 29, -114, center + 8, 12, 10, len - 24, 2, [0.15, 0, 0]);
      }
      if (id === 4) cyl(shell, 0, -83, end + 18, 32, 17, 'z', 8);
      if (id === 11) cyl(trim, 0, -83, end + 28, 36, 15, 'z', 12);
      break;
    }
    case 'Eco': {
      const depth = id === 12 ? 67 : id === 6 ? 51 : 85;
      const r = id === 14 ? 57 : id === 12 ? 55 : 49;
      cyl(dark, 0, -83, end + depth / 2 + 9, r - 9, depth, 'z', n * 2, 0, r);
      for (let j = 0; j < (id === 12 ? 3 : 2); j++) {
        const f = j / (id === 12 ? 2 : 1);
        ring(
          j === 1 && id === 12 ? copper : shell,
          0,
          -83,
          end + 11 + depth * 0.79 * f,
          r - 6 * f,
          4,
          'z',
          n * 2,
        );
      }
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * PI) / n;
        box(
          shell,
          cos(a) * (r - 4),
          -83 + sin(a) * (r - 4),
          end + depth * 0.51 + 11,
          10,
          id === 6 ? 22 : 12,
          depth * 0.8,
          2,
          [0, 0.15, a],
        );
      }
      for (const sign of [-1, 1]) {
        box(graphite, sign * 33, -83, join - 11, 19, 71, len - depth + 47, 4);
        if (id === 14) box(shell, sign * 31, -46, join - 3, 22, 22, 93, 6);
      }
      break;
    }
  }
  const pane = visor(core, leds, spec, style, w, h, p, trim);
  return { end, grip, watch, back, pane };
}
