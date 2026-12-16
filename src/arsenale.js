import * as T from 'three';
import { device } from './viewmodel.js';
import { luci, rarita } from './catalogo.js';
const $ = (id) => document.getElementById(id);
export const pigmenti = ['#dddccb', '#adcca4', '#9acdf0', '#d6aff7', '#ff9e47'];
export function trovaPosto(level, x, z) {
  for (let j = 0; j < 32; j++) {
    for (let k = 0; k <= 8 * j; k++) {
      const a = k * 2.4,
        b = x + Math.cos(a) * 0.38 * j,
        c = z + Math.sin(a) * 0.38 * j;
      if (
        [
          [0, 0],
          [0, 0.46],
          [0, -0.46],
          [0.46, 0],
          [-0.46, 0],
        ].every(([u, v]) => !level.blocked(b + u, c + v))
      )
        return [b, c];
    }
  }
  throw Error('Posizione deposito non disponibile');
}
export class LootManager {
  constructor(engine, level, progress) {
    this.level = level;
    this.progress = progress;
    this.items = luci.slice(2).map((spec) => {
      const [x, z] = trovaPosto(level, spec.x, spec.z);
      return { x, z, y: level.alt(x, z) + 0.12, spec };
    });
    const group = (this.group = new T.Group());
    engine.scene.add(group);
    group.name = 'Depositi di luce';
    const box = new T.BoxGeometry(),
      steel = new T.MeshStandardMaterial({ roughness: 0.47, metalness: 0.26 }),
      glow = new T.MeshBasicMaterial();
    this.draws = [];
    const draw = (mat, parts) => {
      const mesh = new T.InstancedMesh(box, mat, parts.length * this.items.length);
      mesh.castShadow = mat === steel;
      mesh.receiveShadow = true;
      group.add(mesh);
      this.draws.push({ mesh, parts });
    };
    draw(steel, [
      [0, 0, 0, 0.63, 0.29, 0.37, 0x242d29],
      [0, 0.14, 0, 0.66, 0.07, 0.4, 0x465044],
      ...[-1, 1].map((k) => [0.21 * k, 0, 0, 0.041, 0.38, 0.415, 0x191d1c]),
    ]);
    draw(glow, [
      [0, 0.09, 0, 0.32, 0.04, 0.393],
      [0, 0.21, 0, 0.12, 0.028, 0.07],
      [0, 0.68, 0, 0.013, 0.75, 0.013],
      [0, 1.08, 0, 0.09, 0.09, 0.09],
    ]);
    this.matrix = new T.Matrix4();
    this.col = new T.Color();
    this.t = 0;
  }
  update(dt, p) {
    this.t += dt;
    this.group.visible = !p.indoor;
    this.near = null;
    const active = [];
    if (!this.group.visible) return;
    for (const item of this.items) {
      const { spec, x, z } = item,
        d = Math.hypot(p.x - x, p.z - z);
      if (this.progress.has(spec.id) || d > 42) continue;
      active.push(item);
      if (d < 2.3) {
        const steps = Math.ceil(d / 0.12);
        let clear = true;
        for (let k = 1; k < steps; k++)
          if (this.level.blocked(p.x + (k * (x - p.x)) / steps, p.z + (k * (z - p.z)) / steps)) {
            clear = false;
            break;
          }
        if (clear) this.near = spec;
      }
    }
    for (const { mesh, parts } of this.draws) {
      let n = 0;
      for (const { x, y, z, spec } of active)
        for (const [u, v, w, a, b, c, tint] of parts) {
          this.matrix
            .makeScale(a, b, c)
            .setPosition(x + u, y + v + (v > 1 ? 0.05 * Math.sin(3 * this.t) : 0), z + w);
          mesh.setMatrixAt(n, this.matrix);
          mesh.setColorAt(n++, this.col.set(tint ?? spec.color));
        }
      mesh.count = n;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.needsUpdate = true;
      if (n) mesh.instanceColor.needsUpdate = true;
    }
  }
}
export function vetrina(progress, equip) {
  const canvas = $('campione'),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(34, 1, 5, 3500);
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  scene.add(new T.HemisphereLight(0xe2f5ff, 0xb29985, 1.9));
  for (const [x, y, z, c, k] of [
    [2, 3, 1, 0xffebcf, 3],
    [-3, 1, -2, 0xcfebff, 4],
    [1, 0.5, -3, 0xff8546, 3],
  ]) {
    const l = new T.DirectionalLight(c, k);
    l.position.set(x, y, z);
    scene.add(l);
  }
  const rig = new T.Group(),
    anchor = new T.Group(),
    models = [];
  scene.add(rig);
  rig.add(anchor);
  let item,
    selected,
    drag = null,
    yaw,
    pitch,
    time = 0;
  function show(id) {
    selected = id;
    const spec = luci[id],
      { name, compact, rank, capacity, place, power, cycle } = spec;
    const has = progress.has(id);
    item = models[id] ??= device(anchor, compact, id);
    for (const k of models) if (k) k.root.visible = k === item;
    item.cell.position.set(-51, -85, -34);
    item.monitor(capacity, capacity, false);
    item.aim.visible = false;
    anchor.position.set(0, 68, -(item.end + 82) / 2);
    yaw = 1.12;
    pitch = 0.17;
    $('campione').classList.toggle('sealed', !has);
    $('equip').disabled = !has;
    $('equip').textContent = has ? (id === progress.data.current ? 'IN USO' : 'EQUIPAGGIA') : 'DA SCOPRIRE';
    $('objName').textContent = !has && rank === 4 ? 'CLASSIFICATO' : name;
    $('clue').textContent = (has ? 'Origine  /  ' : 'Indizio  /  ') + place;
    $('rarity').textContent = rarita[rank] + (has ? '    /    ' + spec.pattern : '');
    $('rarity').style.color = pigmenti[rank];
    $('gauges').replaceChildren();
    for (const [label, n, v] of [
      ['Intensità', power, 232],
      ['Capacità', capacity, 61],
      ['Impulsi al secondo', +(1 / cycle).toFixed(1), 20],
    ]) {
      const row = document.createElement('div');
      row.innerHTML = label + ' <b>' + n + '</b><i style="width:' + Math.round((n / v) * 100) + '%"></i>';
      $('gauges').append(row);
    }
    const list = $('cards');
    list.replaceChildren();
    for (const l of luci) {
      const b = document.createElement('button');
      b.setAttribute('aria-pressed', id === l.id);
      b.className = progress.has(l.id) ? 'found' : '';
      b.style.setProperty('--rarity', pigmenti[l.rank]);
      b.textContent =
        String(l.id + 1).padStart(2, '0') + '   ' + (l.rank === 4 && !progress.has(l.id) ? '???' : l.name);
      b.onclick = () => show(l.id);
      list.append(b);
    }
    $('collection').textContent = progress.data.found.length + ' / ' + luci.length;
  }
  $('equip').onclick = () => {
    equip(selected);
    show(selected);
  };
  canvas.onpointerdown = (e) => {
    drag = e.pointerId;
    canvas.setPointerCapture(drag);
  };
  canvas.onpointermove = (e) => {
    if (drag === e.pointerId) {
      yaw += e.movementX * 0.014;
      pitch = T.MathUtils.clamp(pitch + e.movementY * 0.01, -1.3, 1.3);
    }
  };
  canvas.onlostpointercapture = () => (drag = null);
  return {
    open: () => show(progress.data.current),
    frame(dt) {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) {
        renderer.setSize(w, h, false);
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
      }
      time += dt;
      cam.position.z = Math.max(690, 1120 / cam.aspect) * (luci[selected].compact ? 0.81 : 1);
      if (drag === null) yaw += dt * 0.16;
      rig.rotation.set(pitch, yaw, -0.09 + 0.035 * Math.sin(time), 'XYZ');
      item.rotor.rotation.z = time * (0.33 + 0.08 * selected);
      renderer.render(scene, cam);
    },
  };
}
