import * as T from 'three';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { espandi } from '../avvio/gzip.js';

const data = new Map(),
  url = new Map(),
  cache = new Map();
const decode = new TextDecoder();
const mix = (a, b, t) => a + (b - a) * t;
const lineare = Float32Array.from(
  { length: 256 },
  (_, i) => new T.Color().setRGB(i / 255, 0, 0, T.SRGBColorSpace).r,
);
export const figure = () => [...data.keys()];
export const ritratto = (id) => url.get(id) || '';
export const HD = () => !!data.values().next().value?.[0];

export async function apriBoscaioli(buffer) {
  if (!buffer) return;
  const [raw] = await Promise.all([espandi(buffer), MeshoptDecoder.ready]);
  const header = new DataView(raw);
  if (header.getUint32(0, true) !== 0x3143424c) throw Error('Archivio Boscaioli non valido');
  const n = header.getUint32(4, true);
  const { v, schede } = JSON.parse(decode.decode(new Uint8Array(raw, 8, n)));
  if (v !== 1 || schede.length !== 21) throw Error('Anagrafe di Luco incompleta');
  const bin = new Uint8Array(raw, 8 + n);
  for (const { id, nome, size, ossa, azioni, png, ...lod } of schede) {
    const f = data.get(id) || { id };
    if (ossa) {
      if (url.has(id)) URL.revokeObjectURL(url.get(id));
      url.set(
        id,
        URL.createObjectURL(new Blob([bin.subarray(png[0], png[0] + png[1])], { type: 'image/webp' })),
      );
      Object.assign(f, { nome, ossa, size, azioni });
    }
    for (const key of [0, 1, 2])
      if (lod[key]) {
        const [nv, ni, off, nvBytes, io, niBytes] = lod[key];
        f[key] = { nv, ni, vert: bin.subarray(off, off + nvBytes), ind: bin.subarray(io, io + niBytes) };
      }
    data.set(id, f);
  }
}
export async function preparaBoscaioli(extra) {
  for (const k of ['compagnia', 'vicini']) {
    const b = extra.get(k);
    if (!b) continue;
    await apriBoscaioli(b);
    extra.delete(k);
  }
}
function geometria(f, lod) {
  const { nv, ni, vert, ind } = f[lod];
  const v = new Uint8Array(nv * 16),
    index = new Uint16Array(ni);
  MeshoptDecoder.decodeVertexBuffer(v, nv, 16, vert);
  MeshoptDecoder.decodeIndexBuffer(new Uint8Array(index.buffer), ni, 2, ind);
  const pos = new Float32Array(nv * 3),
    norm = new Int8Array(nv * 3),
    tinta = new Uint8Array(nv * 3),
    ruoli = new Uint8Array(nv),
    bone = new Uint8Array(nv * 4),
    peso = new Uint8Array(nv * 4),
    p = new Int16Array(v.buffer);
  for (let i = 0; i < nv; i++) {
    const j = i * 16;
    for (let a = 0; a < 3; a++) {
      pos[i * 3 + a] = p[i * 8 + a] * 0.0001;
      norm[i * 3 + a] = v[j + 6 + a];
      tinta[i * 3 + a] = Math.round(lineare[v[j + 9 + a]] * 255);
    }
    bone[i * 4] = v[j + 12];
    bone[i * 4 + 1] = v[j + 13];
    peso[i * 4] = 255 - v[j + 14];
    peso[i * 4 + 1] = v[j + 14];
    ruoli[i] = v[j + 15];
  }
  const g = new T.BufferGeometry();
  g.setIndex(new T.BufferAttribute(index, 1));
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.BufferAttribute(norm, 3, true));
  g.setAttribute('color', new T.BufferAttribute(tinta, 3, true));
  g.setAttribute('strato', new T.BufferAttribute(ruoli, 1));
  g.setAttribute('skinIndex', new T.BufferAttribute(bone, 4));
  g.setAttribute('skinWeight', new T.BufferAttribute(peso, 4, true));
  g.computeBoundingSphere();
  return g;
}
function richiedi(f, lod) {
  const k = f.id + '/' + lod;
  if (!cache.has(k)) cache.set(k, { key: k, conta: 0, g: geometria(f, lod) });
  const it = cache.get(k);
  it.conta++;
  return it;
}
function lascia(entry) {
  if (!entry) return;
  entry.ultimo = performance.now();
  entry.conta--;
}
export function liberaFigure(forza = false) {
  const adesso = performance.now();
  for (const [key, it] of cache)
    if (!it.conta && (forza || adesso - it.ultimo > 13200)) {
      it.g.dispose();
      cache.delete(key);
    }
}
export function memoriaFigure() {
  return [...cache.values()].map((v) => [v.key, v.conta, v.g.index.count / 3]);
}
export const TINTE = ['Originale', 'Festa del paese', 'Turno di notte'];
function abito(variante, infetto, miraggio) {
  const m = new T.MeshStandardMaterial({ roughness: 0.74, metalness: 0.022, vertexColors: true });
  const palette = [
    [1, 1, 1],
    [1.65, 0.72, 0.33],
    [0.48, 1.22, 1.54],
  ][variante] || [1, 1, 1];
  const u = { value: new T.Vector3(...palette) };
  m.userData.colore = u;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.abito = u;
    shader.vertexShader =
      'attribute float strato; uniform vec3 abito;\n' +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        `#include <color_vertex>
   if(abs(strato-1.)<.25)vColor.rgb=mix(vColor.rgb*abito,abito*.135,.11*distance(abito,vec3(1.)));
   ${
     infetto
       ? `float grigio = dot(vColor.rgb,vec3(.24,.63,.13));
   vec3 marcio=mix(vec3(.09,.17,.08),vec3(.66,.19,.10),smoothstep(.59,.64,fract(position.z*5.2+position.y*3.6-position.x*2.6)));
   vColor.rgb = mix(vColor.rgb, marcio*(grigio*3.5+.1),.84);`
       : ''
   }
  `,
      );
  };
  m.customProgramCacheKey = () => (infetto ? 'volto-scuro' : 'abiti');
  if (miraggio) {
    m.transparent = true;
    m.opacity = 0.56;
    m.depthWrite = false;
    m.emissive.setHex(0x236e65);
  } else if (infetto) m.emissive.setHex(0x220805);
  return m;
}

// Skeleton comune ai tre livelli. Il dettaglio cambia sulla mesh esistente, senza perdere
// il tempo della posa, il peso del polso o la transizione in corso.
export class Figura {
  constructor(id, { lod = 1, variante = 0, infetto = false, miraggio = false } = {}) {
    const f = (this.f = data.get(id));
    if (!f?.ossa) throw Error('Personaggio non preparato · ' + id);
    this.id = id;
    this.size = f.size;
    const q = (this.q = richiedi(f, f[lod] ? lod : 1));
    this.lod = f[lod] ? lod : 1;
    const m = (this.m = abito(variante, infetto, miraggio));
    const mesh = (this.root = new T.SkinnedMesh(q.g, m));
    mesh.name = f.nome;
    mesh.castShadow = !miraggio;
    mesh.receiveShadow = true;
    this.rest = [];
    this.byName = {};
    const ossa = (this.ossa = []);
    for (const [nome, i, x, y, z] of f.ossa) {
      const b = new T.Bone();
      b.name = nome;
      const par = f.ossa[i];
      b.position.set(x - (par?.[2] || 0), y - (par?.[3] || 0), z - (par?.[4] || 0));
      this.rest.push(b.position.y);
      (ossa[i] || mesh).add(b);
      this.byName[nome] = b;
      ossa.push(b);
    }
    mesh.bind(new T.Skeleton(ossa));
    mesh.boundingSphere = new T.Sphere(new T.Vector3(0, this.size * 0.52, 0), this.size * 0.92 + 0.32);
    this.last = null;
    this.fase = 0;
    this.first = true;
    this.boss = infetto;
    if (infetto) {
      const ojos = new T.MeshBasicMaterial({ color: 0xff4407, toneMapped: false });
      const eye = new T.SphereGeometry(0.014, 8, 6);
      for (const s of [-1, 1]) {
        const e = new T.Mesh(eye, ojos);
        this.byName.Testa.add(e);
        e.position.set(0.045 * s, 0.121, 0.117).multiplyScalar(f.size / 1.805);
        e.scale.set(1.23, 0.66, 1);
        e.rotation.z = s * 0.28;
      }
      this.ojos = [eye, ojos];
    }
  }
  dettaglio(lod) {
    if (lod === this.lod || !this.f[lod]) return;
    lascia(this.q);
    this.q = richiedi(this.f, lod);
    this.root.geometry = this.q.g;
    this.lod = lod;
  }
  variante(k) {
    this.m.userData.colore.value.fromArray(
      [
        [1, 1, 1],
        [1.65, 0.72, 0.33],
        [0.48, 1.22, 1.54],
      ][k] || [1, 1, 1],
    );
  }
  durata(k) {
    return this.f.azioni[k]?.[0] || 1;
  }

  posa(k, u, dt = 0, sguardo = 0, parla = 0) {
    const b = this.ossa;
    const az = this.f.azioni[k] || this.f.azioni.attesa;
    if (this.last !== k) {
      this.last = k;
      this.fase = 0;
      this.da =
        this.first || dt === 0
          ? null
          : b.map((o) => [o.rotation.x, o.rotation.y, o.rotation.z, o.position.y]);
    }
    this.first = false;
    this.fase = Math.min(1, this.fase + dt * (k === 'colpo' ? 12 : 6.7));
    if (this.fase >= 1) this.da = null;
    const t = this.fase * this.fase * (3 - 2 * this.fase);
    const [, n, v] = az;
    const s = Math.max(0, Math.min(1, u)) * n,
      l = Math.min(n - 1, s | 0),
      a = s - l,
      rad = Math.PI / 1800;
    for (let i = 1; i < b.length; i++) {
      const r = b[i],
        d = this.da?.[i],
        curve = v[i];
      let x = 0,
        y = 0,
        z = 0;
      if (curve) {
        const k = l * 3;
        x = mix(curve[k], curve[k + 3], a) * rad;
        y = mix(curve[k + 1], curve[k + 4], a) * rad;
        z = mix(curve[k + 2], curve[k + 5], a) * rad;
      }
      if (r.name === 'Testa') y += sguardo;
      if (r.name === 'Muso') x += parla * (this.id === 'cassano' ? 0.3 : 0.11);
      if (r.name === 'Bacino') {
        const h = this.rest[i] + (v.y ? mix(v.y[l], v.y[l + 1], a) * 0.001 : 0);
        r.position.y = d ? mix(d[3], h, t) : h;
      }
      if (d) r.rotation.set(mix(d[0], x, t), mix(d[1], y, t), mix(d[2], z, t));
      else r.rotation.set(x, y, z);
    }
  }
  chiudi() {
    if (!this.q) return;
    this.root.removeFromParent();
    this.root.skeleton.dispose();
    this.m.dispose();
    this.ojos?.forEach((v) => v.dispose());
    lascia(this.q);
    this.q = null;
  }
}
