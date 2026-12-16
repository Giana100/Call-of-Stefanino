import revisione from './edifici.json' with { type: 'json' };

// Le correzioni hanno come riferimento la numerazione delle facce PRIMA del culling.
// q = quota d'imposta, gronda, delta di quota (m), variazione relativa della pendenza.
// r = nodo originale GLB, triangolo iniziale, limite escluso, totale triangoli del nodo.
function rettifica(model) {
  const meshes = new Map();
  model.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh) meshes.set(o.userData.name || o.name, o.geometry);
  });
  const visited = new Map();
  const corrected = new Set();
  for (const b of revisione) {
    if (!b.q) continue;
    if (
      !b.r.every(([name, first, end, total]) => {
        const g = meshes.get(name);
        return g?.index?.count === 3 * total && first >= 0 && end <= total;
      })
    )
      continue;
    const [base, eave, dy, scale] = b.q;
    for (const [name, first, end] of b.r) {
      const g = meshes.get(name);
      const pos = g.attributes.position;
      const ix = g.index.array;
      if (!visited.has(g)) visited.set(g, new Uint8Array(pos.count));
      const done = visited.get(g);
      for (let t = 3 * first; t < 3 * end; t++) {
        const i = ix[t];
        if (done[i]) continue;
        done[i] = 1;
        const y = pos.getY(i);
        if (y <= base) continue;
        pos.setY(i, y + dy * Math.min(1, (y - base) / (eave - base)) + scale * Math.max(0, y - eave));
      }
    }
    corrected.add(b.id);
  }
  for (const g of visited.keys()) {
    g.attributes.position.needsUpdate = true;
    g.computeBoundingBox();
    g.computeBoundingSphere();
  }
  return corrected;
}

// Un solo profilo per le discese, con curve, giunti di lamiera e ripresa inferiore.
// Lo sviluppo lungo Z va dalla fascia della parete al fondo della canaletta esistente.
function profilo(T) {
  const p = [],
    colors = [],
    idx = [];
  const n = 8;
  function strip(rows, col) {
    const base = p.length / 3;
    for (let k = 0; k < rows.length; k++) {
      const [y, z, r, d] = rows[k];
      for (let j = 0; j < n; j++) {
        const a = ((j + 0.5) * 2 * Math.PI) / n;
        p.push(Math.cos(a) * r, y, z + Math.sin(a) * r);
        colors.push(...col.map((c) => c * d));
        if (k) {
          const o = base + (k - 1) * n,
            a = o + j,
            b = o + ((j + 1) % n);
          idx.push(a, a + n, b, b, a + n, b + n);
        }
      }
    }
  }
  strip(
    [
      [0, 0, 0.077, 0.41],
      [0.59, 0, 0.077, 0.53],
      [0.62, 0, 0.068, 0.77],
      [5.39, 0, 0.068, 1],
      [5.46, 0.035, 0.068, 0.91],
      [5.64, 0.208, 0.068, 0.84],
      [5.72, 0.226, 0.068, 0.67],
      [5.844, 0.226, 0.069, 0.58],
    ],
    [1, 0.84, 0.73],
  );
  for (const y of [0.57, 2.45, 4.79])
    strip(
      [
        [y, 0, 0.072, 0.44],
        [y + 0.012, 0, 0.083, 0.63],
        [y + 0.049, 0, 0.083, 0.89],
        [y + 0.06, 0, 0.072, 0.52],
      ],
      [0.89, 0.87, 0.8],
    );
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function pluviali(T, scene, alt, corrected, detailCells) {
  const buckets = new Map();
  for (const b of revisione) {
    if (!b.p || (b.q && !corrected.has(b.id))) continue;
    for (const [x, z, top, angle] of b.p) {
      const foot = alt(x, z) - 0.085;
      if (top - foot < 2 || top - foot > 15) continue;
      const key = Math.floor(x / 100) + '_' + Math.floor(z / 100);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push([x, z, top, angle, foot, b.id]);
    }
  }
  const geo = profilo(T);
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.65,
    metalness: 0.32,
    side: T.DoubleSide,
  });
  mat.name = 'Rame e zinco';
  const m = new T.Matrix4(),
    c = new T.Color();
  const palette = [0x7d5b43, 0x796051, 0x765445, 0x606764, 0x716152, 0x8c654f];
  for (const [key, items] of buckets) {
    const obj = new T.InstancedMesh(geo, mat, items.length);
    obj.name = 'Finiture_Pluviali_' + key;
    obj.userData.livello = 'C';
    obj.userData.ids = items.map((it) => it[5]);
    items.forEach(([x, z, top, a, foot, id], i) => {
      m.makeRotationY(a);
      // Il raccordo deve penetrare di pochi centimetri nella lamiera, a prescindere dall'altezza.
      m.elements[5] = (top - foot - 0.148) / 5.844;
      m.setPosition(x, foot, z);
      obj.setMatrixAt(i, m);
      obj.setColorAt(i, c.setHex(palette[Math.abs(id) % palette.length]));
    });
    obj.receiveShadow = true;
    obj.computeBoundingBox();
    obj.computeBoundingSphere();
    obj.visible = !detailCells;
    detailCells?.push(obj);
    scene.add(obj);
  }
}

// Due soli corpi minori dalla CTR con rilievo DSM sopra il suolo. Materiali e prospetti stimati.
function annesso(T, model, alt, b) {
  const [x, z, w, d, a, eave, slope] = b.box;
  const positions = [],
    colors = [],
    indices = [];
  const c = new T.Color(),
    ca = Math.cos(a),
    sa = Math.sin(a);
  function point([u, y, v]) {
    return [x + ca * u + sa * v, y, z - sa * u + ca * v];
  }
  const l = w / 2,
    r = d / 2;
  const base =
    Math.min(
      ...[
        [-l, -r],
        [l, -r],
        [-l, r],
        [l, r],
        [0, 0],
      ].map(([u, v]) => {
        const [xx, , zz] = point([u, 0, v]);
        return alt(xx, zz);
      }),
    ) - 0.19;
  function poly(pts, color) {
    const start = positions.length / 3;
    c.setHex(color);
    for (const p of pts) {
      positions.push(...point(p));
      const f = 0.62 + 0.38 * Math.min(1, (p[1] - base) / 0.98);
      colors.push(f * c.r, f * c.g, f * c.b);
    }
    for (let i = 2; i < pts.length; i++) indices.push(start, start + i - 1, start + i);
  }
  function box(u, y, v, sx, sy, sz, col) {
    const p = [u - sx / 2, u + sx / 2],
      q = [y - sy / 2, y + sy / 2],
      t = [v - sz / 2, v + sz / 2];
    const k = q.flatMap((Y) => [
      [p[0], Y, t[0]],
      [p[1], Y, t[0]],
      [p[1], Y, t[1]],
      [p[0], Y, t[1]],
    ]);
    for (const face of [
      [0, 1, 5, 4],
      [1, 2, 6, 5],
      [2, 3, 7, 6],
      [3, 0, 4, 7],
      [4, 5, 6, 7],
      [0, 3, 2, 1],
    ])
      poly(
        face.map((j) => k[j]),
        col,
      );
  }
  const shed = w > 5;
  const wall = shed ? 0xab997b : 0x937154;
  const sheet = shed ? 0x827f74 : 0x995d41;
  const ridge = eave + r * slope;
  box(0, (base + eave) / 2, 0, w, eave - base, d, wall);
  for (const sign of [-1, 1]) {
    const u = l * sign,
      v = (r + 0.18) * sign;
    const upper = eave - 0.18 * slope;
    const half = l + 0.18;
    poly(
      [
        [u, eave, -r],
        [u, ridge, 0],
        [u, eave, r],
      ],
      wall,
    );
    poly(
      [
        [-half, ridge, 0],
        [half, ridge, 0],
        [half, upper, v],
        [-half, upper, v],
      ],
      sheet,
    );
    poly(
      [
        [half, ridge - 0.09, 0],
        [-half, ridge - 0.09, 0],
        [-half, upper - 0.09, v],
        [half, upper - 0.09, v],
      ],
      0x604f42,
    );
    for (const out of [-half, half])
      poly(
        [
          [out, ridge, 0],
          [out, upper, v],
          [out, upper - 0.09, v],
          [out, ridge - 0.09, 0],
        ],
        0x66564a,
      );
    box(0, upper - 0.05, v, 2 * half, 0.11, 0.055, 0x66564a);
    for (const side of [-1, 1])
      box(sign * (l - 0.057), (eave + base) / 2, side * r, 0.09, eave - base, 0.069, 0x625444);
  }
  box(0, ridge + 0.008, 0, w + 0.39, 0.075, 0.12, 0x755345);
  const pitch = shed ? 0.42 : 0.199;
  for (let u = -l + 0.15; u < l; u += pitch) {
    for (const s of [-1, 1])
      box(
        u,
        (eave + base) / 2,
        s * r,
        shed ? 0.026 : 0.014,
        eave - base,
        0.018,
        shed ? 0x82755f : 0x705037,
      );
  }
  const front = (shed ? 1 : -1) * l;
  const dh = Math.min(2.06, ridge - base - 0.27);
  box(front, base + dh / 2, 0, 0.085, dh, 1.51, 0x483e37);
  for (const s of [-1, 1])
    box(front * 1.016, base + dh / 2, s * 0.345, 0.039, dh - 0.1, 0.664, shed ? 0x68716a : 0x6c5846);
  box(front * 1.018, base + dh + 0.015, 0, 0.13, 0.065, 1.65, 0x695645);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide });
  m.name = 'Annessi';
  const o = new T.Mesh(g, m);
  o.castShadow = true;
  o.receiveShadow = true;
  o.name = 'Annesso_' + b.id;
  o.userData = { id: b.id, livello: b.livello };
  model.add(o);
  return { x, z, w, d, a };
}
export function aggiungiEdifici(T, scene, alt, model, detailCells) {
  const corrected = rettifica(model);
  pluviali(T, scene, alt, corrected, detailCells);
  return revisione.filter((b) => b.box).map((b) => annesso(T, model, alt, b));
}
