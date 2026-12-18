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
  legno,
  verde as salvia,
} from './Prospetti.js';
import { geranio, verde, lastre, tettoia, margine } from './Verde.js';
import { sporto, lanterna } from './Mestieri.js';
import { terrazza } from './Campagna.js';

function discesa(c) {
  c.fronte(104484, 1, (f) => {
    gronda(f);
    verde(f, 0.291, 2.774, 2.018, 2.337, 0.431);
    verde(f, 6.817, 9.709, 2.311, 1.593, 0.381);
  });
  // All'angolo sud il volume 104546 è davanti all'ultimo tratto del 104486.
  c.fronte(104486, 0, (f) => {
    rivestimento(f, 6.829, 0xe0c49c, 0x938170, 0.266, { fino: 11.77, zoccoloQuota: 1.563 });
    for (const x of [1.774, 5.632, 9.334]) {
      finestra(f, x, 5.032, {
        w: 1.312,
        h: 2.077,
        terra: true,
        legno: 0x61443b,
        stato: x < 2 ? 'chiusa' : 'aperta',
        ring: x > 9,
      });
      if (x > 9) portone(f, x, f.locale(x, 0.299) + 0.053, 1.598, 2.49, 0x714635, false, pietra);
      else
        finestra(f, x, 2.357, {
          w: 1.19,
          h: 1.325,
          legno: 0x573529,
          stato: x < 2 ? 'chiusa' : 'aperta',
          inferriata: x > 2,
        });
    }
    balcone(f, 5.935, 3.959, 9.881, 1.258, false, 0xc4b298);
    for (const x of [4.516, 4.944, 7.193, 7.633, 8.051]) geranio(f, x, 3.965, 0.951, 0xc34531);
    for (const x of [0.397, 11.341]) tubo(f, x, 6.778);
    lanterna(f, 8.091, 2.617);
    gronda(f, { a: 11.717, prof: 0.442 });
    for (const z of [1.96, 3.395, 4.353]) verde(f, 0.717, 7.437, z, 0.946, 0.421, 0x495c26, 0xf5d269);
    verde(f, 10.337, 11.103, 4.737, 3.131, 0.526, 0x42652e);
  });
  c.fronte(104546, 0, (f) => {
    rivestimento(f, 6.884, 0xecceaa, 0x817769, 0.214, { zoccoloQuota: 1.368 });
    for (const x of [1.871, 5.473, 9.472]) {
      finestra(f, x, 5.262, {
        w: 1.074,
        h: 1.562,
        legno: nocciola,
        stato: x < 4 ? 'aperta' : 'chiusa',
        ring: x < 4,
      });
      if (x === 5.473) portone(f, x, 0.211, 1.491, 2.355, nocciola);
      else finestra(f, x, 2.56, { w: 1.072, h: x > 9 ? 2.082 : 1.42, legno: nocciola, terra: x > 9 });
    }
    balcone(f, 9.392, 1.505, 3.156, 1.031, false, 0xb9aa96);
    // Paio di luci di cantina in corrispondenza del dislivello.
    for (const u of [8.407, 10.006])
      finestra(f, u, 0.334, { w: 0.699, h: 0.629, stato: 'nuda', inferriata: true, front: 0.103 });
    gronda(f, { prof: 0.473 });
    tubo(f, 0.224, 6.801);
    verde(f, 0.4, 4.711, 1.251, 1.872, 0.609);
    verde(f, 7.211, 11.035, 1.037, 1.175, 0.38, 0x525e31, 0xefa9aa);
  });
  c.fronte(104546, 1, (f) => {
    gronda(f);
    verde(f, 1.01, 4.761, 0.98, 1.51, 0.54, 0x465a33);
    verde(f, 9.47, 13.659, 1.1, 0.92, 0.627);
  });
  c.fronte(104539, 1, (f) => gronda(f));
  c.fronte(104631, 4, (f) => {
    rivestimento(f, 4.565, 0xdbb48c, 0x877063, 0.276);
    for (const x of [1.608, 4.839, 8.274]) {
      finestra(f, x, 3.631, { w: 1.083, h: 0.867, stato: 'nuda', serr: 0x546353 });
      if (x < 3) portone(f, x, f.locale(x, 0.206) + 0.032, 2.26, 2.269, 0x5d6857, false, pietra, true);
      else if (x < 6) portone(f, x, f.locale(x, 0.204) + 0.073, 1.333, 2.064, legno);
      else finestra(f, x, 1.892, { legno: salvia, w: 1.229, h: 1.398, inferriata: true });
    }
    sporto(f, 4.841, 2.966, 2.581, 0.956);
    gronda(f, { prof: 0.44 });
    tubo(f, 9.986, 4.426);
    verde(f, 6.347, 9.142, 1.97, 2.276, 0.454);
  });
  c.fronte(104631, 0, (f) => {
    gronda(f);
    verde(f, 0.5, 4.771, 2.113, 1.385, 0.631);
  });
}
function corti(c) {
  c.fronte(104629, 0, (f) => {
    rivestimento(f, 9.485, 0xe3c6a0, 0x908575, 0.336);
    for (const y of [3.281, 6.273]) {
      for (const x of [1.967, 4.698, 8.066]) {
        const piccola = x > 7;
        finestra(f, x, y + (piccola ? 1.419 : 1.116), {
          w: piccola ? 1.18 : 1.292,
          h: piccola ? 1.663 : 2.163,
          legno: salvia,
          terra: !piccola,
          stato: (piccola && y > 5) || (x < 2 && y < 4) ? 'chiusa' : 'aperta',
          ring: (x === 4.698 && y > 4) || x > 7,
        });
      }
      balcone(f, 3.223, y, 5.618, 1.272, y < 4, 0xbca891);
    }
    for (const x of [1.701, 7.955])
      finestra(f, x, 1.833, {
        w: 1.271,
        h: 1.236,
        inferriata: true,
        legno: salvia,
        stato: x > 3 ? 'aperta' : 'chiusa',
      });
    portone(f, 4.994, 0.224, 1.451, 2.299, 0x664837, false, 0xb2a48e);
    lanterna(f, 3.791, 2.073);
    for (const x of [1.114, 1.566, 2.021, 5.366]) geranio(f, x, 3.295, 0.892);
    tettoia(f, 3.224, 8.995, 5.254, 1.417, 0x6b7767, 0xe2cd9e);
    tubo(f, 9.859, 9.416);
    gronda(f, { prof: 0.446, corona: true });
    verde(f, 0.401, 3.675, 1.619, 0.661, 0.466, 0x345429, 0xe9b18f);
    verde(f, 0.678, 3.688, 2.549, 0.86, 0.39);
    verde(f, 6.574, 8.402, 1.569, 0.867, 0.457);
    lastre(f, 4.127, 5.929, 0.071, 1.252, 0.497);
  });
  c.fronte(104629, 1, (f) => {
    gronda(f);
    verde(f, 0.546, 4.252, 1.126, 1.18, 0.457);
  });
  c.fronte(104574, 1, (f) => {
    rivestimento(f, 4.098, 0xdec9ab, 0x9b8d7a, 0.267);
    for (const x of [1.294, 6.337]) finestra(f, x, 1.851, { w: 0.889, h: 1.112, legno: salvia });
    portone(f, 3.845, f.locale(3.845, 0.413) + 0.08, 1.417, 2.185, 0xd0be9e);
    sporto(f, 3.845, 3.066, 2.254, 1.026);
    gronda(f);
    for (const x of [0.781, 1.409, 2.037, 5.607, 6.308, 7.065])
      verde(f, x, x + 0.469, 1.592, 2.488, 0.343, 0x415929, 0xf7c769);
  });
}

function nastro(f, a, b, y, h, telaio, col = 0x4c5558) {
  const l = b - a,
    n = Math.ceil(l / 0.756),
    p = l / n;
  const g = f.strato('Calce'),
    d = f.strato('Portoni'),
    t = f.strato('Finestre di contrada');
  g.box([(a + b) / 2, y, 0.075], [l + 0.176, h + 0.203, 0.079], 0xb7a996);
  f.ombra((a + b) / 2, y, l + 0.174, h + 0.2, 0.114, 'finestra');
  t.box([(a + b) / 2, y, 0.127], [l, h, 0.041], col);
  for (let j = 0; j <= n; j++) d.box([a + j * p, y, 0.174], [j % 3 ? 0.04 : 0.058, h, 0.068], telaio);
  for (const e of lati)
    d.box([(a + b) / 2, y + e * (h * 0.5 - 0.003), 0.182], [l + 0.071, 0.065, 0.087], telaio);
  d.box([(a + b) / 2, y + 0.118, 0.149], [l, 0.036, 0.067], telaio);
  g.box([(a + b) / 2, y - h * 0.5 - 0.086, 0.181], [l + 0.231, 0.091, 0.331], pietra);
}
function laboratorio(c) {
  c.fronte(104641, 0, (f) => {
    // Prima dell'angolo del laboratorio, il tratto 0–9 appartiene alla sartoria.
    rivestimento(f, 3.195, 0xe3d8ba, 0x948876, 0.54, { da: 9.273 });
    nastro(f, 9.807, 14.761, 1.98, 0.981, 0x5c6b67);
    portone(f, 16.949, f.locale(16.949, 0.236) + 0.034, 2.401, 2.36, 0x6b766a, false, 0xc6bda5, true);
    sporto(f, 16.955, 2.991, 3.49, 1.262);
    tubo(f, 15.166, 3.218);
    gronda(f, { da: 9.566, prof: 0.443 });
    verde(f, 10.485, 13.583, 1.067, 0.694, 0.39, 0x526029);
    lastre(f, 15.507, 18.496, 0.119, 2.138, 0.538, 0xaeaa9e);
  });
  c.fronte(104641, 2, (f) => {
    rivestimento(f, 1.721, 0xd8d1b5, 0x9c8979, 0.233);
    for (const x of [1.215, 7.562, 13.581]) nastro(f, x, x + 4.218, 1.037, 0.715, 0x6e7e77);
    verde(f, 1.26, 18.241, 0.926, 0.724, 0.381, 0x456331);
  });
  c.fronte(104643, 0, (f) => {
    rivestimento(f, 5.148, 0xe0c9a6, 0x958c7e, 0.465);
    for (const x of [1.476, 4.629, 7.658])
      finestra(f, x, 3.993, { h: 1.344, w: 1.18, legno: 0x514737, stato: x > 7 ? 'aperta' : 'chiusa' });
    nastro(f, 1.026, 5.437, 1.652, 1.156, 0x645947);
    portone(f, 7.696, f.locale(7.696, 0.148) + 0.038, 1.604, 2.286, legno);
    tubo(f, 8.896, 5.051);
    gronda(f);
    verde(f, 0.482, 5.713, 0.955, 0.927, 0.352, 0x536036, 0xc97061);
  });
  c.fronte(104719, 3, (f) => {
    rivestimento(f, 3.669, 0xdac7ab, 0x9d907e, 0.304);
    // Un prospetto continuo ripartito dalle lesene del corpo basso.
    for (const x of [0.142, 5.493, 10.219, 14.996, 20.138]) {
      f.strato('Calce').box([x, 1.849, 0.103], [0.296, 4.077, 0.112], 0xbaa689);
    }
    gronda(f, { prof: 0.468 });
    for (const x of [5.841, 19.917]) tubo(f, x, 3.58);
    for (const x of [2.791, 7.91])
      portone(
        f,
        x,
        f.locale(x, 0.244) + 0.043,
        x < 5 ? 3.419 : 1.52,
        2.443,
        0x687061,
        false,
        0xb4a48d,
        x < 5,
      );
    sporto(f, 7.928, 3.183, 2.928, 1.02);
    lastre(f, 1.015, 4.549, 0.084, 1.895, 0.487, 0xb1a386);
    lastre(f, 6.913, 8.873, 0.089, 2.094, 0.392);
    lanterna(f, 9.153, 2.163);
    for (const x of [10.94, 15.644]) nastro(f, x, x + 3.361, 1.996, 1.088, 0x5a6258);
    verde(f, 11.19, 19.872, 1.592, 0.531, 0.532, 0x435629, 0xdcde9a);
    verde(f, 5.709, 6.86, 1.97, 1.37, 0.405);
  });
}
function bivio(c) {
  c.fronte(104744, 3, (f) => {
    rivestimento(f, 4.148, 0xdaa78d, 0xa28576, 0.549);
    for (const u of [1.692, 4.891])
      finestra(f, u, 2.226, { h: 1.616, w: 1.121, legno: 0x9d9680, ring: u < 3 });
    portone(f, 8.328, 0.214, 1.546, 2.27, 0xe0dac6, false, 0xd6c3a5);
    sporto(f, 7.438, 3.328, 4.197, 1.449);
    for (const j of lati) {
      const x = 7.438 + j * 1.903;
      f.strato('Calce').box([x, 1.598, 1.195], [0.214, 2.931, 0.206], albume);
      f.strato('Calce').box([x, 0.371, 1.195], [0.269, 0.408, 0.272], pietra);
    }
    // L'accesso rimane oltre il termine della siepe M0077.
    const p = f.strato('Calce');
    p.box([7.446, 0.073, 0.687], [4.096, 0.266, 1.342], 0xc4b398);
    p.box([8.497, 0.003, 1.553], [1.898, 0.193, 0.421], 0xaa9985);
    lastre(f, 7.556, 9.479, 1.756, 2.395);
    gronda(f, { prof: 0.478 });
    verde(f, 6.925, 9.295, 0.728, 0.593, 0.269, 0x4c5b2a, 0xe38e82);
  });
  c.fronte(104798, 2, (f) => {
    rivestimento(f, 6.725, 0xd3b592, 0x90816d, 0.394);
    for (const x of [1.842, 5.487]) {
      finestra(f, x, 4.607, { w: 1.291, h: 2.283, terra: true, legno: 0x693a3e, ring: x > 4 });
      if (x < 2) portone(f, x, 0.158, 1.749, 2.071, 0x703c32);
      else finestra(f, x, 1.712, { w: 1.153, h: 1.39, stato: 'chiusa', legno: 0x713e37 });
    }
    balcone(f, 3.673, 3.447, 6.526, 1.193, false);
    for (const u of [0.938, 1.361, 1.789, 4.069, 4.515]) geranio(f, u, 3.454, 0.891);
    lanterna(f, 3.109, 2.216);
    tubo(f, 7.162, 6.653);
    gronda(f);
  });
  c.fronte(104730, 2, (f) => {
    gronda(f);
    verde(f, 0.627, 4.886, 1.632, 1.552, 0.537);
  });
  for (const k of ['M0077', 'M0096', 'M0313', 'M0314', 'M0392', 'M0508']) margine(c, k);
  for (const k of ['M0511', 'M0515', 'M0087', 'M0088']) margine(c, k, true, 0xbcb2a3);
}
export function farnocchia(c) {
  discesa(c);
  corti(c);
  laboratorio(c);
  bivio(c);
}
