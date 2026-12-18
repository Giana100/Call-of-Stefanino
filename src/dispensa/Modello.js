import * as T from 'three';
import { contatti } from './Occlusione.js';
import { prepara } from './Stampi.js';
import { animaLivello } from './Livello.js';
import { finisci } from './Finitura.js';
const nomi = [
  'Prodotto',
  'Porzione',
  'Movimento',
  'Ricarica',
  'Timone',
  'Cannocchiale',
  'Cristallo',
  'Riserva',
];
const banco = new Map();
// Solo le versioni aperte su richiesta hanno un limite. Il precaricamento
// delle tre forme usate in partita resta residente.
const recenti = { 3: new Set(), 6: new Set() };
export function deposita(id, lod, data) {
  banco.set(8 * id + lod, data);
}
export function stampo(w, lod) {
  const k = 8 * w.id + lod;
  const ordine = recenti[lod];
  if (ordine) {
    ordine.delete(k);
    ordine.add(k);
    if (ordine.size > (lod === 3 ? 5 : 12)) {
      const old = ordine.values().next().value;
      ordine.delete(old);
      banco.delete(old);
    }
  }
  if (!banco.has(k)) deposita(w.id, lod, prepara(w, lod));
  return banco.get(k);
}
export function creaScultura(rig, w, uso = 'fps', variante = 0, limite) {
  const lod = { fps: 0, squadra: 1, terra: 2, studio: 3, medio: 4, lontano: 5, icona: 6 }[uso] ?? 0;
  const { end, grip, parts } = stampo(w, lod);
  const { m, movimento, stampa, livello } = finisci(
    w,
    lod,
    variante,
    limite ? Math.floor(limite / 3) : [512, 192, 96, 1024, 128, 64, 256][lod],
  );
  const root = new T.Group();
  root.name = 'DISPENSA™ · ' + w.name;
  rig.add(root);
  let cristallo;
  const pieces = parts.map((b, index) => {
    let mesh;
    if (b) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(b.pos, 3));
      g.setAttribute('normal', new T.BufferAttribute(b.n, 3, true));
      g.setAttribute('ricetta', new T.BufferAttribute(b.col, 4, true));
      g.setAttribute('uv', new T.BufferAttribute(contatti(w.id, lod, index, b) || b.uv, 2, true));
      g.setIndex(new T.BufferAttribute(b.idx, 1));
      g.computeBoundingBox();
      g.computeBoundingSphere();
      if (b.trasparente && !cristallo) {
        cristallo = m.clone();
        cristallo.onBeforeCompile = m.onBeforeCompile;
        cristallo.customProgramCacheKey = m.customProgramCacheKey;
        cristallo.transparent = true;
        cristallo.depthWrite = false;
        cristallo.side = T.FrontSide;
        cristallo.name = 'Cristallo molato';
      }
      mesh = new T.Mesh(g, b.trasparente ? cristallo : m);
      if (b.dosi) mesh.userData.dosi = b.dosi;
      mesh.position.fromArray(b.pivot);
    } else mesh = new T.Group();
    mesh.userData.home = mesh.position.clone();
    mesh.name = index === 4 && !w.gruppo ? 'Snodo' : nomi[index];
    root.add(mesh);
    return mesh;
  });
  for (const [i, b] of parts.entries())
    if (b?.padre != null) {
      const nodo = pieces[i],
        padre = pieces[b.padre];
      padre.add(nodo);
      nodo.position.sub(padre.position);
      nodo.userData.home.copy(nodo.position);
    }
  const [base, cell, slide, pack] = pieces;
  if (livello) animaLivello(base, livello);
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
    lod,
    movimento,
    color: new T.Color(w.color),
  };
}
