import { stampo } from './Modello.js';
import { VARIANTI } from './Ricette.js';
import {disegna} from './Etichetta.js';
import { M } from './Impasto.js';

// Anteprima ortografica del profilo dedicato alle icone, solo quando si apre lo zaino.
// Il piccolo buffer di profondità evita un secondo contesto WebGL e non interferisce
// con il gioco in rete, che continua ad aggiornarsi anche con il diario aperto.
const grafica = new Map();
const { min, max, cos, sin, round, ceil, floor } = Math;
const piatti = new Set([
  'pizza',
  'schiaccio',
  'padella',
  'lampredotto',
  'tortello',
  'pecorino',
  'dado',
  'brodo',
  'cacciucco',
]);
const fronte = new Set([
  'dado',
  'sondaggio',
  'mucca',
  'cinta',
  'panettone',
  'proloco',
  'mulino',
  'uovo',
  'anguria',
  'tornio',
  'pastina',
  'fagioli',
  'mortadella',
  'yogurt',
  'tortello',
  'chianti',
  'viola',
  'gorgonzola',
  'popcorn',
  'caffe',
  'meganavi',
  'divano',
  'reggiano',
  'sagra',
]);
export function proietta(w, stile = 0, risoluzione = 1) {
  const larghezza = 328 * risoluzione,
    altezza = 190 * risoluzione,
    tot = larghezza * altezza;
  const vista = fronte.has(w.key) ? 0.93 : w.key === 'uvetta' ? 0.69 : 0.47;
  const sopra = piatti.has(w.key) ? 0.93 : 0.354;
  const a = sin(vista),
    b = cos(vista),
    c = sin(sopra),
    d = cos(sopra);
  const lacca = VARIANTI[stile] || VARIANTI[0];
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  const mesh = [];
  const l=96*risoluzione;
  const inchiostro=typeof document==='object'||typeof OffscreenCanvas!=='undefined'?disegna(w,stile,l).getContext('2d').getImageData(0,0,l*3,l).data:null;
  for (const [i, parte] of stampo(w, 6).parts.entries()) {
    if (!parte || i === 3) continue;
    const { pos, pivot, col, n, idx } = parte,
      p = new Float32Array(pos.length),
      luce = new Float32Array(pos.length);
    for (let j = 0; j < pos.length; j += 3) {
      const x = pos[j] + pivot[0],
        y = pos[j + 1] + pivot[1],
        z = pos[j + 2] + pivot[2],
        q = a * z - b * x;
      const u = (p[j] = a * x + b * z),
        v = (p[j + 1] = c * q - d * y);
      p[j + 2] = c * y + d * q;
      x0 = min(x0, u);
      y0 = min(y0, v);
      x1 = max(x1, u);
      y1 = max(y1, v);
      const nx = n[j] / 127,
        ny = n[j + 1] / 127,
        nz = n[j + 2] / 127;
      const k = (j / 3) * 4,
        mat = col[k + 3],
        t = mat === M.rosso ? lacca[1] : mat === M.avorio ? lacca[2] : 0;
      const inox = mat === M.inox || mat === M.ottone;
      const r = max(0, -0.54 * nx + 0.798 * ny - 0.26 * nz);
      const reflet = max(0, -0.875 * nx + 0.455 * ny + 0.154 * nz) ** (inox ? 16 : 25);
      const f = 0.67 + 0.46 * r + 0.088 * ny + 0.07 * nz,
        brillante = reflet * (inox ? 136 : mat === M.pruina || mat === M.vetro ? 75 : 41);
      const borde = max(0, 0.73 + 0.37 * nx + 0.58 * nz + 0.49 * ny) ** 4 * 14;
      for (let h = 0; h < 3; h++) {
        const v = t ? (t >>> (16 - 8 * h)) & 255 : col[k + h];
        luce[j + h] = f * v + brillante + borde * (h === 2 ? 1 : 0.73);
      }
    }
    mesh.push({p,luce,idx,col,uv:parte.uv,vetro:parte.trasparente});
  }
  const scala = min((larghezza - 13) / (x1 - x0), (altezza - 13) / (y1 - y0));
  const buffer = new Uint8ClampedArray(tot * 4),
    depth = new Float32Array(tot).fill(-Infinity);
  mesh.sort((a,b)=>(+!!a.vetro)-(+!!b.vetro));
  for (const {p,luce,idx,col,uv,vetro} of mesh) {
    for (let i = 0; i < p.length; i += 3) {
      p[i] = (p[i] - (x0 + x1) / 2) * scala + larghezza / 2;
      p[i + 1] = (p[i + 1] - (y0 + y1) / 2) * scala + altezza / 2;
    }
    for (let k = 0; k < idx.length; k += 3) {
      const i = idx[k] * 3,
        j = idx[k + 1] * 3,
        l = idx[k + 2] * 3;
      const x = p[i],
        y = p[i + 1],
        ax = p[j] - x,
        ay = p[j + 1] - y,
        bx = p[l] - x,
        by = p[l + 1] - y;
      const den = ax * by - ay * bx;
      if (den >= -0.0001) continue;
      const sx = ceil(min(x, x + ax, x + bx)),
        ex = floor(max(x, x + ax, x + bx));
      const sy = ceil(min(y, y + ay, y + by)),
        ey = floor(max(y, y + ay, y + by));
      for (let v = sy; v <= ey; v++)
        for (let u = sx; u <= ex; u++) {
          const m = ((u - x) * by - (v - y) * bx) / den;
          const n = ((v - y) * ax - (u - x) * ay) / den,
            o = 1 - m - n;
          if (m < 0 || n < 0 || o < 0) continue;
          const z = p[i + 2] * o + p[j + 2] * m + p[l + 2] * n,
            id = v * larghezza + u;
          if (depth[id] > z) continue;
          depth[id] = z;
          const tipo=col[idx[k]*4+3];
          let pixel=-1;
          if(inchiostro&&(tipo===15||tipo===31)){
            const U=idx[k]*2,V=idx[k+1]*2,W=idx[k+2]*2;
            const u=(uv[U]*o+uv[V]*m+uv[W]*n)/65535;
            const v=(uv[U+1]*o+uv[V+1]*m+uv[W+1]*n)/65535;
            pixel=4*(Math.min(l*3-1,Math.floor(l*3*u))+3*l*Math.min(l-1,Math.floor(l*(1-v))));
          }
          for (let h=0;h<3;h++){
             const base=luce[i+h]*o+luce[j+h]*m+luce[l+h]*n;
             const stampato=pixel<0?base:inchiostro[pixel+h]*(.3+.7*base/255);
             const alpha=vetro&&buffer[id*4+3] ? .32 : 1;
             buffer[id*4+h]=round((1-alpha)*buffer[id*4+h]+alpha*stampato);
          }
          buffer[id * 4 + 3] = 255;
        }
    }
  }
  // Ombra di contatto nelle pieghe, proporzionale alla profondità della singola scultura.
  for (let j = larghezza * 4; j < tot - larghezza * 4; j++) {
    if (!Number.isFinite(depth[j])) continue;
    let f = 1;
    for (const k of [-4, 4, -larghezza * 4, larghezza * 4, -2, 2, -larghezza * 2, larghezza * 2]) {
      const delta = (depth[j + k] - depth[j]) * scala;
      if (delta > 3 && delta < 48) f -= 0.057;
    }
    for (let h = 0; h < 3; h++) buffer[j * 4 + h] *= f;
  }
  return { buffer, larghezza, altezza };
}
export function provino(canvas, w, stile, risoluzione = 1) {
  const key = w.id * 10 + stile + (risoluzione === 2 ? 1000 : 0);
  if (!grafica.has(key)) {
    const { buffer, larghezza, altezza } = proietta(w, stile, risoluzione);
    grafica.set(key, new ImageData(buffer, larghezza, altezza));
    if (grafica.size > 10) grafica.delete(grafica.keys().next().value);
  }
  const image = grafica.get(key);
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d').putImageData(image, 0, 0);
}
