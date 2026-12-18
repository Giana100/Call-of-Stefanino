import * as T from 'three';
import semi from '../../assets/filiera.json' with { type: 'json' };
import { smooth, windowed } from './Archivio.js';
export function aggiornaDosatore(kit, r, ammo) {
  const dosi = kit.cell.userData.dosi;
  if (dosi) {
    const n = dosi.length - 1;
    const carica = T.MathUtils.clamp(ammo ?? n, 0, n);
    const riempimento = r > 0 ? smooth((r - 0.388) / 0.31) : 0;
    kit.cell.geometry.setDrawRange(0, dosi[Math.round(carica + (n - carica) * riempimento)]);
  }
  const tappo = kit.pieces[5];
  if (tappo?.isMesh) tappo.rotation.z = -1.98 * windowed(r, 0.08, 0.247, 0.788, 0.894);
}
export function creaPioggia() {
  const [p, f] = semi.uva[2];
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      p.map((x) => (x * 7.81) / 4096),
      3,
    ),
  );
  g.setIndex(f);
  g.computeVertexNormals();
  const acini = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: 0.32 }), 12);
  for (let i = 0; i < acini.count; i++)
    acini.setColorAt(i, new T.Color([0x4b2725, 0x311c1e, 0x8d5024, 0x4c1d24][i % 4]));
  acini.frustumCulled = false;
  return acini;
}
