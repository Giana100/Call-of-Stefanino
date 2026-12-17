// Piani di finitura aggiunti al GLB dopo il rilievo. L'altezza per i
// movimenti resta quella del server. Solo i dettagli visivi usano questi strati.
const finiture = new Set(['Strade', 'Parcheggi', 'Piazze', 'Marciapiedi', 'Sentieri', 'Campo', 'Torrenti']);
export function calpestio(model, base) {
  const griglia = new Map(),
    buffer = [];
  const key = (i, j) => i * 1024 + j;
  const tile = (x) => Math.floor(x / 4);
  model.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.name.startsWith('Suolo') || !finiture.has(o.material?.name))
      return;
    // Salva il riferimento alle posizioni, che non cambiano quando
    // l'aggregatore riscrive gli indici per il LOD.
    const pos = o.geometry.attributes.position.array,
      ix = o.geometry.index.array;
    const gruppo = buffer.length;
    buffer.push({ pos, material: o.material.name });
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3,
        b = ix[t + 1] * 3,
        c = ix[t + 2] * 3;
      const x1 = pos[a],
        z1 = pos[a + 2],
        x2 = pos[b],
        z2 = pos[b + 2],
        x3 = pos[c],
        z3 = pos[c + 2];
      const det = (x2 - x1) * (z3 - z1) - (x3 - x1) * (z2 - z1);
      if (Math.abs(det) < 1e-7) continue;
      const i1 = tile(Math.min(x1, x2, x3)),
        i2 = tile(Math.max(x1, x2, x3));
      const j1 = tile(Math.min(z1, z2, z3)),
        j2 = tile(Math.max(z1, z2, z3));
      for (let i = i1; i <= i2; i++)
        for (let j = j1; j <= j2; j++) {
          const k = key(i, j);
          let cell = griglia.get(k);
          if (!cell) griglia.set(k, (cell = []));
          cell.push(gruppo, a, b, c);
        }
    }
  });
  for (const [key, list] of griglia) griglia.set(key, new Uint32Array(list));
  function superficie(x, z, material = false) {
    const cell = griglia.get(key(tile(x), tile(z)));
    if (!cell) return base(x, z, material);
    let y = base(x, z),
      nome;
    for (let j = 0; j < cell.length; j += 4) {
      const src = buffer[cell[j]],
        p = src.pos;
      const a = cell[j + 1],
        b = cell[j + 2],
        c = cell[j + 3];
      const dx = x - p[a],
        dz = z - p[a + 2],
        ux = p[b] - p[a],
        uz = p[b + 2] - p[a + 2],
        vx = p[c] - p[a],
        vz = p[c + 2] - p[a + 2];
      const div = 1 / (ux * vz - uz * vx),
        u = (dx * vz - dz * vx) * div;
      if (u < -0.0001 || u > 1.0001) continue;
      const v = (dz * ux - dx * uz) * div;
      if (v < -0.0001 || v + u > 1.0001) continue;
      const h = p[a + 1] * (1 - u - v) + p[b + 1] * u + p[c + 1] * v;
      if (h > y - 0.0002) {
        y = h;
        nome = src.material;
      }
    }
    return material ? nome || base(x, z, true) : y;
  }
  return superficie;
}
export function cresce(alt, x, z) {
  const mat = alt(x, z, true);
  return mat === 'Campagna' || mat === 'Campo';
}
export function pota(rows, alt) {
  let rimossi = 0;
  for (const lotto of rows) {
    if (lotto.ruolo !== 'prato') continue;
    const { a } = lotto;
    let end = 0;
    for (let i = 0; i < a.length; i += 16) {
      if (!cresce(alt, a[i + 12], a[i + 14])) {
        rimossi++;
        continue;
      }
      if (end !== i) a.copyWithin(end, i, i + 16);
      end += 16;
    }
    lotto.a = a.subarray(0, end);
  }
  return rimossi;
}
