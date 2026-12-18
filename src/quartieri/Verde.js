import geo from '../geo.json' with { type: 'json' };
import { seme, tono, cotto, ghisa, lati } from './Prospetti.js';
const { sin, cos, abs, max, ceil, floor, PI } = Math;

// Piccole lame ripiegate su una nervatura. I lobi intercettano la luce
// su entrambe le facce e usano la traslucenza delle chiome del paese.
function foglia(g, x, y, z, ang, r, dy, col) {
  const dx = r * cos(ang),
    dz = r * sin(ang),
    s = 0.29;
  const a = [x, y, z],
    b = [x + dx * 0.45 - dz * s, y + dy * 0.54, z + dz * 0.45 + dx * s],
    c = [x + dx, y + dy, z + dz],
    d = [x + dx * 0.45 + dz * s, y + dy * 0.54 + 0.018, z + dz * 0.45 - dx * s];
  g.tri(a, b, c, col);
  g.tri(a, c, d, tono(col, 0.84));
}
function corolla(g, x, y, z, col, r) {
  for (let j = 0; j < 5; j++) {
    const a = (j * 2 * PI) / 5;
    g.tri(
      [x, y - 0.011, z],
      [x + r * cos(a - 0.535), y, z + r * sin(a - 0.535)],
      [x + r * cos(a + 0.535), y + 0.009, z + r * sin(a + 0.535)],
      col,
    );
  }
}
export function ciuffo(f, x, y, z, r, rand, fiore = null) {
  const g = f.strato('Siepe', 1),
    l = f.strato('Siepe', 2);
  for (let j = 0; j < 17; j++) {
    const a = j * 2.4;
    const d = r * (0.24 + 0.55 * rand()),
      dy = r * (0.3 + rand() * 0.87);
    const u = x + d * cos(a),
      v = z + d * sin(a),
      h = y + dy;
    const verde = tono(j % 2 ? 0x51662a : 0x596938, 0.71 + 0.52 * rand());
    foglia(g, x, y, z, a, d, dy, verde);
    for (let i = 0; i < 5; i++)
      foglia(g, u, h, v, a + i * 2.41, r * (0.22 + 0.298 * rand()), r * (rand() - 0.42) * 0.63, verde);
    if (fiore && j % 3 === 0) {
      const yy = h + 0.056;
      g.pipe([u, h, v], [u, yy, v], 0.004, 0x486128, 3);
      for (let j = 0; j < 5; j++) {
        const t = j * 2.39;
        corolla(
          l,
          u + cos(t) * 0.026,
          yy + rand() * 0.034,
          v + sin(t) * 0.026,
          tono(fiore, 0.71 + rand() * 0.42),
          0.027,
        );
      }
    }
  }
}
export function geranio(f, x, y, z = 0.372, c = 0xc83428, r = 0.22) {
  const g = f.strato('Arredo', 1);
  const rand = seme((f.id || 13) * 441 + x * 157.7);
  f.forma(g, 'vaso', [x, y, z], tono(cotto, 0.9 + rand() * 0.18), [1, 1, 1], null, 1);
  g.drum([x, y + 0.251, z], 0.156, 0.018, 0x352618, null, 10);
  ciuffo(f, x, y + 0.268, z, r, rand, c);
}
export function verde(f, x0, x1, v, prof, altezza = 0.384, c = 0x52662e, fiore = 0xe5c8ad) {
  const rand = seme((f.id || 37) * 1253 + x0 * 312 + v * 39);
  const s = f.strato('Siepe', 1),
    t = f.strato('Siepe', 2);
  const n = ceil((x1 - x0) * 9.25);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i + rand()) * (x1 - x0)) / n,
      z = v + prof * (rand() - 0.5);
    if (!['Campo', 'Campagna'].includes(f.suolo(x, z))) continue;
    const y = f.locale(x, z) - 0.024;
    const dx = 0.114 * rand() - 0.075,
      dz = 0.11 * rand() - 0.065;
    const h = altezza * (0.46 + rand() * 0.79) * (0.82 + 0.186 * sin(x * 3.34 + z));
    const col = tono(c, 0.68 + 0.54 * rand());
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4 + x;
      const d = (j + 1) * 0.13;
      foglia(
        s,
        x + dx * d,
        y + h * d,
        z + dz * d,
        a,
        h * (0.25 + 0.33 * rand()),
        h * (0.067 + 0.36 * rand()),
        col,
      );
      foglia(t, x, y, z, a, h * 0.44, h * (0.22 + rand() * 0.42), tono(c, 1.18));
    }
    if (i % 3 === 0 && fiore) {
      t.tri([x - 0.008, y, z], [x + 0.0086, y, z], [x + dx, y + h + 0.018, z + dz], c);
      corolla(t, x + dx, y + h, z + dz, i % 5 ? fiore : 0xeacc74, 0.035);
    }
  }
}
// Lastre a correre, appoggiate ai quattro vertici. Le poche tolleranze
// di quota sono inferiori a un gradino e non modificano il DTM fisico.
export function lastre(f, u0, u1, v0, v1, passo = 0.423, base = 0xb3a68d) {
  const g = f.strato('Marciapiedi'),
    rand = seme((f.id || 413) * 17);
  const n = ceil((u1 - u0) / passo),
    m = ceil((v1 - v0) / (passo * 0.81));
  const w = (u1 - u0) / n,
    h = (v1 - v0) / m;
  const vert = (x, z, alto) => [x, f.locale(x, z) + alto, z];
  f.lastra(u0, u1, v0, v1);
  for (let j = 0; j < m; j++) {
    for (let i = 0; i <= n; i++) {
      const a = max(u0, u0 + (i - (j % 2) * 0.5) * w),
        b = Math.min(u1, u0 + (i + 1 - (j % 2) * 0.5) * w);
      if (b - a < 0.04) continue;
      const v = v0 + j * h,
        V = v + h;
      const d = 0.031 + 0.003 * rand(),
        t = 0.003;
      const p = vert(a + t, v + t, d),
        q = vert(a + t, V - t, d),
        r = vert(b - t, V - t, d),
        s = vert(b - t, v + t, d);
      g.quad(p, q, r, s, tono(base, (j === m - 1 ? 0.84 : 0.937) + rand() * 0.112));
      if (j === m - 1) g.quad(vert(a, V, d - 0.13), vert(b, V, d - 0.13), r, q, tono(base, 0.86));
    }
  }
}
export function tettoia(f, x, y, w, d, rosso = 0x844336, crema = 0xd5c39f) {
  const g = f.strato(),
    n = ceil(w / 0.234);
  const a = w / n;
  for (let i = 0; i < n; i++) {
    const u = x + (i + 0.5 - n * 0.5) * a,
      col = i % 2 ? crema : rosso;
    g.box([u, y - d * 0.181, d * 0.5], [a + 0.001, 0.032, d * 1.064], col, [0.347, 0, 0]);
    g.box([u, y - d * 0.36 - 0.071, d], [a - 0.002, 0.143, 0.028], tono(col, 0.906));
  }
  for (const e of lati) {
    const u = x + e * (w * 0.5 - 0.062);
    g.beam([u, y - 0.057, 0.137], [u, y - d * 0.36 - 0.03, d], 0.051, 0.048, ghisa);
    g.beam([u, y - 0.748, 0.129], [u, y - d * 0.36 - 0.03, d - 0.107], 0.037, 0.031, ghisa);
  }
  f.ombra(x, y, w, 0.18, 0.749, 'gronda');
}

// I ciuffi seguono le siepi esistenti. Nessuna chiusura aggiunta sui passi carrabili.
export function margine(c, id, pietra = false, col = 0x4c642e) {
  const b = geo.walls.find((o) => o.id === id);
  if (!b) throw Error('Margine assente ' + id);
  const rng = seme(17 + Number(id.slice(1)));
  let dist = 0;
  for (let i = 1; i < b.p.length; i++) {
    const a = b.p[i - 1],
      z = b.p[i];
    if (Math.hypot(a[0] - z[0], a[1] - z[1]) < 0.09) continue;
    c.linea(a, z, (f) => {
      if (pietra) {
        const n = ceil(f.l / 0.617),
          w = f.l / n,
          g = f.strato('Calce', 1);
        for (let i = 0; i < n; i++) {
          const y = f.locale(i * w, 0),
            h = f.locale(i * w + w, 0);
          g.box(
            [(i + 0.5) * w, (y + h) * 0.5 + b.h - 0.018, 0],
            [Math.hypot(w, h - y) - 0.008, 0.089, 0.417],
            tono(col, 0.824 + rng() * 0.213),
            [0, 0, Math.atan2(h - y, w)],
          );
        }
      } else {
        const s = f.strato('Siepe', 1),
          t = f.strato('Siepe', 2);
        const n = ceil(f.l * 8.6);
        for (let j = 0; j < n; j++) {
          const x = ((j + rng()) * f.l) / n,
            y = f.locale(x, 0),
            h = y + b.h - 0.107 + 0.085 * sin((dist + x) * 3.955);
          const c = tono(col, 0.737 + rng() * 0.544);
          for (let k = 0; k < 5; k++) {
            const a = rng() * PI * 2,
              v = (rng() - 0.5) * 0.46;
            foglia(s, x, h - 0.087, v, a, 0.132, 0.09 + rng() * 0.205, c);
            const e = k % 2 ? 1 : -1;
            foglia(
              t,
              x,
              h - 0.67 * rng(),
              e * 0.202,
              e * 1.571 + rng() - 0.5,
              0.073 + rng() * 0.126,
              0.04 + rng() * 0.105,
              c,
            );
          }
        }
        dist += f.l;
      }
      for (const j of [-1, 1])
        verde(
          f,
          0.076,
          f.l - 0.076,
          j * 0.328,
          0.294,
          0.267,
          pietra ? 0x666833 : col,
          rng() > 0.73 ? 0xeee3c2 : null,
        );
    });
  }
}
