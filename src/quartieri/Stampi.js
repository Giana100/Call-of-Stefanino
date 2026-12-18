import { BufferGeometry, Float32BufferAttribute } from 'three';
import dati from '../../assets/contrade.json' with { type: 'json' };
// BMesh in metri, assi di gioco. Riutilizzo senza duplicare la topologia sorgente.
const oggetti = new Map();
export function stampo(nome, dettaglio = 0) {
  const id = nome + dettaglio;
  if (!oggetti.has(id)) {
    const [v, ix] = dati[nome][dettaglio];
    const g = new BufferGeometry();
    g.setAttribute(
      'position',
      new Float32BufferAttribute(
        v.map((c) => c * 0.0001),
        3,
      ),
    );
    g.setIndex(ix);
    const liscio = [
      'ruota',
      'orcio',
      'goccia',
      'vaso',
      'ventola',
      'campana',
      'pancia',
      'olio',
      'manico',
      'busto',
      'piatto',
      'fuso',
      'capitello',
    ].includes(nome);
    if (liscio) g.computeVertexNormals();
    const mesh = g.toNonIndexed();
    if (!liscio) mesh.computeVertexNormals();
    oggetti.set(id, mesh);
  }
  return oggetti.get(id);
}
export function posa(model, nome, xyz, tinta, scala = [1, 1, 1], rotazione = null, lod = 0) {
  model.add(stampo(nome, lod), xyz, scala, tinta, rotazione);
}
