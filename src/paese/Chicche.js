import {
  appoggio,
  parte,
  lati,
  etichetta,
  scritta,
  targa,
  snodo,
  anello,
  PI,
  asseX,
  asseZ,
  acciaio,
  ottone,
  ferro,
  legno,
  nero,
  avorio,
} from './Officina.js';
const { sin, cos, max } = Math;
const bosco = 0x234c44,
  noce = 0x4a2c20,
  rosso = 0xb5321f,
  foglio = 0xffefca;
const su = [-PI / 2, 0, 0];

function dogana(root) {
  appoggio(root, 2.63, 2.02);
  parte(root, (g) => {
    g.box([0, -0.029, 0], [1.49, 0.281, 1.061], noce);
    g.box([0, 2.273, 0], [1.69, 0.145, 1.298], bosco);
    g.box([0, 2.372, 0], [1.754, 0.083, 1.37], 0x683a2d);
    g.box([0, 2.419, 0], [1.689, 0.025, 1.317], 0xc77f51);
    g.box([0, 1.168, -0.483], [1.391, 2.26, 0.063], 0x835234);
    for (const s of lati) {
      g.box([0.667 * s, 1.139, 0.006], [0.083, 2.28, 1.024], 0x906138);
      g.box([0.648 * s, 1.183, 0.501], [0.145, 2.21, 0.134], bosco);
      for (let i = 0; i < 8; i++) {
        g.box([0.65 * s, 0.195 + 0.257 * i, 0.571], [0.144, 0.111, 0.017], foglio, [0, 0, s * 0.262]);
        g.box([0.713 * s, 0.114 + i * 0.263, -0.006], [0.016, 0.018, 1.038], noce);
      }
      g.box([s * 0.808, 2.176, 0], [0.064, 0.142, 1.258], noce);
    }
    for (let j = 0; j < 18; j++)
      g.box([j * 0.076 - 0.64, 0.496, 0.448], [0.074, 0.916, 0.067], j % 2 ? 0x9d6a41 : 0x986438);
    for (let j = 0; j < 2; j++) g.box([0, 0.126 + j * 0.696, 0.497], [1.296, 0.083, 0.045], noce);
    g.box([0, 0.96, 0.416], [1.533, 0.082, 0.52], legno);
    g.box([0, 0.947, 0.677], [1.548, 0.036, 0.023], ottone);
    g.box([0, 2.043, 0.51], [1.567, 0.364, 0.17], bosco);
    g.box([0, 1.046, 0.328], [0.503, 0.096, 0.289], noce);
    g.box([0, 1.104, 0.328], [0.471, 0.036, 0.289], avorio);
    g.box([0, 1.113, 0.328], [0.447, 0.011, 0.293], 0x89291a);
    for (let i = 0; i < 4; i++) g.drum([0.425, 0.999 + i * 0.014, 0.531], 0.049, 0.018, ottone, null, 12);
    g.drum([-0.449, 1.025, 0.416], 0.095, 0.056, nero);
    g.oval([-0.449, 1.078, 0.416], [0.148, 0.115, 0.148], ottone);
    g.drum([-0.449, 1.153, 0.416], 0.018, 0.032, nero);
    g.box([0, 1.522, -0.435], [0.617, 0.679, 0.039], foglio);
    for (let j = 0; j < 7; j++)
      g.box([0, 1.762 - j * 0.076, -0.407], [0.464 - 0.167 * (j % 2), 0.024, 0.016], legno);
  });
  etichetta(
    root,
    [0, 2.047, 0.597],
    1.491,
    0.332,
    targa('DOGANA', 'COMUNE DI LUCO', '#18473f'),
    [0, 0, 0],
    512,
  );
  etichetta(
    root,
    [0, 1.196, 0.557],
    0.53,
    0.287,
    targa('UN FIORINO', 'PASSAGGIO SINGOLO', '#fff0b9', '#501d15', '#954c28'),
    [-0.252, 0, 0],
  );
  etichetta(
    root,
    [0, 0.538, 0.512],
    0.785,
    0.283,
    targa('Non ci resta che', 'P I A N G E R E', '#763c29', '#fbe5bb'),
  );
}
function cartello(root) {
  appoggio(root, 0.569, 0.474);
  parte(root, (g) => {
    g.box([0, 0.859, 0], [0.126, 1.69, 0.103], legno);
    g.box([0.016, 1.431, 0], [1.294, 0.618, 0.078], noce, [0, 0, -0.064]);
    g.box([0.016, 1.431, 0.044], [1.219, 0.535, 0.021], 0xe4b841, [0, 0, -0.064]);
    for (const y of [0.19, 0.21, 0.785, 0.807]) g.box([0, y, 0.008], [0.144, 0.017, 0.121], 0x928472);
    for (let i = 0; i < 7; i++) g.box([0, 0.96 + i * 0.063, -0.056], [0.107, 0.032, 0.02], 0xb68a56);
    for (const s of lati) g.box([s * 0.51, 1.438, 0.063], [0.031, 0.319, 0.017], nero);
  });
  etichetta(
    root,
    [0.016, 1.431, 0.057],
    1.195,
    0.537,
    (g, w, h) => {
      g.fillStyle = '#ebbd43';
      g.fillRect(0, 0, w, h);
      for (const y of [6, h - 23])
        for (let i = -1; i < 22; i++) {
          g.fillStyle = '#2b2722';
          g.beginPath();
          const x = i * 31;
          g.moveTo(x, y);
          g.lineTo(x + 15, y);
          g.lineTo(x + 29, y + 17);
          g.lineTo(x + 14, y + 17);
          g.fill();
        }
      scritta(g, 'POTEVA RIMANERE', w * 0.5, h * 0.35, h * 0.238, '#241f1d', w * 0.78);
      scritta(g, 'OFFESO', w * 0.5, h * 0.677, h * 0.391, '#241f1d', w * 0.77);
    },
    [0, 0, -0.064],
    512,
  );
}
function citofono(root) {
  const m = 0x7b7262;
  appoggio(root, 0.883, 0.743);
  parte(root, (g) => {
    g.box([0, 0.061, 0], [0.494, 0.241, 0.409], m);
    g.box([0, 0.77, 0], [0.399, 1.54, 0.326], m);
    for (let i = 0; i < 11; i++) {
      const x = i % 2 ? 0.05 : -0.08;
      g.box([x - 0.102, 0.091 + i * 0.126, 0], [0.202 + 2 * x, 0.117, 0.345], i % 3 ? 0xae6041 : 0xc17c4f);
      g.box([x + 0.1, 0.091 + i * 0.126, 0], [0.194 - 2 * x, 0.117, 0.347], 0x985237);
    }
    g.box([0, 1.524, 0], [0.461, 0.088, 0.409], 0xd1b799);
    g.box([0, 1.589, 0], [0.431, 0.081, 0.374], 0xab8d6f);
    g.box([0, 1.257, 0.184], [0.304, 0.464, 0.067], nero);
    g.box([0, 1.256, 0.214], [0.283, 0.447, 0.037], ottone);
    for (let i = 0; i < 8; i++) g.box([0, 1.338 + 0.015 * i, 0.235], [0.19, 0.0061, 0.009], ferro);
    for (const s of lati)
      for (const k of lati) g.drum([0.119 * s, 1.258 + 0.205 * k, 0.235], 0.009, 0.009, ferro, asseZ, 6);
    g.drum([0, 1.119, 0.238], 0.052, 0.031, ferro, asseZ, 15);
    g.box([0, 0.855, 0.177], [0.237, 0.145, 0.036], avorio);
  });
  const bottone = snodo(root, 0, 1.119, 0.252);
  parte(bottone, (g) => g.drum([0, 0, 0], 0.039, 0.026, 0xe74c21, asseZ, 14));
  etichetta(root, [0, 1.266, 0.236], 0.239, 0.076, targa('SAPEVATELO', '', '#fff6db', '#302517'));
  etichetta(root, [0, 0.855, 0.198], 0.224, 0.127, targa('17 B', '', '#f4e9c4', '#2b4055'), [0, 0, 0], 192);
  return (t, p, o) => {
    bottone.position.z = 0.258 - (o.contatore && t - o.istante < 0.17 ? 0.014 : 0);
  };
}
function piano(root) {
  const polish = 0x39251e,
    pietra = 0xe0cdaa;
  appoggio(root, 2.487, 1.602);
  parte(root, (g) => {
    g.box([0, 0.637, -0.103], [1.438, 1.237, 0.429], polish);
    g.box([0, 0.417, 0.124], [1.205, 0.587, 0.039], legno);
    g.box([0, 0.418, 0.145], [1.017, 0.456, 0.04], noce);
    g.box([0, 0.713, 0.164], [1.467, 0.124, 0.417], polish);
    for (const s of lati) {
      g.box([0.708 * s, 0.667, -0.101], [0.071, 1.293, 0.497], noce);
      g.box([0.675 * s, 0.046, 0.043], [0.162, 0.085, 0.659], polish);
      g.drum([0.676 * s, 0.449, 0.287], 0.046, 0.637, legno, null, 10, 0.061);
      for (const y of [0.128, 0.211, 0.607, 0.656]) g.drum([0.676 * s, y, 0.287], 0.063, 0.023, ottone);
      g.box([s * 0.691, 0.826, 0.198], [0.09, 0.208, 0.344], noce);
    }
    g.box([0, 1.303, -0.069], [1.557, 0.083, 0.605], noce);
    g.box([0, 1.056, 0.122], [1.332, 0.331, 0.047], legno);
    g.box([0, 1.051, 0.149], [1.263, 0.297, 0.039], polish);
    g.box([0, 0.888, 0.161], [1.391, 0.044, 0.119], ottone);
    for (let i = 0; i < 3; i++)
      g.box([0.082 * (i - 1), 0.089, 0.217], [0.047, 0.025, 0.191], ottone, [0.229, 0, 0]);
    for (let i = 0; i < 49; i++) {
      const x = (i - 24) * 0.0264;
      if (i !== 24) g.box([x, 0.8, 0.261], [0.0252, 0.038, 0.214], i % 6 === 0 ? pietra : avorio);
      if (![2, 6].includes(i % 7)) g.box([x + 0.013, 0.834, 0.224], [0.015, 0.045, 0.13], nero);
    }
    anello(g, 0.001, 1.067, 0.182, 0.105, 0.007, ottone, 16, 'z', 0.74);
  });
  const tasto = snodo(root, 0, 0.801, 0.163);
  parte(tasto, (g) => g.box([0, 0, 0.101], [0.025, 0.038, 0.212], 0xf9b536));
  etichetta(root, [0, 1.079, 0.189], 0.566, 0.17, targa('LA LOCURA', '', '#241715', '#fcc376'));
  return (t, p, o) => (tasto.rotation.x = o.contatore ? max(0, 1 - (t - o.istante) / 0.46) * 0.146 : 0);
}

function gamba(root) {
  appoggio(root, 0.66, 0.58);
  parte(root, (g) => {
    g.drum([0, 0.047, 0], 0.226, 0.088, noce, null, 12);
    g.drum([0, 0.097, 0], 0.192, 0.018, ottone, null, 12);
    g.drum([0, 0.335, 0], 0.064, 0.459, legno, null, 11, 0.104);
    for (let j = 0; j < 6; j++) g.drum([0, 0.179 + 0.062 * j, 0], 0.077 + j * 0.006, 0.019, 0x643820);
    g.drum([0, 0.661, 0], 0.121, 0.246, 0xba7b4d, null, 11, 0.172);
    g.drum([0, 0.787, 0], 0.177, 0.022, noce, null, 11);
    for (let i = 0; i < 9; i++) {
      const a = (i * PI * 2) / 9,
        x = sin(a),
        z = cos(a);
      g.beam([x * 0.156, 0.782, z * 0.156], [x * 0.177, 0.979, z * 0.177], 0.061, 0.059, legno);
    }
    for (const y of [0.83, 0.931]) anello(g, 0, y, 0, 0.189, 0.018, ferro, 12, 'y');
    anello(g, 0, 0.674, 0, 0.154, 0.009, ottone, 12, 'y');
    g.pipe([0, 0.671, 0.151], [0.076, 0.586, 0.208], 0.006, ottone, 5);
  });
  etichetta(
    root,
    [0.078, 0.507, 0.21],
    0.385,
    0.174,
    targa('IL MIO', 'FALEGNAME', '#f9ebc9', '#573d28', '#753319'),
    [-0.1, 0, -0.106],
  );
}
function sedia(root) {
  const pelle = 0x7b3427;
  appoggio(root, 1.1, 0.944);
  parte(root, (g) => {
    g.drum([0, 0.227, 0], 0.062, 0.391, ottone);
    for (let i = 0; i < 5; i++) {
      const a = PI * 0.4 * i,
        x = 0.267 * sin(a),
        z = 0.267 * cos(a);
      g.beam([0, 0.14, 0], [x, 0.076, z], 0.053, 0.049, noce);
      g.oval([x, 0.051, z], [0.074, 0.101, 0.084], nero);
    }
    g.box([0, 0.427, 0], [0.59, 0.105, 0.574], noce);
    g.oval([0, 0.491, 0], [0.692, 0.172, 0.642], pelle, null, 12);
    g.box([0, 0.837, -0.263], [0.604, 0.793, 0.109], noce, [-0.113, 0, 0]);
    g.oval([0, 0.861, -0.21], [0.717, 0.931, 0.257], pelle, [-0.163, 0, 0], 14);
    for (const s of lati) {
      for (const z of [-0.119, 0.159]) g.drum([s * 0.327, 0.594, z], 0.029, 0.295, ottone);
      g.box([s * 0.322, 0.742, 0.029], [0.085, 0.075, 0.541], legno);
      g.oval([s * 0.322, 0.781, 0.036], [0.101, 0.079, 0.503], pelle);
      for (let i = 0; i < 11; i++)
        g.drum([s * 0.313, 0.571 + i * 0.06, -0.156 - i * 0.006], 0.012, 0.006, ottone, asseZ, 6);
    }
    for (let j = 0; j < 3; j++)
      for (let i = -1; i <= 1; i++)
        g.oval(
          [i * 0.131, 0.67 + j * 0.128, -0.043 - j * 0.022 - i * i * 0.013],
          [0.027, 0.027, 0.027],
          0xb4693b,
        );
  });
  etichetta(
    root,
    [0, 1.111, -0.111],
    0.465,
    0.137,
    targa('LA SEDIA', 'DEL DIRETTORE', '#361c1b', '#f9ca78', '#ffefd6'),
    [-0.249, 0, 0],
  );
}
function skate(root) {
  appoggio(root, 1.17, 0.852);
  parte(root, (g) => {
    // Cassette della frutta e rampe in miniatura.
    for (const k of [-1, 1])
      for (let j = 0; j < 2; j++)
        g.box([0.307 * k, 0.175 + j * 0.328, -0.124], [0.041, 0.341, 0.383], legno);
    for (let i = 0; i < 6; i++) {
      for (const s of lati)
        g.box(
          [0, 0.064 + i * 0.106, -0.134 + s * 0.176],
          [0.636, 0.089, 0.031],
          i % 2 ? 0xbb8b5a : 0xca9863,
        );
    }
    for (let j = 0; j < 3; j++) g.box([0, 0.658, -0.245 + j * 0.14], [0.637, 0.019, 0.115], legno);
    g.box([-0.214, 0.749, -0.155], [0.051, 0.164, 0.039], ferro);
    g.box([-0.144, 0.948, -0.139], [0.724, 0.272, 0.04], bosco);
  });
  const tavola = snodo(root, 0.094, 0.52, 0.151);
  tavola.rotation.set(-0.217, 0, -0.391);
  parte(tavola, (g) => {
    g.box([0, 0, 0], [0.267, 0.819, 0.032], 0xe7a251);
    for (const s of lati) {
      g.oval([0, s * 0.404, -0.016], [0.27, 0.258, 0.041], 0xe87028, [-s * 0.215, 0, 0], 12);
      g.box([0, s * 0.311, 0.035], [0.101, 0.09, 0.052], ferro);
      g.pipe([-0.145, 0.324 * s, 0.081], [0.145, 0.324 * s, 0.081], 0.019, acciaio);
      for (const k of lati) {
        g.drum([k * 0.123, 0.324 * s, 0.081], 0.043, 0.042, 0xffd575, asseX, 11);
        g.drum([k * 0.147, 0.324 * s, 0.081], 0.016, 0.017, ferro, asseX, 8);
      }
    }
  });
  etichetta(
    tavola,
    [0, 0, 0.017],
    0.262,
    0.806,
    (g, w, h) => {
      g.fillStyle = '#185253';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffa949';
      g.beginPath();
      g.arc(w * 0.5, h * 0.44, w * 0.39, 0, PI * 2);
      g.fill();
      for (let j = 0; j < 7; j++) {
        g.fillStyle = j % 2 ? '#11333a' : '#e5532a';
        g.fillRect(0, h * 0.439 + j * 13, w, 7 + j * 0.85);
      }
      for (let i = 0; i < 5; i++) {
        const x = w * (i * 0.221 + 0.063);
        g.fillStyle = '#102a34';
        g.beginPath();
        g.ellipse(x, h * 0.574, 12, 64 + i * 10, 0, 0, PI * 2);
        g.fill();
      }
      scritta(g, 'LUCO', w * 0.5, h * 0.684, w * 0.267, '#ffdfa3', w * 0.9);
      scritta(g, 'R O L L   C L U B', w * 0.5, h * 0.766, 21, '#e55429', w * 0.91);
    },
    [0, 0, 0],
    256,
  );
  etichetta(
    root,
    [-0.144, 0.948, -0.116],
    0.701,
    0.243,
    targa('SALUTA ANDONIO', 'LUCO ROLL CLUB', '#114c51', '#fff0c9', '#ffb640'),
  );
}

function cartolina(root) {
  parte(root, (g) => {
    g.box([0, 0, 0], [0.579, 0.406, 0.072], noce, [0, 0, 0.034]);
    g.box([0, 0, 0.036], [0.524, 0.361, 0.019], foglio, [0, 0, 0.034]);
    g.box([0, 0, -0.092], [0.213, 0.094, 0.137], noce);
  });
  etichetta(
    root,
    [0, 0, 0.047],
    0.494,
    0.339,
    (g, w, h) => {
      g.fillStyle = '#f3dba5';
      g.fillRect(0, 0, w, h);
      const cielo = g.createLinearGradient(0, 0, 0, h * 0.655);
      cielo.addColorStop(0, '#58928e');
      cielo.addColorStop(1, '#efb26b');
      g.fillStyle = cielo;
      g.fillRect(0, 0, w, h * 0.788);
      g.fillStyle = '#f6c971';
      g.beginPath();
      g.arc(288, 74, 45, 0, 2 * PI);
      g.fill();
      for (let i = 0; i < 4; i++) {
        g.fillStyle = ['#bf8554', '#a85a32', '#655830', '#2e4b3b'][i];
        g.beginPath();
        g.moveTo(0, h * 0.772);
        for (let x = 0; x <= w + 2; x += 2)
          g.lineTo(x, 87 + 31 * i + (18 - 1.1 * i) * sin(0.022 * x + 3 * i));
        g.lineTo(w, h * 0.772);
        g.fill();
      }
      for (let j = 0; j < 3; j++) {
        g.fillStyle = '#122e27';
        g.beginPath();
        g.ellipse(210 + j * 22, 111 - j * 14, 8, 42 + j * 7, 0, 0, PI * 2);
        g.fill();
      }
      for (let j = 0; j < 4; j++) {
        g.fillStyle = '#f0c488';
        g.fillRect(62 + j * 22, 138 - j * 8, 30, 26);
        g.fillStyle = '#a54e2b';
        g.fillRect(57 + j * 22, 136 - j * 8, 39, 6);
        g.fillStyle = '#502a24';
        g.fillRect(66 + j * 22, 145 - j * 8, 6, 11);
      }
      scritta(g, 'Maledetti toscani', w * 0.5, h * 0.899, h * 0.175, '#712e20', w * 0.95, 'Georgia', 700);
      scritta(g, 'SALUTI DA LUCO', 99, 24, 18, '#fff2c7', 186, 'Courier New');
      g.strokeStyle = '#9d572d';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(338, 52, 32, 0, PI * 2);
      g.stroke();
      scritta(g, 'FI', 338, 52, 24, '#934725', 47);
      for (let i = 0; i < 700; i++) {
        g.fillStyle = i % 2 ? '#ffed9b47' : '#40281447';
        g.fillRect((i * 271) % w, Math.floor(1000 * sin(i * 4) + 1300) % h, 1.72, 1.38);
      }
    },
    [0, 0, 0.034],
  );
}
function brochure(root) {
  const b = snodo(root, 0, 0.166, 0.017);
  b.rotation.x = -0.179;
  parte(b, (g) => {
    g.box([0, 0, 0], [0.252, 0.336, 0.018], foglio);
    g.box([0, 0.002, -0.056], [0.242, 0.334, 0.019], 0xd6caae, [0.333, 0, 0]);
  });
  etichetta(b, [0, 0, 0.011], 0.246, 0.329, (g, w, h) => {
    g.fillStyle = '#f1ead8';
    g.fillRect(0, 0, w, h);
    scritta(g, 'QUADERNI DI BOTTEGA   04', w / 2, 37, 23, '#a7462f', w * 0.89, 'Courier New');
    scritta(g, 'Flowpay', w / 2, 123, 85, '#183538', w * 0.89, 'Georgia');
    for (let j = 0; j < 12; j++) {
      g.strokeStyle = j % 3 === 0 ? '#e08241' : '#234342';
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(0, 193 + j * 13);
      g.bezierCurveTo(116, 138 + j * 16, 222, 338 + j * 13, w, 215 + j * 14);
      g.stroke();
    }
    scritta(g, 'Conti, botteghe e paese', w / 2, h - 98, 26, '#183538', w * 0.88);
    scritta(g, 'OMAGGIO NON SPONSORIZZATO', w / 2, h - 44, 20, '#81321f', w * 0.914, 'Courier New');
  });
}
function citazione(root) {
  parte(root, (g) => {
    g.box([0, 0, -0.079], [0.18, 0.098, 0.18], noce);
    g.box([0, 0, 0.015], [0.543, 0.466, 0.052], legno);
    g.box([0, 0, 0.047], [0.511, 0.421, 0.021], nero);
  });
  etichetta(root, [0, 0, 0.06], 0.479, 0.393, (g, w, h) => {
    g.fillStyle = '#f6dcc0';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#3c2b43';
    g.fillRect(0, 0, w, h * 0.239);
    for (let i = 0; i < 14; i++) {
      g.fillStyle = i % 2 ? '#f6dcc0' : '#b84733';
      g.fillRect(15 + i * 26, 15, 13, 17);
    }
    scritta(g, 'NOMI DA CRUCIVERBA', w / 2, 53, 21, '#f6dcc0', w * 0.91, 'Courier New');
    scritta(g, '3 + 5', w / 2, 116, 49, '#b3442c', w * 0.89);
    scritta(g, 'Asa Akira', w / 2, 184, 66, '#372a3b', w * 0.896, 'Georgia');
    scritta(g, 'ORIZZONTALE    17', w / 2, 267, 24, '#714127', w * 0.86, 'Courier New');
    g.strokeStyle = '#9c6d5a';
    g.lineWidth = 2;
    for (let i = 0; i < 8; i++) g.strokeRect(84 + i * 27, 213, 24, 24);
  });
}
export const chicche = {
  cartello,
  citofono,
  piano,
  skate,
  dogana,
  gamba,
  sedia,
  cartolina,
  brochure,
  citazione,
};
