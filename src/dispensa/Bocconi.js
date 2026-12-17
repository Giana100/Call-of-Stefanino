import { Model } from '../sistemi/Scena.js';

const { sin, cos, PI } = Math,
  O = [0, 0, 0],
  piatto = [PI / 2, 0, 0];
function disco(r, h, color) {
  return new Model().drum(O, r, h, color, piatto, 12);
}
const carta = 0xfff4d3,
  pasta = 0xfbc452,
  oro = 0xffdd88;
function tubo(r, h, n, crema) {
  const m = new Model();
  // L'interno deve restare visibile da entrambe le estremità.
  const xy = (j, s, z) => [s * r * cos((PI * 2 * j) / n), s * r * sin((PI * 2 * j) / n), z * h];
  for (let i = 0; i < n; i++) {
    const a = i % 2 ? 1 : 0.95;
    const p = xy(i, a, -0.5),
      q = xy(i + 1, 1.95 - a, -0.5),
      u = xy(i, a, 0.5),
      v = xy(i + 1, 1.95 - a, 0.5);
    const b = xy(i, 0.68, 0.5),
      c = xy(i + 1, 0.68, 0.5),
      d = xy(i, 0.68, -0.5),
      e = xy(i + 1, 0.68, -0.5);
    m.quad(p, q, v, u, i % 2 ? 0xd38227 : pasta)
      .quad(u, v, c, b, oro)
      .quad(d, e, q, p, oro)
      .quad(c, e, d, b, 0xbd6929);
  }
  if (crema)
    m.oval(O, [r * 1.48, r * 1.4, h * 1.39], carta, null, 9).oval(
      [0, 0, -0.67 * h],
      [0.06, 0.06, 0.06],
      0xae2821,
      null,
      6,
    );
  return m;
}
export function bricioleInVolo() {
  const m = {};
  m.pistacchio = new Model().oval(O, [0.088, 0.074, 0.165], 0x9dc036);
  for (let j of [-1, 1])
    m.pistacchio.oval([0.034 * j, 0.004, -0.009], [0.044, 0.096, 0.166], 0xf9ce73, [0, -0.183 * j, 0], 7);
  m.ceci = new Model()
    .oval(O, [0.108, 0.13, 0.103], 0xe49932)
    .oval([0.039, 0.046, -0.013], [0.047, 0.056, 0.052], 0xffdc75, null, 5);
  m.spicchi = disco(0.091, 0.052, 0xe07511);
  for (let i = 0; i < 6; i++) {
    const k = (PI * i) / 3;
    m.spicchi.oval(
      [0.046 * cos(k), 0.046 * sin(k), -0.029],
      [0.075, 0.04, 0.023],
      i % 2 ? 0xffb132 : 0xffda5d,
      [0, 0, k],
      6,
    );
  }
  m.cannolo = tubo(0.081, 0.19, 10, true);
  m.doppi = tubo(0.066, 0.156, 10, true);
  const stella = (m.pastina = new Model());
  for (let i = 0; i < 10; i++) {
    const p = (n, z, r = n % 2 ? 0.047 : 0.099) => [r * cos(n * PI * 0.2), r * sin(n * PI * 0.2), z];
    const f = p(i, 0.012),
      g = p(i + 1, 0.012),
      a = p(i, -0.012),
      b = p(i + 1, -0.012);
    stella
      .quad(f, g, p(i + 1, 0.012, 0.021), p(i, 0.012, 0.021), oro)
      .quad(b, a, p(i, -0.012, 0.021), p(i + 1, -0.012, 0.021), pasta)
      .quad(a, b, g, f, 0xce6e15);
  }
  m.rigatoni = tubo(0.053, 0.184, 16);
  m.popcorn = new Model();
  for (let i = 0; i < 4; i++)
    m.popcorn.oval(
      [0.043 * cos(i * 2), 0.038 * sin(i * 2), 0.014 * i],
      [0.097, 0.073, 0.092],
      i === 3 ? 0xf5b142 : carta,
      null,
      6,
    );
  m.tortello = new Model()
    .box(O, [0.175, 0.042, 0.184], pasta)
    .oval([0, 0.019, 0], [0.156, 0.094, 0.15], oro, null, 8);
  for (let i = -2; i <= 2; i++)
    for (let s of [-1, 1]) m.tortello.box([i * 0.036, 0.021, s * 0.079], [0.017, 0.009, 0.039], oro);
  m.uvetta = new Model().oval(O, [0.091, 0.108, 0.146], 0x703147, null, 7);
  for (let i = 0; i < 5; i++)
    m.uvetta.oval(
      [cos(i * 1.25) * 0.04, sin(i * 1.25) * 0.04, 0.004],
      [0.019, 0.022, 0.086],
      0xb2605c,
      null,
      5,
    );
  m.mulino = new Model()
    .oval(O, [0.089, 0.084, 0.169], pasta)
    .box([0, 0.039, 0], [0.007, 0.009, 0.106], 0x78422c);
  m.pepe = disco(0.041, 0.088, 0x40271f);
  m.fagioli = new Model().oval([0.014, 0, 0], [0.067, 0.095, 0.157], 0xa93d29);
  for (let s of [-1, 1]) m.fagioli.oval([-0.008, 0, 0.044 * s], [0.072, 0.095, 0.09], 0xb9512a, null, 6);
  m.fagioli.oval([-0.027, 0.023, 0], [0.016, 0.038, 0.034], carta, null, 4);
  m.lasagna = new Model().box(O, [0.187, 0.048, 0.171], 0xd1391a);
  for (let d of [-1, 1]) m.lasagna.box([0, d * 0.036, 0], [0.203, 0.023, 0.189], oro);
  m.cantucci = new Model()
    .oval(O, [0.089, 0.076, 0.141], 0xd38f3f, null, 6)
    .oval([0.016, 0.014, -0.051], [0.042, 0.043, 0.048], carta, null, 5);
  m.magnum = new Model().oval(O, [0.167, 0.131, 0.31], 0xb7601b, null, 8);
  for (let j = 0; j < 8; j++)
    m.magnum.oval(
      [cos(j * 1.44) * 0.069, sin(j * 1.44) * 0.06, 0.021 * j - 0.094],
      [0.043, 0.04, 0.04],
      carta,
      null,
      5,
    );
  m.olio = new Model()
    .box(O, [0.138, 0.057, 0.105], 0xcb762a)
    .oval([0, 0.024, 0], [0.151, 0.03, 0.108], oro, null, 6);
  m.reggiano = new Model().box(O, [0.089, 0.012, 0.139], 0xffe699);
  m.occhio = disco(0.089, 0.039, oro).drum([0, 0, -0.016], 0.049, 0.024, 0xbf2d16, piatto);
  m.grissini = new Model().drum(O, 0.019, 0.537, 0xc16e2f, piatto, 7, 0.014);
  m.balestra = new Model()
    .drum(O, 0.024, 0.69, 0xec942d, piatto, 8)
    .drum([0, 0, -0.299], 0.033, 0.048, 0x7b3133, piatto, 8);
  m.fionda = new Model()
    .oval(O, [0.108, 0.124, 0.115], 0xa45824)
    .drum([0, -0.051, 0], 0.029, 0.028, oro, null, 7);
  m.gelato = new Model()
    .oval(O, [0.157, 0.162, 0.149], 0xe59093)
    .oval([0, 0.016, -0.064], [0.107, 0.104, 0.091], 0xfce7b3, null, 7);
  m.meganavi = new Model()
    .box(O, [0.29, 0.18, 0.033], 0x19bd78)
    .box([-0.077, -0.081, 0], [0.069, 0.065, 0.033], 0x19bd78, [0, 0, 0.32]);
  for (let s of [-1, 1]) {
    for (let j = -1; j <= 1; j++)
      m.meganavi.oval([j * 0.069, 0.014, 0.018 * s], [0.033, 0.033, 0.014], 0xf7ffff, null, 6);
    for (let j = 0; j < 2; j++) {
      const x = 0.046 + j * 0.025;
      m.meganavi
        .beam([x, -0.045, 0.019 * s], [x + 0.016, -0.061, 0.019 * s], 0.006, 0.003, 0xacfbff)
        .beam([x + 0.016, -0.061, 0.019 * s], [x + 0.044, -0.036, 0.019 * s], 0.006, 0.003, 0xacfbff);
    }
  }
  m.nonci = new Model().box(O, [0.239, 0.15, 0.021], carta);
  for (let d of [-1, 1])
    for (let x of [-1, 1])
      m.nonci.beam([0.116 * x, 0.069, 0.012 * d], [0, -0.03, 0.012 * d], 0.008, 0.004, 0x9c1f25);
  m.proloco = new Model().drum(O, 0.042, 0.158, 0xb53f26, piatto, 9);
  for (let j of [-1, 1]) m.proloco.drum([0, 0, j * 0.078], 0.031, 0.018, 0xfad48e, piatto, 6);
  return m;
}
