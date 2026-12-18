import { banchi } from './Atlante.js';
import {
  appoggio,
  anello,
  asseZ,
  asseX,
  etichetta,
  ferro,
  lati,
  ottone,
  parte,
  PI,
  snodo,
  targa,
} from './Officina.js';

const smalto = 0x1b5449,
  scuro = 0x193731,
  avorio = 0xffe7bb,
  oro = 0xf4bf58,
  noce = 0x783c29,
  cuoio = 0x773226;

function legatoria(root) {
  const coperchio = snodo(root, 0, 0.185, -0.173, 'Coperchio in pelle'),
    monete = snodo(root, 0, 0, 0, 'Fiorini');
  appoggio(root, 0.85, 0.46, 0.003);
  parte(root, (g) => {
    g.box([0, 0.04, 0], [0.586, 0.059, 0.346], noce);
    g.box([0, 0.067, 0], [0.573, 0.015, 0.339], 0x611928);
    for (const e of lati) {
      g.box([e * 0.278, 0.123, 0], [0.033, 0.122, 0.322], cuoio);
      g.box([0, 0.12, e * 0.161], [0.59, 0.126, 0.029], cuoio);
      g.box([0, 0.18, e * 0.165], [0.595, 0.013, 0.028], oro);
      g.box([0, 0.02, e * 0.169], [0.595, 0.02, 0.022], ottone);
      for (const d of lati) {
        g.box([e * 0.269, 0.038, d * 0.145], [0.04, 0.074, 0.052], ottone);
        g.box([e * 0.213, 0.102, d * 0.17], [0.038, 0.168, 0.022], ottone);
        for (let i = 0; i < 4; i++)
          g.drum([e * 0.213, 0.049 + i * 0.035, d * 0.183], 0.006, 0.007, oro, asseZ, 7);
      }
      g.drum([e * 0.195, 0.186, -0.175], 0.016, 0.096, ottone, asseX);
      g.drum([e * 0.288, 0.135, 0], 0.031, 0.025, ottone, asseX, 8);
      anello(g, e * 0.307, 0.105, 0, 0.047, 0.008, oro, 12, 'x', 0.79);
    }
    g.box([0, 0.122, 0.18], [0.072, 0.081, 0.015], oro);
    g.drum([0, 0.121, 0.19], 0.012, 0.012, ferro, asseZ, 8);
    g.box([0, 0.106, 0.191], [0.011, 0.023, 0.01], ferro);
    for (let i = 0; i < 6; i++)
      g.box([-0.122, 0.083 + i * 0.009, -0.004], [0.208, 0.008, 0.234], i === 5 ? smalto : avorio, [
        0,
        0.025 * (i - 3),
        0,
      ]);
    g.box([-0.123, 0.135, -0.009], [0.028, 0.005, 0.239], oro, [0, 0.045, 0]);
  });
  parte(monete, (g) => {
    for (let j = 0; j < 6; j++) {
      const x = 0.048 + 0.08 * (j % 3),
        z = -0.052 + Math.floor(j / 3) * 0.098;
      const n = [7, 9, 8, 3, 6, 5][j];
      for (let i = 0; i < n; i++)
        g.drum(
          [x + 0.004 * Math.sin(i + j), 0.081 + i * 0.011, z],
          0.036,
          0.011,
          i % 2 ? oro : ottone,
          undefined,
          12,
        );
      g.drum([x, 0.073 + n * 0.011, z], 0.027, 0.006, 0xe9a23f, undefined, 12);
      g.box([x, 0.078 + n * 0.011, z], [0.007, 0.005, 0.034], oro);
    }
  });
  parte(coperchio, (g) => {
    g.box([0, 0.027, 0.173], [0.592, 0.052, 0.348], cuoio);
    g.box([0, 0.004, 0.173], [0.598, 0.009, 0.355], ottone);
    for (const e of lati) {
      g.box([e * 0.213, 0.027, 0.173], [0.04, 0.064, 0.355], oro);
      g.box([0, 0.052, 0.173 + e * 0.163], [0.591, 0.014, 0.024], ottone);
      g.box([e * 0.282, 0.052, 0.173], [0.024, 0.014, 0.286], ottone);
      for (const d of lati) g.drum([e * 0.213, 0.062, 0.173 + d * 0.125], 0.009, 0.006, avorio);
    }
    g.box([0, 0.009, 0.351], [0.053, 0.067, 0.012], ottone);
  });
  etichetta(coperchio, [0, 0.059, 0.173], 0.351, 0.197, targa('CARTE', 'DI LUCO', '#592e22'), [
    -PI / 2,
    0,
    0,
  ]);
  etichetta(coperchio, [0, -0.007, 0.173], 0.37, 0.261, targa('IL FIORINO', 'LEGATORIA   •   LUCO'), [
    PI / 2,
    0,
    0,
  ]);
  etichetta(root, [-0.125, 0.114, 0.182], 0.093, 0.043, targa('LUCO', '', '#513223'), [0, 0, 0], 128);
  let v = 0;
  return (c, d, dt, riduci) => {
    const meta = d < 2.1 ** 2 ? 1 : 0;
    v = riduci ? meta : v + (meta - v) * (1 - Math.exp(-6.5 * dt));
    coperchio.rotation.x = -1.535 * v;
    monete.visible = !c.diary.fiorini.registro.ritirato;
  };
}

function officina(root) {
  appoggio(root, 0.85, 0.415, 0.002);
  parte(root, (g) => {
    g.box([0, 0.025, 0], [0.565, 0.044, 0.401], noce);
    g.box([0, 0.079, 0], [0.54, 0.084, 0.39], scuro);
    g.box([0, 0.068, 0.201], [0.48, 0.063, 0.016], smalto);
    g.box([0, 0.082, 0.219], [0.234, 0.011, 0.028], oro);
    g.box([0, 0.12, 0], [0.572, 0.017, 0.401], ottone);
    g.box([0, 0.174, -0.028], [0.514, 0.092, 0.32], smalto);
    g.box([0, 0.238, -0.098], [0.498, 0.133, 0.18], smalto);
    g.box([0, 0.317, -0.098], [0.515, 0.02, 0.192], ottone);
    g.box([0, 0.325, -0.098], [0.481, 0.025, 0.169], scuro);
    g.box([0, 0.207, 0.084], [0.509, 0.066, 0.231], smalto, [0.39, 0, 0]);
    for (const e of lati) {
      g.box([e * 0.221, 0.371, -0.123], [0.026, 0.142, 0.029], ottone);
      g.drum([e * 0.25, 0.263, -0.093], 0.053, 0.038, ottone, asseX);
      g.drum([e * 0.269, 0.263, -0.093], 0.036, 0.018, scuro, asseX);
      g.box([e * 0.244, 0.227, 0.085], [0.012, 0.052, 0.255], ottone, [0.39, 0, 0]);
    }
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 3; j++) {
        const x = 0.05 * (i - 4),
          z = 0.026 + j * 0.065,
          y = 0.289 - j * 0.027;
        g.drum([x, y, z], 0.022, 0.04, ferro, [0.39, 0, 0], 10);
        g.drum(
          [x, y + 0.017, z + 0.008],
          0.018,
          0.01,
          i === 8 || (j === 0 && i === 1) ? 0xbd3722 : avorio,
          [0.39, 0, 0],
          10,
        );
      }
    g.box([0, 0.515, -0.115], [0.627, 0.214, 0.034], scuro);
    for (const e of lati) g.box([0, 0.515 + e * 0.11, -0.115], [0.635, 0.011, 0.044], oro);
    g.pipe([0.273, 0.264, -0.09], [0.3, 0.147, 0.045], 0.011, ottone, 8);
    g.drum([0.334, 0.147, 0.045], 0.021, 0.081, noce, asseX, 9);
    g.drum([-0.199, 0.352, -0.095], 0.05, 0.019, ottone);
    g.oval([-0.199, 0.37, -0.095], [0.043, 0.035, 0.043], oro);
    g.drum([-0.199, 0.408, -0.095], 0.011, 0.025, ferro);
  });
  etichetta(
    root,
    [0, 0.515, -0.095],
    0.62,
    0.21,
    targa('DISPENSA', 'ARMERIA   •   IL CAMBIO', '#183a36', '#fff0bd', '#ffca69'),
  );
}
export function esponi(root) {
  const punti = banchi.map((b) => {
    const nodo = snodo(root, b.x, b.y, b.z, b.nome);
    nodo.rotation.y = b.yaw;
    nodo.visible = false;
    return { b, nodo, aggiorna: b.id === 'cofanetto' ? legatoria(nodo) : officina(nodo) };
  });
  return (c, s, dt, riduci) => {
    for (const { b, nodo, aggiorna } of punti) {
      const d = (s.x - b.x) ** 2 + (s.z - b.z) ** 2;
      nodo.visible = !s.layer && !s.indoor && d < 32 ** 2;
      if (nodo.visible) aggiorna?.(c, d, dt, riduci);
    }
  };
}
