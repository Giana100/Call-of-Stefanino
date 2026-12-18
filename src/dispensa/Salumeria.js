// MORTADELLA-12 · stessa superficie per l'insacco, l'intreccio e la fascetta.
// Millimetri reali, asse di rotazione locale Z. Il pezzo scorre sulla culla
// aperta, con gli organi di misura e i due manici fissati al solo basamento.
import { TAU, M, ORO, CREMA, ACCIAIO } from './Impasto.js';
import { alea, mescola, adesivo, tessera, bullone, placca, seme, sigillo, strumento } from './Filiera.js';
const { sin, cos, PI, round, max, min, sqrt } = Math;
const cen = -203,
  y0 = 7;
const inox = 0xc5c6c0,
  fumo = 0x404644,
  nero = 0x2a2723,
  vino = 0x822632;
const a0 = -413,
  a1 = 25;
export function raggioSalume(a, z) {
  const t = (z - a0) / (a1 - a0);
  const centro = 99.4 + 3.1 * sin(t * PI) + 1.52 * sin(0.032 * z - 0.72);
  // Pieghe corte vicino alla strozzatura e lungo la cucitura.
  return (
    centro +
    1.35 * sin(3 * a + z * 0.006) +
    1.08 * cos(2 * a - z * 0.012) +
    0.79 * sin(7 * a + 0.016 * z) +
    0.46 * sin(13 * a + 0.13 * z) +
    0.29 * cos(17 * a - z * 0.088)
  );
}
function pelle(a, z, b = 0) {
  const r = raggioSalume(a, z) + b;
  return [r * cos(a), y0 + r * sin(a), z];
}
function trancio(g) {
  // Sezione piana a coltello, bordo del budello arrotolato.
  const n = g.n(82, 12),
    m = g.n(34, 6);
  let prev;
  const profilo = [
    [-473, 0],
    [-471, 0.112],
    [-465, 0.132],
    [-460, 0.11],
    [-458, 0.16],
    [-454, 0.341],
    [-445, 0.536],
    [-438, 0.711],
    [-429, 0.88],
    [-420, 0.976],
  ];
  for (let j = 0; j <= m; j++) profilo.push([a0 + (j * (a1 - a0)) / m, 1]);
  profilo.push([30, 0.995], [33, 0.987], [34, 0.974], [33.9, 0.956], [33, 0.949], [32, 0]);
  for (const [z, f] of profilo) {
    const row = [];
    for (let i = 0; i < (f ? n : 1); i++) {
      const a = (i * TAU) / n;
      const plie = z < a0 ? max(0, 1 - (z + 460) / 45) : 0;
      const r = (raggioSalume(a, z) + plie * (1.8 * sin(a * 18 + z * 0.097) + 2 * cos(13 * a))) * f;
      const nuance =
        0.47 +
        0.168 * sin(a * 13 - z * 0.052) +
        0.21 * cos(0.039 * z + a * 3) +
        0.09 * cos(a * 18 + z * 0.005);
      row.push(g.v(r * cos(a), y0 + r * sin(a), z, mescola(0xa94348, 0xee8b87, nuance), M.salume));
    }
    if (prev) g.fasce(prev, row, n);
    prev = row;
  }
  g.arco((t) => pelle(t * TAU, 31, -1.34), 2.48, 0xb34845, M.salume, 81, 7);
  g.cilindro([0, y0, 33.36], 93, 1.32, 0xd47374, M.carne, 'z', 69, 0.46);
  // Granulometria della fetta. Campione con distanza minima per non sovrapporre
  // il taglio dei lardelli e dei pistacchi.
  const rng = alea(479),
    used = [];
  for (let i = 0; i < (g.hero ? 178 : g.hi ? 97 : g.mid ? 27 : 8); i++) {
    let r = 1.18 + 4.12 * (1 - i / (g.hero ? 195 : g.hi ? 110 : 55)) * (0.47 + rng());
    let x, y, ok;
    for (let j = 0; j < 20; j++) {
      const a = rng() * TAU,
        d = sqrt(rng()) * (91 - r);
      x = d * cos(a);
      y = d * sin(a);
      ok = !used.some(([xx, yy, rr]) => (x - xx) ** 2 + (y - yy) ** 2 < (r + rr + 0.7) ** 2);
      if (ok) break;
    }
    if (!ok) continue;
    used.push([x, y, r]);
    const pist = i % 11 === 1;
    seme(
      g,
      pist ? 'mandorla' : 'lardo',
      [x, y0 + y, 34.01],
      [r * (0.66 + rng() * 0.29), r, 0.91 + rng() * 0.42],
      pist ? 0x869136 : mescola(0xffd7be, 0xffefd7, rng()),
      pist ? M.foglia : M.crema,
      [0, 0, rng() * TAU],
      i < 16 ? 2 : 3,
      pist ? i : 0,
    );
  }
  g.cilindro([0, y0, -460], 15.5, 6.4, ORO, M.ottone, 'z', 32, 1);
  if (g.mid)
    for (let k = 0; k < 3; k++)
      g.anello([0, y0, -464.4 - k * 2], 13.51, 1.41, CREMA, M.tessuto, 'z', 17, 6);
}
export function intreccioSalume(g) {
  // Le due famiglie di spaghi si alternano al nodo. Il punto più interno
  // del filo comprime l'involucro di circa 0.5 mm. Nessuna scala in animazione.
  const fili = g.hi ? 10 : g.mid ? 7 : 4,
    giri = g.mid ? 1.08 : 0.72;
  const lun = a1 - a0,
    spessore = g.hi ? 1.55 : g.mid ? 2.13 : 3;
  const passi = g.hero ? 107 : g.hi ? 76 : g.mid ? 35 : 18;
  for (const s of [-1, 1])
    for (let k = 0; k < fili; k++) {
      const linea = [];
      for (let j = 0; j <= passi; j++) {
        const t = j / passi,
          a = TAU * (k / fili + s * giri * t);
        const nodo = 0.5 + 0.5 * s * cos(TAU * t * giri * fili);
        const solleva = 0.77 * nodo ** 5;
        const z = a0 + lun * t;
        linea.push(pelle(a, z, spessore * 0.7 + solleva));
      }
      g.corda(linea, spessore, (k + s + 1) % 4 === 0 ? 0xe6c38c : 0xeaca90, M.tessuto, g.hero ? 6 : 4);
    }
  for (const z of [a0, a1]) {
    for (const t of g.hi ? [-2, 1.73] : [0])
      g.arco((u) => pelle(TAU * u, z + t, 1.77), 2.5, 0xf4d5a3, M.tessuto, 76, 6);
    if (g.mid)
      for (let i = 0; i < fili; i++) {
        const a = TAU * (i / fili + (z === a1 ? giri : 0));
        g.oliva(pelle(a, z, 3.33), [3.6, 3.4, 3.31], 0xf3d39c, M.tessuto, 8);
      }
  }
}
function bolli(g) {
  // Fascetta di carta cerata calandrata intorno all'intreccio.
  const z = -157,
    h = 128;
  const proietta = (a, d, dr) => pelle(a, z + d, dr);
  const n = g.n(94, 14),
    m = g.n(14, 3);
  let last;
  for (let j = 0; j <= m; j++) {
    const row = [];
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n,
        d = h * (j / m - 0.5);
      row.push(g.v(...proietta(a, d, 4.56), j === 0 || j === m ? 0x932532 : 0xead29f, M.carta));
    }
    if (last) g.fasce(last, row, n);
    last = row;
  }
  for (const d of [-h / 2, h / 2]) g.arco((t) => proietta(t * TAU, d, 4.61), 1.03, vino, M.smalto, 93, 5);
  // Sul lato sinistro +U segue Z e +V sale lungo la circonferenza.
  for (const s of [-1, 1]) {
    const a = s < 0 ? PI : 0;
    tessera(
      g,
      s < 0 ? 'marca' : 'ingredienti',
      (u, v) => proietta(a + s * 1.122 * v, -s * 114 * u, 5.13),
      g.n(16),
      g.n(24),
    );
  }
  tessera(g, 'scala', (u, v) => proietta(PI * 0.5 - 0.47 * v, 101 * u, 5.16), g.n(20), g.n(9));
  if (g.mid)
    g.locale(proietta(PI * 0.73, 35, 5), [0, 0, -0.729], () =>
      sigillo(g, [0, 0, 0], [0, -PI * 0.5, 0], 19.58),
    );
}
function telaio(g) {
  // Scanalatura centrale aperta. Le due guide prendono il peso sui pattini.
  g.scatola([0, -124, -197], [107, 30, 526], fumo, M.inox, 8);
  g.scatola([0, -119, -196], [117, 16, 512], vino, M.rosso, 5);
  for (const s of [-1, 1]) {
    const a = s * 0.51;
    g.locale([0, y0, 0], [0, 0, a], () => {
      g.scatola([0, -123.7, -211], [32, 19, 468], inox, M.inox, 4);
      for (const z of [-374, -50]) {
        g.scatola([0, -110.4, z], [32, 14.6, 68], nero, M.gomma, 4);
        g.scatola([0, -136, z], [55, 15, 54], fumo, M.inox, 4);
      }
    });
    g.cilindro([s * 60, -128, -211], 10.85, 496, inox, M.inox, 'z', 26, 2);
    for (const z of [-424, -358, -88, 13]) {
      g.scatola([s * 55, -124, z], [39, 35, 23], inox, M.inox, 6);
      g.cilindro([s * 72, -124, z], 7.2, 7, nero, M.gomma, 'x', 16, 1.12);
      bullone(g, [s * 75, -124, z], 5.22, [0, (s * PI) / 2, 0]);
    }
    if (g.mid)
      g.corda(
        [
          [s * 48, -115, -450],
          [s * 70, -114, -463],
          [s * 74, -104, -458],
          [s * 74, -105, -335],
          [s * 58, -116, -316],
        ],
        4.2,
        0xb37046,
        M.ottone,
        9,
      );
  }
  placca(g, [-73, -122, -218], [0, -PI * 0.5, 0], 88);
  if (g.mid) {
    g.scatola([-65, -122, -217], [15, 48, 94], inox, M.inox, 3);
    g.scatola([65, -122, -217], [19, 39, 89], inox, M.inox, 4);
    placca(g, [74, -122, -217], [0, PI * 0.5, 0], 70, vino, 'attenzione', 30);
  }
  // Impugnature da affettatrice, teste con freno, inserti rigati.
  for (const [z, l] of [
    [-234, 144],
    [6, 112],
  ]) {
    const y = z === 6 ? -186 : -192;
    for (const s of [-1, 1]) {
      const zz = z + s * (l / 2 - 7);
      g.scatola([0, (y - 133) / 2, zz], [28, abs(y + 133) + 16, 18], inox, M.inox, 5);
      g.cilindro([0, y, zz], 24, 14, inox, M.inox, 'z', 28, 2.21);
      for (const sign of [-1, 1]) bullone(g, [sign * 14, y + 23, zz], 4.91, [0, (sign * PI) / 2, 0]);
    }
    g.giro(
      [0, y, z],
      [
        [-l / 2 + 10, 0],
        [-l / 2 + 10, 18],
        [-l / 2 + 15, 22],
        [-l / 2 + 21, 22],
        [0, 19],
        [l / 2 - 21, 22],
        [l / 2 - 15, 22],
        [l / 2 - 10, 18],
        [l / 2 - 10, 0],
      ],
      nero,
      M.gomma,
      'z',
      35,
    );
    if (g.hi)
      for (let i = -4; i <= 4; i++)
        g.anello([0, y, z + i * l * 0.054], 19.4 + 0.46 * Math.abs(i), 1.18, 0x52483b, M.gomma, 'z', 22, 5);
  }
  // Ponticello di comando spostato a sinistra dell'insacco.
  g.corda(
    [
      [-67, -126, -34],
      [-106, -121, -34],
      [-125, -96, -34],
      [-128, -56, -34],
      [-128, -26, -37],
    ],
    9,
    inox,
    M.inox,
    12,
  );
  g.scatola([-128, -58, -34], [31, 39, 31], vino, M.rosso, 7);
  strumento(g, [-128, -18, -23], [0.035, -0.12, 0], 26.5, 0.667);
  for (const k of [-1, 0, 1])
    g.cilindro(
      [-128 + k * 9.1, -62, -17.1],
      3.4,
      4,
      k === -1 ? 0xcafc92 : k === 0 ? 0xe79130 : 0x64201a,
      k < 0 ? M.luce : M.smalto,
      'z',
      14,
      0.84,
    );
  // Collare di espulsione, con luce interna maggiore del richiamo del salume.
  g.scatola([0, -133, -470], [81, 28, 68], inox, M.inox, 9);
  // Coperchio posteriore, fermo a baionetta e briglia fra i due pattini.
  g.scatola([0, -122, 64], [84, 25, 7], vino, M.rosso, 2);
  for (const s of [-1, 1]) bullone(g, [s * 32, -122, 68], 4.3);
  adesivo(g, 'logo', [0, -122, 67.67], 46, 11);
  g.gruppo(2, () => {
    g.parts[2].fulcro = [0, y0, -479];
    g.tubo([0, y0, -477], 132, 113, 37, inox, M.inox, 'z', 78);
    g.tubo([0, y0, -477], 135, 130, 19, vino, M.rosso, 'z', 77);
    g.tubo([0, y0, -514], 126, 114, 40, fumo, M.inox, 'z', 68);
    g.tubo([0, y0, -535], 132, 114, 16, inox, M.inox, 'z', 74);
    g.anello([0, y0, -543], 123, 4, ORO, M.ottone, 'z', 72, 7);
    if (g.mid)
      for (let i = 0; i < 10; i++) {
        const a = (TAU * i) / 10;
        bullone(g, [123 * cos(a), y0 + 123 * sin(a), -458], 4.9);
      }
  });
}
const { abs } = Math;
export function mortadella(g) {
  g.end = -547;
  g.grip = -235;
  telaio(g);
  g.gruppo(1, () => {
    g.parts[1].fulcro = [0, y0, cen];
    trancio(g);
    intreccioSalume(g);
    bolli(g);
  });
}
