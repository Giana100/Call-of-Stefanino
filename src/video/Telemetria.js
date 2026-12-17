import { riepilogo } from './Regolatore.js';

// Query asincrone a intervalli. Mai richieste bloccanti al driver, né letture
// nello stesso fotogramma in cui viene emessa la query.
export class TempoGPU {
  constructor(gl) {
    this.gl = gl;
    this.ext = gl?.getExtension('EXT_disjoint_timer_query_webgl2');
    this.queue = [];
    this.start = null;
    this.ms = null;
    this.n = 0;
  }
  inizia() {
    const { gl: g, ext: e, queue: q } = this;
    if (!e || g.isContextLost() || this.start) return;
    if (g.getParameter(e.GPU_DISJOINT_EXT)) {
      this.stop();
      return;
    }
    while (q.length && g.getQueryParameter(q[0], g.QUERY_RESULT_AVAILABLE)) {
      const test = q.shift();
      const ms = g.getQueryParameter(test, g.QUERY_RESULT) * 1e-6;
      if (Number.isFinite(ms) && ms > 0 && ms < 1000)
        this.ms = this.ms === null ? ms : 0.78 * this.ms + 0.22 * ms;
      g.deleteQuery(test);
    }
    if (this.n++ % 5 !== 0 || q.length > 5 || g.getQuery(e.TIME_ELAPSED_EXT, g.CURRENT_QUERY)) return;
    const query = g.createQuery();
    if (!query) return;
    g.beginQuery(e.TIME_ELAPSED_EXT, query);
    this.start = query;
  }
  fine() {
    if (!this.start) return;
    this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
    this.queue.push(this.start);
    this.start = null;
  }
  stop() {
    this.fine();
    for (const t of this.queue) this.gl.deleteQuery(t);
    this.queue.length = 0;
    this.ms = null;
  }
}
// Calcola una stima conservativa dei grandi buffer e delle texture effettivamente
// usate dal renderer. Esclude lo spazio interno del driver e gli altri canvas.
export function stimaMemoria(engine, vm) {
  const { renderer, scene, pbr, film } = engine;
  const visitati = new Set(),
    mat = new Set(),
    tex = new Set(),
    arr = new Set();
  let sum = 0;
  function buffer(a) {
    const s = a?.array || a?.data?.array;
    if (!s || arr.has(s)) return;
    arr.add(s);
    sum += s.byteLength;
  }
  function texture(t) {
    if (!t?.isTexture || tex.has(t)) return;
    tex.add(t);
    const p = renderer.properties;
    if (p.has && !p.has(t)) return;
    if (!p.get(t).__webglTexture) return;
    if (t.mipmaps?.length && t.mipmaps[0].data) {
      for (const m of t.mipmaps) sum += m.data.byteLength;
      return;
    }
    const sides = Array.isArray(t.image) ? t.image : [t.image];
    for (const i of sides) {
      if (i?.mipmaps?.[0]?.data) for (const q of i.mipmaps) sum += q.data.byteLength;
      else
        sum +=
          (i?.data?.byteLength || (i?.width || 0) * (i?.height || 0) * 4) * (t.generateMipmaps ? 4 / 3 : 1);
    }
  }
  function observe(m) {
    if (!m || mat.has(m)) return;
    mat.add(m);
    for (const k in m) if (m[k]?.isTexture) texture(m[k]);
  }
  function scan(o) {
    const g = o.geometry;
    if (!g) return;
    if (!visitati.has(g) && (!renderer.properties.has || renderer.properties.has(g) || o.visible)) {
      visitati.add(g);
      buffer(g.index);
      for (const k in g.attributes) buffer(g.attributes[k]);
    }
    if (o.isInstancedMesh) {
      buffer(o.instanceMatrix);
      buffer(o.instanceColor);
    }
    if (Array.isArray(o.material)) for (const m of o.material) observe(m);
    else observe(o.material);
  }
  scene.traverse(scan);
  vm?.scene.traverse(scan);
  for (const kit of vm?.kits || []) if (kit) texture(kit.stampa);
  for (const f of Object.values(pbr.surfaces)) {
    texture(f.map);
    texture(f.normal);
    texture(f.mask);
  }
  texture(pbr.volume);
  texture(pbr.panorama);
  const w = renderer.domElement.width,
    h = renderer.domElement.height;
  const px = w * h;
  const shadows = engine.ombre.stats.size;
  // Shader HDR, profondità, coppia di render target temporali, luce a 1/4 e atlante ombre.
  return Math.round(sum + px * (film ? 20.5 : 0) + 8 * shadows * shadows + px * 8);
}
export function carico(scene, renderer) {
  const list = renderer.renderLists?.get(scene, 0);
  if (!list) return { visibili: 0, esclusi: 0 };
  const active = new Set();
  for (const items of [list.opaque, list.transmissive, list.transparent]) {
    if (items) for (const { object: o } of items) if (o?.isMesh) active.add(o);
  }
  let esclusi = 0;
  scene.traverseVisible((o) => {
    if (o.isMesh && o.frustumCulled && !active.has(o) && (!o.isInstancedMesh || o.count > 0)) esclusi++;
  });
  return { visibili: active.size, esclusi };
}
export class Misure {
  constructor() {
    this.reset();
  }
  reset() {
    this.frames = [];
    this.cpu = 0;
    this.rate = null;
    this.start = null;
    this.bytes = 0;
    this.memoria = -1e9;
    this.t = -1e9;
    this.samples = 0;
    this.jump = 0;
    this.bad = 0;
  }
  misura(t, ms, cpu) {
    if (ms > 0 && ms < 1500) {
      this.frames.push(ms);
      if (this.frames.length > 360) this.frames.shift();
      this.samples++;
      if (ms > 33) this.jump++;
      if (ms > 50) this.bad++;
    }
    if (cpu >= 0) this.cpu = this.cpu ? 0.88 * this.cpu + 0.12 * cpu : cpu;
    if (t - this.t < 283) return false;
    this.t = t;
    this.sintesi = riepilogo(this.frames);
    return true;
  }
  rete(last) {
    if (!last || !this.start || last.round !== this.start.round || last.n < this.start.n) {
      this.start = last;
      this.rate = null;
    } else {
      const dt = last.at - this.start.at;
      if (dt > 1200) {
        this.rate = ((last.n - this.start.n) * 1000) / dt;
        this.start = last;
      }
    }
  }
}
