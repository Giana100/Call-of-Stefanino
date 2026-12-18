// Le superfici saldate dello stampo si possono interrogare separatamente
// senza aggiungere oggetti o draw call alle scene del gioco.
import { Box3, Vector3, Triangle } from 'three';
const cache = new WeakMap();
export function componenti(g) {
  if (cache.has(g)) return cache.get(g);
  const I = g.index.array,
    parent = Int32Array.from({ length: g.attributes.position.count }, (_, i) => i);
  function trova(i) {
    while (i !== parent[i]) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  }
  for (let i = 0; i < I.length; i += 3) {
    const a = trova(I[i]);
    parent[trova(I[i + 1])] = a;
    parent[trova(I[i + 2])] = a;
  }
  const elementi = [],
    facce = new Int32Array(I.length / 3),
    ids = new Map(),
    p = new Vector3();
  for (let i = 0; i < I.length; i += 3) {
    const k = trova(I[i]);
    if (!ids.has(k)) {
      ids.set(k, elementi.length);
      elementi.push({
        id: elementi.length,
        primo: i,
        indici: [],
        box: new Box3(),
        materiale: g.attributes.ricetta?.array[4 * I[i] + 3],
      });
    }
    const e = elementi[ids.get(k)];
    facce[i / 3] = e.id;
    for (let j = i; j < i + 3; j++) {
      e.indici.push(I[j]);
      e.box.expandByPoint(p.fromBufferAttribute(g.attributes.position, I[j]));
    }
  }
  const dato = { elementi, facce };
  cache.set(g, dato);
  return dato;
}

// Separazione per assi su triangoli in millimetri. Le coppie complanari
// devono avere area sovrapposta, non basta una linea di contatto.
const { abs, min, max } = Math,
  scarto = 0.002;
const v0 = new Vector3(),
  v1 = new Vector3(),
  asse = new Vector3();
function separa(u, a, b, tol) {
  const dx = u.lengthSq();
  if (dx < 1e-14) return false;
  const A = a.a.dot(u),
    B = a.b.dot(u),
    C = a.c.dot(u),
    D = b.a.dot(u),
    E = b.b.dot(u),
    F = b.c.dot(u);
  // Includere un intervallo contenuto, anche quando ha spessore nullo.
  return min(max(A, B, C) - min(D, E, F), max(D, E, F) - min(A, B, C)) <= tol * Math.sqrt(dx);
}
function incrocio(p, q) {
  const a = p.t,
    b = q.t;
  if (!p.box.intersectsBox(q.box)) return 0;
  if (abs(p.n.dot(q.n)) > 0.99999995) {
    if (abs(v0.subVectors(a.a, b.a).dot(p.n)) > scarto) return 0;
    for (const f of [p, q])
      for (const e of f.lati) if (separa(asse.crossVectors(f.n, e), a, b, scarto)) return 0;
    return 2;
  }
  if (separa(p.n, a, b, scarto) || separa(q.n, a, b, scarto)) return 0;
  for (const x of p.lati)
    for (const y of q.lati) if (separa(asse.crossVectors(x, y), a, b, scarto)) return 0;
  return 1;
}
function ramo(f) {
  const box = new Box3();
  for (const t of f) box.union(t.box);
  if (f.length <= 7) return { box, f };
  const d = box.getSize(v1),
    k = d.x > d.y ? (d.x > d.z ? 'x' : 'z') : d.y > d.z ? 'y' : 'z';
  f.sort((a, b) => a.box.min[k] + a.box.max[k] - (b.box.min[k] + b.box.max[k]));
  const n = f.length >> 1;
  return { box, l: ramo(f.slice(0, n)), r: ramo(f.slice(n)) };
}
function albero(d) {
  const f = [];
  for (let i = 0; i < d.e.indici.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((j) =>
      new Vector3().fromBufferAttribute(d.pos, d.e.indici[i + j]).applyMatrix4(d.mat),
    );
    const t = new Triangle(a, b, c),
      n = t.getNormal(new Vector3());
    if (n.lengthSq() < 0.9) continue;
    f.push({
      t,
      n,
      lati: [b.clone().sub(a), c.clone().sub(b), a.clone().sub(c)],
      box: new Box3().setFromPoints([a, b, c]),
    });
  }
  return ramo(f);
}
function visita(a, b, p) {
  if (!a.box.intersectsBox(b.box)) return;
  if (a.f && b.f) {
    for (const x of a.f)
      for (const y of b.f) {
        const t = incrocio(x, y);
        if (t === 1) p.tagli++;
        else if (t === 2) {
          if (x.n.dot(y.n) < 0) p.battute++;
          else {
            p.piani++;
            if (p.piani === 1) p.normale = x.n.toArray().map((z) => Math.round(z * 1000) / 1000);
          }
        }
      }
  } else if (!a.f) {
    visita(a.l, b, p);
    visita(a.r, b, p);
  } else {
    visita(a, b.l, p);
    visita(a, b.r, p);
  }
}
export function riscontro(kit) {
  const parti = [],
    ris = [];
  kit.root.updateWorldMatrix(true, true);
  const inv = kit.root.matrixWorld.clone().invert();
  for (const [i, m] of kit.pieces.entries()) {
    if (!m.isMesh || !m.visible || !m.parent.visible) continue;
    const g = m.geometry,
      mat = inv.clone().multiply(m.matrixWorld);
    for (const e of componenti(g).elementi) {
      if (e.primo >= g.drawRange.count) continue;
      parti.push({
        m: i,
        c: e.id,
        e,
        mat,
        pos: g.attributes.position,
        box: e.box.clone().applyMatrix4(mat),
      });
    }
  }
  parti.sort((a, b) => a.box.min.z - b.box.min.z);
  for (let i = 0; i < parti.length; i++) {
    const a = parti[i];
    for (let j = i + 1; j < parti.length && parti[j].box.min.z <= a.box.max.z; j++) {
      const b = parti[j];
      if (!a.box.intersectsBox(b.box)) continue;
      const p = {
        a: [a.m, a.c],
        b: [b.m, b.c],
        tagli: 0,
        piani: 0,
        battute: 0,
        materiali: [a.e.materiale, b.e.materiale],
      };
      visita((a.bvh ??= albero(a)), (b.bvh ??= albero(b)), p);
      if (p.tagli + p.piani + p.battute > 0) ris.push(p);
    }
  }
  return ris.sort((a, b) => b.piani - a.piani || b.tagli - a.tagli);
}
