import * as T from 'three';
import { attori, voci, azioni, credits, inventario, perId } from './Catalogo.js';
import { Campione } from './Campione.js';
import { mimica } from './Volto.js';
import { memoria, wrap, saturate } from './Archivio.js';
const { min, max, cos, sin, PI, floor } = Math;
const { clamp, damp } = T.MathUtils;
const ui = `
<div class="asHead">
 <svg viewBox="0 0 42 44"><use href="#bolt"/></svg>
 <div><small>LUCO DI MUGELLO</small><b>Studio animazioni</b></div>
 <div class="asStats"><output id="asPerf">GPU · PREPARAZIONE</output><output id="asSource"></output></div>
 <button id="asInventory" title="Scarica inventario in JSON">INVENTARIO ↓</button>
 <button id="asClose" aria-label="Chiudi studio">CHIUDI <span>Esc</span></button>
</div>
<div class="asSide">
 <label>Personaggio<select id="asActor"></select></label>
 <label>Categoria<select id="asType"></select></label>
 <div class="asSearch"><input type="search" id="asQuery" placeholder="Cerca un movimento" aria-label="Cerca un movimento"><output id="asCount"></output></div>
 <div id="asLibrary" role="listbox" aria-label="Movimenti"></div>
</div>
<div class="asViewport">
 <canvas id="asScreen" aria-label="Modelli nello studio. Trascina per ruotare, rotella per lo zoom"></canvas>
 <div class="asPlate"><div><b>A</b> <span id="asA"></span></div><div id="asSecond" hidden><b>B</b> <span id="asB"></span></div></div>
 <div class="asToolbar">
 <button id="asFit">Corpo</button><button id="asHead">Viso</button><button id="asFeet">Piedi</button>
 <button id="asCompare" aria-pressed="false">Confronta A / B</button>
 <button id="asFall" title="Applica un impulso al torace">Ragdoll</button>
 </div>
</div>
<div class="asActions">
 <div class="asControls">
  <label><input type="checkbox" id="asSkel"> Scheletro</label><label><input type="checkbox" id="asBones"> Ossa</label>
  <label><input type="checkbox" id="asHit"> Hitbox</label><label><input type="checkbox" id="asIK"> Contatti IK</label>
  <label class="asFace">Espressione<select id="asExpression"></select></label>
  <label class="asFade">Transizione<select id="asBlend"><option value="0">Taglio</option><option value=".14">140 ms</option><option value=".32" selected>320 ms</option><option value=".65">650 ms</option><option value="1.5">1,5 s</option></select></label>
 </div>
 <div id="asChoice" hidden><label>Clip B<select id="asOther"></select></label><button id="asTestFade">Transizione A → B</button><span id="asOriginB"></span></div>
 <div class="asTransport">
  <button id="asPlay" aria-label="Pausa o riproduci" title="Spazio">Ⅱ</button>
  <button id="asPrev" aria-label="Fotogramma precedente" title="Freccia sinistra">−1</button>
  <button id="asNext" aria-label="Fotogramma successivo" title="Freccia destra">+1</button>
  <output id="asFrame"></output><input type="range" id="asTime" min="0" max="1000" value="0" aria-label="Posizione nel tempo">
  <label><input type="checkbox" id="asLoop" checked> Loop</label>
  <select aria-label="Velocità" id="asSpeed"><option value=".1">0,1×</option><option value=".25">0,25×</option><option value=".5">0,5×</option><option value="1" selected>1×</option><option value="1.5">1,5×</option><option value="2">2×</option></select>
 </div>
</div>`;
const $ = (s) => document.getElementById('as' + s);
function palco(profile) {
  const scene = new T.Scene();
  scene.background = new T.Color(0x26303b);
  scene.fog = new T.FogExp2(0x26303b, 0.156);
  const key = new T.DirectionalLight(0xffedd4, 2.84),
    rim = new T.DirectionalLight(0xa6ddff, 2.88);
  key.position.set(2.41, 3.4, 2.04);
  rim.position.set(-1.94, 1.6, -1.441);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.009;
  key.shadow.bias = -0.0003;
  key.shadow.radius = 2;
  Object.assign(key.shadow.camera, {
    left: -2.12,
    right: 2.12,
    bottom: -2.12,
    top: 2.12,
    near: 0.61,
    far: 10,
  });
  key.shadow.camera.updateProjectionMatrix();
  scene.add(key, rim, new T.HemisphereLight(0xe8f2ff, 0xa9968e, 1.71));
  const floor = new T.Mesh(
    new T.CircleGeometry(26, 72),
    new T.MeshStandardMaterial({ color: 0x303b44, roughness: 0.73 }),
  );
  floor.rotation.x = -PI / 2;
  floor.position.y = -0.008;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new T.GridHelper(19, 38, 0x53636c, 0x48575c);
  grid.material.transparent = true;
  grid.material.opacity = 0.63;
  grid.position.y = -0.006;
  scene.add(grid);
  for (const [r, w, c] of [
    [0.817, 0.005, 0x8b9b9f],
    [0.834, 0.002, 0x526266],
    [1.8, 0.006, 0x536270],
  ]) {
    const rim = new T.Mesh(new T.RingGeometry(r, r + w, 96), new T.MeshBasicMaterial({ color: c }));
    rim.rotation.x = -PI / 2;
    rim.position.y = -0.001;
    scene.add(rim);
  }
  const dashes = [];
  for (let i = 0; i < 72; i++)
    for (let j = 0; j < 2; j++) {
      let t = (i * PI) / 36,
        r = 0.793 - j * (i % 9 === 0 ? 0.076 : i % 3 === 0 ? 0.039 : 0.019);
      dashes.push(r * sin(t), 0.001, r * cos(t));
    }
  const line = new T.BufferGeometry();
  line.setAttribute('position', new T.Float32BufferAttribute(dashes, 3));
  scene.add(new T.LineSegments(line, new T.LineBasicMaterial({ color: 0xeea348 })));
  const subject = new Campione(scene, profile);
  return { scene, subject };
}
export class Studio {
  constructor(profile, close) {
    this.profile = profile;
    this.close = close;
    const root = (this.root = document.createElement('section'));
    root.hidden = true;
    root.id = 'animationStudio';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Studio animazioni');
    root.setAttribute('aria-modal', 'true');
    root.innerHTML = ui;
    document.body.appendChild(root);
    const r = (this.r = new T.WebGLRenderer({
      canvas: $('Screen'),
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    }));
    r.shadowMap.enabled = true;
    r.shadowMap.type = T.PCFShadowMap;
    r.info.autoReset = false;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.31;
    this.cam = new T.PerspectiveCamera(39, 1, 0.016, 35);
    this.a = palco(profile);
    this.b = palco(profile);
    this.a.subject.actor(attori[0]);
    this.playing = true;
    this.cursor = 0;
    this.compare = false;
    this.index = 0;
    this.current = voci[0];
    this.second = perId.get('passo.sprint.0');
    this.last = 0;
    this.cpu = 0;
    this.delta = 0;
    this.setup();
    this.zoom('Fit');
    this.changed();
  }
  setup() {
    $('Close').onclick = this.close;
    $('Inventory').onclick = () => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(
        new Blob([JSON.stringify(inventario(), null, 2)], { type: 'application/json' }),
      );
      link.download = 'Luco_animazioni.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 2500);
    };
    for (const a of attori) $('Actor').add(new Option(a.name, a.id));
    $('Actor').onchange = () => this.setPerson();
    for (const section of new Set(voci.map((g) => g.classe))) $('Type').add(new Option(section, section));
    $('Type').add(new Option('Tutto il catalogo', ''));
    $('Type').onchange = () => {
      $('Query').value = '';
      this.list(true);
    };
    $('Query').oninput = () => this.list(false);
    $('Expression').add(new Option('Automatica', ''));
    for (const k of Object.keys(mimica)) $('Expression').add(new Option(k, k));
    $('Expression').onchange = () => {
      if ($('Expression').value) this.zoom('Head');
      this.delta = 0.36;
    };
    for (const key of ['Fit', 'Head', 'Feet']) $(key).onclick = () => this.zoom(key);
    $('Fall').onclick = () => {
      const a = this.a.subject;
      if (a.caduta.active) {
        a.reset();
        this.time(0);
      } else {
        a.startFall();
        this.play(true);
      }
    };
    $('Compare').onclick = () => {
      this.compare = !this.compare;
      if (this.compare) this.b.subject.actor(this.a.subject.spec);
      $('Compare').setAttribute('aria-pressed', String(this.compare));
      $('Choice').hidden = $('Second').hidden = !this.compare;
      this.root.classList.toggle('dual', this.compare);
      this.resize();
    };
    const groups = new Map();
    for (const g of voci) {
      let node = groups.get(g.classe);
      if (!node) {
        node = document.createElement('optgroup');
        node.label = g.classe;
        groups.set(g.classe, node);
        $('Other').appendChild(node);
      }
      node.appendChild(new Option(g.name, g.id));
    }
    $('Other').onchange = () => {
      this.second = perId.get($('Other').value);
      this.changed();
    };
    $('TestFade').onclick = () => {
      const a = this.current;
      this.set(this.second, true);
      this.second = a;
      this.play(true);
      this.changed();
    };
    $('Play').onclick = () => this.play(!this.playing);
    $('Prev').onclick = () => this.step(-1);
    $('Next').onclick = () => this.step(1);
    $('Time').oninput = () => {
      this.play(false);
      this.time(Number($('Time').value) / 1000);
    };
    let drag;
    const canvas = $('Screen');
    canvas.onpointerdown = (e) => {
      drag = [e.clientX, e.clientY];
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointerup = canvas.onpointercancel = () => {
      drag = null;
    };
    canvas.onpointermove = (e) => {
      if (!drag) return;
      this.azimuth -= (e.clientX - drag[0]) * 0.009;
      this.tilt = clamp(this.tilt + (e.clientY - drag[1]) * 0.006, -0.25, 1.46);
      drag = [e.clientX, e.clientY];
    };
    canvas.onwheel = (e) => {
      e.preventDefault();
      this.distance = clamp(this.distance * Math.exp(0.00115 * e.deltaY), 0.213, 10);
    };
    this.list(false);
  }

  setPerson() {
    const spec = attori.find((a) => a.id === $('Actor').value) || attori[0];
    this.a.subject.actor(spec);
    if (this.compare) this.b.subject.actor(spec);
    this.time(0);
  }
  zoom(target) {
    this.focus = target;
    this.distance = target === 'Head' ? 0.49 : target === 'Feet' ? 1.39 : 3.61;
    this.tilt = target === 'Head' ? 0.016 : target === 'Feet' ? 0.359 : 0.133;
    this.azimuth = target === 'Head' ? 0.128 : 0.392;
  }
  list(pick) {
    const type = $('Type').value,
      q = $('Query').value.trim().toLowerCase();
    const found = voci.filter((a) =>
      q
        ? [a.id, a.name, a.base, a.persona, a.classe].join(' ').toLowerCase().includes(q)
        : !type || type === a.classe,
    );
    const lib = $('Library');
    lib.replaceChildren();
    $('Count').textContent = found.length;
    if (!found.length) {
      lib.textContent = 'Nessuna corrispondenza';
      return;
    }
    const frag = document.createDocumentFragment();
    for (const [n, a] of found.entries()) {
      const item = document.createElement('button');
      item.type = 'button';
      const index = document.createElement('small');
      index.textContent = String(n + 1).padStart(2, '0');
      const txt = document.createElement('span');
      txt.textContent = (a.classe === 'Boss' ? a.persona + ' · ' : '') + a.name;
      const seconds = document.createElement('small');
      seconds.textContent = a.seconds.toFixed(2) + 's';
      item.append(index, txt, seconds);
      item.dataset.ref = a.id;
      item.setAttribute('role', 'option');
      item.onclick = () => this.set(a);
      item.title = credits(a);
      item.setAttribute('aria-selected', String(this.current === a));
      frag.appendChild(item);
    }
    lib.appendChild(frag);
    if (pick) this.set(found[0]);
  }
  set(a, select = false) {
    const old = this.current;
    if (old.classe === 'Espressioni' && old.classe !== a.classe) this.zoom('Fit');
    if (a.classe === 'Espressioni') {
      this.zoom('Head');
      $('Expression').value = '';
    }
    this.current = a;
    const person =
      a.persona === 'Infetti'
        ? !this.a.subject.spec.creature || this.a.subject.spec.boss
          ? attori.find((q) => q.id === 'paesano')
          : null
        : attori.find((q) => q.name === a.persona);
    if (person && person.id !== $('Actor').value) {
      $('Actor').value = person.id;
      this.setPerson();
    }
    if (select) {
      $('Query').value = '';
      $('Type').value = a.classe;
      this.list(false);
    }
    this.time(0);
    this.play(true);
    this.changed();
  }
  changed() {
    $('A').textContent = this.current.name;
    $('B').textContent = this.second.name;
    $('Source').textContent = credits(this.current);
    $('Other').value = this.second.id;
    $('OriginB').textContent = credits(this.second);
    $('Source').title = credits(this.current);
    $('Library').querySelector('[aria-selected=true]')?.setAttribute('aria-selected', 'false');
    const target = $('Library').querySelector('[data-ref="' + this.current.id + '"]');
    if (target) {
      target.setAttribute('aria-selected', 'true');
      target.scrollIntoView({ block: 'nearest' });
    }
  }
  play(on) {
    this.playing = on;
    $('Play').textContent = on ? 'Ⅱ' : '▶';
    if (on && this.cursor === 1) this.time(0);
  }
  time(t) {
    this.cursor = saturate(t);
    this.a.subject.caduta.stop();
    this.b.subject.caduta.stop();
    this.delta = 0.018;
  }
  step(dir) {
    this.play(false);
    if (this.a.subject.caduta.active && dir > 0) {
      this.delta = 1 / 60;
      return;
    }
    this.time(this.cursor + dir / (60 * this.current.seconds));
  }
  key(e) {
    if (e.code === 'Escape' || e.code === 'F8') {
      e.preventDefault();
      if (!e.repeat) this.close();
      return;
    }
    if (e.target.matches('input[type=search],select,input[type=range]')) return;
    if (e.code === 'Space') this.play(!this.playing);
    else if (e.code === 'ArrowLeft') this.step(-1);
    else if (e.code === 'ArrowRight') this.step(1);
    else return;
    e.preventDefault();
  }
  resize() {
    if (this.root.hidden) return;
    const el = $('Screen'),
      w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return;
    this.w = w;
    this.h = h;
    this.r.setPixelRatio(min(1.6, devicePixelRatio || 1));
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h / (this.compare ? 2 : 1);
    this.cam.updateProjectionMatrix();
  }
  open() {
    this.root.hidden = false;
    this.resize();
    $('Close').focus({ preventScroll: true });
    this.changed();
  }
  hide() {
    this.root.hidden = true;
    this.a.subject.caduta.stop();
  }
  draw(pane, i, options, delta) {
    const r = this.r,
      c = this.cam,
      sub = pane.subject,
      g = i ? this.second : this.current,
      part = this.compare ? 0.5 : 1;
    const begin = performance.now();
    options.aspect = c.aspect;
    sub.sample(g, this.cursor, delta, options);
    const ms = performance.now() - begin;
    const eyes = sub.eyes || sub.body?.positions[2] || new T.Vector3(0, 1.53, 0);
    const mid = sub.caduta.active
      ? 0.43
      : Math.max(0.427, Math.min(1.81, eyes.y - 0.856, sub.p.root.y + 0.17));
    const at = this.focus === 'Head' ? eyes : new T.Vector3(0, this.focus === 'Feet' ? 0.264 : mid, 0);
    const radius = this.distance * (c.aspect < 0.74 ? 0.74 / c.aspect : 1);
    c.position
      .set(sin(this.azimuth) * cos(this.tilt), sin(this.tilt), cos(this.azimuth) * cos(this.tilt))
      .multiplyScalar(radius)
      .add(at);
    c.lookAt(at);
    c.updateMatrixWorld();
    r.setScissor(i * this.w * part, 0, this.w * part, this.h);
    r.setViewport(i * this.w * part, 0, this.w * part, this.h);
    r.render(pane.scene, c);
    if (sub.isFPS) {
      r.autoClear = false;
      r.clearDepth();
      r.render(sub.vm.scene, sub.vm.camera);
      r.autoClear = true;
    }
    return ms;
  }
  frame(dt) {
    const r = this.r,
      rag = this.a.subject.caduta.active;
    if (!this.w || this.root.hidden) return;
    const delta = this.playing ? dt * Number($('Speed').value) : this.delta;
    this.delta = 0;
    if (this.playing && !rag) {
      this.cursor += delta / this.current.seconds;
      if (this.cursor >= 1) {
        if ($('Loop').checked) this.cursor = wrap(this.cursor);
        else {
          this.cursor = 1;
          this.play(false);
        }
      }
    }
    const opt = {
      skel: $('Skel').checked,
      bones: $('Bones').checked,
      hit: $('Hit').checked,
      ik: $('IK').checked,
      fade: Number($('Blend').value),
      expression: $('Expression').value,
    };
    if (!this.playing && delta) this.a.subject.mix = this.b.subject.mix = 0;
    r.info.reset();
    r.setScissorTest(this.compare);
    let cpu = this.draw(this.a, 0, opt, delta);
    if (this.compare) cpu += this.draw(this.b, 1, opt, delta);
    this.cpu = damp(this.cpu, cpu, 4, dt);
    $('Time').value = Math.round(this.cursor * 1000);
    const seconds = this.cursor * this.current.seconds;
    $('Frame').textContent = rag
      ? 'FISICA · ' + this.a.subject.caduta.age.toFixed(2) + 's'
      : String(Math.round(60 * seconds)).padStart(3, '0') + '  /  ' + seconds.toFixed(2) + ' s';
    $('Fall').textContent = rag ? 'Ripristina' : 'Ragdoll';
    if ((this.last -= dt) <= 0) {
      this.last = 0.23;
      const memory = memoria(),
        heap = performance.memory?.usedJSHeapSize;
      $('Perf').textContent =
        'CPU posa ' +
        this.cpu.toFixed(2) +
        ' ms    /    ' +
        memory.clips +
        ' clip in cache · ' +
        (memory.bytes / 1048576).toFixed(2) +
        ' MiB' +
        (heap ? '    /    JS ' + Math.round(heap / 1048576) + ' MiB' : '') +
        '    /    ' +
        Math.round(r.info.render.triangles / 1000) +
        'k tri';
    }
  }
}
