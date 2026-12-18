import * as T from 'three';
import { SetFotografico, rilasciaOggetto } from './Set.js';
import { createViewmodel } from '../viewmodel.js';
import { statoGesto, poseDisponibili } from './Provamano.js';
import { componenti, riscontro } from './Riscontro.js';
import { cerniere } from '../moto/Cerniere.js';
import { M } from './Impasto.js';

const nomi = Object.fromEntries(Object.entries(M).map(([k, n]) => [n, k]));
const centro = new T.Vector3(),
  v = new T.Vector3(),
  u = new T.Vector3(),
  delta = new T.Quaternion();
const bianco = 0xe9eeed;
const tinta = (color) =>
  new T.MeshBasicMaterial({
    color,
    side: T.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    toneMapped: false,
  });
export class BancoOttico {
  constructor(canvas, profilo) {
    this.set = new SetFotografico(canvas, { interattivo: true });
    this.profilo = profilo;
    this.canvas = canvas;
    this.ray = new T.Raycaster();
    this.sagoma = new T.Box3Helper(new T.Box3(), 0xf3b14a);
    this.sagoma.visible = false;
    this.sagoma.material.depthTest = false;
    this.sagoma.renderOrder = 8;
    this.set.scene.add(this.sagoma);
    this.set.controlli.addEventListener('change', () => (this.aggiorna = true));
    this.over = [];
    this.flags = {
      filo: false,
      normali: false,
      ingombro: false,
      perni: false,
      sola: false,
      ricambi: false,
    };
    this.stile = 0;
    this.proiezione = 7;
    this.orto = false;
    this.t = 0;
    this.fps = false;
    this.inMoto = false;
    this.velocita = 1;
    this.fermo = new T.Quaternion();
    this.centroRig = new T.Vector3();
    this.automatica = true;
    this.set.controlli.addEventListener('start', () => (this.automatica = false));
    this.asse = new T.AxesHelper(0.18);
    this.asse.visible = false;
    this.set.scene.add(this.asse);
    this.vuoto = new T.MeshBasicMaterial({ visible: false });
    this.filo = new T.MeshBasicMaterial({ color: bianco, wireframe: true });
    this.normal = new T.MeshNormalMaterial({ side: T.DoubleSide });
    this.colori = [tinta(0xff8e29), tinta(0x26c2dc)];
  }
  misura() {
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1, 2900 / width);
    this.set.misura(Math.round(width * dpr), Math.round(height * dpr));
    this.vm?.resize(this.set.aspect);
    if (this.automatica && this.kit) this.vista();
    this.aggiorna = true;
  }
  pulisci() {
    this.evidenzia([]);
    for (const parte of this.parti || []) {
      const { m, materiale, assi, origine } = parte;
      m.material = materiale;
      if (origine) {
        m.geometry.dispose();
        m.geometry.setAttribute('position', origine);
      }
      if (assi) rilasciaOggetto(assi);
    }
  }
  mostra(w, stile = 0, livello = 'studio') {
    this.pulisci();
    this.stile = stile;
    this.w = w;
    this.livello = livello;
    this.kit = this.set.mostra(w, stile, livello);
    this.ferma();
    this.centro = this.set.tenda.position.clone();
    this.gesti = poseDisponibili(w);
    this.parti = [];
    for (const [indice, m] of this.kit.pieces.entries()) {
      if (!m.isMesh) continue;
      const assi = new T.AxesHelper(this.set.raggio * 196);
      m.add(assi);
      assi.material.depthTest = false;
      assi.renderOrder = 10;
      assi.visible = false;
      const { elementi, facce } = componenti(m.geometry);
      this.parti.push({ indice, m, materiale: m.material, visibile: m.visible, elementi, facce, assi });
    }
    this.flags.sola = false;
    this.separazione = 0;
    this.selezione = [];
    this.stato();
    this.vista(this.proiezione, this.orto);
  }
  ferma() {
    this.t = 0;
    this.gesto = null;
    this.inMoto = false;
    this.giro = false;
    this.aggiorna = true;
  }
  vista(id = this.proiezione, orto = this.orto) {
    this.proiezione = +id;
    this.orto = orto;
    this.automatica = true;
    const h = this.canvas.clientHeight;
    const bordi = h < 355 ? 68 : h < 485 ? 77 : Math.min(128, Math.max(89, h * 0.161));
    this.set.vista(this.proiezione, this.orto, 1.13, 1 / Math.max(0.48, 1 - (2 * bordi) / h));
    this.aggiorna = true;
  }
  proietta(orto) {
    const a = this.set;
    const asse = a.cam.position.clone().sub(a.controlli.target);
    const t = a.controlli.target.clone();
    const altezza = a.cam.isPerspectiveCamera
      ? (asse.length() * Math.tan((a.cam.fov * Math.PI) / 360)) / a.cam.zoom
      : 1 / a.cam.zoom;
    this.orto = orto;
    a.cam = orto ? a.ortho : a.camera;
    a.cam.zoom = orto ? 1 / altezza : 1;
    a.cam.position
      .copy(asse)
      .setLength(orto ? Math.max(a.raggio * 4, 1) : altezza / Math.tan((a.cam.fov * Math.PI) / 360))
      .add(t);
    a.cam.up.set(0, 1, 0);
    a.cam.lookAt(t);
    a.cam.updateProjectionMatrix();
    a.controlli.object = a.cam;
    a.controlli.update();
    this.aggiorna = true;
  }
  nome([i, j]) {
    const p = this.parti.find((o) => o.indice === i);
    return (
      p.m.name +
      (j == null ? '' : ' · ' + (j + 1) + ' / ' + (nomi[p.elementi[j].materiale] || 'superficie'))
    );
  }
  indica(x, y) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(
      new T.Vector2((2 * (x - r.left)) / r.width - 1, 1 - (2 * (y - r.top)) / r.height),
      this.set.cam,
    );
    const close = this.ray.intersectObjects(
      this.parti.filter((p) => p.m.visible && p.m.parent.visible).map((p) => p.m),
      false,
    );
    for (const h of close) {
      const p = this.parti.find((p) => p.m === h.object);
      const j = p.facce[h.faceIndex];
      if (!this.flags.sola || this.selezione.some((a) => a[0] === p.indice && (a[1] == null || a[1] === j)))
        return [p.indice, j];
    }
  }
  evidenzia(coppie = []) {
    for (const { m } of this.over) {
      m.removeFromParent();
      m.geometry.dispose();
    }
    this.over = [];
    this.selezione = coppie;
    if (!coppie.length) this.flags.sola = false;
    for (const [n, [i, j]] of coppie.entries()) {
      const p = this.parti.find((o) => o.indice === i);
      if (!p) continue;
      const a = p.m.geometry,
        g = new T.BufferGeometry();
      const e = j == null ? null : p.elementi[j];
      for (const [nome, attr] of Object.entries(a.attributes)) g.setAttribute(nome, attr);
      g.setIndex(e ? e.indici : a.index);
      const m = new T.Mesh(g, this.colori[n]);
      m.renderOrder = 6;
      p.m.add(m);
      this.over.push({ m, p, e });
    }
    this.aggiorna = true;
  }
  centra() {
    this.set.scene.updateMatrixWorld(true);
    this.automatica = false;
    const b = this.limiti();
    if (b.isEmpty()) return;
    const s = this.set,
      c = s.cam;
    b.getCenter(centro);
    const h = Math.max(0.003, (b.getSize(v).length() * 0.62) / Math.min(1, s.aspect));
    u.subVectors(c.position, s.controlli.target).normalize();
    s.controlli.target.copy(centro);
    const d = c.isPerspectiveCamera ? h / Math.tan((Math.PI * c.fov) / 360) : s.raggio * 4;
    c.position.copy(u).multiplyScalar(d).add(centro);
    c.zoom = c.isPerspectiveCamera ? 1 : 1 / h;
    c.updateProjectionMatrix();
    s.controlli.update();
    this.aggiorna = true;
  }
  limiti() {
    const b = this.sagoma.box.makeEmpty();
    if (!this.over.length) {
      for (const p of this.parti)
        if (p.m.visible && p.m.parent.visible)
          b.union(p.m.geometry.boundingBox.clone().applyMatrix4(p.m.matrixWorld));
    } else
      for (const { m, p, e } of this.over) {
        if (!e) b.union(p.m.geometry.boundingBox.clone().applyMatrix4(p.m.matrixWorld));
        else
          for (const i of e.indici)
            b.expandByPoint(
              v.fromBufferAttribute(m.geometry.attributes.position, i).applyMatrix4(p.m.matrixWorld),
            );
      }
    return b;
  }
  esplodi(f) {
    this.separazione = f;
    const s = this.set;
    for (const p of this.parti) {
      const g = p.m.geometry;
      p.m.userData.esploso = !!f;
      if (!p.origine) {
        g.dispose();
        p.origine = g.attributes.position;
        g.setAttribute('position', p.origine.clone());
        for (const a of this.over)
          if (a.p === p) a.m.geometry.setAttribute('position', g.attributes.position);
      }
      const pos = g.attributes.position;
      pos.array.set(p.origine.array);
      if (f) {
        const r = s.raggio * 1000;
        for (const e of p.elementi) {
          const scarto = e.box.getCenter(v).applyMatrix4(p.m.matrixWorld);
          if (scarto.lengthSq() < 0.000001) scarto.set(Math.sin(e.id), 1, Math.cos(e.id));
          const taille = e.box.getSize(u).length();
          // Anche alimenti costituiti da una sola mesh possono essere aperti
          // nelle loro isole, senza separare i triangoli della stessa superficie.
          scarto.normalize().multiplyScalar(r * f * (0.13 + 0.31 / (1 + taille / r)));
          scarto.applyQuaternion(p.m.getWorldQuaternion(delta).invert());
          e.vertici ??= new Set(e.indici);
          for (const j of e.vertici) pos.setXYZ(j, pos.getX(j) + v.x, pos.getY(j) + v.y, pos.getZ(j) + v.z);
        }
      }
      pos.needsUpdate = true;
      g.computeBoundingBox();
      g.computeBoundingSphere();
    }
    for (const { m } of this.over) m.geometry.computeBoundingSphere();
    if (this.automatica) this.vista();
    this.aggiorna = true;
  }
  verifica() {
    if (this.separazione) this.esplodi(0);
    this.inMoto = this.giro = false;
    this.stato();
    return riscontro(this.kit);
  }

  posa(tempo) {
    this.aggiorna = true;
    this.t = tempo;
    this.forzaPosa = true;
  }
  visuale(on) {
    this.fps = on;
    this.set.controlli.enabled = !on;
    this.forzaPosa = this.aggiorna = true;
  }
  stato(dt = 1 / 60) {
    const { set: s, kit: k, flags: f } = this;
    const animata = this.gesto || this.fps;
    const r = s.tenda;
    if (animata) {
      if (!this.vm) {
        this.vm = createViewmodel(() => this.stile);
        this.vm.customize(this.profilo);
      }
      const vm = this.vm;
      vm.resize(s.aspect);
      const attesa = this.gesti.find((g) => g.mode === 'idle');
      const riparti =
        this.rif !== k || this.forzaPosa || this.ultimoGesto !== this.gesto || this.t < this.ultimaFase;
      if (riparti) {
        const stato = statoGesto(this.w, attesa, 0);
        for (let n = 0; n < 5; n++) vm.update(1 / 60, stato);
        this.fermo.copy(vm.rig.quaternion).invert();
        this.centroRig.copy(vm.rig.position);
        this.rif = k;
        this.forzaPosa = false;
      }
      const g = this.gesto || attesa;
      // La pausa resta ferma anche se si cambia luce o si orbita.
      // Il cursore ripercorre gli ultimi campioni per l'inerzia del rig.
      if (riparti) {
        const campioni = Math.min(18, Math.floor(this.t * g.seconds * 60));
        for (let n = campioni; n >= 0; n--)
          vm.update(1 / 60, statoGesto(this.w, g, this.t - n / (g.seconds * 60)));
      } else if (this.t !== this.ultimaFase) vm.update(dt, statoGesto(this.w, g, this.t));
      this.ultimaFase = this.t;
      this.ultimoGesto = this.gesto;
      if (this.fps) return;
      const a = vm.kits[this.w.id];
      // Scarti dal rispettivo punto di riposo. Il rig può così muovere
      // anche Hero e LOD, che hanno centri diversi per pochi decimi.
      r.quaternion.copy(vm.rig.quaternion).multiply(this.fermo);
      r.position
        .copy(this.centro)
        .applyQuaternion(r.quaternion)
        .addScaledVector(v.subVectors(vm.rig.position, this.centroRig), 0.00025);
      for (const { indice, m } of this.parti) {
        const o = a.pieces[indice];
        if (!o) continue;
        m.position.subVectors(o.position, o.userData.home).add(m.userData.home);
        m.quaternion.copy(o.quaternion);
        m.scale.copy(o.scale);
        m.visible = o.visible;
        const scorte = m.userData.dosi;
        if (scorte && o.userData.dosi) {
          const n = o.userData.dosi.indexOf(o.geometry.drawRange.count);
          m.geometry.setDrawRange(
            0,
            n >= 0
              ? scorte[Math.round((n * (scorte.length - 1)) / (o.userData.dosi.length - 1))]
              : Infinity,
          );
        }
      }
      k.movimento.copy(a.movimento);
    } else {
      r.quaternion.identity();
      r.position.copy(this.centro);
      for (const p of this.parti) {
        const m = p.m;
        m.position.copy(m.userData.home);
        m.quaternion.identity();
        m.scale.setScalar(1);
        m.visible = p.visibile || f.ricambi;
        if (m.userData.dosi) m.geometry.setDrawRange(0, Infinity);
      }
      k.movimento.set(this.w.id * 0.41, 0, 0, 0);
    }
    if (this.w.key === 'fune') cerniere(k, 'fune', 10);
    const materiale = f.normali ? this.normal : f.filo ? this.filo : null;
    this.normal.wireframe = f.filo;
    this.filo.color.setHex(s.idxLuce === 0 ? 0x1d302d : bianco);
    for (const p of this.parti) {
      const { m } = p;
      const scelto = this.selezione.find((q) => q[0] === p.indice);
      const evidenza = scelto && scelto[1] == null;
      m.material = f.sola && !evidenza ? this.vuoto : materiale || p.materiale;
      m.castShadow = !f.sola && !f.normali && !f.filo && !p.materiale.transparent;
      p.assi.visible = f.perni && (!f.sola || !!scelto);
    }
    for (const [j, o] of this.over.entries()) {
      // L'isolamento riusa il materiale PBR e gli UV originali.
      o.m.visible = !(f.sola && !o.e);
      o.m.material = f.sola && this.over.length === 1 ? materiale || o.p.materiale : this.colori[j];
    }
    s.tenda.updateMatrixWorld(true);
    this.asse.visible = f.perni;
    this.sagoma.visible = f.ingombro && !this.limiti().isEmpty();
    s.nascondiOmbra = Boolean(this.separazione || f.sola || f.normali || this.gesto);
  }
  frame(dt) {
    if (this.giro && !this.fps) {
      this.automatica = false;
      const s = this.set,
        c = s.cam;
      const t = s.controlli.target;
      c.position
        .sub(t)
        .applyAxisAngle(u.set(0, 1, 0), -0.54 * dt)
        .add(t);
      s.controlli.update();
      this.aggiorna = true;
    }
    if (this.inMoto && this.gesto) {
      this.t = (this.t + (dt * this.velocita) / this.gesto.seconds) % 1;
      this.aggiorna = true;
    }
    if (!this.aggiorna) return;
    this.stato(dt * this.velocita);
    this.aggiorna = false;
    if (this.fps) {
      const vm = this.vm,
        s = this.set;
      vm.scene.background = s.scene.background;
      vm.scene.environment = s.scene.environment;
      vm.scene.environmentIntensity = s.scene.environmentIntensity;
      let principale = true;
      for (const luce of vm.scene.children)
        if (luce.isLight) {
          const sorgente = luce.isHemisphereLight ? s.cielo : principale ? s.sorgente : s.lato;
          if (luce.isDirectionalLight) principale = false;
          luce.color.copy(sorgente.color);
          luce.intensity = sorgente.intensity;
        }
      s.r.render(vm.scene, vm.camera);
      const { triangles, calls } = s.r.info.render;
      return { triangles, calls };
    }
    return this.set.disegna();
  }
  chiudi() {
    this.pulisci();
    if (this.vm) {
      this.vm.scene.traverse((o) => {
        if (o.isSkinnedMesh) o.skeleton.dispose();
        if (o.isInstancedMesh) o.dispose();
      });
      rilasciaOggetto(this.vm.scene);
    }
    for (const m of [this.filo, this.normal, this.vuoto, ...this.colori]) m.dispose();
    this.set.chiudi();
  }
}
