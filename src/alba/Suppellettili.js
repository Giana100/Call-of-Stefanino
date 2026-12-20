import { Model } from '../sistemi/Scena.js';
const { PI, sin, cos, min, max } = Math;
const ferro = 0x26312f,
  bordo = 0x4e5a51,
  luce = 0xffeca0,
  ottone = 0xc59149,
  oro = 0xf1bb54,
  vetro = 0xaacab8,
  buio = 0x152528,
  silver = 0xbebdb2;
const z = [PI / 2, 0, 0];
const legni = [0x945634, 0xa96c3e, 0xc08f5d, 0x8a512c, 0xc58850, 0xa56939];
function involucro(m, l, { id, w, h, d }) {
  const oroScuro = id === 'forziere',
    nero = id === 'maledetto',
    cassa = id === 'mistero';
  const legno = nero ? 0x451d44 : oroScuro ? 0x753a21 : cassa ? 0xb48153 : 0x8a5037;
  const f = nero ? 0xdc7472 : cassa ? 0x63645b : ottone;
  const y = h * (cassa ? 0.815 : 0.655),
    b = w / 2 - 0.044,
    j = d / 2;
  m.box([0, y / 2, 0], [w - 0.05, y, d - 0.042], ferro);
  for (let n = 0; n < 4; n++) {
    for (const s of [-1, 1]) {
      m.box(
        [0, (n + 0.5) * y * 0.25, s * (j - 0.014)],
        [w - 0.044, y * 0.25 - 0.006, 0.023],
        cassa ? legni[n] : legno,
      );
      m.box(
        [s * (b + 0.029), (n + 0.5) * y * 0.25, 0],
        [0.024, y * 0.25 - 0.005, d - 0.035],
        cassa ? legni[3 - n] : legno,
      );
    }
  }
  for (const i of [-1, 1])
    for (const j of [-1, 1]) {
      m.box([i * b, 0.495 * y, j * (d / 2 - 0.031)], [0.091, y + 0.03, 0.073], f);
      for (const k of [0.068, y - 0.06]) m.drum([i * b, k, j * (d / 2 + 0.008)], 0.015, 0.016, ferro, z, 6);
    }
  m.box([0, y, 0], [w - 0.047, 0.024, d - 0.055], buio);
  if (cassa)
    for (const s of [-1, 1])
      m.box([0, y * 0.49, s * (j + 0.002)], [w, 0.085, 0.027], 0xd4985a, [0, 0, 0.526 * s]);
  for (let i = 0; i < 3; i++)
    l.box(
      [0, (h - y) * 0.5, ((i + 0.5) * d) / 3],
      [w - 0.02, h - y, d / 3 - 0.006],
      cassa ? legni[i + 1] : legno,
    );
  for (const i of [-1, 1]) {
    l.box([i * w * 0.302, (h - y) * 0.5, j], [0.056, h - y + 0.014, d + 0.012], f);
    m.box([i * w * 0.302, y * 0.48, j - 0.001], [0.05, y, 0.012], f);
    m.box([i * w * 0.494, y * 0.542, 0], [0.04, 0.061, 0.21], ferro);
  }
  l.box([0, 0.004, d + 0.016], [0.079, 0.144, 0.032], f);
  l.drum([0, -0.025, d + 0.031], 0.02, 0.02, buio, z, 8);
  if (oroScuro) {
    for (let i = 0; i < 5; i++)
      l.box([0, 0.117, j + (i - 2) * 0.084], [w, 0.082, 0.085], legni[3], [0.31 * (i - 2), 0, 0]);
  }
  if (nero) {
    m.box([0, y * 0.45, j + 0.016], [0.15, 0.15, 0.027], 0xe9c8aa, [0, 0, 0.785]);
    m.drum([0, y * 0.45, j + 0.035], 0.047, 0.018, 0xce2249, z, 8);
  }
  return [0, y, -j, 'coperchio'];
}
function dispensa(m, l, { id, w, h, d }) {
  const frigo = id === 'frigo',
    elettrico = id === 'corrente',
    safe = id === 'caveau',
    drink = id === 'bibite';
  const tint = frigo ? 0x93c8b3 : elettrico ? 0xc9973a : drink ? 0xe75031 : 0x354d54;
  const b = w / 2,
    c = d / 2,
    sp = 0.051;
  m.box([0, h * 0.5, -0.04], [w - 0.078, h - 0.09, d - 0.1], buio);
  for (const i of [-1, 1]) {
    m.box([i * (b - 0.019), h * 0.51, -0.02], [0.037, h * 0.968, d - 0.046], tint);
    m.box([0, i > 0 ? h - 0.021 : 0.062, -0.012], [w, 0.077, d - 0.017], tint);
    m.box([i * b * 0.79, 0.035, 0], [0.061, 0.06, d * 0.82], ferro);
  }
  if (frigo || drink) {
    for (let i = 0; i < 5; i++) {
      const y = 0.19 + 0.302 * i;
      m.box([0, y, c - 0.19], [w - 0.061, 0.028, 0.321], silver);
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * w * 0.178;
        m.drum(
          [x, y + 0.114, c - 0.148],
          0.045,
          0.198,
          [0xd65f38, 0x81c0aa, 0xfcc454, 0x597a44][(i + j) % 4],
          null,
          7,
        );
        m.drum([x, y + 0.123, c - 0.148], 0.047, 0.079, 0xf2e5ce, null, 7);
        m.drum([x, y + 0.223, c - 0.148], 0.023, 0.046, ferro, null, 7);
      }
    }
  }
  if (frigo) {
    for (const [y, a] of [
      [h * 0.408, h * 0.72],
      [h * 0.872, h * 0.196],
    ]) {
      l.box([b, y, 0], [w - 0.059, a, sp], tint);
      l.box([w * 0.105, y + 0.08, 0.061], [0.035, min(0.31, a * 0.52), 0.085], silver);
    }
    for (const [i, t] of [0xffd984, 0xdf673b, 0xf6e8cb].entries())
      l.box([w * (0.36 + i * 0.15), h * (0.48 + i * 0.067), 0.035], [0.094, 0.119, 0.015], t, [
        0,
        0,
        0.26 - i * 0.35,
      ]);
    l.box([b, 1.585, 0.04], [0.22, 0.035, 0.024], silver);
  } else if (drink) {
    m.box([b - 0.146, h * 0.503, c - 0.06], [0.254, h - 0.051, 0.145], 0xb3322c);
    m.box([b - 0.147, 1.195, c + 0.026], [0.175, 0.291, 0.016], ferro);
    for (let i = 0; i < 4; i++)
      m.box([b - 0.146, 1.122 + 0.048 * i, c + 0.042], [0.096, 0.021, 0.016], i === 3 ? 0x8ff4bd : silver);
    m.box([-0.13, 0.212, c - 0.021], [0.59, 0.29, 0.12], tint);
    m.box([-0.13, 0.23, c + 0.04], [0.44, 0.127, 0.02], buio);
    m.box([-0.13, h - 0.104, c - 0.04], [0.624, 0.147, 0.114], 0xf6e9cd);
    m.box([-0.124, h - 0.104, c + 0.021], [0.443, 0.032, 0.014], tint, [0, 0, -0.087]);
    return null;
  } else {
    l.box([b, h * 0.509, 0], [w - 0.087, h - 0.136, sp], tint);
    if (safe) {
      l.drum([b, h * 0.57, 0.062], 0.121, 0.092, ferro, z, 18);
      l.drum([b, h * 0.57, 0.122], 0.093, 0.061, silver, z, 12);
      for (let i = 0; i < 3; i++)
        l.box([b, h * 0.57, 0.151], [0.295, 0.019, 0.034], bordo, [0, 0, (i * PI) / 3]);
      l.box([w * 0.21, 0.403, 0.137], [0.029, 0.234, 0.04], silver);
    } else {
      l.box([b, h * 0.701, 0.031], [0.276, 0.256, 0.023], buio);
      l.box([b, h * 0.701, 0.049], [0.176, 0.167, 0.021], oro, [0, 0, 0.767]);
      for (const i of [-1, 1])
        l.box([b + 0.021 * i, h * 0.708 - 0.037 * i, 0.062], [0.033, 0.106, 0.017], ferro, [0, 0, -0.45]);
      for (let j = 0; j < 5; j++) l.box([b, 0.232 + j * 0.041, 0.03], [0.272, 0.017, 0.029], bordo);
      m.box([0, h * 0.59, c - 0.119], [w - 0.15, 0.44, 0.124], bordo);
      m.box([0, h * 0.6, c - 0.046], [0.083, 0.21, 0.062], 0xeb6a42);
    }
  }
  return [-b, 0, c, 'anta'];
}
function spesa(m, { id, w, h, d }) {
  if (id === 'zaino') {
    m.oval([0, 0.307, 0], [0.476, 0.573, 0.321], 0x57472b);
    m.box([0, 0.276, 0.011], [0.388, 0.373, 0.274], 0x856d3f);
    for (const i of [-1, 1]) {
      m.box([i * 0.13, 0.31, -0.152], [0.046, 0.465, 0.035], ferro, [0, 0, 0.084 * i]);
      m.box([i * 0.117, 0.29, 0.159], [0.033, 0.387, 0.023], 0x523b2a);
      m.box([i * 0.117, 0.349, 0.175], [0.051, 0.041, 0.025], ottone);
    }
    m.oval([0, 0.436, 0.096], [0.391, 0.231, 0.196], 0xbe9d56);
    m.box([0, 0.181, 0.166], [0.26, 0.154, 0.132], 0x415947);
    m.box([0, 0.551, 0], [0.159, 0.034, 0.038], ferro);
  } else if (id === 'pacco') {
    m.box([0, 0.182, 0], [w, h, d], 0xc28c57);
    m.box([0, 0.183, 0], [0.068, h + 0.007, d + 0.009], 0xffe5bb);
    m.box([0, 0.183, 0], [w + 0.002, h + 0.012, 0.061], 0xf4c073);
    m.box([w * 0.22, 0.234, d * 0.51], [0.138, 0.123, 0.012], 0xfbf6df);
    for (let i = 0; i < 4; i++)
      m.box([w * 0.204, 0.258 - i * 0.016, d * 0.53], [0.071, 0.009, 0.006], 0x392d29);
  } else if (id === 'altare') {
    const pietra = 0x867767;
    m.box([0, 0.101, 0], [w, 0.184, d], pietra);
    m.drum([0, 0.534, 0], 0.243, 0.844, 0xa89a87, null, 8, 0.195);
    m.box([0, 0.918, 0], [w, 0.127, d], pietra);
    m.box([0, 1.205, -0.202], [0.093, 0.565, 0.073], ottone);
    m.box([0, 1.322, -0.202], [0.388, 0.068, 0.073], ottone);
    m.drum([0, 1.04, 0.022], 0.074, 0.13, ottone, null, 10, 0.164);
    for (const i of [-1, 1]) {
      m.drum([i * 0.242, 1.084, 0.153], 0.038, 0.225, 0xfdf1dc, null, 8);
      m.oval([i * 0.242, 1.227, 0.153], [0.058, 0.109, 0.058], luce);
    }
  } else {
    m.drum([0, 0.052, 0], 0.238, 0.104, 0x826044, null, 9);
    m.drum([0, 0.253, 0], 0.119, 0.343, 0xf1e8c8, null, 11, 0.086);
    m.oval([0, 0.423, 0], [0.462, 0.241, 0.388], 0xdca04d, [0.17, 0, 0.084], 12);
    for (let j = 0; j < 10; j++)
      m.oval([0.16 * sin(j), 0.494, 0.12 * cos(j)], [0.034, 0.029, 0.031], luce, null, 5);
  }
}
export function cassa(u) {
  const base = new Model(),
    lid = new Model();
  let perno = null;
  if (['baule', 'forziere', 'mistero', 'maledetto'].includes(u.id)) perno = involucro(base, lid, u);
  else if (['frigo', 'bibite', 'caveau', 'corrente'].includes(u.id)) perno = dispensa(base, lid, u);
  else spesa(base, u);
  return { base, lid, perno };
}
