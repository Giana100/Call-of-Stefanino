import { DataUtils, Vector3, PMREMGenerator } from 'three';
// Sonda rurale filtrata su sei facce. LOD0 riproduce il panorama.
// I quattro livelli seguenti integrano la distribuzione GGX sulla
// semisfera visibile, secondo la curva di rugosità del renderer.
const { min, max, floor, sin, cos, sqrt, atan2, acos, PI } = Math;
const up = new Vector3(0, 1, 0),
  cross = new Vector3(0, 0, 1);
const X = new Vector3(),
  Y = new Vector3(),
  N = new Vector3();
function face(index, u, v) {
  switch (index) {
    case 0:
      return N.set(1, -v, -u);
    case 1:
      return N.set(-1, -v, u);
    case 2:
      return N.set(u, 1, v);
    case 3:
      return N.set(u, -1, -v);
    case 4:
      return N.set(u, -v, 1);
    case 5:
      return N.set(-u, -v, -1);
  }
}
function lobe(lod, count) {
  const a = PMREMGenerator.lodToRoughness(lod, 4) ** 4;
  const out = [];
  let total = 0;
  for (let k = 0; k < count; k++) {
    const t = (k + 0.5) / count,
      z = (2 * (1 - t)) / (1 - t + a * t) - 1;
    if (z <= 0) break;
    const d = sqrt(1 - z * z),
      p = k * 2.399963229728653;
    out.push(d * cos(p), d * sin(p), z);
    total += z;
  }
  return { table: Float32Array.from(out), total };
}
export function campagna({ data, width, height }) {
  const n = [1, 72, 384, 1024, 4096].map((count, i) => lobe(i, count));
  const sum = new Float64Array(3);
  const out = new Uint16Array(6 * 3 * (128 ** 2 + 64 ** 2 + 32 ** 2 + 16 ** 2 + 8 ** 2));
  let cursor = 0;
  for (let f = 0; f < 6; f++)
    for (let lod = 0; lod <= 4; lod++) {
      const w = 128 >> lod,
        { table, total } = n[lod];
      for (let j = 0; j < w; j++)
        for (let i = 0; i < w; i++) {
          face(f, ((i + 0.5) * 2) / w - 1, ((j + 0.5) * 2) / w - 1).normalize();
          X.crossVectors(Math.abs(N.y) < 0.97 ? up : cross, N).normalize();
          Y.crossVectors(N, X);
          sum.fill(0);
          for (let k = 0; k < table.length; k += 3) {
            const x = table[k],
              y = table[k + 1],
              z = table[k + 2];
            const a = x * X.x + y * Y.x + z * N.x,
              b = x * X.y + y * Y.y + z * N.y,
              c = x * X.z + y * Y.z + z * N.z;
            const u = (0.5 + atan2(c, a) / (2 * PI)) * width - 0.5,
              v = max(0, min(height - 1.001, (acos(min(1, max(-1, b))) * height) / PI - 0.5));
            const col = floor(u),
              row = floor(v),
              du = u - col,
              dv = v - row;
            const l = (row * width + ((col + width) % width)) * 4,
              r = (row * width + ((col + 1) % width)) * 4;
            const bottom = 4 * width;
            for (let q = 0; q < 3; q++) {
              const top = data[l + q] * (1 - du) + data[r + q] * du;
              const low = data[l + q + bottom] * (1 - du) + data[r + q + bottom] * du;
              sum[q] += min(64, top * (1 - dv) + low * dv) * z;
            }
          }
          for (let q = 0; q < 3; q++) out[cursor++] = DataUtils.toHalfFloat(sum[q] / total);
        }
    }
  return new Uint8Array(out.buffer);
}
