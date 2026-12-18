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
} from './Prospetti.js';
import { geranio, verde, lastre } from './Verde.js';
import { pubblici } from '../notte/Piante.js';

export function fondo(f, b) {
  const col = b.contrada.tono;
  rivestimento(f, 2.986, 0xd2b995, 0x897a6a, 0.51);
  const g = f.strato();
  const u = b.mid,
    w = b.right - b.left;
  for (const o of b.porte) {
    for (const s of lati) {
      const x = o.u + s * (o.hw + 0.065);
      g.box([x, o.h * 0.5, 0.14], [0.101, o.h, 0.249], col);
      g.box([x, 1.329, 0.268], [0.064, 1.873, 0.027], tono(col, 1.25));
    }
  }
  g.box([u, 2.705, 0.179], [w + 0.041, 0.475, 0.346], col);
  g.box([u, 2.96, 0.184], [w + 0.166, 0.066, 0.439], 0x9f825e);
  g.box([u, 2.474, 0.239], [w + 0.035, 0.037, 0.35], 0xb38d52);
  for (const e of lati) {
    const x = u + e * (w * 0.5 - 0.112);
    g.box([x, 1.235, 0.147], [0.18, 2.478, 0.192], col);
    g.box([x, 0.241, 0.153], [0.233, 0.482, 0.225], 0x685c4d);
    g.box([x, 2.401, 0.191], [0.254, 0.125, 0.265], 0xa87e46);
    f.forma(g, 'ventola', [x - e * 0.273, 2.884, 0.627], ghisa, [0.61, 0.61, 0.61], [0, 0, Math.PI], 1);
    f.luce(x - e * 0.273, 2.793, 0.627);
    f.strato('Ferro', 1).oval([x - e * 0.273, 2.796, 0.627], [0.125, 0.103, 0.125], 0xeedbaa);
    g.pipe([x - e * 0.273, 2.884, 0.627], [x - e * 0.273, 2.92, 0.327], 0.019, ghisa);
  }
  targhetta(
    f,
    b.contrada.titolo.toUpperCase(),
    u,
    2.713,
    0.378,
    Math.min(3.64, w - 0.69),
    0.362,
    '#284138',
    '#efe2c1',
  );
}
export function quattro(c) {
  const b = pubblici.find((v) => v.name === 'ciclo');
  c.fronte(
    +b.id,
    b.contrada.lato,
    (f) => {
      fondo(f, b);
      gronda(f);
      lastre(f, 0.19, f.l - 0.19, 0.181, 2.571, 0.414, 0xa89987);
      for (const u of [0.477, 2.974, 6.111]) geranio(f, u, f.locale(u, 0.585) + 0.022, 0.585);
      for (const u of [1.04, 1.467, 5.593]) geranio(f, u, 3.164, 0.893, u < 1.1 ? 0xf2b2a6 : 0xb72219);
      const g = f.strato('Ferro');
      // Due staffe fissano una bici in ferro battuto all'insegna del fondo.
      const x = f.l - 0.4;
      for (const y of [2.29, 2.78]) g.box([x, y, 0.84], [0.035, 0.032, 1.039], ghisa);
      for (const s of lati) {
        f.forma(
          g,
          'ruota',
          [x, 2.416, 0.911 + s * 0.255],
          0xd4b17b,
          [0.451, 0.451, 0.64],
          [0, Math.PI / 2, 0],
          1,
        );
        g.beam([x, 2.416, 0.911 + s * 0.255], [x, 2.663, 0.911 + s * 0.094], 0.025, 0.029, albume);
        g.beam([x, 2.663, 0.911 + s * 0.094], [x, 2.433, 0.889], 0.025, 0.029, albume);
        g.box([x, 2.528, 0.911 + s * 0.107], [0.019, 0.495, 0.022], ghisa);
      }
      g.box([x, 2.663, 0.91], [0.032, 0.027, 0.318], albume);
    },
    b.y,
  );
  // Testata verso la traversa, lettura del fronte L_061. Niente tre portoni seriali.
  c.fronte(104430, 2, (f) => {
    rivestimento(f, 6.943, 0xe0cfae, 0x88877e, 0.56);
    const g = f.strato('Calce');
    for (const x of [4.72, 6.142])
      finestra(f, x, 5.76, { w: 0.704, h: 1.069, stato: 'nuda', serr: 0x9a907a });
    for (const x of [1.893, 7.604]) {
      const y = f.locale(x, 0.161);
      finestra(f, x, y + 0.923, { w: 0.672, h: 0.776, stato: 'nuda', inferriata: true });
    }
    for (const [x, y] of [
      [2.47, 4.514],
      [6.27, 2.94],
      [9.96, 5.86],
    ]) {
      g.box([x, y, 0.075], [0.301, 0.296, 0.054], 0xb8aa91);
      g.box([x, y, 0.109], [0.176, 0.188, 0.041], 0x393128);
    }
    targhetta(f, 'VIA R. FARNOCCHIA', 10.596, 2.362, 0.144, 1.61, 0.311);
    tubo(f, 11.439, 7.527);
    gronda(f, { prof: 0.362 });
  });
  c.fronte(104430, 3, (f) => {
    const h = 7.734;
    rivestimento(f, h, 0xdac6a6, 0x88887c, 0.687);
    for (const x of [1.52, 7.21])
      for (let j = 0; j < 2; j++)
        finestra(f, x, j ? 6.617 : 4.017, {
          w: 1.04,
          h: 1.205,
          stato: j && x > 4 ? 'aperta' : 'chiusa',
          ring: j && x > 4,
          legno: 0x573931,
          cornice: 0xc3b498,
        });
    for (const y of [2.773, 5.369])
      f.strato('Calce').box([f.l / 2, y, 0.076], [f.l, 0.069, 0.094], 0xb59c82);
    portone(f, 1.57, f.locale(1.57, 0.294) + 0.066, 2.029, 2.24, 0xba8863, false, pietra, true);
    portone(f, 4.74, f.locale(4.74, 0.294) + 0.036, 1.152, 1.926, 0x643e2b, true);
    finestra(f, 7.222, 1.46, { stato: 'chiusa', w: 1.048, h: 1.505 });
    const a = f.strato('Ferro');
    for (const y of [3.15, 5.509])
      for (const k of lati) a.box([4.602, y, 0.132], [0.023, 0.429, 0.024], 0x725f4c, [0, 0, k * 0.742]);
    targhetta(f, 'VIA G. TRAVERSI', 1.143, 2.823, 0.163, 1.73, 0.291);
    gronda(f, { prof: 0.392 });
  });
  // L_060, doppio ordine, balconcino su mensole e bugne agli spigoli.
  c.fronte(104441, 0, (f) => {
    const x = f.l * 0.5,
      h = 8.833;
    rivestimento(f, h, 0xebdab8, 0x948c80, 0.474);
    const z = f.strato('Calce');
    for (const u of [0, f.l]) cantonale(f, u, h, 0.546, 0xc4b598);
    z.box([x, 4.179, 0.114], [f.l, 0.254, 0.125], 0xc6b295);
    z.box([x, 4.37, 0.14], [f.l, 0.094, 0.176], 0xceba9b);
    for (const u of [1.704, f.l - 1.704]) {
      finestra(f, u, 2.057, { w: 1.203, h: 1.913, inferriata: true, stato: 'chiusa', legno: 0x572c24 });
      finestra(f, u, 6.369, {
        w: 1.26,
        h: 2.045,
        stato: u > x ? 'aperta' : 'chiusa',
        ring: u > x,
        legno: nocciola,
        capitello: true,
      });
    }
    finestra(f, x, 5.961, {
      w: 1.34,
      h: 2.921,
      stato: 'chiusa',
      legno: 0x50352c,
      capitello: true,
      terra: true,
    });
    portone(f, x, 0.351, 1.619, 2.277, 0x94502e, true, 0xb3a992);
    balcone(f, x, 4.487, 2.606, 0.917, true);
    for (let i = 0; i < 3; i++)
      z.box([x, 0.275 - 0.135 * i, 0.225 + 0.223 * i], [2.061 + 0.216 * i, 0.15, 0.331], 0xa9a391);
    gronda(f, { prof: 0.61, corona: true });
  });
  c.fronte(104410, 4, (f) => {
    gronda(f);
    verde(f, 0.11, 3.49, 1.35, 1.21, 0.47);
    verde(f, 6.78, 8.42, 1.11, 0.633, 0.344);
    verde(f, 15.23, 19.03, 1.188, 0.95, 0.619);
    verde(f, 1.29, 3.345, 7.41, 0.58, 0.244);
    verde(f, 8.52, 13.25, 6.43, 0.75, 0.564, 0x46622b, 0xe6c677);
    for (const u of [4.99, 12.97]) lastre(f, u - 0.897, u + 0.88, 0.05, 5.96, 0.491, 0xb1a396);
  });
  c.fronte(104410, 7, (f) => {
    rivestimento(f, 7.359, 0xd8b491, ardesia, 0.458);
    gronda(f);
  });
  c.fronte(104410, 5, (f) => {
    gronda(f);
    verde(f, -1.73, 5.38, 3.872, 0.67, 0.58, 0x426132, 0x9c7eac);
    verde(f, -1.43, 4.21, 0.813, 0.75, 0.361);
  });
  c.fronte(104425, 3, (f) => {
    gronda(f);
    verde(f, 0.2, 4.02, 1.702, 0.982, 0.6);
    verde(f, 7.1, 12.52, 1.807, 0.837, 0.463);
  });
  c.fronte(104337, 0, (f) => gronda(f));
}
