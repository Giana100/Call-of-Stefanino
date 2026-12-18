import { Euler, Vector3 } from 'three';
import { giunto } from '../dispensa/Montaggio.js';
import { smooth, saturate, windowed } from './Archivio.js';

const { PI, sin, cos, min, max } = Math,
  giro = 2 * PI;
export const onda = (v, a, b) => (v <= a || v >= b ? 0 : sin((PI * (v - a)) / (b - a)));
const scatto = (v, a, b) => smooth((v - a) / (b - a));
const rullo = new Vector3(0, 0, 1).applyEuler(new Euler(0.27, 0, 0));
function ruota(kit, key, angolo) {
  const parte = kit.pieces[4];
  if (!parte?.isMesh || !angolo) return;
  const asse = (kit.asse ??= new Vector3(0, 0, 1).applyEuler(new Euler(...giunto(key))));
  parte.quaternion.setFromAxisAngle(asse, angolo);
}
// Solo cinematica degli oggetti. Identica in vetrina, in mano e sui modelli
// cooperativi, anche quando al LOD intermedio manca qualche guarnizione.
export function arti(kit, k, m, r, t, raro = false, numero = 0) {
  if (m > 1.15 && !r && !t) {
    if (k === 'spicchi') kit.cell.rotation.z = ((numero % 6) * giro) / 6;
    return;
  }
  const { cell: c, slide: b } = kit;
  const a = onda(m, 0, 0.21),
    f = onda(m, 0, 0.43),
    i = onda(t, 0.18, 0.77),
    h = windowed(t, 0.157, 0.312, 0.668, 0.854);
  const u = sin(PI * r),
    v = windowed(r, 0.11, 0.34, 0.58, 0.87);
  const g = raro ? 1 : 0;
  switch (k) {
    case 'pistacchio': {
      const chiudi = onda(t, 0.259, 0.383) + onda(t, 0.453, 0.562) + g * onda(t, 0.627, 0.742);
      b.rotation.z += 0.175 * a + 0.07 * chiudi + 0.293 * u;
      b.position.x += 7 * chiudi + 13 * f + 26 * v;
      c.scale.x *= 1 - 0.13 * chiudi;
      c.position.z += 31 * v - 21 * a;
      break;
    }
    case 'spicchi':
      c.rotation.z +=
        ((numero % 6) - 1 + scatto(m, 0, 0.179)) * (giro / 6) +
        g * giro * scatto(t, 0.19, 0.7) +
        1.047 * i +
        u * 2.1;
      c.scale.x *= 1 - 0.135 * g * onda(t, 0.59, 0.79);
      c.scale.y *= 1 - 0.105 * f;
      b.rotation.z = 0;
      b.rotation.y += 0.58 * f - 0.31 * i;
      break;
    case 'cannolo':
      ruota(kit, k, -0.65 * i + sin(42 * t) * h * 0.21 + 1.23 * f);
      c.rotation.z += 0.38 * v - 0.08 * a;
      c.scale.y += 0.061 * onda(t, 0.27, 0.52) + 0.109 * g * i;
      c.position.z -= 39 * v + 15 * f;
      break;
    case 'doppi':
      c.rotation.z += 0.33 * u - 0.183 * h;
      b.rotation.z -= 0.33 * u - 0.183 * h;
      b.position.x += 39 * i + 17 * g * onda(t, 0.391, 0.574);
      c.position.x -= 39 * i + 17 * g * onda(t, 0.391, 0.574);
      c.position.y += 11 * a + 24 * u;
      b.position.y += 11 * onda(m, 0.047, 0.324) + 24 * u;
      c.position.z += 31 * a;
      break;
    case 'pastina':
      b.rotation.z += giro * scatto(m, 0, 0.179) + giro * scatto(t, 0.212, 0.71);
      c.rotation.z -= 0.24 * i + 0.49 * u;
      c.position.y += 17 * i + 13 * sin(t * 36) * i;
      c.scale.x *= 1 - 0.15 * i - 0.23 * v;
      break;
    case 'spuma':
      c.rotation.z += 0.511 * h * sin(t * 24) + 1.34 * v;
      b.rotation.x += 0.24 * i + 0.67 * g * onda(t, 0.434, 0.671);
      b.position.z -= 16 * a;
      c.scale.z *= 1 - 0.04 * f;
      break;
    case 'popcorn':
      c.position.y += 8 * a + 23 * u + (g ? 54 : 12) * onda(t, 0.394, 0.659);
      c.rotation.y += 0.17 * h * sin(37 * t);
      ruota(kit, k, 1.196 * i + 0.95 * v - 0.42 * f);
      break;
    case 'rigatoni':
      b.rotation.z += giro * (scatto(m, 0, 0.33) + scatto(t, 0.311, 0.643));
      b.position.z += 53 * i + 39 * u;
      c.scale.z *= 1 - 0.054 * a;
      c.position.z += 29 * v;
      break;
    case 'tortello':
      c.position.y += 15 * v + 9 * f;
      c.scale.y *= 1 - 0.19 * onda(t, 0.383, 0.549) - 0.104 * g * onda(t, 0.561, 0.68);
      // Il rullo è trasversale rispetto al vassoio. Gira sull'asse
      // dei due perni laterali e ha solo un piccolo gioco nelle sedi.
      b.position.z += 3 * u - 2 * a;
      b.rotation.x += giro * scatto(m, 0, 0.28);
      break;
    case 'cavatappi': {
      const z = giro * (scatto(m, 0, 0.206) + u + scatto(t, 0.22, 0.69) * (g ? 3 : 1));
      b.rotation.z -= z;
      b.position.z -= 64 * i + 46 * a;
      ruota(kit, k, z);
      break;
    }
    case 'mulino':
      b.rotation.z += 2 * giro * scatto(t, 0.206, 0.698) + giro * scatto(m, 0, 0.324) + 2.31 * u;
      c.rotation.x += 0.23 * h + v * 0.52;
      c.position.y += 13 * f + 74 * v;
      break;
    case 'pepe':
      b.rotation.z += 0.7 * sin(29 * t) * h + giro * scatto(m, 0, 0.292);
      c.rotation.z -= 0.6 * h + 0.52 * v;
      c.position.z += 57 * u;
      break;
    case 'lasagna': {
      const alza = (g ? 0.4 * sin(t * 42) + 1 : 1) * i;
      c.position.y += 16 * alza + 74 * v;
      b.position.y += 48 * alza + 86 * v;
      b.rotation.x -= 0.137 * alza;
      b.scale.y *= 1 + 0.19 * f;
      b.position.z -= min(numero % 6, 5) * 2 * f;
      break;
    }
    case 'reggiano':
      ruota(
        kit,
        k,
        giro * (scatto(t, 0.217, 0.705) * (1 + g) + scatto(m, 0, 0.27) + scatto(r, 0.19, 0.64)),
      );
      c.position.y += 60 * v - 1.6 * i - 0.92 * f;
      c.rotation.y += 1.21 * i + giro * scatto(r, 0.21, 0.81);
      b.rotation.z += giro * scatto(m, 0, 0.27);
      break;
    case 'olio':
      c.scale.y *= 1 - 0.19 * onda(t, 0.28, 0.426) - 0.14 * onda(t, 0.453, 0.608) - 0.08 * a;
      b.rotation.x += 0.43 * u + 0.27 * i;
      c.position.y += 64 * v;
      break;
    case 'vinsanto':
      b.rotation.z += 0.42 * h * sin(14 * t) + 0.553 * v;
      c.rotation.z -= 0.61 * i + 0.33 * f;
      c.position.z -= 9 * u;
      break;
    case 'occhio':
      b.rotation.z += 0.74 * h + 0.21 * sin(t * 19) * i;
      b.position.y += 38 * v + 9 * f;
      c.position.z += 47 * u - 27 * f;
      c.rotation.z += 0.62 * min(1, i * 1.43);
      break;
    case 'magnum':
      c.rotation.x += 0.16 * f - 0.083 * h;
      b.position.z += 22 * i + 69 * u;
      c.position.y += 97 * v;
      break;
    case 'balsamico':
      ruota(kit, k, 1.64 * h + 0.93 * v - 1.31 * f);
      c.rotation.z -= 0.34 * i + 0.73 * u;
      b.rotation.z += 0.49 * h;
      break;
    case 'guidato':
      b.rotation.y += h * sin(18 * t) * (g ? 1.69 : 0.83) + 0.21 * f;
      b.rotation.x += 0.34 * h + 0.38 * u;
      c.position.y += 129 * v + 8 * sin(t * 19) * i;
      c.rotation.z += 0.82 * u;
      ruota(kit, k, b.rotation.y * 3 + giro * scatto(m, 0, 0.43));
      break;
    case 'panettone':
      c.scale.y *= 1 + 0.271 * g * onda(t, 0.297, 0.736) - 0.149 * f;
      c.position.y += 0.5 * (c.scale.y - 1) * 184 + 99 * v;
      b.rotation.y += giro * scatto(m, 0, 0.535) + 0.48 * h;
      c.rotation.y += 1.41 * i;
      break;
    case 'cacciucco':
      c.position.y += i * 24 + g * onda(t, 0.36, 0.67) * 81 + 81 * v;
      c.rotation.y += giro * scatto(t, 0.193, 0.707);
      c.rotation.z += 0.23 * f + g * 0.45 * h * sin(t * 39);
      b.rotation.x -= 0.37 * f;
      break;
    case 'nduja':
      c.scale.y *= 1 - 0.163 * h - 0.085 * f;
      b.scale.z *= 1 - 0.19 * a + 0.13 * i;
      c.position.z += 37 * v;
      break;
    case 'gelato':
      c.rotation.y += 1.16 * i + u * 0.87;
      c.rotation.z += 0.31 * g * i * sin(23 * t);
      c.position.y += 18 * f + 31 * v + 27 * g * i;
      b.rotation.x += 0.31 * i;
      b.position.z -= 36 * v + 22 * f;
      break;
    case 'prosecco':
      c.rotation.z += 0.47 * i + 1.51 * u;
      b.rotation.z += giro * (scatto(m, 0, 0.27) + scatto(t, 0.245, 0.595));
      b.position.z -= 83 * f + 23 * h + g * 131 * onda(t, 0.41, 0.733) + 37 * v;
      break;
    case 'miele':
      b.rotation.z += giro * (scatto(t, 0.272, 0.66) + scatto(m, 0, 0.361) + scatto(r, 0.12, 0.78));
      b.position.z -= 24 * i + 41 * v;
      ruota(kit, k, 0.71 * f + 1.38 * h);
      break;
    case 'mozzarella': {
      const rimbalzo = onda(t, 0.197, 0.464) + (g ? onda(t, 0.471, 0.775) : 0);
      c.position.y += 99 * rimbalzo;
      c.position.x += 21 * i;
      c.rotation.y += giro * scatto(t, 0.205, 0.465);
      c.scale.y *= 1 - 0.19 * onda(t, 0.42, 0.501) - 0.11 * g * onda(t, 0.732, 0.819);
      c.rotation.x += 0.55 * f;
      break;
    }
    case 'uovo':
      c.rotation.x -= 0.37 * i - 0.27 * f;
      c.rotation.y += 1.81 * h;
      c.position.y += 40 * h;
      break;
    case 'farina':
      c.rotation.z += 0.076 * h * sin(t * 39);
      c.position.y += 13 * h * sin(t * 39) + 42 * v;
      c.scale.x *= 1 - 0.18 * i;
      c.rotation.x += 0.69 * f;
      break;
    case 'burrata':
      c.rotation.y += 2.47 * i;
      c.position.y += 19 * i;
      c.scale.y *= 1 - 0.176 * i + 0.035 * sin(t * 45) * g * h;
      c.scale.x *= 1 + 0.117 * i + 0.1 * f;
      break;
    case 'gazzosa':
      c.rotation.z += 0.22 * h * sin(t * 33);
      c.position.y += h * sin(t * 33) * (g ? 22 : 9);
      c.rotation.x += 0.4 * f - 0.36 * i;
      break;
    case 'anguria':
      c.rotation.y += 0.67 * i;
      c.position.y += 2 * sin(t * 55) * h;
      c.rotation.z -= 0.22 * f + 0.36 * g * onda(t, 0.441, 0.764);
      break;
    case 'mattarello':
      b.quaternion.setFromAxisAngle(
        rullo,
        giro * (scatto(m, 0, 0.48) + scatto(t, 0.221, 0.656) * g) + sin(t * 18) * h * 2.4,
      );
      break;
    case 'padella': {
      const volo = saturate((t - 0.299) / 0.37),
        y = 4 * volo * (1 - volo);
      c.position.y += (g ? 231 : 13) * y;
      c.position.z += 15 * i + 17 * f;
      c.position.x -= g * 33 * y;
      c.rotation.x -= giro * scatto(volo, 0.066, 0.922) * g;
      c.rotation.y += 0.18 * sin(37 * t) * i;
      break;
    }
    case 'cinque':
      c.rotation.z += 0.21 * i;
      b.rotation.z += 0.38 * sin(t * 21) * h + 0.76 * f;
      b.position.y += 13 * i;
      break;
    case 'mucca':
      b.rotation.x += sin(t * 23) * h * (g ? 0.398 : 0.284);
      ruota(kit, k, 0.38 * sin(t * 23) * h + 0.61 * sin(m * 32) * f);
      break;
    case 'forno':
      b.position.y -= 44 * h;
      b.rotation.x += 1.03 * i;
      c.position.z += 56 * h;
      c.position.y += 17 * i;
      ruota(kit, k, 1.67 * i + 2 * f);
      break;
    case 'sagra':
      b.position.y += 51 * i + 9 * f;
      b.rotation.y += 0.11 * i;
      c.position.z += 67 * h;
      c.rotation.z += giro * scatto(t, 0.28, 0.66) * g;
      ruota(kit, k, 0.73 * i + f);
      break;
    case 'cinta':
      c.rotation.y += 0.22 * i * sin(t * 24);
      c.rotation.x -= 0.18 * i;
      b.position.z -= 31 * i * g;
      b.rotation.z += sin(t * 53) * h * (g ? 1.1 : 0.235) + f * 2.27;
      ruota(kit, k, 0.31 * sin(t * 29) * h + 0.74 * f);
      break;
    case 'viola':
      c.scale.x *= 1 - 0.09 * i - 0.08 * a;
      b.position.y -= 7 * onda(t, 0.372, 0.526);
      b.rotation.y += 0.16 * h;
      break;
    case 'fionda': {
      const d = 76 * onda(t, 0.239, 0.489) - 12 * sin(t * 79) * onda(t, 0.488, 0.764);
      b.scale.z += d / 155;
      b.position.z += d * 0.5;
      c.position.z += d;
      break;
    }
    case 'chianti':
      c.rotation.z += 0.13 * sin(23 * t) * h + 0.28 * u;
      b.position.y += 17 * i + 49 * g * onda(t, 0.459, 0.71) + 41 * v;
      b.position.z -= 7 * i + 22 * g * onda(t, 0.459, 0.71) + 16 * v;
      b.rotation.y += giro * scatto(t, 0.215, 0.714);
      c.scale.setScalar(max(0.018, 1 - onda(m, 0.053, 0.47)));
      break;
    case 'balestra':
      // La corda si estende a partire dagli alloggiamenti laterali.
      b.scale.z += 0.181 * i;
      c.rotation.z += 1.15 * i;
      c.position.z += 24 * i;
      break;
    case 'brodo':
      b.position.y += 72 * i + 37 * v;
      b.position.x -= 83 * h;
      b.rotation.z += 0.29 * i + 0.443 * u;
      c.rotation.y += 0.313 * sin(12 * t) * i;
      c.scale.y *= 1 - 0.1 * f;
      break;
    // Riutilizza gli snodi anche con i gesti storici.
    case 'uvetta':
      ruota(kit, k, -0.71 * h + 0.8 * u + 0.19 * a);
      break;
    case 'caffe':
      ruota(kit, k, -1.22 * windowed(r, 0.28, 0.47, 0.621, 0.77) + 0.45 * f - 0.37 * i);
      break;
    case 'fagioli':
      ruota(kit, k, -0.71 * u + 0.16 * f - 0.363 * i);
      break;
    case 'mortadella':
      c.rotation.z += giro * (scatto(m, 0, 0.467) + scatto(t, 0.235, 0.68));
      break;
  }
}
