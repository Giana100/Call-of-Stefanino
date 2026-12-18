// Rilievi disegnati in coordinate locali al prospetto. Il fronte guarda +Z.
// Calce, legno, porfido e vetro usano il medesimo PBR e le sonde del paese.
import { Color } from 'three';
import { smalto } from './Smalto.js';
import { pubblici } from '../notte/Piante.js';
const { sin, cos, abs, max, min, PI, round, floor, ceil } = Math;
export const nero = 0x302e2b,
  ottone = 0xa6783c,
  miele = 0xaf7951,
  legno = 0x694331,
  albume = 0xe6d8b9,
  ghisa = 0x3c3a33,
  ardesia = 0x888779,
  cotto = 0xb36544,
  pietra = 0xb7aa90,
  verde = 0x334536,
  nocciola = 0x5e3928;
export const lati = [-1, 1];
export function seme(seed) {
  let a = seed | 0;
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    return a / 4294967296;
  };
}
export const tono = (col, luce) => new Color(col).multiplyScalar(luce);
export function targhetta(f, testo, x, y, z, w, h, bg = '#e9dfc6', fg = '#2e3333', seconda = '') {
  const g = f.strato();
  g.box([x, y, z - 0.033], [w + 0.041, h + 0.04, 0.057], 0x766958);
  const o = smalto(testo, fg, bg, w, h, seconda);
  o.material.color.setRGB(0.68, 0.66, 0.64);
  f.tab(o, x, y, z, 0, 59);
}

// Sfumature di contatto sul primo metro e sotto la gronda, con pannelli
// interrompibili. I fori degli ambienti restano aperti su tutto lo spessore.
export function rivestimento(f, h, col, base = 0x9d9686, zoccolo = 0.64, opt = {}) {
  const { l, strato, locale, id, lato } = f;
  const b = pubblici.find((b) => +b.id === id && b.contrada.lato === lato);
  const vani = b?.porte ?? [];
  const g = strato(opt.mat || 'Calce');
  const da = opt.da ?? 0,
    a = opt.fino ?? l;
  const y0 = opt.basso ?? min(locale(da, 0.2), locale(a, 0.2), locale((da + a) / 2, 0.2)) - 0.26;
  const sp = opt.sp ?? 0.062;
  f.sostituisci(h - 0.012, y0, da - 0.022, a + 0.022, opt.maxV ?? 1.46, opt.minV);
  f.ombra((da + a) / 2, h + 0.17, a - da + 0.72, 0.47, 0.66, 'gronda');
  const xs = Array.from(new Set([da, ...vani.flatMap((o) => [o.u - o.hw, o.u + o.hw]), a])).sort(
    (a, b) => a - b,
  );
  for (let i = 1; i < xs.length; i++) {
    const ul = xs[i - 1],
      ur = xs[i],
      xm = (ul + ur) / 2;
    const vano = vani.find((o) => abs(o.u - xm) < o.hw);
    const z = opt.zoccoloQuota ?? max(locale(da, 0.3), locale(a, 0.3)) + zoccolo;
    const tramo = (lo, hi, t, d, relief = 0) => {
      const y = hi - lo;
      if (y < 0.001) return;
      const q = g.c.length;
      g.box([xm, (lo + hi) * 0.5, sp - d * 0.5 + relief], [ur - ul, y, d], t);
      for (let v = q; v < g.c.length; v += 3) {
        const u = g.v[v],
          h0 = g.v[v + 1];
        const k =
          (h0 < z - 0.005 ? 0.59 : h0 >= h - 0.011 ? 0.705 : 1) * (1 - (0.082 * abs(u - l * 0.5)) / l);
        g.c[v] *= k;
        g.c[v + 1] *= k;
        g.c[v + 2] *= k;
      }
    };
    const bandas = (lo, hi) => {
      if (!zoccolo) {
        tramo(lo, hi, col, 0.085);
        return;
      }
      tramo(lo, min(z, hi), base, 0.083, 0.033);
      tramo(max(lo, z), hi, col, 0.085);
      if (lo < z && hi >= z) tramo(z - 0.043, z, tono(base, 1.21), 0.048, 0.051);
    };
    if (vano) {
      if (vano.low > 0) bandas(y0, vano.low - 0.002);
      bandas(vano.h, h);
    } else bandas(y0, h);
  }
  g.fondo16 = g.v.length;
}
export function tubo(f, x, top, color = 0x624638) {
  const g = f.strato('Ferro'),
    y = f.locale(x, 0.205);
  g.pipe([x, y - 0.086, 0.161], [x, top - 0.303, 0.161], 0.054, color, 9);
  g.pipe([x, top - 0.303, 0.161], [x, top - 0.116, 0.326], 0.054, color, 9);
  g.pipe([x, y - 0.06, 0.161], [x, y + 1.13, 0.161], 0.066, 0x514940, 9);
  for (let h = y + 1.14; h < top - 0.38; h += 1.93) {
    g.pipe([x, h - 0.057, 0.161], [x, h + 0.046, 0.161], 0.067, tono(color, 0.69), 8);
    g.box([x, h, 0.118], [0.118, 0.046, 0.171], color);
  }
}
export function cantonale(f, x, h, w = 0.47, c = pietra) {
  const g = f.strato('Calce'),
    b = f.locale(x, 0.2) + 0.518,
    n = round((h - b) / 0.34),
    a = (h - b) / n;
  for (let i = 0; i < n; i++) {
    const d = w * (i % 2 ? 1 : 0.89);
    g.box(
      [x < 0.1 ? d / 2 : x - d / 2, b + (i + 0.5) * a, 0.087],
      [d, a - 0.012, 0.104],
      tono(c, 0.88 + 0.1 * sin(i * 0.737)),
    );
  }
}
// Sottogronda e prima fila di coppi. Profilo e inclinazione riletti dal
// piano triangolato, anche al timpano. Scarta bordi di falda discontinui.
export function gronda(
  f,
  { da = 0.06, a = f.l - 0.06, prof = 0.321, fascia = true, corona = false, legname = 0x573825 } = {},
) {
  const { strato, tetto, forma } = f;
  const g = strato('Arredo', 1),
    r = strato('Arredo', 2);
  const n = max(2, round((a - da) / 0.258)),
    w = (a - da) / n;
  const quota = (u) => {
    const t = tetto(u, 0.036),
      t1 = tetto(u, -0.21);
    return !Number.isFinite(t) || !Number.isFinite(t1) || abs(t - t1) > 0.199
      ? null
      : t + ((t - t1) * (prof - 0.036)) / 0.246;
  };
  const rand = seme(f.id * 101 + f.lato);
  let last = null;
  for (let i = 0; i < n; i++) {
    const u = da + w * (i + 0.5),
      h = quota(u);
    if (h == null || h < 2.26 || h > f.h + 5) {
      last = null;
      continue;
    }
    const variante = rand();
    const colore = tono(
      variante < 0.262 ? 0x954e36 : variante > 0.75 ? 0xc77b56 : 0xad5e40,
      0.8 + rand() * 0.28,
    );
    const dy = (tetto(u, -0.21) - tetto(u, 0.036)) / 0.246;
    forma(
      r,
      'coppo',
      [u, h + 0.022, prof + 0.042],
      colore,
      [min(1.12, w / 0.244), 0.91, 0.91],
      [dy * 0.091 - 0.237 * (1 - dy / 0.3), 0, 0],
      1,
    );
    const dx = w * 0.53,
      pendenza = 1 + 0.14 * rand();
    if (i % 2 === 0) g.box([u, h - 0.188, prof * 0.5], [0.105, 0.134, prof + 0.068], legname, [dy, 0, 0]);
    const p = quota(u - dx) ?? h,
      q = quota(u + dx) ?? h;
    if (max(abs(p - h), abs(q - h)) > 0.258) {
      last = null;
      continue;
    }
    const bas = 0.12;
    g.quad(
      [u - dx, p - bas, prof],
      [u - dx, p - 0.03, prof],
      [u + dx, q - 0.03, prof],
      [u + dx, q - bas, prof],
      tono(cotto, 0.77),
    );
    g.quad(
      [u + dx, q - bas, prof],
      [u + dx, q - 0.03, prof],
      [u - dx, p - 0.03, prof],
      [u - dx, p - bas, prof],
      tono(cotto, 0.86),
    );
    if (fascia)
      g.box([u, h - 0.036, prof * 0.5], [w + 0.009, 0.078, prof + 0.015], tono(cotto, 0.75 * pendenza), [
        dy,
        0,
        Math.atan2(q - p, w),
      ]);
    if (last && abs(last[1] - h) < 0.275 && abs(dy) > 0.087) {
      g.beam(
        [last[0], last[1] - 0.106, prof + 0.033],
        [u, h - 0.106, prof + 0.033],
        0.084,
        0.118,
        0x553c2d,
      );
    }
    last = [u, h];
  }
  if (corona) {
    const t = tetto((da + a) * 0.5, 0.025) - 0.352;
    if (Number.isFinite(t))
      forma(f.strato('Calce'), 'cimasa', [(da + a) / 2, t, 0.04], 0xcfb993, [a - da, 0.99, 0.89]);
  }
}
function vetro(f, x, y, w, h, d, rosa = false) {
  const z = f.strato('Finestre di contrada');
  const g = f.strato('Arredo', 1);
  z.box([x, y, d], [w, h, 0.017], rosa ? 0x6b6353 : 0x435459);
  const n = 1 + (Math.floor(x * 1.51 + y * 13) % 2 === 0 ? 0 : 1);
  for (const s of lati) {
    for (let j = 0; j < n; j++) {
      const u = x + s * (w * 0.406 - j * 0.067);
      g.box([u, y, d + 0.013], [0.064, h - 0.071, 0.009], tono(rosa ? 0x998168 : 0x6f726b, 1 - 0.216 * j));
    }
  }
}
export function finestra(f, x, y, op = {}) {
  const {
    w = 1.04,
    h = 1.49,
    legno: col = nocciola,
    cornice = 0xcabc9e,
    serr = 0x534335,
    stato = 'aperta',
    inferriata = false,
    front = 0.061,
    capitello = false,
    terra = false,
    ring = false,
  } = op;
  const k = f.strato('Calce'),
    p = f.strato('Portoni'),
    g = f.strato('Arredo', 1),
    a = f.strato('Arredo'),
    d = front;
  const base = y - h * 0.5;
  f.ombra(x, y, w + 0.174, h + 0.195, 0.214, 'finestra');
  k.box([x, y, d + 0.018], [w + 0.208, h + 0.222, 0.062], cornice);
  k.box([x, y, d + 0.05], [w + 0.037, h + 0.048, 0.022], 0x3b342a);
  if (capitello)
    f.forma(k, 'cimasa', [x, y + h / 2 + 0.092, d], tono(cornice, 1.055), [w + 0.375, 0.71, 0.94]);
  if (!terra) {
    k.box([x, base - 0.065, d + 0.081], [w + 0.304, 0.11, 0.243], tono(cornice, 0.911));
    k.box([x, base - 0.13, d + 0.052], [w + 0.19, 0.031, 0.154], tono(cornice, 0.633));
  }
  if (stato !== 'chiusa') {
    vetro(f, x, y, w - 0.052, h - 0.063, d + 0.067, ring);
    for (const e of [-1, 0, 1])
      p.box([x + e * (w * 0.5 - 0.031), y, d + 0.102], [e ? 0.059 : 0.069, h, 0.063], serr);
    for (const e of lati) p.box([x, y + e * (h * 0.5 - 0.038), d + 0.103], [w, 0.076, 0.064], serr);
    for (const yy of h > 1.86 ? [y - 0.33, y + 0.33] : [y - 0.08])
      p.box([x, yy, d + 0.096], [w, 0.037, 0.049], serr);
  }
  if (stato !== 'nuda') {
    const aperta = stato !== 'chiusa',
      ancho = 0.489 * w;
    for (const e of lati) {
      const u = x + e * (aperta ? 0.5 * w + ancho * 0.5 + 0.073 : ancho * 0.511);
      const z = aperta ? d + 0.105 : d + 0.098;
      p.box([u, y, z], [ancho, h, 0.064], tono(col, 0.883));
      for (const s of lati) {
        p.box([u + s * (ancho * 0.5 - 0.03), y, z + 0.035], [0.059, h, 0.035], col);
        p.box([u, y + s * (h * 0.5 - 0.057), z + 0.035], [ancho, 0.104, 0.035], col);
        g.box(
          [u - e * ancho * 0.22, y + s * (h * 0.5 - 0.128), z + 0.06],
          [ancho * 0.54, 0.033, 0.015],
          ghisa,
        );
      }
      p.box([u, y + 0.019, z + 0.041], [ancho, 0.077, 0.036], col);
      if (!inferriata) {
        const n = max(4, round(h / 0.088));
        for (let j = 1; j < n - 1; j++)
          g.box(
            [u, base + ((j + 0.5) * h) / n, z + 0.043],
            [ancho - 0.115, (h / n) * 0.86, 0.029],
            tono(col, 1.08),
            [0.39, 0, 0],
          );
      }
    }
  }
  if (inferriata) {
    for (let j = -3; j <= 3; j++) a.box([x + j * w * 0.128, y, d + 0.19], [0.023, h + 0.037, 0.022], ghisa);
    for (const t of [-0.36, 0, 0.36]) a.box([x, y + t * h, d + 0.196], [w + 0.044, 0.021, 0.029], nero);
  }
}
export function portone(
  f,
  x,
  y,
  w = 1.41,
  h = 2.11,
  col = legno,
  arco = false,
  cornice = pietra,
  serranda = false,
) {
  const k = f.strato('Calce'),
    g = f.strato('Portoni'),
    l = f.strato('Arredo', 1),
    p = f.strato();
  const m = y + h * 0.5;
  f.ombra(x, m, w + 0.332, h + 0.219, 0.169, 'porta');
  k.box([x, m, 0.088], [w + 0.39, h, 0.108], cornice);
  g.box([x, m, 0.148], [w, h, 0.036], tono(col, 0.61));
  const n = serranda ? 16 : 8;
  for (let j = 0; j < n; j++) {
    g.box(
      serranda ? [x, y + ((j + 0.5) * h) / n, 0.175] : [x + ((j + 0.5) / n - 0.5) * w, m, 0.175],
      serranda ? [w, h / n - 0.009, 0.042] : [w / n - 0.006, h, 0.046],
      tono(col, 0.86 + 0.156 * sin(j * 35)),
    );
  }
  if (!serranda) {
    for (const e of lati) {
      const u = x + e * w * 0.243;
      for (let j = 0; j < 3; j++) {
        g.box([u, y + ((j + 0.5) * h) / 3, 0.195], [w * 0.397, h * 0.28, 0.04], tono(col, 0.65));
        g.box([u, y + ((j + 0.5) * h) / 3, 0.224], [w * 0.341, h * 0.238, 0.027], tono(col, 1.026));
      }
      p.drum([x + e * 0.101, y + 1, 0.244], 0.046, 0.059, ottone, [PI / 2, 0, 0], 8);
      for (const v of [0.267, h - 0.304])
        l.box([x + e * w * 0.415, y + v, 0.228], [w * 0.127, 0.053, 0.033], ghisa);
    }
  }
  if (arco) {
    const r = w * 0.5,
      scala = w / 1.4;
    for (let j = 0; j < 13; j++) {
      const a = (j * PI) / 13,
        b = a + PI / 13;
      f.forma(
        k,
        'ghiera',
        [x, y + h, 0.066],
        tono(cornice, 0.96 + 0.055 * cos(j * 18)),
        [scala, scala, 1],
        [0, 0, a],
      );
      p.tri(
        [x, y + h - 0.02, 0.154],
        [x + r * cos(a), y + h + r * sin(a), 0.154],
        [x + r * cos(b), y + h + r * sin(b), 0.154],
        tono(col, 0.68),
      );
      if (j % 2 === 0)
        l.beam([x, y + h, 0.173], [x + r * cos(a), y + h + r * sin(a), 0.173], 0.036, 0.04, col);
    }
    k.box([x, y + h + r + 0.112, 0.158], [0.171, 0.29, 0.149], tono(cornice, 1.13));
  } else k.box([x, y + h + 0.085, 0.106], [w + 0.39, 0.174, 0.139], cornice);
  p.box([x, y - 0.065, 0.183], [w + 0.196, 0.121, 0.317], pietra);
}
export function balcone(f, x, y, w = 2.82, d = 1.05, barocco = false, c = 0xb8a891) {
  const g = f.strato('Calce'),
    p = f.strato('Ferro'),
    l = f.strato('Arredo', 1);
  f.ombra(x, y - 0.12, w - 0.038, 0.273, 0.612, 'finestra');
  g.box([x, y - 0.113, d * 0.5], [w, 0.171, d], tono(c, 0.79));
  g.box([x, y - 0.026, d * 0.5], [w + 0.062, 0.052, d + 0.048], c);
  for (const e of lati) {
    f.forma(g, 'mensola', [x + e * w * 0.336, y - 0.146, 0.046], tono(c, 0.935), [0.99, 0.86, d * 1.07]);
    for (let j = 0; j < 6; j++)
      p.box([x + e * (w / 2 - 0.057), y + 0.473, (d * (j + 0.5)) / 6], [0.024, 0.907, 0.024], ghisa);
    p.box([x + e * (w / 2 - 0.057), y + 0.087, d / 2], [0.041, 0.042, d], ghisa);
    p.box([x + e * (w / 2 - 0.057), y + 0.91, d / 2], [0.062, 0.063, d], nero);
  }
  for (const v of [0.076, 0.915]) p.box([x, y + v, d - 0.043], [w, v < 0.2 ? 0.038 : 0.058, 0.056], ghisa);
  const n = round(w / 0.156);
  for (let i = 0; i <= n; i++) {
    const u = x + (i / n - 0.5) * (w - 0.114);
    if (barocco) f.forma(p, 'pancia', [u, y + 0.074, d - 0.048], ghisa, undefined, null, 1);
    else p.box([u, y + 0.476, d - 0.036], [0.022, 0.904, 0.025], ghisa);
    if (i % 2 === 1 && barocco)
      f.forma(l, 'voluta', [u, y + 0.53, d + 0.063], ghisa, [0.761, 0.981, 0.8], null, 1);
  }
  for (const e of lati) {
    const u = x + e * (w / 2 - 0.057);
    p.box([u, y + 0.485, d - 0.043], [0.051, 0.944, 0.05], nero);
    if (barocco) f.forma(l, 'goccia', [u, y + 0.923, d - 0.043], ghisa, [0.653, 0.687, 0.653], null, 1);
  }
}
