// La prima affettata arriva durante la sirena. L'ultima tocca l'orda
// all'istante del danno, 5,1 secondi prima della fine del numero.
// Si ricavano tempo e traiettoria dai dati già condivisi dai client.
// Non si generano proiettili né si modifica il generatore di gameplay.
const { sin, cos, min, max } = Math;
export function affettata(vassoio, attori, tempo, densita, occhio) {
  const age = 8.4 - tempo;
  if (age < 0.14 || tempo < 5.1) return 0;
  const inizio = vassoio.n;
  for (let i = 0; i < attori.length && vassoio.n < vassoio.max; i++) {
    const a = attori[i];
    if (a.dead || a.layer < 0 || a.echo) continue;
    const dx = occhio.x - a.x,
      dz = occhio.z - a.z;
    const distanza = dx * dx + dz * dz;
    if (distanza > 150 * 150) continue;
    const id = (a.serialNo ?? i) + 1;
    const u = ((id * 37) % 101) / 101,
      fase = id * 2.399963;
    if (!a.boss && u > min(1, 0.125 + densita * 1.08)) continue;
    // Fette più piccole in avanscoperta, a ventaglio.
    const precoce = age < 1.87;
    const fine = precoce ? 1.87 : 3.3;
    const start = precoce ? 0.14 + 0.49 * u : 1.87 + 0.29 * (1 - u);
    const f = (age - start) / (fine - start);
    if (f <= 0) continue;
    const fade = min(1, 8 * f, precoce ? max(0, 9 * (1 - f)) : 1);
    const scale = (a.boss ? 4.8 : precoce ? 1.55 + 0.76 * u : 2.32 + u) * fade;
    const vento = (1 - f) * (precoce ? 4.9 : 3.5);
    const x = a.x + vento * (cos(fase) + sin(fase + f * 6.3) * 0.28) + (precoce ? 1.7 * cos(fase) : 0);
    const z = a.z + vento * (sin(fase) + cos(fase + f * 6.3) * 0.33) + (precoce ? 1.7 * sin(fase) : 0);
    const y =
      a.y + (precoce ? 0.08 : (a.scale || 1) * 1.52) + (1 - f * f) * (precoce ? 10 + 3 * u : 13 + 4 * u);
    // La prima fila svolazza, la seconda si dispone di piatto all'impatto.
    const rot = 1.57 + (1 - f) * ((fase % 6.28) + f * 6.8);
    vassoio.at(x, y, z, fase + 1.8 * f, scale, scale, scale, rot, age * 3.8 + u);
  }
  return vassoio.n - inizio;
}
