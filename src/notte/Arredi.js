import { Model, lit, place, soloFisica } from '../sistemi/Scena.js';
import { signboard } from '../sistemi/Botteghe.js';
const ghisa = 0x28292a,
  bronzo = 0xc29756,
  acciaio = 0x657377,
  abete = 0x93633e,
  legno = 0x533328,
  carta = 0xe1cea4,
  gesso = 0xebddc9;
const smeraldo = 0x225550,
  rubino = 0x8c302a,
  indaco = 0x264762;
const { PI, sin, cos } = Math;

function quotidiano(g, x, y, z, i) {
  const t = [0, ((i % 3) - 1) * 0.13, 0];
  g.box([x, y + 0.028, z], [0.335, 0.055, 0.239], i % 2 ? gesso : carta, t);
  g.box([x, y + 0.058, z], [0.271, 0.005, 0.047], i % 3 ? indaco : rubino, t);
  g.box([x - 0.108, y + 0.032, z + 0.122], [0.018, 0.072, 0.006], 0xb4ab87, t);
}
function bottiglia(g, x, y, z, i) {
  const vino = i % 5 === 2 ? 0x608079 : i % 2 ? 0x3d472c : 0x531929;
  g.drum([x, y + 0.104, z], 0.041, 0.206, vino);
  g.drum([x, y + 0.224, z], 0.041, 0.045, vino, null, 8, 0.017);
  g.drum([x, y + 0.28, z], 0.017, 0.07, vino);
  g.drum([x, y + 0.308, z], 0.019, 0.042, i % 4 ? bronzo : rubino);
  g.drum([x, y + 0.127, z], 0.042, 0.073, i % 4 ? carta : smeraldo);
}
function mensola(g, b, x, y, z, rivista, bar) {
  g.box([x, y, z], [1.89, 0.048, 0.382], abete);
  for (const s of [-1, 1]) {
    g.box([x + s * 0.764, y - 0.094, z - 0.07], [0.037, 0.18, 0.201], ghisa);
    g.beam(
      [x + s * 0.764, y - 0.2, z - 0.12],
      [x + s * 0.764, y - 0.018, z + 0.157],
      0.032,
      0.031,
      acciaio,
    );
  }
  const n = rivista ? 4 : bar ? 11 : 6;
  for (let i = 0; i < n; i++) {
    if ((i + b.tipo + Math.round(3 * y)) % 7 === 0) continue;
    const a = x + ((i - (n - 1) * 0.5) * 1.71) / n;
    if (rivista) {
      const tinta = [indaco, carta, rubino, 0xb4b769, 0x407d90, gesso][(i + Math.round(y * 3)) % 6];
      g.box([a, y + 0.17, z], [0.296, 0.298, 0.087], tinta, [-0.23, 0, 0]);
      g.box([a, y + 0.206, z + 0.047], [0.221, 0.041, 0.004], i % 2 ? ghisa : gesso, [-0.23, 0, 0]);
      g.box([a, y + 0.114, z + 0.068], [0.167, 0.106, 0.007], i % 2 ? 0x758a82 : 0x876254, [-0.23, 0, 0]);
    } else if (bar) bottiglia(g, a, y + 0.024, z, i);
    else {
      g.oval(
        [a, y + 0.113, z],
        [0.208, 0.163, 0.281],
        i % 2 ? 0xdeaa62 : 0xbd7a43,
        [0.07, 0.12 * sin(i), 0],
        7,
      );
      for (let k = -1; k <= 1; k++)
        g.box(
          [a, y + 0.193 - 0.019 * Math.abs(k), z + 0.069 * k],
          [0.116, 0.009, 0.013],
          carta,
          [0, 0.41, 0],
        );
    }
  }
}
function stampante(g, l, x, z) {
  g.box([x, 1.043, z], [0.509, 0.113, 0.336], ghisa);
  g.box([x, 1.148, z - 0.025], [0.45, 0.148, 0.194], 0x998a73, [-0.103, 0, 0]);
  for (let i = 0; i < 6; i++)
    for (let k = 0; k < 2; k++)
      g.box(
        [x - 0.136 + i * 0.047, 1.11 + k * 0.014, z + 0.134 - k * 0.031],
        [0.04, 0.02, 0.029],
        i === 5 ? rubino : gesso,
        [-0.24, 0, 0],
      );
  g.box([x, 1.322, z - 0.108], [0.343, 0.212, 0.075], ghisa);
  l.box([x, 1.329, z - 0.069], [0.3, 0.147, 0.004], 0x509381);
  for (let i = 0; i < 4; i++)
    l.box([x - 0.139 + 0.03 * i, 1.359 - 0.024 * i, z - 0.064], [0.109 + 0.06 * i, 0.009, 0.002], 0xcde1ab);
  g.box([x - 0.143, 1.252, z + 0.072], [0.095, 0.193, 0.007], gesso, [0.64, 0, 0.023]);
}

export function negozio(c, b, fit, g, l, tinte) {
  const { name, depth: d, mid: m, left: a, right: r } = b,
    z = -d + 1.49;
  const radio = name === 'edicola',
    bar = name === 'jimmy';
  const accento = radio ? indaco : bar ? rubino : smeraldo;
  const spec = c.stores.stores.find((v) => v.id === name);
  const x = m + (bar ? 0.29 : radio ? -0.81 : -0.15);
  const y = 0.97;
  g.box([x, 0.475, z], [2.86, 0.94, 0.66], legno);
  for (let i = 0; i < 13; i++)
    g.box([x - 1.31 + i * 0.218, 0.487, z + 0.335], [0.211, 0.89, 0.027], i % 3 ? accento : tinte.scuro);
  for (const h of [0.069, 0.764, 0.87]) g.box([x, h, z + 0.356], [2.91, 0.032, 0.023], bronzo);
  g.box([x, 0.946, z], [3, 0.083, 0.818], radio ? abete : 0xc7b6a1);
  for (let j = 0; j < 3; j++)
    g.box([x - 1.06 + j * 0.46, 0.415, z + 0.353], [0.3, 0.452, 0.016], j === 0 ? 0xc99765 : gesso, [
      0,
      0,
      j * 0.067 - 0.05,
    ]);
  const banco = fit.box(x, z, 3, 0.818, y, 0.0, { material: 'Legno', climb: true, kind: 'banco' });
  const o = fit.box(x + 0.79, z + 0.04, 0.51, 0.348, 0.455, y, {
    kind: 'cassa',
    id: name,
    material: 'Metallo',
    parent: banco,
    reach: 2.35,
    aim: 0.237,
    priority: -0.16,
    label: 'Cassa automatica · ' + spec.name,
    use: spec.use,
  });
  b.cassa = o;
  stampante(g, l, x + 0.79, z + 0.04);
  if (!soloFisica())
    place(
      b.node,
      signboard(
        radio ? 'RADIO LUCO' : bar ? 'CAFFÈ JIMMY' : 'IL VALERI',
        radio ? '#b4e4ed' : bar ? '#ffc698' : '#ffe6b7',
        radio ? '#1c323b' : bar ? '#4e1e15' : '#112f29',
        2.33,
        0.361,
      ),
      m,
      2.47,
      -d + 0.16,
    );
  const parete = -d + 0.329;
  for (const u of [m - 1.072, m + 1.072]) {
    fit.box(u, parete, 1.89, 0.39, 2.01, 0, { material: 'Legno' });
    for (const h of [0.42, 0.982, 1.538]) mensola(g, b, u, h, parete, radio, bar);
    for (const s of [-1, 1]) g.box([u + s * 0.917, 1.025, parete], [0.05, 2.036, 0.38], legno);
  }
  if (radio) {
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 2 + j; i++) quotidiano(g, x - 1.128 + j * 0.368, 0.99 + i * 0.06, z + 0.129, i);
    g.box([x + 0.101, 1.117, z], [0.389, 0.26, 0.224], ghisa);
    for (let i = 0; i < 7; i++)
      g.box([x + 0.011, 1.045 + 0.022 * i, z + 0.114], [0.147, 0.009, 0.012], acciaio);
    g.pipe([x + 0.223, 1.22, z], [x + 0.347, 1.788, z], 0.008, acciaio);
    l.drum([x + 0.185, 1.119, z + 0.116], 0.043, 0.049, 0xff591d, [PI * 0.5, 0, 0]);
  } else if (bar) {
    g.box([x - 0.705, 1.202, z - 0.021], [0.762, 0.42, 0.487], 0x963a2d);
    g.box([x - 0.705, 1.192, z + 0.228], [0.712, 0.349, 0.027], acciaio);
    for (let i = 0; i < 3; i++) {
      const u = x - 0.963 + i * 0.248;
      g.drum([u, 1.089, z + 0.269], 0.051, 0.135, ghisa);
      g.drum([u, 1.284, z + 0.258], 0.037, 0.043, bronzo, [PI / 2, 0, 0]);
      g.drum([u, 1.462, z], 0.042, 0.092, gesso);
    }
    bottiglia(g, x + 0.17, 0.988, z + 0.219, 3);
  } else {
    for (const s of [-1, 1]) {
      g.drum([x - 0.82 + s * 0.238, 1.06, z], 0.212, 0.143, 0xd49a52);
      g.drum([x - 0.82 + s * 0.238, 1.134, z], 0.196, 0.018, carta);
    }
    g.box([x - 0.77, 1.138, z + 0.08], [0.297, 0.026, 0.057], acciaio, [0, 0.31, 0]);
    g.box([x - 0.579, 1.138, z + 0.016], [0.156, 0.035, 0.044], ghisa, [0, 0.31, 0]);
    for (let i = 0; i < 4; i++)
      g.oval(
        [x + 0.038 + 0.131 * (i % 2), 1.075, z - 0.094 + 0.164 * (i >> 1)],
        [0.135, 0.183, 0.132],
        i % 2 ? 0xa73423 : 0x78904c,
      );
  }
  // Nello stretto corridoio di ritorno restano 90 cm tra tavolo e scaffali.
  const dispensa = fit.point(a + 0.486, -d + 0.58, 0.894);
  g.box([a + 0.49, 0.439, -d + 0.599], [0.647, 0.877, 0.692], legno);
  g.box([a + 0.49, 0.857, -d + 0.599], [0.68, 0.069, 0.721], abete);
  fit.box(a + 0.49, -d + 0.599, 0.68, 0.721, 0.891, 0, { climb: true, material: 'Legno' });
  scorta(c, b, dispensa);
  for (let k = 0; k < 10; k++) {
    const u = m + cos(k * 4.21) * 1.84,
      v = -1.13 + sin(k * 2.96) * 0.731;
    g.box([u, 0.005 + k * 0.00042, v], [0.132 + 0.061 * (k % 3), 0.004, 0.179], k % 3 ? carta : 0xb6b8a3, [
      0,
      k * 0.673,
      0,
    ]);
  }
  for (const u of [a + 0.871, r - 0.871]) {
    g.pipe([u, 2.831, z], [u, 2.37, z], 0.012, ghisa);
    g.drum([u, 2.323, z], 0.173, 0.161, accento, null, 11, 0.052);
    l.oval([u, 2.239, z], [0.158, 0.108, 0.158], radio ? 0x96c9ce : 0xffc47a);
  }
}
function scorta(c, b, p) {
  const prov = c.provviste;
  const o = c.interactions.add({
    ...p,
    kind: 'scaffale',
    tipo: 'scaffale',
    layer: 0,
    f: -1,
    angle: Math.atan2(b.n, b.m),
    priority: -0.38,
    aim: 0.136,
    reach: 1.982,
    label: (s) => prov.nome(o, s),
    use: (s) => prov.apri(o, s),
  });
  prov.fissi.push(o);
}

export function fondaco(c, b, fit, g, l, tinte) {
  const d = b.depth,
    zona = -d * 0.524,
    t = b.tipo,
    s = t % 2 ? 1 : -1;
  const a = b.mid + s * 1.458;
  const v = zona - 0.34;
  fit.box(a, v, 0.612, 1.434, 0.885, 0, { material: 'Legno', climb: true });
  for (const side of [-1, 1])
    for (const k of [-1, 1]) g.box([a + side * 0.236, 0.429, v + 0.586 * k], [0.064, 0.856, 0.072], legno);
  g.box([a, 0.85, v], [0.633, 0.072, 1.436], abete);
  scorta(c, b, fit.point(a, v + 0.22, 0.889));
  const x = b.mid - s * 1.47;
  if (t === 0) {
    for (let i = 0; i < 3; i++) {
      const altura = 0.44 + 0.136 * i;
      g.drum([x, altura * 0.5, zona + (i - 1) * 0.684], 0.298, altura, abete);
      for (const h of [0.076, altura - 0.076]) g.drum([x, h, zona + (i - 1) * 0.684], 0.309, 0.05, acciaio);
      fit.box(x, zona + (i - 1) * 0.684, 0.575, 0.58, altura, 0, { material: 'Legno', climb: true });
    }
  } else if (t === 1) {
    g.box([x, 0.924, zona], [0.601, 1.828, 1.201], 0x506058);
    for (const q of [-1, 1]) {
      g.box([x + 0.301, 0.925, zona + q * 0.29], [0.039, 1.779, 0.569], 0x657879);
      g.box([x + 0.337, 1.035, zona + q * 0.081], [0.034, 0.124, 0.038], ghisa);
      for (let j = 0; j < 5; j++)
        g.box([x + 0.334, 1.661 - j * 0.051, zona + q * 0.3], [0.023, 0.016, 0.424], ghisa);
    }
    fit.box(x, zona, 0.645, 1.24, 1.834, 0, { material: 'Metallo' });
  } else if (t === 2) {
    for (let i = 0; i < 4; i++) {
      const z = zona - 0.679 + 0.384 * i;
      g.beam([a + s * 0.22, 0.037, z], [a + s * 0.289, 2.416, z - 0.11], 0.031, 0.042, abete);
      g.drum([a + s * 0.289, 2.39, z - 0.11], 0.123, 0.164, acciaio);
    }
    for (let i = 0; i < 2; i++) {
      const z = zona + 0.3 - i * 0.55;
      g.box([x, 0.306, z], [0.518, 0.593, 0.535], 0xa77946);
      for (const v of [-0.14, 0.14]) g.box([x, 0.322 + v, z], [0.527, 0.04, 0.548], legno);
    }
    fit.box(x, zona, 0.52, 1.113, 0.632, 0, { material: 'Legno', climb: true });
  } else {
    const z = zona;
    g.drum([x, 0.872, z], 0.273, 1.612, 0x925538);
    for (const h of [0.149, 1.521]) g.drum([x, h, z], 0.284, 0.079, ghisa);
    g.pipe([x, 1.667, z], [x, 2.441, z], 0.055, acciaio);
    g.pipe([x, 2.441, z], [x + s * 0.34, 2.441, z], 0.055, acciaio);
    l.oval([x, 0.736, z + 0.278], [0.059, 0.079, 0.02], 0xff5023);
    fit.box(x, z, 0.538, 0.574, 1.66, 0, { material: 'Metallo' });
  }
  for (const side of [-1, 1]) {
    const u = b.mid + side * 1.711;
    for (let i = 1; i < d / 2.63; i++)
      g.box([u, 1.405, (-d / 2.63) * i], [0.168, 2.81, 0.142], tinte.scuro);
  }
}
