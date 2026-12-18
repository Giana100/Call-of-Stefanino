import { lit } from '../sistemi/Scena.js';
import {
  appoggio,
  parte,
  asseZ,
  asseX,
  lati,
  snodo,
  etichetta,
  profilo,
  anello,
  ottone,
  ferro,
  nero,
  acciaio,
  avorio,
  PI,
  targa,
} from './Officina.js';
const { sin, cos, max } = Math;
const cotone = 0xf4e8d0,
  tonaca = 0x25222a,
  marrone = 0x483020;
function volto(parent, chi, pelle) {
  const r = snodo(parent, 0, 1.65, 0.025, 'Testa');
  const prete = chi === 'prete',
    runner = chi === 'corsa',
    forte = chi === 'panca';
  const capelli = prete ? 0x221d1c : forte ? 0x272123 : 0x60361e,
    scuro = 0x824530;
  if (prete) r.scale.set(1.154, 1.044, 1.14);
  parte(r, (g) => {
    profilo(
      g,
      [
        [-0.14, 0.015, 0.024, 0.042],
        [-0.133, 0.058, 0.063, 0.04, pelle],
        [-0.104, 0.084, 0.092, 0.018, pelle],
        [-0.038, 0.102, 0.112, 0.011, pelle],
        [0.037, 0.101, 0.112, 0.004, pelle],
        [0.091, 0.085, 0.093, -0.008, pelle],
        [0.124, 0.051, 0.057, -0.008, pelle],
        [0.132, 0.001, 0.001, -0.008, pelle],
      ],
      14,
    );
    g.oval([0, -0.04, 0.113], [0.033, 0.072, 0.043], pelle, [0.155, 0, 0], 8);
    g.oval([0, -0.057, 0.129], [0.036, 0.024, 0.025], pelle);
    g.oval([0, -0.088, 0.113], [0.059, 0.008, 0.008], 0x763c2c);
    g.oval([0, -0.097, 0.109], [0.04, 0.009, 0.009], 0xc4775b);
    for (const s of lati) {
      g.oval([s * 0.099, -0.038, -0.007], [0.033, 0.063, 0.045], pelle, [0.17, 0, 0.096]);
      g.oval([s * 0.11, -0.036, 0.005], [0.016, 0.036, 0.019], 0xb67058);
      g.oval([s * 0.043, -0.013, 0.109], [0.035, 0.017, 0.013], 0xfff3d6, [0, 0.25 * s, 0]);
      g.oval([s * 0.042, -0.013, 0.117], [0.013, 0.016, 0.009], 0x241e18);
      g.oval([s * 0.04, -0.009, 0.122], [0.004, 0.004, 0.004], cotone);
      g.oval([s * 0.047, 0.011, 0.106], [0.054, 0.011, 0.011], capelli, [0, 0.26 * s, s * 0.114]);
      if (!runner) {
        g.oval([s * 0.085, 0.031, -0.014], [0.041, 0.137, 0.138], capelli, [0.213, 0, 0]);
        g.oval([s * 0.092, -0.011, 0.04], [0.015, 0.063, 0.033], capelli);
      }
      if (!forte) {
        if (runner) {
          g.oval(
            [s * 0.052, -0.003, 0.114],
            [0.113, 0.061, 0.043],
            0x173945,
            [0.06, s * 0.419, 0.117 * s],
            9,
          );
          g.oval(
            [s * 0.052, -0.001, 0.12],
            [0.092, 0.042, 0.046],
            0x27a7ba,
            [0.06, s * 0.419, 0.117 * s],
            9,
          );
          g.pipe([s * 0.008, 0.024, 0.141], [s * 0.104, 0.021, 0.109], 0.007, 0xfc6c29, 6);
          g.box([s * 0.052, 0.003, 0.144], [0.036, 0.007, 0.004], 0xb3eefc, [0, s * 0.546, 0.217 * s]);
        } else anello(g, s * 0.046, -0.012, 0.126, 0.041, 0.0048, 0x1f2322, 12, 'z', 0.846);
        g.pipe(
          [s * 0.087, -0.001, 0.124],
          [s * 0.109, 0.005, -0.027],
          runner ? 0.008 : 0.004,
          runner ? 0xf96128 : nero,
          5,
        );
      }
    }
    if (!forte) g.pipe([-0.01, 0, 0.13], [0.01, 0, 0.13], 0.0045, nero, 6);
    if (!runner) {
      g.oval([0, 0.084, -0.014], [0.216, 0.149, 0.245], capelli, [0.143, 0, 0], 12);
      g.oval([0, 0.042, -0.086], [0.176, 0.214, 0.081], capelli);
      for (let j = 0; j < 7; j++) {
        const t = (j - 3) * 0.025;
        g.oval(
          [t, 0.079 + 0.015 * cos(j), 0.075],
          [0.063, 0.058 + 0.016 * sin(j), 0.069],
          j % 2 ? capelli : prete ? 0x30251d : 0x6a4126,
          [0.031, 0, -0.311],
        );
      }
      if (!prete) {
        g.oval([0, -0.12, 0.065], [0.14, 0.056, 0.087], capelli);
        for (const s of lati) {
          g.pipe([s * 0.014, -0.126, 0.087], [s * 0.088, -0.065, 0.045], 0.021, capelli, 7, 0.01);
          g.oval([s * 0.023, -0.073, 0.119], [0.053, 0.012, 0.008], capelli, [0, s * 0.17, -s * 0.097]);
        }
      }
    } else {
      g.oval([0, 0.093, -0.003], [0.164, 0.096, 0.186], pelle, null, 12);
      g.oval([0, -0.126, 0.061], [0.096, 0.035, 0.077], scuro);
    }
  });
  return r;
}
function scarpa(g, x, y, z, col, righe = false) {
  g.oval([x, y + 0.052, z + 0.046], [0.118, 0.108, 0.253], col, [0.076, 0, 0]);
  g.oval([x, y + 0.021, z + 0.049], [0.123, 0.045, 0.258], righe ? 0xe6e7dd : 0x15191e);
  if (righe) {
    for (let j = 0; j < 3; j++)
      g.box([x, y + 0.081, z + 0.088 - j * 0.025], [0.101, 0.009, 0.009], cotone, [0.3, 0, 0]);
    g.box([x, y + 0.043, z - 0.038], [0.121, 0.019, 0.081], 0xff732d);
  }
}
function abito(g, chi, pelle) {
  const prete = chi === 'prete',
    forte = chi === 'panca',
    corsa = chi === 'corsa';
  const col = prete ? tonaca : forte ? 0x932d27 : corsa ? 0x116777 : 0x3e6977;
  const a = prete ? 0.272 : forte ? 0.245 : 0.193;
  g.drum([0, 1.5, 0], 0.076, 0.217, pelle, null, 12, 0.079);
  profilo(
    g,
    [
      [0.776, 0.142, 0.101, 0],
      [0.907, 0.186, 0.133, 0.005, col],
      [1.044, a * 0.868, prete ? 0.239 : 0.129, prete ? 0.05 : 0, col],
      [1.246, a, prete ? 0.211 : forte ? 0.177 : 0.156, prete ? 0.05 : 0.012, col],
      [1.384, a * 1.015, prete ? 0.17 : 0.148, 0.012, col],
      [1.452, a * 0.809, 0.105, 0, col],
      [1.489, 0.095, 0.092, 0, col],
      [1.49, 0.006, 0.006, 0, col],
    ],
    14,
  );
  g.drum([0, 1.476, 0], 0.094, 0.043, col, null, 12);
  if (prete) {
    profilo(
      g,
      [
        [0.119, 0.227, 0.217],
        [0.145, 0.251, 0.24, 0, 0x302c34],
        [0.661, 0.217, 0.196, 0.007, tonaca],
        [1.07, 0.232, 0.22, 0.052, tonaca],
      ],
      15,
    );
    g.box([0, 1.479, 0.097], [0.076, 0.031, 0.015], 0xfff9f1);
    for (const s of lati) {
      g.beam([s * 0.128, 1.443, 0.104], [s * 0.147, 1.373, 0.193], 0.086, 0.023, 0x5c3669);
      g.beam([s * 0.147, 1.382, 0.189], [s * 0.161, 1.159, 0.263], 0.086, 0.025, 0x5c3669);
      g.beam([s * 0.161, 1.174, 0.259], [s * 0.161, 1.028, 0.277], 0.086, 0.025, 0x5c3669);
      g.beam([s * 0.161, 1.032, 0.277], [s * 0.171, 0.662, 0.187], 0.086, 0.025, 0x5c3669);
      g.box([s * 0.171, 0.688, 0.203], [0.088, 0.025, 0.02], ottone);
      g.pipe([s * 0.072, 1.449, 0.111], [s * 0.042, 1.361, 0.246], 0.005, ottone);
      g.pipe([s * 0.042, 1.361, 0.246], [0, 1.245, 0.281], 0.005, ottone);
    }
    g.box([0, 1.193, 0.284], [0.014, 0.131, 0.017], ottone);
    g.box([0, 1.213, 0.284], [0.076, 0.016, 0.016], ottone);
    for (let i = 0; i < 8; i++)
      g.oval([0, 0.255 + 0.099 * i, 0.24 - 0.054 * sin(i * 0.43)], [0.021, 0.021, 0.012], nero);
  } else if (corsa) {
    for (const s of lati)
      g.beam([s * 0.184, 1.422, 0.06], [s * 0.127, 0.937, 0.101], 0.033, 0.044, 0xeb9426);
    g.oval([0, 1.208, 0.168], [0.246, 0.214, 0.039], col);
    g.box([0, 0.896, 0.019], [0.37, 0.036, 0.219], nero);
  } else if (forte) {
    for (const s of lati)
      g.oval([s * 0.112, 1.305, 0.083], [0.262, 0.226, 0.213], col, [0.14, 0.124 * s, 0], 11);
    g.oval([0, 1.44, 0.088], [0.147, 0.167, 0.061], pelle);
    g.oval([0, 0.883, 0], [0.372, 0.215, 0.292], nero);
  } else {
    for (const s of lati) {
      g.beam([s * 0.103, 1.476, 0.085], [s * 0.115, 1.384, 0.158], 0.042, 0.02, 0xb58456);
      g.beam([s * 0.115, 1.398, 0.15], [s * 0.12, 1.265, 0.18], 0.042, 0.018, 0xb58456);
      g.drum([s * 0.12, 1.271, 0.174], 0.015, 0.014, ottone, asseZ, 7);
    }
    g.box([0, 1.181, 0.173], [0.291, 0.284, 0.031], 0xb37b49);
    g.box([0, 0.912, 0.166], [0.344, 0.328, 0.029], 0xa57042, [0.033, 0, 0]);
    g.box([0, 0.964, 0.182], [0.225, 0.12, 0.016], 0xca965d);
    for (let i = 0; i < 9; i++)
      g.oval(
        [0.071 * sin(i * 7), 1 + i * 0.026, 0.193],
        [0.015 + i * 0.003, 0.021 + i * 0.002, 0.006],
        0xd0aa81,
      );
  }
}

export function corsa(root) {
  const pelle = 0xbf7752,
    corallo = 0xf45d20;
  const corpo = snodo(root),
    petto = snodo(corpo, 0, 0.9, 0),
    busto = snodo(petto, 0, -0.9),
    testa = volto(busto, 'corsa', pelle);
  appoggio(root, 0.891, 0.996);
  parte(busto, (g) => abito(g, 'corsa', pelle));
  etichetta(
    busto,
    [0, 1.214, 0.189],
    0.228,
    0.139,
    targa('043', 'GIRO DEL MUGELLO', '#f4edd8', '#143d42', '#aa4421'),
  );
  const arti = lati.map((s) => {
    const anca = snodo(corpo, 0.106 * s, 0.893, 0),
      ginocchio = snodo(anca, 0, -0.405, 0.004);
    parte(anca, (g) => {
      g.oval([0, -0.053, 0], [0.182, 0.254, 0.232], nero);
      g.pipe([0, -0.11, 0], [0, -0.409, 0], 0.084, pelle, 9, 0.055);
      g.pipe([0, -0.045, 0], [0, -0.224, 0], 0.103, 0x203040, 10, 0.093);
      g.pipe([0, -0.222, 0], [0, -0.246, 0], 0.094, corallo, 9);
    });
    parte(ginocchio, (g) => {
      g.oval([0, 0, 0.012], [0.113, 0.132, 0.112], pelle);
      g.pipe([0, -0.009, 0], [0, -0.417, 0], 0.056, pelle, 9, 0.037);
      g.oval([0, -0.153, -0.017], [0.113, 0.229, 0.13], pelle);
      g.pipe([0, -0.257, 0], [0, -0.429, 0], 0.054, cotone, 8, 0.041);
      g.drum([0, -0.294, 0], 0.055, 0.02, 0x286b6c);
      scarpa(g, 0, -0.478, 0, 0x153956, true);
    });
    const braccio = snodo(busto, s * 0.217, 1.36, -0.012);
    parte(braccio, (g) => {
      g.oval([0, 0, 0], [0.141, 0.183, 0.169], 0x146778);
      g.pipe([0, -0.046, 0], [s * 0.024, -0.305, -0.014], 0.067, pelle, 9, 0.045);
      g.pipe([0, -0.054, 0], [s * 0.012, -0.128, -0.01], 0.077, 0x156a78, 8, 0.072);
      g.oval([s * 0.024, -0.303, -0.014], [0.094, 0.104, 0.091], pelle);
      g.pipe([s * 0.024, -0.302, -0.014], [-s * 0.109, -0.205, 0.265], 0.05, pelle, 8, 0.034);
      g.oval([-s * 0.121, -0.199, 0.284], [0.094, 0.112, 0.112], pelle);
      if (s < 0) g.pipe([-0.075 * s, -0.231, 0.201], [-0.087 * s, -0.226, 0.225], 0.047, nero, 8);
    });
    return { s, braccio, anca, ginocchio };
  });
  return (t, p) => {
    const v = p.ciclo,
      k = p.passo;
    corpo.position.y = 0.013 + 0.061 * k * (0.5 - 0.5 * cos(2 * v));
    petto.rotation.set(0.142 + 0.021 * cos(v * 2) * k, 0.132 * sin(v) * k, 0.04 * cos(v) * k);
    testa.rotation.set(-0.18, -0.07 * sin(v) * k + 0.69 * (1 - k), 0);
    for (const { s, anca, ginocchio, braccio } of arti) {
      const f = s * sin(v),
        a = s * cos(v);
      braccio.rotation.x = -0.19 + 0.692 * f * k;
      anca.rotation.x = 0.012 + (-0.219 - 0.748 * f) * k;
      ginocchio.rotation.x = 0.044 + (0.173 + 0.346 * (1 + a) + 0.42 * max(0, -f)) * k;
    }
  };
}

export function prete(root) {
  const pelle = 0xe1a37d;
  const uomo = snodo(root),
    testa = volto(uomo, 'prete', pelle);
  uomo.scale.set(1.049, 0.893, 1.073);
  appoggio(root, 0.99, 0.778);
  parte(uomo, (g) => {
    abito(g, 'prete', pelle);
    for (const s of lati) {
      scarpa(g, 0.107 * s, 0.006, 0.039, nero);
      g.pipe([0.234 * s, 1.36, 0], [0.293 * s, 1.071, 0.068], 0.083, tonaca, 9, 0.106);
      g.oval([0.229 * s, 1.354, 0], [0.179, 0.174, 0.208], tonaca);
      g.oval([0.288 * s, 1.081, 0.069], [0.219, 0.201, 0.235], tonaca);
      g.pipe([0.286 * s, 1.074, 0.068], [0.162 * s, 1.096, 0.284], 0.096, tonaca, 9, 0.073);
      g.pipe([0.171 * s, 1.097, 0.275], [0.155 * s, 1.104, 0.297], 0.068, cotone);
      g.oval([0.135 * s, 1.103, 0.309], [0.101, 0.091, 0.084], pelle);
      for (let i = 0; i < 4; i++)
        g.pipe(
          [0.137 * s, 1.081 + 0.015 * i, 0.342],
          [s * 0.085, 1.079 + 0.014 * i, 0.353],
          0.011,
          pelle,
          5,
        );
      g.box([0.059 * s, 1.154, 0.314], [0.124, 0.036, 0.176], 0x694833, [-0.391, -0.184 * s, 0.263 * s]);
      g.box([0.059 * s, 1.172, 0.307], [0.117, 0.031, 0.169], avorio, [-0.391, -0.184 * s, 0.263 * s]);
    }
    g.box([0.03, 1.151, 0.391], [0.014, 0.117, 0.004], 0xa02d20, [0.11, 0, 0.02]);
    for (let i = 0; i < 14; i++)
      g.oval(
        [0.162 + 0.033 * cos(i * 0.43), 1.02 + 0.076 * sin(i * 0.43), 0.319],
        [0.014, 0.018, 0.014],
        marrone,
      );
    g.box([0.159, 0.923, 0.327], [0.009, 0.058, 0.007], ottone);
    g.box([0.159, 0.929, 0.327], [0.031, 0.009, 0.008], ottone);
  });
  return (t) => {
    testa.rotation.set(0.318 + 0.168 * sin(0.82 * t), 0.271 * sin(0.623 * t), 0.073 * sin(0.58 * t));
    uomo.scale.y = 0.893 + 0.0029 * sin(t * 2.41);
  };
}

export function tornitore(root) {
  const pelle = 0xd8956d,
    corpo = snodo(root, 0, 0.87, 0),
    uomo = snodo(corpo, 0, -0.87),
    testa = volto(uomo, 'tornitore', pelle);
  appoggio(root, 0.811, 0.751);
  parte(root, (g) => {
    for (const s of lati) {
      const x = 0.115 * s,
        z = 0.083 * s;
      g.pipe([x, 0.856, 0], [x, 0.43, z + 0.104], 0.104, 0x30373e, 9, 0.085);
      g.pipe([x, 0.442, z + 0.104], [x, 0.063, z], 0.084, 0x30373e, 9, 0.061);
      g.oval([x, 0.448, z + 0.093], [0.18, 0.178, 0.189], 0x3c4246);
      scarpa(g, x, 0, z, 0x533323);
    }
  });
  parte(uomo, (g) => {
    abito(g, 'tornitore', pelle);
    for (const s of lati) {
      g.oval([s * 0.194, 1.343, 0.003], [0.158, 0.163, 0.19], 0x3e6977);
      g.pipe([s * 0.194, 1.341, 0], [s * 0.24, 1.007, 0.082], 0.084, 0x3e6977, 10, 0.061);
      g.pipe([s * 0.24, 1.028, 0.072], [s * 0.238, 0.988, 0.095], 0.071, 0x61899a, 10, 0.069);
    }
  });
  const mani = lati.map((s) => {
    const p = snodo(uomo, 0.24 * s, 1.006, 0.083);
    parte(p, (g) => {
      g.oval([0, 0, 0.006], [0.105, 0.126, 0.109], pelle);
      g.pipe([0, 0, 0.01], [-s * 0.089, 0.084, 0.394], 0.054, pelle, 8, 0.038);
      g.oval([-s * 0.096, 0.086, 0.436], [0.079, 0.107, 0.126], pelle);
      for (let i = 0; i < 4; i++) {
        g.pipe(
          [-s * 0.092, 0.055 + i * 0.016, 0.446],
          [-s * 0.122, 0.057 + i * 0.015, 0.543],
          0.011,
          0xae724a,
          6,
        );
      }
      g.oval([-s * 0.121, 0.102, 0.446], [0.045, 0.065, 0.046], pelle);
    });
    return [p, s];
  });
  // Il vaso è quello già presente in bottega. Una costa lucida di argilla
  // umida rende visibile la rotazione del piatto su cui lavora l'artigiano.
  const vaso = snodo(root, 0, 0.825, 0.739);
  parte(vaso, (g) => {
    g.drum([0, 0.004, 0], 0.164, 0.009, 0x95735c, null, 15);
    g.box([0.122, 0.011, 0], [0.062, 0.006, 0.019], 0xe9ba8d);
    g.oval([-0.099, 0.012, 0], [0.054, 0.009, 0.065], 0x9c623b);
  });
  return (t) => {
    corpo.rotation.x = 0.416 + 0.027 * sin(t * 1.73);
    testa.rotation.set(0.343 + 0.097 * sin(t * 2.28), 0.158 * sin(t), 0);
    vaso.rotation.y = t * 4.1;
    for (const [p, s] of mani) {
      p.rotation.x = -0.237 + 0.134 * sin(2.08 * t + s * 0.4);
      p.rotation.y = -s * (0.051 + 0.022 * cos(t * 2.08));
    }
  };
}

export function panca(root) {
  const pelle = 0xbe7952;
  appoggio(root, 2.36, 1.62);
  const atleta = snodo(root, 0.014, 0.028, 0.102),
    testa = volto(atleta, 'panca', pelle);
  atleta.scale.set(1.134, 1.017, 1.16);
  parte(atleta, (g) => {
    abito(g, 'panca', pelle);
    for (const s of lati) {
      g.pipe([s * 0.098, 0.854, 0], [s * 0.149, 0.462, 0.043], 0.112, pelle, 11, 0.075);
      g.oval([s * 0.125, 0.663, 0.026], [0.212, 0.41, 0.225], pelle);
      g.pipe([s * 0.097, 0.864, 0], [s * 0.129, 0.64, 0.028], 0.135, 0x232738, 10, 0.119);
      g.drum([s * 0.133, 0.628, 0.027], 0.118, 0.031, cotone);
      g.pipe([s * 0.152, 0.486, 0.039], [s * 0.173, 0.038, 0], 0.071, pelle, 9, 0.044);
      g.oval([s * 0.153, 0.319, 0], [0.144, 0.266, 0.162], pelle);
      g.drum([s * 0.171, 0.134, 0.004], 0.062, 0.163, 0x222527);
      scarpa(g, s * 0.174, 0.001, 0, 0x9a3022, true);
      g.oval([s * 0.248, 1.343, 0], [0.21, 0.232, 0.219], pelle);
      g.pipe([s * 0.242, 1.354, 0], [s * 0.359, 1.056, 0.038], 0.082, pelle, 11, 0.062);
      g.oval([s * 0.321, 1.224, 0.059], [0.174, 0.253, 0.178], pelle, [0, 0, s * 0.323], 11);
      g.oval([s * 0.359, 1.057, 0.038], [0.135, 0.134, 0.132], pelle);
    }
    g.oval([0, 0.921, 0.116], [0.107, 0.081, 0.032], ottone);
    g.box([0, 0.922, 0.142], [0.049, 0.025, 0.011], nero);
  });
  const braccia = lati.map((s) => {
    const p = snodo(atleta, s * 0.359, 1.056, 0.038);
    parte(p, (g) => {
      g.pipe([0, 0, 0], [s * 0.056, 0.01, 0.312], 0.063, pelle, 9, 0.042);
      g.oval([s * 0.031, 0, 0.117], [0.143, 0.137, 0.212], pelle);
      g.pipe([s * 0.044, 0.008, 0.223], [s * 0.051, 0.008, 0.284], 0.056, nero, 9);
      g.oval([s * 0.058, 0.014, 0.317], [0.122, 0.133, 0.127], pelle);
      g.pipe([-0.162 + s * 0.056, 0.018, 0.334], [0.162 + s * 0.056, 0.018, 0.334], 0.023, acciaio);
      for (const k of lati) {
        for (let i = 0; i < 3; i++)
          g.drum(
            [s * 0.056 + k * (0.089 + i * 0.034), 0.018, 0.334],
            0.117 - 0.012 * i,
            0.03,
            i === 1 ? 0x854421 : ferro,
            asseX,
            12,
          );
        g.drum([s * 0.056 + k * 0.183, 0.018, 0.334], 0.049, 0.022, ottone, asseX, 10);
      }
    });
    return [p, s];
  });
  parte(root, (g) => {
    g.box([0, 0.367, -0.299], [1.448, 0.086, 0.283], 0x552e20);
    g.box([0, 0.421, -0.299], [1.479, 0.069, 0.299], 0x792721);
    for (const s of lati) {
      g.box([s * 0.533, 0.184, -0.292], [0.093, 0.348, 0.096], ferro);
      g.box([s * 0.533, 0.034, -0.292], [0.175, 0.055, 0.512], ferro);
    }
    // Dischi in ghisa posati e fiasco d'acqua in vetro.
    for (let i = 0; i < 4; i++)
      g.drum([0.641, 0.051 + i * 0.054, 0.021], 0.163, 0.049, i === 2 ? 0xea822e : ferro, null, 13);
    g.drum([-0.534, 0.575, -0.278], 0.066, 0.239, 0x527f72);
    g.drum([-0.534, 0.727, -0.278], 0.028, 0.076, 0x436647);
    g.drum([-0.534, 0.772, -0.278], 0.033, 0.028, ottone);
  });
  etichetta(atleta, [0, 1.301, 0.192], 0.201, 0.107, targa('PALESTRA', 'A MANO', '#932d27', '#ffd985'));
  return (t) => {
    for (const [p, s] of braccia) {
      const a = 0.5 + 0.5 * sin(t * 3.067 + (s * PI) / 2);
      p.rotation.x = 0.741 - 2.026 * a;
      p.rotation.y = 0.115 * s;
    }
    testa.rotation.set(0.204, 0.38 * cos(t * 3.067), 0.014 * sin(t * 6));
  };
}

export function custode(root) {
  // Lo Spaventafossi. Sagoma di legno con cappello di paglia a gradini,
  // mantella asimmetrica verde petrolio e due feritoie bianche.
  appoggio(root, 1.41, 0.87);
  parte(root, (g) => {
    const petrolio = 0x162b2d,
      carbone = 0x101b23;
    g.box([0, 1.224, 0], [0.174, 2.454, 0.17], 0x523618);
    g.box([0, 1.991, 0], [1.913, 0.113, 0.111], 0x462d17);
    for (let i = 0; i < 6; i++) {
      g.box(
        [0, 1.955 - i * 0.251, 0.009],
        [1.352 - i * 0.106, 0.276, 0.372 - i * 0.015],
        i % 2 ? petrolio : 0x14262e,
      );
    }
    for (const s of lati) {
      g.box([s * 0.709, 1.827, 0], [0.277, 0.48, 0.284], petrolio, [0, 0, s * 0.21]);
      g.box([s * 0.615, 1.416, 0.031], [0.23, 0.445, 0.251], carbone, [0, 0, -s * 0.249]);
      g.box([s * 0.41, 0.613, 0.014], [0.192, s > 0 ? 0.966 : 0.596, 0.23], carbone);
      g.box([s * 0.217, 0.417, 0], [0.156, 0.604, 0.134], carbone);
    }
    g.box([0, 2.349, 0], [0.557, 0.582, 0.487], carbone);
    g.box([0, 2.097, 0], [0.722, 0.167, 0.542], 0x8d431d);
    g.box([-0.44, 1.901, 0.199], [0.227, 0.469, 0.156], 0xa96327, [0, 0, -0.58]);
    for (let i = 0; i < 3; i++)
      g.box(
        [0, 2.651 + 0.112 * i, 0],
        [1.194 - i * 0.348, 0.126, 0.916 - 0.25 * i],
        i === 1 ? carbone : 0x775827,
      );
  });
  parte(
    root,
    (g) => {
      for (const s of lati) g.box([s * 0.143, 2.391, 0.251], [0.209, 0.149, 0.035], 0xffffff);
    },
    lit,
  );
}
