import * as T from 'three';
import { device } from './viewmodel.js';
import { EQUIPMENT, STARTERS, FOOD, mealCards } from './sistemi/Dispensa.js';
import { RARITIES } from './sistemi/bilanciamento.js';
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
      mesh.setColorAt(0, new T.Color(0xffffff));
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
const numero = (id) => String(id + 1).padStart(2, '0');
const filtri = ['Dispensa', 'Officina', ...new Set(luci.map((l) => l.family)), 'Disponibili'];

function scheda(progress, l) {
  const found = progress.has(l.id),
    worn = progress.data.current === l.id;
  const secret = !found && l.rank === 4;
  return {
    id: l.id,
    name: secret ? 'Classificato' : l.name,
    found,
    worn,
    stato: !found ? 'Da scoprire' : worn ? 'In uso' : 'Disponibile',
  };
}

export function schede(progress, filtro) {
  return luci
    .filter(
      (l) => filtro === 'Tutte' || (filtro === 'Disponibili' ? progress.has(l.id) : l.family === filtro),
    )
    .map((l) => scheda(progress, l));
}

// Si vedono al più tre modelli in successione senza ricreare le mesh.
// Le geometrie della vetrina sono indipendenti da quelle in prima persona.
function libera(root) {
  const resources = new Set();
  root.removeFromParent();
  root.traverse((o) => {
    if (!o.isMesh) return;
    resources.add(o.geometry);
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      resources.add(m);
      if (m.map) resources.add(m.map);
    }
  });
  for (const resource of resources) resource.dispose();
}

// Proietta gli otto angoli del volume ruotato nel campo visivo. Solo le
// inclinazioni più ampie richiedono di allontanare la camera dalla posa base.
const vertice = new T.Vector3();
export function distanzaVetrina(camera, rotazione, meta, base) {
  const scala = 1.06 / Math.tan(T.MathUtils.degToRad(camera.fov * 0.5));
  let dist = base;
  for (let i = 0; i < 8; i++) {
    vertice
      .set(i & 1 ? meta.x : -meta.x, i & 2 ? meta.y : -meta.y, i & 4 ? meta.z : -meta.z)
      .applyQuaternion(rotazione);
    dist = Math.max(
      dist,
      vertice.z + scala * Math.max(Math.abs(vertice.x) / camera.aspect, Math.abs(vertice.y)),
    );
  }
  return dist;
}

export function vetrina(progress, equip, getSession = () => null) {
  const current = () => {
    const c = getSession();
    if (c?.run) return c.player.s.weapon;
    const id = c?.diary.data.dayKit;
    return Number.isInteger(id) && EQUIPMENT[id] ? id : STARTERS[0];
  };
  const foodList = () =>
    mealCards(getSession()?.diary, current(), getSession()?.run ? getSession().loadout?.items : null);
  const card = (id) => {
    const spec = EQUIPMENT[id];
    if (spec.food) return foodList()[spec.index];
    const v = scheda(progress, spec);
    v.worn = current() === id;
    if (v.found) v.stato = v.worn ? 'In uso' : 'Disponibile';
    return v;
  };
  const canvas = $('campione'),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(34, 1, 5, 8500);
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.27;
  const dpr = Math.min(window.devicePixelRatio || 1, 1.65);
  renderer.setPixelRatio(dpr);
  scene.add(new T.HemisphereLight(0xe2f5ff, 0xb29985, 2.4));
  for (const [x, y, z, c, k] of [
    [2, 3, 1, 0xffebcf, 3],
    [-2, 0.65, 3, 0xe6efff, 2.15],
    [-3, 1, -2, 0xcfebff, 4],
    [1, 0.5, -3, 0xff8546, 3],
  ]) {
    const l = new T.DirectionalLight(c, k);
    l.position.set(x, y, z);
    scene.add(l);
  }
  const rig = new T.Group(),
    anchor = new T.Group(),
    meta = new T.Vector3(),
    models = new Map();
  scene.add(rig);
  rig.add(anchor);
  const list = $('cards'),
    slot = $('equip'),
    family = document.createElement('div');
  const nav = document.createElement('div');
  nav.className = 'families';
  nav.setAttribute('role', 'group');
  nav.setAttribute('aria-label', 'Filtra la collezione');
  family.className = 'series';
  list.parentElement.before(nav);
  $('objName').before(family);
  $('objName').after($('rarity'));
  $('objName').setAttribute('aria-live', 'polite');
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Anteprima 3D. Trascina o usa le frecce per ruotare.');
  const noMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let filtro = 'Tutte',
    item,
    selected,
    drag = null,
    spin = true,
    yaw,
    pitch,
    time = 0;

  for (const f of filtri) {
    const b = document.createElement('button');
    b.textContent = f;
    b.setAttribute('aria-controls', 'cards');
    b.onclick = () => {
      filtro = f;
      renderList(selected);
    };
    nav.append(b);
  }
  // I pulsanti rimangono stabili per preservare il focus durante la scelta.
  const rows = EQUIPMENT.map((l) => {
    const b = document.createElement('button');
    b.style.setProperty('--rarity', l.food ? RARITIES[l.rarity].color : pigmenti[l.rank]);
    b.dataset.item = l.id;
    b.onclick = () => show(l.id);
    list.append(b);
    return b;
  });

  function renderList(preferred) {
    const pantry = filtro === 'Dispensa';
    const items = foodList();
    const vintage = schede(progress, filtro === 'Officina' ? 'Tutte' : filtro).map((a) => card(a.id));
    const visible = pantry
      ? items
      : filtro === 'Disponibili'
        ? [...items.filter((a) => a.usable), ...vintage]
        : vintage;
    if (!visible.length) return;
    for (const button of nav.children) button.setAttribute('aria-pressed', button.textContent === filtro);
    $('collection').textContent =
      'Dispensa   ' +
      items.filter((a) => a.found).length +
      ' / ' +
      FOOD.length +
      '   ·   Officina   ' +
      progress.data.found.length +
      ' / ' +
      luci.length;
    for (const row of rows) row.hidden = true;
    for (const { id, name, found, worn, stato } of visible) {
      const row = rows[id];
      row.hidden = false;
      row.classList.toggle('found', found);
      row.classList.toggle('worn', worn);
      row.setAttribute('aria-label', numero(EQUIPMENT[id].index ?? id) + ' ' + name + ' · ' + stato);
      row.title = stato;
      const path = worn
        ? 'M12 2l3.1 6.4 6.9 1-5 5 1.2 7L12 18l-6.2 3.4 1.2-7-5-5 6.9-1Z'
        : found
          ? 'M4 13l5 5L21 6'
          : 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3';
      row.innerHTML =
        '<small>' +
        numero(EQUIPMENT[id].index ?? id) +
        '</small><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
        path +
        '"/></svg>';
      row.children[1].textContent = name;
    }
    show(visible.find((l) => l.id === preferred)?.id ?? visible.find((l) => l.worn)?.id ?? visible[0].id);
  }
  function show(id) {
    selected = id;
    const spec = EQUIPMENT[id],
      { compact, rank, capacity, place, power, cycle } = spec;
    const { found, worn, name, usable = found, stato } = card(id);
    item = models.get(id) ?? device(anchor, compact, id);
    models.delete(id);
    models.set(id, item);
    if (models.size > 3) {
      const oldest = models.keys().next().value;
      libera(models.get(oldest).root);
      models.delete(oldest);
    }
    for (const model of models.values()) model.root.visible = model === item;
    if (!spec.food) {
      item.cell.position.set(-51, -85, -34);
      item.aim.visible = false;
    }
    rig.rotation.set(0, 0, 0);
    anchor.position.set(0, 0, 0);
    // Anche le sculture appena riprese dalla cache devono perdere la
    // trasformazione della posa precedente prima di misurare il volume.
    anchor.updateWorldMatrix(true, true);
    const volume = new T.Box3();
    item.root.traverseVisible((o) => {
      if (o.isMesh) volume.expandByObject(o);
    });
    volume.getCenter(anchor.position).negate();
    volume.getSize(meta).multiplyScalar(0.5);
    yaw = 1.25;
    pitch = 0.17;
    spin = true;
    time = 0;
    for (const [k, b] of rows.entries()) b.setAttribute('aria-pressed', k === id);
    const row = rows[id],
      r = row.getBoundingClientRect(),
      box = list.getBoundingClientRect();
    if (r.top < box.top) list.scrollTop += r.top - box.top;
    else if (r.bottom > box.bottom) list.scrollTop += r.bottom - box.bottom;

    canvas.classList.toggle('sealed', !found && !spec.food);
    slot.disabled = !usable || worn;
    slot.classList.toggle('worn', worn);
    slot.textContent = !usable ? stato.toUpperCase() : worn ? 'IN USO' : 'EQUIPAGGIA';
    family.textContent = numero(spec.index ?? id) + '   /   ' + spec.family;
    $('objName').textContent = name.toUpperCase();
    if (spec.food) {
      $('clue').textContent =
        spec.description + (found ? '' : ' Cerca le cassette con la fascia luminosa.');
      $('rarity').textContent =
        RARITIES[spec.rarity].name + '   /   ' + (spec.oneUse ? 'Monouso' : 'Dispensa');
      $('rarity').style.color = RARITIES[spec.rarity].color;
    } else {
      $('clue').textContent = (found ? 'Origine  /  ' : 'Indizio  /  ') + place;
      $('rarity').textContent = rarita[rank] + (found ? '    /    ' + spec.pattern : '');
      $('rarity').style.color = pigmenti[rank];
    }
    $('gauges').replaceChildren();
    for (const [label, n, v] of spec.oneUse
      ? [
          ['Cariche', 1, 1],
          ['Durata · s', 8.4, 8.4],
        ]
      : [
          ['Intensità', power, 248],
          ['Capacità', capacity, 61],
          ['Ritmo', +(1 / cycle).toFixed(1), 20],
        ]) {
      const row = document.createElement('div');
      row.innerHTML =
        label + ' <b>' + n + '</b><i style="width:' + Math.min(100, Math.round((n / v) * 100)) + '%"></i>';
      $('gauges').append(row);
    }
  }
  slot.onclick = () => {
    equip(selected);
    renderList(selected);
  };
  function rotate(dx, dy) {
    if (spin) yaw += 0.35 * Math.sin(time * 0.58);
    spin = false;
    yaw += dx;
    pitch = T.MathUtils.clamp(pitch + dy, -1.24, 1.24);
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    rotate(0, 0);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    rotate((e.clientX - drag.x) * 0.014, (e.clientY - drag.y) * 0.01);
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onkeydown = (e) => {
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft');
    const dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp');
    if (dx || dy) {
      e.preventDefault();
      rotate(dx * 0.12, dy * 0.12);
    }
  };
  canvas.ondblclick = () => show(selected);
  return {
    open() {
      filtro = EQUIPMENT[current()].food ? 'Dispensa' : 'Officina';
      $('arsenal').scrollTop = 0;
      renderList(current());
    },
    frame(dt) {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        renderer.setSize(w, h, false);
        cam.aspect = w / h;
        cam.updateProjectionMatrix();
      }
      if (!noMotion) time += dt;
      const narrow = EQUIPMENT[selected].compact;
      const base = EQUIPMENT[selected].food
        ? meta.length() * 1.71
        : Math.max(narrow ? 585 : 745, (narrow ? 865 : 1210) / cam.aspect);
      const idle = spin && !drag ? Math.sin(time * 0.58) : 0;
      rig.rotation.set(pitch, yaw + 0.35 * idle, -0.085 + 0.025 * idle, 'XYZ');
      cam.position.z = distanzaVetrina(cam, rig.quaternion, meta, base);
      renderer.render(scene, cam);
    },
  };
}
