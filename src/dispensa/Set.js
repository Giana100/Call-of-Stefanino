// Banco fotografico e ambiente di ispezione, condiviso con l'esportatore del catalogo.
// Una sola WebGLRenderer per le viste. Unità dello stampo in mm, studio in metri.
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { creaScultura } from './Modello.js';
import { dimostra, risistema, squadra } from '../moto/Meccanismi.js';
export const LUCI = [
  ['Carta bianca', '#f3f2eb', '#bdc4c9', 0xfff4dd, 0xe4f2ff, 0xffedca, 2.31, 1.37, 2.27, 1.05],
  ['Grafite', '#34454a', '#11171d', 0xffe2bb, 0xbedcff, 0xffecc6, 2.54, 0.93, 3.29, 0.98],
  ['Luce naturale', '#cedbde', '#8196a7', 0xfff1cf, 0xbae1ff, 0xfff9e1, 2.94, 1.24, 1.24, 1.08],
  ['Tramonto', '#af6c45', '#382335', 0xffad67, 0x7985da, 0xff7635, 3.25, 0.93, 3.22, 0.57],
  ['Notte', '#203049', '#070d17', 0xaaccff, 0x728ce6, 0x80baff, 1.27, 0.34, 2.33, 0.23],
  ['Interno del Valeri', '#827461', '#2d2925', 0xffdb9f, 0xd8f3de, 0xffcc7a, 2.08, 0.97, 1.69, 0.74],
  ['Orda zombie', '#3d4443', '#1f101a', 0xb2dfd2, 0x82a6cc, 0xff3927, 1.81, 0.72, 4.44, 0.38],
];
export const ANGOLI = [
  ['Fronte', 0, 0, -1],
  ['Retro', 0, 0, 1],
  ['Sinistra', -1, 0, 0],
  ['Destra', 1, 0, 0],
  ['Sopra', 0, 1, 0],
  ['Sotto', 0, -1, 0],
  ['Tre quarti anteriore', -0.83, 0.39, -0.71],
  ['Tre quarti posteriore', -0.94, 0.35, 0.72],
];
export const LIVELLI = ['studio', 'fps', 'squadra', 'medio', 'lontano', 'terra', 'icona'];
const { max, min, tan, PI } = Math;
export function rilasciaOggetto(radice) {
  const materiali = new Set(),
    geometrie = new Set();
  radice.traverse((o) => {
    if (o.material) materiali.add(o.material);
    if (o.geometry) geometrie.add(o.geometry);
  });
  radice.removeFromParent();
  for (const g of geometrie) g.dispose();
  for (const m of materiali) m.dispose();
}
export class SetFotografico {
  constructor(canvas, { w = 1024, h = 666, ombra = 1536, interattivo = false } = {}) {
    const r = (this.r = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: !interattivo,
    }));
    r.outputColorSpace = T.SRGBColorSpace;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.915;
    r.shadowMap.enabled = !!ombra;
    r.shadowMap.type = T.PCFShadowMap;
    const sc = (this.scene = new T.Scene());
    const camera = (this.camera = new T.PerspectiveCamera(26, w / h, 0.0007, 30));
    const ortho = (this.ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0.0007, 30));
    this.cam = camera;
    this.tenda = new T.Group();
    sc.add(this.tenda);
    const pmrem = new T.PMREMGenerator(r),
      stanza = new RoomEnvironment();
    this.riflessi = pmrem.fromScene(stanza, 0.025);
    sc.environment = this.riflessi.texture;
    pmrem.dispose();
    stanza.dispose();
    this.sorgente = new T.DirectionalLight();
    this.lato = new T.DirectionalLight();
    this.cielo = new T.HemisphereLight(0xfff8ed, 0xc6ae9c, 1);
    sc.add(this.sorgente, this.lato, this.cielo);
    if (ombra) {
      const l = this.sorgente;
      l.castShadow = true;
      l.shadow.mapSize.set(ombra, ombra);
      l.shadow.bias = -0.00017;
      l.shadow.normalBias = 0.00056;
      l.shadow.radius = 3;
    }
    this.fondo = new T.Mesh(
      new T.PlaneGeometry(20, 20),
      new T.ShadowMaterial({ opacity: 0.195, transparent: true, depthWrite: false }),
    );
    this.fondo.rotation.x = -PI / 2;
    this.fondo.receiveShadow = true;
    sc.add(this.fondo);
    this.interattivo = interattivo;
    if (interattivo) {
      this.controlli = new OrbitControls(camera, canvas);
      this.controlli.enableDamping = false;
      this.controlli.zoomToCursor = true;
      this.controlli.minDistance = 0.001;
      this.controlli.maxDistance = 15;
      this.controlli.maxZoom = 160;
    }
    this.misura(w, h);
    this.luce(1);
  }
  luce(i = 1) {
    const [, centro, lato, principale, riempimento, bordo, intensita, k, t, env] = LUCI[i];
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = 384;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(181, 117, 4, 165, 85, 313);
    grad.addColorStop(0, centro);
    grad.addColorStop(1, lato);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 384, 384);
    this.scene.background?.dispose();
    this.scene.background = new T.CanvasTexture(c);
    this.scene.background.colorSpace = T.SRGBColorSpace;
    this.scene.environmentIntensity = env * 0.38;
    this.sorgente.color.setHex(principale);
    this.sorgente.intensity = intensita;
    this.cielo.color.setHex(riempimento);
    this.cielo.intensity = k;
    this.lato.color.setHex(bordo);
    this.lato.intensity = t;
    this.idxLuce = i;
  }
  misura(w, h) {
    this.aspect = w / h;
    this.r.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.ortho.left = -w / h;
    this.ortho.right = w / h;
    this.ortho.updateProjectionMatrix();
  }
  mostra(w, stile = 0, uso = 'studio') {
    if (this.kit) rilasciaOggetto(this.kit.root);
    const kit = (this.kit = creaScultura(this.tenda, w, uso, stile));
    this.w = w;
    this.tenda.rotation.set(0, 0, 0);
    this.tenda.position.setScalar(0);
    this.tenda.scale.setScalar(0.001);
    this.tenda.updateMatrixWorld(true);
    const b = (this.extent = new T.Box3());
    for (const m of kit.pieces)
      if (m.isMesh && m.visible) {
        m.castShadow = !m.material.transparent;
        m.receiveShadow = !m.material.transparent;
        b.expandByObject(m, true);
      }
    const centro = b.getCenter(new T.Vector3());
    this.tenda.position.copy(centro).negate();
    b.translate(this.tenda.position);
    this.raggio = b.getSize(new T.Vector3()).length() * 0.5;
    this.fondo.position.y = b.min.y - 0.001;
    const d = this.raggio * 1.15;
    Object.assign(this.sorgente.shadow.camera, {
      left: -d,
      right: d,
      top: d,
      bottom: -d,
      near: 0.15,
      far: 9,
    });
    this.sorgente.shadow.camera.updateProjectionMatrix();
    this.tenda.updateMatrixWorld(true);
    this.vista(7);
    return kit;
  }
  luciCamera() {
    const q = this.cam.quaternion;
    this.sorgente.position
      .set(this.idxLuce === 3 ? -2.7 : -1.9, this.idxLuce === 3 ? 1.16 : 2.45, 1.63)
      .applyQuaternion(q);
    this.lato.position.set(2.25, 1.39, -2.25).applyQuaternion(q);
  }
  vista(
    direzione = 7,
    orto = typeof direzione === 'number' && direzione < 6,
    margine = 1.13,
    verticale = margine,
  ) {
    const dir = Array.isArray(direzione) ? direzione : ANGOLI[direzione].slice(1);
    const c = (this.cam = orto ? this.ortho : this.camera);
    const z = new T.Vector3(...dir).normalize(),
      y = new T.Vector3(0, 1, 0);
    if (Math.abs(z.y) > 0.9999) y.set(0, 0, -Math.sign(z.y));
    const x = new T.Vector3().crossVectors(y, z).normalize();
    y.crossVectors(z, x);
    c.up.copy(y);
    const tanf = tan((PI * this.camera.fov) / 360);
    let d = 0,
      r = 0;
    const v = new T.Vector3();
    for (const m of this.kit.pieces) {
      if (!m.isMesh || !m.visible) continue;
      m.updateWorldMatrix(true, false);
      const attr = m.geometry.attributes.position;
      for (let i = 0; i < attr.count; i++) {
        v.fromBufferAttribute(attr, i).applyMatrix4(m.matrixWorld);
        const t = max((Math.abs(v.dot(x)) * margine) / this.aspect, Math.abs(v.dot(y)) * verticale);
        r = max(r, t);
        d = max(d, v.dot(z) + t / tanf);
      }
    }
    c.zoom = orto ? 1 / max(0.02, r) : 1;
    c.position.copy(z).multiplyScalar(orto ? this.raggio * 3.55 : d);
    c.lookAt(0, 0, 0);
    c.updateProjectionMatrix();
    if (this.controlli) {
      // L'asse verticale resta quello del mondo mentre si orbita. Ai poli
      // il limite sferico di OrbitControls conserva l'orientamento della tavola.
      c.up.set(0, 1, 0);
      this.controlli.object = c;
      this.controlli.target.set(0, 0, 0);
      this.controlli.update();
    }
    this.fondo.visible = !orto && z.y > 0.04;
    this.luciCamera();
    return d;
  }
  anima(azione, u, dt = 1 / 60) {
    const kit = this.kit;
    risistema(kit);
    if (azione === 'ispezione') dimostra(kit, this.w, dt, u);
    if (azione === 'uso' || azione === 'ricarica') {
      kit.dalColpo = azione === 'uso' ? u * this.w.cycle : 10;
      squadra(
        kit,
        this.w,
        dt,
        { aspetto: 0, inspect: 0, reload: azione === 'ricarica' ? u : 0, fire: azione === 'uso' ? 1 : 0 },
        false,
      );
    }
    kit.movimento.x = u * 4;
    kit.movimento.z = Math.sin(u * PI);
  }
  disegna() {
    this.luciCamera();
    if (this.interattivo)
      this.fondo.visible = this.cam.isPerspectiveCamera && this.cam.position.y > 0 && !this.nascondiOmbra;
    this.r.render(this.scene, this.cam);
    const { triangles, calls } = this.r.info.render;
    return { triangles, calls };
  }
  chiudi() {
    this.controlli?.dispose();
    this.scene.background?.dispose();
    this.sorgente.shadow.dispose();
    this.riflessi.dispose();
    rilasciaOggetto(this.scene);
    this.r.dispose();
    this.r.forceContextLoss();
  }
}
