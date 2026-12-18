import * as T from 'three';
import { BORDI } from './Contorni.js';

// Recinzione di fine area. Un solo materiale per rete, pali e segnaletica.
// I tratti seguono la quota dei triangoli del suolo, anche nei campi inclinati.
function maglia() {
  const p = document.createElement('canvas');
  p.width = p.height = 512;
  const g = p.getContext('2d');
  for (let i = 0; i < 2; i++) {
    g.beginPath();
    for (let j = -256; j <= 782; j += 21) {
      g.moveTo(j, 0);
      g.lineTo(j + (i ? -0.46 : 0.46) * 512, 512);
    }
    g.lineWidth = 2.45;
    g.strokeStyle = '#465150';
    g.stroke();
    g.lineWidth = 1.14;
    g.strokeStyle = '#81958a';
    g.stroke();
  }
  for (const j of [0, 21, 343, 470]) {
    g.fillStyle = '#414d46';
    g.fillRect(0, j, 512, j ? 4 : 13);
    g.fillStyle = '#9da99a';
    g.fillRect(0, j, 512, 1.6);
  }
  const palo = g.createLinearGradient(0, 0, 13, 0);
  palo.addColorStop(0, '#343b35');
  palo.addColorStop(0.4, '#827d61');
  palo.addColorStop(1, '#3b4844');
  g.fillStyle = palo;
  g.fillRect(0, 0, 13, 512);
  g.fillStyle = '#eec457';
  g.fillRect(0, 42, 13, 35);
  g.fillStyle = '#c7502f';
  g.fillRect(0, 63, 13, 8);
  g.fillStyle = '#dbd5b5';
  g.fillRect(0, 274, 512, 22);
  g.fillStyle = '#af2c1a';
  for (let j = -32; j < 512; j += 64) {
    g.beginPath();
    g.moveTo(j, 274);
    g.lineTo(j + 30, 274);
    g.lineTo(j + 12, 296);
    g.lineTo(j - 18, 296);
    g.fill();
  }
  for (let j = 0; j < 2; j++) {
    g.fillStyle = j ? '#4d6252' : '#606e60';
    g.fillRect(0, 480 + j * 14, 512, 22);
  }
  const map = new T.CanvasTexture(p);
  map.wrapS = T.RepeatWrapping;
  map.anisotropy = 4;
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.88,
    metalness: 0.13,
    alphaTest: 0.405,
    side: T.DoubleSide,
  });
}
function tratti(root, alt) {
  const { ovest: a, est: b, nord: c, sud: d } = BORDI;
  const mat = maglia();
  for (const [x, z, dx, dz] of [
    [a, c, b - a, 0],
    [b, c, 0, d - c],
    [b, d, a - b, 0],
    [a, d, 0, c - d],
  ]) {
    const length = Math.hypot(dx, dz),
      sections = Math.ceil(length / 104);
    for (let k = 0; k < sections; k++) {
      const p = [],
        tex = [],
        id = [],
        n = 27 * 4;
      for (let j = 0; j <= n; j++) {
        const f = (k + j / n) / sections,
          u = x + f * dx,
          v = z + f * dz;
        const h = alt(u, v);
        p.push(u, h - 0.28, v, u, h + 2.83, v);
        tex.push(j / 4, 0, j / 4, 1);
        const q = 2 * j;
        if (j) id.push(q - 2, q - 1, q, q - 1, q + 1, q);
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2));
      g.setIndex(id);
      g.computeVertexNormals();
      g.computeBoundingSphere();
      const mesh = new T.Mesh(g, mat);
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  }
}
export function perimetro(scene, alt) {
  let root;
  const { ovest, est, nord, sud } = BORDI;
  return ({ x, z }) => {
    const d = Math.min(x - ovest, est - x, z - nord, sud - z);
    if (d > 290) {
      if (root) root.visible = false;
      return;
    }
    if (!root) {
      root = new T.Group();
      root.name = 'Luco • fine percorso';
      scene.add(root);
      tratti(root, alt);
    }
    root.visible = true;
    for (const mesh of root.children) {
      const p = mesh.geometry.boundingSphere.center;
      mesh.visible = (x - p.x) ** 2 + (z - p.z) ** 2 < 340 * 340;
    }
  };
}
