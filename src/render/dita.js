import * as T from 'three';
const V = T.Vector3;
const asse = new V(0, 1, 0);
const { sin, cos, PI, exp } = Math;
const smooth = T.MathUtils.smoothstep;
const guanto = 'gloves';
function chiudi(palm, c, v, ix, meta, pesi) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  geo.setAttribute('fine', new T.Float32BufferAttribute(meta, 3));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  palm.put(geo, c, 0, 0, 0, undefined, (_z, i) => pesi[i]);
}
function sezione(palm, curve, rad, side, giunto, thumb = false) {
  const tangent = new V(),
    sx = new V(),
    up = new V(),
    center = new V();
  const size = thumb ? 1.27 : 1;
  const count = thumb ? 31 : 39,
    n = 20;
  const surface = (t, a, d = 0) => {
    curve.getTangentAt(t, tangent);
    sx.crossVectors(tangent, asse).normalize();
    up.crossVectors(sx, tangent).normalize();
    curve.getPointAt(t, center);
    const tip = thumb ? 0.845 : 0.874;
    const spessore = 1 - smooth(t, 0.06, 0.99) * 0.115 + (thumb ? 0.024 : 0.089) * sin(PI * t * 4.95);
    const ph = 1 - smooth(t, 0.112, 0.157) * 0.08;
    const chiude = t > tip ? Math.sqrt(Math.max(0.001, 1 - ((t - tip) / (1 - tip)) ** 2)) : 1;
    const polpa = (thumb ? 1 : 0.915 + 0.047 * smooth(t, 0.43, 0.695)) * (1 - 0.09 * smooth(t, 0.51, 0.56));
    const u = Math.cos(a),
      l = Math.sin(a);
    const unghia = smooth(l * side, 0.6, 0.969) * smooth(t, 0.732, 0.837);
    const k = rad * size * chiude * (1 - 0.113 * smooth(t, 0.491, 0.587));
    const osso = 0.075 * exp(-(((t - 0.671) / 0.048) ** 2)) + 0.053 * exp(-(((t - 0.72) / 0.04) ** 2));
    const arco = smooth(l * side, 0.26, 0.923);
    const giunzioni =
      1 - 0.17 * exp(-(((t - 0.41) / 0.037) ** 2)) - 0.074 * exp(-(((t - 0.691) / 0.025) ** 2));
    return center
      .clone()
      .addScaledVector(up, u * (k * spessore * polpa * 9.71 + d))
      .addScaledVector(sx, l * (k * (10.55 * ph * giunzioni * (1 + arco * osso) - 0.849 * unghia) + d));
  };
  const bags = () => ({ v: [], ix: [], meta: [], pesi: [] });
  function add(b, q, t, tag, shade, expose) {
    b.v.push(q.x, q.y, q.z);
    b.meta.push(expose, tag, shade);
    b.pesi.push(giunto(t));
  }
  function finish(c, b) {
    chiudi(palm, c, b.v, b.ix, b.meta, b.pesi);
  }
  const corpo = bags();
  const angular = (side * PI) / 2;
  const dove = thumb ? 0.49 : 0.501;
  for (let j = 0; j <= count; j++)
    for (let i = 0; i < n; i++) {
      const t =
          j < count - 8 ? (0.812 * j) / (count - 8) : 0.812 + 0.188 * sin((((j - count + 8) / 8) * PI) / 2),
        a = (i * 2 * PI) / n;
      const sfumo = 0.67 + 0.31 * (1 - Math.abs(cos(a)) ** 6);
      const piega =
        1 - 0.29 * exp(-(((t - 0.43) / 0.042) ** 2)) - 0.22 * exp(-(((t - 0.695) / 0.025) ** 2));
      add(corpo, surface(t, a), t, 0, sfumo * piega, t);
      const u = j * n + i,
        v = j * n + ((i + 1) % n);
      if (j < count) corpo.ix.push(u, v, u + n, v, v + n, u + n);
    }
  for (let i = 1; i < n - 1; i++) corpo.ix.push(0, i + 1, i, count * n, count * n + i, count * n + i + 1);
  finish([guanto, 1.28], corpo);
  // Un singolo anello di taglio sulle mezze dita. Le due curve di cucitura
  // condividono gli stessi pesi della superficie, anche al gesto di presa.
  function striscia(colore, tag, m, spans, f) {
    const b = bags();
    for (let i = 0; i <= m; i++) {
      const h = i / m;
      for (let j = 0; j <= spans; j++) {
        const [t, a, d, l] = f(h, j / spans),
          id = i * (spans + 1) + j;
        add(b, surface(t, a, d), t, tag, l, 0);
        if (i < m && j < spans)
          b.ix.push(id, id + 1, id + spans + 1, id + 1, id + spans + 2, id + spans + 1);
      }
    }
    finish(colore, b);
  }
  striscia([guanto, 1.8], 0, 4, n, (h, u) => [
    dove - 0.047 + h * 0.093,
    PI * 2 * u,
    0.27 + sin(h * PI) * 1.37,
    0.61 + 0.361 * sin(h * PI) + 0.11 * sin(u * PI * 33),
  ]);
  for (const s of [-1, 1]) {
    striscia([guanto, 1.81], 0, 17, 3, (h, u) => [
      0.061 + 0.419 * h,
      angular + s * 1.168 + (u - 0.5) * 0.135,
      0.314 + 0.67 * sin(u * PI),
      0.72 + 0.248 * sin(u * PI),
    ]);
    striscia([guanto, 1.38], -1, 12, 2, (h, u) => [
      0.518 + 0.391 * h,
      angular + s * 1.168 + (u - 0.5) * 0.13,
      0.21 + 0.53 * sin(u * PI),
      0.84 + 0.138 * sin(u * PI),
    ]);
  }
  const unghia = bags();
  for (let k = 0; k <= 10; k++)
    for (let j = 0; j <= 10; j++) {
      const u = (2 * j) / 10 - 1,
        f = k / 10;
      const t = (thumb ? 0.748 : 0.771) + f * (thumb ? 0.171 : 0.159) + u * u * (0.023 - 0.046 * f);
      const a = angular + u * (0.676 + 0.064 * sin(f * PI));
      const h = 0.082 + 0.367 * (1 - u * u) + 0.151 * sin(f * PI) - 0.15 * f * f;
      const bordo = 0.136 * exp(-((f / 0.112) ** 2)) + 0.126 * exp(-(((u * u - 1) / 0.21) ** 2));
      add(unghia, surface(t, a, h), t, 0.67 + 0.33 * smooth(f, 0.843, 0.947), 1 - bordo, 1);
      const d = k * 11 + j;
      if (k < 10 && j < 10) unghia.ix.push(d, d + 1, d + 11, d + 1, d + 12, d + 11);
    }
  finish([guanto, 1.1], unghia);
}

// Le coordinate del rig sono in mm. Le falangi si piegano rispetto
// alle estremità reali dei segmenti, calcolate dall'asse del dito.
export function dito(palm, side, j, fingers) {
  const y = [28.29, 9.65, -8.35, -25.41][j],
    d = [0, -2, -0.87, 4.92][j];
  const curvatura = [0.978, 1.038, 1, 0.859][j],
    rad = [1, 0.997, 0.961, 0.856][j];
  const asse = [
    [35.3, -12],
    [33.43, -22.25],
    [26, -32],
    [12.3, -38.17],
    [-5, -39.34],
    [-21.45, -36.82],
    [-30.13, -31.21],
    [-33.82, -21.69],
    [-32.18, -9.53],
  ];
  const curve = new T.CatmullRomCurve3(
    asse.map(
      ([x, z], k) =>
        new V(
          (x * curvatura + 35 * (1 - curvatura)) * side,
          y + k * [0.302, 0.12, -0.12, -0.371][j],
          z + d,
        ),
    ),
  );
  function bone(nome, parent, t, t0) {
    const p = curve.getPointAt(t).sub(curve.getPointAt(t0));
    return fingers.joint(nome + ' ' + j, parent, p.x, p.y, p.z);
  }
  const start = curve.getPointAt(0.026);
  const a = fingers.joint('Falange ' + j, 0, start.x, start.y, start.z);
  const b = bone('Falange intermedia', a, 0.383, 0.026);
  const c = bone('Falange distale', b, 0.697, 0.383);
  sezione(palm, curve, rad, side, (t) => a + smooth(t, 0.26, 0.473) + smooth(t, 0.59, 0.779));
  // Rinforzo in cuoio cucito sulle nocche.
  palm.oval([guanto, 1.55], side * 37.61, y, -25.96 + d, 8.81, 8.66 * rad, 12.54, a, [0, 0.52 * side, 0]);
  for (let k = 0; k < 4; k++) {
    palm.box(
      ['vest', 1.36],
      side * (43.76 - 0.71 * k),
      y,
      -21.7 - 3.22 * k + d,
      2.61,
      10.14 * rad,
      2.03,
      0.72,
      [0, 0.46 * side, 0],
      a,
    );
  }
  return [a, b, c];
}

export function pollice(palm, side, fingers) {
  const curve = new T.CatmullRomCurve3(
    [
      [33, 18, 22],
      [33, 30, 17],
      [31, 41, 8],
      [29, 47, -5],
      [22, 49, -21],
      [16, 47, -29],
    ].map(([x, y, z]) => new V(side * x, y, z)),
  );
  const start = curve.getPointAt(0);
  const a = fingers.joint('Pollice', 0, start.x, start.y, start.z);
  const delta = curve.getPointAt(0.553).sub(start);
  const b = fingers.joint('Pollice distale', a, delta.x, delta.y, delta.z);
  sezione(palm, curve, 1.06, side, (t) => a + smooth(t, 0.434, 0.631), true);
  return [a, b];
}
