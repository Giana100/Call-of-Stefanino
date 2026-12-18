import { snodo, parte, appoggio, lati, PI } from './Officina.js';
const { sin, cos, max } = Math;
export function pinguino(root) {
  const scuro = 0x15222c,
    petrolio = 0x243541,
    chiaro = 0xfff7de,
    arancio = 0xee8a24;
  const corpo = snodo(root, 0, 0.105, 0, 'Passo sul crinale'),
    testa = snodo(corpo, 0, 0.645, 0.056, 'Sguardo');
  appoggio(root, 1.04, 0.88, 0.023);
  parte(corpo, (g) => {
    // Il mantello blu prosegue dalla nuca alla coda. Petto e maschera in avorio.
    g.oval([0, 0.31, 0], [0.483, 0.717, 0.466], petrolio, [0.131, 0, 0], 15);
    g.oval([0, 0.37, -0.043], [0.479, 0.692, 0.466], scuro, [0.21, 0, 0], 15);
    g.oval([0, 0.29, 0.083], [0.433, 0.678, 0.41], chiaro, [0.125, 0, 0], 16);
    g.oval([0, 0.518, 0.165], [0.328, 0.259, 0.154], 0xffdf99, [0.16, 0, 0], 14);
    g.oval([0, 0.555, 0.135], [0.35, 0.319, 0.124], 0xffc45f, [0.2, 0, 0], 12);
    g.oval([0, 0.13, -0.198], [0.221, 0.16, 0.38], scuro, [0.344, 0, 0], 9);
    for (const s of lati) {
      g.oval([s * 0.135, 0.071, 0], [0.15, 0.205, 0.18], petrolio);
      g.oval([s * 0.155, 0.397, 0.18], [0.054, 0.176, 0.055], 0xfff0d3, [0.12, 0, -s * 0.22]);
    }
  });
  const bas = snodo(testa, 0, 0.02, 0.117);
  parte(testa, (g) => {
    g.oval([0, 0.049, 0], [0.36, 0.334, 0.368], scuro, null, 16);
    g.oval([0, 0.102, 0.027], [0.344, 0.261, 0.316], 0x1b2a35, null, 13);
    g.oval([0, 0.005, 0.124], [0.225, 0.144, 0.132], scuro);
    for (const s of lati) {
      g.oval([s * 0.146, -0.003, -0.025], [0.058, 0.214, 0.139], arancio, [0.65, 0, -s * 0.02], 11);
      g.oval([s * 0.151, -0.02, -0.01], [0.058, 0.202, 0.135], 0xffce56, [0.79, 0, -s * 0.018], 10);
      g.oval([s * 0.109, 0.072, 0.134], [0.059, 0.058, 0.041], 0x0d151a, [0, s * 0.638, 0], 12);
      g.oval([s * 0.109, 0.074, 0.14], [0.048, 0.045, 0.036], 0x582f20, [0, s * 0.638, 0], 11);
      g.oval([s * 0.109, 0.074, 0.148], [0.037, 0.039, 0.027], 0x080c11);
      g.oval([s * 0.106, 0.084, 0.159], [0.012, 0.012, 0.009], 0xffffff);
    }
    g.pipe([0, 0.036, 0.139], [0, 0.016, 0.324], 0.057, 0x11191d, 9, 0.009);
    g.pipe([0, 0.024, 0.211], [0, 0.012, 0.323], 0.027, 0xb9541a, 9, 0.005);
  });
  parte(bas, (g) => {
    g.oval([0, -0.012, 0.083], [0.098, 0.051, 0.208], 0xf4992c, [0.032, 0, 0], 10);
    g.oval([0, -0.027, 0.063], [0.078, 0.038, 0.156], 0x352328);
  });
  const ales = lati.map((s) => {
    const a = snodo(corpo, s * 0.192, 0.513, 0);
    parte(a, (g) => {
      g.oval([s * 0.068, -0.195, -0.03], [0.088, 0.493, 0.181], scuro, [0.27, 0, s * 0.321], 11);
      g.oval([s * 0.045, -0.229, -0.029], [0.053, 0.409, 0.142], 0xede8d3, [0.27, 0, s * 0.32], 10);
      g.oval([s * 0.131, -0.384, -0.113], [0.056, 0.17, 0.112], petrolio, [0.495, 0, s * 0.38]);
    });
    const p = snodo(root, s * 0.1, 0, 0.021);
    p.rotation.y = s * 0.171;
    parte(p, (g) => {
      g.oval([0, 0.044, 0], [0.133, 0.083, 0.206], 0x402923);
      g.oval([0, 0.038, 0.077], [0.168, 0.062, 0.182], 0xd37127);
      for (let j = -1; j <= 1; j++) {
        const b = [j * 0.06, 0.03, 0.174 - 0.023 * Math.abs(j)];
        g.pipe([j * 0.024, 0.038, 0.033], b, 0.027, arancio, 6, 0.017);
        g.pipe(b, [b[0] * 1.08, 0.021, b[2] + 0.026], 0.015, 0x3e2925, 5, 0.004);
      }
    });
    return { s, a, p };
  });
  return (t, p, o) => {
    const w = p.passo,
      v = p.ciclo,
      l = sin(v),
      speak = t - o.parla;
    corpo.rotation.set(0.04 + 0.08 * w + 0.017 * sin(t * 2), 0.09 * l * w, -0.13 * l * w);
    corpo.position.set(0.039 * l * w, 0.089 + 0.024 * Math.abs(l) * w + 0.004 * sin(t * 3), 0);
    testa.rotation.set(
      -0.165 - 0.048 * sin(t * 2.41) - 0.042 * w,
      0.355 * sin(0.87 * t) * (1 - 0.66 * w),
      0.097 * l * w,
    );
    bas.rotation.x = speak > 0.51 && speak < 1.49 ? 0.126 + 0.128 * sin(16 * speak) : 0.014;
    for (const { s, a, p: pie } of ales) {
      a.rotation.z = s * (0.116 + 0.24 * w + 0.071 * sin(t * 3)) + 0.136 * l * w;
      a.rotation.x = 0.068 + s * cos(v) * 0.42 * w;
      pie.position.z = 0.027 + s * 0.122 * cos(v) * w;
      pie.position.y = 0.082 * max(0, -s * l) * w;
      pie.rotation.x = s * 0.198 * sin(v + 0.4) * w;
    }
  };
}

// Le zampe partono dalle scapole e dalle anche, la coda è una catena di
// segmenti con inerzia ritardata. Nessuna animazione sposta la camera.
export function gatto(root) {
  const carbone = 0x141920,
    nero = 0x101318,
    riflesso = 0x262c35,
    ocra = 0xffcb32;
  const dorso = snodo(root, 0, 0.264, 0),
    testa = snodo(dorso, 0, 0.117, 0.219);
  const ombra = appoggio(root, 0.66, 1.025, 0.018);
  parte(dorso, (g) => {
    g.oval([0, -0.01, 0], [0.205, 0.224, 0.499], carbone, [0.06, 0, 0], 13);
    g.oval([0, 0.036, 0.027], [0.191, 0.162, 0.411], riflesso, [0.031, 0, 0], 11);
    g.oval([0, 0.002, -0.151], [0.226, 0.234, 0.247], carbone);
    g.oval([0, 0.037, 0.167], [0.196, 0.216, 0.225], carbone);
    g.pipe([0, 0.027, 0.155], [0, 0.137, 0.251], 0.099, nero, 9, 0.07);
    g.oval([0, 0.054, 0.221], [0.073, 0.095, 0.058], 0xb2b4ad, [0.3, 0, 0]);
  });
  parte(testa, (g) => {
    g.oval([0, 0.028, 0.044], [0.227, 0.193, 0.19], carbone, [0.15, 0, 0], 12);
    g.oval([0, 0.08, 0.047], [0.193, 0.104, 0.163], riflesso);
    for (const s of lati) {
      g.pipe([s * 0.065, 0.086, 0.039], [s * 0.099, 0.196, 0.018], 0.048, carbone, 5, 0.003);
      g.tri([s * 0.059, 0.11, 0.09], [s * 0.095, 0.177, 0.042], [s * 0.094, 0.096, 0.069], 0x9e6562);
      g.tri([s * 0.094, 0.096, 0.069], [s * 0.095, 0.177, 0.042], [s * 0.059, 0.11, 0.09], 0x9e6562);
      g.oval([s * 0.049, 0.04, 0.123], [0.062, 0.04, 0.018], 0x080910, [0, s * 0.36, s * 0.331]);
      g.oval([s * 0.05, 0.041, 0.13], [0.045, 0.029, 0.015], ocra, [0, s * 0.36, s * 0.331], 10);
      g.oval([s * 0.05, 0.041, 0.136], [0.011, 0.028, 0.009], nero);
      g.oval([s * 0.047, 0.048, 0.14], [0.007, 0.007, 0.007], 0xffffe5);
      g.oval([s * 0.023, -0.006, 0.131], [0.066, 0.052, 0.054], riflesso);
      for (let k = 0; k < 3; k++)
        g.pipe(
          [s * 0.038, -0.007, 0.151],
          [s * (0.149 + k * 0.009), 0.009 - k * 0.021, 0.182],
          0.00134,
          0xb8b6a8,
          3,
          0.0004,
        );
    }
    g.oval([0, 0.004, 0.156], [0.032, 0.021, 0.018], 0xcd8881);
    g.oval([0, -0.03, 0.129], [0.049, 0.024, 0.039], 0x909091);
  });
  const piedini = [];
  for (const s of lati)
    for (const avanti of lati) {
      const osso = snodo(dorso, s * 0.069, 0.01, avanti * 0.159);
      parte(osso, (g) => {
        const z = avanti < 0 ? 0.064 : -0.031;
        g.oval(
          [0, -0.064, z * 0.42],
          [0.09, 0.193, avanti < 0 ? 0.128 : 0.081],
          avanti > 0 ? carbone : riflesso,
          [-0.32 * avanti, 0, 0],
        );
        g.pipe([0, -0.102, z], [0, -0.174, z * -0.68], 0.039, carbone, 6, 0.024);
        g.pipe([0, -0.174, z * -0.68], [0, -0.249, 0.004], 0.025, nero, 7, 0.022);
        g.oval([0, -0.249, 0.022], [0.064, 0.047, 0.094], nero);
      });
      piedini.push({ s, avanti, osso });
    }
  const coda = [];
  let padre = dorso;
  for (let j = 0; j < 7; j++) {
    const p = snodo(padre, 0, j ? 0 : 0.044, j ? -0.076 : -0.229);
    parte(p, (g) => {
      g.pipe(
        [0, 0, 0.008],
        [0, 0, -0.08],
        0.0225 - 0.001 * j,
        j < 3 ? carbone : nero,
        6,
        0.0218 - j * 0.001,
      );
      if (j === 6) g.oval([0, 0, -0.074], [0.032, 0.031, 0.041], nero);
    });
    padre = p;
    coda.push(p);
  }
  return (t, p, o) => {
    const age = o.contatore ? t - o.istante : -1,
      balzo = age >= 0 && age < 0.54,
      inCorsa = p.passo;
    const passo = p.d * 6.61;
    ombra.scale.set(0.63 + 0.29 * p.salto, 1 + 0.45 * p.salto, 1);
    dorso.position.y = 0.26 + p.salto + inCorsa * 0.032 * Math.abs(sin(passo)) + 0.005 * sin(t * 4);
    dorso.rotation.x = balzo ? -0.594 + (1.129 * age) / 0.54 : inCorsa * 0.114 * sin(passo);
    dorso.scale.z = 1 + 0.13 * p.salto + 0.076 * inCorsa * sin(passo);
    testa.rotation.set(
      -dorso.rotation.x * 0.7 + 0.065 * sin(t * 2),
      age < 0 ? 1.12 + 0.35 * sin(t) : 0.21 * sin(t * 1.8),
      0.083 * cos(t * 3),
    );
    for (const { s, avanti, osso } of piedini) {
      osso.rotation.x = balzo
        ? -0.938 * avanti * sin((PI * age) / 0.54)
        : inCorsa * 0.887 * sin(passo + avanti * 1.14 + s * 0.54);
      osso.position.y = 0.013 + inCorsa * max(0, cos(passo + avanti * 1.14 + s * 0.54)) * 0.028;
    }
    for (const [i, h] of coda.entries()) {
      h.rotation.y = 0.138 * sin(3.1 * t - i * 0.42) * (1 - 0.54 * inCorsa);
      h.rotation.x =
        (i === 0 ? 0.664 * (1 - inCorsa) : i < 4 ? 0.274 : -0.208) * (1 - 0.74 * p.salto) +
        0.106 * sin(t * 4 - i * 0.49);
    }
  };
}

function selvatico(root, cervo, scala, x, z, ry, corna) {
  const animale = snodo(root, x, 0, z);
  animale.scale.setScalar(scala);
  animale.rotation.y = ry;
  const manto = cervo ? 0xb76d38 : 0x584535,
    pelo = cervo ? 0xe4a458 : 0x77614a,
    fosco = cervo ? 0x643419 : 0x2f261e,
    panna = 0xefe2c0;
  const h = cervo ? 0.756 : 0.499;
  const t = snodo(animale, 0, h + 0.047, 0.389),
    c = snodo(t, 0, cervo ? 0.326 : 0.002, cervo ? 0.188 : 0.123);
  appoggio(animale, 1.21, 1.96);
  parte(animale, (g) => {
    g.oval([0, h, 0], cervo ? [0.42, 0.482, 1.01] : [0.528, 0.566, 1.047], manto, [-0.074, 0, 0], 11);
    g.oval(
      [0, h + 0.105, 0.117],
      cervo ? [0.39, 0.286, 0.724] : [0.497, 0.483, 0.858],
      pelo,
      [-0.146, 0, 0],
      11,
    );
    g.oval([0, h + 0.022, -0.401], [0.271, 0.343, 0.265], cervo ? panna : fosco);
    g.oval([0, h + 0.111, -0.466], [0.074, cervo ? 0.155 : 0.241, 0.087], manto, [0.268, 0, 0]);
    if (!cervo)
      for (let i = 0; i < 13; i++)
        g.pipe(
          [0, h + 0.262, 0.383 - 0.051 * i],
          [0, h + 0.431 - 0.011 * i, 0.329 - 0.051 * i],
          0.057,
          fosco,
          4,
          0.002,
        );
    for (const s of lati)
      for (const f of lati) {
        const u = s * (cervo ? 0.136 : 0.173),
          v = f * 0.315 + 0.059 * s,
          rodilla = h * 0.487;
        g.oval([u, h - 0.071, v], [0.171, 0.375, 0.263], manto, [0.118 * f, 0, 0]);
        g.pipe([u, h - 0.167, v], [u, rodilla, v - 0.068 * f], cervo ? 0.058 : 0.086, pelo, 6, 0.042);
        g.pipe(
          [u, rodilla, v - 0.068 * f],
          [u, 0.062, v + 0.026 * f],
          cervo ? 0.035 : 0.05,
          manto,
          6,
          0.029,
        );
        g.oval([u, 0.047, v + 0.026 * f + 0.024], [0.091, 0.104, 0.135], fosco);
      }
  });
  parte(t, (g) => {
    g.pipe(
      [0, -0.032, -0.108],
      [0, c.position.y, c.position.z],
      cervo ? 0.175 : 0.211,
      manto,
      10,
      cervo ? 0.091 : 0.163,
    );
    if (cervo) g.oval([0, 0.13, 0.169], [0.102, 0.343, 0.081], panna, [0.5, 0, 0]);
  });
  parte(c, (g) => {
    g.oval([0, 0.008, 0.046], cervo ? [0.223, 0.257, 0.296] : [0.355, 0.316, 0.377], manto, null, 11);
    g.pipe(
      [0, 0.019, 0.071],
      [0, cervo ? -0.086 : -0.076, cervo ? 0.217 : 0.287],
      cervo ? 0.091 : 0.133,
      pelo,
      8,
      cervo ? 0.059 : 0.085,
    );
    g.oval(
      [0, -0.068, cervo ? 0.225 : 0.291],
      cervo ? [0.092, 0.073, 0.067] : [0.185, 0.127, 0.094],
      cervo ? fosco : 0x9b7261,
    );
    for (const s of lati) {
      g.oval([s * (cervo ? 0.09 : 0.141), 0.045, 0.122], [0.042, 0.041, 0.043], 0x191615);
      g.oval([s * (cervo ? 0.098 : 0.15), 0.055, 0.133], [0.013, 0.012, 0.012], panna);
      g.oval([s * 0.134, 0.108, -0.024], [0.095, 0.224, 0.078], manto, [0.043, 0, -s * 0.775], 7);
      g.oval([s * 0.134, 0.108, 0.004], [0.061, 0.16, 0.043], pelo, [0.043, 0, -s * 0.775], 7);
      if (cervo && corna) {
        g.pipe([s * 0.059, 0.106, 0.052], [s * 0.132, 0.412, -0.064], 0.016, 0x705532, 6, 0.006);
        for (let k = 0; k < 2; k++)
          g.pipe(
            [s * (0.081 + k * 0.026), 0.199 + k * 0.118, 0.016 - k * 0.047],
            [s * (0.074 + 0.085 * k), 0.321 + 0.091 * k, 0.103],
            0.012,
            0xa18762,
            5,
            0.003,
          );
      } else if (!cervo) {
        g.pipe([s * 0.082, -0.121, 0.218], [s * 0.137, -0.044, 0.274], 0.021, panna, 5, 0.004);
        g.oval([s * 0.052, -0.061, 0.333], [0.028, 0.036, 0.019], fosco);
      }
    }
  });
  return (time) => {
    const a = time * 1.097 + x * 8;
    t.rotation.x = cervo ? 0.41 + 0.61 * sin(a * 0.657) : 0.56 + 0.271 * sin(a * 1.4);
    t.rotation.y = 0.276 * cos(a);
    c.rotation.x = cervo ? -0.283 * sin(a * 0.657) + 0.113 : 0.147 * cos(a * 3);
    c.rotation.y = 0.135 * cos(a * 2.137);
  };
}
export function branco(root, cervo) {
  const grande = selvatico(root, cervo, 1, -0.602, 0.114, 0.27, true);
  const piccolo = selvatico(root, cervo, cervo ? 0.76 : 0.552, 0.677, -0.335, -0.677, false);
  return (t) => {
    grande(t);
    piccolo(t);
  };
}
