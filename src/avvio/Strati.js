// Un solo blocco condiviso contiene i dizionari ETC1S e tutti i mip
// da 128 px fino a 1 px. Vale anche per la modalità completa.
export function basiPBR(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const first = dv.getUint32(0, true);
  const voci = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + first)));
  const map = new Map();
  let p = 4 + first;
  for (const [nome, n] of voci) {
    if (!nome.startsWith('pbr/') || map.has(nome) || !(n > 0) || p + n > buf.byteLength)
      throw Error('Indice materiali danneggiato');
    map.set(nome, buf.subarray(p, p + n));
    p += n;
  }
  if (p !== buf.byteLength) throw Error('Archivio materiali incompleto');
  return map;
}
// Per ogni canale il tratto condiviso va dai dizionari alla fine
// dei livelli a bassa risoluzione. Il resto è specifico della taglia.
export function unisciPBR(base, estensione) {
  if (!base || !estensione) return estensione || base;
  const dv = new DataView(estensione.buffer, estensione.byteOffset, estensione.byteLength);
  if (dv.getUint32(0, true) !== 0x31434d50) throw Error('Livello di dettaglio non valido');
  const n = dv.getUint32(4, true);
  if (!n || n > 24 * 1024 * 1024) throw Error('Dimensioni materiale non valide');
  const out = new Uint8Array(n);
  let dest = 0,
    src = 44;
  for (let i = 0; i < 3; i++) {
    const k = 8 + 12 * i,
      len = dv.getUint32(k, true),
      pos = dv.getUint32(k + 4, true),
      reuse = dv.getUint32(k + 8, true);
    if (pos + reuse > base.length || src + len > estensione.length || dest + len + reuse > n)
      throw Error('Materiale fuori indice');
    out.set(estensione.subarray(src, src + len), dest);
    dest += len;
    src += len;
    out.set(base.subarray(pos, pos + reuse), dest);
    dest += reuse;
  }
  if (dest + estensione.length - src !== n) throw Error('Materiale incompleto');
  out.set(estensione.subarray(src), dest);
  return out;
}
export function preparaPBR(buffers) {
  if (!buffers.has('mip')) return null;
  const base = basiPBR(buffers.get('mip'));
  buffers.delete('mip');
  for (const [nome, b] of base) buffers.set(nome, unisciPBR(b, buffers.get(nome)));
  return base;
}
