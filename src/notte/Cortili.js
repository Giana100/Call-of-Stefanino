import { Model, group, soloFisica } from '../sistemi/Scena.js';

// Ascisse misurate sui prospetti, con spazio per la rincorsa e l'uscita.
// Le strutture d'emergenza fanno parte del solo allestimento notturno.
const sedi = [
  ['panca', 53.12436, -131.2213, -0.55523],
  ['panca', 39.095, -116.205, -0.50991],
  ['panca', -0.52219, -108.22079, -0.5595],
  ['cassonetto', 95.99461, -114.19991, -0.56802],
  ['cassonetto', 52.15, -76.985, 2.46512],
  ['cassonetto', -33.595, -175.34, 2.50083],
  ['balcony', 93.95, -172.145, -2.18684],
  ['balcony', 22.08971, -164.30245, 2.54577],
  ['balcony', 100.27113, -63.10155, -1.91214],
  ['balcony', 2.5269, -201.40846, 0.93507],
];
const ferro = 0x303c38,
  acciaio = 0x838c86;
const legno = [0x93603d, 0x935636, 0x764a32, 0x754c37];
function panca(g, solido, k) {
  for (let j = 0; j < 5; j++) {
    g.box([0, 0.456, 0.225 - j * 0.104], [1.92, 0.049, 0.092], legno[(k + j) % 4]);
    for (let s of [-1, 1]) g.drum([s * 0.741, 0.482, 0.225 - j * 0.104], 0.009, 0.005, ferro, null, 6);
  }
  for (let s of [-1, 1]) {
    const x = 0.74 * s;
    g.box([x, 0.393, 0.009], [0.059, 0.078, 0.551], ferro);
    for (const d of [-1, 1]) {
      g.box([x, 0.173, d * 0.18], [0.056, 0.513, 0.057], ferro, [d * -0.181, 0, 0]);
      g.box([x, -0.016, d * 0.217], [0.136, 0.105, 0.128], ferro);
    }
    g.box([x, 0.566, -0.243], [0.053, 0.435, 0.048], ferro, [-0.168, 0, 0]);
  }
  g.box([0, 0.283, 0.015], [1.51, 0.058, 0.048], ferro);
  for (let i = 0; i < 2; i++)
    g.box(
      [0, 0.606 + 0.111 * i, -0.198 - 0.019 * i],
      [1.92, 0.103, 0.052],
      legno[(i + k) % 4],
      [-0.168, 0, 0],
    );
  solido('panca', 0, 0.017, -0.066, 1.92, 0.511, 0.48, 'Legno');
  solido('panca', 0, -0.223, 0.401, 1.92, 0.101, 0.778, 'Legno');
}
function cassonetto(g, solido, k) {
  const plastica = [0x355d52, 0x385363, 0x555853][k % 3];
  g.box([0, 0.59, 0], [1.273, 0.893, 0.755], plastica);
  for (const s of [-1, 1]) {
    for (const j of [-1, 1]) {
      const x = s * 0.528,
        z = j * 0.276;
      g.box([x, 0.133, z], [0.105, 0.111, 0.11], acciaio);
      g.drum([x, 0.065, z], 0.093, 0.064, 0x22282a, [0, 0, Math.PI * 0.5]);
      g.drum([x, 0.065, z], 0.037, 0.077, acciaio, [0, 0, Math.PI * 0.5]);
      for (let i = 0; i < 4; i++)
        g.box(
          [s * 0.518, 0.756 - i * 0.081, j * 0.391],
          [0.119, 0.068, 0.017],
          i % 2 ? 0xb43b2b : 0xe9dbc7,
          [0, 0, -0.227],
        );
    }
    g.box([s * 0.656, 0.887, 0], [0.084, 0.127, 0.225], ferro);
    g.box([s * 0.653, 0.842, 0], [0.059, 0.041, 0.337], acciaio);
    g.box([s * 0.212, 0.637, 0], [0.048, 0.69, 0.812], plastica);
  }
  g.box([0, 1.023, 0], [1.386, 0.094, 0.863], ferro);
  for (const s of [-1, 1]) {
    g.box([s * 0.332, 1.103, 0], [0.647, 0.064, 0.816], plastica);
    for (const j of [-1, 1]) g.box([s * 0.332 + j * 0.181, 1.137, 0], [0.044, 0.031, 0.669], plastica);
    g.box([s * 0.332, 1.09, 0.431], [0.245, 0.042, 0.063], acciaio);
  }
  g.box([0, 0.18, 0.402], [0.67, 0.037, 0.092], ferro);
  solido('cassonetto', 0, 0, 0.035, 1.34, 0.863, 1.156, 'Metallo');
}

function deposito(g, solido, k) {
  // Il piano di carico è sorretto da due file di casse, con corrimano
  // laterali. Il lato lungo è aperto per la presa e per la discesa.
  const h = 2.09;
  for (const s of [-1, 1]) {
    const x = s * 0.712;
    for (let j = 0; j < 2; j++) {
      const y = j * 0.943 + 0.451;
      g.box([x, y, 0], [1.381, 0.919, 1.393], legno[(j + k) % 4]);
      for (let i = 0; i < 8; i++) {
        g.box([x - 0.588 + 0.168 * i, y, 0.703], [0.156, 0.9, 0.032], legno[(i + k) % 4]);
        g.box([s * 1.41, y, -0.593 + 0.169 * i], [0.033, 0.902, 0.155], legno[(i + k + 1) % 4]);
      }
      for (const r of [-1, 1]) {
        g.box([x, y + r * 0.394, 0.733], [1.393, 0.099, 0.069], 0xad7746);
        g.box([s * 1.433, y + r * 0.394, 0], [0.066, 0.099, 1.49], 0xa17549);
        g.box([x + r * 0.591, y, 0.763], [0.047, 0.94, 0.015], ferro);
      }
      g.box([x, y, 0.737], [1.397, 0.09, 0.049], 0x96603f, [0, 0, s * 0.496]);
    }
    g.box([x, -0.047, 0], [1.398, 0.153, 1.416], 0x4d382e);
    for (const j of [-1, 0, 1]) {
      const r = s * 1.391;
      g.drum([r, h + 0.462, 0.694 * j], 0.029, 0.962, acciaio);
      g.box([r, h + 0.018, 0.694 * j], [0.144, 0.041, 0.112], ferro);
      g.drum([r, h + 0.81, 0.694 * j], 0.032, 0.144, 0xb46230);
    }
    for (const a of [0.44, 0.938])
      g.pipe([s * 1.391, h + a, -0.714], [s * 1.391, h + a, 0.714], 0.034, acciaio);
    solido('ringhiera', s * 1.391, 0, h, 0.072, 1.43, h + 0.967, 'Metallo');
  }
  for (let j = 0; j < 4; j++) g.box([-0.99 + 0.66 * j, 1.924, 0], [0.093, 0.165, 1.52], 0x644731);
  for (let i = 0; i < 9; i++)
    g.box([0, h - 0.052, -0.681 + i * 0.17], [2.993, 0.103, 0.164], legno[(i + k) % 4]);
  for (let j = -4; j <= 4; j++)
    g.box([j * 0.33, h - 0.057, 0.766], [0.267, 0.062, 0.009], j % 2 ? 0xf0bd53 : ferro, [0, 0, 0.097]);
  solido('balcony', 0, 0, -0.109, 2.908, 1.515, h, 'Legno');
}
export function cortili(c, root) {
  const corpi = [];
  for (const [i, [tipo, x, z, a]] of sedi.entries()) {
    const m = Math.cos(a),
      n = Math.sin(a),
      offset = tipo === 'panca' ? 1.46 : tipo === 'balcony' ? 0.842 : 1.63;
    const X = x + offset * n,
      Z = z + offset * m,
      y = c.level.alt(X, Z);
    const solido = (kind, u, v, b, w, d, top, material) =>
      corpi.push(
        c.interactions.add({
          kind,
          x: X + m * u + n * v,
          z: Z - u * n + m * v,
          n,
          m,
          y: y + b,
          w,
          d,
          h: top - b,
          solid: true,
          hit: true,
          climb: true,
          material,
          notturno: true,
          disabled: true,
        }),
      );
    const g = new Model();
    ({ panca, cassonetto, balcony: deposito })[tipo](g, solido, i);
    if (soloFisica()) continue;
    const o = group(root, 'Cortile · ' + tipo);
    o.position.set(X, y, Z);
    o.rotation.y = a;
    g.mesh(o, undefined, true);
  }
  return corpi;
}
