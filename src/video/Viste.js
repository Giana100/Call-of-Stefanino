import * as T from 'three';

export const VISTE = [
  ['Gioco', 'Fotogramma completo, incluse le ombre'],
  ['Wireframe', 'Spigoli della geometria inviata alla GPU'],
  ['Livelli di dettaglio', 'LOD 0 → 5   ·   azzurro, verde, giallo, rosso'],
  ['Occlusione', 'Riquadri rossi sulle celle nascoste'],
  ['Collisioni', 'Filo · urti   /   rosso · passo bloccato'],
  ['Cascate solari', ''],
  ['Materiali', 'Costo stimato   ·   azzurro → rosso'],
  ['Densità dei triangoli', 'Triangoli per pixel stimati   ·   freddo → caldo'],
];

function costo(m, o) {
  if (!m) return 0;
  let w = m.isShaderMaterial
    ? 0.38
    : m.isMeshPhysicalMaterial
      ? 0.37
      : m.isMeshStandardMaterial
        ? 0.26
        : 0.04;
  for (const k of [
    'map',
    'normalMap',
    'roughnessMap',
    'metalnessMap',
    'envMap',
    'emissiveMap',
    'aoMap',
    'alphaMap',
  ])
    if (m[k]) w += 0.084;
  if (m.onBeforeCompile !== T.Material.prototype.onBeforeCompile) w += 0.16;
  if (m.transparent) w += 0.16;
  if (m.alphaTest > 0) w += 0.07;
  if (o.isSkinnedMesh) w += 0.08;
  if (o.receiveShadow) w += 0.1;
  if (m.transmission) w += 0.21;
  return Math.min(0.999, w);
}
// Si usano lo stadio stabilito dal culling e gli indici effettivamente disegnati.
// Su una faccia condivisa la stima può sfumare al confine tra celle.
function attributi(engine, camera, modo) {
  const { bins, renderer } = engine;
  const focale = (renderer.domElement.height * 0.5) / Math.tan((camera.fov * Math.PI) / 360);
  for (const { o, g, sectors } of bins.buckets) {
    if (!o.visible) continue;
    let a = g.attributes.classeLuco;
    if (!a || a.count !== g.attributes.position.count) {
      a = new T.BufferAttribute(new Uint8Array(g.attributes.position.count), 1).setUsage(
        T.DynamicDrawUsage,
      );
      g.setAttribute('classeLuco', a);
    }
    const buf = a.array;
    for (const zone of sectors) {
      if (!zone.active) continue;
      for (const k of zone.list) {
        if (k.draw < 0) continue;
        const ids = k.levels[k.draw];
        let valore = 1 + Math.round((254 * k.level) / 5);
        if (modo === 7) {
          const r = (focale * k.sphere.radius) / Math.max(1, k.sphere.center.distanceTo(camera.position));
          // Scala logaritmica. Una cella di 10k pixel e 10k triangoli è già calda.
          const densita = ids.length / (3 * Math.PI * Math.max(1, r * r));
          valore = 1 + Math.round(Math.min(254, Math.max(0, 50 * (4 + Math.log10(densita)))));
        } else if (modo === 4) valore = k.order == null ? 1 : 255;
        for (let i = 0; i < ids.length; i++) buf[ids[i]] = valore;
      }
    }
    a.needsUpdate = true;
  }
}
function tecnico() {
  const u = {
    modo: { value: 0 },
    stima: { value: 0 },
    fondo: { value: 0 },
    distanze: { value: new T.Vector2() },
  };
  const m = new T.ShaderMaterial({
    uniforms: u,
    side: T.DoubleSide,
    toneMapped: false,
    vertexShader: `
   #include <common>
   #include <skinning_pars_vertex>
   attribute float classeLuco;
   varying float fascia;
   varying vec3 pos;
   void main(){
     #include <begin_vertex>
     #include <skinbase_vertex>
     #include <skinning_vertex>
     #include <project_vertex>
     pos=mvPosition.xyz;
     fascia=classeLuco;
     gl_PointSize=1.;
   }`,
    fragmentShader: `
    varying float fascia;
    varying vec3 pos;
    uniform float fondo;
    uniform float stima;
    uniform int modo;
    uniform vec2 distanze;
    vec3 gradiente(float t){
      vec3 a=vec3(.025,.4,1.);
      vec3 b=vec3(.02,.96,.55);
      vec3 c=vec3(1.,.72,.05);
      vec3 d=vec3(.99,.07,.12);
      return mix(mix(a,b,smoothstep(.03,.36,t)),mix(c,d,smoothstep(.66,1.,t)),smoothstep(.34,.68,t));
    }
    void main(){
      vec3 n=cross(dFdx(pos),dFdy(pos));
      float luce=.44+.56*abs(dot(n/max(length(n),.0000001),vec3(-.43,.56,.70)));
      vec3 colore;
      if(modo==5){
        float d=-pos.z;
        vec3 c=mix(vec3(.05,.69,.99),vec3(1.,.52,.05),smoothstep(.9*distanze.x,distanze.x,d));
        colore=mix(c,vec3(.32,.27,.48),smoothstep(.9*distanze.y,distanze.y,d));
      }else if(modo==4)colore=mix(vec3(.21,.24,.27),vec3(.08,.58,.96),step(127.,fascia));
      else if(modo==3)colore=vec3(.49,.63,.67);
      else if(modo==6)colore=gradiente(stima);
      else if(fascia<.5&&fondo<0.)colore=vec3(.52,.55,.54);
      else colore=gradiente(fascia<.5?fondo:(fascia-1.)/254.);
      gl_FragColor=vec4(luce*colore,1.);
    }`,
  });
  m.defaultAttributeValues.classeLuco = [0];
  m.onBeforeRender = (renderer, scene, camera, geometry, o, group) => {
    const mode = u.modo.value;
    if (mode === 6) {
      u.stima.value = costo(
        Array.isArray(o.material) ? o.material[group?.materialIndex || 0] : o.material,
        o,
      );
    } else if (mode === 2 || mode === 7) {
      const name = o.name;
      u.fondo.value =
        mode === 7
          ? -1
          : name === 'Isolati di Luco'
            ? 1
            : name.startsWith('Colline')
              ? 0.8
              : name.startsWith('Valle')
                ? 0.45
                : name.startsWith('Rami fini')
                  ? 0
                  : -1;
    } else return;
    m.uniformsNeedUpdate = true;
  };
  return m;
}
const lati = [0, 1, 2, 3, 4, 5, 6, 7, 0, 2, 1, 3, 4, 6, 5, 7, 0, 4, 1, 5, 2, 6, 3, 7];
// Un solo gruppo di linee per i volumi occultati, anche dal tetto.
function rettangoli(engine, nodi) {
  const { bins } = engine;
  const a = nodi.geometry.attributes.position;
  let i = 0;
  for (const b of bins.buckets)
    for (const zone of b.sectors)
      if (zone.active)
        for (const k of zone.list) {
          if (!k.hidden) continue;
          const { min, max } = k.box;
          for (const v of lati)
            a.setXYZ(i++, v & 1 ? max.x : min.x, v & 2 ? max.y : min.y, v & 4 ? max.z : min.z);
        }
  aggiorna(nodi, i);
}
// La superficie su cui impattano i proiettili conserva i triangoli del
// modello originale. Mostriamo il reticolo locale anche in LOD aggressivo.
function reticolo(o, engine, cam) {
  const elenco = engine.portali.closed ? [] : engine.bins.vicine(cam.position, 12);
  let n = 0;
  for (const k of elenco) n += k.ids.length;
  if (!n) {
    o.visible = false;
    return;
  }
  o.visible = true;
  if ((o.geometry.attributes.position?.count || 0) < n) {
    o.geometry.dispose();
    const g = (o.geometry = new T.BufferGeometry());
    const cap = 3 * Math.ceil((n * 1.25) / 3);
    g.setAttribute(
      'position',
      new T.BufferAttribute(new Float32Array(cap * 3), 3).setUsage(T.DynamicDrawUsage),
    );
  }
  const a = o.geometry.attributes.position;
  let j = 0;
  for (const k of elenco) for (let i = 0; i < k.ids.length; i++) a.copyAt(j++, k.p, k.ids[i]);
  aggiorna(o, j);
}
function piano(nodi, sessione) {
  const s = sessione.player.s,
    passo = sessione.traversal;
  const a = nodi.geometry.attributes.position;
  const d = 0.5,
    h = 0.224;
  let i = 0;
  const ox = Math.floor(s.x / d) * d,
    oz = Math.floor(s.z / d) * d;
  for (let j = -18; j <= 18; j++)
    for (let k = -18; k <= 18; k++) {
      const x = ox + j * d,
        z = oz + k * d;
      if (j * j + k * k > 324 || !passo.blocked(s, x, z)) continue;
      const y = (s.layer || s.indoor ? s.feet : passo.ground(x, z)) + 0.095;
      a.setXYZ(i++, x - h, y, z - h);
      a.setXYZ(i++, x + h, y, z - h);
      a.setXYZ(i++, x + h, y, z + h);
      a.setXYZ(i++, x + h, y, z + h);
      a.setXYZ(i++, x - h, y, z + h);
      a.setXYZ(i++, x - h, y, z - h);
    }
  aggiorna(nodi, i);
}
function aggiorna(o, n) {
  const g = o.geometry,
    a = g.attributes.position;
  g.setDrawRange(0, n);
  a.clearUpdateRanges();
  if (n) {
    a.addUpdateRange(0, n * 3);
    a.needsUpdate = true;
  }
}
function ausilio(n, line) {
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.BufferAttribute(new Float32Array(n * 3), 3).setUsage(T.DynamicDrawUsage),
  );
  const conf = {
    color: 0xff5035,
    transparent: true,
    opacity: line ? 0.31 : 0.79,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  };
  const obj = line
    ? new T.LineSegments(g, new T.LineBasicMaterial(conf))
    : new T.Mesh(g, new T.MeshBasicMaterial({ ...conf, side: T.DoubleSide }));
  obj.frustumCulled = false;
  return obj;
}
export class Viste {
  constructor(engine, sessione) {
    this.engine = engine;
    this.sessione = sessione;
    this.id = 0;
    this.filo = new T.MeshBasicMaterial({ wireframe: true, color: 0x62e6c1, toneMapped: false });
    this.mat = tecnico();
    this.back = new T.Color(0x0a1015);
    this.overlay = new T.Scene();
  }
  cambia(id) {
    this.id = (id + VISTE.length) % VISTE.length;
    const e = this.engine;
    this.rev = -1;
    this.check = -1e5;
    this.mat.uniforms.modo.value = this.id;
    if (this.id) e.scene.userData.diagnosi = this;
    else delete e.scene.userData.diagnosi;
    e.ombre.invalidate();
    e.film?.invalidate();
    e.touchShadow();
    this.overlay.clear();
    if (this.id === 4) {
      if (!this.rete) {
        this.rete = new T.Mesh(
          new T.BufferGeometry(),
          new T.MeshBasicMaterial({
            wireframe: true,
            transparent: true,
            opacity: 0.52,
            color: 0xaeefff,
            toneMapped: false,
            depthWrite: false,
          }),
        );
        this.rete.frustumCulled = false;
        this.rete.renderOrder = -1;
      }
      this.overlay.add(this.rete, (this.muri ??= ausilio(37 * 37 * 6, false)));
    }
    return this.id;
  }
  draw(scene, cam, sky) {
    const e = this.engine,
      r = e.renderer,
      b = e.bins,
      mode = this.id;
    if (mode === 4 && performance.now() - this.check > 143) {
      this.check = performance.now();
      piano(this.muri, this.sessione);
      reticolo(this.rete, e, cam);
    }
    if (mode === 5) this.mat.uniforms.distanze.value.set(e.ombre.stats.split, e.ombre.stats.far);
    if (this.rev !== b.eye.rev) {
      if (mode === 2 || mode === 4 || mode === 7) attributi(e, cam, mode);
      else if (mode === 3) {
        const n = b.stats.hidden * 24;
        if (!this.box || n > this.box.geometry.attributes.position.count) {
          if (this.box) {
            this.box.geometry.dispose();
            this.box.material.dispose();
            this.overlay.clear();
          }
          this.box = ausilio(Math.max(1536, Math.ceil(n * 1.25)), true);
        }
        if (!this.box.parent) this.overlay.add(this.box);
        rettangoli(e, this.box);
      }
      this.rev = b.eye.rev;
    }
    const mat = scene.overrideMaterial,
      back = scene.background,
      vis = sky.visible,
      clear = r.autoClear,
      shadow = r.shadowMap.needsUpdate;
    const corpo = this.sessione.operatore.body?.mesh,
      visibile = corpo?.visible;
    try {
      scene.overrideMaterial = mode === 1 ? this.filo : this.mat;
      scene.background = this.back;
      sky.visible = false;
      if (corpo && !this.sessione.operatore.external) corpo.visible = false;
      r.shadowMap.needsUpdate = false;
      r.render(scene, cam);
      if (this.overlay.children.length) {
        r.autoClear = false;
        r.render(this.overlay, cam);
      }
    } finally {
      scene.overrideMaterial = mat;
      scene.background = back;
      sky.visible = vis;
      if (corpo) corpo.visible = visibile;
      r.autoClear = clear;
      r.shadowMap.needsUpdate = shadow;
    }
  }
}
