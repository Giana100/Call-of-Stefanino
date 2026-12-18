// Le matrici importate possono contenere più angoli di Blender sullo stesso
// punto. Ricomponiamo una cucitura solo se anche la normale compressa coincide.
// L'indice dei triangoli resta nell'ordine di disegno delle dosi.
export function rifinisci(parte, pos, n) {
  const { idx, uv, col } = parte;
  const spigoli = [];
  // Lungo i gomiti della corda e le incisioni, una media unica su tutto
  // il ventaglio può finire sotto il piano di una faccia. Separa l'angolo
  // critico mantenendo la tangente liscia sulle facce adiacenti.
  for (let k = 0; k < idx.length; k += 3) {
    const a = idx[k] * 3,
      b = idx[k + 1] * 3,
      c = idx[k + 2] * 3;
    const ax = pos[b] - pos[a],
      ay = pos[b + 1] - pos[a + 1],
      az = pos[b + 2] - pos[a + 2];
    const bx = pos[c] - pos[a],
      by = pos[c + 1] - pos[a + 1],
      bz = pos[c + 2] - pos[a + 2];
    const x = ay * bz - az * by,
      y = az * bx - ax * bz,
      z = ax * by - ay * bx;
    const d =
      x * (n[a] + n[b] + n[c]) +
      y * (n[a + 1] + n[b + 1] + n[c + 1]) +
      z * (n[a + 2] + n[b + 2] + n[c + 2]);
    if (d > 0 && d * d > 32 ** 2 * (x * x + y * y + z * z)) continue;
    const f = 127 / Math.sqrt(Math.max(x * x + y * y + z * z, 1e-24));
    for (let j = k; j < k + 3; j++) {
      const i = 3 * idx[j];
      if ((x * n[i] + y * n[i + 1] + z * n[i + 2]) * f >= 127 * 16) continue;
      spigoli.push(j, Math.round(x * f), Math.round(y * f), Math.round(z * f));
    }
  }
  let nv = pos.length / 3;
  const V = spigoli.length ? new Float32Array(3 * (nv + spigoli.length / 4)) : pos;
  const N = spigoli.length ? new Int8Array(V.length) : n;
  if (spigoli.length) {
    V.set(pos);
    N.set(n);
    for (let j = 0; j < spigoli.length; j += 4) {
      const k = spigoli[j],
        i = idx[k];
      col.push(col[i * 4], col[i * 4 + 1], col[i * 4 + 2], col[i * 4 + 3]);
      uv.push(uv[i * 2], uv[i * 2 + 1]);
      for (let c = 0; c < 3; c++) {
        V[3 * nv + c] = pos[i * 3 + c];
        N[3 * nv + c] = spigoli[j + c + 1];
      }
      idx[k] = nv++;
    }
  }
  // Indice a indirizzamento aperto. Verifica tutti gli attributi prima di
  // condividere il punto, comprese le coordinate dell'inchiostro e il materiale.
  const hash = new Uint32Array(1 << Math.ceil(Math.log2(nv * 1.68))),
    mask = hash.length - 1;
  const r = new Uint32Array(nv),
    q = new Uint32Array(nv);
  for (let k = 0; k < idx.length; k++) r[idx[k]] = 1;
  for (let i = 0; i < nv; i++) {
    if (!r[i]) continue;
    const x = V[i * 3],
      y = V[i * 3 + 1],
      z = V[i * 3 + 2];
    let h =
      (Math.imul(Math.round(x * 4096), 73856093) ^
        Math.imul(Math.round(y * 4096), 19349663) ^
        Math.imul(Math.round(z * 4096), 83492791)) &
      mask;
    while (hash[h]) {
      const j = hash[h] - 1;
      if (
        x === V[3 * j] &&
        y === V[3 * j + 1] &&
        z === V[3 * j + 2] &&
        N[3 * i] === N[3 * j] &&
        N[3 * i + 1] === N[3 * j + 1] &&
        N[3 * i + 2] === N[3 * j + 2] &&
        uv[i * 2] === uv[j * 2] &&
        uv[i * 2 + 1] === uv[j * 2 + 1] &&
        col[i * 4] === col[j * 4] &&
        col[i * 4 + 1] === col[j * 4 + 1] &&
        col[i * 4 + 2] === col[j * 4 + 2] &&
        col[i * 4 + 3] === col[j * 4 + 3]
      ) {
        r[i] = 0;
        q[i] = j + 1;
        break;
      }
      h = (h + 1) & mask;
    }
    if (r[i]) hash[h] = i + 1;
  }
  let m = 0;
  for (let j = 0; j < nv; j++)
    if (r[j]) {
      if (j !== m) {
        for (let c = 0; c < 3; c++) {
          V[m * 3 + c] = V[j * 3 + c];
          N[m * 3 + c] = N[j * 3 + c];
        }
        for (let c = 0; c < 4; c++) col[m * 4 + c] = col[j * 4 + c];
        uv[m * 2] = uv[j * 2];
        uv[m * 2 + 1] = uv[j * 2 + 1];
      }
      r[j] = m++;
    }
  for (let j = 0; j < idx.length; j++) idx[j] = r[q[idx[j]] ? q[idx[j]] - 1 : idx[j]];
  uv.length = m * 2;
  col.length = m * 4;
  // Trasferimento al worker e compressione non devono includere vertici rimossi.
  return { pos: m === nv ? V : V.slice(0, m * 3), n: m === nv ? N : N.slice(0, m * 3) };
}
