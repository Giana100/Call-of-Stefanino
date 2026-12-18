import { meccanica } from './Meccanismi.js';
import { smooth, windowed, saturate } from './Archivio.js';
const { PI, sin, cos, min, max } = Math;
const colpo = (t, a, b) => sin(PI * saturate((t - a) / (b - a)));
function vai(p, h, x, y, z) {
  p[0] += (x - p[0]) * h;
  p[1] += (y - p[1]) * h;
  p[2] += (z - p[2]) * h;
}
// Gesti delle mani nello spazio dei rispettivi attrezzi. Il modello per
// la squadra usa gli stessi vincoli di rotazione dei componenti interni.
export function compagnia(dt, s, kit, tool, params, fx, P, A, check, inspect, m, reload, rare, cue) {
  const d = s.gruppo || {},
    k = tool.key;
  const stato = meccanica(kit, k, d, dt, m, reload, s.alt, inspect, rare);
  const { cell, slide, pack } = kit;
  const L = params.left,
    R = params.right;
  const q = stato.secondo,
    t = stato.tempo,
    a = colpo(m, 0, 0.24),
    b = colpo(m, 0, 0.5),
    r = sin(PI * reload),
    h = windowed(reload, 0.08, 0.35, 0.7, 0.98);
  const i = colpo(inspect, 0.21, 0.68),
    mano = (u, x, y, z, apri = 0.53) => {
      vai(L, u, x, y, z);
      params.open = max(params.open, u * apri);
    };
  const appoggio = (u, parte, x = 0, y = 0, z = 0) =>
    mano(u, parte.position.x + x, parte.position.y + y, parte.position.z + z);
  switch (k) {
    case 'meganavi': {
      const digita = colpo(reload, 0.27, 0.41) + colpo(reload, 0.43, 0.55) + colpo(reload, 0.59, 0.71);
      P.x -= 86 * h;
      P.y += 63 * h;
      P.z -= 69 * h;
      A.x -= 0.03 * r;
      A.z += 0.13 * sin(t * 76) * a * 0.21;
      mano(h, -22 - 19 * sin(29 * reload), -56 - 29 * digita, 88, 0.81);
      // La destra sostiene il gruppo motore mentre la sinistra digita.
      R[2] += 1.43 * h;
      params.lRot += 0.51 * h;
      A.y -= 0.51 * check;
      A.x -= 0.26 * check;
      fx.steam([-22, -11, -382], t * 1.62, a * 0.52);
      for (let u of [0.31, 0.47, 0.64]) cue('tap', 0.6, 1.78, 1, u);
      break;
    }
    case 'mimetico':
      mano(max(check, h), -28, -13 + i * 14, -83 - 46 * sin(14 * inspect), 0.79);
      A.z += 0.12 * check;
      P.x += 44 * colpo(q, 0, 0.37);
      A.x -= 0.31 * colpo(q, 0.03, 0.53);
      cue('seed', 0.39, 1.51, 0, 0.36);
      break;
    case 'divano': {
      const v = stato.angolo;
      A.z -= PI * 0.5 * v;
      P.x += 143 * v;
      P.y -= 87 * v;
      P.z -= 68 * v;
      L[0] += 31 * v;
      P.z += 38 * b;
      cell.position.x -= 122 * r;
      cell.position.y += 76 * h;
      appoggio(r, cell, -72, -26, 16);
      mano(check, -47, -7 - 9 * i, -72 - 136 * i);
      cell.scale.y -= i * 0.19;
      cell.position.y -= i * 7;
      if (rare) A.z += 0.85 * check;
      cue('tap', 0.42, 0.69, 1, 0.49);
      break;
    }
    case 'teseo':
      if (d.barca === 9) {
        mano(check, -38, 18 + 28 * sin(inspect * 12), -23);
        A.z += 0.14 * i;
        A.x += 0.18 * b;
        P.z -= 74 * (1 - check);
        fx.steam([0, 7, -412], m * 1.64, b * 1.39);
      } else {
        appoggio(h, cell, -19, -18, 15);
        A.z += 0.46 * r;
        A.y -= 0.23 * check;
        mano(check, -31, 9, -106 + 49 * i);
        kit.pieces[5].position.y += 9 * i;
        if (rare) {
          A.z += 0.31 * i;
          P.y -= 27 * i;
          cue('flick', 0.5, 0.89, 0, 0.329);
        }
        cue('tap', 0.52, 0.9, 1, 0.643);
      }
      break;
    case 'nofly':
      mano(check, -34, 16, -132);
      A.z += 0.26 * check;
      P.z -= 51 * check;
      A.x += 0.14 * b - 0.18 * colpo(q, 0, 0.34);
      P.y -= 27 * colpo(q, 0, 0.33);
      appoggio(h, cell, -45, -24, 0);
      slide.position.y += 13 * r;
      cue('tap', 0.51, 0.86, 1, 0.74);
      break;
    case 'comune':
      A.y -= 0.41 * check;
      mano(max(h, check), -44, -25, 46);
      P.x -= 42 * check;
      A.z += 0.29 * r;
      P.z += 29 * a;
      fx.steam([-12, -30, -335], t * 3, a * 0.61);
      if (rare) A.x += check * 0.23;
      cue('hiss', 0.38, 1.58, 0, 0.41);
      break;
    case 'cinghiale':
      A.x += 0.12 * b + 0.056 * (1 - s.ads) * (1 - check);
      A.y += 0.093 * (1 - s.ads) * (1 - check);
      P.x += 20 * (1 - s.ads);
      appoggio(h, cell, -61, -15, -16);
      cell.position.y += 83 * r;
      mano(check, -41, 16, -218 - i * 77, 0.78);
      A.z += 0.23 * check;
      if (rare) {
        cell.rotation.x -= 0.31 * i;
        cell.position.y += 24 * i;
      }
      break;
    case 'foto': {
      const strappo = colpo(q, 0, 0.71);
      const u = max(check, strappo, colpo(m, 0.36, 0.98));
      params.lRot += 0.51 * u;
      P.x -= 47 * check;
      A.y -= 0.51 * check;
      A.x -= 0.35 * check;
      P.z -= 84 * check;
      cell.position.y += 78 * check;
      cell.position.z += 15 * check;
      cell.rotation.x += 0.65 * check;
      appoggio(u, cell, -41, -21, 22);
      A.z += 0.38 * strappo;
      slide.position.y += 19 * r;
      mano(h, -72, 37, -8);
      cue('tap', 0.62, 1.26, 2, 0.13);
      break;
    }
    case 'yogurt': {
      const boccone = max(windowed(reload, 0.32, 0.51, 0.59, 0.84), rare ? i : 0);
      pack.position.y += 38 * boccone;
      pack.position.x -= 164 * boccone;
      pack.position.z += 145 * boccone;
      pack.rotation.x += 0.25 * boccone;
      appoggio(max(h, rare ? check : 0), pack, -50, -57, 57);
      P.x -= 76 * r;
      A.y -= 0.18 * check + 0.42 * r;
      P.z -= 118 * boccone;
      A.z -= 0.74 * r;
      P.y += 47 * r;
      mano(rare ? 0 : check, -73, 0, -219);
      fx.crumbs([0, 45, -192], m * 3.1, 0.89);
      cue('seed', 0.48, 1.28, 1, 0.54);
      break;
    }
    case 'dado':
      if (d.dado >= 2 && d.dado <= 5) {
        const mostra = windowed(m, 0.03, 0.21, 0.63, 0.86);
        A.y += 0.59 * mostra;
        P.x += 61 * mostra;
        P.y += 16 * mostra;
      }
      A.z -= 0.17 * r;
      appoggio(r, cell, -23, -13, 0);
      A.y += 0.29 * check;
      mano(check, -64, -72, -92);
      A.x += (d.dado === 1 ? -0.43 : 0.12) * a;
      P.z += (d.dado === 1 ? -68 : 33) * a;
      cue('tap', 0.63, 1.66, 0, 0.45);
      break;
    case 'usucapione':
      appoggio(h, cell, -35, -21, 0);
      mano(check, -68, -29, -74 + i * 42, 0.76);
      cell.position.x -= 57 * h;
      cell.position.y += 21 * i;
      if (rare) cell.position.x -= 57 * check;
      A.z += 0.38 * r + 0.16 * check;
      A.y += 0.21 * check;
      cue('tap', 0.62, 0.75, 1, 0.72);
      break;
    case 'quattordici':
      cell.position.x -= 122 * r;
      cell.rotation.z -= 0.57 * h;
      appoggio(r, cell, -37, -2, 28);
      A.y += 0.41 * r;
      A.x += b * 0.27 + 0.17 * check;
      if (rare) {
        A.z += 0.16 * check * sin(inspect * 18);
        for (let v of [0.26, 0.388, 0.519, 0.645]) cue('tap', 0.45, 0.76 + v, 0, v);
      }
      mano(check, -98, -43 + 24 * sin(14 * inspect), -186 + 32 * cos(14 * inspect));
      fx.steam([-23, -4, -306], t * 1.44, 0.35 + b * 0.85);
      fx.crumbs([-56, -22, -292], m * 1.76, 1.21);
      cue('hiss', 0.52, 0.71, 1, 0.59);
      break;
    case 'tornio': {
      const assi = min(1, stato.rpm / 27),
        vibra = assi * sin(t * 109);
      A.x += 0.029 * vibra - 0.19 * a;
      P.x -= 38 * assi;
      P.z -= 53 * a;
      P.y += 21 * assi + 3 * vibra;
      mano(max(check, r), -129, -76 + 29 * sin(24 * inspect), -176 + 23 * cos(24 * inspect));
      fx.crumbs([-52, -32, -277], (t * 2.38) % 1, assi * 1.1);
      cue('tap', 0.56, 1.32, 0, 0.39);
      break;
    }
    case 'nonci':
      appoggio(r, cell, -34, -22, 13);
      A.x += 0.22 * a + 0.18 * check;
      mano(check, -54, 16, -66 - 83 * i);
      slide.rotation.x -= check * 0.12;
      if (rare) {
        appoggio(i, cell, -21, 0, 7);
        A.y -= 0.342 * i;
        cue('paper', 0.57, 1.33, 0, 0.477);
      }
      P.x -= 33 * h;
      cue('tap', 0.66, 1.6, 0, 0.415);
      break;
    case 'undici': {
      const morso = colpo(q, 0, 1.12);
      A.z -= 0.63 * morso;
      P.y += 56 * morso;
      P.z += 109 * morso;
      A.y += 0.28 * check;
      A.x += 0.12 * check;
      mano(check, -43, -112, -175 - 113 * i);
      fx.crumbs([0, -45, -123], (q - 0.38) * 1.67, 2.13);
      if (q > 1.1) fx.crumbs([0, -94, d.dente ? -337 : -502], (m - 0.21) * 2.38, 1.34);
      if (rare) A.z += 0.55 * check;
      break;
    }
    case 'fune':
      mano(check, -63, -39 + 39 * sin(inspect * 19), -37 + 37 * cos(inspect * 19));
      A.z += 0.43 * r - 0.25 * a * (d.gancio ? -1 : 1);
      mano(h, -49, -27, -284);
      A.y += 0.29 * r;
      if (rare) {
        params.lRot += i * 0.72;
        P.z -= 66 * i;
        A.y += 0.23 * i;
        cue('flick', 0.59, 0.68, 0, 0.502);
      }
      P.z += 39 * a;
      cue('tap', 0.56, 0.94, 1, 0.76);
      break;
    case 'pinguino':
      cell.position.x -= 74 * h;
      cell.position.y += 85 * r;
      appoggio(r, cell, -21, -26, 14);
      mano(check, -32, 60 + i * 11, -140, 0.88);
      P.x -= 26 * check;
      A.x -= 0.15 * check;
      cue('seed', 0.37, 1.42, 0, 0.46);
      break;
    case 'sondaggio':
      appoggio(max(h, check), pack, -41, -6, 0);
      pack.position.y += 26 * i;
      if (rare) {
        A.z -= 0.22 * i;
        cue('paper', 0.68, 1.16, 0, 0.388);
      }
      A.y -= 0.34 * check;
      A.x -= 0.27 * check;
      P.x -= 41 * b;
      P.y += 36 * b;
      mano(b, -7, 11 - 32 * b, -53);
      cue('tap', 0.5, 1.03, 2, 0.26);
      break;
    case 'proloco': {
      const forza = d.santino ? 0.1 : 1;
      const sbilancio = forza * sin(1.89 * (s.shots || 0)) * colpo(m, 0, 0.18);
      A.z += sbilancio * 0.23;
      P.y += sbilancio * 14;
      A.y += sbilancio * 0.051;
      A.x += 0.23 * check;
      P.x -= 49 * check;
      mano(check, -89, -39, -144);
      if (d.santino) appoggio(colpo(q, 0, 0.9), pack, -23, -18, 9);
      fx.steam([4, -13, -404], t * 3.5, a * 0.82);
      fx.crumbs([-78, -2, -145], m * 4, 1.21);
      cue('tap', 0.39, 0.89, 0, 0.44);
      break;
    }
    case 'retro': {
      const chiudi = (d.finestra || 0) / 3;
      A.z += 0.31 * r;
      P.y -= 9 * chiudi;
      P.x += 3 * sin(t * 19) * chiudi;
      mano(check, -79, -46, -86 + 20 * i);
      appoggio(h, cell, -49, -8, 1);
      A.y += 0.21 * check;
      P.z -= 42 * a;
      if (rare) {
        P.z -= 38 * i;
        A.z += 0.36 * i;
        for (let u of [0.269, 0.419, 0.552, 0.66]) cue('tap', 0.41, 0.78 - 0.28 * u, 0, u);
      }
      fx.steam([0, -36, -324], 1 - ((t * 2) % 1), max(chiudi, 0.81 * a));
      cue('tap', 0.5, 0.66, 0, 0.51);
      break;
    }
  }
}
