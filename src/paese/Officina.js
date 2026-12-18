import * as T from 'three';
import { group, Model, matte } from '../sistemi/Scena.js';
export const lati = [-1, 1];
export const PI = Math.PI;
export const asseX = [0, 0, PI / 2],
  asseZ = [PI / 2, 0, 0];
export const ferro = 0x343c40,
  ottone = 0xc7924c,
  avorio = 0xffedc6,
  acciaio = 0xadb7bd,
  legno = 0x8c5332,
  nero = 0x171c23;
export function snodo(root, x = 0, y = 0, z = 0, nome = '') {
  const g = group(root, nome);
  g.position.set(x, y, z);
  return g;
}
// Accumula in un solo disegno le superfici rigide collegate allo stesso osso.
export function parte(root, fn, mat = matte, ombra = false) {
  const g = new Model();
  fn(g);
  return g.mesh(root, mat, ombra);
}
export function anello(g, x, y, z, r, filo, col, segmenti = 16, asse = 'z', scala = 1) {
  let a;
  for (let i = 0; i <= segmenti; i++) {
    const t = (i * 2 * PI) / segmenti,
      u = r * Math.cos(t),
      v = r * Math.sin(t) * scala;
    const b = asse === 'z' ? [x + u, y + v, z] : asse === 'x' ? [x, y + v, z + u] : [x + u, y, z + v];
    if (i) g.pipe(a, b, filo, col, 5);
    a = b;
  }
}
// Volume lungo Y, definito da ellissi (quota, semilarghezza, semiprofondità,
// spostamento Z, colore della fascia, spostamento X). Normali verso l'esterno.
export function profilo(g, righe, num = 12) {
  let low;
  for (const [y, rx, rz, z = 0, col = 0xffe1bc, x = 0] of righe) {
    const pts = [];
    for (let i = 0; i < num; i++) {
      const a = (i * PI * 2) / num;
      pts.push([x + Math.sin(a) * rx, y, z + Math.cos(a) * rz]);
    }
    if (low)
      for (let i = 0; i < num; i++) {
        const j = (i + 1) % num;
        g.quad(low[i], low[j], pts[j], pts[i], col);
      }
    low = pts;
  }
}
export function stampa(w, h, pittura) {
  const a = document.createElement('canvas');
  a.width = w;
  a.height = h;
  const g = a.getContext('2d');
  pittura(g, w, h);
  const tex = new T.CanvasTexture(a);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
const piano = new T.PlaneGeometry(1, 1);
let penombra;
export function appoggio(root, w, d, altezza = 0.024, z = 0) {
  penombra ??= new T.MeshBasicMaterial({
    map: stampa(96, 96, (g) => {
      const f = g.createRadialGradient(48, 48, 0, 48, 48, 48);
      f.addColorStop(0, 'rgba(14,7,6,.61)');
      f.addColorStop(0.47, 'rgba(24,19,16,.4)');
      f.addColorStop(1, 'rgba(20,14,9,0)');
      g.fillStyle = f;
      g.fillRect(0, 0, 96, 96);
    }),
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    depthWrite: false,
  });
  const m = new T.Mesh(piano, penombra);
  m.rotation.x = -PI / 2;
  m.position.set(0, altezza, z);
  m.scale.set(w, d, 1);
  root.add(m);
  return m;
}
export function etichetta(root, xyz, w, h, disegna, angoli = [0, 0, 0], res = 384) {
  const a = stampa(res, Math.min(768, Math.max(64, Math.round((res * h) / w))), disegna);
  const m = new T.Mesh(piano, new T.MeshLambertMaterial({ map: a, alphaTest: 0.46, side: T.DoubleSide }));
  m.receiveShadow = true;
  m.position.set(...xyz);
  m.rotation.set(...angoli, 'YXZ');
  m.scale.set(w, h, 1);
  root.add(m);
  return m;
}
export function scritta(g, s, x, y, dim, col, max = 1e5, font = 'Arial', peso = 900) {
  g.fillStyle = col;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = peso + ' ' + Math.round(dim) + 'px ' + font + ', sans-serif';
  g.fillText(s, x, y, max);
}
export function targa(titolo, seconda = '', fondo = '#133a33', tinta = '#f6eac7', accento = '#f4b253') {
  return (g, w, h) => {
    g.fillStyle = fondo;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = tinta;
    g.lineWidth = Math.max(1.4, h * 0.018);
    g.strokeRect(6, 6, w - 12, h - 12);
    scritta(g, titolo, w / 2, h * (seconda ? 0.376 : 0.517), h * (seconda ? 0.44 : 0.595), tinta, w * 0.91);
    if (seconda) scritta(g, seconda, w / 2, h * 0.772, h * 0.201, accento, w * 0.89, 'Courier New');
    for (const v of lati) {
      g.fillStyle = '#8b7f67';
      g.beginPath();
      g.arc(w / 2 + v * (w / 2 - 14), h / 2, 3, 0, 2 * PI);
      g.fill();
    }
  };
}
