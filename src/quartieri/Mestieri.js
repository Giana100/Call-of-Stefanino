import { pubblici } from '../notte/Piante.js';
import {
  targhetta,
  rivestimento,
  cantonale,
  finestra,
  gronda,
  portone,
  balcone,
  tubo,
  pietra,
  ardesia,
  nocciola,
  albume,
  ghisa,
  lati,
  tono,
  cotto,
  legno,
  verde as salvia,
  seme,
} from './Prospetti.js';
import { geranio, verde, lastre, tettoia } from './Verde.js';
const { PI, ceil, atan } = Math;

// Tettoia appesa alla muratura. Gli spioventi sono composti da un piano
// continuo in lontananza e dalle sole file di tegole in primo piano.
export function sporto(f, x, y, w, d = 1.08, mat = legno) {
  const g = f.strato('Portoni'),
    r = f.strato('Cotto', 1),
    a = f.strato();
  const delta = 0.218 * d;
  const n = ceil(w / 0.161),
    m = ceil(d / 0.335),
    passo = w / n;
  f.ombra(x, y, w, 0.106, 0.718, 'gronda');
  g.box([x, y - delta * 0.5, d * 0.5], [w, 0.076, d * 1.025], mat, [atan(0.218), 0, 0]);
  g.box([x, y - delta - 0.031, d], [w + 0.026, 0.127, 0.086], mat);
  a.box([x, y - delta * 0.5 + 0.049, d * 0.5], [w, 0.038, d * 1.028], tono(cotto, 0.793), [
    atan(0.218),
    0,
    0,
  ]);
  const rand = seme(77 + x * 329);
  for (let j = 0; j < m; j++) {
    const v = d * (1 - j / m) + 0.069;
    for (let i = 0; i < n; i++) {
      const u = x + (i + 0.5 - n * 0.5) * passo;
      f.forma(r, 'tegola', [u, y + 0.071 + 0.007 * j - v * 0.218, v], tono(cotto, 0.69 + rand() * 0.58), [
        passo / 0.162,
        1,
        d / (m * 0.326),
      ]);
    }
  }
  for (const s of lati) {
    const u = x + s * (w / 2 - 0.164);
    g.beam([u, y - 0.105, 0.019], [u, y - delta - 0.088, d - 0.073], 0.117, 0.114, mat);
    g.beam([u, y - delta - 0.591, 0.065], [u, y - delta - 0.09, d * 0.762], 0.085, 0.077, mat);
    g.box([u, y - 0.384, 0.124], [0.107, 0.916, 0.076], tono(mat, 0.78));
  }
}
export function lanterna(f, x, y, d = 0.376) {
  const g = f.strato('Ferro', 1);
  g.pipe([x, y + 0.326, 0.084], [x, y + 0.326, d], 0.014, ghisa);
  g.box([x, y + 0.238, 0.094], [0.097, 0.241, 0.083], ghisa);
  f.forma(g, 'voluta', [x, y + 0.188, d - 0.144], ghisa, [0.827, 0.769, 1], [0, PI / 2, 0], 1);
  f.forma(g, 'campana', [x, y + 0.322, d], 0x39302b, [1, 1, 1], [0, 0, PI], 1);
  f.luce(x, y + 0.007, d);
  g.drum([x, y + 0.007, d], 0.122, 0.203, 0xeccf93, null, 6, 0.089);
  g.drum([x, y - 0.107, d], 0.128, 0.033, ghisa, null, 6);
  g.drum([x, y + 0.109, d], 0.141, 0.081, ghisa, null, 6, 0.091);
  for (let j = 0; j < 6; j++) {
    const z = (j * PI) / 3;
    g.pipe(
      [x + 0.129 * Math.sin(z), y - 0.103, d + 0.129 * Math.cos(z)],
      [x + 0.098 * Math.sin(z), y + 0.106, d + 0.098 * Math.cos(z)],
      0.009,
      ghisa,
      4,
    );
  }
}
function telaio(f, b, c) {
  const g = f.strato('Portoni');
  for (const { u, h, w, hw, low } of b.porte) {
    const alt = h - low;
    for (const s of lati) {
      const x = u + s * (hw + 0.067);
      g.box([x, low + alt * 0.5, 0.214], [0.123, alt + 0.137, 0.179], c);
      g.box([x, low + alt * 0.5, 0.307], [0.054, alt - 0.084, 0.042], tono(c, 1.28));
      g.box([x, low + 0.097, 0.25], [0.166, 0.21, 0.151], tono(c, 0.688));
    }
    g.box([u, h + 0.062, 0.246], [w + 0.366, 0.144, 0.215], c);
    g.box([u, h + 0.165, 0.253], [w + 0.406, 0.065, 0.241], tono(c, 1.14));
    f.ombra(u, (h + low) / 2, w + 0.27, alt + 0.211, 0.37, 'finestra');
  }
}
function olio(f, b) {
  rivestimento(f, 5.492, 0xd3bd95, 0x8f8778, 0.28);
  telaio(f, b, 0x61412b);
  for (const x of [2.369, 6.041, 9.569])
    finestra(f, x, 4.153, {
      h: 1.392,
      w: 1.12,
      legno: salvia,
      stato: x < 3 ? 'chiusa' : 'aperta',
      ring: x > 8,
    });
  portone(f, 9.602, f.locale(9.602, 0.307) + 0.059, 1.493, 1.734, 0x50482e, true);
  balcone(f, 9.569, 3.371, 2.736, 0.953, false);
  // Portainsegna intagliato sotto un riparo di cotto.
  sporto(f, 4.242, 3.294, 6.513, 1.09);
  targhetta(f, 'LA MACINA', 4.262, 2.689, 0.412, 2.673, 0.388, '#464826', '#f5eac4');
  for (const x of [1.528, 7.023]) lanterna(f, x, 2.256, 0.552);
  tubo(f, 10.97, 5.478);
  gronda(f, { prof: 0.494 });
  lastre(f, 1.26, 7.3, 0.066, 1.136, 0.387, 0xa69583);
  for (const x of [1.58, 4.271, 7.657, 10.714])
    geranio(f, x, f.locale(x, 0.529) + 0.023, 0.529, 0xd8482e, 0.245);
  verde(f, 0.04, 1.39, 1.048, 0.97, 0.357);
  verde(f, 7.72, 8.357, 1.533, 1.076, 0.551, 0x656b36);
  verde(f, 8.53, 11.22, 4.351, 0.83, 0.279, 0x64692e);
}
function tela(f, b) {
  // Testata sotto falda. Il muretto esistente termina prima dello stipite.
  rivestimento(f, 4.739, 0xe0c9a6, 0x958c7e, 0.45);
  telaio(f, b, 0x634732);
  for (const x of [1.825, 5.434])
    finestra(f, x, 3.844, {
      w: 1.102,
      h: 1.247,
      legno: 0x4f4737,
      stato: x < 3 ? 'aperta' : 'chiusa',
      ring: true,
    });
  tettoia(f, 1.903, 3.093, 3.316, 1.361, 0xa84c37, 0xe6d4ae);
  targhetta(f, 'IL ROCCHETTO', 5.424, 2.839, 0.249, 2.631, 0.398, '#762d21', '#ffe7c6');
  lanterna(f, 3.994, 2.196);
  tubo(f, 7.026, 4.737);
  gronda(f, { prof: 0.374 });
  lastre(f, 4.622, 6.813, 0.148, 1.876, 0.346);
  geranio(f, 3.773, f.locale(3.773, 0.491) + 0.021, 0.491, 0xe78469);
  verde(f, 0.61, 2.486, 1.333, 0.623, 0.244);
}

function carte(f, b) {
  rivestimento(f, 7.562, 0xe2cbae, 0x8d8376, 0.413);
  telaio(f, b, 0x253c48);
  for (const x of [1.523, 4.632]) {
    finestra(f, x, 4.29, { w: 1.128, h: 2.189, legno: 0x653831, ring: x < 2, terra: true });
    finestra(f, x, 6.584, { w: 0.993, h: 0.926, stato: 'chiusa', legno: 0x6c3c33 });
  }
  balcone(f, 3.143, 3.164, 5.544, 1.168, true);
  for (const x of [0.703, 2.788, 3.237, 5.514]) geranio(f, x, 3.177, 0.869, 0xc53f32);
  const g = f.strato('Ferro');
  for (const s of lati) g.box([3.038 + s * 1.371, 2.842, 0.497], [0.027, 0.626, 0.032], ghisa);
  targhetta(f, 'CARTE DI LUCO', 3.038, 2.718, 0.549, 2.889, 0.427, '#20394f', '#efdfb8');
  lanterna(f, 2.96, 2.205);
  tubo(f, 6.85, 7.422);
  gronda(f, { prof: 0.501 });
  lastre(f, 0.19, 5.844, 0.096, 1.761, 0.411, 0xaa9d8c);
  for (const x of [3.035, 5.997]) geranio(f, x, f.locale(x, 0.535) + 0.026, 0.535, 0xe4926b, 0.265);
  verde(f, 6.333, 7.025, 1.238, 0.527, 0.368);
}
function tornio(f, b) {
  rivestimento(f, 4.972, 0xb7a389, 0x99836a, 0.298, { mat: 'Sasso' });
  telaio(f, b, 0x574035);
  for (const x of [2.304, 6.639])
    finestra(f, x, 3.949, { w: 1.114, h: 1.21, legno: 0x754637, ring: x < 3, cornice: 0xbbae91 });
  sporto(f, 5.502, 3.192, 2.816, 1.069);
  targhetta(f, 'IL TORNIO', 5.526, 2.705, 0.422, 2.006, 0.344, '#844632', '#f5e3b5');
  finestra(f, 8.076, 1.741, { w: 0.732, h: 0.873, stato: 'nuda', inferriata: true });
  lanterna(f, 3.813, 2.233, 0.371);
  for (const x of [0.236, 8.865]) tubo(f, x, 4.992);
  gronda(f, { prof: 0.458, legname: 0x493429 });
  lastre(f, 4.303, 6.792, 0.04, 1.549, 0.371, 0xaa947b);
  const g = f.strato('Arredo', 1);
  for (const [x, scala] of [
    [0.838, 1.55],
    [3.346, 1.286],
    [7.179, 1.392],
  ]) {
    f.forma(
      g,
      'orcio',
      [x, f.locale(x, 0.544) - 0.023, 0.544],
      tono(cotto, scala * 0.66),
      [scala, scala, scala],
      null,
      1,
    );
  }
  verde(f, 0.289, 2.218, 1.342, 0.743, 0.278, 0x55683a, 0xfabf82);
}

const mestieri = { olio, tela, carte, cotto: tornio };
export function botteghe(c) {
  for (const b of pubblici) {
    if (!mestieri[b.name]) continue;
    c.fronte(+b.id, b.contrada.lato, (f) => mestieri[b.name](f, b), b.y);
  }
}
