// Sistema locale di Luco. Fit quadratico WGS84 → EPSG:3003 limitato all'area di gioco.
// Campioni PROJ su una griglia 31×31 attorno a 44.000130, 11.396039.
// X = E - 1692132.6055256147, Z = 4874694.635620228 - N (metri).
export function puntoLuco(testo) {
  const m = testo.trim().match(/^(\d{1,2}(?:[.,]\d+)?)\s*(?:[,;]|\s)\s*(\d{1,2}(?:[.,]\d+)?)$/);
  if (!m) return null;
  const lat = Number(m[1].replace(',', '.'));
  const lon = Number(m[2].replace(',', '.'));
  const a = lon - 11.396039;
  const b = lat - 44.00013;
  if (Math.abs(a) > 0.014 || Math.abs(b) > 0.01) return null;
  const x = a * (80178.005524 + 1.050178 * a - 1349.11306 * b) - b * (3228.10552 + 29.408514 * b);
  const z = -a * (2330.197515 + 486.930692 * a + 2.910102 * b) - b * (111073.441293 + 8.055519 * b);
  if (x < -1000 || x >= 1000 || z < -850 || z >= 950) return null;
  return { x, z, lat, lon };
}
