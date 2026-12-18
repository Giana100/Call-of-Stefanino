import * as T from 'three';
import { pezzi, fronte, valeri } from './parti.js';

const ottone = 0xba8a52,
  bronzo = 0x6b4b30;
function maniglia(pomo) {
  const p = pezzi();
  p.box(0, 0, 0, 0.068, 0.148, 0.022, bronzo);
  p.box(0, 0.012, 0.013, 0.056, 0.115, 0.012, ottone);
  p.asta([0, -0.026, 0.018], [0, -0.026, 0.022], 0.007, 0x291b12, 10);
  p.box(0, -0.033, 0.021, 0.009, 0.014, 0.006, 0x291b12);
  p.asta([0, 0.028, 0.014], [0, 0.028, 0.066], 0.013, ottone, 10);
  if (pomo) {
    p.ellisse(0, 0.027, 0.055, 0.036, 0.036, 0.03, ottone);
    p.forma(new T.TorusGeometry(0.057, 0.009, 6, 14), 0, -0.022, 0.08, 1, 1.07, 1, bronzo);
  } else {
    p.asta([-0.009, 0.028, 0.066], [0.116, 0.028, 0.066], 0.016, ottone, 10, 0.71);
    p.ellisse(0.111, 0.028, 0.066, 0.012, 0.012, 0.013, bronzo);
  }
  return p.unisci();
}

function portalettere() {
  const p = pezzi();
  p.box(0, 0, 0, 0.283, 0.216, 0.082, 0x705135);
  p.box(0, -0.012, 0.043, 0.264, 0.173, 0.013, 0xa07c52);
  p.box(0, 0.098, 0.017, 0.308, 0.034, 0.137, 0x5b4536, 0, 0.089);
  p.box(0, 0.043, 0.053, 0.228, 0.022, 0.012, 0x2b251c);
  p.box(0, 0.059, 0.058, 0.239, 0.018, 0.032, 0x977650, 0.0, 0.27);
  p.box(0, -0.032, 0.052, 0.119, 0.041, 0.009, 0x473f33);
  p.box(0, -0.032, 0.058, 0.105, 0.029, 0.004, 0xcbbfac);
  p.asta([0.102, -0.032, 0.055], [0.102, -0.032, 0.064], 0.011, ottone);
  return p.unisci();
}

function pulsante() {
  const p = pezzi();
  p.box(0, 0, 0, 0.096, 0.198, 0.033, 0x877256);
  p.box(0, 0.051, 0.019, 0.071, 0.062, 0.009, 0x39352b);
  for (let i = -2; i <= 2; i++) p.box(0, 0.051 + i * 0.011, 0.025, 0.068, 0.004, 0.004, 0xab926e);
  for (const s of [-0.023, -0.067]) {
    p.box(-0.009, s, 0.019, 0.048, 0.024, 0.006, 0xeddec1);
    p.asta([0.027, s, 0.017], [0.027, s, 0.032], 0.011, 0x69563d, 9, 0.86);
  }
  return p.unisci();
}
function persiana(marrone) {
  const p = pezzi(),
    legno = marrone ? 0x694532 : 0x3c5142;
  // Solo le ante piatte chiuse del vecchio atlante. Quelle spalancate
  // hanno già cardini, spalle e stecche inclinate.
  for (const s of [-1, 1]) {
    p.box(s * 0.437, 0.5, 0.006, 0.035, 0.961, 0.026, legno);
    for (const y of [0.14, 0.876]) p.box(s * 0.425, y, 0.024, 0.054, 0.032, 0.014, 0x313532);
  }
  for (let j = 0; j < 27; j++) {
    if (j === 13) continue;
    p.forma(new T.PlaneGeometry(0.842, 0.031), 0, 0.057 + j * 0.034, 0.011, 1, 1, 1, legno, 0, -0.59);
  }
  p.box(0, 0.498, 0.014, 0.862, 0.041, 0.023, legno);
  return p.unisci();
}

// Le facciate più documentate hanno pulsanti già modellati nelle finiture.
// Un'altra serie viene dal lotto istanziato del GLB. Si conservano in
// quest'ordine, prima di completare i soli ingressi ancora privi di pulsante.
export function pulsantiEsistenti(model, rows) {
  const griglia = new Map();
  const chiave = (x, z) => Math.floor(x) * 8192 + Math.floor(z);
  const stats = { fissi: 0, glb: 0, rimossi: 0, aggiunti: 0 };
  function vicino(x, y, z) {
    const id = chiave(x, z);
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const l = griglia.get(id + i * 8192 + j);
        if (l)
          for (const v of l)
            if (Math.abs(v[1] - y) < 0.41 && (v[0] - x) ** 2 + (v[2] - z) ** 2 < 0.41 ** 2) return true;
      }
    return false;
  }
  function aggiungi(x, y, z) {
    const id = chiave(x, z),
      l = griglia.get(id) || [];
    l.push([x, y, z]);
    griglia.set(id, l);
  }
  const [vx, vz] = fronte(valeri, 6.63, 0.12);
  aggiungi(vx, 4.425 + 1.61, vz);
  model.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.material.name !== 'Dettagli' || !o.name.startsWith('Finiture'))
      return;
    const p = o.geometry.attributes.position,
      ix = o.geometry.index?.array;
    if (!ix) return;
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i],
        b = ix[i + 1],
        c = ix[i + 2];
      if (Math.abs(p.getY(c) - p.getY(a) - 0.18) > 0.00035 || Math.abs(p.getY(b) - p.getY(a)) > 0.0003)
        continue;
      const dx = p.getX(b) - p.getX(a),
        dz = p.getZ(b) - p.getZ(a);
      if (Math.abs(dx * dx + dz * dz - 0.092 * 0.092) > 0.00005) continue;
      aggiungi(p.getX(a) + dx * 0.5, p.getY(a) + 0.09, p.getZ(a) + dz * 0.5);
      stats.fissi++;
    }
  });
  for (const lotto of rows) {
    if (!lotto.o.name.includes('Citofoni')) continue;
    const a = lotto.a;
    let end = 0;
    for (let j = 0; j < a.length; j += 16) {
      const x = a[j + 12],
        y = a[j + 13],
        z = a[j + 14];
      if (vicino(x, y, z)) {
        stats.rimossi++;
        continue;
      }
      aggiungi(x, y, z);
      stats.glb++;
      if (j !== end) a.copyWithin(end, j, j + 16);
      end += 16;
    }
    lotto.a = a.subarray(0, end);
  }
  return {
    stats,
    libero(x, y, z) {
      if (vicino(x, y, z)) return false;
      aggiungi(x, y, z);
      stats.aggiunti++;
      return true;
    },
  };
}

export function accessi(kit, model, rows = [], infissi) {
  const presenti = pulsantiEsistenti(model, rows);
  const pomi = kit.batch('Battenti di ottone', () => maniglia(true), 13);
  const barre = kit.batch('Maniglie di ottone', () => maniglia(false), 14);
  const posta = kit.batch('Buca della posta', portalettere, 24);
  const suono = kit.batch('Pulsanti e microfono', pulsante, 16);
  const verde = kit.batch('Doghe · verde', () => persiana(false), 18);
  const bruno = kit.batch('Doghe · noce', () => persiana(true), 18);
  const dir = new T.Vector3(),
    base = new T.Vector3();
  model.traverse((o) => {
    if (!o.isMesh || o.material.name !== 'Serramenti') return;
    const g = o.geometry,
      { position: p, uv } = g.attributes;
    if (!uv) return;
    const ids = g.index.array;
    for (let j = 0; j + 5 < ids.length; j += 6) {
      const k = ids[j],
        q = ids[j + 1],
        r = ids[j + 2];
      const a = uv.getX(k),
        b = uv.getY(k);
      // Esclude i ritagli delle ante aperte e i quad corretti a mano.
      if (Math.abs(uv.getX(q) - a) < 0.237 || b - uv.getY(r) < 0.237) continue;
      const tipo = Math.floor(a * 4) + Math.floor(b * 4) * 4;
      if (![8, 9, 2, 3].includes(tipo) && !(infissi && tipo < 8)) continue;
      base.fromBufferAttribute(p, k);
      dir.fromBufferAttribute(p, q).sub(base);
      const width = dir.length(),
        h = p.getY(r) - base.y;
      if (h < 0.56 || h > 4.2 || width < 0.46 || width > 3.4 || Math.abs(dir.y) > 0.035) continue;
      dir.normalize();
      const ux = dir.x,
        uz = dir.z;
      function place(add, u, y, d, w = 1, height = 1) {
        add(base.x + u * ux - d * uz, base.y + y, base.z + u * uz + d * ux, ux, uz, w, height, 1);
      }
      if (infissi && tipo < 8 && width <= 2.38 && h <= 2.62) {
        infissi.push({
          tipo,
          w: width,
          h,
          x: base.x + 0.5 * width * ux,
          z: base.z + 0.5 * width * uz,
          y: base.y + 0.5 * h,
          n: -uz,
          m: ux,
        });
        if (tipo !== 2 && tipo !== 3) continue;
      }
      if (tipo < 8 && tipo !== 2 && tipo !== 3) continue;
      if (tipo === 2 || tipo === 3) {
        place(tipo === 2 ? verde : bruno, 0.5 * width, 0.085 * h, 0.006, width * 0.913, h * 0.852);
        continue;
      }
      if (tipo === 8) place(barre, width * 0.584, h * 0.48, 0.056);
      else for (const s of [-1, 1]) place(pomi, (0.5 + 0.164 * s) * width, h * 0.48, 0.056);
      if (h > 1.92) {
        const offset = 0.5 * width * (tipo === 9 ? 1.82 : 1.84);
        const pos = offset + 0.207;
        if (presenti.libero(base.x + pos * ux, base.y + 1.372, base.z + pos * uz))
          place(suono, pos, 1.372, -0.012);
        const code = Math.abs(Math.floor(base.x * 83 + base.z * 47));
        if (code % 4 === 0 && width > 1.22 && Math.hypot(base.x - 64, base.z + 143) > 6)
          place(posta, offset + 0.336, 1.034, -0.031);
      }
    }
  });
  return presenti.stats;
}
