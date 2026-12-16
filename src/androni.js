// Coordinate locali X est, Z sud. Gli archi seguono due building_passage OSM.
// La griglia a passo 50 cm serve alla mappa generale. Fra le spallette la
// distanza dal centro del passaggio è continua, anche camminando in diagonale.
function interno(x, z, ax, az, dx, dz, inizio, fine, stretto) {
  const lungo = (x - ax) * dx + (z - az) * dz;
  if (lungo < inizio || lungo > fine) return;
  const lato = (x - ax) * dz - (z - az) * dx;
  const r = stretto ? 0.49 + 0.114 * Math.min(1, Math.max(0, (lungo - 1.86) / 1.36)) : 1.27;
  const bordo = Math.abs(lato + (stretto ? 0.047 : 0));
  if (bordo > r + 0.32) return;
  // Leggero invito agli estremi, dove il prospetto si apre sulla strada.
  const invito = Math.max(0, 0.48 - Math.min(lungo - inizio, fine - lungo));
  return bordo > r - 0.14 + invito * 0.65;
}
// San Pietro, loggia sul sagrato. Le due aperture condividono il vano
// retrostante. Il limite arretra a sinistra e segue i gradini a destra.
function loggia(x, z) {
  const dx = x - 135.65,
    dz = z + 101.77;
  const t = -0.37491383 * dx + 0.92705966 * dz;
  const w = -0.92705966 * dx - 0.37491383 * dz;
  if (t < -0.03 || t > 5.898 || w > 0.38 || w < -2.34) return;
  if (w < (t < 2.934 ? -1.79 : -1.1)) return true;
  if (w < 0.244 && (t < 0.53 || t > 5.338)) return true;
  if (w < 0.244 && w > -0.748 && Math.abs(t - 2.934) < 0.494) return true;
  return false;
}

export function androne(x, z) {
  if (x > 132 && x < 139 && z > -103 && z < -94) return loggia(x, z);
  if (x > -261 && x < -248 && z > -18 && z < -7)
    return interno(x, z, -259.326, -8.443, 0.76938, -0.6388, 1.29, 12.51, true);
  if (x > 131 && x < 141 && z > -117 && z < -104)
    return interno(x, z, 137.843, -114.597, -0.44756, 0.89425, 0.32, 6.86, false);
}
