import * as T from 'three';
import geo from '../geo.json' with { type: 'json' };

// Via Campagna. Il DBT dà la pianta a L. L'immagine di repertorio descrive
// un frontone a capanna. La vecchia copertura era un unico piano inclinato.
// Colmo sulla rientranza e alzata sono stime grafiche in metri. Questa routine
// precede la creazione dei LOD, delle collisioni su server e delle ombre WebGL.
const casa = geo.buildings.find((b) => b.id === '104131');
const [x, z] = casa.p[2],
  [X, Z] = casa.p[3],
  l = Math.hypot(X - x, Z - z),
  m = (X - x) / l,
  n = (z - Z) / l;
const terra = -8.63,
  asse = 6.266,
  getto = 0.241;
const linea = (u, v) => [x + m * u + n * v, z - n * u + m * v];
export const falda = (u) => 4.362 + 2.061 * (1 - Math.abs(u - asse) / (u < asse ? asse : l - asse));
const punto = (u, v, h = falda(u)) => {
  const [a, b] = linea(u, v);
  return [a, h + terra, b];
};
function elimina(o) {
  const mat = o.material?.name;
  if (!['Intonaco', 'Cotto', 'Dettagli'].includes(mat)) return 0;
  const g = o.geometry,
    p = g.attributes.position,
    a = g.index.array;
  const dentro = new Uint8Array(p.count);
  for (let i = 0; i < p.count; i++) {
    const dx = p.getX(i) - x;
    if (dx < -7.4 || dx > 10) continue;
    const dz = p.getZ(i) - z;
    const u = dx * m - dz * n,
      v = dx * n + dz * m,
      y = p.getY(i) - terra;
    if (
      u < -0.48 ||
      u > l + 0.49 ||
      v > 0.54 ||
      v < -9.34 ||
      (u > 6.7 && v < -7.48) ||
      y < 4.08 ||
      y > 7.416
    )
      continue;
    // La canna in laterizio resta indipendente dallo spiovente.
    if (u > 6.48 && u < 7.59 && v > -5.804 && v < -4.673) continue;
    dentro[i] = 1;
  }
  let out = null,
    next = 0,
    rimossi = 0;
  for (let j = 0; j < a.length; j += 3) {
    if (!dentro[a[j]] || !dentro[a[j + 1]] || !dentro[a[j + 2]]) continue;
    out ??= new a.constructor(a.length);
    out.set(a.subarray(next, j), next - rimossi);
    rimossi += 3;
    next = j + 3;
  }
  if (!rimossi) return 0;
  out.set(a.subarray(next), next - rimossi);
  g.setIndex(new T.BufferAttribute(out.slice(0, a.length - rimossi), 1));
  return rimossi / 3;
}
function costruisci(gruppo, nome, tinta, poligoni) {
  const g = new T.BufferGeometry(),
    v = [],
    i = [],
    c = [],
    uv = [];
  const col = new T.Color(tinta);
  for (const punti of poligoni) {
    const offset = v.length / 3;
    for (const [x, y, z] of punti) {
      v.push(x, y, z);
      c.push(col.r, col.g, col.b);
      uv.push((x * m - z * n) / 3.37, (x * n + z * m) / 3.564);
    }
    for (let j = 2; j < punti.length; j++) i.push(offset, offset + j - 1, offset + j);
  }
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(i);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  const mat = new T.MeshStandardMaterial({
    name: nome,
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.88,
  });
  const o = new T.Mesh(g, mat);
  o.name = 'Capanna · ' + nome;
  o.userData.name = o.name;
  o.castShadow = o.receiveShadow = true;
  gruppo.add(o);
}
export function capanna(root) {
  const tolti = {};
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry.index) return;
    const name = o.userData.name || o.name;
    if (!/^(Borgo |Finiture -5_0 )/.test(name)) return;
    const n = elimina(o);
    if (n) tolti[o.material.name] = (tolti[o.material.name] || 0) + n;
  });
  if (tolti.Cotto !== 4 || tolti.Intonaco !== 12)
    throw Error('La copertura della corte non corrisponde alla base 104131 · ' + JSON.stringify(tolti));
  const a = -getto,
    b = l + getto,
    v = getto;
  const quad = (x0, z0, x1, z1) => [punto(x0, z0), punto(x0, z1), punto(x1, z1), punto(x1, z0)];
  costruisci(root, 'Cotto', 0xb87853, [quad(a, -9.156, asse, v), quad(asse, -7.284, b, v)]);
  const timpani = [];
  const cinta = (u, z, w, r, h = 0.151) => {
    const p = punto(u, z),
      q = punto(w, r);
    return [p, q, punto(w, r, q[1] - terra - h), punto(u, z, p[1] - terra - h)];
  };
  const unisci = (u, z, w, r) => {
    timpani.push([punto(u, z, 4.319), punto(w, r, 4.319), punto(w, r), punto(u, z)]);
  };
  unisci(0, 0, asse, 0);
  unisci(asse, 0, l, 0);
  unisci(l, 0, l, -7.063);
  unisci(l, -7.063, asse, -7.052);
  unisci(asse, -7.052, asse, -8.621);
  unisci(asse, -8.621, 0.081, -8.878);
  unisci(0.081, -8.878, 0, 0);
  costruisci(root, 'Intonaco', 0xd7b891, timpani);
  costruisci(root, 'Portoni', 0x623d2e, [
    cinta(a, v, asse, v),
    cinta(asse, v, b, v),
    cinta(b, v, b, -7.284),
    cinta(b, -7.284, asse, -7.284),
    cinta(asse, -7.284, asse, -9.156),
    cinta(asse, -9.156, a, -9.156),
    cinta(a, -9.156, a, v),
  ]);
  return tolti;
}
