// Punti di fermata GTFS di Autolinee Toscane, riportati al ciglio del modello.
// Aspetto ispirato alle schede F1–F4 del Piano operativo. La grafica è originale.
// Nessuna indicazione di orari o corse reali nella scena di gioco.
import punti from './fermate.json' with { type: 'json' };

function cartelli(T) {
  const atlas = document.createElement('canvas');
  atlas.width = 1024;
  atlas.height = 1024;
  const ctx = atlas.getContext('2d');
  const names = [...new Set(punti.map((s) => s.nome))];
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 1024, 1024);
  names.forEach((name, i) => {
    ctx.save();
    ctx.translate((i % 4) * 256, Math.floor(i / 4) * 512);
    const rect = (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x, y, w, h);
    };
    const text = (s, y, h, c = '#192b31') => {
      ctx.fillStyle = c;
      ctx.textAlign = 'center';
      ctx.font = 'bold ' + h + 'px Arial, sans-serif';
      ctx.fillText(s, 128, y, 211);
    };
    rect(4, 4, 248, 504, '#a6aca5');
    rect(9, 9, 238, 494, '#f4f1dd');
    rect(9, 9, 238, 117, '#215376');
    rect(93, 29, 70, 70, '#f3f5e9');
    rect(103, 37, 50, 9, '#215376');
    rect(102, 54, 52, 23, '#215376');
    for (const x of [105, 151]) {
      rect(x - 5, 86, 10, 7, '#215376');
      rect(x - 5, 99, 11, 9, '#f3f5e9');
    }
    text('FERMATA', 162, 25, '#315777');
    ctx.strokeStyle = '#879a9c';
    ctx.lineWidth = 2;
    ctx.strokeRect(19, 179, 218, 94);
    const [a, ...b] = name.toUpperCase().split(' ');
    text(a, b.length ? 219 : 241, 31);
    if (b.length) text(b.join(' '), 250, 21);
    rect(19, 291, 218, 19, '#587788');
    for (let j = 0; j < 9; j++) {
      const y = 314 + j * 17;
      rect(19, y, 218, 15, j % 2 ? '#efeddf' : '#dbdfd6');
      rect(27, y + 5, 53, 3, '#83938e');
      rect(97, y + 5, 41 + (j % 4) * 23, 3, '#89928d');
    }
    rect(9, 480, 238, 23, '#255571');
    ctx.restore();
  });
  const map = new T.CanvasTexture(atlas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return { map, names };
}

export function fermate(T, model, alt, collisioni) {
  const { map, names } = cartelli(T);
  const p = [],
    uv = [],
    rgb = [],
    ix = [],
    col = new T.Color(),
    cube = new T.BoxGeometry(),
    palo = new T.CylinderGeometry(0.5, 0.5, 1, 9);
  for (const s of punti) {
    const { x, z, nx, nz } = s;
    const quota = alt(x, z),
      t = names.indexOf(s.nome);
    const at = (u, h, v) => [x - u * nx + v * nz, quota + h, z - u * nz - v * nx];
    const face = (e) => {
      const add = (u, h, b, c) => {
        p.push(...at(u * e, h, e * 0.0405));
        uv.push(((t % 4) + b) / 4, 1 - (Math.floor(t / 4) + c) / 2);
        rgb.push(1, 1, 1);
      };
      const k = p.length / 3;
      add(-0.197, 1.77, 0.02, 0.988);
      add(0.197, 1.77, 0.98, 0.988);
      add(0.197, 2.539, 0.98, 0.012);
      add(-0.197, 2.539, 0.02, 0.012);
      ix.push(k, k + 1, k + 2, k, k + 2, k + 3);
    };
    const put = (g, u, h, v, w, height, d, color) => {
      const k = p.length / 3,
        verts = g.attributes.position;
      col.setHex(color);
      for (let i = 0; i < verts.count; i++) {
        p.push(...at(u + w * verts.getX(i), h + height * verts.getY(i), v + d * verts.getZ(i)));
        uv.push(0.95, 0.05);
        rgb.push(...col.toArray());
      }
      for (const i of g.index.array) ix.push(k + i);
    };
    put(palo, 0, 0.035, 0, 0.168, 0.14, 0.168, 0x847d6e);
    put(palo, 0, 0.88, 0, 0.069, 1.86, 0.069, 0x888e88);
    put(palo, 0, 0.18, 0, 0.089, 0.184, 0.089, 0x555c54);
    put(cube, 0, 2.15, 0, 0.418, 0.801, 0.075, 0x4b5352);
    put(cube, 0, 2.559, 0, 0.433, 0.025, 0.095, 0xb4b8aa);
    for (const e of [-1, 1]) face(e);
    for (const h of [0.38, 0.873, 1.581]) put(palo, 0, h, 0, 0.076, 0.028, 0.076, 0xafaea6);
    collisioni.push({ id: s.id, x, z, w: 0.083, d: 0.083, a: 0 });
  }
  const g = new T.BufferGeometry();
  for (const [name, values, n] of [
    ['position', p, 3],
    ['uv', uv, 2],
    ['color', rgb, 3],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(values, n));
  g.setIndex(ix);
  g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.71, metalness: 0.13 });
  m.name = 'Fermate';
  const mesh = new T.Mesh(g, m);
  mesh.name = 'Fermate_di_Luco';
  mesh.castShadow = mesh.receiveShadow = true;
  model.add(mesh);
  cube.dispose();
  palo.dispose();
}
