import { MathUtils } from 'three';
export function suoloLuco() {
  const { clamp } = MathUtils;
  const grid = Array.from({ length: 100 * 90 }, () => []);
  // Le celle referenziano una sola copia dei coefficienti. Ogni blocco
  // appartiene a un materiale. Float64 conserva l'aritmetica delle quote
  // sia nel browser sia nella simulazione condivisa.
  const blocks = [],
    names = [];
  const size = 65536,
    stride = 10;
  function terrain(obj) {
    const pos = obj.geometry.attributes.position.array,
      ids = obj.geometry.index.array;
    let base,
      data,
      used = size;
    for (let n = 0; n < ids.length; n += 3) {
      const a = 3 * ids[n],
        b = 3 * ids[n + 1],
        c = 3 * ids[n + 2];
      const ax = pos[a],
        ay = pos[a + 1],
        az = pos[a + 2],
        bx = pos[b],
        bz = pos[b + 2],
        cx = pos[c],
        cz = pos[c + 2];
      const ex = bx - ax,
        ez = bz - az,
        fx = cx - ax,
        fz = cz - az,
        d = ex * fz - fx * ez;
      // I raccordi sottili tra materiali sono triangoli validi. Scartare soltanto
      // i lati collineari evita di perdere la quota lungo marciapiedi e argini.
      if (d === 0) continue;
      if (used === size) {
        base = blocks.length * size;
        data = new Float64Array(stride * Math.min(size, (ids.length - n) / 3));
        blocks.push(data);
        names.push(obj.material.name);
        used = 0;
      }
      const k = used * stride,
        id = base + used++;
      data[k] = ax;
      data[k + 1] = az;
      data[k + 2] = ay;
      data[k + 3] = ex;
      data[k + 4] = ez;
      data[k + 5] = fx;
      data[k + 6] = fz;
      data[k + 7] = 1 / d;
      data[k + 8] = pos[b + 1] - ay;
      data[k + 9] = pos[c + 1] - ay;
      for (
        let i = Math.floor((Math.min(ax, bx, cx) + 1000) / 20);
        i <= Math.floor((Math.max(ax, bx, cx) + 1000) / 20);
        i++
      ) {
        for (
          let j = Math.floor((Math.min(az, bz, cz) + 850) / 20);
          j <= Math.floor((Math.max(az, bz, cz) + 850) / 20);
          j++
        )
          if (i >= 0 && j >= 0 && i < 100 && j < 90) grid[i + 100 * j].push(id);
      }
    }
  }
  function alt(x, z, mat = false) {
    x = clamp(x, -999.97, 999.97);
    z = clamp(z, -849.97, 949.97);
    const box = grid[Math.floor((x + 1000) / 20) + 100 * Math.floor((z + 850) / 20)];
    for (let i = 0; i < box.length; i++) {
      const id = box[i],
        block = id >>> 16,
        t = blocks[block],
        k = (id & 65535) * stride;
      const dx = x - t[k],
        dz = z - t[k + 1],
        u = (dx * t[k + 6] - t[k + 5] * dz) * t[k + 7],
        w = (t[k + 3] * dz - dx * t[k + 4]) * t[k + 7];
      if (u >= -0.0002 && w >= -0.0002 && u + w <= 1.0002)
        return mat ? names[block] : t[k + 2] + u * t[k + 8] + w * t[k + 9];
    }
    return 0;
  }
  return { terrain, alt };
}
