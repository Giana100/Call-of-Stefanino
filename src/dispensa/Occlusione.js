// Bake di Blender. Due campioni da quattro bit per byte. Le coordinate di
// stampa sono usate solo dai due inchiostri. Sulle altre superfici il primo
// canale libero porta l'ombra senza aggiungere texture o attributi.
const archivio = new Map();
let fatto = new WeakMap();
export function installaContatti(buffer) {
  const v = new DataView(buffer);
  if (v.getUint32(0) !== 0x414f4431) throw Error('Archivio ombre DISPENSA non leggibile');
  archivio.clear();
  fatto = new WeakMap();
  for (let p = 4; p < v.byteLength;) {
    const id = v.getUint16(p, true),
      profilo = v.getUint8(p + 2),
      parte = v.getUint8(p + 3);
    const vertici = v.getUint32(p + 4, true),
      facce = v.getUint32(p + 8, true),
      codice = v.getUint32(p + 12, true);
    const valori = new Uint8Array(buffer, p + 16, Math.ceil(vertici / 2));
    archivio.set((id * 8 + profilo) * 8 + parte, { vertici, facce, codice, valori });
    p += 16 + valori.length;
  }
  return archivio.size;
}
export function contatti(id, lod, i, b) {
  const rec = archivio.get((id * 8 + lod) * 8 + i);
  if (!rec || rec.vertici * 3 !== b.pos.length || rec.facce * 3 !== b.idx.length) return;
  if (fatto.has(b)) return fatto.get(b);
  let hash = 0;
  const passo = Math.max(1, Math.floor(rec.vertici / 67));
  for (let j = 0; j < rec.vertici; j += passo) {
    for (let a = 0; a < 3; a++)
      hash = (Math.imul(hash, 31) + Math.floor((b.pos[3 * j + a] + b.pivot[a]) * 8 + 0.5)) >>> 0;
  }
  // Nessuna ombra obsoleta se cambia una matrice senza rifare il bake.
  if (hash !== rec.codice) return;
  const uv = b.uv.slice();
  for (let j = 0; j < rec.vertici; j++) {
    const s = b.col[4 * j + 3];
    if (s !== 15 && s !== 31) uv[j * 2] = 4369 * ((rec.valori[j >> 1] >> ((j & 1) * 4)) & 15);
  }
  fatto.set(b, uv);
  return uv;
}
