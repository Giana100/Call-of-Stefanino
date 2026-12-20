// Le viste delle immagini sono le stesse in tutte le versioni della mappa.
// Cambiano solo i byte occupati nei relativi intervalli e le loro lunghezze.
// I riferimenti ai vertici e le superfici fisiche mantengono gli indici.
export function applicaAtlante(glb, immagini) {
  const dv = new DataView(immagini.buffer, immagini.byteOffset, immagini.byteLength);
  const tot = dv.getUint32(4, true);
  const raw = new Uint8Array(glb);
  const lung = new DataView(glb).getUint32(12, true);
  const doc = JSON.parse(new TextDecoder().decode(raw.subarray(20, 20 + lung)));
  if (dv.getUint32(0, true) !== 0x31414c54 || tot !== doc.images.length)
    throw Error('Atlante incompatibile');
  let p = 8 + 4 * tot,
    aggiorna = false;
  for (let i = 0; i < tot; i++) {
    const v = doc.bufferViews[doc.images[i].bufferView];
    const start = 28 + lung + (v.byteOffset || 0),
      n = dv.getUint32(8 + 4 * i, true);
    if (!n || n > v.byteLength || p + n > immagini.length || start + n > raw.length || v.target)
      throw Error('Immagine non valida');
    raw.set(immagini.subarray(p, p + n), start);
    p += n;
    if (n !== v.byteLength) {
      v.byteLength = n;
      aggiorna = true;
    }
  }
  if (p !== immagini.length) throw Error('Dimensioni atlante incoerenti');
  if (aggiorna) {
    const json = new TextEncoder().encode(JSON.stringify(doc));
    if (json.length > lung) throw Error('Indice atlante fuori misura');
    raw.set(json, 20);
    raw.fill(32, 20 + json.length, 20 + lung);
  }
  return glb;
}
