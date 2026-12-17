import { finitureCase } from './case8.js';
import revisione from './edifici.json' with { type: 'json' };

// Le correzioni hanno come riferimento la numerazione delle facce PRIMA del culling.
// q = quota d'imposta, gronda, delta di quota (m), variazione relativa della pendenza.
// r = nodo originale GLB, triangolo iniziale, limite escluso, totale triangoli del nodo.
export function rettifica(model) {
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

// Volumi aggiuntivi rilevati in pianta. I materiali e le aperture sono interpretativi.
function annesso(T, model, alt, b, m) {
  const [x, z, w, d, a, eave, slope] = b.box;
  const positions = [],
    surfaces = [],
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
    const lungo = Math.abs(pts[0][0] - pts[1][0]) > 1e-5 || Math.abs(pts[0][0] - pts[2][0]) > 1e-5;
    const cotto = color === sheet && ['cotto', 'terracotta'].includes(b.style);
    for (const p of pts) {
      positions.push(...point(p));
      surfaces.push(
        cotto ? p[0] : lungo ? p[0] : p[2],
        cotto ? Math.abs(p[2]) : p[1],
        cotto ? 2 : color === wall ? 1 : 0,
        p[1] - base,
      );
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
  // Un profilo trasversale comune raccorda timpani, sottotetto e gronde.
  const profile = b.roof || 'doppia';
  const palette = {
    latta: [0xbfb39d, 0x929187, 0x61695f, 0x69635c],
    panna: [0xc9bba6, 0xcabda3, 0x796b56, 0x796958],
    verde: [0xb4a48e, 0x7b8272, 0x525f52, 0x604d39],
    volta: [0xb39e7f, 0xdad8c9, 0x7a7868, 0x665c51],
    terracotta: [0xd6b99e, 0xa9654d, 0x5b5348, 0x764633],
    cotto: [0xcdaf88, 0xb7704f, 0x675649, 0x784934],
    cemento: [0xaca292, 0x90877d, 0x667074, 0x695e51],
  };
  const [wall, sheet, shutter, trim] =
    palette[b.style] ||
    (w > 5 ? [0xab997b, 0x827f74, 0x68716a, 0x66564a] : [0x937154, 0x995d41, 0x6c5846, 0x755345]);
  const single = profile === 'singola',
    curved = profile === 'arco';
  const height = (v) =>
    eave +
    slope * (curved ? r * Math.sqrt(Math.max(0, 1 - (v / r) ** 2)) : single ? r - v : r - Math.abs(v));
  const half = l + 0.159,
    edge = curved ? r : r + 0.16;
  const line = curved
    ? Array.from({ length: 17 }, (_, i) => r * Math.sin((i / 16 - 0.5) * Math.PI))
    : single
      ? [-edge, edge]
      : [-edge, 0, edge];
  box(0, (base + eave) / 2, 0, w, eave - base, d, wall);
  function strip(u0, u1, v0, v1, offset, tint) {
    poly(
      [
        [u0, height(v0) + offset, v0],
        [u0, height(v1) + offset, v1],
        [u1, height(v1) + offset, v1],
        [u1, height(v0) + offset, v0],
      ],
      tint,
    );
  }
  for (let i = 1; i < line.length; i++) {
    const v0 = line[i - 1],
      v1 = line[i];
    const low = Math.max(-r, v0),
      high = Math.min(r, v1);
    strip(-half, half, v0, v1, 0, sheet);
    strip(half, -half, v0, v1, -0.082, 0x605141);
    for (const sign of [-1, 1]) {
      const end = sign * half,
        u = sign * l;
      poly(
        [
          [end, height(v0), v0],
          [end, height(v1), v1],
          [end, height(v1) - 0.082, v1],
          [end, height(v0) - 0.082, v0],
        ],
        trim,
      );
      // A single apex on the wall edge avoids zero-area triangles.
      const side = [
        [u, eave, low],
        [u, eave, high],
      ];
      if (height(high) > eave + 0.00001) side.push([u, height(high), high]);
      if (height(low) > eave + 0.00001) side.push([u, height(low), low]);
      if (side.length >= 3) poly(side, wall);
    }
    if (b.style) {
      const count = Math.ceil(
        w / (curved ? 1.76 : b.style === 'cotto' || b.style === 'terracotta' ? 0.28 : 0.78),
      );
      for (let k = 1; k < count; k++) {
        const u = -l + (w * k) / count;
        strip(
          u - 0.019,
          u + 0.019,
          v0,
          v1,
          0.012,
          curved ? 0xbfbdb4 : b.style === 'cotto' || b.style === 'terracotta' ? 0xc2815d : 0x9e988b,
        );
      }
    }
  }
  if (!single && !curved) box(0, height(0) + 0.012, 0, 2 * half + 0.01, 0.073, 0.135, trim);
  for (const s of [-1, 1]) {
    const v = r * s,
      h = height(v),
      dy = h - base;
    if (h > eave + 0.001) box(0, (h + eave) / 2, v - 0.035 * s, w, h - eave, 0.07, wall);
    box(0, height(edge * s) - 0.05, edge * s, 2 * half, 0.11, 0.071, trim);
    box(0, h - 0.138, v, w, 0.118, 0.039, trim);
    for (const sign of [-1, 1]) box(sign * (l - 0.057), (h + base) / 2, v, 0.092, dy, 0.069, trim);
    if (!b.style || ['latta', 'volta', 'cemento'].includes(b.style)) {
      const n = Math.ceil(w / (b.style ? 0.94 : 0.4));
      for (let k = 1; k < n; k++)
        box(-l + (k * w) / n, (base + h) / 2, v, 0.03, dy, 0.028, b.style ? 0x928575 : trim);
    }
  }
  // Keep the joinery attached even on the long farm buildings.
  const side = b.front ?? (w > 5 ? 1 : -1),
    front = side * l;
  if (side) {
    const width = Math.min(d - 0.57, w > 7 ? 3.48 : 1.85);
    const ground =
      Math.min(
        ...[-width / 2, 0, width / 2].map((v) => {
          const [xx, , zz] = point([front, 0, v]);
          return alt(xx, zz);
        }),
      ) - 0.07;
    const dh = Math.min(w > 7 ? 3.57 : 2.22, height(width / 2) - ground - 0.22);
    if (dh > 0.94) {
      const mid = ground + dh / 2;
      box(front, mid, 0, 0.082, dh, width, 0x483e37);
      for (const s of [-1, 1]) {
        box(front + side * 0.047, mid, s * width * 0.245, 0.036, dh - 0.115, width * 0.469, shutter);
        box(front + side * 0.07, mid, s * width * 0.055, 0.027, 0.27, 0.041, 0x413934);
      }
      box(front + side * 0.036, ground + dh + 0.016, 0, 0.168, 0.072, width + 0.14, trim);
      for (let i = 1; i < dh / 0.36; i++)
        box(front + side * 0.068, ground + i * 0.36, 0, 0.011, 0.015, width - 0.105, trim);
    }
  }
  finitureCase({
    b,
    l,
    r,
    eave,
    height,
    box,
    poly,
    pavimento(u, v) {
      const [xx, , zz] = point([u, 0, v]);
      return alt(xx, zz);
    },
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  g.computeVertexNormals();
  g.setAttribute('superficie8', new T.Float32BufferAttribute(surfaces, 4));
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
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide });
  m.name = 'Annessi';
  let calce, cotto;
  model.traverse((o) => {
    if (o.material?.name === 'Calce' && o.material.map) calce = o.material.map;
    if (o.material?.name === 'Cotto' && o.material.map) cotto = o.material.map;
  });
  if (calce && cotto) {
    // Materiale unico per tutte le case. Riutilizza le texture già residenti.
    m.onBeforeCompile = (s) => {
      s.uniforms.calce8 = { value: calce };
      s.uniforms.cotto8 = { value: cotto };
      s.vertexShader =
        'attribute vec4 superficie8; varying vec4 locale8;\n' +
        s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocale8=superficie8;');
      s.fragmentShader =
        'uniform sampler2D calce8, cotto8; varying vec4 locale8;\n' +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        if(locale8.z>1.5){
          vec3 c8=texture2D(cotto8,locale8.xy/3.35).rgb;
          diffuseColor.rgb*=clamp(c8/vec3(.51,.175,.080),vec3(.32),vec3(1.64));
        } else if(locale8.z>.5){
          vec3 c8=texture2D(calce8,locale8.xy*vec2(.27,-.27)).rgb;
          vec3 mu8=texture2D(calce8,locale8.xy*vec2(-.071,.065)).rgb;
          float base8=smoothstep(.13,.24,locale8.w-.183*mu8.g);
          diffuseColor.rgb*=clamp(c8*mu8*1.22,vec3(.4),vec3(1.13))*mix(vec3(.73,.73,.72),vec3(1.),base8);
        }
      `,
        );
    };
    m.customProgramCacheKey = () => 'luco.annessi.8';
  }
  return revisione.filter((b) => b.box).map((b) => annesso(T, model, alt, b, m));
}
