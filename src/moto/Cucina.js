import { arti, onda } from './Arti.js';
import { windowed } from './Archivio.js';

const { PI, max, min, sin, cos } = Math;
function avvicina(p, v, x, y, z) {
  p[0] += v * (x - p[0]);
  p[1] += v * (y - p[1]);
  p[2] += v * (z - p[2]);
}
// La mano libera raggiunge il punto di contatto in coordinate del rig.
// m è il tempo in secondi dal colpo e t/r sono fasi normalizzate.
export function cucina(s, kit, tool, params, fx, P, A, h, t, m, r, raro, cue) {
  const k = tool.key,
    numero = s.shots || 0;
  arti(kit, k, m, r, t, raro, numero);
  if (!h && !r && m > 1.26) return;
  const L = params.left,
    R = params.right,
    { cell: c, slide: b } = kit;
  const si = raro ? 1 : 0;
  const i = onda(t, 0.194, 0.749),
    j = si * onda(t, 0.457, 0.787);
  const sali = windowed(r, 0.063, 0.275, 0.693, 0.947),
    u = sin(PI * r);
  const f = onda(m, 0, 0.418),
    a = onda(m, 0, 0.199),
    d = onda(m, 0.18, 0.581);
  const mira = 1 - (s.ads || 0);
  const mano = (v, x, y, z, apri = 0.61) => {
    if (!v) return;
    avvicina(L, v, x, y, z);
    params.open = max(params.open, v * apri);
  };
  const prendi = (v, parte, x, y, z, apertura) =>
    mano(v, parte.position.x + x, parte.position.y + y, parte.position.z + z, apertura);
  const briciole = (p, z, dimensione = 1, durata = 1) => fx.crumbs(p, z, dimensione, durata);
  const rari = (p, quando, dimensione, durata = 1) => {
    if (raro) briciole(p, (t - quando) * 3.1, dimensione, durata);
  };
  const fumo = (p, forza, vel = 1.37) => fx.steam(p, (s.time || 0) * vel, forza);
  const suono = (nome, fase, nota = 1, peso = 0.56) => cue(nome, peso, nota, 0, fase);
  switch (k) {
    case 'pistacchio': {
      const leva = onda(t, 0.241, 0.432) + onda(t, 0.45, 0.625) + si * onda(t, 0.617, 0.78);
      A.z += 0.38 * h - 0.161 * leva + 0.33 * u;
      A.x += 0.085 * leva - 0.13 * j;
      mano(h, -78 + 18 * leva, 14 - 24 * leva, -83, 0.45);
      params.lRot += 0.612 * h;
      prendi(sali, c, -54, -8, -12, 0.29);
      R[0] += 18 * leva;
      P.z -= 18 * a;
      rari([5, 3, -161], 0.617, 1.1);
      suono('tap', 0.327, 1.25);
      suono('tap', 0.514, 1.32);
      if (raro) suono('flick', 0.688, 1.13);
      break;
    }
    case 'spicchi':
      A.y -= 0.36 * h;
      A.z += 0.19 * i - 0.21 * u;
      mano(h, -79 + 18 * sin(t * 22), -19 + 34 * cos(14 * t), -12, 0.54);
      prendi(sali, c, -79, -14, 0);
      A.x -= 0.21 * j;
      P.y -= 35 * j;
      P.z += 21 * f;
      rari([0, -24, 27], 0.547, 1.57, 0.41);
      suono('flick', 0.39, 1.06);
      if (raro) suono('seed', 0.61, 0.87);
      break;
    case 'cannolo':
      mano(h, -24, 49 - 16 * i, -6);
      params.lRot += 0.641 * h;
      A.z += 0.36 * i + 0.14 * u;
      P.x -= 31 * h;
      P.y += 21 * j;
      prendi(sali, c, -32, 16, -34);
      briciole([0, -24, -218], m * 3.16, 1.18);
      rari([0, -41, 7], 0.442, 1.42, 0.68);
      suono('seed', 0.379, 0.76, 0.42);
      break;
    case 'doppi':
      A.y -= 0.52 * h;
      P.z -= 84 * h;
      P.x -= 51 * h;
      R[0] -= 46 * i + 15 * j;
      L[0] += 46 * i + 15 * j;
      R[1] += 24 * u + 8 * a;
      L[1] += 24 * u + 8 * onda(m, 0.045, 0.331);
      A.z += 0.19 * sin(t * 23) * i + 0.19 * u;
      A.x += 0.25 * j;
      P.y += 41 * j;
      rari([0, -2, -108], 0.446, 1.68);
      suono('tap', 0.457, 0.89);
      break;
    case 'pastina':
      mano(h, -74 + 12 * sin(t * 36), 12 + 19 * i, -89 - 31 * i, 0.58);
      prendi(sali, c, -52, -16, 2, 0.21);
      A.y += 0.239 * h;
      A.z += 0.31 * i;
      L[1] += 12 * h * sin(t * 36);
      A.x += a * 0.036 * mira;
      rari([-26, 63, -118], 0.339, 1.28);
      suono('paper', 0.32, 1.38);
      suono('seed', 0.472, 1.69);
      break;
    case 'spuma':
      A.z += 0.471 * i + 0.246 * h * sin(t * 24) - 0.29 * u;
      A.x += 0.25 * j;
      P.x += 21 * f;
      prendi(max(h, sali), b, -38, 17, 0);
      briciole([0, -43, -334], m * 2.61, 1.28);
      rari([-16, -34, -279], 0.417, 1.87, 0.42);
      suono('seed', 0.29, 1.63);
      if (raro) suono('cork', 0.477, 1.22);
      break;
    case 'popcorn':
      mano(h, -56, -72 + 25 * i, -245, 0.37);
      prendi(sali, c, -65, -7, 15);
      A.z -= 0.17 * i;
      A.y += 0.26 * h;
      A.x += 0.13 * j + 0.05 * a * mira;
      P.z -= 23 * j;
      briciole([-38, 35, -183], m * 2.56, 1.22);
      rari([-24, 94, -108], 0.404, 1.58, 0.84);
      suono('tap', 0.297, 0.92);
      if (raro) {
        suono('cork', 0.46, 1.45);
        suono('cork', 0.525, 1.7);
      }
      break;
    case 'rigatoni':
      mano(h, -71, -36 + 19 * sin(t * 11), -118 - 146 * i, 0.68);
      A.y += 0.19 * h;
      A.z += 0.3 * u;
      prendi(sali, c, -57, -21, 25, 0.23);
      P.z += 109 * j;
      A.x += 0.24 * j;
      R[2] += 11 * a;
      rari([-24, -31, 33], 0.6, 0.97);
      suono('paper', 0.341, 0.87);
      if (raro) suono('crumb', 0.596, 1.04);
      break;
    case 'tortello': {
      const schiaccia = onda(t, 0.366, 0.607);
      mano(h, -27, 36 - 36 * schiaccia, -129 - 47 * i, 0.88);
      // Il piano del ripieno sporge dal supporto su entrambi i lati.
      L[0] -= 131 * sin(h * PI);
      L[1] -= 65 * sin(h * PI) * (1 - h);
      A.x += 0.31 * h;
      A.z += 0.28 * h;
      A.y += 0.17 * u;
      P.z -= 37 * h;
      P.y -= 12 * schiaccia;
      params.lRot += 0.73 * h;
      prendi(sali, c, -49, -13, -46);
      briciole([-17, -11, -341], m * 2.74, 0.88);
      rari([-64, -3, -169], 0.439, 1.26);
      suono('tap', 0.458, 0.69);
      break;
    }
    case 'cavatappi': {
      const ang = 2 * PI * i;
      mano(h, -52, -51 + 26 * cos(ang), -199 + 26 * sin(ang), 0.2);
      params.lRot += 0.44 * h * sin(ang);
      A.y += 0.19 * h;
      A.z += 0.622 * i + 0.46 * u;
      A.x += 0.072 * a;
      prendi(sali, c, -40, 7, 8);
      suono('flick', 0.329, 0.76);
      if (raro) suono('cork', 0.575, 0.89);
      break;
    }
    case 'mulino':
      A.z -= 0.36 * h + 0.23 * u;
      A.y -= 0.41 * i;
      P.z -= 29 * h;
      P.y -= 21 * j;
      P.z += 31 * f;
      mano(h, -47, -36 + 44 * cos(t * 18), 12 + 22 * sin(t * 18), 0.39);
      prendi(sali, c, -51, 9, 13, 0.29);
      fumo([-29, 31, -278], max(j * 1.63, u * 0.72, f * 0.39), 2.6);
      suono('flick', 0.292, 0.64);
      if (raro) suono('hiss', 0.553, 1.35);
      break;
    case 'pepe':
      A.y -= 0.49 * h;
      A.x -= 0.13 * i;
      A.z += 0.12 * i * sin(29 * t);
      mano(h, -32, -39 + 29 * cos(t * 26), 61, 0.47);
      prendi(sali, c, -41, 39, 19, 0.4);
      P.x -= 34 * h;
      P.z += 41 * j;
      fumo([-14, -29, -372], max(j * 0.8, f * 0.67), 1.92);
      if (raro) {
        const etciu = onda(t, 0.585, 0.668);
        A.x -= 0.39 * etciu;
        P.y -= 32 * etciu;
        suono('hiss', 0.58, 0.74);
      }
      briciole([-31, -17, -445], m * 3.3, 0.84);
      suono('seed', 0.317, 0.64);
      break;
    case 'lasagna':
      A.x += 0.118 * h;
      A.z += 0.26 * i;
      P.y -= 24 * h;
      P.z -= 44 * i;
      // Passare all'esterno della vaschetta, anche prima del rilascio.
      {
        const v = max(sali, h);
        prendi(v, b, -74, 4, 17);
        L[0] -= 138 * sin(PI * v);
        L[1] -= 118 * sin(PI * v) * (1 - v);
      }
      fumo([0, 18, -176], max(u * 0.45, i * 0.91, f * 0.63));
      briciole([0, 26, -339], m * 2.61, 1.23);
      A.y += 0.026 * f * min(4, (s.serie || 0) / 6);
      suono('paper', 0.26, 0.61);
      suono('tap', 0.72, 0.65);
      break;
    case 'reggiano': {
      const ruota = kit.pieces[4];
      if (ruota) {
        const phi = -ruota.rotation.x - 0.31;
        prendi(h, ruota, -52, 45 * sin(phi), 45 * cos(phi), 0.24);
      }
      prendi(sali, c, -31, 5, -19);
      A.z += 0.37 * h;
      A.y += 0.24 * i;
      P.x += 19 * h;
      P.z -= 57 * h;
      briciole([-58, -16, -269], m * 2.71, 1.3);
      rari([-78, -31, -187], 0.423, 2.1);
      suono('crumb', 0.312, 0.81);
      suono('crumb', 0.48, 0.91);
      break;
    }
    case 'olio':
      mano(h, -52, 19 - 19 * onda(t, 0.28, 0.426) - 17 * onda(t, 0.453, 0.608), -198, 0.78);
      prendi(sali, c, -51, -18, 6);
      A.z += 0.41 * h + 0.42 * j;
      A.y += 0.16 * i;
      params.lRot += 0.58 * h;
      rari([-88, -63, -293], 0.466, 1.48, 0.61);
      briciole([-63, -13, -327], m * 2.42, 1.26);
      suono('tap', 0.338, 0.7);
      suono('tap', 0.512, 0.61);
      break;

    case 'vinsanto':
      A.z += sin(t * 14) * 0.41 * h + 0.23 * u;
      A.y -= 0.318 * h;
      A.x += 0.27 * j;
      P.x -= 46 * i;
      P.z += 59 * j;
      P.y += 45 * j;
      mano(max(h, sali), -41, -27, -272 + 77 * i, 0.4);
      briciole([0, -41, -578], m * 2.81, 0.97);
      suono('cork', 0.354, 0.72, 0.31);
      if (raro) suono('chord', 0.574, 1.36, 0.42);
      break;
    case 'occhio':
      prendi(max(h, sali), b, -38, -13, -14);
      A.y -= 0.48 * h;
      A.x -= 0.08 * i;
      A.z += 0.23 * h;
      P.x -= 63 * h;
      P.z += 59 * i;
      A.x += 0.22 * j;
      rari([-27, 26, -19], 0.603, 1.4);
      suono('flick', 0.371, 1.13);
      if (raro) suono('crumb', 0.591, 1.43);
      break;
    case 'magnum':
      mano(h, -48, 1, -185 - 181 * i, 0.72);
      prendi(sali, c, -37, -21, 18);
      A.y += 0.197 * h;
      A.x += 0.17 * i + 0.11 * f * mira;
      A.z += 0.31 * u;
      P.z -= 35 * i;
      R[0] += 13 * j;
      L[1] += 22 * j;
      P.y += 9 * j;
      briciole([0, -29, -524], m * 2.28, 1.11);
      rari([-42, -12, -226], 0.436, 1.58);
      suono('tap', 0.291, 1.37);
      suono('tap', 0.436, 1.19);
      break;
    case 'balsamico':
      mano(h, -66, -44 + 14 * sin(t * 18), -309, 0.25);
      params.lRot += 1.04 * i;
      prendi(sali, c, -56, 22, 4);
      A.z += 0.49 * h;
      A.y -= 0.13 * i;
      A.x -= 0.13 * j;
      P.z += 41 * j;
      if (raro) mano(j, -83, -88, 4, 0.91);
      rari([-86, -45, -4], 0.552, 0.71, 0.45);
      briciole([0, -62, -509], m * 1.923, 1.42);
      suono('cork', 0.356, 0.51);
      break;
    case 'guidato':
      prendi(h, b, -33, -24, 11, 0.35);
      prendi(sali, c, -39, 4, -32);
      A.y -= 0.32 * h;
      A.x += 0.21 * i + 0.22 * f;
      A.z += 0.197 * sin(t * 18) * i + 0.219 * u;
      P.z -= 62 * u;
      P.x += 44 * f;
      briciole([0, 7, -305], m * 3.1, 1.37);
      suono('flick', 0.47, 1.51);
      if (raro) suono('chord', 0.631, 1.53);
      break;
    case 'panettone':
      prendi(max(h, sali), c, -106, -51 + 22 * i, 9, 0.39);
      A.y += 0.28 * i;
      A.z -= 0.37 * u;
      P.z -= 57 * i;
      P.y -= 49 * j;
      params.open = max(params.open, j);
      P.z += 72 * f;
      A.x += 0.19 * f;
      briciole([-21, 96, -142], m * 1.34, 1.76);
      rari([-41, 113, -163], 0.397, 1.62);
      fumo([0, 52, -131], j + f * 0.61);
      suono('paper', 0.257, 0.59);
      if (raro) suono('hiss', 0.5, 1.32, 0.43);
      break;
    case 'cacciucco':
      mano(h, -52 + 38 * cos(14 * t), 19 + 15 * sin(14 * t) + 58 * j, -113 + 51 * sin(14 * t), 0.39);
      A.y += 0.18 * i;
      A.z += 0.22 * h;
      A.x += 0.22 * h + 0.17 * f;
      P.y -= 23 * j;
      prendi(sali, c, -63, -21, -21);
      fumo([7, 11, -137], max(0.624 * h, 0.82 * f, 0.45 * u));
      briciole([0, 17, -136], m * 1.94, 1.41);
      rari([-39, 27, -128], 0.438, 1.1);
      suono('seed', 0.34, 0.75);
      if (raro) suono('tap', 0.649, 0.52);
      break;
    case 'nduja':
      prendi(max(h, sali), c, -67, 12 + 19 * i, -74, 0.38);
      A.z += 0.31 * h;
      A.y += 0.21 * i;
      A.x -= 0.276 * j;
      L[0] -= 43 * j;
      params.open = max(params.open, 0.84 * j);
      briciole([-5, -42, -421], m * 3.6, 1.1);
      fumo([-4, -54, -462], max(j * 1.41, f * 1.02), 2.21);
      suono('hiss', 0.473, 0.94, raro ? 0.74 : 0.34);
      break;
    case 'gelato':
      prendi(max(h, sali), b, -21, -19, -34, 0.34);
      A.x += 0.22 * h;
      A.y += 0.12 * i;
      A.z += 0.29 * sin(23 * t) * j;
      P.x += 37 * sin(23 * t) * j;
      P.y -= 16 * j;
      if (raro) mano(j, -57, 2, -36, 0.92);
      briciole([-16, 21, -99], m * 2.04, 1.16);
      rari([-39, 51, -57], 0.548, 1.23);
      fumo([0, 67, -53], 0.47 * i + 0.54 * a);
      suono('tap', 0.389, 1.31);
      break;
    case 'prosecco':
      prendi(max(h, sali), b, -17, -13, 13, 0.32);
      params.lRot += 0.91 * i;
      A.y += 0.22 * h;
      A.z += 0.37 * i;
      A.x += 0.21 * f;
      if (raro) {
        const scatto = onda(t, 0.329, 0.568);
        L[2] -= 69 * scatto;
        L[0] -= 114 * j;
        A.x += 0.231 * j;
        params.open = max(params.open, j);
      }
      fumo([0, -44, -381], 0.613 * f + 1.2 * j, 2.16);
      briciole([0, -39, -416], m * 2.71, 1.32);
      rari([0, -41, -429], 0.467, 1.71, 0.69);
      suono('flick', 0.344, 1.73);
      if (raro) suono('cork', 0.528, 1.36, 0.78);
      break;
    case 'miele':
      prendi(max(h, sali), b, -22, -12, 46, 0.26);
      params.lRot += 0.76 * i;
      A.y += 0.28 * h;
      A.z -= 0.34 * i;
      if (raro) {
        L[0] -= 104 * j;
        L[1] += 3 * sin(47 * t) * j;
        params.open = max(params.open, 0.83 * j);
        A.z += 0.11 * j * sin(35 * t);
      }
      briciole([0, -76, -309], m * 2.82, 1.36, 0.86);
      rari([-21, -85, -295], 0.49, 1.83, 0.65);
      suono('seed', 0.543, 0.62);
      break;
    case 'mozzarella': {
      const vola = onda(t, 0.197, 0.464) + si * onda(t, 0.471, 0.775);
      mano(h, -47, -136 + 11 * vola, -47, 0.82);
      R[1] -= 19 * vola;
      R[0] += 19 * vola;
      params.rOpen = max(params.rOpen, vola);
      A.x -= 0.146 * vola;
      A.z += 0.27 * f;
      P.y += 28 * vola;
      briciole([0, -82, -53], m * 3.18, 0.88);
      suono('tap', 0.47, 0.83);
      if (raro) suono('tap', 0.749, 0.71);
      break;
    }
    case 'uovo':
      prendi(h, c, -42, -9, 4, 0.41);
      P.y += 61 * i;
      P.z += 48 * i - 43 * j;
      A.y += 0.28 * i;
      A.x -= 0.33 * j;
      P.x -= 45 * f;
      A.z -= 0.31 * f;
      fumo([5, -27, -21], j * 1.12, 1.13);
      briciole([1, -66, -31], m * 3.29, 0.71);
      suono('tap', 0.384, 1.39);
      if (raro) suono('hiss', 0.521, 0.72, 0.33);
      break;
    case 'farina':
      prendi(h, c, -43, -26, 3, 0.49);
      R[1] += 17 * h * sin(39 * t);
      A.z -= 0.14 * i * sin(39 * t);
      A.x += 0.24 * i;
      P.y -= 23 * j;
      A.y -= 0.47 * f;
      fumo([0, 23, -57], max(j * 1.68, u * 0.57, f), 1.94);
      briciole([-47, 3, -36], m * 2.14, 0.83);
      suono('paper', 0.29, 0.8);
      suono('paper', 0.426, 0.88);
      if (raro) suono('hiss', 0.527, 0.76);
      break;
    case 'burrata':
      mano(h, -28, -6, -43 - 12 * i, 0.43);
      params.lRot += i * 0.72;
      A.z += 0.43 * h;
      P.y -= 23 * f;
      A.y += 0.411 * f;
      L[0] -= 44 * j;
      L[1] += 31 * j;
      rari([-8, -43, -44], 0.449, 1.11);
      suono('flick', 0.389, 1.44);
      break;
    case 'gazzosa':
      prendi(h, c, -28, -37, -8, 0.33);
      A.z += 0.13 * i * sin(33 * t);
      P.y += 21 * i * sin(33 * t);
      A.x += 0.21 * j;
      params.rRot += 0.4 * f;
      P.x += 22 * d;
      rari([0, 54, -42], 0.472, 1.1, 0.41);
      suono('seed', 0.293, 1.58);
      suono('seed', 0.477, 1.37);
      if (raro) suono('cork', 0.603, 1.63);
      break;
    case 'anguria': {
      const bussa = onda(t, 0.313, 0.405) + onda(t, 0.483, 0.59);
      mano(h, -142 + 41 * bussa, -39, -83, 0.31);
      A.z -= 0.081 * bussa;
      A.y += 0.26 * h;
      R[1] -= 9 * bussa;
      P.y -= 47 * d;
      P.z -= 37 * f;
      if (raro) mano(j, -118, -59, -74, 0.46);
      rari([-118, -76, -73], 0.547, 1.36);
      suono('tap', 0.359, 0.416, 0.84);
      suono('tap', 0.539, 0.397, 0.81);
      break;
    }
    case 'mattarello': {
      const va = sin(18 * t) * h;
      mano(h, -41, -9, -384, 0.19);
      A.y += 0.35 * h - 0.21 * va;
      P.x += 57 * va;
      A.z += 0.33 * j;
      P.y -= 27 * h;
      A.x += 0.173 * h;
      const ritorno = s.attackChain === 2 ? 1 : 0;
      A.x += 0.51 * ritorno * onda(m, 0.263, 0.481);
      A.z += 0.38 * f;
      P.x += 34 * f;
      fumo([-12, -71, -189], j + 0.53 * f);
      briciole([-56, -84, -269], (m - 0.19) * 2.9, 0.78);
      suono('paper', 0.318, 0.61);
      suono('paper', 0.521, 0.69);
      break;
    }
    case 'padella': {
      const guizzo = onda(t, 0.22, 0.38),
        ricade = onda(t, 0.594, 0.789);
      A.x += 0.24 * h + 0.251 * guizzo - 0.197 * ricade;
      A.z -= 0.52 * h + 0.11 * sin(t * 37) * i;
      P.y += 43 * guizzo - 23 * ricade - 38 * i;
      P.z -= 54 * i;
      mano(h, -39, -96, -147, 0.27);
      A.z += 0.61 * d;
      A.y += sin(m * 39) * 0.13 * d;
      R[1] += 21 * guizzo;
      rari([-33, -31, -286], 0.647, 0.86);
      suono('tap', 0.289, 1.69);
      if (raro) suono('tap', 0.664, 1.22, 0.69);
      break;
    }
    case 'cinque':
      mano(h, -64, 16, -294 + 62 * i, 0.26);
      A.z += 0.27 * i - 0.39 * j;
      A.y += 0.29 * i;
      P.y -= 67 * j;
      P.z -= 55 * h;
      P.y -= 41 * d;
      A.x -= 0.21 * d;
      briciole([-77, 4, -302], (m - 0.173) * 2.7, 1.11);
      suono('tap', 0.341, 0.52);
      if (raro) suono('paper', 0.598, 0.65);
      break;
    case 'cucchiaio':
      mano(h, -17, -31, -315 + 107 * i, 0.72);
      A.x += 0.24 * h;
      A.z -= 0.36 * i;
      A.y -= 0.59 * j;
      P.x -= 64 * j;
      P.z += 136 * j;
      P.y += 24 * j;
      A.y -= 0.33 * d;
      P.z += 92 * d;
      briciole([0, -28, -337], (m - 0.195) * 2.57, 1.39);
      rari([7, -13, -339], 0.456, 0.88);
      suono('tap', 0.38, 0.88);
      if (raro) suono('crumb', 0.616, 0.97);
      break;
    case 'mucca': {
      const dondola = sin(23 * t) * h;
      mano(h, -47, -115, -68 + 27 * dondola, 0.37);
      A.z += dondola * (raro ? 0.29 : 0.14);
      P.x += 27 * dondola;
      A.x += 0.27 * i + 0.19 * sin(25 * m) * f;
      P.y += 45 * f;
      suono('chord', 0.313, 0.68);
      suono('chord', 0.439, 0.96);
      if (raro) suono('chord', 0.583, 0.72);
      break;
    }
    case 'forno':
      prendi(h, b, -45, 0, 23, 0.33);
      A.y -= 0.51 * h;
      A.x -= 0.226 * i;
      P.x -= 58 * h;
      P.z -= 67 * i;
      A.x += 0.17 * f - 0.19 * j;
      P.y -= 48 * j;
      fumo([-42, 174, -169], max(j * 2.11, i * 0.54, 1.49 * d), 1.67);
      briciole([0, -17, 51], m * 1.69, 1.57);
      suono('tap', 0.337, 0.45);
      suono('hiss', 0.5, 1.11);
      break;
    case 'sagra':
      prendi(h, b, -96, -34, 31, 0.49);
      A.x += 0.16 * i;
      A.y += 0.32 * h;
      A.z += 0.18 * sin(t * 16) * h;
      P.y -= 76 * i;
      P.z -= 73 * h;
      A.x += 0.26 * f;
      if (raro) mano(j, -137, -77, -193, 0.41);
      fumo([-15, -22, -104], max(i * 0.81, 0.67 * f));
      rari([-111, -91, -211], 0.521, 1.18);
      suono('paper', 0.249, 0.79);
      if (raro) suono('chord', 0.532, 1.57);
      break;
    case 'cinta':
      prendi(h, c, -47, 16, 32 * sin(24 * t), 0.73);
      A.y -= 0.37 * h;
      A.x += 0.18 * i;
      A.z -= 0.23 * i;
      P.z -= 43 * h;
      P.x += 37 * f;
      A.y += 0.216 * f;
      rari([-33, 49, -298], 0.427, 1.51);
      suono('tap', 0.378, 0.59);
      if (raro) suono('flick', 0.521, 1.75);
      break;
    case 'viola':
      mano(h, -44, -11 - 9 * i, -78, 0.73);
      A.z += 0.38 * i;
      A.y += 0.28 * h;
      A.x -= 0.234 * j;
      P.y += 49 * j;
      R[1] += 7 * i;
      params.lRot += 0.39 * i;
      fumo([0, -2, -106], max(f * 0.76, j * 0.53), 2.61);
      briciole([0, -8, -114], m * 2.93, 1.18);
      rari([-9, -1, -126], 0.477, 1.52);
      suono('flick', 0.427, 1.27);
      break;
    case 'fionda':
      avvicina(R, h, 19, -7, c.position.z + 6);
      params.rOpen = max(params.rOpen, 0.93 * onda(t, 0.481, 0.668));
      A.y += 0.314 * i;
      A.z += 0.193 * i;
      P.z -= 34 * h;
      A.x -= 0.34 * j;
      R[1] -= 61 * j;
      P.x += 19 * a;
      rari([1, -3, 63], 0.499, 1.35);
      suono('flick', 0.491, 1.43);
      if (raro) suono('tap', 0.564, 0.71);
      break;
    case 'chianti':
      prendi(max(h, sali), b, -19, -6, 5, 0.27);
      A.z += 0.32 * sin(18 * t) * i;
      P.x += 31 * i * sin(18 * t);
      P.z -= 61 * f;
      A.y += 0.27 * f;
      A.x -= 0.22 * d;
      params.rOpen = max(params.rOpen, f);
      rari([0, 97, -151], 0.473, 1.41);
      suono('paper', 0.357, 0.739);
      if (raro) suono('cork', 0.543, 0.884);
      break;
    case 'balestra':
      mano(h, -41, -19, -81 - 191 * i, 0.58);
      A.x += 0.24 * i;
      A.y += 0.12 * h;
      A.z += 0.231 * u;
      P.z -= 51 * i;
      params.lRot += 0.5 * h;
      b.position.z += si * 9 * h * sin(59 * t);
      briciole([-23, -36, -318], m * 3.62, 0.72);
      suono('flick', 0.356, 1.19);
      if (raro) suono('flick', 0.591, 0.72);
      break;
    case 'brodo':
      prendi(max(h, sali), b, -16, 12, 5, 0.48);
      A.y -= 0.18 * i;
      A.x += 0.27 * h - 0.42 * f;
      P.z += 93 * f + 64 * j;
      P.y += 46 * f + 29 * j;
      fumo([0, 21, -89], max(i * 1.24, f * 0.86, u * 0.69), raro ? 2.37 : 1.23);
      briciole([-21, -16, -5], m * 2.9, 0.81);
      suono('tap', 0.291, 1.46);
      if (raro) suono('hiss', 0.499, 0.8);
      break;
  }
}
