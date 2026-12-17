import { Model, lit, steel, group } from './Scena.js';
const { PI, sin, cos } = Math;
const rubber = 0x21242a,
  seat = 0x343137,
  metal = 0x858c91,
  glass = 0x293e46,
  cream = 0xf9efd3;
export function pneumatico(m, x, z, r, w, axle = r, color = metal, segments = 12) {
  const a = [0, 0, PI / 2];
  m.drum([x, axle, z], r, w, rubber, a, segments);
  m.drum([x, axle, z], r * 0.625, w + 0.018, color, a, segments);
  m.drum([x, axle, z], r * 0.32, w + 0.039, seat, a, segments);
  return m;
}
// Mezzi di gioco orientati lungo +Z. Il cassone può ospitare carico o un motore d'aereo.
export function motocarro(tint = 0x297365, flying = false) {
  const m = new Model(),
    yellow = 0xfaaa39;
  m.box([0, 0.347, -0.02], [0.877, 0.15, 2.021], rubber);
  m.box([0, 0.584, 0.71], [1.032, 0.394, 0.923], tint);
  m.box([0, 1.107, 0.718], [0.991, 0.706, 0.871], glass);
  m.box([0, 1.463, 0.687], [1.091, 0.092, 0.97], tint);
  m.box([0, 0.822, 0.251], [1.056, 1.241, 0.046], tint);
  m.box([0, 0.488, 0.52], [1.039, 0.028, 0.43], seat);
  for (const d of [-1, 1]) {
    m.box([d * 0.51, 1.093, 0.344], [0.059, 0.77, 0.193], tint);
    m.beam([d * 0.512, 0.755, 1.189], [d * 0.511, 1.453, 1.141], 0.055, 0.055, tint);
    m.box([d * 0.515, 0.814, 0.746], [0.028, 0.094, 0.863], tint);
    m.box([d * 0.517, 1.137, 0.797], [0.034, 0.595, 0.026], tint);
    m.box([d * 0.534, 0.713, 0.54], [0.031, 0.027, 0.155], rubber);
    m.box([d * 0.507, 0.588, 1.164], [0.042, 0.217, 0.084], yellow);
    m.pipe([d * 0.479, 1.028, 1.143], [d * 0.681, 1.04, 1.066], 0.012, rubber);
    m.box([d * 0.69, 1.108, 1.062], [0.065, 0.157, 0.081], rubber);
    m.box([d * 0.485, 0.476, -0.709], [0.251, 0.178, 0.666], tint);
    pneumatico(m, d * 0.495, -0.717, 0.212, 0.151);
    m.box([d * 0.424, 0.446, -1.292], [0.154, 0.084, 0.038], 0xac2115);
    m.box([d * 0.443, 1.156, 1.17], [0.033, 0.532, 0.023], rubber, [0, 0, d * 0.03]);
  }
  m.box([0.13, 1.034, 1.16], [0.486, 0.021, 0.018], rubber, [0, 0, 0.32]);
  m.box([0, 0.609, 1.178], [0.394, 0.134, 0.063], rubber);
  m.box([0, 0.607, 1.214], [0.274, 0.118, 0.038], cream);
  m.box([0, 0.455, 1.076], [0.299, 0.143, 0.51], tint);
  m.box([0, 0.39, 1.225], [0.33, 0.098, 0.267], tint, [0.37, 0, 0]);
  pneumatico(m, 0, 1.084, 0.208, 0.157);
  m.box([0, 0.582, -0.521], [1.199, 0.103, 1.557], tint);
  m.box([0, 0.722, -1.279], [1.197, 0.283, 0.048], tint);
  m.box([0, 0.421, -1.304], [0.311, 0.106, 0.028], cream);
  for (const d of [-1, 1]) {
    m.box([d * 0.575, 0.728, -0.511], [0.048, 0.28, 1.544], tint);
    for (let j = 0; j < 6; j++) m.box([d * 0.601, 0.721, -1.182 + j * 0.276], [0.019, 0.227, 0.027], tint);
    m.box([d * 0.579, 0.866, -0.504], [0.059, 0.034, 1.582], metal);
  }
  if (flying) {
    m.box([0, 0.966, -0.47], [0.74, 0.671, 0.955], rubber);
    m.box([0, 1.219, -0.481], [0.796, 0.423, 0.804], yellow);
    for (let i = 0; i < 5; i++) m.box([0, 1.069 + i * 0.065, -0.892], [0.601, 0.044, 0.041], 0x494d47);
    m.pipe([0.295, 1.421, 0.5], [0.441, 2.832, 0.086], 0.016, seat);
    m.oval([0.442, 2.841, 0.078], [0.066, 0.08, 0.071], 0xfe4333);
    m.drum([0, 1.55, 0.836], 0.126, 0.091, rubber);
    m.drum([0, 1.674, 0.836], 0.104, 0.197, yellow);
    for (const d of [-1, 1]) {
      m.pipe([d * 0.335, 1.12, -0.45], [d * 1.472, 1.489, -0.127], 0.069, metal);
      m.pipe([d * 0.435, 0.762, 0.836], [d * 1.472, 1.489, -0.127], 0.039, tint);
      m.drum([d * 1.472, 1.508, -0.127], 0.164, 0.29, seat);
      m.drum([d * 1.472, 1.584, -0.127], 0.174, 0.072, yellow);
      m.pipe([d * 0.281, 0.851, -0.759], [d * 0.441, 1.118, -1.334], 0.071, rubber);
    }
  }
  return m;
}
export function drone(parent) {
  const body = group(parent, 'Ape · Radio Luco');
  motocarro(0x228a89, true).mesh(body, steel, true);
  const rotors = [];
  for (const d of [-1, 1]) {
    const prop = new Model();
    for (let i = 0; i < 3; i++) {
      const a = (i * PI * 2) / 3;
      prop.box([0.649 * sin(a), 0, 0.649 * cos(a)], [0.151, 0.023, 1.26], rubber, [0, a, 0.193]);
      prop.box([1.254 * sin(a), 0, 1.254 * cos(a)], [0.156, 0.024, 0.116], 0xffc338, [0, a, 0.193]);
    }
    prop.oval([0, 0.024, 0], [0.25, 0.239, 0.25], metal);
    const r = prop.mesh(body);
    r.position.set(d * 1.472, 1.687, -0.127);
    rotors.push(r);
  }
  const lamps = new Model()
    .oval([0, 1.701, 0.836], [0.25, 0.212, 0.25], 0xffc631)
    .box([0, 0.607, 1.239], [0.247, 0.102, 0.037], 0xfff2b3)
    .mesh(body, lit);
  return { body, rotors, lamps };
}
