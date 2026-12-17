// I dettagli permanenti visibili sugli altri operatori entrano in un
// singolo intero. Le foto e il contenuto del diario restano privati.
export function aspetto(s) {
  const d = s.gruppo || {},
    p = d.pezzi || [];
  return (
    ((d.barca || 0) & 15) |
    ((p[0] || 0) << 4) |
    ((p[1] || 0) << 6) |
    ((p[2] || 0) << 8) |
    ((p[3] || 0) << 10) |
    ((p[4] || 0) << 12) |
    ((d.yogurt || 0) << 14) |
    (+!!d.santino << 16) |
    (+!!d.dente << 17) |
    (+!!s.alt << 18) |
    (+!!d.gancio << 19) |
    ((d.dado || 0) << 20) |
    (Math.min(31, Math.round((d.giri || 0) * 0.1)) << 25)
  );
}
export function configura(v) {
  return {
    barca: v & 15,
    pezzi: [(v >> 4) & 3, (v >> 6) & 3, (v >> 8) & 3, (v >> 10) & 3, (v >> 12) & 3],
    yogurt: (v >> 14) & 3,
    santino: (v >> 16) & 1,
    dente: (v >> 17) & 1,
    alt: (v >> 18) & 1,
    gancio: (v >> 19) & 1,
    dado: (v >> 20) & 31,
    giri: ((v >> 25) & 31) * 10,
  };
}
