// Prospetti illustrativi. Gli assi locali u e v seguono i lati del fabbricato.
// Ogni elemento viene accodato allo stesso buffer dei muri.
export function finitureCase({ b, l, r, eave, height, box, poly, pavimento }) {
  const tipo = b.facciata;
  if (!tipo) return;
  const moderna = tipo === 'moderna';
  const calce = moderna ? 0xe6d7bc : 0xd4bd94,
    davanzale = 0xbfb4a1,
    legno = moderna ? 0x57473c : 0x4a5644;
  const ferro = 0x45413b;
  // Supporta anche i due fronti corti. Le quote basse seguono il pendio.
  function fronte(asse, verso) {
    const lungo = asse === 'u';
    const bordo = verso * (lungo ? r : l);
    function posa(x, y, z, w, h, d, col) {
      if (lungo) box(x, y, bordo + verso * z, w, h, d, col);
      else box(bordo + verso * z, y, x, d, h, w, col);
    }
    function quota(x) {
      return lungo ? pavimento(x, bordo) : pavimento(bordo, x);
    }
    function finestra(x, y, ampia = 1.08, h = 1.42, scuri = true) {
      const w = ampia;
      posa(x, y, 0.013, w + 0.18, h + 0.18, 0.07, calce);
      posa(x, y, 0.047, w + 0.06, h + 0.06, 0.045, 0x332e27);
      posa(x, y, 0.074, w - 0.082, h - 0.07, 0.02, 0x455156);
      posa(x, y - 0.22 * h, 0.088, w - 0.082, 0.49 * h, 0.014, 0x333b3b);
      for (const k of [-1, 1]) {
        posa(x + k * (w * 0.435), y, 0.09, 0.085, h - 0.13, 0.025, 0x9a9480);
        if (!scuri) continue;
        const sx = x + k * w * 0.787;
        posa(sx, y, 0.065, w * 0.438, h + 0.016, 0.081, legno);
        for (let j = -4; j <= 4; j++) posa(sx, y + j * h * 0.098, 0.113, w * 0.355, 0.026, 0.025, 0x343834);
        for (const k0 of [-1, 1]) posa(sx - k * k0 * w * 0.187, y, 0.11, 0.03, h, 0.024, legno);
      }
      posa(x, y, 0.109, 0.045, h, 0.03, legno);
      posa(x, y + 0.058, 0.103, w, 0.042, 0.025, legno);
      posa(x, y - h / 2 - 0.091, 0.119, w + 0.3, 0.116, 0.334, davanzale);
      posa(x, y + h / 2 + 0.083, 0.078, w + 0.235, 0.099, 0.187, calce);
    }
    function porta(x) {
      const y = quota(x) - 0.066;
      posa(x, y + 1.22, 0.015, 1.46, 2.5, 0.11, calce);
      posa(x, y + 1.145, 0.084, 1.245, 2.29, 0.075, 0x3d342a);
      for (let i = 0; i < 7; i++)
        posa(x - 0.491 + 0.163 * i, y + 1.126, 0.13, 0.155, 2.169, 0.042, 0x755038);
      posa(x - 0.37, y + 1.54, 0.166, 0.225, 1.05, 0.026, 0x465752);
      posa(x + 0.417, y + 1.13, 0.187, 0.034, 0.459, 0.093, 0xb8aa8d);
      posa(x, y + 0.013, 0.245, 1.54, 0.225, 0.608, davanzale);
      posa(x + 0.979, y + 1.397, 0.049, 0.14, 0.245, 0.114, 0x817261);
      posa(x + 0.979, y + 1.422, 0.109, 0.1, 0.06, 0.013, 0x241f1d);
    }
    return { posa, quota, finestra, porta };
  }
  if (tipo === 'fienile') {
    const { posa, quota } = fronte('u', 1);
    for (let j = -1; j <= 1; j++) {
      const x0 = j * 12.2,
        base = Math.min(...[-2.71, -1.35, 0, 1.35, 2.71].map((t) => quota(x0 + t))) - 0.1,
        h = eave - base - 0.86;
      posa(x0, base + h * 0.5, 0.066, 5.43, h, 0.15, ferro);
      for (let s = 0; s < 14; s++)
        posa(x0 + (s - 6.5) * 0.38, base + h * 0.5, 0.165, 0.363, h - 0.08, 0.11, 0x758079);
      posa(x0, base + h + 0.15, 0.132, 5.74, 0.19, 0.425, 0x8b8c80);
    }
    for (let j = -4; j <= 4; j++) posa(j * 4.92, eave - 0.45, 0.05, 3.96, 0.46, 0.089, 0x596067);
    return;
  }
  if (!moderna) {
    const { porta, finestra, quota } = fronte('u', 1);
    if (tipo === 'casale') {
      porta(-0.36);
      for (const x0 of [-4.22, 3.72]) finestra(x0, Math.min(eave - 0.847, quota(x0) + 1.48), 0.78, 1.08);
      const u = -l * 0.72;
      box(u, height(-0.64) + 0.16, -0.64, 0.57, 0.98, 0.53, 0xbc9678);
      box(u, height(-0.64) + 0.71, -0.64, 0.74, 0.14, 0.69, 0x905f44);
    } else if (tipo === 'ricovero') finestra(0.43, eave - 0.82, 1.58, 0.51, false);
    else if (l > 1.24) finestra(-0.14, eave - 1.055, 0.81, 0.918, l > 2.3);
    return;
  }
  for (const side of [-1, 1]) {
    const long = fronte('u', side),
      short = fronte('v', side);
    const middle = eave - 4.18;
    long.posa(0, middle, 0.012, 2 * l, 0.145, 0.11, calce);
    short.posa(0, middle, 0.012, 2 * r, 0.145, 0.11, calce);
    for (const end of [-1, 1]) {
      const x = end * (l - 0.155),
        p = long.quota(x) - 0.22;
      long.posa(x, (eave + p) * 0.5, 0.072, 0.096, eave - p, 0.109, 0x735446);
      for (let k = 1; k <= 3; k++) long.posa(x, p + k * 1.95, 0.083, 0.137, 0.041, 0.151, ferro);
      long.posa(end * (l - 2.05), eave - 0.017, 0.124, 3.9, 0.19, 0.23, 0x815b42);
    }
    for (let j = -2; j <= 2; j++) {
      const x = j * 3.82,
        y = long.quota(x);
      if (j === 0) long.porta(x);
      else long.finestra(x, y + 1.62, 1.11, 1.5);
      const balcone = Math.abs(j) === 1;
      long.finestra(
        x,
        balcone ? middle + 1.43 : eave - 2.21,
        balcone ? 1.79 : 1.23,
        balcone ? 2.42 : 1.58,
        true,
      );
      if (!balcone) continue;
      long.posa(x, middle + 0.062, 0.65, 3.56, 0.197, 1.51, davanzale);
      long.posa(x, middle + 1.167, 1.303, 3.41, 0.063, 0.076, ferro);
      long.posa(x, middle + 0.284, 1.303, 3.41, 0.047, 0.068, ferro);
      for (let k = -8; k <= 8; k++)
        long.posa(x + 0.205 * k, middle + 0.658, 1.303, 0.034, 1.017, 0.035, ferro);
      for (const s of [-1, 1]) {
        long.posa(x + s * 1.64, middle + 1.167, 0.677, 0.069, 0.067, 1.308, ferro);
        for (let k = 1; k <= 5; k++)
          long.posa(x + s * 1.64, middle + 0.658, k * 0.219, 0.035, 1.017, 0.034, ferro);
      }
    }
    for (const x of [-5.06, -1.69, 1.69, 5.06]) {
      short.finestra(x, short.quota(x) + 1.67, 1.04, 1.29);
      short.finestra(x, eave - 2.11, 1.04, 1.47);
    }
    if (side === 1)
      for (const i of [-1, 1]) {
        const u = i * 6.11,
          v = -1.6,
          dy = height(v);
        box(u, dy + 0.285, v, 0.85, 1.11, 0.75, calce);
        box(u, dy + 0.87, v, 0.96, 0.124, 0.836, ferro);
        for (const k of [-1, 1]) box(u + k * 0.279, dy + 1.03, v, 0.12, 0.287, 0.746, calce);
        box(u, dy + 1.23, v, 1.02, 0.14, 0.964, 0x8c4934);
      }
  }
  // Due campi scuri sulla falda meridionale rilevati nell'ortofoto.
  for (const x of [-4.12, 4.12]) {
    function pannello(a, c, f, g, off, tint) {
      poly(
        [
          [a, height(f) + off, f],
          [a, height(g) + off, g],
          [c, height(g) + off, g],
          [c, height(f) + off, f],
        ],
        tint,
      );
    }
    pannello(x - 3.11, x + 3.11, 3.37, 6.92, 0.055, 0x898983);
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 2; j++) {
        const u = x - 3.07 + i * 1.023,
          v = 3.415 + 1.732 * j;
        pannello(u, u + 0.996, v, v + 1.694, 0.076, [0x2b3841, 0x303b46, 0x273743][(i + j) % 3]);
        pannello(u + 0.485, u + 0.497, v, v + 1.694, 0.081, 0x717477);
      }
  }
}
