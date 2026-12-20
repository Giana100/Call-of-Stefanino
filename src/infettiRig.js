import * as T from 'three';
import { scalaOttica, stadio } from './render/ottica.js';
const fasceInfetti = [10, 25, 50, 100];
import { segmenti, articolazioni } from './moto/Segmenti.js';
import { Branco } from './moto/Branco.js';
import { Posa, smooth } from './moto/Archivio.js';
import { RagdollPool } from './sistemi/RagdollPool.js';
import { abiti, headwear, tags } from './sistemi/Varianti.js';
import { ORDA } from './sistemi/bilanciamento.js';
import { attributo, identita, epidermide } from './render/epidermide.js';
import { lineamenti } from './render/lineamenti.js';
import { faceModel, avatarDefaults } from './avatar.js';

const { sin, cos, abs, pow, PI, min, max, exp } = Math;
const palette = [
  [0x804442, 0x404951, 0x382922],
  [0x3a6563, 0x403f36, 0x281f18],
  [0x81876c, 0x5b6060, 0x453932],
  [0x887552, 0x383833, 0x261e1c],
  [0x476588, 0x545445, 0x3b2116],
  [0x654853, 0x38363a, 0x665340],
  [0xaea793, 0x5b5141, 0x443733],
].map((row) => row.map((c) => new T.Color(c)));
const skins = [0xa6a288, 0xa6ac9b, 0x837461, 0x6b715d, 0xbfb395].map((c) => new T.Color(c));
const shadeGround = new T.Color(0x080808),
  pale = new T.Color(0xc9cb9f),
  white = new T.Color(0xffffff);
const colors = {
  campanaro: [0x53535e, 0x33363d, 0x999387],
  merenda: [0xa39d8c, 0x5c4732, 0x532e22],
  edicola: [0x3d6675, 0x3e4342, 0x422521],
  nebbia: [0x534772, 0x3b3245, 0xaaa5ad],
};
for (const k in colors) colors[k] = colors[k].map((c) => new T.Color(c));

// Build once in centimetres, with normals and variation baked per vertex.
// All members share these joint meshes, across outfits, gait and scale.
class Tailor {
  constructor(near = true) {
    this.near = near;
    this.v = [];
    this.c = [];
    this.i = [];
  }
  add(x, y, z, c, k = 1) {
    this.v.push(x, y, z);
    this.c.push(c.r * k, c.g * k, c.b * k);
  }
  // Section = height, width, depth, offset Z, offset X, optional tint.
  tube(sections, tint = 0xffffff, n = 12, wrinkle = 0, ragged = 0) {
    n = this.near ? n : max(5, Math.ceil(n * 0.52));
    const first = this.v.length / 3;
    for (let j = 0; j < sections.length; j++) {
      const [y, w, d, z = 0, x = 0, color = tint] = sections[j];
      const dye = new T.Color(color);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * PI;
        const wobble = 1 + wrinkle * (0.55 * sin(6 * a + y * 0.56) + 0.47 * sin(11 * a - y * 1.28));
        const grime = wrinkle ? 0.91 + 0.078 * sin(2.7 * y + a * 7) + 0.082 * cos(5 * a - y * 0.97) : 1;
        const tear = j < 2 ? ragged * (0.36 - 0.36 * cos(i * 5.3) + 0.15 * sin(i * 8.7)) : 0;
        this.add(x + w * wobble * sin(a), y - tear, z + d * wobble * cos(a), dye, grime);
        if (j > 0) {
          const u = first + (j - 1) * n + i,
            v = first + (j - 1) * n + ((i + 1) % n);
          this.i.push(u, v, u + n, u + n, v, v + n);
        }
      }
    }
    const last = first + n * (sections.length - 1);
    for (let j = 1; j < n - 1; j++)
      this.i.push(first, first + j + 1, first + j, last, last + j, last + j + 1);
    return this;
  }
  // Ellipsoids, welts and rivets share the same topology generator.
  oval(x, y, z, w, h, d, c, n = 10, rows = 6) {
    const arr = [];
    if (!this.near) rows = 4;
    for (let j = 0; j <= rows; j++) {
      const a = PI * (j / rows - 0.5),
        factor = max(0.003, cos(a));
      arr.push([y + h * sin(a), w * factor, d * factor, z, x]);
    }
    return this.tube(arr, c, n);
  }
  mesh(geo, mat, transform) {
    const start = this.v.length / 3;
    const tint = mat.color,
      colors = geo.attributes.color,
      p = geo.attributes.position;
    const vertex = new T.Vector3(),
      color = new T.Color();
    for (let i = 0; i < p.count; i++) {
      vertex.fromBufferAttribute(p, i).applyMatrix4(transform);
      if (colors) color.fromBufferAttribute(colors, i).multiply(tint);
      else color.copy(tint);
      this.add(vertex.x, vertex.y, vertex.z, color);
    }
    if (geo.index) for (const i of geo.index.array) this.i.push(start + i);
    else for (let i = 0; i < p.count; i++) this.i.push(start + i);
  }
  box(x, y, z, w, h, d, tint, roll = 0, pitch = 0, yaw = 0) {
    const t = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll)).setPosition(x, y, z);
    this.mesh(new T.BoxGeometry(w, h, d), { color: new T.Color(tint) }, t);
    return this;
  }
  geo() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.v, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    g.computeVertexNormals();
    return g;
  }
}

function body(near) {
  const draft = () => new Tailor(near);
  const jacket = draft(),
    pants = draft(),
    upper = draft(),
    fore = draft(),
    calf = draft(),
    shoe = draft(),
    jaw = draft(),
    digits = draft(),
    head = draft(),
    hair = draft();
  jacket.tube(
    near
      ? [
          [-7, 18, 12, 0, 0, 0x978976],
          [-5, 18.5, 12.5, 0, 0, 0xd7c6ad],
          [1, 17, 11],
          [5, 16, 11, -0.25, 0, 0xa8a3a0],
          [8, 16.8, 11.5],
          [11, 16, 11, 0, 0, 0xc7c6b7],
          [14, 16.7, 11.9],
          [23, 17.9, 13.3, 0.8],
          [32, 19.3, 13.4, 1.1],
          [41, 20.7, 12.5, 1.2],
          [48, 20.8, 10.9, 0, 0, 0xe8e4d9],
          [51.5, 12, 9, -0.5],
          [53, 5.1, 5.6, -0.5],
        ]
      : [
          [-7, 18, 12],
          [8, 16, 11],
          [32, 19, 13, 1],
          [47, 21, 10],
          [53, 5, 5],
        ],
    0xf6f2e8,
    20,
    0.042,
    6,
  );
  jacket.tube(
    [
      [48, 8, 8],
      [53, 8.75, 8],
      [55, 7.2, 7.8],
      [55.5, 6.9, 7],
    ],
    0x948a79,
    16,
    0.053,
  );
  if (near) {
    // Frayed front seam, collar lapels and buttons. Fine surface wear belongs
    // to the fabric, and remains independent of the phase of movement.
    jacket.box(0, 29.2, 14.16, 1.02, 21, 0.31, 0xc7bdb0, 0, 0.008);
    for (let i = 0; i < 4; i++) jacket.oval(0, 22 + i * 5.6, 14.62, 0.38, 0.38, 0.21, 0x5d5f56, 6, 4);
    for (const s of [-1, 1]) {
      jacket.box(3.7 * s, 46, 11.1, 4.6, 11.6, 1.66, 0xe6e1ce, -0.58 * s, -0.28);
      jacket.box(9.15 * s, 33, 12.45, 7.5, 8, 1.55, 0xa9a699, 0.06 * s, 0.04, 0.29 * s);
      jacket.box(9.15 * s, 36.6, 13.12, 7.64, 2.6, 1.6, 0xc3c1b6, 0.06 * s, 0.02, 0.29 * s);
    }
    for (let j = 0; j < 8; j++)
      jacket.box(
        4.2 + j * 0.55,
        20.4 - j * 0.92,
        13.55 - j * 0.41,
        2.78 - j * 0.12,
        0.61,
        0.54,
        0x50392b,
        0.35,
        0,
        0.39,
      );
    jacket.box(-3, 1, 12.7, 4.6, 2, 0.82, 0x92877a, 0.27);
  }
  pants.tube(
    near
      ? [
          [-45, 6.65, 7.21],
          [-42, 7.95, 8.2],
          [-39, 7.45, 7.8],
          [-36, 7.7, 8.35],
          [-32, 7.05, 8.6, 0, 0, 0xc5bfb4],
          [-30, 7.9, 9.2],
          [-20, 8.3, 10.5],
          [-8, 9.18, 11.42],
          [1, 8.95, 11.75],
          [5, 7.4, 9.1],
        ]
      : [
          [-45, 6.9, 7.1],
          [-30, 7.9, 8.4],
          [-14, 8.7, 10.2],
          [4, 9.1, 10.1],
        ],
    0xe5e2d8,
    12,
    0.058,
  );
  if (near) {
    pants.box(0, -24, 9.8, 9, 9, 1.4, 0xb8b1a8, 0.08);
    pants.box(0, -20, 10.82, 9.6, 2.25, 1.24, 0xdbd6c8, 0.08);
    pants.box(0, -36, 7.9, 6, 0.91, 1.2, 0x473b39, 0.12);
  }
  calf.tube(
    near
      ? [
          [-37, 6.21, 6.28, -1.6],
          [-35, 6.65, 6.65, -1.4],
          [-32, 5.53, 5.67, -0.8],
          [-26, 5.6, 6.2, -0.9],
          [-21, 6.61, 7.66, -1.62],
          [-11, 7.27, 7.88, -1.4],
          [-7, 7.12, 7.95, -0.68],
          [-3, 6.7, 7.4],
          [1, 7.64, 8.01],
          [4, 6.5, 6.8],
        ]
      : [
          [-37, 5.98, 6.2, -0.7],
          [-19, 6.53, 7.7, -1.38],
          [3, 7.66, 7.75],
        ],
    0xd6d4c9,
    12,
    0.065,
  );
  shoe.tube(
    [
      [-47, 6.4, 12.6, 4.6],
      [-45, 6.79, 13.4, 4.51],
      [-41, 6.35, 13.1, 4.3],
      [-37, 6.55, 8.8, 1.07],
      [-33, 6.43, 7.9, -1.06],
    ],
    0x797369,
    12,
  );
  if (near) {
    shoe.tube(
      [
        [-47.45, 6.97, 13.1, 4.74],
        [-45.1, 7.12, 13.59, 4.53],
      ],
      0x414441,
    );
    for (let i = 0; i < 4; i++)
      shoe.box(0, -39 + i * 1.28, 12 - i * 1.8, 6.13, 0.99, 0.84, 0x968e7e, i % 2 ? 0.06 : -0.06);
  }
  upper.tube(
    near
      ? [
          [-31.2, 5.39, 5.72],
          [-28, 5.77, 6.15],
          [-25, 5.9, 5.83, 0, 0, 0xb2aca0],
          [-23.7, 6.47, 6.33],
          [-20.4, 5.91, 6.81],
          [-10, 7.28, 8.01],
          [-1, 7.5, 7.8],
          [4.7, 6.1, 6.4],
          [6.9, 1.1, 2.7],
        ]
      : [
          [-31, 5.2, 5.8],
          [-12, 6.8, 7.2],
          [3.8, 7.3, 7],
        ],
    0xf3f2e4,
    12,
    0.07,
    2.8,
  );
  fore.tube(
    near
      ? [
          [-27, 3.06, 2.9],
          [-21, 3.58, 3.4, 0.1],
          [-12, 4.66, 4.43, 0.9],
          [-6, 5.18, 5.25, 0.41],
          [-1, 4.65, 5.25],
          [3, 4.98, 4.75],
          [4, 2.87, 2.62],
        ]
      : [
          [-26, 3.4, 2.9],
          [-5, 4.8, 5.5],
          [2, 5.1, 4.8],
        ],
    0xdfd9cd,
    10,
    0.027,
  );
  fore.oval(0, -30.3, 0.62, 4.1, 6.42, 2.53, 0xebdfd4);
  if (near) {
    const bandage = 0x908471;
    for (let j = 0; j < 3; j++) {
      const y = -12 - j * 1.86;
      fore.tube(
        [
          [y - 1.2, 4.53 - j * 0.19, 4.69 - j * 0.15, 0.59],
          [y + 0.84, 4.84 - j * 0.21, 4.86 - j * 0.14, 0.59],
        ],
        bandage,
        12,
        0.036,
      );
    }
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 1.94,
        fn = i === 3 ? 1.9 : 0;
      digits.tube(
        [
          [-41 + fn, 0.54, 0.64, 3.6, x * 1.38],
          [-39 + fn, 0.92, 0.86, 3.4, x * 1.31],
          [-36.5, 0.97, 1.13, 0.87, x * 1.19],
          [-33.74, 0.98, 1.5, 0.32, x],
        ],
        0xcabbad,
        7,
      );
    }
    fore.oval(-4.21, -31.1, -0.5, 1.5, 4.22, 1.33, 0xcab7a3);
  } else fore.oval(0, -36, 1.83, 3.1, 5, 1.7, 0xc9c0b0, 6);
  head.tube(
    [
      [-18, 6.1, 6.1, -1],
      [-12, 5.24, 5.5, -1],
      [-7, 6.5, 5.98, -0.89],
    ],
    0xc9c0b0,
  );
  const { eyes, iris } = lineamenti(draft, near, head, hair, jaw);
  if (near) for (let i = 1; i < digits.v.length; i += 3) digits.v[i] += 33.119;
  for (let i = 1; i < shoe.v.length; i += 3) shoe.v[i] += 39.35;
  return { jacket, pants, upper, fore, calf, head, hair, eyes, iris, shoe, ...(near && { jaw, digits }) };
}

// Distinctive silhouettes are visible before HUD text appears.
function garments() {
  const braces = new Tailor();
  for (const s of [-1, 1]) {
    braces.box(11.5 * s, 35.9, 11.79, 4.4, 28.5, 2, 0xd0c4ac, -s * 0.144);
    braces.box(11.5 * s, 34, -11.59, 4.4, 30.8, 1.9, 0xd0c4ac, -s * 0.144);
    braces.box(13.5 * s, 49.9, 0.21, 4.55, 3.09, 22.5, 0xc0beba);
    braces.box(11.5 * s, 36, 13.2, 5.02, 3.01, 1.11, 0x827769);
  }
  braces.tube(
    [
      [6, 17.3, 12.5],
      [10, 17.93, 12.97],
    ],
    0x5f5852,
    18,
  );
  const vest = new Tailor();
  vest.tube(
    [
      [9, 17.32, 14],
      [15, 18.12, 14.5],
      [27, 20, 16.45, 1],
      [39, 21, 16.7, 1],
      [43, 18, 14.9],
    ],
    0xe9e2d1,
    18,
    0.032,
  );
  for (let j = 0; j < 3; j++) {
    vest.box(0, 27 + 3 * j, 17.97, 26, 1.97, 1.9, 0xb4af9e);
    for (let i = -3; i <= 3; i++) vest.box(i * 3.56, 27 + 3 * j, 19, 1.8, 1.94, 0.8, 0x888578);
    vest.box((j - 1) * 9.49, 16, 15.4, 8.69, 13, 5.16, 0xdcd9cc, 0, 0.019, 0.24 * (j - 1));
  }
  const cap = new Tailor()
    .tube(
      [
        [3.17, 8.12, 10.58, -0.85],
        [3.55, 8.67, 11.04, -1],
        [3.87, 8.68, 11.02, -1, 0, 0xb8ad9a],
        [4.1, 8.67, 11.09, -1],
        [8.3, 8.77, 11.99, -1],
        [12.2, 6.7, 9.41, -1.1],
        [14.2, 2.1, 2.1, -1],
      ],
      0xfcf3e4,
      14,
      0.032,
    )
    .oval(0, 3.87, 10.1, 8.58, 0.59, 6.65, 0x989485, 16)
    .oval(0, 4.09, 10.1, 8.62, 0.52, 6.71, 0xd8cfbe, 16)
    .oval(0, 14.22, -1, 1.18, 0.49, 1.18, 0x999382)
    .oval(0, 6.56, 10.76, 2.17, 1.92, 0.34, 0xf4e4bf)
    .box(0.03, 6.59, 11.105, 0.62, 2.46, 0.18, 0x613128, 0.17);
  const stole = new Tailor().tube(
    [
      [-21, 27, 19],
      [-12, 21, 15],
      [3, 19, 13],
      [15, 16.7, 12.7],
    ],
    0x343444,
    20,
    0.061,
    8,
  );
  for (const s of [-1, 1]) {
    stole.box(s * 8.24, 30.8, 14.82, 5.63, 30.29, 2.47, 0x862939, 0.11 * s);
    stole.box(s * 6.1, 16, 15.9, 6.45, 2, 0.96, 0xe5c482);
    stole.box(s * 6.1, 22, 15.9, 6.18, 1.12, 0.96, 0xe5c482);
    for (let i = 0; i < 4; i++) {
      const x = s * (12 + i * 4.3);
      stole.tube(
        [
          [40 + i * 2, 2.89, 2.89, -5, x],
          [41 + i * 2, 3.23, 3.23, -5, x],
          [42 + i * 2, 2.24, 2.24, -5, x],
          [45 + i * 2, 1.8, 1.8, -5, x],
        ],
        0xc5a979,
        10,
      );
    }
  }
  stole.box(0, 49.2, 9.91, 4.81, 3.22, 1.47, 0xe6e7dd);
  const apron = new Tailor().tube(
    [
      [-25, 22.6, 18],
      [-12, 21, 16],
      [6, 19.2, 14.46],
      [8.4, 18, 13.94],
    ],
    0xe2d9bb,
    20,
    0.051,
    5.2,
  );
  apron.box(0, 25.3, 15.27, 24.92, 32.61, 2.69, 0xc5ab8e).box(0, 16.3, 16.64, 17.75, 10.1, 2.89, 0x9c8267);
  for (const x of [-1, 1]) apron.box(9.78 * x, 43.2, 13, 3.3, 15.89, 2.1, 0xd3cab2, -0.226 * x, -0.22);
  for (const s of [-1, 1]) apron.oval(3.04 * s, 38.93, 16.45, 3.7, 2.69, 1.57, 0x882031, 11, 4);
  apron.oval(0, 38.98, 17.31, 1.84, 1.93, 1.23, 0xaa2837);
  const toque = new Tailor().tube(
    [
      [4.33, 8.18, 10.61, -0.87],
      [4.87, 8.92, 11.32, -0.91],
      [5.44, 8.91, 11.52, -0.94, 0, 0xbbb1a6],
      [5.68, 8.99, 11.57, -0.96],
      [12, 9.17, 11.79],
      [16.1, 12.47, 12.15],
      [21.2, 12.77, 12.96],
      [25, 9.6, 10.82],
    ],
    0xf8ebd1,
    24,
    0.105,
  );
  const news = new Tailor()
    .box(-11, 11, 16.1, 23, 20, 9.1, 0x633f2a, -0.12)
    .box(0, 35, 15, 4.3, 48, 3.21, 0x5b4031, -0.68);
  for (let i = 0; i < 3; i++) {
    const x = -18 + i * 7;
    news.tube(
      [
        [17, 2.44, 2.44, 17.4, x],
        [26 + 2 * i, 2.41, 2.41, 17.4, x],
      ],
      0xc8c5a9,
      8,
    );
    news.box(x, 22, 19.97, 3.17, 0.75, 0.42, 0x615e55);
  }
  const glasses = new Tailor().box(0, 0.69, 9.85, 2.29, 0.42, 0.62, 0x755648);
  for (const s of [-1, 1]) {
    glasses.oval(3.41 * s, 0.11, 9.83, 3.32, 2.81, 0.394, 0x5f453b, 16, 5);
    glasses.box(6.93 * s, 0.69, 9.41, 1.09, 0.62, 1.18, 0x93703f);
    glasses.box(7.41 * s, 0.71, 4.02, 0.32, 0.47, 11.06, 0x5f453b, 0, 0.037, -s * 0.128);
    glasses.oval(3.41 * s, 0.11, 10.12, 2.91, 2.5, 0.413, 0x1c2125, 18, 6);
  }
  const mist = new Tailor()
    .tube(
      [
        [-19, 27, 18],
        [-6, 21, 17],
        [20, 21, 16],
        [42, 25, 17],
        [49, 19, 14],
      ],
      0x564563,
      22,
      0.091,
      11,
    )
    .tube(
      [
        [44, 25, 18],
        [49, 18.5, 12.8, -1],
        [53.1, 10, 8.8, -1],
      ],
      0x7e7394,
      16,
      0.112,
    );
  for (let j = 0; j < 7; j++) mist.oval(0, 15 + j * 4.5, 18.17, 1.11, 1.7, 1.25, 0xc8a875);
  const hood = new Tailor().oval(0, 1.7, -5, 10.86, 14.63, 10.86, 0x655875);
  for (const s of [-1, 1]) hood.oval(8.39 * s, 1.5, 0.05, 3.13, 13.6, 9.88, 0x584b68);
  hood.oval(0, 11.7, 0.2, 9.25, 4.91, 10.26, 0x6f5f78);
  const shard = new Tailor().tube(
    [
      [0, 2.48, 2.16],
      [16, 3.44, 2.25, -4],
      [26, 0.16, 0.22, -8],
    ],
    0xfff8e1,
    5,
  );
  // Il Muratore si è legato sulla pettorina tre pezzi di saracinesca.
  // La fila superiore mostra la profondità del bordo, ciascun rivetto
  // è parte dell'unica geometria condivisa della rispettiva fila.
  const lamiera = {};
  for (let i = 1; i <= 3; i++) {
    const pezzo = (lamiera['lastra' + i] = new Tailor(false));
    const y = i * 9.2 + 13.3,
      w = i === 3 ? 28 : 32,
      z = i === 1 ? 19 : 20;
    pezzo.box(0, y, z, w, 8.7, 1.27, i === 2 ? 0x697c81 : 0x84929a);
    pezzo.box(0, y + 3.28, z + 0.81, w + 0.46, 1.42, 0.89, 0xc0c5bb);
    pezzo.box(0.74, y - 3.86, z + 0.68, w - 0.74, 0.68, 1.05, 0x564234);
    for (const s of [-1, 1]) {
      pezzo.box(s * (w * 0.5 + 1.08), y, z - 2.26, 6.1, 8.51, 0.97, 0x5a5f5e, 0, 0, s * 0.95);
      pezzo.oval(s * (w * 0.5 - 1.511), y + 0.16, z + 0.91, 0.74, 0.74, 0.481, 0xe9d295, 6, 4);
      pezzo.box(s * 6, y - 1.16, z + 0.67, 6.84, 0.901, 0.126, 0xcc9138, 0.54);
    }
  }
  return { ...lamiera, braces, vest, cap, stole, apron, toque, news, glasses, mist, hood, shard };
}

function doubleHead(p) {
  const portrait = new T.Group(),
    model = new Tailor();
  let seed = 78146;
  const rng = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const mat = {};
  const base = new T.Color(p.skin).lerp(new T.Color(0x889381), 0.58);
  for (const [k, c] of Object.entries({
    skin: base,
    rubber: 0x202525,
    iron: 0x626767,
    hair: p.hairColor,
    web: p.vest,
    accent: p.accent,
    shirt: p.cloth,
    rib: new T.Color(p.cloth).multiplyScalar(0.63),
    loop: new T.Color(p.vest).multiplyScalar(1.48),
    seam: new T.Color(p.cloth).multiplyScalar(1.45),
    ivory: 0xebe4d5,
    bound: new T.Color(p.vest).multiplyScalar(0.53),
  }))
    mat[k] = new T.MeshStandardMaterial({ color: c });
  faceModel(portrait, { ...p, skin: base }, mat, rng, false);
  portrait.updateMatrixWorld(true);
  const materials = new Set(Object.values(mat));
  portrait.traverse((o) => {
    if (!o.isMesh) return;
    model.mesh(o.geometry, o.material, o.matrixWorld);
    materials.add(o.material);
    o.geometry.dispose();
  });
  for (const m of materials) m.dispose();
  for (let j = 0; j < model.v.length; j += 3) {
    const x = model.v[j],
      y = model.v[j + 1],
      z = model.v[j + 2];
    if (z < 4.6 || y > 5) continue;
    const dark =
      0.53 * exp(-((abs(x) - 3.4) ** 2 * 0.26 + y * y * 0.52)) +
      0.29 * exp(-(0.32 * (x + 4.2) ** 2 + 0.21 * (y + 3.3) ** 2));
    const stain = dark + 0.07 * rng();
    model.c[j] *= 1 - stain;
    model.c[j + 1] *= 1 - stain;
    model.c[j + 2] *= 1 - 0.87 * stain;
    if (y < -7.1) model.v[j + 1] -= 0.53 * (1 - min(1, abs(x) * 0.12));
  }
  model.tube(
    [
      [-18, 5.7, 5.9, -1],
      [-8, 5.03, 5.6, -2],
    ],
    base,
    10,
  );
  return model.geo();
}

function shadowTexture() {
  const pixels = new Uint8Array(64 * 64);
  for (let j = 0; j < 64; j++)
    for (let i = 0; i < 64; i++) {
      const r = ((i - 31.5) ** 2 + (j - 31.5) ** 2) / 1024;
      pixels[i + 64 * j] = Math.round(255 * max(0, 1 - r) ** 2);
    }
  const tex = new T.DataTexture(pixels, 64, 64, T.RedFormat);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// Una sezione rastremata per istanza. Oltre i cinquanta metri le pose
// guidano direttamente mani e caviglie senza matrici di gomiti o ginocchia.
class Sagoma {
  constructor(rig) {
    this.rig = rig;
    this.up = new T.Vector3(0, 1, 0);
    this.zero = new T.Vector3();
    this.root = new T.Matrix4();
    this.part = new T.Matrix4();
    this.q = new T.Quaternion();
    for (const key of ['center', 'axis', 'aspect', 'face', 'tip']) this[key] = new T.Vector3();
  }
  build(mat) {
    const spec = [
      [
        [-0.56, 0.56, 0.62],
        [-0.29, 0.87, 0.9],
        [0.21, 1, 1],
        [0.51, 0.8, 0.86],
        [0.56, 0.58, 0.54],
      ],
      [
        [-0.56, 0.66, 0.72],
        [0.24, 1, 1],
        [0.55, 0.74, 0.8],
      ],
      [
        [-0.55, 0.8, 0.9],
        [0.55, 1, 1],
      ],
    ];
    for (let i = 0; i < 3; i++) {
      this.rig.add(
        'sagoma' + (i + 2),
        new Tailor().tube(spec[i], 0xffffff, 6 - i).geo(),
        mat,
        false,
        this.rig.capacity * (i ? 7 : 14),
      );
    }
  }
  piece(from, to, r, d, color, lum = 1) {
    const n = this.axis.subVectors(to, from),
      len = n.length();
    if (len < 0.00001) return;
    this.center.copy(from).lerp(to, 0.5);
    this.q.setFromUnitVectors(this.up, n.multiplyScalar(1 / len));
    this.part.compose(this.center, this.q, this.aspect.set(r, len, d)).premultiply(this.root);
    this.rig.put(this.key, this.part, color, lum * this.light);
  }
  draw(a, r, lod, cloth, trousers, skin, hair) {
    this.key = 'sagoma' + lod;
    this.light = (a.ghost > 0 ? 0.38 : 1) * (1.04 + a.pulse * 0.31);
    this.root.makeRotationY(a.yaw).setPosition(a.x, a.y, a.z).scale(this.aspect.setScalar(a.scale));
    this.root.setPosition(this.center.copy(r[0]).applyMatrix4(this.root));
    const w = 0.56 + 0.44 * a.size;
    this.piece(this.zero, r[1], 0.216 * a.size, 0.139, cloth);
    this.face.copy(r[1]).lerp(r[2], 0.82);
    this.tip.copy(this.face).addScaledVector(this.up, 0.128);
    this.face.y -= 0.129;
    this.piece(this.face, this.tip, 0.101, 0.113, skin);
    if (lod < 4) {
      this.face.y += 0.172;
      this.piece(this.face, this.tip, 0.108, 0.126, hair, 0.9);
    }
    for (let i = 0; i < 2; i++) {
      if (!a.body.removed[2 + i]) {
        if (lod === 2) {
          this.piece(r[6 + i], r[4 + i], 0.075 * w, 0.076, cloth);
          this.piece(r[8 + i], r[6 + i], 0.055 * w, 0.059, skin, 0.81);
          this.tip.copy(r[8 + i]).lerp(r[6 + i], -0.43);
          this.piece(this.tip, r[8 + i], 0.044, 0.046, skin);
        } else this.piece(r[8 + i], r[4 + i], 0.067 * w, 0.065, cloth);
      }
      if (!a.body.removed[4 + i]) {
        this.tip.copy(r[14 + i]);
        this.tip.y -= 0.058;
        if (lod === 2) {
          this.piece(r[12 + i], r[10 + i], 0.098 * w, 0.104, trousers);
          this.piece(this.tip, r[12 + i], 0.076 * w, 0.076, trousers);
          this.piece(this.tip, r[16 + i], 0.071, 0.064, trousers, 0.48);
        } else this.piece(this.tip, r[10 + i], 0.092 * w, 0.092, trousers);
      }
    }
  }
}

// Per-instance poses replace a skeleton per zombie. Every part is submitted
// once per LOD, including all characters in that level of detail.
export class CharacterVariantSystem {
  constructor(engine, capacity) {
    this.engine = engine;
    this.capacity = capacity;
    this.physics = new RagdollPool();
    this.ink = new T.Color(0xc465ff);
    this.tint = new T.Color();
    this.maxDetail = ORDA.maxDetail;
    this.frames = segmenti();
    this.lowPose = new Sagoma(this);
    this.lodScale = 1;
    this.counts = [0, 0, 0, 0, 0];
    this.mirror = new Posa();
    this.echo = segmenti();
    this.ground = (x, z, y) => this.alt?.(this.active, x, z) ?? y;
    this.root = new T.Group();
    this.root.name = 'Luco · Dopo il tramonto';
    this.root.visible = false;
    this.meshes = {};
    this.visible = [];

    this.pose = new T.Object3D();
    this.matrices = Array.from({ length: 12 }, () => new T.Matrix4());
    this.light = new T.Color();
    this.shade = new T.Color();
    this.tratti = new T.Vector3();
    engine.scene.add(this.root);
    this.profile({});
  }
  profile(profile = {}) {
    const p = { ...avatarDefaults, ...profile };
    for (const field of ['face', 'hair', 'beard', 'accessory']) p[field] = min(2, max(0, p[field] | 0));
    const k = [
      p.skin,
      p.hairColor,
      p.accent,
      p.face,
      p.hair,
      p.beard,
      p.accessory,
      p.vest,
      p.outfit,
      p.cloth,
    ].join('_');
    if (this.id === k && p.gloves === this.operator.gloves) return;
    if (this.id !== k) {
      this.id = k;
      const old = this.meshes.double;
      if (old) {
        this.root.remove(old);
        old.geometry.dispose();
        old.dispose();
        delete this.meshes.double;
      }
    }
    this.operator = p;
    this.palette = [p.cloth, p.vest, p.hairColor].map((c) => new T.Color(c));
    this.hand = new T.Color(p.gloves);
  }
  add(key, geometry, material, cast = true, count = this.capacity * 2) {
    const mesh = new T.InstancedMesh(geometry, material, count);
    if (material === this.fabric) mesh.userData.settore = attributo(geometry, key, count);
    mesh.name = 'Presenze · ' + key;
    mesh.setColorAt(0, white);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.castShadow = cast;
    mesh.receiveShadow = cast;
    mesh.count = 0;
    mesh.visible = false;
    this.meshes[key] = mesh;
    this.root.add(mesh);
  }
  build() {
    // Grime is sampled in bind coordinates so it follows individual limbs.
    const mat = (this.fabric = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.87,
      metalness: 0.006,
      emissive: 0x0a0808,
    }));
    epidermide(mat);
    const unlit = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const cheap = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x090807 });
    this.glow = unlit;
    this.lowPose.build(cheap);
    for (const near of [true, false]) {
      const parts = body(near);
      for (const [key, builder] of Object.entries(parts)) {
        const lit = key === 'eyes' || key === 'iris';
        const geometry = builder.geo(),
          prefix = near ? '' : 'far';
        this.add(prefix + key, geometry, lit ? unlit : near ? mat : cheap, !lit && near);
        if (key === 'fore') {
          // Mirror the thumb in bind space. Instance transforms stay right-handed.
          const left = geometry.clone().scale(-1, 1, 1),
            idx = left.index.array;
          for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]];
          this.add(prefix + 'foreL', left, near ? mat : cheap, near);
        }
      }
    }
    for (const [key, builder] of Object.entries(garments())) {
      this.add(key, builder.geo(), key === 'shard' ? unlit : mat, key !== 'shard');
    }
    for (const [key, shape] of Object.entries(abiti(Tailor)))
      this.add('abito' + key, shape.geo(), mat, true);
    // Apparizioni semitrasparenti con posa articolata. Solo le parti necessarie sono duplicate.
    const spectral = new T.MeshLambertMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.29,
      depthWrite: false,
      emissive: 0x263048,
    });
    for (const key of ['jacket', 'head', 'fore', 'foreL', 'upper', 'calf', 'pants', 'hair', 'shoe']) {
      this.add('ombra' + key, this.meshes['far' + key].geometry, spectral, false);
    }
    const tex = shadowTexture();
    const shadow = new T.MeshBasicMaterial({
      transparent: true,
      map: tex,
      opacity: 0.59,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    shadow.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor.a*=texture2D(map,vMapUv).r;',
      );
    };
    this.add('shadow', new T.PlaneGeometry(1, 1).rotateX(-PI * 0.5), shadow, false);
    const ripple = new T.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.68,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    this.add('pulse', new T.RingGeometry(0.958, 1, 52).rotateX(-PI * 0.5), ripple, false);
    this.add(
      'trace',
      new T.SphereGeometry(1, 12, 8),
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        opacity: 0.14,
        blending: T.AdditiveBlending,
      }),
      false,
    );
    this.built = true;
  }
  prime(profile) {
    this.profile(profile);
    if (!this.built) this.build();
    if (!this.meshes.double) this.add('double', doubleHead(this.operator), this.fabric, true, 2);
  }
  hide() {
    this.root.visible = false;
  }
  matrix(index, parent, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    const o = this.pose,
      m = this.matrices[index];
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz, 'YXZ');
    o.scale.set(sx, sy, sz);
    o.updateMatrix();
    return parent ? m.multiplyMatrices(parent, o.matrix) : m.copy(o.matrix);
  }
  put(key, m, c = white, k = 1) {
    if (this.sampling) return;
    const mesh = this.meshes[key];
    if (mesh.count >= mesh.instanceMatrix.count) return;
    this.shade.copy(c).multiplyScalar(k);
    const f = mesh.geometry.attributes.fisionomia;
    if (f)
      f.setXYZW(
        mesh.count,
        this.tratti.x,
        this.tratti.y,
        this.tratti.z,
        mesh.userData.settore + (key === 'head' ? this.morso : 0),
      );
    mesh.setMatrixAt(mesh.count, m);
    mesh.setColorAt(mesh.count, this.shade);
    mesh.count++;
  }
  adjust(fps, quality) {
    const target = quality === 0 ? 0.71 : fps < 39 ? 0.62 : fps < 51 ? 0.79 : fps < 56 ? 0.91 : 1;
    this.lodScale += (target - this.lodScale) * (fps < 50 ? 0.52 : 0.21);
  }
  sample(a, t) {
    this.sampling = true;
    try {
      this.actor(a, t, false);
    } finally {
      this.sampling = false;
    }
  }
  detach(a, k, dir) {
    if (!Number.isFinite(a.body.x)) this.sample(a, 0);
    this.physics.drop(a, dir, k);
  }
  fall(a, dir) {
    if (!Number.isFinite(a.body.x)) this.sample(a, 0);
    this.physics.drop(a, dir);
  }
  stepPhysics(dt, level, paths) {
    this.physics.simulate(
      dt,
      (x, z, a) => paths?.floor(x, z, a) ?? level.alt(x, z),
      (x, z, a) => paths?.blocked(a, x, z) ?? level.blocked(x, z),
    );
  }
  draw(actors, p, t) {
    if (!this.built) this.build();
    this.root.visible = true;
    for (const mesh of this.root.children) mesh.count = 0;
    const cam = this.engine.regia || this.engine.cam;
    if (p && this.engine.regia) {
      const c = this.engine.regia;
      p = { x: c.position.x, z: c.position.z, yaw: -c.rotation.y, pitch: c.rotation.x };
    }
    const list = this.visible;
    const dx = p ? sin(p.yaw) : 0,
      dz = p ? -cos(p.yaw) : 0;
    const spread =
      cam?.fov && p
        ? Math.cos(
            Math.min(
              1.61,
              Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect) +
                Math.abs(p.pitch || 0) * 0.67 +
                0.19,
            ),
          )
        : -0.32;
    const zoom = cam ? scalaOttica(cam, this.engine.renderer?.domElement?.height || 1080) : 1;
    const dettaglio = this.lodScale * zoom * Math.max(0.64, this.engine.video?.animazioni ?? 1);
    list.length = 0;
    for (const a of actors) {
      if (a.volto && a.boss) continue;
      if (!a.dead && (a.baked || a.sospeso)) continue;
      const distance = cam ? Math.hypot(a.x - cam.position.x, a.z - cam.position.z) : a.playerDistance;
      if (distance > Math.max(163, Math.min(390, 163 * zoom)) && p) continue;
      const projected = p ? (a.x - p.x) * dx + (a.z - p.z) * dz : 0;
      if (
        p &&
        distance > 1.51 &&
        !a.boss &&
        projected + (a.edge || a.decoy ? 3 : 1.62) * a.scale < distance * spread
      )
        continue;
      a.renderDistance = distance;
      a.priority = (distance + (projected < -0.14 ? 3 : 0)) * (a.detail ? 0.84 : 1);
      list.push(a);
    }
    // Even when the whole crowd closes in, bound the detailed geometry.
    // A small hysteresis avoids toggling when two actors trade positions.
    list.sort((a, b) => a.priority - b.priority);
    let budget = Math.max(3, Math.ceil(this.maxDetail * this.lodScale));
    this.counts.fill(0);
    for (const a of list) {
      const d = a.renderDistance / dettaglio;
      a.lod = p ? stadio(d, a.lod ?? -1, fasceInfetti) : 0;
      this.counts[a.lod]++;
      a.detail = !p || (a.boss ? d < 29 : a.priority < 11 * dettaglio && budget > 0);
      if (a.detail && !a.boss) budget--;
      this.actor(a, t, a.detail);
    }
    for (const b of this.physics.parts)
      if (b.active) {
        const arm = b.k === 2 || b.k === 3;
        this.put(arm ? 'farupper' : 'farpants', b.bones[0].out, palette[b.style][arm ? 0 : 1]);
        this.put(
          arm ? (b.k === 2 ? 'farforeL' : 'farfore') : 'farcalf',
          b.bones[1].out,
          arm ? skins[b.skin] : palette[b.style][1],
        );
        if (!arm) this.put('farshoe', this.matrix(10, b.bones[1].out, 0, -39.35, 0), palette[b.style][1]);
      }
    for (const mesh of this.root.children) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      const data = mesh.instanceMatrix;
      data.clearUpdateRanges();
      data.addUpdateRange(0, mesh.count * 16);
      data.needsUpdate = true;
      mesh.instanceColor.clearUpdateRanges();
      mesh.instanceColor.addUpdateRange(0, mesh.count * 3);
      mesh.instanceColor.needsUpdate = true;
      const f = mesh.geometry.attributes.fisionomia;
      if (f) {
        f.clearUpdateRanges();
        f.addUpdateRange(0, mesh.count * 4);
        f.needsUpdate = true;
      }
    }
  }
  actor(a, t, near) {
    const self = a.id === 'specchio',
      bell = a.id === 'campanaro',
      apron = a.id === 'merenda',
      paper = a.id === 'edicola',
      mist = a.id === 'nebbia';
    const key = near ? '' : 'far',
      phaseKey = a.translucent ? 'ombra' : key;
    const driver = (a.motion ??= new Branco());
    const lod = a.lod ?? 0;
    const finalFrame = a.dead && a.ragdoll?.active;
    const high = lod < 2 || a.boss || a.swing || a.dead || a.edge || a.flinch > 0.38;
    this.active = a;
    if (!a.studioPose && (high || driver.next <= t || driver.stamp < 0)) {
      driver.sample(a, t, lod, this.ground);
      if (!high) {
        const hz = Math.max(
          4,
          (lod === 2 ? 30 : lod === 3 ? 15 : 7.5) * (this.engine.video?.animazioni ?? 1),
        );
        const phase = (a.serialNo * 0.618034) % 1;
        driver.next = (Math.floor(t * hz + phase) + 1.00001 - phase) / hz;
      } else driver.next = t;
    }
    const p = a.studioPose || driver.p;
    const distant =
      lod >= 2 &&
      !near &&
      !this.sampling &&
      !a.studioPose &&
      !a.boss &&
      !a.translucent &&
      !a.decoy &&
      !a.dead &&
      !a.edge &&
      !a.swing &&
      a.flinch < 0.25;
    if (distant) {
      // Solo visuale. Un raggio richiede comunque le capsule complete
      // attraverso sample(), indipendentemente dal dettaglio sullo schermo.
      const dye = palette[a.style];
      this.lowPose.draw(
        a,
        p.v,
        lod,
        a.ink > 0 ? this.tint.copy(dye[0]).lerp(this.ink, 0.86) : dye[0],
        dye[1],
        skins[a.skin],
        dye[2],
      );
      return;
    }
    const tratti = identita(a, this.tratti);
    this.morso = 0.293 * (driver.jaw || 0) * (0.73 + 0.38 * tratti.x) + 0.038 * tratti.z;
    const m = articolazioni(this.frames, p, a, t);
    const torso = m[1],
      face = m[0];
    const uniform = self ? this.palette : colors[a.id] || palette[a.style];
    let [cloth, leg, hair] = uniform;
    if (a.ink > 0) cloth = this.tint.copy(cloth).lerp(this.ink, 0.86);
    const flesh = skins[a.skin];
    const blink = sin(a.seed + t * 1.2);
    const power = 1 + a.flinch * 0.65 + a.cast * 0.4 + a.pulse * 0.31;
    const paleFactor = a.ghost > 0 && !self ? 0.38 : 1;
    const bright = power * (1 - (a.velo || 0) * 0.964) * paleFactor * (a.boss ? 1.31 : 1.04);
    const eye = this.light.set(a.color).multiplyScalar(1.56 + max(0, blink) + a.cast * 1.08);
    eye.g *= 0.81 + 0.31 * tratti.y;
    eye.b *= 0.89 + 0.24 * tratti.x;
    const collapse = smooth(a.death / 0.543);
    const hurt = a.body.blink,
      gone = a.body.removed;
    this.put(phaseKey + 'jacket', torso, cloth, bright + hurt[1] * 1.9);
    if (a.type && !a.boss && (!a.translucent || a.ink))
      this.put('abito' + tags[a.type], headwear.has(a.type) ? face : torso, white, bright);
    if (self || (!a.type && (a.style === 3 || a.style === 5)))
      this.put('braces', torso, self ? leg : hair, bright);
    if (self || a.type === 2) this.put('vest', torso, leg, bright);
    for (let j = 1; j <= a.piastre; j++) this.put('lastra' + j, torso, white, bright + hurt[1] * 0.51);
    if (bell) this.put('stole', torso, white, bright);
    if (apron) this.put('apron', torso, white, bright);
    if (paper) this.put('news', torso, white, bright);
    if (mist) this.put('mist', torso, white, bright);
    if (self && near) {
      if (!this.meshes.double) this.add('double', doubleHead(this.operator), this.fabric, true, 2);
      this.put('double', face, white, bright);
    } else {
      this.put(phaseKey + 'head', face, flesh, bright + hurt[0] * 1.9);
      this.put(phaseKey + 'hair', face, hair, bright);
      if (apron) this.put('toque', face, white, bright);
      if (mist) this.put('hood', face, white, bright);
      if (paper || (a.style === 1 && !a.boss && !a.type)) this.put('cap', face, leg, bright);
      if (paper || (a.style === 6 && !a.boss && !a.type)) this.put('glasses', face, white, bright);
    }
    const eyes = this.matrix(
      3,
      face,
      0,
      0,
      self ? -0.56 : 0,
      0,
      0,
      0,
      1,
      max(0.052, driver.lid * (0.799 + 0.26 * tratti.y)),
      1,
    );
    const riflesso = self || a.dead ? 0 : (this.engine.scene.userData?.lanterne?.echi(eyes) ?? 0);
    this.put(
      key + 'eyes',
      eyes,
      eye,
      (1 - collapse) * ((near ? 0.419 : 0.624) + 2.12 * riflesso) * (a.type === 3 ? 0.84 : 1),
    );
    if (near) {
      if (!self && !a.translucent)
        this.put(
          'jaw',
          this.matrix(
            8,
            face,
            0,
            -6.27,
            -0.11,
            this.morso,
            0.024 * (tratti.y - 0.5),
            0.113 * (tratti.x - 0.5),
          ),
          flesh,
          bright,
        );
      this.put(
        'iris',
        this.matrix(
          8,
          eyes,
          0.316 * driver.eye + 0.32 * (tratti.x - 0.5),
          0.103 * blink,
          0,
          0,
          0,
          0,
          1,
          0.81 + 0.29 * tratti.y,
          1,
        ),
        pale,
        (1 - collapse) * (0.987 + 2.6 * riflesso),
      );
    }
    if (a.decoy > 0 && !a.dead && !this.sampling) {
      // Il gemello è sfalsato e riflesso sulle coppie anatomiche, non sulla scala della mesh.
      const echo = this.mirror.copia(p),
        r = echo.v;
      for (let i = 0; i < 18; i++) {
        if (i >= 4 && i % 2 === 0) {
          const tmp = r[i];
          r[i] = r[i + 1];
          r[i + 1] = tmp;
        }
        r[i].x *= -1;
      }
      echo.interpola(
        (driver.ghost ??= new Posa()).leggi('xs_Zombie_FW', a.film.clock + 0.32, true),
        0.518,
        1022,
      );
      articolazioni(this.echo, echo, a, t, true);
    }
    for (const side of [-1, 1]) {
      const right = side < 0,
        arm = right ? 2 : 3,
        legID = arm + 2;
      const k = right ? 3 : 5,
        thigh = m[k + 4],
        shin = m[k + 5],
        shoulder = m[k],
        elbow = m[k + 1];
      if (!gone[legID]) {
        this.put(phaseKey + 'pants', thigh, leg, bright + hurt[legID] * 1.75);
        this.put(phaseKey + 'calf', shin, leg, bright + hurt[legID] * 1.75);
        this.put(
          phaseKey + 'shoe',
          finalFrame ? this.matrix(10, shin, 0, -39.35, 0) : m[right ? 11 : 12],
          leg,
          bright + hurt[legID] * 1.75,
        );
      }
      if (!gone[arm]) {
        this.put(phaseKey + 'upper', shoulder, cloth, bright + hurt[arm] * 1.75);
        this.put(
          phaseKey + (right ? 'foreL' : 'fore'),
          elbow,
          self ? this.hand : flesh,
          bright + hurt[arm] * 1.75,
        );
        if (near && !a.translucent)
          this.put(
            'digits',
            this.matrix(8, elbow, 0, -33.119, 0.391, -0.81 * driver.curl, side * 0.177 * driver.curl),
            self ? this.hand : flesh,
            bright,
          );
      }
      if (!this.sampling && a.decoy > 0 && !a.dead) {
        const clone = this.matrices[11],
          dx = side * 1.68 * cos(a.yaw),
          dz = -side * 1.68 * sin(a.yaw);
        for (const [name, j] of [
          ['pants', k + 4],
          ['calf', k + 5],
          ['shoe', right ? 11 : 12],
          ['upper', k],
          [right ? 'foreL' : 'fore', k + 1],
          ['head', 0],
          ['jacket', 1],
        ]) {
          if ((j < 2 && right) || (j >= 7 && gone[legID]) || (j >= 3 && j < 7 && gone[arm])) continue;
          clone.copy(this.echo[j]);
          clone.elements[12] += dx;
          clone.elements[14] += dz;
          this.put('ombra' + name, clone, eye, 0.84);
        }
      }
      if (a.boss)
        for (let j = 0; j < Math.min(5, Math.max(a.stage, 1 + a.film.stage)); j++) {
          const spark = this.matrix(
            8,
            torso,
            side * (13 + j * 3),
            46 - j * 5,
            -7,
            -0.29 - a.cast * 0.37,
            0,
            -side * (0.31 + j * 0.211),
            0.62,
            0.68 + 0.21 * blink + 0.21 * a.cast,
            0.62,
          );
          this.put('shard', spark, eye, 0.4);
        }
    }
    if (!a.dead) {
      const shadow = this.matrix(
        9,
        null,
        a.x,
        a.y + 0.025 - a.above,
        a.z,
        0,
        a.yaw,
        0,
        a.scale * 0.96,
        1,
        a.scale * 1.29,
      );
      if (!a.climbing) this.put('shadow', shadow, shadeGround);
    }
    if (a.pulse > 0) {
      const r = (1 - a.pulse) * 4.12 + 0.31;
      this.put('pulse', this.matrix(10, null, a.x, a.y + 0.13, a.z, 0, 0, 0, r, 1, r), eye, a.pulse);
    }
    if (a.ghost > 0 && self) {
      this.put(
        'trace',
        this.matrix(11, null, a.ghostX, a.ghostY + 1.07, a.ghostZ, 0, 0, 0, 0.34, 0.96, 0.34),
        eye,
        a.ghost,
      );
    }
  }
}
