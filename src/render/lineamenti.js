import * as T from 'three';
import { casuale } from './erba.js';
const { sin, cos, exp, abs, PI } = Math;
const { smoothstep, lerp } = T.MathUtils;
const cranio = [
  [-10.8, 4.24, 3.4, 0.67],
  [-8.48, 5.37, 7.36, 0.81],
  [-7.21, 5.95, 7.68, 1.095],
  [-6.19, 6.16, 8.31, 1.04],
  [-4.17, 6.43, 8.75, 0.13],
  [-2.4, 7.47, 9.6, -0.32],
  [-0.21, 7.39, 9.6, -0.41],
  [1.87, 7.58, 9.91, -0.61],
  [4.12, 7.66, 9.8, -0.89],
  [6.35, 7.36, 9.59, -1.29],
  [8.46, 6.51, 8.36, -1.58],
  [9.92, 5.02, 6.57, -1.72],
  [11.29, 3.04, 4.19, -1.58],
  [11.98, 0.11, 0.19, -1.73],
];
function sezione(y) {
  let k = 1;
  while (k < cranio.length - 1 && cranio[k][0] < y) k++;
  const a = cranio[k - 1],
    b = cranio[k],
    t = (y - a[0]) / (b[0] - a[0]);
  return [lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t)];
}
function tratti(x, y) {
  const s = Math.sign(x);
  x = abs(x);
  const G = (u, v, w, h) => exp(-(((x - u) / w) ** 2 + ((y - v) / h) ** 2));
  return (
    -0.981 * G(3.21, 0.047, 2.31, 1.38) +
    0.72 * G(3.06, 1.61 + 0.18 * (x - 3), 2.41, 0.73) +
    0.36 * G(4.54, -2.56, 2.13, 0.83) -
    0.81 * G(4.57, -4.75, 1.79, 2.1) +
    1.43 * G(0, -1.9, 0.774 + 0.081 * (2.14 - y), 2.92) +
    1.41 * G(0.05, -3.81, 0.996, 0.947) +
    0.75 * G(1.23, -4.07, 0.52, 0.496) -
    0.39 * G(0.83, -4.61, 0.417, 0.209) -
    0.36 * G(1.77 + 0.38 * (-y - 4.73), -5.57, 0.223, 1.65) +
    0.12 * s * G(1, -4, 0.65, 1.4) -
    0.18 * G(1, 2.4, 0.374, 1.95) -
    0.12 * G(0, 3.723 + 0.25 * sin(0.78 * x), 4.32, 0.22)
  );
}
function front(x, y) {
  const [a, b, c] = sezione(y);
  return c + b * Math.max(0, 1 - (x / a) ** 2) ** 0.398 + tratti(x, y);
}
function topologia(g, cols, rows, fn, reversed = false) {
  const b = g.v.length / 3;
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const k = b + i + j * (cols + 1);
      fn(i / cols, j / rows);
      if (j && i) {
        const a = k - cols - 2;
        if (reversed) g.i.push(a, k, a + 1, a, k - 1, k);
        else g.i.push(a, a + 1, k, a, k, k - 1);
      }
    }
}
function volto(head, near) {
  const rnd = casuale(9489);
  const c = new T.Color(),
    d = new T.Color(0x532c30);
  topologia(head, near ? 48 : 15, near ? 43 : 12, (u, v) => {
    const theta = (u - 0.5) * 2 * PI,
      y = -10.72 + 22.68 * v;
    const [w, h, z] = sezione(y),
      x = w * sin(theta),
      ahead = cos(theta),
      a = Math.abs(x);
    const Z = ahead < 0 ? z + h * ahead : z + (front(x, y) - z) * smoothstep(ahead, 0, 0.28);
    c.set(0xf7efdf);
    const eye = Math.exp(-((a - 3.27) ** 2 * 0.392 + y * y * 0.429));
    const bruise = 0.69 * Math.exp(-(((x + 3.74) / 1.67) ** 2 + ((y + 3.34) / 2.77) ** 2));
    const bite = Math.exp(-(((x - 4.1) / 1.1) ** 2 + ((y + 5.38) / 1.67) ** 2));
    if (ahead > 0.1) {
      const mouth = Math.exp(-((x / 2.92) ** 2 + ((y + 7.116) / 1.06) ** 2));
      c.lerp(d, Math.min(0.989, 0.97 * eye + bruise * 0.624 + 0.88 * mouth + 0.63 * bite));
      c.multiplyScalar(1 - 0.83 * eye - 0.6 * mouth - 0.23 * bruise - 0.44 * bite);
      c.g *= 1 - 0.29 * Math.exp(-(((x - 1.18) / 0.51) ** 2 + ((y + 4.81) / 0.53) ** 2));
    }
    head.add(x, y, Z, c, 0.834 + 0.211 * rnd());
  });
  for (const s of [-1, 1]) {
    head.oval(7.24 * s, -2.06, -0.13, 1.23, 2.84, 1.55, 0xe3c8af, 9, 5);
    if (!near) continue;
    head.oval(s * 7.81, -1.93, 0.784, 0.451, 1.64, 0.721, 0x8a665e, 8, 4);
    head.oval(s * 0.834, -4.51, front(0.834 * s, -4.51) + 0.064, 0.361, 0.156, 0.127, 0x33231d, 8, 4);
    // Il margine della palpebra segue l'arco della cornea.
    for (const sign of [-1, 1]) {
      topologia(
        head,
        15,
        3,
        (u, v) => {
          const t = u * 2 - 1,
            k = 1 - t * t,
            x = s * (3.22 + 1.85 * t);
          const y = 0.13 * t + 0.029 + sign * (0.567 * k + v * (0.46 + 0.268 * k));
          const L = front(x, y),
            arc = 8.489 + 0.46 * k;
          const z = lerp(arc, L + 0.058, v) + 0.144 * sin(v * PI);
          c.set(sign < 0 ? 0xcd9486 : 0x93756a);
          head.add(x, y, z, c, 0.47 + 0.41 * v);
        },
        sign * s < 0,
      );
    }
    const x0 = s * 0.89;
    topologia(
      head,
      11,
      4,
      (u, v) => {
        const x = x0 + s * u * 4.22;
        const y = 1.05 + 0.52 * sin(u * 2.73) + 0.46 * u + (0.69 - 0.51 * u) * v;
        c.set(0x634c38);
        head.add(x, y, front(x, y) + 0.112 + 0.071 * sin(v * PI), c, 0.84 + 0.18 * rnd());
      },
      s < 0,
    );
    topologia(
      head,
      17,
      4,
      (u, v) => {
        const x = s * (1.12 + 1.899 * u + 0.48 * v),
          y = -4.286 - 2.436 * u;
        c.set(0x7b5c52);
        head.add(x, y, front(x, y) + 0.06 + 0.031 * sin(v * PI), c, 0.61 + 0.32 * v);
      },
      s < 0,
    );
  }
}

function denti(g, y, sopra) {
  for (let k = 0; k < 8; k++) {
    const i = k - 3.5,
      x = i * 0.686,
      w = 0.354 - abs(i) * 0.008;
    const h = 0.716 + 0.093 * Math.sin(2.17 * i) + (abs(i) === 2.5 ? 0.182 : 0);
    const z = (sopra ? 9.59 : 9.456) - 0.115 * x * x;
    const a = y + 0.037 * x * x + 0.065 * sin(i);
    const height = h * (k === 2 && !sopra ? 0.65 : 1);
    g.tube(
      [
        [a - height * 0.51, w * 0.74, 0.245, z, x - 0.012 * i],
        [a - height * 0.29, w, 0.32, z + 0.074, x],
        [a + height * 0.28, w * 0.959, 0.287, z + 0.049, x],
        [a + height * 0.51, w * 0.817, 0.23, z, x + 0.012 * i],
      ],
      k % 4 === 2 ? 0xbfb096 : 0xefe3c7,
      6,
    );
  }
}

function mandibola(head, jaw, near) {
  head.oval(0.08, -7.23, 8.88, 2.92, 1.21, 0.829, 0x2c1519, 13, 5);
  if (!near) return;
  head.oval(-0.014, -6.39, 9.17, 2.82, 0.423, 0.575, 0x774544, 12, 4);
  denti(head, -6.81, true);
  const fondo = new T.Color(0x210f11);
  topologia(head, 14, 6, (u, v) => {
    const x = (u * 2 - 1) * (2.07 + 0.54 * v + 0.38 * sin(PI * v));
    head.add(
      x,
      -8.03 + 1.46 * v + 0.061 * x * x * (1 - v),
      9.32 - 0.107 * x * x + 0.29 * v + 0.12 * sin(v * PI),
      fondo,
      0.79 + 0.28 * u,
    );
  });
  jaw.tube(
    [
      [-12.43, 2.35, 3.87, 3.77, 0, 0x877561],
      [-11.89, 3.74, 5.26, 2.75],
      [-10.56, 5.41, 6.41, 2.03],
      [-9.33, 6.08, 7.89, 1.427],
      [-8.77, 6.29, 8.46, 0.728, 0, 0xdbc3b2],
      [-8.56, 6.24, 8.88, 0.472, 0, 0xa1836b],
      [-7.997, 6.13, 8.66, 0.27],
      [-7.22, 5.86, 7.87, 0.59, 0, 0x826658],
    ],
    0xd8c9ae,
    21,
    0.018,
  );
  jaw.oval(0, -8.54, 9.27, 3.1, 0.58, 0.62, 0x653435, 11, 5);
  jaw.oval(0, -7.8, 8.82, 2.786, 0.66, 0.674, 0x2a1412, 11, 5);
  denti(jaw, -7.868, false);
  for (let i = 1; i < jaw.v.length; i += 3) jaw.v[i] += 6.27;
}
function capelli(hair, near) {
  const rng = casuale(3982),
    c = new T.Color();
  function cap(u, v) {
    const a = (u - 0.5) * PI * 2,
      attacco = -0.13 + 6.56 * cos(a) + 0.526 * sin(2 * a) + 0.274 * sin(6 * a);
    const y = lerp(attacco, 11.969, v),
      [w, d, z] = sezione(y),
      r = 0.45 + 0.32 * sin(PI * v);
    return [(w + r) * sin(a), y + 0.12 + 0.78 * v, z + (d + r) * cos(a)];
  }
  topologia(hair, near ? 34 : 12, near ? 10 : 5, (u, v) => {
    c.set(0xd5c9ba);
    hair.add(...cap(u, v), c, 0.493 + 0.47 * rng() + 0.21 * v);
  });
  if (!near) return;
  for (let j = 0; j < 172; j++) {
    const u = rng(),
      v = 0.72 * rng(),
      len = 0.134 + 0.18 * rng(),
      w = 0.006 + 0.021 * rng();
    const dir = 0.13 * rng() - 0.108;
    c.set(j % 12 === 0 ? 0xe6dfc3 : 0xc9c1b7);
    const shade = 0.42 + 0.57 * rng();
    // Nastri con una nervatura e una punta stretta.
    topologia(hair, 2, 2, (x, t) => {
      const [X, Y, Z] = cap(u + t * dir + (x - 0.5) * w * (1 - 0.86 * t), Math.min(0.996, v + len * t));
      const k = 1 + (0.015 + 0.023 * sin(t * PI)) * (0.7 + 0.52 * sin(PI * x));
      hair.add(X * k, Y + 0.32 * sin(PI * t), Z * k, c, shade * (0.88 + 0.26 * t + 0.116 * sin(x * PI)));
    });
  }
}
function occhi(eyes, iris, near) {
  const c = new T.Color();
  for (const s of [-1, 1]) {
    if (!near) {
      eyes.oval(3.22 * s, 0.036, 8.44, 1.879, 0.827, 0.84, 0xece4de, 9, 4);
      continue;
    }
    topologia(
      eyes,
      18,
      6,
      (u, v) => {
        const t = 2 * u - 1,
          k = 1 - t * t;
        c.set(0xf2e8c7);
        const shade = 0.386 + 0.31 * sin(v * PI) * k;
        eyes.add(
          s * (3.22 + 1.72 * t),
          0.13 * t + 0.024 + (v - 0.5) * 1.21 * k,
          8.53 + 0.433 * k + 0.263 * sin(v * PI) * k,
          c,
          shade,
        );
      },
      s < 0,
    );
    iris.oval(s * 3.22, 0.045, 9.191, 0.59, 0.554, 0.168, 0x493c2f, 13, 6);
    iris.oval(s * 3.22, 0.045, 9.25, 0.439, 0.496, 0.187, 0x9b9588, 10, 5);
    iris.oval(s * 3.22, 0.052, 9.38, 0.193, 0.319, 0.118, 0x211f1d, 9, 4);
    iris.oval(s * 3.22 - 0.19, 0.232, 9.484, 0.099, 0.079, 0.058, 0xfffbef, 6, 4);
  }
}
export function lineamenti(draft, near, head, hair, jaw) {
  const eyes = draft(),
    iris = draft();
  volto(head, near);
  capelli(hair, near);
  mandibola(head, jaw, near);
  occhi(eyes, iris, near);
  return { eyes, iris };
}
