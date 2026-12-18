import {
  rivestimento,
  cantonale,
  finestra,
  gronda,
  portone,
  balcone,
  tubo,
  pietra,
  nocciola,
  albume,
  ghisa,
  lati,
  tono,
  legno,
  verde as salvia,
  seme,
} from './Prospetti.js';
import { geranio, verde, lastre, tettoia, margine, ciuffo } from './Verde.js';
import { sporto, lanterna } from './Mestieri.js';
import { terrazza } from './Campagna.js';

function balconata(f, x, y, w = 4.71, d = 1.22, col = 0xdac7a9) {
  const g = f.strato('Calce'),
    p = f.strato('Ferro');
  f.ombra(x, y - 0.195, w, 0.376, 0.602, 'finestra');
  g.box([x, y - 0.098, d * 0.5], [w, 0.196, d], 0x8e877a);
  g.box([x, y + 0.269, d - 0.061], [w, 0.809, 0.142], col);
  g.box([x, y + 0.699, d - 0.074], [w + 0.057, 0.058, 0.196], pietra);
  p.box([x, y + 0.862, d - 0.079], [w, 0.044, 0.042], ghisa);
  for (const s of lati) {
    const u = x + s * (w * 0.5 - 0.062);
    g.box([u, y + 0.269, d * 0.5], [0.132, 0.804, d - 0.184], col);
    g.box([u, y + 0.703, d * 0.5], [0.182, 0.058, d - 0.163], pietra);
    p.box([u, y + 0.862, d * 0.5], [0.048, 0.047, d - 0.16], ghisa);
    f.forma(g, 'mensola', [x + s * w * 0.347, y - 0.165, 0.042], 0xb0a089, [1.023, 0.811, d * 1.019]);
  }
  const n = Math.ceil(w / 1.2);
  for (let i = 0; i <= n; i++)
    p.box([x + (w - 0.143) * (i / n - 0.5), y + 0.78, d - 0.079], [0.031, 0.169, 0.031], ghisa);
}
function posta(c) {
  c.fronte(105036, 1, (f) => {
    // Conserviamo al piano terra i serramenti, la fascia gialla e la cassetta
    // del POI originario. La testata viene lavorata sopra le due vetrine.
    rivestimento(f, 9.176, 0xdccbb0, 0, 0, { basso: 2.732 });
    const a = f.strato('Calce'),
      g = f.strato('Ferro');
    for (const u of [1.858, 5.03, 8.148])
      for (const y of [3.379, 6.433]) {
        const balconata = u > 7;
        finestra(f, u, y + (balconata ? 1.117 : 1.452), {
          w: u === 5.03 ? 0.791 : 1.175,
          h: balconata ? 2.165 : 1.578,
          legno: 0x3d5553,
          stato: u === 5.03 ? 'chiusa' : 'aperta',
          ring: (y < 5 && u > 7) || (y > 5 && u < 3),
          terra: balconata,
          serr: 0x6b6456,
          cornice: 0xcabd9e,
        });
      }
    for (const y of [3.379, 6.433]) {
      balcone(f, 7.421, y, 4.189, 1.213, false);
      for (const u of [5.681, 6.1, 8.716]) geranio(f, u, y + 0.011, 0.912, y > 4 ? 0xe58b77 : 0xce3e34);
    }
    for (const [u, w] of [
      [2.172, 3.288],
      [7.608, 2.779],
    ]) {
      for (const s of lati) {
        a.box([u + s * (w * 0.5 + 0.114), 1.352, 0.09], [0.149, 2.664, 0.168], 0xb6a992);
        g.box([u + s * (w * 0.5 + 0.017), 1.334, 0.231], [0.058, 2.477, 0.089], 0x54504a);
      }
      a.box([u, 2.641, 0.122], [w + 0.462, 0.156, 0.357], pietra);
      f.ombra(u, 1.337, w + 0.35, 2.648, 0.309, 'finestra');
    }
    a.box([f.l / 2, 2.897, 0.122], [f.l, 0.113, 0.217], 0xb3a588);
    g.box([4.973, 2.586, 0.266], [0.114, 0.289, 0.238], ghisa);
    g.box([4.973, 2.665, 0.319], [0.712, 0.13, 0.236], 0x796c57);
    g.box([4.973, 2.584, 0.324], [0.637, 0.054, 0.155], 0xf8eccc);
    for (const u of [0.186, 9.697]) tubo(f, u, 9.243);
    gronda(f, { prof: 0.477 });
    // Breve raccordo fra i pilastri del cancello e il bordo stradale.
    lastre(f, 3.967, 5.972, 4.984, 7.041, 0.398, 0xafa18e);
    const rand = seme(105036);
    for (const x of [0.181, 3.771, 6.169, 9.59]) {
      const y = f.locale(x, 5.262) + 1.456;
      ciuffo(f, x, y, 5.262, 0.192, rand, 0xb84037);
    }
    for (const [u, v] of [
      [0.22, 2.752],
      [0.678, 2.772],
      [4.32, 0.632],
    ])
      geranio(f, u, f.locale(u, v) + 0.043, v, 0xc75346);
    verde(f, 0.16, 3.65, 5.848, 0.823, 0.196, 0x4d6738, 0xd6d1af);
    verde(f, 6.277, 9.814, 5.889, 0.715, 0.189, 0x4a632d, null);
  });
  c.fronte(105036, 0, (f) => {
    rivestimento(f, 9.09, 0xdccbb0, 0x857667, 0.485);
    for (const x of [1.717, 4.684, 8.213, 11.351, 13.879, 16.572]) {
      const grande = x === 4.684 || x === 13.879;
      for (const y of [3.264, 6.306]) {
        finestra(f, x, y + (grande ? 1.084 : 1.457), {
          w: grande ? 1.381 : 1.074,
          h: grande ? 2.099 : 1.429,
          terra: grande,
          legno: 0x3d5553,
          stato: x === 11.351 || (y > 5 && x < 4) ? 'chiusa' : 'aperta',
          ring: x > 14 && y < 4,
        });
      }
      if (x === 11.351) portone(f, x, 0.048, 1.457, 2.257, 0x624b35);
      else finestra(f, x, 1.681, { w: 1.006, h: 1.187, stato: 'nuda', inferriata: true });
    }
    for (const y of [3.264, 6.306])
      for (const u of [4.486, 14.998]) balconata(f, u, y, 4.854, 1.142, 0xd2c2a5);
    tettoia(f, 4.486, 5.846, 4.326, 1.344, 0xb9976b, 0xe0cfab);
    tubo(f, 9.564, 9.063);
    gronda(f, { prof: 0.519 });
    verde(f, 1.012, 8.871, 1.512, 1.117, 0.309);
    verde(f, 13.179, 17.492, 1.735, 1.152, 0.368);
  });
  c.fronte(105036, 2, (f) => {
    gronda(f, { prof: 0.534 });
    verde(f, 1.444, 8.57, 1.3, 1.259, 0.401, 0x515b2c, 0xe5a67c);
    verde(f, 12.43, 17.661, 1.472, 1.124, 0.409);
  });
}

function torelli(c) {
  c.fronte(105014, 4, (f) => {
    rivestimento(f, 9.267, 0xe1cbaa, 0x8d806d, 0.349);
    for (const x of [1.429, 4.184])
      for (const y of [1.747, 4.602, 7.598])
        finestra(f, x, y, {
          w: 1.072,
          h: y < 2 ? 1.452 : 1.577,
          stato: y > 2 && x > 3 ? 'aperta' : 'chiusa',
          legno: 0x693d31,
          ring: x > 3 && y < 6,
        });
    gronda(f);
    tubo(f, f.l - 0.18, 9.192);
    verde(f, 0.143, 5.29, 1.41, 1.304, 0.671, 0x3e5729, 0xe2796b);
    verde(f, 0.311, 5.441, 2.31, 0.479, 0.369);
  });
  c.fronte(105012, 1, (f) => {
    rivestimento(f, 7.227, 0xdec6a6, 0x908472, 0.367);
    for (const x of [1.596, 4.416]) {
      finestra(f, x, 1.873, { w: 1.105, h: 1.47, inferriata: true, stato: 'nuda' });
      finestra(f, x, 5.323, { w: 1.145, h: 1.567, legno: salvia, ring: x < 2 });
    }
    gronda(f);
    verde(f, 2.374, 5.212, 0.884, 1.096, 0.461);
  });
  c.fronte(105018, 6, (f) => {
    gronda(f);
    verde(f, 0.584, 5.778, 0.923, 0.743, 0.537);
  });
  c.fronte(104999, 0, (f) => {
    rivestimento(f, 9.611, 0xe3c1ac, 0x9d8e7e, 0.496);
    for (const x of [1.776, 5.626, 8.919, 12.656, 16.345]) {
      const asse = x === 5.626 || x > 16;
      for (const y of [3.272, 6.431])
        finestra(f, x, y + (asse ? 1.161 : 1.403), {
          w: asse ? 1.367 : 1.147,
          h: asse ? 2.225 : 1.625,
          terra: asse,
          legno: 0x613b2d,
          stato: x === 8.919 && y > 5 ? 'chiusa' : 'aperta',
          ring: x === 12.656 && y > 5,
        });
      if (x === 5.626 || x === 12.656) portone(f, x, f.locale(x, 0.35) + 0.085, 1.395, 2.363, nocciola);
      else finestra(f, x, 1.758, { w: 1.171, h: 1.491, stato: 'nuda', inferriata: true, serr: legno });
    }
    for (const y of [3.272, 6.431]) {
      balconata(f, 3.822, y, 6.448, 1.218, 0xdcbeaa);
      balconata(f, 15.401, y, 4.668, 1.284, 0xdcbeaa);
    }
    for (const u of [4.464, 11.664]) lanterna(f, u, 2.299);
    tubo(f, 10.751, 9.473);
    gronda(f, { prof: 0.52 });
    verde(f, 1.267, 3.852, 1.176, 0.788, 0.428);
    verde(f, 14.323, 17.443, 1.746, 2.483, 0.342);
  });
  c.fronte(104999, 1, (f) => {
    rivestimento(f, 9.806, 0xe4b6a0, 0x978e7f, 0.351);
    for (const x of [1.887, 5.229, 8.752]) {
      for (const y of [4.917, 7.986])
        finestra(f, x, y, {
          h: 1.632,
          w: 1.178,
          legno: 0x603e34,
          stato: y > 6 && x > 7 ? 'chiusa' : 'aperta',
          ring: x < 3 && y > 6,
        });
      if (x < 3) portone(f, x, 0.061, 1.521, 2.376, 0x8f5a43);
      else if (x > 6) portone(f, x, -0.021, 2.614, 2.416, 0xc6b491, false, 0xcaab94, true);
      else finestra(f, x, 1.592, { w: 1.151, h: 1.243, inferriata: true, stato: 'nuda' });
    }
    lanterna(f, 3.079, 2.398);
    tubo(f, 10.327, 9.876);
    gronda(f, { prof: 0.486 });
    lastre(f, 7.206, 10.209, 0.061, 6.732, 0.637, 0xaba69c);
    verde(f, 3.175, 6.545, 1.392, 1.226, 0.338, 0x576035, 0xeab586);
  });
}

function piave(c) {
  c.fronte(105053, 6, (f) => {
    rivestimento(f, 7.089, 0xe5d8b9, 0x908577, 0.349);
    balconata(f, 4.41, 3.407, 3.788, 1.064, 0xd8c5a6);
    portone(f, 4.281, 0.091, 1.366, 2.399, nocciola);
    lanterna(f, 3.129, 2.157);
    finestra(f, 1.256, 1.762, { w: 1.151, h: 1.388, stato: 'chiusa', legno: 0x514133 });
    finestra(f, 1.256, 4.917, { w: 1.07, h: 1.534, stato: 'chiusa', legno: 0x514133 });
    finestra(f, 4.456, 4.537, { w: 1.484, h: 2.187, terra: true, legno: 0x584437, ring: true });
    tubo(f, 0.195, 7.071);
    gronda(f);
    lastre(f, 3.445, 5.142, 0.087, 5.274, 0.443);
    verde(f, 1.166, 2.913, 0.964, 0.816, 0.431);
  });
  c.fronte(105052, 2, (f) => {
    rivestimento(f, 7.561, 0xd9c5a3, 0x907f72, 0.409);
    for (let j = 0; j < 7; j++) {
      const x = 1.802 + j * 3.494;
      const asse = j === 1 || j === 4;
      finestra(f, x, asse ? 4.859 : 5.274, {
        w: asse ? 1.297 : 1.143,
        h: asse ? 2.157 : 1.496,
        terra: asse,
        legno: salvia,
        stato: j % 3 === 0 ? 'chiusa' : 'aperta',
        ring: j === 4,
      });
      if (asse) {
        portone(f, x, f.locale(x, 0.249) + 0.059, 1.338, 2.309, legno);
        balcone(f, x, 3.746, 3.142, 1.055);
        for (const u of [x - 0.998, x - 0.572]) geranio(f, u, 3.752, 0.72, 0xe48b69);
      } else
        finestra(f, x, 1.817, {
          w: 1.14,
          h: 1.427,
          legno: salvia,
          stato: j % 3 === 0 ? 'chiusa' : 'nuda',
          inferriata: j === 3,
        });
    }
    tubo(f, 10.369, 7.526);
    gronda(f, { prof: 0.511 });
    verde(f, 6.997, 13.851, 1.048, 1.141, 0.544);
  });
  c.fronte(105066, 6, (f) => {
    rivestimento(f, 4.059, 0xd7c3a5, 0x9e8978, 0.31, { maxV: 2.06 });
    const g = f.strato('Calce');
    sporto(f, 3.447, 3.338, 6.119, 1.894);
    for (const u of [0.682, 6.252]) {
      g.box([u, 1.45, 1.667], [0.221, 2.744, 0.232], 0xb7a583);
      g.box([u, 0.291, 1.667], [0.321, 0.594, 0.33], 0x83786a);
      f.forma(g, 'capitello', [u, 2.557, 1.667], 0xc3ad93, [0.672, 0.821, 0.672], null, 1);
    }
    for (const x of [2.023, 9.617])
      finestra(f, x, 1.943, { w: 1.229, h: 1.568, legno: 0x564131, stato: x < 3 ? 'chiusa' : 'aperta' });
    portone(f, 4.407, 0.076, 1.41, 2.345, legno);
    lanterna(f, 5.56, 2.348);
    lastre(f, 0.513, 6.406, 0.04, 1.907, 0.391);
    lastre(f, 4.1, 9.388, 1.925, 3.085, 0.397);
    lastre(f, 8.21, 9.388, 3.074, 5.661, 0.397);
    for (let i = 0; i < 2; i++) verde(f, 7.01, 10.97, 0.657 + 0.471 * i, 0.473, 0.483, 0x44612b);
    tubo(f, 11.358, 4.065);
    gronda(f, { prof: 0.429 });
  });
  c.fronte(105067, 1, (f) => {
    gronda(f);
    verde(f, 0.648, 2.56, 1.743, 1.231, 0.364);
    verde(f, 6.34, 9.04, 1.448, 1.477, 0.397);
  });
  c.fronte(105029, 1, (f) => {
    gronda(f);
    verde(f, 4.19, 8.521, 0.991, 1.217, 0.326);
    verde(f, 11.139, 18.463, 1.174, 1.126, 0.31);
  });
  c.fronte(104960, 3, (f) => {
    gronda(f, { prof: 0.463 });
    verde(f, 1.872, 4.193, 1.413, 0.991, 0.563);
    verde(f, 6.427, 9.257, 2.347, 1.212, 0.487);
  });
  for (const k of ['M0128', 'M0161', 'M0162', 'M0163', 'M0273', 'M0538']) margine(c, k, false, 0x445c27);
}
export function poste(c) {
  posta(c);
  torelli(c);
  piave(c);
}
