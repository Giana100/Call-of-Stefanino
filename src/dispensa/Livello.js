import { Vector2, Vector4 } from 'three';
import { asseRiserva, profiloVino } from './Vendemmia.js';

const N = profiloVino.length,
  { PI, abs, acos, min, max, sqrt, hypot } = Math;
// Volume del segmento circolare, integrato lungo la forma effettiva.
// Sul fondo rientrante il passo è negativo e sottrae l'incavo.
const sezioni = [];
for (let j = 1; j < N; j++) {
  const [z, r] = profiloVino[j - 1],
    [u, s] = profiloVino[j];
  const n = max(4, Math.ceil(abs(u - z) / 4));
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    sezioni.push([z + (u - z) * f + 230, r + (s - r) * f, (u - z) / n]);
  }
}
export function volume(p, quota) {
  let totale = 0;
  for (let i = 0; i < sezioni.length; i++) {
    const a = sezioni[i],
      r = a[1],
      h = quota - p * a[0];
    if (h <= -r) continue;
    totale += a[2] * (h >= r ? PI * r * r : r * r * acos(-h / r) + h * sqrt(max(0, r * r - h * h)));
  }
  return totale;
}
const contenuto = volume(0, 14);
export function specchio(p, fasce) {
  let lo = -56 - 340 * abs(p),
    hi = -lo;
  for (let i = 0; i < 21; i++) {
    const h = (lo + hi) * 0.5;
    if (volume(p, h) < contenuto) lo = h;
    else hi = h;
  }
  const d = (lo + hi) * 0.5,
    altezza = (z) => d - p * (z + 230);
  // Inserisce le due tangenti esatte alla superficie. Le sezioni
  // interamente asciutte possono essere reinvestite dove la curva è ripida.
  const righe = [];
  for (let i = 0; i < N; i++) {
    const [z, r] = profiloVino[i],
      h = altezza(z);
    if (h >= -r) righe.push([z, r]);
    if (i === N - 1) break;
    const [u, s] = profiloVino[i + 1],
      k = altezza(u);
    for (const segno of h < k ? [-1, 1] : [1, -1]) {
      const a = h - segno * r,
        b = k - segno * s;
      if (a * b < 0) {
        const f = a / (a - b);
        righe.push([z + (u - z) * f, r + (s - r) * f]);
      }
    }
  }
  // Conserva spalla, battuta e bordi dello specchio. Eventuali righe
  // eccedenti si eliminano sul tratto quasi cilindrico.
  while (righe.length > N) {
    let indice,
      costo = Infinity;
    for (let i = 1; i < righe.length - 1; i++) {
      const [a, b] = righe[i - 1],
        [z, r] = righe[i],
        [u, s] = righe[i + 1];
      const errore =
        abs((r - b) * (u - a) - (s - b) * (z - a)) + (abs(abs(altezza(z)) - r) < 0.001 ? 1e6 : 0);
      if (errore < costo) {
        indice = i;
        costo = errore;
      }
    }
    righe.splice(indice, 1);
  }
  const apertura = (z, r) => (r > 0 ? acos(min(1, max(-1, -altezza(z) / r))) : 0);
  while (righe.length < N) {
    let indice,
      costo = -1;
    for (let i = 1; i < righe.length; i++) {
      const [z, r] = righe[i - 1],
        [u, s] = righe[i];
      const salto = max(r, s) * abs(apertura(u, s) - apertura(z, r)) + 0.002 * abs(u - z);
      if (salto > costo) {
        indice = i;
        costo = salto;
      }
    }
    const [z, r] = righe[indice - 1],
      [u, s] = righe[indice];
    righe.splice(indice, 0, [(z + u) * 0.5, (r + s) * 0.5]);
  }
  for (let i = 0; i < N; i++) {
    const [z, r] = righe[i];
    fasce[3 * i] = r;
    fasce[3 * i + 1] = apertura(z, r);
    fasce[3 * i + 2] = z;
  }
  return d;
}
export function creaLivello() {
  return {
    sezioni18: { value: new Float32Array(3 * N) },
    verticale18: { value: new Vector2(0, 1) },
    asse18: { value: new Vector4() },
  };
}
export function animaLivello(mesh, livello) {
  const { position: pos, uv, ricetta } = mesh.geometry.attributes;
  const centro = livello.asse18.value,
    alto = livello.verticale18.value;
  const p = mesh.userData.home;
  centro.set(-p.x, asseRiserva - p.y, -p.z, 1);
  // La V è libera solo sul vino. La U con l'occlusione resta intatta.
  const copia = uv.clone();
  for (let i = 0; i < pos.count; i++)
    if (ricetta.array[i * 4 + 3] === 27) {
      const j = profiloVino.findIndex(([z]) => abs(pos.getZ(i) - centro.z - z) < 0.01);
      if (j < 0) throw Error('Profilo Riserva incoerente');
      const r = profiloVino[j][1];
      const t = r ? Math.atan2(pos.getX(i) - centro.x, centro.y - pos.getY(i)) / acos(-14 / r) : 0;
      copia.setY(i, (j + 0.5 + 0.49 * t) / 16);
    }
  mesh.geometry.setAttribute('uv', copia);
  let p0 = Infinity;
  mesh.onBeforeRender = () => {
    const e = mesh.matrixWorld.elements,
      xy = hypot(e[1], e[5]);
    // La vista esplosa e le verifiche topologiche mostrano lo stampo.
    centro.w = mesh.userData.esploso ? 0 : 1;
    if (xy > 1e-10) alto.set(e[1] / xy, e[5] / xy);
    const inclinazione = max(-100, min(100, e[9] / max(1e-12, xy)));
    if (abs(inclinazione - p0) < 0.00001) return;
    specchio(inclinazione, livello.sezioni18.value);
    p0 = inclinazione;
  };
}
export const sezioneVertici =
  'uniform vec3 sezioni18[' + N + ']; uniform vec2 verticale18; uniform vec4 asse18;\n';
export const curvaVino = `
 if(tipo==27. && asse18.w>0.){
  float u=uv.y*16.;
  vec3 f=sezioni18[int(u)];
  float angolo=clamp((fract(u)-.5)/.48985,-1.,1.)*f.y;
  vec2 v=vec2(verticale18.y,-verticale18.x)*sin(angolo)-verticale18*cos(angolo);
  transformed=asse18.xyz+vec3(f.x*v,f.z);
  opP=transformed;
  opK.rgb=mix(vec3(.49,.14,.028),vec3(.882,.526,.143),.5-.45*f.x*cos(angolo)/54.);
  opUV.x=.27;
 }
`;
