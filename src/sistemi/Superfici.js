// Collisione indipendente dai cambi di LOD. I piani provengono dai triangoli delle
// tegole del modello compresso prima che le celle riducano l'index buffer.
const { floor, min, max, abs } = Math;
const key = (x, z) => floor(x / 10) * 4096 + floor(z / 10);
export class Superfici {
  constructor(model) {
    this.grid = new Map();
    this.count = 0;
    this.decks = [];
    model.traverse((m) => {
      const villa = m.material?.name === 'Villa';
      if (!m.isMesh || m.isInstancedMesh || (!villa && m.material?.name !== 'Cotto') || !m.geometry.index)
        return;
      const g = m.geometry,
        arr = g.attributes.position,
        ids = g.index.array;
      for (let i = 0; i < ids.length; i += 3) {
        const a = ids[i],
          b = ids[i + 1],
          c = ids[i + 2];
        // La casa di via Traversi è un unico modello, inclusi i portici.
        // Si estraggono le falde. Persiane, coppi e comignoli non cambiano
        // il piano di camminata a ogni passo.
        if (villa) {
          if (min(arr.getY(a), arr.getY(b), arr.getY(c)) < 2.65) continue;
          const x = arr.getX(a),
            z = arr.getZ(a);
          const area = abs((arr.getX(b) - x) * (arr.getZ(c) - z) - (arr.getX(c) - x) * (arr.getZ(b) - z));
          if (area < 0.116) continue;
        }
        this.triangle(
          arr.getX(a),
          arr.getY(a),
          arr.getZ(a),
          arr.getX(b),
          arr.getY(b),
          arr.getZ(b),
          arr.getX(c),
          arr.getY(c),
          arr.getZ(c),
        );
      }
    });
  }
  triangle(x, y, z, x1, y1, z1, x2, y2, z2) {
    const a = x1 - x,
      b = z1 - z,
      c = x2 - x,
      d = z2 - z,
      den = a * d - b * c;
    if (abs(den) < 0.0001) return;
    const sx = ((y1 - y) * d - (y2 - y) * b) / den,
      sz = ((y2 - y) * a - (y1 - y) * c) / den;
    if (sx * sx + sz * sz > 2.12) return;
    const f = { x, y, z, sx, sz, ax: d / den, az: -c / den, bx: -b / den, bz: a / den };
    this.count++;
    for (let i = floor(min(x, x1, x2) / 10); i <= floor(max(x, x1, x2) / 10); i++)
      for (let j = floor(min(z, z1, z2) / 10); j <= floor(max(z, z1, z2) / 10); j++) {
        const k = i * 4096 + j;
        if (!this.grid.has(k)) this.grid.set(k, []);
        this.grid.get(k).push(f);
      }
  }
  tile(x, z, slope = null) {
    const row = this.grid.get(key(x, z));
    let h = -Infinity;
    if (!row) return h;
    for (const f of row) {
      const a = x - f.x,
        b = z - f.z,
        u = f.ax * a + f.az * b,
        v = f.bx * a + f.bz * b;
      if (u < -0.00005 || v < -0.00005 || u + v > 1.00005) continue;
      const y = f.y + a * f.sx + b * f.sz;
      if (y > h) {
        h = y;
        if (slope) {
          slope.x = f.sx;
          slope.z = f.sz;
        }
      }
    }
    return h;
  }
  deck(x, z, y, n, m, width, length, rise = 0) {
    const d = { x, z, y, n, m, hw: width * 0.5, hl: length * 0.5, rise, rad: (width + length) * 0.5 };
    this.decks.push(d);
    return d;
  }
  roof(x, z, slope = null) {
    let h = this.tile(x, z, slope);
    for (const d of this.decks) {
      const dx = x - d.x,
        dz = z - d.z;
      if (abs(dx) > d.rad || abs(dz) > d.rad || abs(d.m * dx - d.n * dz) > d.hw) continue;
      const t = d.n * dx + d.m * dz;
      if (abs(t) > d.hl) continue;
      const y = d.y + t * d.rise;
      if (y > h) {
        h = y;
        if (slope) {
          slope.x = d.n * d.rise;
          slope.z = d.m * d.rise;
        }
      }
    }
    return h;
  }
}
