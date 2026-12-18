import profili from '../../assets/prese.json' with { type: 'json' };
import { MathUtils, Euler, Quaternion, Vector3 } from 'three';
// Taratura al banco in mm. Per ogni guanto, punto, orientamento YZX,
// estensione delle quattro dita, opposizione del pollice e flessione finale.
// Il braccio continua a essere risolto dal polso tramite l'IK della partita.
const { smoothstep } = MathUtils;
export function aggancio(tool, i, pos, riposo, lean, apri) {
  const p = profili[tool.key]?.[i];
  if (!p || lean > 0.99) return;
  const d = Math.hypot(pos[0] - riposo[0], pos[1] - riposo[1], pos[2] - riposo[2]);
  const peso =
    (1 - smoothstep(lean, 0.005, 0.49)) * (1 - smoothstep(d, 6, 82)) * (1 - smoothstep(apri, 0.5, 1));
  if (peso < 0.0001) return;
  // A presa salda qualche mm di prova dei leveraggi resta nelle dita.
  const t = peso * (1 - smoothstep(d, 3, 18)) * 0.86;
  for (let j = 0; j < 3; j++) pos[j] += (p[j] - riposo[j]) * peso - (pos[j] - riposo[j]) * t;
  // Le dita che circondano il supporto orizzontale devono liberarlo
  // verso il basso prima di muoversi a lato del telaio.
  const libera =
    i && Math.abs(p[0]) < 48 && lean < 0.002 ? smoothstep(d, 1.6, 25) * (1 - smoothstep(d, 36, 82)) : 0;
  if (libera) {
    if (p[3] < -0.86) pos[1] -= 76 * libera;
    else {
      pos[0] -= 39 * libera;
      pos[2] += 12 * libera;
    }
  }
  // Il polso apre un arco verso l'esterno prima di superare il bordo.
  if (lean < 0.002) {
    const apriMano = Math.sin(Math.PI * peso);
    if (i) {
      pos[0] -= 53 * apriMano * (1 - 0.84 * libera);
      pos[1] -= 26 * apriMano;
    } else {
      pos[0] += 14 * apriMano;
      pos[1] -= 9 * apriMano;
    }
  }
  return { p, peso, libera };
}

// Abbassare la scultura e i guanti come un solo pezzo prima di aprire
// le mani sul bordo. La direzione della discesa è verticale in camera.
export function riponi(tool, i, mano, base, vincolo, root, lean) {
  const p = profili[tool.key]?.[i];
  const su = smoothstep(lean, 0.546, 0.924);
  if (su >= 1) return vincolo;
  const appoggio = p || base;
  for (let j = 0; j < 3; j++)
    mano[j] = MathUtils.lerp(appoggio[j] + root.position.getComponent(j), mano[j], su);
  return p ? { p, peso: 1 - su } : vincolo;
}

// Durante il distacco il pollice si oppone all'indice. Il percorso esterno
// porta prima le dita oltre il cornicione, poi sopra la crosta.
const pinza = [
  -20.9, 27.6, 11.46, -0.448, -0.008, -1.137, -0.103, -0.119, -0.119, -0.037, -1.15, -0.59, -0.898, 0.279,
];
export function afferraBoccone(vs, mano, gesto) {
  const { tip, reach: t } = gesto,
    appoggio = vs.p;
  const p = pinza.map((a, i) => (i < 3 ? tip[i] + a : MathUtils.lerp(appoggio[i], a, t)));
  for (let j = 0; j < 3; j++) mano[j] = MathUtils.lerp(mano[j], p[j], t);
  mano[0] -= 91 * Math.sin(Math.PI * t);
  mano[1] += 27 * Math.sin(Math.PI * t);
  return { p, peso: 1 };
}

// Risoluzione del cambio di presa sul riferimento locale del pezzo mobile.
// Le due forme sono misurate isolatamente con scripts/officina/prese.mjs.
const impugna = {
  foto: [
    -50.02, 3, 20.37, -0.8332, -0.1361, -0.1864, 0.0682, 0.0158, -0.0484, -0.0478, -0.2474, 0.24, -0.16,
    0.26,
  ],
  yogurt: [
    -9.01, -1.5, 47.16, -0.6769, 0.48, 0.0027, 0.09, 0.3142, -0.0738, -0.13, -0.7794, -0.22, -0.6349,
    0.1419,
  ],
  sondaggio: [
    -18.23, -6.72, 21.19, -0.5922, 0.4251, 0.6834, -0.13, -0.13, 0.1098, 0.1012, -0.212, 0.1486, -0.1829,
    0.2965,
  ],
  filone: [
    -60.74, -2.4, -5.66, -1.5613, -0.0395, -0.5617, 0.2701, 0.1907, 0.1903, 0.2397, 0.8281, 0.0576, -0.0674,
    0.1126,
  ],
  uvetta: [
    -46.6, 7.57, 14, -0.2601, 0.23, -0.6277, 0.32, 0.32, 0.32, 0.1987, 0.2902, 0.15, -0.4238, 0.0704,
  ],
  cantucci: [
    -27.44, 9.64, 15.13, -0.5558, -0.1304, -0.5166, 0.18, 0.1653, 0.1455, 0.0819, -0.3462, 0.0548, -0.5624,
    0.0395,
  ],
};
const punto = new Vector3(),
  q0 = new Quaternion(),
  q1 = new Quaternion(),
  e = new Euler(),
  torsione = new Quaternion(),
  su = new Vector3(0, 1, 0);
export function secondaPresa(vs, mano, k, kit, reload, esame) {
  const scatola = k === 'uvetta',
    pane = k === 'filone',
    u = scatola || pane || reload ? reload : 1 - esame;
  const t = scatola
    ? smoothstep(u, 0.005, 0.096) - smoothstep(u, 0.905, 0.995)
    : pane
      ? smoothstep(u, 0.035, 0.234) - smoothstep(u, 0.812, 0.99)
      : smoothstep(u, 0.108, 0.285) - smoothstep(u, 0.792, 0.959);
  if (!t) return vs;
  const ancora = scatola ? kit.pack : pane ? kit.cell : kit.pieces[4];
  const prof = impugna[k],
    base = vs.p;
  const piega = scatola ? MathUtils.clamp((-ancora.rotation.z - 0.22) / 2.51, 0, 1) : 0;
  const extra = scatola && !ancora.visible;
  punto.fromArray(prof);
  q1.setFromEuler(e.set(prof[3], prof[4], prof[5], 'YZX'));
  if (scatola) {
    torsione.setFromAxisAngle(su, 0.72 + 1.38 * piega);
    punto.applyQuaternion(torsione);
    q1.premultiply(torsione);
  }
  const rot = extra ? torsione.setFromAxisAngle(punto.set(0, 0, 1), -0.22) : ancora.quaternion;
  if (extra) punto.fromArray(prof).applyAxisAngle(su, 0.72);
  punto.applyQuaternion(rot);
  if (extra) punto.add(new Vector3(-232, -498, -115));
  else punto.add(ancora.position);
  q1.premultiply(rot);
  q0.setFromEuler(e.set(base[3], base[4], base[5], 'YZX')).slerp(q1, t);
  e.setFromQuaternion(q0, 'YZX');
  const p = base.map((a, i) => MathUtils.lerp(a, prof[i], t));
  p[3] = e.x;
  p[4] = e.y;
  p[5] = e.z;
  for (let j = 0; j < 3; j++) mano[j] = MathUtils.lerp(mano[j], punto.getComponent(j), t);
  // La mano esce da sotto la traversa prima di salire sul cestello.
  // Stesso percorso inverso quando lascia il biscotto o il filone.
  if (!scatola) {
    const esci = smoothstep(t, 0, 0.143) - smoothstep(t, 0.158, 0.52);
    mano[1] -= (pane ? 129 : 124) * esci;
    mano[0] -= 131 * Math.sin(Math.PI * t) * smoothstep(t, 0.067, 0.31);
  } else mano[0] -= 45 * Math.sin(Math.PI * t);
  return { p, peso: 1 };
}

// Corpi trattenuti durante i gesti speciali. La rotazione trasforma anche
// l'orientamento della presa in modo che i polpastrelli seguano l'oggetto.
export function trattieni(k, id, v, mano, kit, r, i, raro) {
  let t = 1,
    pezzo,
    profilo;
  const base = profili[k][id],
    u = r || i;
  if (k === 'doppi') {
    pezzo = id ? kit.slide : kit.cell;
    profilo = base;
  } else if (id && (k === 'sondaggio' || k === 'foto' || k === 'yogurt')) {
    const foto = k === 'foto';
    if (!u || (!r && !raro && k === 'yogurt')) return v;
    pezzo = foto ? kit.cell : kit.pack;
    profilo = impugna[k];
    t = foto
      ? smoothstep(u, 0.018, 0.123) - smoothstep(u, 0.928, 0.995)
      : smoothstep(u, 0.012, 0.103) - smoothstep(u, 0.921, 0.994);
    if (!r && !foto) t = smoothstep(u, 0.013, 0.128) - smoothstep(u, 0.913, 0.991);
  } else return v;
  punto.fromArray(profilo);
  if (k === 'doppi') punto.sub(pezzo.userData.home);
  punto.applyQuaternion(pezzo.quaternion).add(pezzo.position);
  q1.setFromEuler(e.set(profilo[3], profilo[4], profilo[5], 'YZX')).premultiply(pezzo.quaternion);
  q0.setFromEuler(e.set(base[3], base[4], base[5], 'YZX')).slerp(q1, t);
  e.setFromQuaternion(q0, 'YZX');
  const p = base.map((a, i) => MathUtils.lerp(a, profilo[i], t));
  p[3] = e.x;
  p[4] = e.y;
  p[5] = e.z;
  for (let j = 0; j < 3; j++) mano[j] = MathUtils.lerp(base[j], punto.getComponent(j), t);
  mano[0] -= 91 * Math.sin(Math.PI * t);
  return { p, peso: 1 };
}
