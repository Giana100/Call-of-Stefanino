import { Color, Group, InstancedMesh, Mesh, PlaneGeometry, SkinnedMesh, WebGLRenderTarget } from 'three';
import { luceSquadra, sagoma, ritratto, ombra, Miraggio } from '../online/Ritratto.js';
import { portatile } from '../video/Profili.js';
import { stampo } from '../dispensa/Modello.js';
import { creaScultura } from '../officina.js';
import { EQUIPMENT, FOOD, PRODUCTS_BY_ID, STARTERS } from '../sistemi/Dispensa.js';

// Compila anche i materiali dei gruppi nascosti. I buffer delle istanze
// lontane non sono trasferiti alla GPU da compileAsync.
export async function preparaProgrammi(avvio, manager, vm, player) {
  const { engine: e, level } = manager;
  const { renderer: r, scene, cam } = e;
  if (portatile(manager.opt)) return preparaSchermo(avvio, manager, vm, player);
  const lampade = scene.getObjectByName('Luci del borgo');
  const old = lampade.visible,
    offscreen = new WebGLRenderTarget(8, 8);
  const session = manager.session;
  // Anche la prima nave della serata deve avere già vertici e lettere sulla GPU.
  const nave = session.incontri.elenco.find((o) => o.spec.id === 'nave').radice;
  const shown = [session.root, manager.loot.group, session.paese.root, nave];
  const visible = shown.map((o) => o.visible);
  // Il passaggio per la profondità dipende anche dai colori per istanza,
  // dallo scheletro e dal numero di luci visibili.
  const caster = [session.operatore.body.mesh, ...nave.children];
  // Il compagno può essere visibile, coperto da un ostacolo oppure ritratto
  // dalla camera della lobby. Usiamo la geometria e le ossa già in memoria.
  const source = caster[0],
    team = new Group();
  const bosco = e.sectors.campioniBosco();
  const ally = new SkinnedMesh(source.geometry, source.material.clone());
  ally.bind(source.skeleton, source.bindMatrix);
  luceSquadra(ally.material, source.material.onBeforeCompile);
  team.visible = false;
  // Selezione indipendente dalla prima inquadratura. Ogni combinazione
  // di lato, alfa e istanza attraversa il vero passaggio di profondità.
  const samples = new Group(),
    forms = new Set(),
    tri = new PlaneGeometry(1, 1);
  tri.setDrawRange(0, 0);
  const flat = tri.clone().deleteAttribute('normal');
  scene.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || !o.castShadow || !o.material?.isMaterial) return;
    const m = o.material;
    const key = [
      m.side,
      m.shadowSide,
      !!m.map,
      !!m.alphaTest,
      !!m.alphaMap,
      !!o.isInstancedMesh,
      !!o.instanceColor,
      o.geometry.hasAttribute('normal'),
    ].join('.');
    if (forms.has(key)) return;
    forms.add(key);
    const shape = o.geometry.hasAttribute('normal') ? tri : flat;
    const proxy = o.isInstancedMesh ? new InstancedMesh(shape, m, 1) : new Mesh(shape, m);
    if (o.instanceColor) proxy.setColorAt(0, new Color(1, 1, 1));
    // Three riutilizza un unico MeshDepthMaterial. Una variazione del
    // solo lato non forza getProgram se non cambia anche l'instancing.
    proxy.onBeforeShadow = (_r, _o, _c, _s, _g, depth) => {
      depth.needsUpdate = true;
    };
    proxy.castShadow = true;
    proxy.frustumCulled = false;
    samples.add(proxy);
  });
  avvio.stats.depthPipelines = forms.size;
  const cull = caster.map((o) => o.frustumCulled);
  const misure = (avvio.stats.pipelines = []);
  const gl = r.getContext(),
    inizializzati = new Set();
  const coda = (group, camera, target) => {
    const start = performance.now();
    // KHR_parallel_shader_compile lavora su tutti i link in coda anche se
    // il chiamante non aspetta separatamente ogni materiale.
    r.compile(group, camera, target);
    gl.flush();
    misure.push(Math.round(performance.now() - start));
  };
  async function completa(a, b) {
    const jobs = new Set(r.info.programs.filter((p) => !inizializzati.has(p)));
    const start = performance.now(),
      total = jobs.size,
      parallel = r.extensions.has('KHR_parallel_shader_compile');
    while (jobs.size) {
      const before = performance.now();
      if (gl.isContextLost()) throw Error('Contesto grafico interrotto');
      for (const program of jobs) {
        // Su alcuni driver la prima query KHR dopo un refresh viene ritardata
        // fino al primo draw. La lettura delle uniform ne attende il link
        // reale e convalida anche gli attributi, senza rinviare il costo al gioco.
        if (parallel && !program.isReady() && before - start < 580) continue;
        program.getUniforms();
        program.getAttributes();
        inizializzati.add(program);
        jobs.delete(program);
        if (performance.now() - before > 12) break;
      }
      step(a + (b - a) * (1 - jobs.size / total));
      if (jobs.size) await new Promise((resolve) => setTimeout(resolve, 5));
    }
    misure.push(Math.round(performance.now() - start));
  }
  const step = (n) => avvio.update(7, n);
  let err = '';
  const hook = r.debug.onShaderError;
  r.debug.onShaderError = (gl, program, v, f) => {
    err =
      gl.getShaderInfoLog(f) ||
      gl.getShaderInfoLog(v) ||
      gl.getProgramInfoLog(program) ||
      'Programma grafico non valido';
    if (hook) hook(gl, program, v, f);
  };
  try {
    const clock = performance.now();
    const hdr = e.hdr;
    for (const id of [17, PRODUCTS_BY_ID.cannolo.id, ...STARTERS])
      vm.update(0, { ...player.s, weapon: id });
    vm.update(0, player.s);
    coda(vm.scene, vm.camera);
    coda(vm.campioniArmi(), vm.camera, vm.scene);
    ritratto(e, ally, true);
    sagoma(ally, 0xffffff);
    // compile attraversa il gruppo nascosto senza inviare i buffer alla GPU.
    team.add(ally, new Miraggio(ally), ombra(), ...bosco);
    creaScultura(team, EQUIPMENT[STARTERS[0]], 'squadra');
    creaScultura(team, PRODUCTS_BY_ID.vinsanto, 'squadra', 0, 48);
    scene.add(team);
    step(0.1);
    const priming = audioPromise(manager);
    // Il gioco passa da sole diretto a lampioni, braci e meteo.
    for (const night of [false, true]) {
      lampade.visible = night;
      const active = hdr;
      r.setRenderTarget(active ? offscreen : null);
      coda(scene, cam);
      step(night ? 0.25 : 0.17);
    }
    lampade.visible = false;
    level.room.visible = true;
    r.setRenderTarget(hdr ? offscreen : null);
    // Il locale è già figlio della scena. Esclude la duplicazione delle tre lampade.
    const sample = new Group();
    sample.visible = false;
    sample.children.push(level.room);
    coda(sample, cam, scene);
    sample.children.length = 0;
    level.room.visible = false;
    // Una volta inviati i link al driver, la CPU può costruire i tre
    // livelli dell’arsenale senza dover aspettare prima la GPU.
    const avvioBanco = performance.now();
    let cursor = 0;
    for (const w of FOOD) {
      for (let i = 0; i < 3; i++) stampo(w, i);
      session.foley.prepara(w.id);
      if (++cursor % 10 === 0) {
        step(0.25 + (0.24 * cursor) / FOOD.length);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
    avvio.stats.bancoMs = Math.round(performance.now() - avvioBanco);
    await completa(0.49, 0.75);
    step(0.75);
    // Una vista ridotta inizializza i programmi già collegati prima del
    // primo ingresso. Il passaggio di presentazione dietro la cartolina
    // copre anche profondità, esposizione, mirino e ombre.
    const pos = player.s;
    r.setRenderTarget(null);
    for (const o of shown) o.visible = true;
    scene.add(samples);
    e.touchShadow();
    for (const o of caster) o.frustumCulled = false;
    // Il passaggio ombre usa le luci preparate prima della lista del colore.
    r.compile(sample, cam, scene);
    e.draw(0.016, pos, vm);
    step(0.86);
    lampade.visible = true;
    r.setRenderTarget(offscreen);
    r.compile(sample, cam, scene);
    // Anche la singola cascata ha autoUpdate disattivato. Riattivala
    // dopo il passaggio diurno, altrimenti la variante con cinque luci
    // nasce al primo cambio di visuale per terra e per gli oggetti tenuti.
    e.ombre.sun.shadow.needsUpdate = true;
    r.shadowMap.needsUpdate = true;
    r.render(scene, cam);
    r.setRenderTarget(null);
    await completa(0.86, 0.99);
    avvio.stats.shaderMs = Math.round(performance.now() - clock);
    await priming;
    avvio.stats.programs = r.info.programs.length;
    if (err) throw Error(err.slice(0, 280));
  } finally {
    level.room.visible = false;
    shown.forEach((o, i) => (o.visible = visible[i]));
    caster.forEach((o, i) => (o.frustumCulled = cull[i]));
    lampade.visible = old;
    r.debug.onShaderError = hook;
    r.setRenderTarget(null);
    team.removeFromParent();
    for (const o of bosco) o.dispose();
    samples.removeFromParent();
    for (const o of samples.children) if (o.isInstancedMesh) o.dispose();
    tri.dispose();
    flat.dispose();
    offscreen.dispose();
    e.touchShadow();
  }
}
async function audioPromise(manager) {
  try {
    const { audio, foley } = manager.session;
    await Promise.all([audio?.prime?.(), foley.preparaEffetti()]);
  } catch {}
}

// Sul telefono una compile() dell'intero villaggio invia anche i programmi
// per interni, boss, luci e mezzi invisibili. Sui dispositivi con coda GPU
// limitata un singolo invio può far scadere il contesto prima del menu.
async function preparaSchermo(avvio, manager, vm, player) {
  const e = manager.engine,
    { renderer: r, scene, cam } = e,
    gl = r.getContext();
  const inizio = performance.now(),
    misure = (avvio.stats.pipelines = []);
  const priming = audioPromise(manager);
  const fatto = new Set();
  const pausa = () => new Promise((ok) => setTimeout(ok, 4));
  const controlla = () => {
    if (avvio.interrotto || gl.isContextLost()) throw Error('Contesto grafico interrotto');
  };
  const collega = async () => {
    gl.flush();
    const ultimo = r.info.programs.at(-1);
    for (const p of r.info.programs) {
      if (fatto.has(p)) continue;
      controlla();
      const prima = performance.now();
      // Alcuni driver aggiornano COMPLETION_STATUS_KHR solo dopo il primo
      // draw. Una sola attesa per gruppo, poi sincronizzazione esplicita.
      if (p === ultimo && !p.isReady()) {
        await pausa();
        controlla();
      }
      p.getUniforms();
      p.getAttributes();
      fatto.add(p);
      if (performance.now() - prima > 11) await pausa();
    }
    controlla();
  };
  async function visibili(radice, camera, da, a) {
    const start = performance.now(),
      set = new Set(),
      lista = [];
    radice.traverseVisible((o) => {
      if (!(o.isMesh || o.isLine || o.isSprite || o.isPoints) || !o.material) return;
      const m = o.material;
      const chiave = [
        Array.isArray(m) ? m.map((v) => v.id).join(',') : m.id,
        o.type,
        !!o.isInstancedMesh,
        !!o.instanceColor,
        !!o.isSkinnedMesh,
        !!o.geometry?.attributes?.color,
      ].join('.');
      if (set.has(chiave)) return;
      set.add(chiave);
      lista.push(o);
    });
    // Il gruppo è solo una vista. La gerarchia, gli scheletri e le matrici
    // dei nodi restano nella scena, che fornisce anche le luci della camera.
    const gruppo = new Group();
    gruppo.visible = false;
    gruppo.traverse = (fn) => gruppo.children.forEach(fn);
    let inizio = performance.now();
    for (let i = 0; i < lista.length;) {
      controlla();
      gruppo.children = lista.slice(i, i + 5);
      i += gruppo.children.length;
      r.compile(gruppo, camera, radice);
      if (r.info.programs.length > fatto.size) {
        await collega();
      }
      if (performance.now() - inizio > 13 || i === lista.length) {
        avvio.update(7, da + ((a - da) * i) / lista.length);
        await pausa();
        inizio = performance.now();
      }
    }
    gruppo.children = [];
    misure.push(Math.round(performance.now() - start));
  }
  const buffer = new WebGLRenderTarget(8, 8);
  try {
    vm.update(0, player.s);
    await visibili(vm.scene, vm.camera, 0, 0.15);
    r.setRenderTarget(e.hdr ? buffer : null);
    await visibili(scene, cam, 0.15, 0.75);
    r.setRenderTarget(null);
    avvio.update(7, 0.78);
    await pausa();
    e.touchShadow();
    e.draw(0.016, player.s, vm);
    avvio.update(7, 0.92);
    await collega();
    await priming;
    avvio.stats.programs = r.info.programs.length;
    avvio.stats.shaderMs = Math.round(performance.now() - inizio);
    avvio.update(7, 1);
  } finally {
    r.setRenderTarget(null);
    buffer.dispose();
    e.touchShadow();
  }
}
