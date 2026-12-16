// Riferimenti del modello di Luco, lati 104405/3 e 104748/5.
// Distanze locali dalla linea di facciata in metri, quote Three.js.
// Gli accessori e le finiture appartengono alla classe C. La sezione
// delle minuterie e i singoli raccordi sono interpretazioni grafiche.
export function botteghe(T, model, alt, blocks = [], boundaries = []) {
  const records = [],
    groups = new Map();
  const cube = new T.BoxGeometry(),
    tube = new T.CylinderGeometry(1, 1, 1, 10),
    boss = new T.SphereGeometry(1, 7, 4),
    bulb = new T.SphereGeometry(1, 14, 10);
  const p = new T.Vector3(),
    n = new T.Vector3(),
    color = new T.Color();
  let ox, oz, ux, uz, label;
  const wx = (x, d) => ox + ux * x - uz * d,
    wz = (x, d) => oz + uz * x + ux * d;
  const level = (x, d) => alt(wx(x, d), wz(x, d));
  function mark(x, d, type) {
    records.push({
      id: 'LOC-' + String(records.length + 1).padStart(3, '0'),
      x: +wx(x, d).toFixed(3),
      z: +wz(x, d).toFixed(3),
      type,
      grade: 'C',
    });
  }
  function part(mesh, x, d, y, w, h, depth, tint, lit = false, roll = 0) {
    const key = label + (lit ? '_Luce' : '_Dettagli');
    if (!groups.has(key)) groups.set(key, { lit, v: [], c: [], n: [], i: [] });
    const g = groups.get(key),
      start = g.v.length / 3;
    const a = mesh.attributes.position,
      b = mesh.attributes.normal;
    const c = Math.cos(roll),
      s = Math.sin(roll);
    color.set(tint);
    for (let i = 0; i < a.count; i++) {
      p.fromBufferAttribute(a, i);
      const t = x + w * p.x * c - h * p.y * s,
        z = d + p.z * depth,
        height = y + w * p.x * s + h * p.y * c;
      g.v.push(wx(t, z), height, wz(t, z));
      n.fromBufferAttribute(b, i);
      n.set((n.x / w) * c - (n.y / h) * s, (n.x / w) * s + (n.y / h) * c, n.z / depth).normalize();
      g.n.push(n.x * ux - n.z * uz, n.y, n.x * uz + n.z * ux);
      const shade = lit ? 1 : Math.min(1, 0.93 + 0.13 * p.y);
      g.c.push(color.r * shade, color.g * shade, color.b * shade);
    }
    for (const i of mesh.index.array) g.i.push(start + i);
  }
  const box = (...args) => part(cube, ...args);
  // Piazza del Bar Jimmy. Le sei croci e il parapetto esistono nel GLB.
  // Le staffe e le barre sono agganciate ai correnti in posto.
  [ox, oz, ux, uz, label] = [-167.98552561, 126.43562023, 0.58889317, -0.80821088, 'Farnocchia'];
  const length = 23.892279087,
    base = level(length * 0.5, 14.14);
  const brick = [0xb96d49, 0xa2553b, 0xb36142, 0x9b523b, 0xc17050, 0xa5583a];
  const metal = 0x605f56;
  for (const [l, r] of [
    [0, 8.15],
    [15.8, length],
  ]) {
    for (let a = l, j = 0; a < r - 1e-5; a += 0.49, j++) {
      const b = Math.min(a + 0.49, r),
        w = b - a,
        mid = (a + b) / 2,
        low = level(mid, 14.13);
      // Riprende gli stessi salti di quota della muratura in segmenti da 49 cm.
      box(mid, 14.132, low + 0.072, w - 0.001, 0.204, 0.377, 0x918574);
      box(mid, 14.132, low + 0.18, w - 0.001, 0.028, 0.389, 0xa79a85);
      box(mid, 14.132, low + 1.097, w - 0.001, 0.047, 0.388, 0xa09581);
      const count = w > 0.31 ? 2 : 1;
      for (let k = 0; k < count; k++) {
        const t = a + ((k + 0.5) * w) / count;
        const c = brick[(j * 7 + k * 5 + Math.floor(l)) % brick.length];
        box(t, 14.13, low + 1.18, w / count - 0.009, 0.115, 0.484, c);
        box(t, 14.13, low + 1.24, w / count - 0.018, 0.017, 0.469, c);
      }
    }
    mark((l + r) / 2, 14.13, 'Copertina in cotto e zoccolo della fioriera');
  }
  const bay = (15.8 - 8.15) / 6;
  for (let i = 0; i <= 6; i++) {
    const x = 8.15 + i * bay;
    box(x, 14.13, base + 0.374, 0.117, 0.055, 0.126, 0x48453c);
    box(x, 14.13, base + 1.168, 0.088, 0.036, 0.11, metal);
    if (i === 6) break;
    for (let k = 1; k <= 5; k++)
      box(x + (bay * k) / 6, 14.103, base + 0.769, 0.016, 0.711, 0.017, 0x65665d);
    part(boss, x + bay * 0.5, 14.159, base + 0.764, 0.048, 0.048, 0.025, 0x575548);
    part(boss, x + bay * 0.5, 14.181, base + 0.764, 0.018, 0.018, 0.013, 0xa69b82);
  }
  for (let i = 0; i < 32; i++) {
    box(
      8.15 + ((i + 0.5) * bay * 6) / 32,
      14.13,
      base + 0.319,
      (bay * 6) / 32 - 0.008,
      0.075,
      0.373,
      brick[(i * 5) % 6],
    );
  }
  box(11.975, 14.13, base + 0.037, 7.645, 0.115, 0.25, 0x918675);
  mark(11.975, 14.13, 'Integrazione del parapetto metallico e del coronamento');
  for (const x of [4.28, 19.64]) {
    const h = level(x, 8.12);
    part(tube, x, 8.12, h + 0.196, 0.081, 0.398, 0.081, 0x4c463d);
    part(tube, x, 8.12, h + 0.405, 0.089, 0.054, 0.089, metal);
    part(tube, x, 8.12, h + 4.018, 0.201, 0.058, 0.201, 0x535047);
    part(bulb, x, 8.12, h + 4.181, 0.236, 0.236, 0.236, 0xf4eedd, true);
    mark(x, 8.12, 'Globo opalino e piede del lampione esistente');
  }
  // Cestini appesi entro il margine di rispetto della parete, fuori dai varchi.
  for (const x of [7.74, 16.21]) {
    const h = level(x, 14.13);
    box(x, 14.332, h + 0.608, 0.233, 0.69, 0.06, 0x49443c);
    box(x, 14.423, h + 0.52, 0.344, 0.448, 0.174, 0x2c342f);
    for (let k = -4; k <= 4; k++) box(x + 0.038 * k, 14.514, h + 0.526, 0.022, 0.44, 0.015, 0x455247);
    box(x, 14.417, h + 0.299, 0.371, 0.044, 0.202, 0x3c443d);
    box(x, 14.417, h + 0.745, 0.377, 0.046, 0.202, 0x4a534a);
    box(x, 14.417, h + 0.883, 0.389, 0.045, 0.211, 0x566052);
    for (const s of [-1, 1]) box(x + s * 0.171, 14.388, h + 0.813, 0.019, 0.13, 0.114, 0x4f5b51);
    box(x, 14.42, h + 0.762, 0.306, 0.016, 0.157, 0x17201c);
    mark(x, 14.422, 'Cestino pensile sul muretto');
  }
  [ox, oz, ux, uz, label] = [-250.13552561, 257.35562023, -0.83299906, -0.5532744, 'Farmacia'];
  const lengthP = 16.194495978544;
  // Il piede del fronte è interpolato fra gli spigoli del fabbricato esistente.
  const start = level(0, 0),
    end = level(lengthP, 0);
  const foot = (x) => start + ((end - start) * x) / lengthP;
  const gris = 0xb9b29e;
  for (const [a, b] of [
    [0.24, 5.33],
    [7.502, 9.231],
    [15.092, 16.002],
  ]) {
    const count = Math.ceil((b - a) / 0.78);
    for (let k = 0; k < count; k++) {
      const w = (b - a) / count,
        x = a + (k + 0.5) * w;
      box(x, 0.031, foot(x) + 0.252, w - 0.003, 0.317, 0.031, [0x9c9585, 0x9f9988, 0x9f9584][k % 3]);
      box(x, 0.037, foot(x) + 0.43, w - 0.002, 0.029, 0.05, 0xc9baa1);
    }
    mark((a + b) / 2, 0.035, 'Battiscopa lapideo e profilo di chiusura');
  }
  for (const x of [2.62, 4.155, 8.156]) {
    const y = Math.max(level(x, 0.125) + 0.26, foot(x) + 0.34);
    box(x, 0.058, y, 0.474, 0.226, 0.041, gris);
    box(x, 0.081, y, 0.437, 0.183, 0.017, 0x37372f);
    for (let i = -3; i <= 3; i++) box(x, 0.096, y + i * 0.024, 0.418, 0.011, 0.023, 0x877f6f);
    for (const s of [-1, 1]) box(x + s * 0.103, 0.087, y, 0.012, 0.183, 0.011, 0x777260);
    mark(x, 0.091, 'Griglia di ventilazione a parete');
  }
  // Lampada e linea elettrica tra il vano tecnico, l'ingresso e il sottogronda.
  const y = foot(6.41) + 2.58;
  box(6.41, 0.056, y, 1.184, 0.143, 0.102, 0xc5c0b3);
  box(6.41, 0.126, y, 1.101, 0.093, 0.073, 0xfff8e7, true);
  for (const s of [-1, 1]) box(6.41 + s * 0.563, 0.119, y, 0.046, 0.114, 0.084, 0xdcd8c8);
  mark(6.41, 0.12, 'Plafoniera sopra l’ingresso');
  const vx = 4.867,
    yt = -6.235,
    lo = foot(vx) + 0.94;
  box(vx, 0.035, (lo + yt) / 2, 0.039, yt - lo, 0.043, 0xc3b499);
  box((vx + 5.846) / 2, 0.036, y, 5.846 - vx, 0.032, 0.043, 0xc3b499);
  for (let t = lo + 0.12; t < yt - 0.08; t += 0.456) box(vx, 0.046, t, 0.061, 0.031, 0.043, 0x9b917a);
  box(vx, 0.06, y, 0.107, 0.099, 0.062, 0xc7bca8);
  box(vx, 0.068, lo, 0.206, 0.262, 0.126, 0xb4aa92);
  box(vx, 0.14, lo, 0.177, 0.218, 0.024, 0xd5cdbb);
  mark(vx, 0.086, 'Scatola impianto e canalina sottogronda');
  const tx = 15.55,
    ty = foot(tx) + 0.68;
  box(tx, 0.063, ty, 0.598, 0.785, 0.066, 0x7d7668);
  box(tx, 0.101, ty, 0.56, 0.746, 0.025, 0xb6ac98);
  for (const t of [-0.273, 0.273]) box(tx - 0.265, 0.119, ty + t, 0.028, 0.092, 0.025, 0x716f65);
  box(tx + 0.2, 0.124, ty, 0.023, 0.058, 0.024, 0x544f43);
  for (let k = 0; k < 4; k++) box(tx, 0.118, ty - 0.282 + 0.032 * k, 0.364, 0.013, 0.014, 0x706b60);
  mark(tx, 0.101, 'Sportello basso degli impianti');
  // Il vano fra i due tratti di ciascun ingresso è percorribile.
  // Gli archi e i pilastri sono dimensionati in rapporto ai fronti del GLB.
  const ring = new T.TorusGeometry(1, 0.082, 4, 10);
  function line(id, path, bank) {
    const basis = [ox, oz, ux, uz];
    const points = path.map(([x, d]) => [wx(x, d), wz(x, d)]);
    const height = bank ? 1.17 : 1.04;
    boundaries.push({ id, grade: 'C', h: height, p: points });
    for (let k = 1; k < points.length; k++) {
      [ox, oz] = points[k - 1];
      const dx = points[k][0] - ox,
        dz = points[k][1] - oz,
        w = Math.hypot(dx, dz);
      ux = dx / w;
      uz = dz / w;
      const h = level(w * 0.5, 0),
        a = -Math.atan2(uz, ux);
      blocks.push({ id, x: wx(w / 2, 0), z: wz(w / 2, 0), a, w, d: bank ? 0.28 : 0.12 });
      const steel = bank ? 0x393836 : 0x666664;
      if (bank) {
        box(w / 2, 0, h + 0.235, w + 0.017, 0.634, 0.264, 0x985840);
        for (let row = 0; row < 7; row++) {
          const m = Math.ceil(w / 0.25),
            l = w / m;
          for (let col = 0; col <= m; col++) {
            const x0 = Math.max(0, (col - (row % 2) * 0.5) * l),
              x1 = Math.min(w, (col + 1 - (row % 2) * 0.5) * l);
            if (x1 > x0)
              box(
                (x0 + x1) / 2,
                0.133,
                h + 0.044 + row * 0.076,
                x1 - x0 - 0.008,
                0.068,
                0.018,
                brick[(row + 3 * k + col * 5) % 6],
              );
          }
        }
        box(w / 2, 0, h + 0.553, w + 0.007, 0.066, 0.293, 0x99503a);
        if (path.length > 2) {
          box(w / 2, 0.303, h + 0.374, w + 0.048, 0.093, 0.411, 0xbab09f);
          blocks.push({ id, x: wx(w / 2, 0.29), z: wz(w / 2, 0.29), a, w: w + 0.04, d: 0.41 });
        }
      }
      const low = bank ? 0.596 : 0.145,
        top = height - 0.067;
      for (const yy of [low, top]) box(w / 2, 0, h + yy, w + 0.014, 0.031, 0.035, steel);
      const m = Math.max(1, Math.round(w / (bank ? 0.28 : 0.113)));
      for (let i = 0; i <= m; i++) {
        const x = (w * i) / m;
        box(x, 0, h + (low + height) / 2, bank ? 0.022 : 0.017, height - low + 0.06, 0.026, steel);
        if (bank && i < m) part(ring, x + w / (2 * m), 0, h + 0.846, w / (2 * m), 0.189, 0.111, steel);
      }
    }
    [ox, oz, ux, uz] = basis;
  }
  [ox, oz, ux, uz, label] = [-100.75464, 82.77547, 0.56965436, -0.82188436, 'Banco'];
  const arc = Array.from({ length: 10 }, (_, i) => [
    2.6 * Math.sin((i * Math.PI) / 18),
    6.34 + 1.79 * (1 - Math.cos((i * Math.PI) / 18)),
  ]);
  line('BCC-1', arc.map(([x, d]) => [2.75 - x, d]).reverse(), true);
  line(
    'BCC-2',
    arc.map(([x, d]) => [5.05 + x, d]),
    true,
  );
  line(
    'BCC-3',
    [
      [7.65, 8.13],
      [13.06, 8.13],
    ],
    true,
  );
  for (const x of [1.55, 6.25]) mark(x, 7.09, 'Seduta curva in pietra');
  for (const x of [2.75, 5.05]) {
    const h = level(x, 6.34);
    box(x, 6.34, h + 0.583, 0.097, 1.212, 0.097, 0x30312f);
    for (const y of [0.18, 0.49, 1.07]) box(x, 5.83, h + y, 0.055, 0.065, 1.012, 0x343330);
    for (let k = 0; k < 7; k++) box(x, 5.36 + k * 0.15, h + 0.618, 0.035, 0.966, 0.021, 0x484846);
    blocks.push({ x: wx(x, 5.83), z: wz(x, 5.83), a: -Math.atan2(uz, ux), w: 0.1, d: 1.06 });
    mark(x, 5.83, 'Anta aperta del cancelletto');
  }
  for (const x of [1.16, 6.25, 7.58, 8.71]) {
    for (let j = 0; j < 7; j++) {
      const r = 2.4 * j,
        yy = level(x, 2.52) + 0.94;
      part(
        boss,
        x + 0.265 * Math.cos(r),
        2.52 + 0.18 * Math.sin(r),
        yy,
        0.32,
        j === 0 && x === 6.25 ? 0.82 : 0.239,
        0.282,
        [0x415031, 0x495d36, 0x692f24][j % 3],
      );
    }
    mark(x, 2.52, 'Arbusto in fioriera');
  }
  // Prato diviso dal vialetto. Ogni vertice aderisce alla superficie di gioco.
  const turf = new T.PlaneGeometry(1, 1, 20, 15);
  turf.rotateX(-Math.PI / 2);
  for (const [l, r] of [
    [0.11, 2.22],
    [5.51, 12.97],
  ]) {
    const key = label + '_Dettagli';
    const g = groups.get(key),
      start = g.v.length;
    part(turf, (l + r) / 2, 4.68, 0, r - l, 1, 3.12, 0x7c9149);
    for (let i = start; i < g.v.length; i += 3) {
      g.v[i + 1] = alt(g.v[i], g.v[i + 2]) + 0.017;
      const v = 0.96 + 0.09 * Math.sin(g.v[i] * 3.6 + Math.sin(g.v[i + 2] * 4));
      for (let j = i; j < i + 3; j++) g.c[j] *= v;
    }
    for (let i = 0; i < 55; i++) {
      const x = l + 0.11 + (r - l - 0.22) * ((i * 0.4142) % 1),
        z = 3.17 + ((i * 0.618) % 1) * 2.98;
      for (const side of [-1, 1])
        box(
          x,
          z,
          level(x, z) + 0.031,
          0.019,
          0.094,
          0.016,
          i % 3 ? 0x738540 : 0x929d57,
          false,
          0.33 * side,
        );
    }
    mark((l + r) / 2, 4.68, 'Prato laterale al vialetto');
  }
  turf.dispose();
  [ox, oz, ux, uz, label] = [-288.66488, 407.58575, -0.75555663, -0.65508334, 'Poste'];
  line(
    'PT-1',
    [
      [0.18, 5.26],
      [3.77, 5.26],
    ],
    false,
  );
  line(
    'PT-2',
    [
      [6.17, 5.26],
      [9.59, 5.26],
    ],
    false,
  );
  for (const x of [0.18, 3.77, 6.17, 9.59]) {
    const h = level(x, 5.26);
    for (let k = 0; k < 9; k++) {
      box(x, 5.26, h + 0.052 + k * 0.142, 0.369, 0.143, 0.368, [0x948676, 0x8f8373, 0x9e9585][k % 3]);
      for (let j = -1; j < 2; j += 2)
        box(
          x + j * 0.092,
          5.444,
          h + 0.056 + k * 0.142,
          0.17,
          0.129,
          0.021,
          [0xa99e8c, 0x928878, 0xb9ac95][(j + k + 2) % 3],
        );
    }
    box(x, 5.26, h + 1.286, 0.441, 0.069, 0.448, 0xa6a08e);
    part(tube, x, 5.26, h + 1.392, 0.168, 0.15, 0.168, 0x857669);
    part(boss, x, 5.26, h + 1.49, 0.15, 0.086, 0.15, 0x57602b);
    blocks.push({ x: wx(x, 5.26), z: wz(x, 5.26), a: 0, w: 0.38, d: 0.38 });
    mark(x, 5.26, 'Pilastro in pietra con vaso');
  }
  const postX = 9.8473 * 0.771 + 1.37,
    postY = level(postX, 2.35);
  box(postX, 2.35, postY + 1.135, 0.796, 0.571 * 0.19, 0.57, 0xb8362c);
  box(postX, 2.642, postY + 0.505, 0.62, 0.314, 0.037, 0xad362f);
  box(postX, 2.669, postY + 0.56, 0.32, 0.14, 0.018, 0xd6d0b9);
  for (let i = -2; i <= 2; i++) box(postX, 2.681, postY + 0.56 + i * 0.021, 0.242, 0.008, 0.006, 0x79746e);
  mark(postX, 2.65, 'Sportello e targhetta della cassetta postale');
  const rollY = level(7.595, 0) + 0.1;
  for (let i = 0; i < 11; i++) box(7.595, 0.311, rollY + 0.12 + i * 0.153, 2.792, 0.019, 0.021, 0x4b4945);
  for (let i = 0; i < 7; i++)
    box(7.595 + (i - 3) * 0.394, 0.31, rollY + 0.854, 0.014, 1.68, 0.018, 0x4b4945);
  mark(7.595, 0.31, 'Griglia della vetrina postale');
  [ox, oz, ux, uz, label] = [-330.62473, 317.315, -0.7518593, -0.65932359, 'Laboratorio'];
  const footF = level(0, 0) + ((level(13.088, 0) - level(0, 0)) * 4.271) / 13.088;
  for (const x of [1.836, 2.486, 7.323]) {
    for (let j = 0; j < 3; j++) {
      const h = footF + 0.273 * j;
      box(x, 0.363, h + 0.246, 0.601, 0.039, 0.435, 0xa44839);
      for (let i = 0; i < 4; i++) box(x, 0.568, h + 0.045 + 0.045 * i, 0.527, 0.022, 0.012, 0x58251f);
      for (let i = -2; i <= 2; i++) box(x + i * 0.121, 0.579, h + 0.13, 0.017, 0.226, 0.023, 0x9f4236);
    }
    mark(x, 0.568, 'Cassette di carico · riferimento storico');
  }
  for (let k = 0; k < 15; k++) {
    const x = 1.285 + k * 0.473,
      h = 2.35 + 0.291 * Math.sin(k * 0.7);
    for (let j = 0; j < 4; j++)
      box(x - 0.171 + j * 0.114, 0.274, footF + (3.45 + h) / 2, 0.023, 3.45 - h, 0.028, 0x254378);
  }
  mark(4.871, 0.274, 'Pieghe del telo · riferimento storico');
  ring.dispose();
  for (const [key, g] of groups) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(g.v, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(g.c, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(g.n, 3));
    geo.setIndex(g.i);
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    const mat = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: g.lit ? 0.37 : 0.82,
      metalness: 0.055,
      emissive: g.lit ? 0xffeab6 : 0,
      emissiveIntensity: g.lit ? 0.23 : 0,
    });
    mat.name = g.lit ? 'Opalino' : 'Arredo';
    const mesh = new T.Mesh(geo, mat);
    mesh.name = 'Luco_' + key;
    mesh.userData.affidabilita = 'C';
    mesh.castShadow = !g.lit;
    mesh.receiveShadow = true;
    model.add(mesh);
  }
  cube.dispose();
  tube.dispose();
  boss.dispose();
  bulb.dispose();
  return records;
}
