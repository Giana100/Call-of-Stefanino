// Tracce a passo uniforme, con 54 canali interi già quantizzati. Per ogni
// intervallo sono obbligatori solo i due estremi. Un punto che cade esattamente
// sul segmento non richiede correzioni. Gli zeri contigui vengono compressi.
// Lo stesso arrotondamento intero in entrambe le direzioni rende il processo
// reversibile anche per le registrazioni con piccoli tremori.
export function interpolaChiavi(bytes, encode = false) {
  const count = (bytes.length - 216) / 54;
  if (!Number.isInteger(count) || count < 2) throw Error('Traccia danneggiata');
  let inferred = 0;
  function split(a, b) {
    if (b - a < 2) return;
    const m = (a + b) >>> 1;
    if (encode) {
      split(a, m);
      split(m, b);
    }
    for (let off = 216; off < bytes.length; off += count) {
      const guess = Math.round((bytes[off + a] * (b - m) + bytes[off + b] * (m - a)) / (b - a));
      const value = bytes[off + m];
      bytes[off + m] = encode ? value - guess : value + guess;
      if (encode && value === guess) inferred++;
    }
    if (!encode) {
      split(a, m);
      split(m, b);
    }
  }
  split(0, count - 1);
  return inferred;
}
