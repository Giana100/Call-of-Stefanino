import { lit, matte, V } from '../sistemi/Scena.js';
import { parte, etichetta, scritta, lati, asseZ, PI } from './Officina.js';
const blu = 0x153348,
  carbone = 0x172432,
  panna = 0xfff4d7,
  scafo = 0xfffcf3,
  ruggine = 0xb23b23,
  ombra = 0x9aacae,
  sole = 0xffaf39,
  vetro = 0x284e62,
  ottone = 0xf7bf6d;
const { abs, sin, exp } = Math;

// Sezioni di carena dalla poppa al bulbo di prua (X, semilarghezza, rialzo).
const sezioni = [
  [-79, 0.04, 0.25],
  [-76, 0.66, 0.1],
  [-71, 0.906, 0],
  [-58, 1, 0],
  [5, 1, 0],
  [44, 0.985, 0],
  [53, 0.928, 0.1],
  [61, 0.805, 0.44],
  [71, 0.531, 1.38],
  [80, 0.143, 2.57],
  [82, 0.025, 2.93],
];
const ponti = [
  [-10, 0.14, carbone],
  [-8, 0.641, ruggine],
  [-5, 0.903, ruggine],
  [-4.29, 0.942, carbone],
  [-3.75, 0.964, sole],
  [0.1, 0.997, blu],
  [4, 1, blu],
  [4.46, 1.01, ottone],
  [5.1, 1, blu],
  [7.28, 1, scafo],
];
function vert(i, j, s) {
  const [x, k, h] = sezioni[i],
    [y, r] = ponti[j];
  return [x * (0.87 + r * 0.13), y + h * r, s * 11.3 * k * r];
}
function costato(g) {
  for (let i = 1; i < sezioni.length; i++) {
    for (const s of lati) {
      for (let j = 1; j < ponti.length; j++) {
        const v = [vert(i - 1, j - 1, s), vert(i, j - 1, s), vert(i, j, s), vert(i - 1, j, s)];
        if (s < 0) v.reverse();
        g.quad(...v, ponti[j][2]);
      }
    }
    const alto = ponti.length - 1;
    g.quad(vert(i - 1, alto, 1), vert(i, alto, 1), vert(i, alto, -1), vert(i - 1, alto, -1), 0xb68d5e);
    g.quad(vert(i - 1, 0, -1), vert(i, 0, -1), vert(i, 0, 1), vert(i - 1, 0, 1), carbone);
  }
  for (const j of [0, sezioni.length - 1])
    for (let k = 1; k < ponti.length; k++) {
      const v = [vert(j, k - 1, -1), vert(j, k, -1), vert(j, k, 1), vert(j, k - 1, 1)];
      if (!j) v.reverse();
      g.quad(...v, blu);
    }
}
export function transatlantico(root) {
  // Due gruppi di superfici rigide e la scritta sui due lati.
  parte(
    root,
    (g) => {
      costato(g);
      g.oval([65, -6, 0], [19, 5.8, 5], ruggine, [0, 0, 0.079], 9);
      for (const s of lati) {
        // Galeries, cabines, sabords et daviers des canots de sauvetage.
        for (let j = 0; j < 48; j++) {
          const x = -54 + j * 2.03;
          for (const y of [1.01, 5.89]) {
            g.box(
              [x, y, s * (y < 4 ? 11.23 : 11.29)],
              [0.896, y < 4 ? 0.633 : 1.07, 0.23],
              y < 4 ? 0x567380 : vetro,
            );
          }
        }
        for (let j = 0; j < 9; j++) {
          const x = -48 + 9.58 * j;
          for (const k of lati)
            g.beam([x + 2.37 * k, 9.41, s * 9.41], [x + 2.37 * k, 10.72, s * 11.41], 0.25, 0.24, ombra);
          g.oval([x, 8.79, s * 11.17], [8.27, 2.38, 2.37], 0xf56725, null, 8);
          g.box([x, 9.61, s * 11.19], [5.82, 0.87, 1.84], panna);
          g.box([x, 9.68, s * 12.116], [4.86, 0.44, 0.065], vetro);
          g.box([x, 9.014, s * 12.296], [5.32, 0.184, 0.072], sole);
        }
        for (const k of [1, 2, 3]) {
          g.oval([-68, -7.33, 4.6 * s], [0.57, 1.92, 4.3], 0xa77042, [(k * PI) / 3, 0, 0]);
        }
        g.pipe([-61, -5, 4.6 * s], [-69, -7.55, 4.6 * s], 0.541, carbone, 8);
        g.box([-67, -8.04, 0], [3.33, 5.38, 0.58], ruggine);
        // Ancora a ceppo.

        g.pipe([62, 5.416, s * 9.26], [62, 1.132, s * 9.12], 0.233, carbone, 7);
        for (const m of lati)
          g.pipe([62, 1.132, 9.12 * s], [62 + m * 1.274, 2.204, s * (9.086 - 0.21 * m)], 0.251, carbone, 6);
        g.drum([62, 5.459, s * 9.29], 0.817, 0.46, carbone, asseZ, 8);
      }
      for (let j = 0; j < 5; j++) {
        const x = -4 + j * 1.39,
          y = 7.562 + 3.18 * j,
          w = 115 - j * 6,
          d = 19.87 - j * 0.573;
        g.box([x, y + 0.92, 0], [w, 3.01, d], j ? scafo : panna);
        g.box([x, y + 1.368, 0], [w + 0.43, 1.542, d + 0.31], vetro);
        g.box([x, y + 2.53, 0], [w + 2, 0.44, d + 1.61], scafo);
        for (let i = 0; i < w / 3; i++) {
          g.box([x - w * 0.5 + 1.56 + i * 3, y + 1.65, 0], [0.271, 2.122, d + 0.49], panna);
        }
        for (const m of lati)
          g.box([x, y + 2.877, m * (d / 2 + 0.599)], [w + 2, 0.665, 0.163], parapetto(j));
      }
      g.box([41, 21.88, 0], [17, 3.77, 23.3], scafo);
      g.box([42.7, 22.055, 0], [15.44, 1.91, 24.13], 0x234d5c);
      g.box([42.9, 23.33, 0], [16.28, 0.64, 25.23], panna);
      for (let j = 0; j < 9; j++)
        g.box([50.473, 22.09, -10.79 + j * 2.694], [0.22, 2.12, 0.265], scafo, [0, 0, -0.142]);
      // Due fumaioli color tuorlo, albero di trinchetto e cupole radar.
      for (const x of [-28, -4]) {
        g.oval([x, 23.27, 0], [18, 4.49, 14], panna);
        for (const [y, r, col] of [
          [26.7, 5.11, sole],
          [29.98, 4.99, panna],
          [30.83, 4.98, ruggine],
          [32.22, 4.88, carbone],
        ]) {
          g.drum(
            [x - 0.17 * (y - 23), y, 0],
            r,
            y === 26.7 ? 6.05 : 1.21,
            col,
            [0, 0, 0.172],
            13,
            r - 0.218,
          );
        }
      }
      for (const x of [-43, 15, 26]) {
        g.drum([x, 24.4, 0], 2.58, 4.31, ombra, null, 9, 1.51);
        g.oval([x, 26.637, 0], [5.31, 5.63, 5.31], scafo, null, 11);
      }
      for (const [x, y, h] of [
        [62, 7.9, 18],
        [37, 22, 13],
        [-61, 9, 17],
      ]) {
        g.pipe([x, y, 0], [x - 1, y + h, 0], 0.275, panna, 7, 0.122);
        for (const j of [0.57, 0.84]) g.box([x - j, y + h * j, 0], [0.56, 0.381, 8.6 * (1.5 - j)], ombra);
        for (const s of lati) g.pipe([x - 1, y + h - 1, 0], [x - 3, y, 7.98 * s], 0.055, carbone, 4);
      }
      for (let i = 0; i < 3; i++)
        g.box([-64.375 - i * 1.437, 25.02, 0], [1.48, 2.821, 0.13], [0x298657, 0xfff9e4, 0xde423b][i], [
          0,
          0.08 * sin(i * 2),
          0,
        ]);
    },
    matte,
  );
  parte(
    root,
    (g) => {
      for (const s of lati)
        for (let i = 0; i < 33; i++) {
          const x = -46 + i * 2.82;
          g.box([x, 14.037, s * 10.049], [1.33, 0.364, 0.168], i % 3 ? 0xffe2a0 : 0xd36c2c);
        }
      for (let i = 0; i < 7; i++) g.oval([35 + 2.243 * i, 23.914, 0], [0.71, 0.73, 0.71], 0xffcb61);
    },
    lit,
  );
  for (const s of lati)
    etichetta(
      root,
      [25, 2.48, s * 11.411],
      23.7,
      3.51,
      (g, w, h) => {
        scritta(g, 'PORTO DI LUCO', w / 2, h * 0.54, h * 0.88, '#ffe6a8', w * 0.98, 'Georgia');
      },
      [0, s < 0 ? PI : 0, 0],
      512,
    );
}
function parapetto(j) {
  return j === 4 ? 0xffdca3 : 0xc6d3d2;
}

// Il transito è fissato dal seed. Il titolo comincia alla prima porzione di
// scafo visibile, e non viene riavviato se ci si volta o si torna dal menu.
const q = V(),
  dx = V();
export function rotta(o, t, s, c, root) {
  const frac = (t - o.partenza) / 81;
  if (frac < 0 || frac > 1) return false;
  root.position.set(o.x + o.m * o.lunghezza * frac, o.y, o.z - o.n * o.lunghezza * frac);
  if (o.annunciata || s.indoor || s.layer < 0) return true;
  const cam = c.engine.cam,
    fog = c.engine.scene.fog?.density || 0.004;
  const r = c.incontri.ray;
  for (const u of [0, 55, -55]) {
    dx.set(root.position.x + o.m * u, root.position.y + 9, root.position.z - o.n * u);
    const d = dx.distanceTo(cam.position);
    if (d > 355 || exp(-((fog * d) ** 2)) < 0.237) continue;
    q.copy(dx).project(cam);
    if (q.z <= -1 || q.z >= 1 || abs(q.y) > 0.975 || abs(q.x) > 0.973) continue;
    r.origin.copy(cam.position);
    r.direction.subVectors(dx, r.origin).normalize();
    if (!c.notte.raggio(r, d - 14)) {
      o.inVista = true;
      break;
    }
  }
  return true;
}

// Il catasto non contiene ogni singola foglia. La domanda alla GPU è asincrona
// e usa il normale disegno dello scafo, dopo le superfici opache del paese.
export function vedetta(o, engine) {
  const gl = engine.renderer.getContext();
  const scafo = o.radice.children[0];
  if (!gl.beginQuery || !gl.ANY_SAMPLES_PASSED) return null;
  const target = gl.ANY_SAMPLES_PASSED;
  o.radice.renderOrder = 520;
  let query = null,
    inCorso = false,
    attesa = false,
    misura = false;
  function reset() {
    if (query) gl.deleteQuery(query);
    query = null;
    attesa = inCorso = misura = false;
  }
  scafo.onBeforeRender = (renderer, scene, cam) => {
    if (!misura || attesa || cam !== engine.cam || gl.isContextLost()) return;
    query ??= gl.createQuery();
    if (!query) return;
    gl.beginQuery(target, query);
    inCorso = true;
  };
  scafo.onAfterRender = () => {
    if (!inCorso) return;
    gl.endQuery(target);
    inCorso = false;
    attesa = true;
  };
  return {
    reset,
    visibile(prova) {
      misura = prova;
      if (!prova) {
        if (query) reset();
        return false;
      }
      if (!attesa || !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return false;
      attesa = false;
      if (!gl.getQueryParameter(query, gl.QUERY_RESULT)) return false;
      reset();
      return true;
    },
  };
}
