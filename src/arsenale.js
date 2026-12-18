import { dimostra, risistema } from './moto/Meccanismi.js';
import { maniere } from './moto/Repertorio.js';
import * as T from 'three';
import { creaScultura } from './dispensa/Modello.js';
import { VARIANTI, LISTINO, FAMIGLIE, PESO } from './dispensa/Ricette.js';
import { EVENTI } from './dispensa/Sagre.js';
const numero = (n) => String(n).padStart(2, '0');
export const filtri = ['Tutte', ...FAMIGLIE, 'Disponibili'];
export function schede(diary, filtro = 'Tutte', current, items) {
  const lista = Object.fromEntries(mealCards(diary, current, items).map((w) => [w.id, w]));
  return LISTINO.filter(
    (w) => filtro === 'Tutte' || (filtro === 'Disponibili' ? lista[w.id].usable : w.family === filtro),
  ).map((w) => lista[w.id]);
}
import { EQUIPMENT, GIORNO, FOOD, mealCards } from './sistemi/Dispensa.js';
import { RARITIES } from './sistemi/bilanciamento.js';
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
    this.items = EQUIPMENT.filter((a) => Number.isFinite(a.x) && Number.isFinite(a.z)).map((spec) => {
      const [x, z] = trovaPosto(level, spec.x, spec.z);
      return { x, z, y: level.alt(x, z) + 0.12, spec };
    });
    const group = (this.group = new T.Group());
    engine.scene.add(group);
    group.name = 'Casse DISPENSA™';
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
    return Number.isInteger(id) && EQUIPMENT[id] ? id : GIORNO[0];
  };
  const foodList = () =>
    mealCards(getSession()?.diary, current(), getSession()?.run ? getSession().loadout?.items : null);
  const card = (id) => foodList().find((w) => w.id === id);
  let scala = 1,
    giro = 0,
    anteprima;
  const finitura = $('finitura');
  for (const [i, [name]] of VARIANTI.entries()) finitura.add(new Option(name, i));
  finitura.onchange = () => {
    anteprima = +finitura.value;
    if (card(selected).found) getSession()?.diary.variante(selected, anteprima);
    show(selected, true);
  };
  $('esaminaProd').onclick = () => {
    giro = 3.6;
    spin = false;
    scala = 1;
  };
  const zoom = (d) => {
    scala = T.MathUtils.clamp(scala * d, 0.66, 3.7);
  };
  $('piuProd').onclick = () => zoom(1.18);
  $('menoProd').onclick = () => zoom(1 / 1.18);
  const canvas = $('campione'),
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera(34, 1, 5, 8500);
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.073;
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
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(-Math.sign(e.deltaY) * 0.115));
  };
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Anteprima 3D. Trascina o usa le frecce per ruotare.');
  const noMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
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
      b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
    nav.append(b);
  }
  // I pulsanti rimangono stabili per preservare il focus durante la scelta.
  const rows = EQUIPMENT.map((l) => {
    const b = document.createElement('button');
    b.style.setProperty('--rarity', RARITIES[l.rarity].color);
    b.dataset.item = l.id;
    b.onclick = () => show(l.id);
    b.tabIndex = -1;
    return b;
  });

  list.append(...LISTINO.map(({ id }) => rows[id]));
  list.setAttribute('role', 'group');
  list.setAttribute('aria-label', 'Ricette, usa le frecce su e giù');
  // Un solo arresto di Tab per le categorie e uno per tutte le ricette.
  // Le frecce seguono la numerazione stampata, indipendentemente dagli ID salvati.
  for (const gruppo of [nav, list]) {
    gruppo.onkeydown = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const tasti = gruppo === nav ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
      if (!tasti.includes(e.key) && !['Home', 'End'].includes(e.key)) return;
      const scelte = [...gruppo.children].filter((el) => !el.hidden);
      const q = scelte.indexOf(e.target);
      if (q < 0) return;
      e.preventDefault();
      const i =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? scelte.length - 1
            : (q + (e.key === tasti[0] ? -1 : 1) + scelte.length) % scelte.length;
      const voce = scelte[i];
      voce.focus({ preventScroll: true });
      voce.click();
      voce.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
  }
  function allineaScelta() {
    const row = rows[selected];
    if (!row || !list.clientHeight) return;
    const r = row.getBoundingClientRect(),
      box = list.getBoundingClientRect();
    if (r.top < box.top) list.scrollTop += r.top - box.top;
    else if (r.bottom > box.bottom) list.scrollTop += r.bottom - box.bottom;
  }
  if (globalThis.ResizeObserver) new ResizeObserver(allineaScelta).observe(list);
  function renderList(preferred) {
    const items = foodList();
    const visible = schede(
      getSession()?.diary,
      filtro,
      current(),
      getSession()?.run ? getSession().loadout?.items : null,
    );
    for (const button of nav.children) {
      button.tabIndex = button.textContent === filtro ? 0 : -1;
      button.setAttribute('aria-pressed', button.textContent === filtro);
    }
    $('collection').textContent =
      items.filter((a) => a.found).length + ' / ' + FOOD.length + '   ·   LUCO DI MUGELLO';
    rows.forEach((row) => {
      row.hidden = true;
    });
    for (const { id, name, found, worn, stato } of visible) {
      const row = rows[id];
      row.hidden = false;
      row.classList.toggle('found', found);
      row.classList.toggle('worn', worn);
      row.setAttribute('aria-label', numero(EQUIPMENT[id].number) + ' ' + name + ' · ' + stato);
      row.title = stato;
      const path = worn
        ? 'M12 2l3.1 6.4 6.9 1-5 5 1.2 7L12 18l-6.2 3.4 1.2-7-5-5 6.9-1Z'
        : found
          ? 'M4 13l5 5L21 6'
          : 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3m-4 4v3';
      row.innerHTML =
        '<small>' +
        numero(EQUIPMENT[id].number) +
        '</small><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
        path +
        '"/></svg>';
      row.children[1].textContent = name;
    }
    show(visible.find((l) => l.id === preferred)?.id ?? visible.find((l) => l.worn)?.id ?? visible[0].id);
  }
  function show(id, preview = false) {
    if (!EQUIPMENT[id]) return;
    selected = id;
    const spec = EQUIPMENT[id],
      { capacity, power, cycle } = spec;
    const { found, worn, name, usable = found, stato } = card(id);
    const info = getSession()?.diary.scheda(id) ?? { usi: 0, eliminati: 0, variante: 0 };
    const style = preview ? anteprima : info.variante;
    finitura.value = String(style);
    $('usoProd').textContent = info.usi + ' usi  ·  ' + info.eliminati + ' zombie eliminati';
    $('lottoProd').textContent = 'LOT ' + spec.batch + '   /   ' + PESO(spec.grams);
    const { carbs, protein, fat, kcal } = spec.nutrition;
    $('nutrizione').textContent =
      spec.ingredients +
      '.  Per 100 g   ·   ' +
      kcal +
      ' kcal   ·   Carboidrati ' +
      carbs +
      ' g   ·   Proteine ' +
      protein +
      ' g   ·   Grassi ' +
      fat +
      ' g';
    const codice = id * 10 + style;
    item = models.get(codice) ?? creaScultura(anchor, spec, 'studio', style);
    models.delete(codice);
    models.set(codice, item);
    if (models.size > 3) {
      const oldest = models.keys().next().value;
      libera(models.get(oldest).root);
      models.delete(oldest);
    }
    for (const model of models.values()) model.root.visible = model === item;
    risistema(item);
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
    if (!preview) {
      yaw = 1.034;
      pitch = spec.throwable ? 0.54 : 0.282;
      spin = true;
      giro = 0;
      scala = 1;
      time = 0;
    }
    rows.forEach((b, k) => {
      b.tabIndex = k === id ? 0 : -1;
      b.setAttribute('aria-pressed', k === id);
    });
    allineaScelta();
    slot.disabled = !usable || worn;
    slot.classList.toggle('worn', worn);
    slot.textContent = !usable ? stato.toUpperCase() : worn ? 'IN USO' : 'EQUIPAGGIA';
    family.textContent =
      numero(spec.number) +
      '   /   ' +
      (spec.gruppo ? [spec.gruppo.tipo, spec.gruppo.autore].filter(Boolean).join('  ·  ') : spec.family);
    $('objName').textContent = name.toUpperCase();
    const motto = $('mottoProd');
    motto.classList.toggle('detto', Boolean(spec.gruppo?.frase));
    motto.textContent = spec.gruppo?.frase
      ? '«' + spec.gruppo.frase + '»'
      : 'Ispezione rara   ·   ' + maniere[spec.key][6];
    $('clue').textContent = [spec.description, spec.gruppo?.uso].filter(Boolean).join(' ');
    const etichetta =
      getSession()?.run || !found || spec.oneUse
        ? stato
        : worn
          ? 'Equipaggiata'
          : getSession()?.diary.fiorini?.posseduta(spec.key)
            ? 'Posseduta'
            : 'Sbloccata';
    $('rarity').textContent =
      RARITIES[spec.rarity].name + '   /   ' + (spec.oneUse ? 'Monouso' : etichetta);
    $('rarity').style.color = RARITIES[spec.rarity].color;
    $('gauges').replaceChildren();
    for (const [label, n, v] of spec.oneUse
      ? [
          ['Cariche', 1, 1],
          ['Durata · s', EVENTI[spec.key]?.[0] ?? 8.4, 8.7],
        ]
      : [
          ['Intensità', power, 248],
          ['Capacità', capacity, 100],
          ['Ritmo', +(1 / cycle).toFixed(1), 20],
        ]) {
      const row = document.createElement('div');
      row.innerHTML =
        label +
        ' <b>' +
        (label === 'Capacità' && spec.key === 'proloco' ? '∞' : n) +
        '</b><i style="width:' +
        Math.min(100, Math.round((n / v) * 100)) +
        '%"></i>';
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
    giro = 0;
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
      filtro = 'Tutte';
      $('arsenal').scrollTop = 0;
      nav.scrollLeft = 0;
      slot.parentElement.scrollTop = 0;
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
      if (!noMotion.matches && !getSession()?.opt?.riduci) time += dt;
      const idle = spin && !drag ? Math.sin(time * 0.58) : 0;
      giro = Math.max(0, giro - dt);
      const u = giro ? 1 - giro / 3.6 : 0,
        v = Math.sin(u * Math.PI),
        a = u * u * (3 - 2 * u);
      rig.rotation.set(
        pitch + 0.4 * v,
        yaw + 0.26 * idle + 2 * Math.PI * a,
        -0.085 + 0.025 * idle + 0.27 * v,
        'XYZ',
      );
      dimostra(item, EQUIPMENT[item.id], dt, u);
      const base = meta.length() * 1.66;
      cam.position.z = distanzaVetrina(cam, rig.quaternion, meta, base) / scala / (1 + 0.14 * v);
      item.movimento.x = time;
      item.movimento.y = 0.019 * Math.sin(time * 1.35);
      item.movimento.z = v;
      item.movimento.w = v * 0.34;
      renderer.render(scene, cam);
    },
  };
}
