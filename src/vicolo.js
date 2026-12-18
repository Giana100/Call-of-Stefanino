import geo from './geo.json' with { type: 'json' };

// Via Raffaello Farnocchia, tratto fra gli edifici 104247, 104253 e 104309.
// s corre lungo il prospetto 2 del 104253, d trasversalmente verso il cortile.
// DBT Toscana, carreggiata RT0101010200160884 e due tratti contigui di lin_el.
// Dati planimetrici rilevati. Altezza, copertina e finiture sono stime (C).
const x0 = -262.16492112,
  z0 = 24.54588605,
  cos = 0.72177152,
  sin = 0.6921314;
const mondo = (s, d) => [x0 + s * cos - d * sin, z0 + s * sin + d * cos];
const punti = [
  [0.259265, 2.785215],
  [7.663863, 2.80606],
  [9.297661, 2.804947],
];
const tratti = ['RT0202090200096869', 'RT0202090200096880'];
export const paretiVicolo = tratti.map((id, i) => ({
  id,
  grade: 'C',
  h: 2.16,
  p: punti.slice(i, i + 2).map((p) => mondo(...p)),
}));
const bordo = (s) => {
  const i = s < punti[1][0] ? 0 : 1;
  const [u, v] = punti[i],
    [a, b] = punti[i + 1];
  return v + ((b - v) * (s - u)) / (a - u);
};

// Indici prima del culling, come in edifici.js. Togliere insieme rampa,
// pianerottolo, ringhiere e modanature conservando infissi e pluviali.
const scala = [
  ['Borgo | Dettagli', 47156, 47340, 148267],
  ['Borgo | Ferro', 620, 628, 2960],
  ['Finiture -3_0 | Dettagli', 36353, 36545, 40847],
];
export function rimuoviScala(T, nodi) {
  if (!scala.every(([name, , , total]) => nodi.get(name)?.index?.count === 3 * total)) return false;
  for (const [name, first, end] of scala) {
    const g = nodi.get(name),
      ix = g.index.array;
    ix.copyWithin(first * 3, end * 3);
    g.setIndex(new T.BufferAttribute(ix.subarray(0, ix.length - 3 * (end - first)), 1));
  }
  return true;
}

function pavimenta(T, model, alt, material, ripetuti) {
  // Segue le quote esistenti. Il bordo posteriore si ferma sulla testata
  // del fabbricato 104309, senza coprire gli orti dell'isolato adiacente.
  const g = new T.PlaneGeometry(9.2, 6.54, 16, 12);
  const { position: p, uv } = g.attributes;
  for (let i = 0; i < p.count; i++) {
    const s = 4.76 + p.getX(i),
      d = 6.16 - p.getY(i),
      [x, z] = mondo(s, d);
    p.setXYZ(i, x, alt(x, z) + 0.032, z);
    uv.setXY(i, s / 2.1, -d / 2.1);
  }
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, material);
  mesh.name = 'Vicolo · lastricato interno';
  mesh.receiveShadow = true;
  model.add(mesh);
  for (const gruppo of ripetuti) {
    if (gruppo.ruolo !== 'prato') continue;
    const a = gruppo.a;
    let n = 0;
    for (let i = 0; i < a.length; i += 16) {
      const x = a[i + 12] - x0,
        z = a[i + 14] - z0;
      const s = x * cos + z * sin,
        d = -x * sin + z * cos;
      if (s > 0.23 && s < 9.31 && d > 2.78 && d < 9.44) continue;
      if (n !== i) a.copyWithin(n, i, i + 16);
      n += 16;
    }
    gruppo.a = a.subarray(0, n);
  }
}

export function correggiVicolo(T, model, alt, ripetuti = []) {
  const nodi = new Map(),
    materiali = new Map();
  model.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    const name = o.userData.name || o.name;
    nodi.set(name, o.geometry);
    materiali.set(name, o.material);
  });
  if (!rimuoviScala(T, nodi)) return (x, z, blocked) => blocked;
  pavimenta(T, model, alt, materiali.get('Suolo | Marciapiedi'), ripetuti);

  // Raggruppa i pezzi per materiale prima della partizione in celle.
  const cubo = new T.BoxGeometry(),
    batches = new Map();
  function blocco(mat, start, end, d, w, y, h, col, segue = false) {
    if (!batches.has(mat)) batches.set(mat, { pos: [], uv: [], idx: [], colors: [] });
    const { pos, uv, idx, colors } = batches.get(mat),
      base = pos.length / 3;
    const { position: p, normal } = cubo.attributes,
      tinta = new T.Color(col);
    for (let i = 0; i < p.count; i++) {
      const s = start + (end - start) * (0.5 + p.getX(i)),
        t = d + w * p.getZ(i);
      const side = segue ? bordo(s) : 0,
        [x, z] = mondo(s, side + t);
      const yy = y + (0.5 + p.getY(i)) * h + (segue ? alt(...mondo(s, side)) : 0);
      pos.push(x, yy, z);
      uv.push((normal.getX(i) ? t : s) / 2.6, (normal.getY(i) ? t : -yy) / 2.6);
      colors.push(tinta.r, tinta.g, tinta.b);
    }
    for (const i of cubo.index.array) idx.push(base + i);
  }
  for (let i = 0; i < tratti.length; i++) {
    const id = tratti[i],
      a = punti[i][0],
      b = punti[i + 1][0];
    if (!geo.walls.some((w) => w.id === id)) geo.walls.push(paretiVicolo[i]);
    const start = i ? a : a - 0.035,
      end = i ? b + 0.035 : b;
    blocco('Sasso', start, end, 0.145, 0.33, -0.28, 0.77, 0xd6caba, true);
    blocco('Calce', start, end, 0.145, 0.29, 0.49, 1.58, 0xdac6a9, true);
    blocco('Dettagli', start, end, 0.145, 0.35, 2.07, 0.037, 0x98816d, true);
    const count = Math.round((end - start) / 0.51),
      step = (end - start) / count;
    for (let j = 0; j < count; j++)
      blocco(
        'Dettagli',
        start + j * step,
        end - (count - j - 1) * step - 0.006,
        0.145,
        0.39,
        2.107,
        0.053,
        [0xb07050, 0xa46147, 0xaa6649, 0xb16848][j % 4],
        true,
      );
  }
  // La portafinestra rimane protetta a filo della facciata.
  blocco('Dettagli', 0.58, 3.13, 0.14, 0.32, -0.701, 0.086, 0xc3b29e);
  for (const y of [-0.53, 0.29]) blocco('Dettagli', 0.64, 3.072, 0.236, 0.052, y, 0.042, 0x32312d);
  for (let i = 0; i < 22; i++) {
    const s = 0.66 + (i * 2.39) / 21;
    blocco('Dettagli', s - 0.011, s + 0.011, 0.236, 0.023, -0.61, 0.92, 0x393938);
  }
  for (const s of [0.66, 3.05])
    blocco('Dettagli', s - 0.021, s + 0.021, 0.116, 0.262, 0.29, 0.042, 0x32312d);
  cubo.dispose();
  for (const [mat, { pos, uv, idx, colors }] of batches) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, materiali.get('Borgo | ' + mat));
    mesh.name = 'Vicolo · ' + mat;
    mesh.castShadow = mesh.receiveShadow = true;
    model.add(mesh);
  }
  return limiteVicolo;
}
export function limiteVicolo(x, z, blocked) {
  if (x < -265 || x > -253 || z < 24 || z > 36) return blocked;
  const s = (x - x0) * cos + (z - z0) * sin,
    d = -(x - x0) * sin + (z - z0) * cos;
  if (s > 0.09 && s < 9.46 && d >= bordo(s) - 0.18 && d <= bordo(s) + 0.48) return true;
  if (s > 0 && s < 11.139 && d >= 0 && d < bordo(s)) return d < 0.2 || d >= bordo(s) - 0.18;
  return blocked;
}
