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
import { geranio, verde, lastre, margine, ciuffo } from './Verde.js';
import { sporto, lanterna } from './Mestieri.js';
const { PI, sin, cos, abs, max, min } = Math;
const serena = 0x918575,
  calcare = 0xcebd9f,
  bronzo = 0x695638;

// Pietra sagomata in conci e telaio in tondo di ferro sui vani già modellati.
// La decorazione non modifica la luce degli androni percorribili.
function ghiera(f, g, x, y, z, r, col, tutta = true, lod = 0) {
  for (let j = 0; j < (tutta ? 26 : 13); j++)
    f.forma(
      g,
      'ghiera',
      [x, y, z],
      tono(col, 0.945 + 0.137 * sin(j * 13.789)),
      [r / 0.7, r / 0.7, 0.786],
      [0, 0, (j * PI) / 13],
      lod,
    );
}
function oculo(f, x, y, z, r, n = 8) {
  const g = f.strato('Ferro'),
    p = f.strato('Arredo', 1);
  const t = [PI / 2, 0, 0];
  g.drum([x, y, z], r, 0.024, 0x263034, t, n * 3);
  if (n === 12) {
    // Vetro a piombo. I piccoli settori ambrati ricevono la medesima
    // illuminazione serale delle finestre, dietro le razze metalliche.
    const v = f.strato('Finestre di contrada');
    const punto = (rho, a) => [x + r * rho * cos(a), y + r * rho * sin(a), z + 0.015];
    for (let i = 0; i < n; i++) {
      const a = (2 * PI * i) / n,
        b = (2 * PI * (i + 1)) / n;
      for (const [p, q, col] of [
        [0.193, 0.681, i % 3 ? 0x5c5142 : 0x354951],
        [0.697, 0.931, i % 2 ? 0x355054 : 0x624f3b],
      ]) {
        for (let j = 0; j < 3; j++) {
          const u = a + ((b - a) * j) / 3,
            w = a + ((b - a) * (j + 1)) / 3;
          v.quad(
            punto(p, u),
            punto(q, u),
            punto(q, w),
            punto(p, w),
            tono(col, 0.93 + 0.066 * sin(i * 41 + j)),
          );
        }
      }
    }
  }
  for (const [scala, c] of [
    [0.952, 0x514b42],
    [0.691, 0x303639],
    [0.192, bronzo],
  ]) {
    f.forma(p, 'ruota', [x, y, z + 0.019], c, [(r * scala) / 0.327, (r * scala) / 0.327, 0.938], null, 1);
  }
  for (let i = 0; i < n; i++) {
    const a = (i * PI * 2) / n;
    p.pipe(
      [x + 0.195 * r * cos(a), y + 0.195 * r * sin(a), z + 0.027],
      [x + r * cos(a), y + r * sin(a), z + 0.027],
      0.01 + 0.012 * r,
      ghisa,
      5,
    );
  }
  g.drum([x, y, z + 0.042], r * 0.127, 0.056, 0x594e3b, t, 11);
}
function cassettone(f, x, y, w, h, z) {
  const p = f.strato('Portoni', 1),
    a = f.strato('Ferro', 1);
  for (const s of lati) {
    const u = x + s * w * 0.243;
    for (let j = 0; j < 3; j++) {
      const v = y + (h * (0.5 + j)) / 3;
      p.box([u, v, z], [w * 0.392, h * 0.277, 0.052], 0x48291e);
      p.box([u, v, z + 0.037], [w * 0.323, h * 0.239, 0.053], 0x6f432d);
      p.box([u, v, z + 0.063], [w * 0.267, h * 0.211, 0.041], 0x553525);
      p.box([u, v, z + 0.089], [w * 0.232, h * 0.188, 0.025], 0x633a29);
      for (const e of lati)
        a.drum([u + 0.151 * w * e, v + h * 0.115, z + 0.076], 0.017, 0.026, bronzo, [PI / 2, 0, 0], 6);
    }
    const v = y + h * 0.448;
    a.box([x + s * 0.155, v, z + 0.117], [0.098, 0.147, 0.028], bronzo);
    a.drum([x + s * 0.155, v, z + 0.163], 0.036, 0.108, 0xa7864f, [PI / 2, 0, 0]);
    f.forma(a, 'ruota', [x + s * 0.155, v - 0.073, z + 0.213], 0xb49456, [0.226, 0.226, 0.528], null, 1);
  }
}
function pieve(c) {
  c.fronte(103962, 7, (f) => {
    const m = f.l * 0.5,
      k = f.strato('Monumenti'),
      p = f.strato('Calce', 1),
      g = f.strato('Ferro', 1);
    ghiera(f, k, m, 8.627, 0.151, 1.203, serena);
    oculo(f, m, 8.627, 0.216, 1.189, 12);
    for (const s of lati) {
      const u = m + s * 3.091;
      ghiera(f, p, u, 4.622, 0.163, 0.568, serena, false, 1);
      for (let i = -2; i <= 2; i++) {
        g.pipe([u + i * 0.197, 1.965, 0.194], [u + i * 0.197, 4.66, 0.194], 0.014, ghisa, 4);
      }
      for (let i = 0; i < 6; i++) g.box([u, 2.154 + i * 0.442, 0.196], [1.017, 0.024, 0.024], ghisa);
      // Piccole applique in ferro ai lati del portale, luce scenica di gioco.
      lanterna(f, m + s * 1.973, 3.321, 0.456);
      const x = m + s * 1.403;
      k.box([x, 2.401, 0.327], [0.165, 3.627, 0.103], 0x938672);
      f.forma(k, 'capitello', [x, 3.996, 0.296], 0xb8a68d, [0.638, 0.907, 0.672]);
      f.forma(p, 'mensola', [x, 5.557, 0.137], legno, [0.943, 1.276, 1.214]);
      f.strato('Portoni').beam([x, 5.581, 0.099], [x, 5.581, 1.181], 0.168, 0.16, 0x694731);
      const u0 = m + s * 4.614;
      k.box([u0, 6.143, 0.163], [0.176, 9.472, 0.064], 0xbcac92);
      for (const y of [1.445, 10.735])
        f.forma(k, 'cimasa', [u0, y, 0.162], 0xbaa88f, [0.526, 0.921, 0.623]);
      for (let i = 0; i < 19; i++) {
        const x = m + s * (0.172 + i * 0.241);
        p.box([x, 13.199 - abs(x - m) * 0.353, 0.219], [0.119, 0.153, 0.169], 0xaa9a87, [0, 0, -s * 0.338]);
      }
    }
    for (let j = 0; j < 38; j++) p.box([0.349 + j * 0.244, 10.873, 0.218], [0.126, 0.165, 0.127], 0xb3a18b);
    cassettone(f, m, 0.656, 2.111, 3.394, 0.242);
    for (const s of lati) {
      const x = m + s * 0.941;
      for (const j of [0.95, 2.287, 3.732]) g.box([x, j, 0.324], [0.19, 0.047, 0.034], bronzo);
    }
    // Cresta della copertura in aggetto sopra il portale.
    for (let j = 0; j < 17; j++) {
      const x = m + (j - 8) * 0.238;
      f.forma(
        f.strato('Cotto', 1),
        'coppo',
        [x, 6.477 - abs(x - m) * 0.333, 1.341],
        tono(0xb36847, 0.838 + 0.22 * cos(7 * j)),
        [1, 1, 2.73],
        [0.249, 0, x > m ? -0.32 : 0.32],
        1,
      );
    }
    gronda(f, { prof: 0.299, fascia: false });
  });
  // Gli apparati storici restano sulla muratura originale del campanile.
  for (const i of [0, 1, 2, 3])
    c.fronte(103967, i, (f) => {
      const k = f.strato('Monumenti'),
        g = f.strato('Arredo'),
        p = f.strato('Calce', 1),
        m = f.l * 0.5;
      const q = 5.87 - f.y;
      ghiera(f, k, m, 19.928 + q, 0.116, 0.965, 0xbba587, false);
      for (const s of lati) {
        const x = m + s * 1.122;
        k.box([x, 18.608 + q, 0.191], [0.233, 2.615, 0.124], 0xa9957d);
        f.forma(k, 'capitello', [x, 19.677 + q, 0.18], calcare, [0.886, 0.953, 0.659]);
        for (let j = 0; j < 8; j++)
          k.box(
            [m + s * (f.l * 0.5 - 0.173), 17.193 + q + 0.565 * j, 0.053],
            [j % 2 ? 0.316 : 0.428, 0.531, 0.109],
            j % 2 ? 0xb6a085 : 0xad957b,
          );
      }
      g.box([m, 19.792 + q, 0.143], [1.812, 0.146, 0.142], legno);
      g.box([m, 19.516 + q, 0.166], [0.067, 0.601, 0.048], ghisa);
      f.forma(g, 'campana', [m, 19.342 + q, 0.175], bronzo, [3.32, 3.15, 0.811], [0, 0, PI]);
      g.drum([m, 18.577 + q, 0.193], 0.423, 0.216, bronzo, null, 19, 0.264);
      g.drum([m, 18.438 + q, 0.193], 0.447, 0.076, 0x80714f, null, 19);
      g.oval([m, 18.287 + q, 0.168], [0.167, 0.224, 0.162], ghisa);
      for (const y of [16.542, 21.899])
        f.forma(k, 'cimasa', [m, y + q, 0.126], 0xc3b092, [f.l + 0.237, 1.137, 0.849]);
      for (let j = 0; j < 15; j++)
        p.box([0.193 + (j * (f.l - 0.38)) / 14, 21.795 + q, 0.144], [0.121, 0.176, 0.184], serena);
      gronda(f, { prof: 0.309 });
    });
}

function oratorio(c) {
  for (const i of [0, 1, 2, 3, 4, 5])
    c.fronte(103780, i, (f) => {
      const m = f.l * 0.5,
        q = 6.27 - f.y;
      const a = f.strato('Calce'),
        g = f.strato('Monumenti', 1);
      oculo(f, m, 6.433 + q, 0.179, 0.358);
      ghiera(f, g, m, 6.433 + q, 0.132, 0.384, 0xe4cda3, true, 1);
      f.forma(a, 'cimasa', [m, 7.87 + q, 0.116], 0xe1ca9e, [f.l + 0.115, 1.334, 0.792]);
      for (let j = 0; j < 12; j++)
        g.box([0.37 + (j * (f.l - 0.74)) / 11, 7.8 + q, 0.162], [0.124, 0.137, 0.132], 0xcbb493);
      for (const e of lati) {
        const x = m + e * (m - 0.178);
        a.box([x, 6.39 + q, 0.099], [0.324, 2.886, 0.066], 0xe6cc9e);
        f.forma(g, 'cimasa', [x, 7.641 + q, 0.118], calcare, [0.394, 0.988, 0.621]);
      }
      gronda(f, { prof: 0.378 });
    });
  for (const i of [0, 1, 3, 15, 16])
    c.fronte(103775, i, (f) => {
      const a = f.strato('Calce'),
        k = f.strato('Monumenti', 1);
      if (i === 0) {
        cassettone(f, f.l * 0.5, 0.526, 1.367, 2.153, 0.162);
        for (const s of lati) {
          const u = f.l * 0.5 + s * 0.922;
          a.box([u, 1.676, 0.196], [0.133, 2.471, 0.079], 0xc4ab82);
          f.forma(a, 'capitello', [u, 2.691, 0.173], pietra, [0.559, 0.709, 0.486]);
        }
      }
      const x = f.l * 0.5,
        h = f.tetto(x, 0.05);
      if (Number.isFinite(h) && h > 3.61 && h < 5) {
        f.forma(a, 'cimasa', [x, h - 0.39, 0.178], 0xe7ce9e, [f.l + 0.046, 1.128, 0.648]);
        const n = Math.round(f.l / 0.364);
        for (let j = 0; j < n; j++)
          k.box([((j + 0.5) * f.l) / n, h - 0.446, 0.181], [0.163, 0.122, 0.088], 0xb6a07d);
      }
      gronda(f, { prof: 0.346 });
    });
}
function via(c) {
  c.fronte(103794, 0, (f) => {
    rivestimento(f, 8.472, 0xe0c69f, 0x928d80, 0.479);
    const k = f.strato('Calce');
    for (const u of [1.973, 5.913, 9.852]) {
      portone(f, u, f.locale(u, 0.109) + 0.052, 1.451, 2.314, 0x6f4433, false, pietra);
      for (const y of [4.455, 7.249])
        finestra(f, u, y, {
          w: 1.032,
          h: 1.584,
          stato: 'nuda',
          serr: 0xd4c7ae,
          cornice: 0xc3ac8b,
          capitello: y < 5,
          ring: u < 2 && y > 6,
        });
      lanterna(f, u - 0.991, 2.248);
    }
    for (const y of [3.157, 5.965]) k.box([f.l / 2, y, 0.097], [f.l, 0.087, 0.111], 0xcbb592);
    gronda(f, { prof: 0.437, corona: true });
    for (const u of [3.158, 7.064, 10.98]) geranio(f, u, f.locale(u, 0.545) + 0.031, 0.545, 0xe1a375);
  });
  c.fronte(103794, 5, (f) => {
    rivestimento(f, 8.041, 0xe0c69f, 0x928d80, 0.712);
    for (const u of [1.548, 4.619, 7.693]) {
      for (const y of [4.157, 6.963])
        finestra(f, u, y, {
          w: 1.051,
          h: 1.566,
          stato: 'nuda',
          serr: 0xd4c7ae,
          cornice: 0xc3ac8b,
          ring: u > 6 && y < 5,
        });
      if (u > 6) portone(f, u, f.locale(u, 0.082) + 0.055, 1.428, 2.445, 0x704934);
      else finestra(f, u, 1.652, { w: 1.079, h: 1.156, stato: 'nuda', inferriata: true });
    }
    gronda(f, { prof: 0.421, corona: true });
    tubo(f, 0.351, 8.039);
    lanterna(f, 6.548, 2.236);
  });
  c.fronte(103800, 8, (f) => {
    rivestimento(f, 6.946, 0xd6a374, 0x9e8063, 0.441);
    const a = f.strato('Calce');
    for (const u of [1.851, 5.585, 9.32, 13.033, 20.759])
      finestra(f, u, 1.672, { w: 0.894, h: 1.034, stato: 'nuda', inferriata: true, serr: 0x674330 });
    for (const u of [1.851, 5.585, 9.32, 13.033, 16.793, 20.442])
      finestra(f, u, 4.761, {
        w: 1.108,
        h: 1.531,
        stato: u > 3 && u < 17 ? 'aperta' : 'nuda',
        legno: 0x634130,
        serr: 0xb4a68f,
        ring: u === 13.033,
      });
    portone(f, 16.738, 0.066, 1.424, 2.374, 0x73503b);
    portone(f, 18.869, 0.046, 1.138, 2.183, 0x384b41);
    for (const x of [11.197, 21.908]) tubo(f, x, 6.941);
    lanterna(f, 15.557, 2.375);
    // Scrostature del piede, ampiezza irregolare con bordo chiaro e rinzaffo.
    const rand = seme(103800);
    for (let i = 0; i < 97; i++) {
      const x = 0.04 + rand() * 22.167;
      if (x > 15.779 && x < 19.796) continue;
      const y = f.locale(x, 0.228) + 0.44 + 0.278 * rand();
      const w = 0.037 + 0.147 * rand(),
        h = 0.099 + 0.052 * rand();
      for (let j = 0; j < 3; j++) {
        const u = x + (rand() - 0.501) * 0.199;
        a.tri(
          [u - w, y - 0.208, 0.076],
          [u + w, y - 0.096, 0.077],
          [u, y + h * rand(), 0.073],
          tono(0xb49980, 0.769 + rand() * 0.319),
        );
      }
    }
    gronda(f, { prof: 0.492 });
  });
  // L'androne è un collegamento attivo. Il rivestimento comincia oltre la volta.
  c.fronte(103867, 3, (f) => {
    rivestimento(f, 6.78, 0xccb591, 0, 0, { basso: 3.877, maxV: 0.43 });
    for (const x of [2.582, 8.329])
      finestra(f, x, 5.389, { h: 1.379, w: 0.883, stato: 'nuda', serr: 0xa99374, ring: x > 6 });
    gronda(f);
    tubo(f, 10.579, 6.824);
  });
}

function complesso(c) {
  // Moduli della vecchia facciata piatta ricavati dalle sue coordinate UV.
  // Si conserva la superficie di fondo oltre il limite di dettaglio.
  for (const [id, lato, n, y1, h, ripiani] of [
    [103970, 0, 11, 0.103, 9.699, 3],
    [103970, 1, 16, 3.546, 9.925, 2],
    [103981, 0, 7, 3.476, 6.948, 1],
  ]) {
    c.fronte(id, lato, (f) => {
      const corpi = f.strato('Calce'),
        passo = f.l / n,
        v = (h - y1) / ripiani;
      const primo = lato === 0 && id === 103970;
      rivestimento(f, h, 0xdac0a3, 0x938574, primo ? 0.352 : 0, {
        basso: primo ? -0.377 : y1 - 0.112,
        minV: 0.035,
      });
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * passo;
        for (let j = 0; j < ripiani; j++) {
          const basso = primo && !j;
          const y = y1 + (j + 0.53) * v + (basso ? 0.232 : 0);
          const chiusa = (i * 5 + j * 13 + lato) % 11 < 2;
          finestra(f, x, y, {
            w: 1.198,
            h: basso ? 1.382 : 1.593,
            legno: 0x354132,
            cornice: 0xb3a28a,
            stato: chiusa ? 'chiusa' : 'aperta',
            inferriata: basso,
            serr: 0x716049,
            ring: (i * 11 + j * 3 + 5) % 7 === 1,
          });
        }
        if (i !== 0 && i % 4 === 0) tubo(f, i * passo, h - 0.032);
        if (!primo) {
          const x0 = i * passo,
            y0 = f.locale(x0, 0.056);
          const t = y1 - 0.283;
          corpi.box([x0, (t + y0) * 0.5, 0.093], [0.226, t - y0, 0.101], 0xb8a98e);
          f.forma(corpi, 'cimasa', [x0, t - 0.246, 0.087], calcare, [0.344, 0.812, 0.706]);
        }
      }
      for (let j = primo ? 1 : 0; j < ripiani; j++) {
        const y = y1 + j * v;
        corpi.box([f.l / 2, y - 0.042, 0.13], [f.l, 0.124, 0.159], 0xbdaa8d);
        corpi.box([f.l / 2, y + 0.053, 0.156], [f.l, 0.072, 0.189], 0xd5c09f);
      }
      for (const x of [0.197, f.l - 0.187]) tubo(f, x, h - 0.04);
      gronda(f, { prof: 0.492, corona: true });
      if (primo) {
        for (const x of [0.416, 11.959, 22.727, 31.441])
          verde(f, x, x + 4.81, 1.521, 1.227, 0.712, 0x4c612d, 0xe5cd9a);
      } else {
        for (const x of [0.191, f.l * 0.526, f.l - 0.198])
          verde(f, x - 0.515, x + 0.501, 0.937, 0.752, 0.431);
      }
    });
  }
  c.fronte(103970, 18, (f) => {
    rivestimento(f, 8.996, 0xd8be9e, 0xb6a187, 0.468, { minV: 0.035 });
    for (const x of [1.964, 5.945])
      for (const y of [4.249, 7.497]) finestra(f, x, y, { w: 1.226, h: 1.71, legno: salvia });
    finestra(f, 1.964, 1.59, { w: 1.189, h: 1.503, legno: salvia, inferriata: true });
    portone(f, 5.945, 0.168, 1.721, 2.136, nocciola, true, serena);
    sporto(f, 5.945, 3.522, 2.859, 1.249);
    gronda(f, { prof: 0.442, corona: true });
    lanterna(f, 4.602, 2.391);
  });
  for (const [id, i] of [
    [103970, 2],
    [103970, 17],
    [103981, 4],
    [103962, 6],
  ])
    c.fronte(id, i, (f) => {
      gronda(f, { prof: 0.404 });
    });
}
function est(c) {
  c.fronte(103991, 4, (f) => {
    const blu = 0x4e707e;
    rivestimento(f, 8.011, 0xe4d5be, 0xa29683, 0.367, { zoccoloQuota: 0.239 });
    for (const x of [1.771, 5.271, 8.948, 12.337]) {
      finestra(f, x, 5.808, {
        w: 1.079,
        h: 1.573,
        legno: salvia,
        stato: x === 8.948 ? 'chiusa' : 'aperta',
        ring: x === 5.271,
      });
      const y = f.locale(x, 0.208);
      if (x > 4 && x !== 8.948) {
        portone(f, x, y + 0.092, 1.726, 2.09, blu, true, 0xb9af9b);
        lanterna(f, x - 1.333, y + 2.326);
        f.strato('Calce').box([x, y - 0.073, 0.158], [2.167, 0.225, 0.441], pietra);
      } else
        finestra(f, x, y + 1.862, { w: 1.082, h: 1.364, stato: 'nuda', inferriata: true, serr: 0x544337 });
    }
    tubo(f, 0.262, 8.059);
    tubo(f, 13.828, 8.005);
    gronda(f, { prof: 0.487, corona: true });
  });
  c.fronte(103985, 4, (f) => {
    rivestimento(f, 9.021, 0xe6d7c0, 0x9c8f7c, 0.288);
    const x = f.l * 0.5;
    finestra(f, x, 1.788, { w: 2.301, h: 1.495, stato: 'nuda', inferriata: true });
    for (const y of [4.774, 7.869])
      finestra(f, x, y, {
        w: 1.167,
        h: 1.583,
        legno: salvia,
        stato: y > 6 ? 'aperta' : 'chiusa',
        ring: true,
      });
    gronda(f);
    tubo(f, 0.271, 8.937);
  });
  c.fronte(103986, 0, (f) => {
    rivestimento(f, 5.376, 0xd5b697, 0x9c8b77, 0);
    const g = f.strato('Pietre');
    g.box([f.l * 0.5, -0.866, 0.074], [f.l, 3.211, 0.049], 0xa19076);
    for (const x of [1.946, 5.898, 9.843, 13.864, 17.744, 21.562]) {
      const y = f.locale(x, 0.217);
      if (x === 5.898 || x === 17.744) {
        portone(f, x, y + 0.091, 1.352, 2.196, legno);
        lanterna(f, x - 1.082, y + 2.131);
      } else
        finestra(f, x, y + 1.587, { w: 0.894, h: 1.066, stato: 'nuda', front: 0.103, inferriata: true });
      if (x < 15)
        finestra(f, x, 3.881, {
          w: 1.11,
          h: 1.309,
          legno: salvia,
          stato: x < 3 ? 'aperta' : 'chiusa',
          ring: x < 3,
        });
    }
    for (const x of [2.196, 7.474, 11.489, 14.264, 19.498])
      verde(f, x - 0.742, x + 1.033, 1.611, 1.414, 0.882, 0x445631, 0xf2b2a1);
    gronda(f, { prof: 0.466 });
    tubo(f, 11.673, 5.328);
  });
  c.fronte(104014, 3, (f) => {
    gronda(f);
    verde(f, 1.531, 4.71, 1.597, 1.216, 0.441);
  });
}
export function sanPietro(c) {
  pieve(c);
  oratorio(c);
  via(c);
  complesso(c);
  est(c);
}
