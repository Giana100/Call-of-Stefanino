import * as T from 'three';
import { prepara } from './Stampi.js';
import { finisci } from './Finitura.js';
const nomi = ['Prodotto', 'Porzione', 'Movimento', 'Ricarica', 'Timone', 'Cannocchiale'];
const banco = new Map();
export function deposita(id, lod, data) {
  banco.set(3 * id + lod, data);
}
export function stampo(w, lod) {
  const k = 3 * w.id + lod;
  if (!banco.has(k)) deposita(w.id, lod, prepara(w, lod));
  return banco.get(k);
}
export function creaScultura(rig, w, uso = 'fps', variante = 0, limite) {
  const lod = uso === 'terra' ? 2 : uso === 'squadra' ? 1 : 0;
  const { end, grip, parts } = stampo(w, lod);
  const { m, movimento, stampa } = finisci(
    w,
    lod,
    variante,
    limite ? Math.floor(limite / (w.gruppo ? 3 : 2)) : uso === 'studio' ? 1024 : [512, 256, 128][lod],
  );
  const root = new T.Group();
  root.name = 'DISPENSA™ · ' + w.name;
  rig.add(root);
  const pieces = parts.map((b, index) => {
    let mesh;
    if (b) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new T.BufferAttribute(b.n, 3, true));
      g.setAttribute('ricetta', new T.BufferAttribute(b.col, 4, true));
      g.setAttribute('uv', new T.BufferAttribute(b.uv, 2, true));
      g.setIndex(new T.BufferAttribute(b.idx, 1));
      g.computeBoundingBox();
      g.computeBoundingSphere();
      mesh = new T.Mesh(g, m);
      mesh.position.fromArray(b.pivot);
    } else mesh = new T.Group();
    mesh.userData.home = mesh.position.clone();
    mesh.name = index === 4 && !w.gruppo ? 'Snodo' : nomi[index];
    root.add(mesh);
    return mesh;
  });
  const [base, cell, slide, pack] = pieces;
  pack.visible = false;
  return {
    root,
    id: w.id,
    end,
    grip,
    base,
    cell,
    slide,
    pack,
    pieces,
    stampa,
    variante,
    limite,
    movimento,
    color: new T.Color(w.color),
  };
}
