import { MathUtils } from 'three';
export function suoloLuco() {
  const { clamp } = MathUtils;
  const grid = Array.from({ length: 100 * 90 }, () => []);
  function terrain(obj) {
    const pos = obj.geometry.attributes.position.array,
      ids = obj.geometry.index.array;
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
      const t = [ax, az, ay, ex, ez, fx, fz, 1 / d, pos[b + 1] - ay, pos[c + 1] - ay, obj.material.name];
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
          if (i >= 0 && j >= 0 && i < 100 && j < 90) grid[i + 100 * j].push(t);
      }
    }
  }
  function alt(x, z, mat = false) {
    x = clamp(x, -999.97, 999.97);
    z = clamp(z, -849.97, 949.97);
    const box = grid[Math.floor((x + 1000) / 20) + 100 * Math.floor((z + 850) / 20)];
    for (const t of box) {
      const dx = x - t[0],
        dz = z - t[1],
        u = (dx * t[6] - t[5] * dz) * t[7],
        w = (t[3] * dz - dx * t[4]) * t[7];
      if (u >= -0.0002 && w >= -0.0002 && u + w <= 1.0002) return mat ? t[10] : t[2] + u * t[8] + w * t[9];
    }
    return 0;
  }
  return { terrain, alt };
}
