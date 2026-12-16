// Frontage-local coordinates on volume 103761. Dimensions of plants and services
// are estimates. The 2024 frontage has two palms, burgundy foliage and utility runs.
export function valeri(T, model, alt) {
  const pos = [],
    col = [],
    idx = [],
    items = [],
    color = new T.Color();
  let seed = 103761;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const point = (u, w, h) => [
    61.41447 + 0.55179772 * u + 0.83397799 * w,
    h,
    -141.14438 - 0.83397799 * u + 0.55179772 * w,
  ];
  const floor = (u, w) => {
    const [x, _, z] = point(u, w, 0);
    return alt(x, z);
  };
  function label(type, u, w) {
    const [x, _, z] = point(u, w, 0);
    items.push({ id: 'VAL' + items.length, type, x, z, grade: 'C' });
  }
  function patch(q, hue, light = 1) {
    let k = pos.length / 3;
    color.set(hue).multiplyScalar(light);
    for (const p of q) {
      pos.push(...point(...p));
      col.push(...color.toArray());
    }
    for (let i = 2; i < q.length; i++) idx.push(k, k + i - 1, k + i);
  }
  function box(u, w, h, a, b, c, t) {
    const v = [];
    for (let k = 0; k < 8; k++)
      v.push([u + ((k & 1) - 0.5) * a, w + (((k >> 1) & 1) - 0.5) * b, h + (((k >> 2) & 1) - 0.5) * c]);
    for (const f of [
      [0, 1, 3, 2],
      [4, 6, 7, 5],
      [0, 4, 5, 1],
      [1, 5, 7, 3],
      [2, 3, 7, 6],
      [0, 2, 6, 4],
    ])
      patch(
        f.map((i) => v[i]),
        t,
      );
  }
  const palms = [-1.37, 4.06];
  // Remove only the original four-point leaves. Leave trunks and pots untouched.
  const roots = palms.map((u) => new T.Vector3(...point(u, 4.75, floor(u, 4.75) + 0.991)));
  model.traverse((o) => {
    if (!o.isMesh || o.material.name !== 'Dettagli' || o.isInstancedMesh) return;
    const g = o.geometry,
      p = g.attributes.position,
      ids = g.index.array,
      tmp = new T.Vector3();
    const tops = new Set();
    for (let i = 0; i < p.count; i++) {
      if (p.getX(i) < 62 || p.getX(i) > 70 || p.getZ(i) < -146 || p.getZ(i) > -135) continue;
      tmp.fromBufferAttribute(p, i);
      if (roots.some((r) => tmp.distanceToSquared(r) < 0.000006)) tops.add(i);
    }
    if (!tops.size) return;
    let n = 0;
    for (let i = 0; i < ids.length; i += 3) {
      const a = ids[i],
        b = ids[i + 1],
        c = ids[i + 2];
      if (tops.has(a) || tops.has(b) || tops.has(c)) continue;
      ids[n++] = a;
      ids[n++] = b;
      ids[n++] = c;
    }
    g.setIndex(new T.BufferAttribute(ids.slice(0, n), 1));
  });
  for (const u of palms) {
    const y = 4.75,
      h = floor(u, y) + 0.97;
    label('Palma in vaso · chioma', u, y);
    for (let i = 0; i < 28; i++) {
      const a = i * 2.4,
        b = 0.5 + rand() * 0.45,
        tilt = i / 27,
        reach = b * (1 - 0.62 * tilt),
        lift = b * (0.2 + 0.75 * tilt);
      const palm = (s, f) => [
        u + Math.cos(a + f * s) * reach * s,
        y + Math.sin(a + f * s) * reach * s,
        h + lift * s + 0.16 * Math.sin(3.14 * s) - 0.21 * s * s * s * (1 - tilt),
      ];
      const tint = [0x687d37, 0x82903e, 0x506038, 0x344627, 0x8a8934][i % 5];
      for (let j = -7; j < 7; j++) {
        const x = 0.055 * j;
        patch(
          [palm(0.06, x), palm(0.74, x), palm(0.9 + 0.12 * rand(), x + 0.028), palm(0.67, x + 0.055)],
          tint,
          0.75 + 0.5 * rand(),
        );
      }
    }
  }
  for (const u of [-2.14, 4.87]) {
    label('Siepe · fogliame ramato', u, 3.03);
    for (let i = 0; i < 1850; i++) {
      const w = 1.09 + rand() * 3.88,
        base = floor(u, 1.71 + 1.32 * Math.floor((w - 1.09) / 1.32));
      const a = rand() * 6.283,
        top = rand() < 0.33;
      const x = u + (top ? rand() * 0.68 - 0.34 : (rand() < 0.5 ? -1 : 1) * (0.32 + 0.068 * rand()));
      const y = base + (top ? 1.08 + 0.08 * rand() : 0.36 + 0.74 * rand());
      const t = rand(),
        hue = t < 0.38 ? 0x844535 : t < 0.6 ? 0x63332b : t < 0.76 ? 0x61582c : 0x46502d;
      const v = 0.05 + 0.06 * rand(),
        c = Math.cos(a) * v,
        s = Math.sin(a) * v;
      patch(
        [
          [x - c, w - s, y - 0.04],
          [x - s * 0.47, w + c * 0.47, y + 0.01],
          [x + c, w + s, y + 0.077],
          [x + s * 0.47, w - c * 0.47, y],
        ],
        hue,
        0.75 + rand() * 0.68,
      );
    }
  }
  const h = floor(2.41, 0.08);
  for (const [u, t] of [
    [5.97, 0xa07b49],
    [6.31, 0x9e7847],
  ]) {
    box(u, 0.077, h + 1.32, 0.31, 0.118, 0.227, t);
    box(u, 0.141, h + 1.37, 0.258, 0.015, 0.022, 0x362e25);
    box(u, 0.141, h + 1.29, 0.085, 0.02, 0.039, 0xb9ac93);
    label('Cassetta postale', u, 0.1);
  }
  for (const [u, s] of [
    [2.89, 1.03],
    [10.2, 3.05],
  ]) {
    box(u, 0.065, h + 4.1, 0.026, 0.031, 1.57, 0x554c3d);
    box(u, 0.05, h + 3.32, 0.12, 0.086, 0.119, 0x927c5c);
    if (u > 4) box(6.54, 0.064, h + 3.5, 7.34, 0.032, 0.027, 0x5a5143);
    label('Condotto di facciata', u, 0.06);
  }
  box(6.63, 0.119, h + 1.61, 0.334, 0.044, 0.42, 0xe1daca);
  box(6.63, 0.149, h + 1.51, 0.26, 0.014, 0.1, 0x475469);
  const disk = (r, d, t) => {
    for (let k = 0; k < 24; k++) {
      const a = (k * Math.PI) / 12,
        b = a + Math.PI / 12;
      patch(
        [
          [6.63, d, h + 1.676],
          [6.63 + r * Math.cos(a), d, h + 1.676 + r * Math.sin(a)],
          [6.63 + r * Math.cos(b), d, h + 1.676 + r * Math.sin(b)],
        ],
        t,
      );
    }
  };
  disk(0.123, 0.158, 0xa93433);
  disk(0.097, 0.16, 0x21497c);
  patch(
    [
      [6.55, 0.163, h + 1.749],
      [6.569, 0.163, h + 1.765],
      [6.71, 0.163, h + 1.6],
      [6.69, 0.163, h + 1.585],
    ],
    0xa93433,
  );
  label('Segnale di sosta a parete', 6.63, 0.12);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.81 });
  m.name = 'Pertinenze Valeri';
  const o = new T.Mesh(g, m);
  o.name = 'Valeri_esterno';
  o.castShadow = true;
  o.receiveShadow = true;
  model.add(o);
  return items;
}
