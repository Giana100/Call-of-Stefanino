import { Group, WebGLRenderTarget } from 'three';
import { STARTERS } from '../sistemi/Dispensa.js';

// Compila anche i materiali dei gruppi nascosti. I buffer delle istanze
// lontane non sono trasferiti alla GPU da compileAsync.
export async function preparaProgrammi(avvio, manager, vm, player) {
  const { engine: e, level } = manager;
  const { renderer: r, scene, cam } = e;
  const lampade = scene.getObjectByName('Luci del borgo');
  const old = lampade.visible,
    offscreen = new WebGLRenderTarget(8, 8);
  const session = manager.session;
  const shown = [session.root, manager.loot.group];
  const visible = shown.map((o) => o.visible);
  // Il passaggio per la profondità dipende anche dai colori per istanza,
  // dallo scheletro e dal numero di luci visibili.
  const caster = [session.operatore.body.mesh, manager.loot.draws[0].mesh];
  scene.traverse((o) => {
    if (
      caster.length === 2 &&
      o.isMesh &&
      !o.isInstancedMesh &&
      !o.isSkinnedMesh &&
      o.castShadow &&
      !o.material.map &&
      o.material.side === 0 &&
      o.material.shadowSide == null &&
      o.parent === e.model
    )
      caster.push(o);
  });
  const cull = caster.map((o) => o.frustumCulled);
  const compile = (group, camera, target) => r.compileAsync(group, camera, target);
  const step = (n) => avvio.update(7, n);
  let err = '';
  const hook = r.debug.onShaderError;
  r.debug.onShaderError = (gl, program, v, f) => {
    err =
      gl.getProgramInfoLog(program) ||
      gl.getShaderInfoLog(f) ||
      gl.getShaderInfoLog(v) ||
      'Programma grafico non valido';
    if (hook) hook(gl, program, v, f);
  };
  try {
    const hdr = e.hdr && manager.opt.quality > 0;
    for (const id of STARTERS) vm.update(0, { ...player.s, weapon: id });
    vm.update(0, player.s);
    await compile(vm.scene, vm.camera);
    step(0.1);
    const clock = performance.now();
    const priming = audioPromise(manager);
    // Il gioco passa da sole diretto a lampioni, braci e meteo.
    for (const night of [false, true]) {
      lampade.visible = night;
      const active = hdr && (night || manager.opt.ao);
      r.setRenderTarget(active ? offscreen : null);
      await compile(scene, cam);
      step(night ? 0.65 : 0.35);
    }
    avvio.stats.shaderMs = Math.round(performance.now() - clock);
    lampade.visible = false;
    level.room.visible = true;
    r.setRenderTarget(hdr && manager.opt.ao ? offscreen : null);
    // Il locale è già figlio della scena. Esclude la duplicazione delle tre lampade.
    const sample = new Group();
    sample.visible = false;
    sample.children.push(level.room);
    await compile(sample, cam, scene);
    sample.children.length = 0;
    level.room.visible = false;
    step(0.75);
    // Una vista ridotta inizializza i programmi già collegati prima del
    // primo ingresso. Il passaggio di presentazione dietro la cartolina
    // copre anche profondità, esposizione, mirino e ombre.
    const pos = player.s;
    r.setRenderTarget(null);
    for (const o of shown) o.visible = true;
    e.touchShadow();
    for (const o of caster) o.frustumCulled = false;
    // Il passaggio ombre usa le luci preparate prima della lista del colore.
    r.compile(sample, cam, scene);
    e.draw(0.016, pos, vm);
    step(0.86);
    lampade.visible = true;
    r.setRenderTarget(offscreen);
    r.compile(sample, cam, scene);
    r.shadowMap.needsUpdate = true;
    r.render(scene, cam);
    r.setRenderTarget(null);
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
    offscreen.dispose();
    e.touchShadow();
  }
}
async function audioPromise(manager) {
  try {
    await manager.session.audio?.prime?.();
  } catch {}
}
