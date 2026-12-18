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
import { sporto, lanterna } from './Mestieri.js';

export function terrazza(f, x, y, w, d = 1.207, col = 0x3e5942) {
  const muro = f.strato('Calce'),
    g = f.strato('Ferro');
  f.ombra(x, y - 0.103, w, 0.26, 0.853, 'gronda');
  muro.box([x, y - 0.112, d * 0.5], [w, 0.195, d], 0xa09a8a);
  muro.box([x, y - 0.032, d * 0.5], [w + 0.052, 0.064, d + 0.047], 0xc7bba6);
  const n = Math.ceil(w / 1.18);
  for (let j = 0; j <= n; j++)
    g.box([x + (w - 0.074) * (j / n - 0.5), y + 0.464, d - 0.078], [0.052, 0.943, 0.057], col);
  for (let j = 0; j < 7; j++) {
    const h = y + 0.091 + 0.14 * j;
    g.box([x, h, d - 0.032], [w, j === 6 ? 0.073 : 0.058, 0.042], tono(col, j % 2 ? 0.926 : 1.1));
    for (const e of lati) g.box([x + e * (w * 0.5 - 0.035), h, d * 0.5], [0.048, 0.052, d - 0.06], col);
  }
  for (const s of lati) {
    const u = x + s * (w * 0.5 - 0.27);
    f.forma(muro, 'mensola', [u, y - 0.172, 0.062], 0x9b9587, [0.844, 0.733, d * 0.739]);
  }
}
function podere(c) {
  // Corte e pareti in discesa. L'annesso si affaccia sulla curva.
  c.fronte(104060, 0, (f) => {
    rivestimento(f, 5.756, 0xdec79d, 0x837a6d, 0.334);
    for (const x of [1.584, 5.25, 8.671, 12.774, 16.014]) {
      finestra(f, x, 4.363, {
        w: 1.084,
        h: 1.392,
        legno: salvia,
        stato: x < 6 ? 'chiusa' : 'aperta',
        ring: x > 11 && x < 14,
      });
      const y = f.locale(x, 0.314);
      if (x === 8.671) {
        portone(f, x, y + 0.078, 1.688, 1.883, legno, true);
        lanterna(f, x - 1.361, 2.383);
      } else if (x === 16.014)
        finestra(f, x, y + 1.826, { w: 1.254, h: 0.792, inferriata: true, stato: 'nuda' });
      else
        finestra(f, x, 1.736, {
          w: x < 3 ? 0.83 : 1.098,
          h: 0.899,
          stato: 'nuda',
          inferriata: true,
          serr: salvia,
        });
    }
    gronda(f, { prof: 0.447 });
    tubo(f, 14.269, 5.609);
    cantonale(f, f.l, 5.694, 0.364);
    verde(f, 2.469, 7.572, 1.048, 0.856, 0.412);
    verde(f, 10.359, 13.146, 1.292, 0.824, 0.29, 0x616535, 0xe09768);
    lastre(f, 7.662, 9.697, 0.061, 3.423, 0.482);
    for (const x of [7.377, 9.98]) geranio(f, x, f.locale(x, 0.627), 0.627, 0xe68472);
  });
  c.fronte(104060, 1, (f) => {
    gronda(f);
    verde(f, 0.3, 5.71, 1.22, 0.63, 0.418);
  });
  c.fronte(104060, 2, (f) => gronda(f, { prof: 0.428 }));
  // Scheda comunale, p. 247. Il grande semicerchio verde si inserisce
  // nel lato alto della testata. Si mantiene l'inclinazione rilevata.
  c.fronte(104131, 2, (f) => {
    rivestimento(f, 4.272, 0xd6b790, 0x907c64, 0.334);
    const x = 3.635;
    portone(f, x, f.locale(x, 0.357) + 0.073, 3.376, 2.071, 0x355343, true, 0xbcaa8a);
    for (const u of [1.17, 6.014]) lanterna(f, u, 2.258);
    for (const u of [7.632, 10.274]) {
      finestra(f, u, 2.124, {
        w: 1.085,
        h: 1.369,
        legno: salvia,
        stato: 'nuda',
        serr: salvia,
        inferriata: true,
      });
      finestra(f, u, 3.612, { w: 0.741, h: 0.402, stato: 'nuda', serr: legno });
    }
    gronda(f, { prof: 0.238 });
    // Colmo continuo anche sulla parte di falda che copre il rientro.
    const coppi = f.strato('Arredo', 1);
    for (let v = 0.25; v > -8.83; v -= 0.345)
      f.forma(
        coppi,
        'coppo',
        [6.266, 6.426 - 8.63 - f.y, v],
        v % 1 < -0.54 ? 0xb57657 : 0xa96549,
        [1.39, 1, 1],
        [-0.259, 0, 0],
        1,
      );
    tubo(f, 11.912, 4.318);
    lastre(f, 1.593, 5.683, 0.033, 4.905, 0.563, 0xbbac8f);
    verde(f, 0.06, 1.438, 1.68, 1.37, 0.463);
    for (const v of [0.893, 1.484, 2.269, 3.198])
      verde(f, 6.597, 11.306, v, 0.46, 0.329, 0x49612f, v > 1.6 ? 0xeaae56 : null);
  });
  c.fronte(104131, 1, (f) => {
    gronda(f, { prof: 0.239 });
    verde(f, 0.652, 7.61, 1.084, 0.847, 0.478);
  });
}
function salita(c) {
  // Tre corpi adiacenti, senza sfalsare la quota dei davanzali seguendo la strada.
  c.fronte(104169, 3, (f) => {
    rivestimento(f, 6.515, 0xd0b799, 0xa39884, 0);
    const g = f.strato('Sasso');
    g.box([f.l * 0.5, 0.971, 0.069], [f.l, 3.182, 0.082], 0x9b896d);
    for (const x of [1.646, 5.191, 8.711])
      finestra(f, x, 4.839, {
        legno: 0x5a362a,
        w: 1.162,
        h: 1.507,
        stato: x < 2 ? 'aperta' : 'chiusa',
        ring: true,
      });
    portone(f, 2.289, f.locale(2.289, 0.166) + 0.034, 3.242, 2.322, 0x954333, false, 0xb3a490, true);
    portone(f, 5.617, f.locale(5.617, 0.612) + 0.059, 1.245, 2.189, 0x6e4331);
    finestra(f, 8.774, 1.576, { w: 1.073, h: 1.274, stato: 'nuda', inferriata: true, front: 0.132 });
    const pl = f.strato('Calce');
    pl.box([f.l * 0.5, 2.592, 0.093], [f.l, 0.117, 0.162], pietra);
    tubo(f, 10.144, 6.456);
    lanterna(f, 4.595, 2.313);
    gronda(f, { prof: 0.426 });
  });
  c.fronte(104169, 0, (f) => {
    gronda(f);
    verde(f, 1.062, 5.745, 1.036, 1.09, 0.417);
  });
  c.fronte(104222, 2, (f) => {
    rivestimento(f, 7.364, 0xdfba95, 0x958472, 0.31);
    for (const [x, w] of [
      [2.367, 2.943],
      [6.947, 3.659],
    ]) {
      if (x < 3) portone(f, x, f.locale(x, 0.259) + 0.061, 1.348, 2.094, nocciola);
      else portone(f, x, f.locale(x, 0.266) + 0.039, 3.017, 2.025, 0x64574a, false, pietra, true);
      for (const y of [2.678, 5.106])
        finestra(f, x, y + 0.963, {
          w: w * 0.469,
          h: 1.855,
          stato: y > 4 && x < 3 ? 'chiusa' : 'aperta',
          legno: salvia,
          terra: true,
          ring: x > 3 && y < 4,
        });
    }
    for (const y of [2.678, 5.106]) terrazza(f, 4.837, y, 8.767, 1.423);
    for (const x of [1.061, 1.491, 8.645]) geranio(f, x, 2.689, 1.093, 0xb62f26);
    for (const x of [3.117, 3.558, 3.991, 4.417]) geranio(f, x, 5.119, 1.056, 0xe17a57);
    tubo(f, 0.204, 7.285);
    gronda(f, { prof: 0.589 });
  });
  c.fronte(104229, 1, (f) => {
    rivestimento(f, 9.259, 0xe0cfad, 0x998e79, 0.374);
    for (const x of [1.68, 4.846, 8.112]) {
      for (const y of [4.413, 7.397])
        finestra(f, x, y, {
          legno: salvia,
          w: 1.197,
          h: x === 4.846 ? 2.258 : 1.606,
          terra: x === 4.846,
          stato: x === 8.112 && y > 6 ? 'chiusa' : 'aperta',
          ring: y > 6 && x < 2,
        });
      if (x === 4.846) portone(f, x, 0.141, 1.438, 1.882, nocciola, true);
      else finestra(f, x, 1.614, { w: 1.141, h: 1.474, legno: salvia, inferriata: true });
    }
    for (const y of [3.28, 6.258]) balcone(f, 4.846, y, 2.953, 1.046, y > 5);
    lanterna(f, 3.521, 2.341);
    targhetta(f, 'VIA CAMPAGNA', 8.549, 2.733, 0.166, 1.625, 0.32);
    gronda(f, { prof: 0.493, corona: true });
    tubo(f, 9.534, 9.11);
  });
  c.fronte(104229, 2, (f) => {
    rivestimento(f, 6.875, 0xe0cfad, 0x938879, 0);
    const muro = f.strato('Sasso');
    muro.box([f.l / 2, -0.451, 0.065], [f.l, 4.879, 0.089], 0xa4947b);
    f.strato('Calce').box([f.l / 2, 1.986, 0.096], [f.l, 0.118, 0.145], pietra);
    finestra(f, 1.917, 0.692, { stato: 'nuda', w: 1.172, h: 1.163, front: 0.139, inferriata: true });
    for (const x of [1.909, 5.622])
      finestra(f, x, 5.042, { w: 1.123, h: 1.601, legno: salvia, stato: x < 3 ? 'aperta' : 'chiusa' });
    finestra(f, 5.622, 2.848, { w: 0.948, h: 1.009, stato: 'nuda', inferriata: true });
    gronda(f, { prof: 0.497 });
  });
  c.fronte(104157, 5, (f) => {
    rivestimento(f, 2.396, 0xc2b397, 0x8b7862, 0.121);
    for (const x of [1.742, 4.81])
      portone(f, x, f.locale(x, 0.253) + 0.035, 2.351, 1.867, 0x854332, false, 0xab916e, true);
    gronda(f, { prof: 0.352 });
    verde(f, 6.198, 7.196, 1.59, 1.21, 0.57);
  });
}

function orti(c) {
  c.fronte(104313, 3, (f) => {
    rivestimento(f, 7.024, 0xe7decd, 0x998c78, 0.488);
    const x = f.l / 2;
    portone(f, x, 0.087, 1.431, 2.263, 0x6b4432);
    sporto(f, x, 2.989, 2.787, 1.162);
    for (const u of [1.964, x, 10.076]) {
      finestra(f, u, 5.143, {
        w: 1.177,
        h: 1.672,
        legno: 0x62422f,
        stato: u < x ? 'chiusa' : 'aperta',
        ring: u === x,
      });
      if (u !== x)
        finestra(f, u, 1.962, { w: 1.16, h: 1.453, stato: 'nuda', inferriata: true, serr: nocciola });
    }
    tubo(f, 0.248, 6.964);
    tubo(f, f.l - 0.212, 7.038);
    lanterna(f, x + 1.196, 2.089, 0.554);
    gronda(f, { prof: 0.511 });
    // Il sentiero originario entra già sotto la soglia.
    for (const j of lati) geranio(f, x + j * 1.289, f.locale(x + j * 1.289, 0.558), 0.558);
    verde(f, 0.475, 4.586, 1.27, 1.914, 0.377, 0x4f6626, 0xf2be9e);
    verde(f, 7.441, 11.729, 1.716, 2.061, 0.367, 0x51652d, 0xceb4ed);
  });
  c.fronte(104313, 0, (f) => {
    gronda(f);
    tettoia(f, 11.983, 3.467, 5.005, 1.916, 0x364c35, 0xd8c194);
    verde(f, 7.69, 8.986, 2.144, 2.916, 0.468);
  });
  c.fronte(104320, 0, (f) => {
    rivestimento(f, 6.023, 0xd8c7a5, 0x887760, 0.344);
    for (const x of [1.927, 6.11, 10.217]) {
      finestra(f, x, 4.449, { w: 1.018, h: 1.278, legno: 0x6c4738, stato: x < 3 ? 'aperta' : 'chiusa' });
      if (x > 8) portone(f, x, f.locale(x, 0.3) + 0.073, 2.389, 2.461, 0x7e634a, false, 0xbda887, true);
      else finestra(f, x, 1.832, { w: 1.123, h: 1.077, inferriata: true, stato: 'nuda' });
    }
    gronda(f);
    tubo(f, 8.343, 5.99);
    for (let i = 0; i < 4; i++)
      verde(f, 1.547, 6.55, 1.186 + 0.812 * i, 0.615, 0.376, 0x506326, i % 2 ? 0xe06745 : null);
  });
  c.fronte(104320, 3, (f) => {
    gronda(f);
    verde(f, 0.384, 8.09, 1.335, 0.957, 0.374);
  });
  c.fronte(104018, 0, (f) => {
    gronda(f);
    verde(f, 0.62, 5.116, 1.07, 1.05, 0.396);
    verde(f, 8.531, 12.246, 0.882, 0.794, 0.296);
  });
  c.fronte(104020, 4, (f) => gronda(f));
  c.fronte(103994, 0, (f) => {
    gronda(f);
    verde(f, 2.35, 6.38, 1.046, 1.09, 0.376);
  });
}
export function campagna(c) {
  podere(c);
  salita(c);
  orti(c);
}
