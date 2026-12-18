import { lit } from '../sistemi/Scena.js';
import {
  appoggio,
  parte,
  lati,
  anello,
  etichetta,
  scritta,
  targa,
  snodo,
  profilo,
  PI,
  acciaio,
  ottone,
  ferro,
  legno,
  nero,
  avorio,
} from './Officina.js';
const { cos, sin } = Math,
  su = [-PI / 2, 0, 0];
const cacao = 0x542c20,
  fondente = 0x361e1a,
  biscotto = 0xb86a36;
function coltello(r) {
  // Un ricordo di vetrina, appoggiato sul proprio panno di camoscio.
  parte(r, (g) => {
    g.box([0, 0.02, 0], [0.511, 0.032, 0.257], 0xad7942, [0, 0.108, 0]);
    g.box([0.012, 0.039, 0], [0.537, 0.012, 0.245], 0xd39b55, [0, -0.025, 0]);
    for (let j = 0; j < 19; j++) g.box([-0.227 + 0.025 * j, 0.048, -0.102], [0.013, 0.003, 0.004], avorio);
    const sez = [
      [-0.219, 0.006],
      [-0.194, 0.034],
      [-0.076, 0.03],
      [-0.042, 0.018],
      [-0.003, 0.033],
      [0.018, 0.02],
    ];
    for (let j = 1; j < sez.length; j++) {
      const [a, q] = sez[j - 1],
        [b, h] = sez[j];
      for (let k = 0; k < 2; k++) {
        const Y = 0.061 + 0.011 * k;
        g.quad([a, Y, q], [b, Y, h], [b, Y, -h], [a, Y, -q], k ? 0x536775 : 0x273238);
      }
      for (const s of lati) g.beam([a, 0.064, s * q], [b, 0.064, s * h], 0.008, 0.021, 0x637d83);
    }
    for (const x of [-0.185, -0.117, -0.011]) {
      g.drum([x, 0.075, 0], 0.012, 0.007, acciaio, null, 9);
      g.drum([x, 0.079, 0], 0.0061, 0.0023, ferro, null, 6);
    }
    g.box([-0.127, 0.075, -0.017], [0.094, 0.007, 0.009], 0xa0b5b4);
    g.pipe([-0.198, 0.055, 0], [-0.231, 0.067, -0.034], 0.008, nero);
    anello(g, -0.227, 0.063, -0.058, 0.027, 0.006, nero, 9, 'y', 0.68);
    const a = [0.007, 0.062, -0.03],
      b = [0.021, 0.062, 0.036],
      c = [0.163, 0.062, 0.024],
      d = [0.226, 0.062, -0.024],
      u = [0.053, 0.077, -0.011];
    g.tri(a, b, u, 0xc1c9c5);
    g.tri(b, c, u, 0xf5fbff);
    g.tri(c, d, u, 0xc2d5d6);
    g.tri(d, a, u, 0x7b8c91);
    g.drum([0.036, 0.079, -0.016], 0.007, 0.009, 0x628aba);
  });
  etichetta(r, [0.108, 0.049, 0.084], 0.183, 0.041, targa('CHRIS REEVE', '', '#614529'), su, 256);
}
function scheda(r) {
  parte(r, (g) => {
    g.box([0, 0.033, 0], [0.426, 0.049, 0.223], fondente);
    g.box([0.037, 0.035, 0.119], [0.262, 0.019, 0.045], cacao);
    for (let i = 0; i < 24; i++)
      if (i !== 8) g.box([-0.087 + i * 0.0107, 0.046, 0.126], [0.008, 0.006, 0.029], ottone);
    g.box([-0.209, 0.055, 0.018], [0.018, 0.094, 0.279], 0x97756b);
    for (let j = 0; j < 3; j++) g.box([-0.219, 0.06, 0.073 - 0.055 * j], [0.013, 0.037, 0.042], fondente);
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 4; j++) {
        const x = -0.167 + i * 0.057,
          z = -0.078 + j * 0.052;
        g.box([x, 0.07, z], [0.054, 0.024, 0.049], cacao);
        g.box([x, 0.084, z], [0.046, 0.009, 0.042], 0x793d24);
      }
    for (const u of [-0.091, 0.101]) {
      g.drum([u, 0.087, 0], 0.088, 0.025, fondente, null, 17);
      g.drum([u, 0.101, 0], 0.082, 0.015, 0x854225, null, 17);
      anello(g, u, 0.114, 0, 0.078, 0.006, 0xc08045, 18, 'y');
      for (let i = 0; i < 11; i++) {
        const a = (2 * PI * i) / 11;
        g.oval(
          [u + 0.048 * sin(a), 0.115, 0.048 * cos(a)],
          [0.026, 0.013, 0.068],
          0x432119,
          [0, a + 0.444, 0],
          6,
        );
      }
      g.drum([u, 0.116, 0], 0.026, 0.021, biscotto, null, 10);
      g.drum([u, 0.128, 0], 0.021, 0.006, fondente, null, 9);
    }
    for (let j = -1; j < 2; j++)
      g.pipe([-0.101, 0.042 + j * 0.018, -0.119], [0.191, 0.042 + j * 0.018, -0.119], 0.009, 0xe7aa69);
    for (const x of [0.173, 0.217])
      g.box([x, 0.021, -0.144], [0.024, 0.025, 0.038], cacao, [0, x * 2.5, 0.233]);
  });
  etichetta(r, [0.011, 0.095, 0.088], 0.119, 0.036, targa('72% CACAO', '', '#391917', '#ffe0a5'), su, 256);
}
function custodia(r) {
  parte(r, (g) => {
    g.box([0, 0.036, 0], [0.29, 0.054, 0.394], nero);
    g.box([0, 0.037, 0.002], [0.282, 0.028, 0.391], 0x85817c);
    g.box([-0.138, 0.043, 0], [0.022, 0.049, 0.394], 0x161f24);
  });
  // Copertina illustrata ex novo con un profilo del borgo e una tavola vuota.
  etichetta(
    r,
    [0.003, 0.065, 0],
    0.273,
    0.382,
    (g, w, h) => {
      const bg = g.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#158d9b');
      bg.addColorStop(0.48, '#cce4b9');
      bg.addColorStop(0.49, '#ef6d27');
      bg.addColorStop(1, '#802824');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffe18a';
      g.beginPath();
      g.arc(w * 0.74, h * 0.44, w * 0.193, 0, 2 * PI);
      g.fill();
      for (let i = 0; i < 12; i++) {
        let x = i * 34,
          y = 209 + ((i * 317) % 63);
        g.fillStyle = '#17252b';
        g.fillRect(x, y, 34, 82);
        if (i === 7) g.fillRect(x, y - 54, 18, 58);
        g.fillStyle = '#fadf9d';
        g.fillRect(x + 6, y + 13, 6, 11);
      }
      g.save();
      g.translate(175, 305);
      g.rotate(-0.57);
      g.fillStyle = '#182328';
      g.fillRect(-255, -63, 589, 94);
      for (const i of [-1, 1]) {
        g.fillStyle = '#fde9b9';
        g.beginPath();
        g.arc(i * 107, 76, 35, 0, PI * 2);
        g.fill();
        g.fillStyle = '#152b32';
        g.beginPath();
        g.arc(i * 107, 76, 14, 0, PI * 2);
        g.fill();
      }
      g.fillStyle = '#ffc644';
      g.fillRect(-201, 24, 426, 9);
      for (let i = -180; i < 230; i += 31) g.fillRect(i, -46, 15, 26);
      g.restore();
      g.save();
      g.rotate(-0.095);
      scritta(g, 'Tony Hawk’s', 165, 85, 47, '#182629', 338, 'Arial');
      scritta(g, 'AMERICAN', 165, 139, 64, '#fff8df', 338);
      scritta(g, 'WASTELAND', 165, 199, 66, '#ffdf63', 338);
      g.restore();
      g.fillStyle = '#182629';
      g.fillRect(0, h - 53, w, 53);
      scritta(
        g,
        'COPERTINA DI LUCO     /     05',
        w * 0.5,
        h - 24,
        23,
        '#ebf4ea',
        w * 0.917,
        'Courier New',
      );
    },
    su,
  );
}
function pane(r) {
  parte(r, (g) => {
    g.box([0, 0.023, 0], [0.366, 0.019, 0.354], 0xe0c394, [0, 0.249, 0]);
    g.box([0.01, 0.031, -0.003], [0.334, 0.018, 0.379], 0xf4dfb1, [0, -0.132, 0]);
    g.oval([0, 0.096, 0], [0.331, 0.169, 0.312], 0xad5726, null, 16);
    g.oval([0, 0.118, 0], [0.324, 0.175, 0.31], 0xda8839, null, 16);
    for (const s of lati)
      for (const k of lati) {
        g.oval([0.062 * s, 0.162, 0.063 * k], [0.119, 0.078, 0.117], 0xc16a2a, null, 10);
      }
    for (let i = 0; i < 38; i++) {
      const t = i * 2.409,
        rad = 0.127 * (0.16 + 0.84 * (i / 38) ** 0.46),
        x = rad * sin(t),
        z = rad * cos(t),
        h = 0.204 - 0.052 * (rad / 0.129) ** 2;
      if (i % 3) g.oval([x, h, z], [0.024, 0.022, 0.018], i % 4 ? 0x5d321e : 0x824723, [0, t, 0]);
      else g.box([x, h + 0.011, z], [0.006, 0.008, 0.053], 0x667338, [x * 2.47, t, 0]);
    }
    for (let i = 0; i < 8; i++) {
      const x = 0.109 + i * 0.0081,
        z = 0.091 - 0.017 * i;
      g.oval([x, 0.057, z], [0.015, 0.012, 0.065], i % 2 ? 0x557339 : 0x7c8d48, [
        0,
        i % 2 ? 0.91 : -0.32,
        0,
      ]);
    }
  });
}
function idromiele(r) {
  parte(r, (g) => {
    // Bottiglia a testa in giù su un espositore di castagno.
    g.drum([0, 0.043, 0], 0.177, 0.079, 0x704127, null, 10, 0.152);
    g.drum([0, 0.085, 0], 0.143, 0.014, ottone, null, 13);
    for (const s of lati) {
      g.beam([s * 0.121, 0.071, 0.011], [s * 0.121, 0.361, 0], 0.037, 0.066, legno);
      g.pipe([s * 0.079, 0.311, 0], [s * 0.157, 0.311, 0], 0.019, ottone);
      g.drum([s * 0.121, 0.373, 0], 0.023, 0.031, ottone);
    }
    profilo(
      g,
      [
        [0.117, 0.032, 0.032],
        [0.139, 0.034, 0.034, 0, ottone],
        [0.213, 0.031, 0.031, 0, 0x88411a],
        [0.267, 0.088, 0.088, 0, 0xc67016],
        [0.475, 0.092, 0.092, 0, 0xd7891a],
        [0.498, 0.084, 0.084, 0, 0x623420],
        [0.5, 0.001, 0.001, 0, 0x974515],
      ],
      16,
    );
    g.drum([0, 0.363, 0], 0.093, 0.141, 0xf3c365, null, 16);
    g.drum([0, 0.126, 0], 0.038, 0.046, 0x952918);
    g.pipe([-0.059, 0.275, 0.067], [-0.061, 0.465, 0.069], 0.005, 0xffeab0, 5);
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3;
      g.drum([0.091 * sin(a), 0.051, 0.091 * cos(a)], 0.015, 0.089, ottone, null, 6);
    }
  });
  etichetta(
    r,
    [0, 0.369, 0.094],
    0.156,
    0.148,
    (g, w, h) => {
      g.fillStyle = '#fff0b3';
      g.fillRect(0, 0, w, h);
      scritta(g, 'IDROMIELE', w / 2, 73, 65, '#562d1d', w * 0.92);
      for (let i = 0; i < 2; i++) {
        g.fillStyle = '#f1b839';
        g.beginPath();
        g.ellipse(w * 0.5 - 45 + i * 90, 175, 50, 41, 0, 0, 2 * PI);
        g.fill();
      }
      g.fillStyle = '#462316';
      g.beginPath();
      g.ellipse(w * 0.5, 199, 33, 61, 0, 0, 2 * PI);
      g.fill();
      for (let j = 0; j < 3; j++) {
        g.fillStyle = '#ffc13a';
        g.fillRect(157, 171 + j * 22, 70, 9);
      }
      scritta(g, 'AL CONTRARIO', w / 2, h - 53, 42, '#8c351a', w * 0.88, 'Courier New');
    },
    [0, 0, PI],
  );
}
const esemplari = { coltello, scheda, custodia, pane, idromiele };
export function esponi(root, id) {
  const record = esemplari[id],
    miele = id === 'idromiele';
  appoggio(root, miele ? 0.565 : 0.734, 0.612, 0.016);
  record(root);
  // Riflesso ambrato sulle cose da raccogliere, senza luce aggiunta o indicatore a schermo.
  const stella = snodo(root, 0, miele ? 0.61 : id === 'pane' ? 0.294 : 0.211, 0);
  parte(
    stella,
    (g) => {
      g.oval([0, 0, 0], [0.027, 0.118, 0.027], 0xffdf8b, null, 5);
      g.oval([0, 0, 0], [0.101, 0.021, 0.021], 0xfff7d9, null, 5);
      g.oval([0, 0, 0], [0.021, 0.021, 0.101], 0xfff7d9, null, 5);
    },
    lit,
  );
  return (t, p, o, riduci) => {
    stella.scale.setScalar(riduci ? 0.63 : 0.54 + 0.54 * sin(t * 2.14 + o.fase) ** 8);
    stella.rotation.y = riduci ? 0 : t * 0.744;
  };
}
export const teche = Object.fromEntries(Object.keys(esemplari).map((k) => [k, (r) => esponi(r, k)]));
