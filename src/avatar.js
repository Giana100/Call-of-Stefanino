// A self-contained, centimetre-scale portrait rig. Front is +Z.
// Shape and pigmentation of the head share the same surface coordinates.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const { cos, sin, abs, pow, max, min, PI, exp, sqrt } = Math,
  TAU = PI * 2;
const color = (c) => new T.Color(c),
  vec = (...v) => new T.Vector3(...v);
const tint = (c, k) => color(c).multiplyScalar(k);
const smooth = (a, b, x) => {
  let t = max(0, min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function sample(knots, t) {
  let j = 1;
  while (j < knots.length - 1 && knots[j][0] < t) ++j;
  const l = knots[j - 1],
    r = knots[j],
    f = max(0, min(1, (t - l[0]) / (r[0] - l[0])));
  return l.slice(1).map((a, k) => a + (r[k + 1] - a) * f);
}
function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  let o = new T.Mesh(geo, mat);
  o.position.set(x, y, z);
  parent.add(o);
  o.castShadow = o.receiveShadow = true;
  return o;
}
function box(o, m, x, y, z, w, h, d, r = 0) {
  return mesh(o, r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), m, x, y, z);
}
function egg(o, m, x, y, z, a, b, c, n = 12) {
  let geo = new T.SphereGeometry(1, n, Math.max(7, Math.round(n * 0.72)));
  return mesh(o, geo.scale(a, b, c), m, x, y, z);
}
function line(o, m, r, points, n = 9) {
  const path = new T.CatmullRomCurve3(points.map((p) => vec(...p)));
  return mesh(o, new T.TubeGeometry(path, n, r, 7, false), m);
}
function surface(o, m, cols, rows, fn, reverse = false) {
  const points = [],
    uv = [],
    indices = [],
    colors = [];
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i <= cols; i++) {
      const [x, y, z, c, u = i / cols, v = j / rows] = fn(i / cols, j / rows);
      points.push(x, y, z);
      uv.push(u, v);
      if (c) colors.push(c.r, c.g, c.b);
      if (i && j) {
        let b = i + j * (cols + 1),
          a = b - cols - 2;
        if (reverse) indices.push(a, b, a + 1, a, b - 1, b);
        else indices.push(a, a + 1, b, a, b, b - 1);
      }
    }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (colors.length) geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return mesh(o, geo, m);
}
// Cross-sections ordered bottom to top: y, half-width, depth radius, z centre, x centre.
function form(o, m, data, facets = 22, fold = 0) {
  return surface(o, m, facets, data.length - 1, (u, v) => {
    let [h, w, d, z = 0, x = 0] = data[Math.round(v * (data.length - 1))],
      a = u * TAU;
    const k = 1 + fold * (0.56 * sin(6 * a + 2 * h) + 0.44 * sin(13 * a + h));
    return [x + w * k * sin(a), h, z + d * k * cos(a)];
  });
}
function texture(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  paint(ctx);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function material(c, r = 0.72, metal = 0, extras = {}) {
  return new T.MeshStandardMaterial({ color: c, roughness: r, metalness: metal, ...extras });
}
function faceModel(head, p, mat, rng) {
  const { skin, rubber, iron, hair } = mat;
  const light = material('#ffffff', 0.65, 0, { vertexColors: true });
  const base = color(p.skin),
    pig = color(p.hairColor),
    rosy = base.clone().multiply(color('#ffb4ab'));
  const lip = rosy.clone().multiplyScalar(0.61);
  const hairline = [
    [0, 6.14],
    [0.41, 6.46],
    [0.79, 6.23],
    [0.95, 4.39],
    [1.18, 4.22],
    [1.29, 0.19],
    [1.43, 1.53],
    [1.76, 1.36],
    [1.97, -3.74],
    [2.39, -5.54],
    [PI, -5.9],
  ];
  const dims = [
    [-12.3, 0.3, 0.15, 4.9],
    [-11.85, 2.4, 2.8, 4.26],
    [-11.3, 3.59, 4.36, 3.48],
    [-10.47, 4.58, 5.86, 2.39],
    [-9.3, 5.68, 6.62, 1.67],
    [-8.1, 6.29, 7.15, 1.22],
    [-6.6, 6.55, 7.47, 0.91],
    [-5.3, 6.68, 7.76, 0.55],
    [-3.3, 7.05, 8.35, 0.04],
    [-2, 7.42, 8.99, -0.48],
    [-0.4, 7.44, 9.47, -0.99],
    [1.5, 7.27, 9.76, -1.07],
    [3, 7.4, 9.93, -1.05],
    [5.8, 7.55, 9.35, -1.35],
    [7.4, 7.31, 8.72, -1.57],
    [8.7, 6.64, 7.82, -1.62],
    [9.91, 5.43, 6.4, -1.42],
    [10.74, 3.74, 4.65, -1.4],
    [11.42, 1.98, 2.64, -1.64],
    [11.62, 0.015, 0.02, -1.67],
  ];
  const jaw = [0, 0.64, -0.57][p.face];
  function section(y) {
    const [w, d, z] = sample(dims, y);
    return [w * (1 + jaw * 0.17 * smooth(-4, -10, y)), d, z];
  }
  const gauss = (a, b) => exp(-a * a - b * b);
  function features(x, y) {
    x = abs(x);
    const E = (a, b, w, h) => gauss((x - a) / w, (y - b) / h);
    // Eye sockets, brow arch, temples and zygomatic bone
    let f =
      -1.04 * E(3.24, 0.05, 1.91, 1.27) +
      0.57 * E(2.87, 1.48, 2.32, 0.74) +
      0.54 * E(4.39, -1.93, 2.36, 1.27) -
      0.41 * E(5.31, -5.29, 1.43, 1.89) -
      0.23 * E(6.33, 1.71, 1.08, 1.81) +
      0.25 * E(0, 1.34, 1.26, 1.22);
    // Bridge, rounded tip, alae and philtrum
    f +=
      E(0, -2.53, 0.69 + 0.38 * smooth(1, -4, y), 3.15) * 1.48 * smooth(-5.48, -3.86, y) +
      0.98 * E(0, -3.75, 1.02, 0.95) +
      1.08 * E(1.13, -4.27, 0.61, 0.57) +
      0.31 * E(0, -4.69, 0.4, 0.5) -
      0.13 * E(0, -5.46, 0.21, 0.58);
    // Volume of the muzzle and lower lip
    let yc = -7.02 + 0.17 * pow(x / 2.6, 2);
    f +=
      0.36 * E(0, -6.21, 2.92, 1.93) +
      0.35 * E(0.54, yc + 0.26, 1.73, 0.244) +
      0.45 * E(0, yc - 0.405, 1.8, 0.37) -
      0.15 * E(0, -8.1, 1.76, 0.46) +
      0.73 * E(0, -9.8, 2.37, 1.39) -
      0.19 * E(2.42, -6.91, 0.41, 0.35);
    return f;
  }
  function front(x, y) {
    const [w, d, z] = section(y);
    return z + d * pow(max(0.001, 1 - (x / w) ** 2), 0.38) + features(x, y);
  }
  function skull(a, y) {
    let [w, d, z] = section(y),
      x = sin(a) * w,
      k = cos(a);
    return [x, y, k > 0 ? z + d * k ** 0.76 + features(x, y) * smooth(0.05, 0.46, k) : z + d * k];
  }
  function beardAt(x, y, a) {
    if (p.beard === 1) return 0;
    let f = smooth(-4.95, -5.7, y) * smooth(3.13, 2.02, x) * smooth(-6.69, -6.28, y);
    let ly = -8.82 + 0.092 * x * x + 1.28 * smooth(2.18, 3.7, x) + 5.32 * smooth(0.92, 1.43, a);
    f = max(f, smooth(ly + 0.31, ly - 0.88, y)) * smooth(1.89, 1.36, a);
    f = max(f, 0.81 * gauss((x - 2.33) / 0.51, (y + 6.97) / 1.3));
    return f * smooth(0.17, 0.8, abs(y + 7.07) + 0.116 * x * x);
  }
  surface(head, light, 156, 138, (u, v) => {
    const a = (u - 0.5) * TAU,
      y = -12.3 + 23.92 * v;
    let [x, yy, z] = skull(a, y),
      X = abs(x),
      A = abs(a);
    let E = (a, b, w, h) => gauss((X - a) / w, (y - b) / h) * smooth(1.53, 0.82, A);
    let yc = -7.02 + 0.17 * pow(X / 2.6, 2);
    let complexion = base
      .clone()
      .lerp(rosy, 0.26 * E(4.62, -2.84, 2.45, 1.52) + 0.44 * E(0, -4.22, 1.7, 0.9));
    const lipEdge = 0.44 + 0.14 * sin(min(PI, 3.4 * X));
    complexion.lerp(
      lip,
      0.88 *
        smooth(2.62, 1.72, X) *
        smooth(1, 0.73, A) *
        smooth(lipEdge + 0.09, lipEdge - 0.1, abs(y - yc - 0.02 + 0.15 * (y < yc))),
    );
    const occlude =
      0.57 * E(3.31, 0.1, 2.16, 1.34) +
      0.34 * E(0.6, -4.85, 1.56, 0.46) +
      0.32 * E(2.44, -6.93, 0.51, 0.35) +
      0.13 * E(0, -8.2, 2, 0.42);
    let stubble = beardAt(X, y, A);
    complexion.lerp(pig, p.beard === 2 ? stubble * (0.82 + 0.17 * rng()) : stubble * (0.13 + 0.43 * rng()));
    complexion.lerp(pig, smooth(0.6, 1.42, A) * smooth(1.86, 3.8, y) * 0.38);
    complexion.lerp(pig, smooth(-0.023, 0.1, y - sample(hairline, A)[0]));
    let fur = p.beard === 2 ? stubble * (0.41 + 0.155 * rng()) : 0;
    return [
      x + fur * sin(a),
      yy - 0.87 * fur,
      z + fur * cos(a),
      complexion.multiplyScalar(0.94 - occlude + 0.1 * rng()),
    ];
  });
  const lids = [],
    iris = material('#514635', 0.23),
    white = material('#c5bcb0', 0.33);
  const shadow = material(tint(p.skin, 0.36)),
    warm = material(tint(p.skin, 0.72));
  const ink = material('#211716'),
    glint = material('#f8f4ec', 0.24, 0, { emissive: 0x8e9187 });
  function stroke(m, width, pts, z = 0.04) {
    line(
      head,
      m,
      width,
      pts.map(([x, y]) => [x, y, front(x, y) + z]),
      18,
    );
  }
  stroke(
    material('#4a2522'),
    0.046,
    [
      [-2.42, -6.89],
      [-1.7, -6.94],
      [-0.73, -6.96],
      [0, -7.035],
      [0.73, -6.96],
      [1.73, -6.94],
      [2.42, -6.89],
    ],
    0.065,
  );
  for (const s of [-1, 1]) {
    let nostril = egg(head, shadow, 0.94 * s, -4.68, front(0.94, -4.68) + 0.02, 0.34, 0.103, 0.12);
    nostril.rotation.z = 0.19 * s;
    nostril.rotation.y = 0.32 * s;
    const ear = group(head, s * 7.39, -1.49, -0.58);
    ear.rotation.y = s * 0.84;
    ear.rotation.z = -0.15 * s;
    egg(ear, skin, 0, 0, 0, 1.25, 2.98, 0.73);
    egg(ear, warm, 0.19 * s, 0.19, 0.34, 0.86, 2.08, 0.51);
    egg(ear, shadow, -0.045 * s, -0.4, 0.54, 0.54, 1.07, 0.44);
    line(ear, skin, 0.19, [
      [-0.33 * s, -1, 0.9],
      [0.38 * s, 0.2, 0.87],
      [0.39 * s, 1.28, 0.77],
      [-0.15 * s, 1.48, 0.67],
    ]);
    // Each eye is an almond-shaped surface nested into the orbit.
    const eye = group(head, 0, 0, 0);
    lids.push(eye);
    const center = 3.26;
    function eyePoint(t, f) {
      const x = center + t * 1.5,
        y = 0.095 * t + (-0.405 + 0.94 * f) * pow(max(0, 1 - t * t), 0.72);
      const d = 0.08 + 0.46 * max(0, 1 - t * t) * sin(PI * f);
      return [s * x, y, front(x, y) + d];
    }
    for (let k = 0; k < 2; k++) {
      const edge = Array.from({ length: 17 }, (_, j) => eyePoint(j / 8 - 1, k));
      line(eye, k ? ink : warm, k ? 0.084 : 0.05, edge, 18);
    }
    // Iris conforms to the cornea, with a small painted catchlight.
    surface(
      eye,
      light,
      32,
      13,
      (u, v) => {
        let t = u * 2 - 1,
          [x, y, z] = eyePoint(t, v),
          d = Math.hypot(x - s * (center + 0.016), y - 0.126);
        return [
          x,
          y,
          z + 0.021,
          d < 0.267 ? color('#0c1010') : d < 0.52 ? iris.color : d < 0.628 ? ink.color : white.color,
        ];
      },
      s < 0,
    );
    let [x, y, z] = eyePoint(-0.109 * s, 0.769);
    egg(eye, glint, x, y, z + 0.089, 0.094, 0.081, 0.076, 8).castShadow = false;
    // Tapered eyebrow with a stronger medial end.
    surface(
      head,
      hair,
      25,
      4,
      (t, v) => {
        const x = 1.19 + 4.46 * t;
        const y = 0.99 + 1.11 * t - 0.94 * t ** 3 + (v - 0.5) * (0.76 - 0.66 * t) * smooth(-0.04, 0.1, t);
        return [s * x, y, front(x, y) + 0.055 + 0.08 * sin(v * PI)];
      },
      s < 0,
    );
  }
  iris.dispose();
  white.dispose();
  // Hair cap with a continuous, shaped temple and receding nape.
  function crown(a, t, lift = 0) {
    const A = abs(a);
    const edge = sample(hairline, A)[0];
    const y = edge + (11.62 - edge) * t,
      [x, , z] = skull(a, y);
    const body = p.hair === 1 ? 0.16 : p.hair === 2 ? 2.55 : 1.14;
    const extrude =
      0.173 +
      0.19 * smooth(1.57, 2.72, A) +
      lift +
      body * smooth(0.18, 0.82, t) * (0.51 + 0.49 * cos(a) * cos(a / 2));
    const yt = (0.048 + body * smooth(0.03, 0.95, t)) * (1 + 0.23 * sin(a) * sin(t * PI));
    return [x + sin(a) * extrude * (1 - t), y + yt, z + cos(a) * extrude * (1 - t)];
  }
  surface(head, light, 116, 38, (u, v) => {
    const a = (u - 0.5) * TAU,
      k = smooth(1.04, 1.52, abs(a)) * smooth(2.07, 1.5, abs(a)) * (1 - v);
    return [
      ...crown(a, v),
      pig
        .clone()
        .multiplyScalar(0.71 + rng() * 0.56)
        .lerp(base, 0.52 * k),
    ];
  });
  if (p.hair !== 1) {
    let count = p.hair === 2 ? 32 : 40;
    for (let i = 0; i < count; i++) {
      let start = -1.09 + (2.18 * (i + 0.4 * rng())) / count,
        wide = 0.061 + 0.045 * rng();
      let length = 0.47 + 0.39 * rng(),
        high = (0.12 + 0.24 * rng()) * (p.hair === 2 ? 3.7 : 1);
      const c = pig.clone().multiplyScalar(0.68 + rng() * 0.69);
      surface(head, light, 5, 10, (u, v) => {
        let a = start + wide * (2 * u - 1) * (1 - v * 0.83) + v * (p.hair === 2 ? 0.81 : 0.27);
        let h = sin(u * PI) * sin(v * PI) * high - 0.013;
        let pt = crown(a, 0.006 + length * v, h);
        pt[1] += h * v;
        pt[0] += v * v * 0.48;
        return [...pt, c];
      });
    }
  }
  if (p.accessory === 1) {
    const lens = material('#263d3a', 0.11, 0.26);
    for (const s of [-1, 1]) {
      const glasses = group(head, 3.78 * s, -0.29, 8.92);
      glasses.rotation.y = 0.37 * s;
      glasses.rotation.z = -0.047 * s;
      box(glasses, rubber, 0, 0, 0, 6.62, 3.88, 0.53, 0.25);
      box(glasses, lens, 0, -0.035, 0.285, 6.17, 3.35, 0.23, 0.11);
      box(glasses, iron, 2.94 * s, 0.92, 0.36, 0.59, 0.18, 0.08);
      line(head, rubber, 0.196, [
        [6.41 * s, 0.49, 7.96],
        [7.17 * s, 0.61, 7.42],
        [7.63 * s, 0.91, 1.12],
        [7.41 * s, 0.54, -1.88],
      ]);
    }
    box(head, rubber, 0, 0.61, 10.21, 3.02, 0.49, 0.54, 0.14);
  } else if (p.accessory === 2) {
    for (const s of [-1, 1]) {
      line(
        head,
        rubber,
        0.26,
        [
          [0, 14.2, -1],
          [6.43 * s, 12, -0.85],
          [8.89 * s, 7.1, -1],
          [9.34 * s, 0, -1],
        ],
        18,
      );
      const unit = group(head, 8.6 * s, -1.33, -1);
      egg(unit, rubber, 0, 0, 0, 2.6, 4.74, 3.61, 18);
      egg(unit, mat.web, s * 1.4, 0, 0, 1.89, 4.14, 3.15, 16);
      box(unit, iron, s * 3, 0, 0, 0.77, 4.14, 3.14, 0.34);
      box(unit, mat.accent, s * 3.41, 0.07, 0, 0.12, 2.13, 0.46);
    }
    const path = Array.from({ length: 15 }, (_, j) => {
      let a = (j / 14 - 0.5) * PI;
      return [8.91 * sin(a), 6.47 + 7.65 * cos(a), -1];
    });
    for (let o of [-1.3, -0.16, 0.95])
      line(
        head,
        rubber,
        0.72,
        path.map(([x, y, z]) => [x, y, z + o]),
        26,
      );
  } else {
    const unit = group(head, 7.69, -1.53, 0.21);
    egg(unit, rubber, 0, 0, 0, 1.14, 1.65, 1.41);
    egg(unit, iron, 0.61, 0, 0, 0.83, 1.01, 0.94);
    box(unit, mat.accent, 1.41, 0.06, 0.12, 0.097, 0.61, 0.25);
  }
  if (p.accessory !== 1) {
    line(
      head,
      iron,
      0.119,
      [
        [8.48, -1.81, 0.8],
        [8.61, -4.3, 3.83],
        [7.45, -6.31, 7.19],
        [4.47, -7.4, 9.65],
      ],
      19,
    );
    egg(head, rubber, 4.22, -7.44, 9.71, 1.04, 0.56, 0.57);
  }

  return lids;
}
// A woven cotton pattern, including an optional camouflage print.
// All maps are made locally so the wardrobe also works in the offline build.
function clothMap(rng, print) {
  let t = texture(256, 256, (ctx) => {
    ctx.fillStyle = '#eeeeee';
    ctx.fillRect(0, 0, 256, 256);
    if (print) {
      for (let j = 0; j < 64; j++) {
        let x = rng() * 256,
          y = rng() * 256;
        ctx.fillStyle = ['#897e6c', '#4d5147', '#fffcee', '#b4bbad'][j % 4];
        for (let f = 0; f < 9; f++) {
          let w = 4 + Math.floor(rng() * 5) * 3,
            h = 3 + Math.floor(rng() * 4) * 3;
          for (let i = -1; i <= 1; i++)
            for (let k = -1; k <= 1; k++) ctx.fillRect(x + 256 * i, y + 256 * k, w, h);
          x += Math.floor((rng() - 0.5) * 9) * 3;
          y += Math.floor((rng() - 0.46) * 4) * 3;
        }
      }
    }
    const image = ctx.getImageData(0, 0, 256, 256),
      d = image.data;
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        let f = 1.027 + (0.5 - rng()) * 0.17 + ((x + y) % 4 < 2 ? 0.035 : -0.073);
        for (let k = 0; k < 3; k++) d[(x + y * 256) * 4 + k] *= f;
      }
    ctx.putImageData(image, 0, 0);
  });
  t.repeat.set(print ? 2.1 : 3.2, 1);
  return t;
}
function buildTags(name, accent) {
  const t = texture(512, 104, (c) => {
    c.fillStyle = '#1c211f';
    c.fillRect(0, 0, 512, 104);
    c.strokeStyle = '#807966';
    c.lineWidth = 3;
    c.setLineDash([7, 6]);
    c.strokeRect(5, 5, 502, 94);
    c.textAlign = 'center';
    c.fillStyle = '#ece6cd';
    c.font = 'bold 65px Helvetica, Arial, sans-serif';
    c.fillText((name.trim() || 'STEFANINO').toUpperCase().slice(0, 24), 274, 76, 395);
    c.fillStyle = accent;
    c.fillRect(26, 20, 21, 64);
  });
  return t;
}
function uniform(p, rng) {
  const weave = clothMap(rng, false),
    print = p.outfit === 2 ? clothMap(rng, true) : weave;
  const textile = (color, map = weave) => material(color, 0.85, 0, { map, bumpMap: map, bumpScale: 0.012 });
  const tag = material('#efeada', 0.81, 0, { map: buildTags(p.name, p.accent) });
  return {
    skin: material(p.skin, 0.69),
    hair: material(tint(p.hairColor, 0.67), 0.73),
    black: material('#141919', 0.56),
    rubber: material('#202525', 0.78),
    iron: material('#697471', 0.38, 0.51),
    shirt: textile(p.cloth, print),
    rib: textile(tint(p.cloth, 0.67)),
    seam: textile(tint(p.cloth, 1.46)),
    web: textile(p.vest),
    loop: textile(tint(p.vest, 1.48)),
    bound: textile(tint(p.vest, 0.53)),
    glove: textile(p.gloves),
    pad: material(tint(p.gloves, 1.48), 0.52),
    accent: material(p.accent, 0.55, 0.12),
    ivory: material('#e9e7d4'),
    tag,
  };
}
function bootsAndBelt(root, p, m) {
  const { shirt, rib, web, loop, bound, rubber, iron, accent } = m;
  form(
    root,
    rib,
    [
      [80, 12, 6],
      [83, 17, 11],
      [89, 18.6, 13],
      [96, 16.8, 11.9],
      [103, 16.4, 11.8],
    ],
    26,
    0.022,
  );
  for (const s of [-1, 1]) {
    let leg = group(root, 10.17 * s, 83, -0.18);
    leg.rotation.z = 0.132 * s;
    form(
      leg,
      shirt,
      [
        [-33, 7, 7],
        [-31, 7.6, 8],
        [-29, 7.3, 8.1],
        [-23, 8.65, 9],
        [-19, 8.17, 9.1],
        [-12, 9.03, 10.23],
        [-4, 9.45, 11.16],
        [1, 9.62, 11.37],
        [6, 9.28, 10.6],
        [10, 7.5, 9],
      ],
      19,
      0.035,
    );
    line(leg, rib, 0.19, [
      [7.12 * s, 8, 6.2],
      [6.7 * s, 1, 7.86],
      [7 * s, -8, 6.7],
      [6.78 * s, -29, 4.2],
    ]);
    const pack = group(leg, 8.3 * s, -9.6, 3.03);
    pack.rotation.y = s * 1.17;
    box(pack, rib, 0, 0, 0, 11.91, 13.7, 3.7, 0.77);
    box(pack, shirt, 0, 0.96, 2.06, 11.43, 12.52, 2.21, 0.66);
    box(pack, rib, 0, 5.31, 3.26, 11.66, 4.31, 1.15, 0.51);
    box(pack, bound, 0, 5.56, 3.85, 4.1, 1.45, 0.19);
    line(leg, rib, 0.097, [
      [-1 * s, -7, 10.9],
      [-4 * s, -6.6, 10.26],
      [-7 * s, -7.2, 6.9],
    ]);
    box(leg, web, 4.23 * s, 4.5, 9.87, 2.24, 7.7, 1.21, 0.29).rotation.z = s * 0.37;
    let pack2 = group(root, 14.73 * s, 92.9, 8.26);
    pack2.rotation.y = 0.88 * s;
    pack2.rotation.z = -0.09 * s;
    box(pack2, rubber, 0, 0, 0, 8, 8.4, 3.9, 0.78);
    box(pack2, web, 0, 0, 1.6, 7.2, 8.08, 3.42, 0.78);
    box(pack2, loop, 0, 2.47, 3.15, 7.4, 3.02, 1.13, 0.49);
    box(pack2, bound, 0, 0, 3.93, 1.76, 6.03, 0.51, 0.21);
    box(pack2, iron, 0, 0, 4.32, 2.22, 1.2, 0.65, 0.2);
  }
  form(
    root,
    bound,
    [
      [93, 17.72, 12.63],
      [93.5, 17.92, 12.95],
      [98.2, 17.91, 12.95],
      [98.5, 17.72, 12.56],
    ],
    46,
  );
  for (let j = 1; j < 19; j++) {
    const a = (TAU * j) / 20,
      bag = group(root, 17.75 * sin(a), 95.86, 12.89 * cos(a));
    bag.rotation.y = a;
    box(bag, j % 4 === 0 ? loop : web, 0, 0, 0, 2.53, 5.32, 0.93, 0.23);
  }
  box(root, rubber, 0, 95.75, 12.86, 9.15, 4.84, 1.82, 0.44);
  box(root, iron, 0, 95.75, 13.66, 7.72, 4.38, 0.74, 0.27);
  box(root, bound, 0, 95.75, 14.04, 6.76, 3.66, 0.68, 0.27);
  for (let s of [-1, 1]) box(root, iron, s * 3.28, 95.75, 14.39, 0.62, 1.58, 0.33, 0.14);
  box(root, accent, 0, 95.75, 14.41, 2.69, 0.64, 0.08);
}
function glove(o, s, p, m) {
  const { glove, pad, bound, accent, iron } = m;
  // A neutral, partly curled hand. Local X faces outside of palm on each side.
  form(
    o,
    glove,
    [
      [-9.44, 1.67, 3.37, 0.15],
      [-7.71, 2.24, 4.72, 0.29],
      [-4.6, 2.08, 4.61],
      [-0.4, 2.28, 3.78],
      [2.3, 2.05, 3.2],
    ],
    16,
    0.036,
  );
  form(
    o,
    bound,
    [
      [-2.55, 2.31, 4.03],
      [0.23, 2.82, 4.22],
      [1.33, 2.69, 4.02],
    ],
    16,
  );
  box(o, pad, s * 2.16, -3.93, 0, 1.31, 4.51, 6.61, 0.61);
  for (let i = 0; i < 4; i++) {
    const z = 3.21 - 2.16 * i,
      len = [3.58, 3.86, 3.54, 2.85][i];
    let knuckle = group(o, s * 0.26, -7.68 + (i === 3 ? 0.7 : 0), z);
    knuckle.rotation.z = -s * (0.11 + i * 0.021);
    egg(knuckle, pad, s * 1.63, 0.15, 0.05, 0.84, 1.58, 1.07, 10);
    form(
      knuckle,
      glove,
      [
        [-len - 0.19, 0.91, 0.91],
        [-len + 0.31, 1.07, 1.03],
        [-0.85, 1.21, 1.05],
        [0.47, 1.16, 1.09],
      ],
      11,
    );
    box(knuckle, pad, s * 0.95, -2.37, 0.07, 0.57, 1.7, 1.58, 0.25);
    let joint = group(knuckle, 0.05, -len, 0);
    joint.rotation.z = -s * (0.65 + 0.088 * i);
    egg(joint, glove, 0, -1.05, 0, 1.02, 2.43, 1.01, 10);
    egg(joint, pad, 1.14 * s, -0.4, 0.03, 0.28, 0.77, 0.73, 9);
    egg(joint, glove, -s * 0.75, -3.11, 0, 1.03, 1.67, 0.89, 10).rotation.z = -0.58 * s;
  }
  egg(o, glove, -s * 1.58, -5.32, 3.73, 1.74, 3.85, 1.7).rotation.x = -0.4;
  egg(o, glove, -s * 2.65, -8.41, 4.56, 1.24, 2.3, 1.15).rotation.z = -s * 0.39;
  box(o, accent, s * 2.89, -3, 1.43, 0.11, 0.69, 1.73, 0.04);
  if (s === 1) {
    form(
      o,
      m.rubber,
      [
        [2.42, 3.41, 4.34],
        [5.38, 3.58, 4.44],
      ],
      19,
    );
    let watch = group(o, s * 2.55, 3.74, 2.23);
    watch.rotation.y = s * 1.04;
    box(watch, m.rubber, 0, 0, 0, 5.61, 5.4, 1.49, 0.69);
    box(watch, iron, 0, 0, 0.81, 4.54, 4.21, 0.55, 0.24);
    box(watch, m.black, 0, 0, 1.11, 3.97, 3.55, 0.38, 0.17);
    box(watch, accent, -0.41, 0.32, 1.35, 2.56, 0.29, 0.04);
    box(watch, accent, -0.66, -0.43, 1.35, 1.95, 0.26, 0.04);
  }
}
function arm(torso, s, p, m) {
  const { skin, shirt, rib, seam, web, loop, rubber, accent } = m;
  let o = group(torso, 21.4 * s, 42, -0.88);
  o.rotation.z = s * 0.177;
  // Shoulder to elbow and overlapping cloth folds at the joint.
  if (p.outfit === 1) {
    form(
      o,
      skin,
      [
        [-34, 4.22, 3.91],
        [-30, 5.04, 5.64],
        [-24, 5.21, 6.13],
        [-17, 6.73, 7.25, 1.04],
        [-12, 6.92, 7.1],
        [-8, 6.36, 6.81],
      ],
      18,
    );
    form(
      o,
      shirt,
      [
        [-14.8, 7.27, 8.35],
        [-10, 7.86, 8.48],
        [-7.51, 7.48, 8.5],
        [-2, 8.31, 9.18],
        [3, 7.55, 8.9],
        [6, 5.94, 6.32],
        [8.13, 1, 2],
      ],
      20,
      0.024,
    );
    form(
      o,
      rib,
      [
        [-15.49, 7.39, 8.72],
        [-13.67, 7.58, 8.89],
      ],
      22,
    );
  } else {
    form(
      o,
      shirt,
      [
        [-33, 4.91, 5.5],
        [-31, 5.63, 6.01],
        [-29, 6.51, 6.29],
        [-27.9, 5.84, 5.8],
        [-25.3, 6.41, 6.84],
        [-23.73, 6.03, 6.55],
        [-19, 6.82, 7.28],
        [-15.6, 7.5, 7.82],
        [-10.6, 7.31, 8.31],
        [-5.86, 8.05, 8.68],
        [0.7, 8.23, 8.8],
        [4.64, 7.27, 8.29],
        [7.35, 4.65, 5.06],
        [8, 0.71, 0.92],
      ],
      20,
      0.042,
    );
    const elbow = group(o, 0, -28.31, -5.87);
    box(elbow, rib, 0, 0, 0, 8.74, 11.37, 2.44, 1.13);
    for (let j = -1; j <= 1; j++) box(elbow, web, 0, j * 2.67, -1.24, 7.26, 2.24, 0.89, 0.42);
    line(o, rib, 0.16, [
      [5.56 * s, -25, 2.68],
      [5.83 * s, -19.34, 3.97],
      [6.72 * s, -11, 3.21],
      [7.51 * s, -7, 2.04],
    ]);
    form(
      o,
      web,
      [
        [-18.41, 7.66, 8.1],
        [-16.66, 7.74, 8.26],
      ],
      23,
    );
  }
  const patch = group(o, s * 6.07, -6, 4.82);
  patch.rotation.y = s * 0.95;
  box(patch, rib, 0, 0, 0, 10.42, 12.14, 1.98, 0.64);
  box(patch, web, 0, -0.1, 1.09, 9.81, 10.96, 0.86, 0.37);
  box(patch, rubber, 0, -0.42, 1.58, 8.02, 5.56, 0.32, 0.12);
  if (s === 1) {
    ['#36715c', '#f4e7d0', '#c55540'].forEach((c, i) =>
      box(patch, material(c), 2.36 * (i - 1), -0.42, 1.82, 2.36, 4.52, 0.16),
    );
  } else {
    for (let k = 0; k < 3; k++)
      box(patch, accent, 1.77 * (k - 1), -0.4, 1.81, 0.94, 3.32, 0.1).rotation.z = -0.42;
  }
  box(patch, loop, 0, 3.22, 1.61, 9.73, 1.33, 0.79, 0.21);
  box(patch, seam, 2.65 * s, 3.2, 2.14, 0.51, 2.57, 0.55, 0.19);
  const f = group(o, 0, -30.06, -0.7);
  f.rotation.x = -0.355 - (s === 1 ? 0.068 : 0);
  f.rotation.z = -s * 0.26;
  if (p.outfit === 1) {
    form(
      f,
      skin,
      [
        [-26, 2.63, 3.35],
        [-20, 3.43, 4.15],
        [-12.2, 4.83, 5.11],
        [-7.96, 5.66, 5.62],
        [-4.21, 5.6, 5.71],
        [1, 4.9, 5.08],
        [3, 4.14, 4],
      ],
      20,
    );
  } else {
    form(
      f,
      shirt,
      [
        [-25, 3.56, 4.11],
        [-21, 4.03, 4.68],
        [-18.41, 4.78, 5],
        [-17, 4.49, 4.73],
        [-12.61, 5.54, 5.82],
        [-8.81, 5.87, 6.03],
        [-6.36, 6.6, 6.28],
        [-4.12, 6.05, 5.95],
        [-2, 6.57, 6.51],
        [2, 5.54, 5.9],
      ],
      19,
      0.053,
    );
    form(
      f,
      rib,
      [
        [-25.2, 3.74, 4.55],
        [-22.27, 4.29, 4.9],
      ],
      18,
    );
    const cuff = group(f, s * 4.07, -12.3, 3.26);
    cuff.rotation.y = s * 0.91;
    box(cuff, rib, 0, 0, 0, 6.86, 11.73, 1.57, 0.64);
    for (let j = -1; j <= 1; j++) box(cuff, web, 0, j * 2.63, 0.81, 5.61, 1.49, 0.65, 0.26);
  }
  const hand = group(f, 0, -25.65, 0.31);
  hand.rotation.z = -0.072 * s;
  hand.rotation.y = s * 0.24;
  glove(hand, s, p, m);
  return o;
}
function chest(root, p, m) {
  const { skin, shirt, rib, web, loop, bound, rubber, iron, accent, seam } = m;
  let o = group(root, 0, 99, 0);
  form(
    o,
    shirt,
    [
      [-1.61, 16.73, 12.26],
      [1, 17.61, 12.66],
      [2.32, 18.81, 13.21],
      [4.94, 17.75, 12.66],
      [8.81, 18.41, 12.61],
      [11.33, 17.81, 12.41],
      [21, 18.62, 12.51],
      [31.2, 21.27, 13.34],
      [38, 22.24, 13.65],
      [42, 22.16, 12.27],
      [46.5, 20.6, 10.05],
      [49, 16.7, 8.75],
      [52, 7.92, 6.69],
    ],
    30,
    0.028,
  );
  form(
    o,
    skin,
    [
      [45.74, 7.86, 8.03],
      [51, 6.01, 6.87],
      [56, 5.38, 6.14, -0.82],
      [62, 5.46, 5.97, -1.1],
      [65, 5.46, 5.41, -1.57],
    ],
    25,
  );
  form(
    o,
    rib,
    [
      [45.31, 10.2, 10.17],
      [49.68, 9.51, 9.31],
      [52, 8.33, 8.63],
      [52.8, 6.04, 6.55],
    ],
    30,
    0.021,
  );
  form(
    o,
    bound,
    [
      [50.9, 8.96, 9],
      [51.22, 9.16, 9.15],
      [51.74, 8.73, 8.93],
    ],
    28,
    0.015,
  );
  box(o, rubber, 0, 45.41, 10.19, 1.03, 11.8, 1.07, 0.19).rotation.x = -0.235;
  box(o, iron, 0, 48.71, 9.99, 0.92, 2.05, 0.38, 0.14).rotation.x = -0.235;
  if (p.gear === 2) {
    box(o, bound, 0, 29, -16.24, 32, 43, 16.31, 3.76);
    box(o, web, 0, 25, -23, 28.51, 33, 9.41, 3.47);
    box(o, loop, 0, 44, -22.4, 30, 11.3, 10.3, 2.65);
    for (let s of [-1, 1]) {
      box(o, rubber, 9 * s, 28, -27.71, 2.8, 35.56, 1.25, 0.45);
      box(o, iron, 9 * s, 37, -28.7, 3.91, 4.12, 1.3, 0.49);
      box(o, bound, 16.3 * s, 23, -17.43, 6.23, 23, 11.6, 1.57);
    }
  }
  if (p.gear !== 1) {
    // Fitted protective shell. Piping and binding follow the shell.
    form(
      o,
      bound,
      [
        [5.42, 18.93, 13.84],
        [6.45, 19.62, 14.11],
        [16, 19.68, 14.13],
        [29, 21.64, 14.62],
        [34, 22.31, 14.69],
        [39.4, 20.35, 13.98],
        [43, 17.58, 13.23],
        [44.35, 15.06, 12.19],
      ],
      30,
    );
    box(o, web, 0, 23.9, 11.36, 27.62, 35.22, 8.03, 1.86);
    box(o, web, 0, 24.9, -12.46, 26.7, 33.65, 6, 2.31);
    if (p.gear !== 2) {
      box(o, bound, 0, 34.41, -15.62, 20.6, 6.74, 1.43, 0.58);
      box(o, loop, 0, 34.41, -16.38, 19.61, 5.21, 0.86, 0.31);
      for (let i = -1; i <= 1; i++)
        box(o, accent, i * 1.6, 34.41, -16.86, 0.89, 3.53, 0.23, 0.09).rotation.z = 0.43;
    }
    box(o, bound, 0, 29.17, 15.59, 26.82, 20.44, 1.12, 0.52);
    box(o, loop, 0, 29.29, 15.86, 25.81, 19.92, 1.13, 0.52);
    for (const s of [-1, 1]) {
      box(o, web, 12.91 * s, 21.4, 16, 1.21, 26, 1.4, 0.36);
      box(o, loop, 11.51 * s, 37.68, 15.56, 1.91, 10.56, 1.4, 0.42).rotation.z = 0.21 * s;
    }
    for (const f of [1, -1]) {
      for (let j = 0; j < 5; j++) {
        const y = 12.1 + 3.53 * j;
        let z = f === 1 ? 16.64 : -15.72;
        box(o, bound, 0, y, z, 25.61, 2.17, 0.62, 0.14);
        for (let k = -3; k <= 3; k++) box(o, web, k * 3.58, y, z + 0.34 * f, 3.32, 1.91, 0.55, 0.19);
      }
    }
    for (let k = -1; k <= 1; k++) {
      let pouch = group(o, k * 8.38, 13, 17.17);
      box(pouch, bound, 0, 0, 0.77, 7.91, 13, 3.41, 0.82);
      box(pouch, web, 0, 0.03, 2.27, 7.41, 12.44, 3.01, 0.77);
      box(pouch, bound, 0, 3.83, 3.87, 7.89, 5.33, 1.22, 0.49);
      box(pouch, loop, 0, 4.22, 4.47, 7.64, 4.15, 0.93, 0.33);
      box(pouch, bound, 0, 2.08, 4.93, 1.56, 7.02, 0.62, 0.13);
      box(pouch, k === 0 ? accent : iron, 0, 0.31, 5.33, 1.58, 0.67, 0.28);
    }
  } else {
    for (let y of [10, 31])
      form(
        o,
        web,
        [
          [y - 1.92, y === 10 ? 18.64 : 21.86, 14.53],
          [y + 1.92, y === 10 ? 19.22 : 22.44, 14.63],
        ],
        30,
      );
    box(o, rubber, 0, 31, 14.74, 6.52, 4.31, 1.37, 0.43);
    box(o, iron, 0, 31, 15.5, 4.2, 3.41, 0.26, 0.11);
    box(o, seam, 0, 20.2, 13.07, 0.31, 22.3, 0.54);
  }
  for (let s of [-1, 1]) {
    // Sewn shoulder straps follow a curved cross-section, front to back.
    const path = [
      [14, 10, 10.96],
      [14.7, 24, 12.37],
      [13.76, 38, 12.91],
      [13.91, 43.2, 10.5],
      [14.33, 47.82, 7.88],
      [14.3, 49.91, 2.65],
      [14.27, 50.34, -3.47],
      [14.11, 47.3, -8.28],
      [14.09, 39, -11.1],
      [14.36, 27, -12.49],
      [13.7, 9, -11.11],
    ];
    let curve = new T.CatmullRomCurve3(path.map(([x, y, z]) => vec(s * x, y, z)));
    surface(o, web, 12, 32, (u, v) => {
      const a = TAU * u,
        d = curve.getTangent(v),
        b = curve.getPoint(v);
      return [b.x + 3.66 * sin(a), b.y - d.z * 2.27 * cos(a), b.z + d.y * 2.27 * cos(a)];
    });
    line(
      o,
      loop,
      0.203,
      path.map(([x, y, z], j) => [
        s * (x + 2.63),
        y + (j > 2 && j < 7 ? 1.31 : 0),
        z + (j >= 7 ? -1.42 : 1.42),
      ]),
      26,
    );
    for (let y of [20, 25, 30]) {
      let side = group(o, s * 18.11, y, 6.07);
      side.rotation.y = s;
      box(side, bound, 0, 0, 0.31, 7.54, 3.44, 1.03, 0.42);
    }
    const buckle = group(o, s * 13.94, 41.48, 13.73);
    buckle.rotation.x = -0.4;
    box(buckle, rubber, 0, 0, 0, 6.66, 6.01, 2.15, 0.57);
    box(buckle, loop, 0, 0, 1.03, 4.81, 5.6, 1.35, 0.52);
    box(buckle, iron, 0, 0, 1.7, 5.47, 1.08, 0.66, 0.25);
    box(buckle, accent, 0, 1.39, 1.87, 3.29, 0.57, 0.17);
  }
  const rank = group(o, -7.08, 33.39, p.gear === 1 ? 15.5 : 16.57);
  box(rank, rubber, 0, 0, 0, 7.71, 6.39, 0.89, 0.33);
  for (let i = -1; i <= 1; i++)
    box(rank, accent, i * 1.61, 0, 0.61, 0.91, 3.39, 0.29, 0.13).rotation.z = -0.43;
  const name = group(o, 4.31, 34.11, p.gear === 1 ? 15.46 : 16.78);
  box(name, bound, 0, 0, 0, 14.41, 3.57, 0.77, 0.29);
  mesh(name, new T.PlaneGeometry(13.86, 3.07), m.tag, 0, 0, 0.399).castShadow = false;
  // Clip and coiled wire from the shoulder.
  const clip = group(o, 13.92, 29.97, 15.71);
  clip.rotation.z = -0.19;
  box(clip, rubber, 0, 0, 0, 5.81, 8.25, 4.38, 1.07);
  box(clip, iron, 0, 0.16, 2.01, 5.04, 6.13, 1.27, 0.51);
  for (let j = -2; j <= 2; j++) box(clip, rubber, 0, j * 0.82, 2.68, 3.21, 0.46, 0.28, 0.13);
  box(clip, accent, 0, 3.57, 2.04, 2.11, 0.68, 0.65, 0.17);
  line(
    o,
    rubber,
    0.278,
    [
      [15.41, 32, 16.22],
      [16.76, 37.32, 14.61],
      [17.71, 42.83, 8.57],
      [17.68, 47.77, 5.6],
      [16.64, 50.38, 1.7],
      [13.45, 48.96, -7.47],
    ],
    25,
  );
  return o;
}
// Combine rigid parts per joint and material. Only seven transforms are animated.
function batch(joint, children) {
  const bags = new Map(),
    keep = new Set(children);
  joint.updateWorldMatrix(true, true);
  const inv = joint.matrixWorld.clone().invert(),
    matrix = new T.Matrix4();
  function collect(o) {
    if (keep.has(o)) return;
    if (o.isMesh) {
      if (o.visible) {
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
        g.applyMatrix4(matrix.multiplyMatrices(inv, o.matrixWorld));
        if (!bags.has(o.material)) bags.set(o.material, []);
        bags.get(o.material).push(g);
      }
      o.geometry.dispose();
    }
    for (const c of o.children) collect(c);
  }
  for (const c of joint.children) collect(c);
  for (const c of joint.children.slice()) if (!keep.has(c)) joint.remove(c);
  for (const [m, list] of bags) {
    const geometry = mergeGeometries(list);
    const part = mesh(joint, geometry, m);
    part.castShadow = m.name !== 'badge';
    for (const g of list) g.dispose();
  }
}
function clearGeometry(root) {
  const textures = new Set(),
    materials = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    materials.add(o.material);
    if (o.material.map) textures.add(o.material.map);
  });
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
  root.clear();
}
const defaults = {
  name: 'Stefanino',
  skin: '#c68a63',
  hairColor: '#362a25',
  cloth: '#48554a',
  vest: '#293533',
  gloves: '#23292a',
  accent: '#eab259',
  face: 0,
  hair: 0,
  beard: 0,
  outfit: 0,
  accessory: 0,
  gear: 0,
};
export function createAvatar(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0, 0);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.19;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(22, 1, 5, 850);
  const root = group(scene),
    light = (x, y, z, c, k) => {
      const l = new T.DirectionalLight(c, k);
      l.position.set(x, 138 + y, z);
      l.target.position.set(0, 135, 0);
      scene.add(l, l.target);
      return l;
    };
  scene.add(new T.HemisphereLight(0xe3f4ff, 0xb09784, 1.57));
  const key = light(-88, 73, 102, 0xffdfbb, 3.11);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -84, right: 84, top: 84, bottom: -84, near: 12, far: 340 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.00031;
  key.shadow.normalBias = 0.132;
  key.shadow.radius = 2.35;
  light(102, 51, -116, 0xacddfa, 4.43);
  light(-65, 42, -151, 0xffc383, 2.12);
  light(78, 10, 102, 0xcfdfff, 0.74);
  let yaw = -0.295,
    yawGoal = yaw,
    zoom = 0,
    zoomGoal = 0,
    drag = null;
  let time = 0,
    lastW = 0,
    lastH = 0,
    head,
    shoulders,
    eyes,
    torso,
    materialSet,
    prev = null,
    closed = false;
  let blink = 2.74,
    headTurn = 0.107;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || closed || (w === lastW && h === lastH)) return;
    lastW = w;
    lastH = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75, 1440 / h));
    renderer.setSize(w, h, false);
  }
  function customize(profile = {}) {
    if (closed) return;
    let p = { ...defaults, ...profile };
    for (const k of ['skin', 'cloth', 'gloves', 'hairColor', 'vest', 'accent'])
      if (!p[k]) p[k] = defaults[k];
    for (const k of ['face', 'hair', 'beard', 'outfit', 'accessory', 'gear'])
      p[k] = Math.max(0, Math.min(2, p[k] | 0));
    p.name = String(p.name || 'Stefanino');
    if (prev && Object.keys(defaults).every((k) => k === 'name' || p[k] === prev[k])) {
      if (p.name !== prev.name) {
        const m = materialSet.tag;
        m.map.dispose();
        m.map = buildTags(p.name, p.accent);
      }
      prev = p;
      return;
    }
    prev = p;
    clearGeometry(root);
    let seed = 83;
    const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const m = (materialSet = uniform(p, rng));
    m.tag.name = 'badge';
    bootsAndBelt(root, p, m);
    torso = chest(root, p, m);
    shoulders = [arm(torso, -1, p, m), arm(torso, 1, p, m)];
    head = group(torso, 0, 66, 1.35);
    eyes = faceModel(head, p, m, rng);
    batch(root, [torso]);
    batch(torso, [...shoulders, head]);
    for (const o of shoulders) batch(o, []);
    batch(head, eyes);
    for (const eye of eyes) batch(eye, []);
  }
  function down(e) {
    if (e.button !== 0 || drag) return;
    drag = { id: e.pointerId, x: e.clientX };
    canvas.setPointerCapture?.(e.pointerId);
    canvas.style.cursor = 'grabbing';
  }
  function move(e) {
    if (!drag || drag.id !== e.pointerId) return;
    yawGoal += ((e.clientX - drag.x) * 5.4) / Math.max(250, lastW);
    drag.x = e.clientX;
  }
  function end(e) {
    if (!drag || drag.id !== e.pointerId) return;
    drag = null;
    canvas.style.cursor = 'grab';
  }
  function wheel(e) {
    e.preventDefault();
    zoomGoal = T.MathUtils.clamp(zoomGoal - e.deltaY * (e.deltaMode === 1 ? 0.067 : 0.00198), 0, 1);
  }
  function reset() {
    zoomGoal = 0;
    yawGoal = Math.round(yaw / TAU) * TAU - 0.295;
  }
  const events = {
    pointerdown: down,
    pointermove: move,
    pointerup: end,
    lostpointercapture: end,
    pointercancel: end,
    wheel,
    dblclick: reset,
  };
  for (const [k, f] of Object.entries(events)) canvas.addEventListener(k, f, { passive: false });
  canvas.style.touchAction = 'none';
  canvas.style.cursor = 'grab';
  function update(dt) {
    if (closed) return;
    resize();
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    if (!head) customize();
    dt = T.MathUtils.clamp(dt || 0, 0, 0.08);
    time += dt;
    yaw += (yawGoal - yaw) * (1 - exp(-dt * 22));
    zoom += (zoomGoal - zoom) * (1 - exp(-dt * 11));
    let breath = sin(2.06 * time + 0.31 * sin(time * 0.64)),
      drift = sin(time * 0.86 + 0.22);
    root.rotation.y = yaw + 0.017 * drift;
    root.position.x = 0.57 * drift;
    torso.rotation.z = 0.008 * drift;
    torso.rotation.x = -0.012 + 0.005 * breath;
    torso.scale.set(1 + 0.004 * breath, 1 + 0.0065 * breath, 1 + 0.012 * breath);
    headTurn +=
      (0.077 + 0.074 * sin(time * 0.72) + 0.032 * sin(time * 2.1) - headTurn) * (1 - exp(-dt * 3.2));
    head.rotation.set(0.026 + 0.016 * sin(time * 1.48), headTurn, -0.033 + 0.022 * sin(time * 0.91));
    for (let i = 0; i < 2; i++) {
      const a = shoulders[i],
        s = i * 2 - 1;
      a.rotation.x = 0.055 + 0.023 * sin(time * 1.22 + i * 2);
      a.rotation.z = s * (0.177 + 0.012 * breath + 0.006 * drift * s);
    }
    if (time > blink + 0.14) blink = time + 2.2 + 2.67 * (1 + sin(time * 5)) * 0.5;
    for (const e of eyes) e.scale.y = max(0.021, 1 - 0.98 * exp(-((time - blink) ** 2) / 0.0024));
    const size = max(116 - 69 * zoom, (75 - 32 * zoom) / camera.aspect),
      mid = 125.5 + 33.8 * zoom;
    camera.position.set(0, mid + 12 - 8 * zoom, (size * 0.5) / Math.tan((camera.fov * PI) / 360));
    camera.lookAt(0, mid, 0);
    renderer.render(scene, camera);
  }
  function dispose() {
    if (closed) return;
    closed = true;
    for (const [k, f] of Object.entries(events)) canvas.removeEventListener(k, f);
    clearGeometry(root);
    key.shadow.dispose();
    renderer.dispose();
  }
  resize();
  return { customize, resize, update, dispose };
}
