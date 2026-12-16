import * as T from 'three';
import { puntoLuco } from './coordinate.js';
import geo from './geo.json' with { type: 'json' };

const colors = { A: '#55e9a0', B: '#43d6ff', C: '#ffbe47', D: '#ff6487' };
const descriptions = {
  A: 'Dati metrici',
  B: 'Più riscontri visivi',
  C: 'Stima parziale',
  D: 'Provvisorio',
};
const zeroE = 1692132.60553,
  zeroN = 4874694.63562,
  zeroQ = 304;
const v = (...a) => new T.Vector3(...a);
const clamp = T.MathUtils.clamp;
const fmt = (n) => n.toFixed(2).replace('.', ',');
const sectorKey = (x, z) => Math.floor((x + 1000) / 50) + 40 * Math.floor((z + 850) / 50);
const storageKey = 'luco.punti.geografici.v1';
const here = (x, z) => x >= -1000 && x < 1000 && z >= -850 && z < 950;
const coords = (p) =>
  'E ' + fmt(zeroE + p.x) + '   N ' + fmt(zeroN - p.z) + '   H ' + fmt(zeroQ + p.y) + ' m';

const icons = {
  aerial: 'M3 3h18v18H3z M9 3v18M15 3v18M3 9h18M3 15h18',
  fly: 'M2 10l20-8-8 20-3-9z',
  target: 'M20 12a8 8 0 1 0-16 0 8 8 0 1 0 16 0M12 2v6M22 12h-6M12 22v-6M2 12h6',
  wire: 'M12 2 3 7v10l9 5 9-5V7z M3 7l9 5 9-5M12 12v10M3 17l9-5V2M12 12l9 5',
  block: 'M4 20V6h16v14z M4 12l6-6M4 20 18 6M12 20l8-8',
  grid: 'M8 3 5 21M19 3l-3 18M3 9h18M2 15h18',
  measure: 'm2 16 14-14 6 6L8 22zM6 12l3 3M10 8l3 3M14 4l3 3',
  add: 'M12 4v16M4 12h16',
  del: 'M3 6h18M6 6l1 15h10l1-15M9 6V3h6v3M10 10v7M14 10v7',
  next: 'M5 12h14M12 5l7 7-7 7',
  close: 'M6 6l12 12M6 18 18 6',
  snap: 'M3 7h5l2-3h4l2 3h5v13H3zM16 13a4 4 0 1 0-8 0 4 4 0 1 0 8 0',
  fold: 'M14 6l-6 6 6 6',
};
const icon = (k) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[k] + '"/></svg>';
const button = (id, k, text, title) =>
  '<button type="button" data-g="' +
  id +
  '" title="' +
  title +
  '" aria-label="' +
  title +
  '">' +
  icon(k) +
  (text ? '<span>' + text + '</span>' : '') +
  '</button>';
function controls() {
  const node = document.createElement('section');
  node.id = 'geoDebug';
  node.hidden = true;
  node.setAttribute('aria-label', 'Verifica geografica di Luco');
  node.innerHTML = `
    <aside>
      <div class="gd-title"><b>LUCO <i>/</i> RILIEVO</b>
        ${button('fold', 'fold', '', 'Riduci pannello (H)')}
      </div>
      <div class="gd-tools">
        <div class="gd-flex gd-modes">
          ${button('fly', 'fly', 'Libera', 'Camera libera (V)')}
          ${button('aerial', 'aerial', 'Aerea', 'Vista aerea ortografica (V)')}
          ${button('origin', 'target', '', 'Torna alla visuale del giocatore')}
        </div>
        <div class="gd-row"><b data-g="id"></b><span data-g="status"></span></div>
        <div data-g="audit" hidden title="Variazioni rispetto alla versione 7. Quota indica la variazione mediana assoluta, viabilità il saldo delle superfici."></div>
        <form class="gd-flex" data-g="search">
          <input data-g="query" maxlength="40" aria-label="Cerca settore, elemento o coordinate" placeholder="Settore, ID o lat, lon" title="Settore, ID o coordinate come 44.000130, 11.396039" autocomplete="off" spellcheck="false">
          <button type="submit" aria-label="Vai al settore, elemento o punto">Vai</button>
        </form>
        <button data-g="next" type="button">Prossimo da verificare ${icon('next')}</button>
        <section class="gd-flex gd-layers">
          ${button('grid', 'grid', 'Griglia', 'Griglia metrica (G)')}
          ${button('wire', 'wire', 'Wireframe', 'Wireframe (F)')}
          ${button('block', 'block', 'Collisioni', 'Collisioni (C)')}
        </section>
        <label class="gd-row">Affidabilità<select data-g="grade" aria-label="Evidenzia affidabilità">
          <option value="">Nessun filtro</option><option value="ABCD">Tutte le classi</option>
          <option value="CD">C + D · da rivedere</option>
          ${Object.entries(descriptions)
            .map(([k, t]) => '<option value="' + k + '">' + k + ' · ' + t + '</option>')
            .join('')}
        </select></label>
        <div data-g="legend" class="gd-flex" hidden>${Object.entries(colors)
          .map(
            ([k, c]) => '<span title="' + descriptions[k] + '" style="color:' + c + '">● ' + k + '</span>',
          )
          .join('')}</div>
        <label class="gd-row"><input type="checkbox" data-g="review">Settori da verificare</label>
        <div data-g="guide" class="gd-note" hidden></div>
        <div class="gd-flex gd-line">
          ${button('measure', 'measure', 'Misura', 'Misura due punti (M)')}
          <select data-g="surface" aria-label="Superficie di misura"><option value="mesh">Geometria 3D</option><option value="ground">Terreno</option></select>
          ${button('clear', 'close', '', 'Cancella misura')}
        </div>
        <div class="gd-caption">PUNTI DI OSSERVAZIONE</div>
        <div class="gd-flex">
          <select data-g="views" aria-label="Richiama punto salvato"></select>
          ${button('delete', 'del', '', 'Elimina il punto selezionato')}
        </div>
        <div class="gd-flex">
          <input data-g="name" placeholder="Nome vista" aria-label="Nome vista" maxlength="44" autocomplete="off">
          ${button('save', 'add', '', 'Salva vista nel browser')}
          ${button('photo', 'snap', '', 'Salva inquadratura PNG senza interfaccia')}
        </div>
        <div data-g="hint" class="gd-note"></div>
      </div>
    </aside>
    <div class="gd-exit">${button('exit', 'close', 'Esci', 'Esci dal rilievo (Esc)')}</div>
    <div class="gd-info"><span data-g="point"></span><span data-g="feature"></span></div>
    <div class="gd-bottom">
      <div data-g="result" role="status" hidden></div>
      <div data-g="scale"></div>
      <div class="gd-coords"><i data-g="bearing"></i><span data-g="coords"></span></div>
      <span class="gd-ref">MONTE MARIO / EPSG 3003 · QUOTE DI MODELLO</span>
    </div>
    <div class="gd-alert" hidden data-g="toast" role="status"></div>`;
  document.body.appendChild(node);
  return Object.fromEntries([
    ['node', node],
    ...Array.from(node.querySelectorAll('[data-g]'), (e) => [e.dataset.g, e]),
  ]);
}

// Render overlays independently of lights, fog, postprocessing and material overrides.
function drop(group) {
  for (const ob of [...group.children]) {
    group.remove(ob);
    ob.geometry?.dispose();
    ob.material?.map?.dispose();
    ob.material?.dispose();
  }
}
function batch() {
  const xyz = [],
    rgb = [],
    cache = new Map();
  const put = (col, ...points) => {
    if (!cache.has(col)) cache.set(col, new T.Color(col).toArray());
    const c = cache.get(col);
    for (const p of points) {
      xyz.push(p.x, p.y, p.z);
      rgb.push(...c);
    }
  };
  const draw = (group, kind = 'line', opacity = 1, order = 0, depthTest = false) => {
    if (!xyz.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    const opts = {
      transparent: true,
      opacity,
      vertexColors: true,
      depthTest,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    };
    const item =
      kind === 'line'
        ? new T.LineSegments(g, new T.LineBasicMaterial(opts))
        : kind === 'point'
          ? new T.Points(g, new T.PointsMaterial({ ...opts, size: 6, sizeAttenuation: false }))
          : new T.Mesh(g, new T.MeshBasicMaterial({ ...opts, side: T.DoubleSide }));
    item.renderOrder = order;
    group.add(item);
  };
  return { put, draw };
}
function safeSaved() {
  try {
    const a = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return a.filter(
      (s) =>
        typeof s?.name === 'string' &&
        Array.isArray(s.pos) &&
        s.pos.length === 3 &&
        [...s.pos, s.yaw, s.pitch, s.span].every(Number.isFinite),
    );
  } catch {
    return [];
  }
}
const norm = (id) => String(id).trim().toUpperCase();
function features() {
  const list = [];
  for (const [kind, items] of [
    ['Edificio', geo.buildings],
    ['Confine', geo.walls],
    ['Arredo', geo.props],
  ]) {
    for (const o of items || []) {
      const points = kind === 'Arredo' ? [[o.x, o.z]] : o.p;
      if (!points?.length) continue;
      let left = Infinity,
        right = -Infinity,
        top = Infinity,
        bottom = -Infinity;
      for (const [x, z] of points) {
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, z);
        bottom = Math.max(bottom, z);
      }
      list.push({
        o,
        kind,
        points,
        grade: colors[o.grade] ? o.grade : 'D',
        x: (left + right) / 2,
        z: (top + bottom) / 2,
        left,
        right,
        top,
        bottom,
      });
    }
  }
  return list;
}
function nearest(elements, p) {
  let best = 1.35,
    found = null;
  for (const f of elements) {
    if (p.x < f.left - 1.35 || p.x > f.right + 1.35 || p.z < f.top - 1.35 || p.z > f.bottom + 1.35)
      continue;
    const a = f.points;
    let inside = false,
      dist = Infinity;
    for (let j = 0; j < a.length; j++) {
      const [x, z] = a[j],
        [xx, zz] = a[(j + 1) % a.length];
      if (f.kind !== 'Edificio' && j > 0 && j === a.length - 1) break;
      const dx = xx - x,
        dz = zz - z,
        k = clamp(((p.x - x) * dx + (p.z - z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
      dist = Math.min(dist, Math.hypot(p.x - x - dx * k, p.z - z - dz * k));
      if (z > p.z !== zz > p.z && p.x < ((p.z - z) * dx) / dz + x) inside = !inside;
    }
    if (f.kind === 'Edificio' && inside) dist = Math.min(dist, 0.32);
    if (dist < best) {
      best = dist;
      found = f;
    }
  }
  return found;
}
export function createGeo(engine, leave) {
  const { renderer, scene, alt } = engine,
    canvas = renderer.domElement;
  const ui = controls(),
    els = features(),
    byID = new Map(els.map((f) => [norm(f.o.id), f]));
  const sectors = new Map(geo.sectors.map((s) => [sectorKey(s.x, s.z), s]));
  const names = new Map(geo.sectors.map((s) => [norm(s.id), s]));
  const sector = (p) => (here(p.x, p.z) ? sectors.get(sectorKey(p.x, p.z)) : null);
  const overlay = new T.Scene(),
    layers = {};
  for (const k of ['grid', 'block', 'grade', 'review', 'measure', 'select']) {
    layers[k] = new T.Group();
    overlay.add(layers[k]);
  }
  const free = new T.PerspectiveCamera(62, 1, 0.08, 5600);
  free.rotation.order = 'YXZ';
  const aerial = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 5500);
  aerial.rotation.x = -Math.PI / 2;
  const terrain = (x, z, offset = 0) => v(x, alt(x, z) + offset, z);
  const ray = new T.Raycaster(),
    pointer = new T.Vector2(),
    keys = new Set(),
    wireBackup = new Map();
  let camera = free,
    span = 114,
    focus = v(),
    running = false,
    drag = null,
    binding = null,
    toastUntil = 0,
    shoot = false;
  let bookmarks = safeSaved(),
    ticks = 0,
    currentID = '',
    points = [],
    picked = null;
  const flags = { grid: false, block: false, wire: false, measure: false };
  const active = (el, is) => el.setAttribute('aria-pressed', String(is));
  function note(s) {
    ui.toast.textContent = s;
    ui.toast.hidden = false;
    toastUntil = performance.now() + 2600;
  }
  function resize() {
    const ratio = innerWidth / innerHeight;
    free.aspect = ratio;
    free.updateProjectionMatrix();
    const h = span / 2;
    Object.assign(aerial, { left: -h * ratio, right: h * ratio, bottom: -h, top: h });
    aerial.updateProjectionMatrix();
    const scale = span / innerHeight;
    const m = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((n) => n / scale >= 54) || 500;
    ui.scale.style.width = m / scale + 'px';
    ui.scale.textContent = m + ' m';
  }
  function frameCamera() {
    focus.x = clamp(focus.x, -999.99, 999.99);
    focus.z = clamp(focus.z, -849.99, 949.99);
    focus.y = alt(focus.x, focus.z);
    aerial.position.copy(focus);
    aerial.position.y += 350;
  }
  function switchMode(top, keep = false) {
    if (top && camera !== aerial && !keep) {
      focus.copy(picked || free.position);
    }
    if (!top && camera !== free && !keep) {
      const rise = clamp(span * 0.25, 7, 90);
      free.position.copy(picked || focus);
      free.position.y += rise;
      free.position.z += rise / Math.tan(0.76);
      free.rotation.set(-0.76, 0, 0, 'YXZ');
    }
    camera = top ? aerial : free;
    frameCamera();
    resize();
    active(ui.aerial, top);
    active(ui.fly, !top);
    ui.scale.hidden = !top;
    ui.hint.textContent =
      (top
        ? 'Nord in alto · Trascina per spostarti · Rotella per zoomare'
        : 'WASD per muoverti · Q/E quota · Maiusc accelera · Trascina per ruotare') +
      ' · Clic per ispezionare';
    ticks = 0;
  }
  function origin() {
    free.position.copy(engine.cam.position);
    free.quaternion.copy(engine.cam.quaternion);
    free.rotation.reorder('YXZ');
    switchMode(false, true);
    clearPick();
  }
  function centerAt(x, z, zoom) {
    focus.set(x, 0, z);
    span = zoom;
    switchMode(true, true);
    clearPick();
  }
  function invalidate() {
    for (const group of Object.values(layers)) group.userData.key = null;
  }
  function switchWire(on) {
    if (on) {
      scene.traverse((o) => {
        if (!o.isMesh || o.renderOrder < 0) return;
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (m && !m.isShaderMaterial && !wireBackup.has(m)) {
            wireBackup.set(m, m.wireframe);
            m.wireframe = true;
          }
        }
      });
    } else {
      for (const [m, w] of wireBackup) m.wireframe = w;
      wireBackup.clear();
    }
  }
  function toggle(k, on = !flags[k]) {
    flags[k] = on;
    active(ui[k], on);
    if (k === 'wire') switchWire(on);
    if (k === 'measure') {
      ui.node.classList.toggle('gd-measuring', on);
      clearPick();
    }
    updateGuide();
    ticks = 0;
  }
  function updateGuide() {
    const labels = [];
    if (flags.block) labels[0] = 'Rosso · collisioni a passo 0,5 m nella finestra di 100 m';
    if (ui.review.checked) labels.push('Ambra · parziale / Rosa · da verificare');
    if (ui.grade.value) labels.push('Contorni indicativi dell’inventario');
    ui.guide.textContent = labels.join('   ·   ');
    ui.guide.hidden = !labels.length;
    ui.legend.hidden = !ui.grade.value;
    for (const l of ui.legend.children) l.hidden = !ui.grade.value.includes(l.textContent.at(-1));
  }
  function graticule(group, cx, cz, r, step) {
    const minor = batch(),
      major = batch();
    const left = Math.max(-1000, cx - r),
      right = Math.min(1000, cx + r),
      north = Math.max(-850, cz - r),
      south = Math.min(950, cz + r);
    const sample = step === 50 ? 5 : step === 10 ? 2 : 1;
    function path(i, min, max, horiz) {
      const main = i % 50 === 0,
        b = main ? major : minor;
      let p;
      for (let k = min; k < max + sample; k += sample) {
        const d = Math.min(k, max),
          q = horiz ? terrain(d, i, 0.09) : terrain(i, d, 0.09);
        if (p) b.put(main ? '#ffbe47' : '#f0ffff', p, q);
        p = q;
        if (k >= max) break;
      }
    }
    for (let z = Math.ceil(north / step) * step; z <= south; z += step) path(z, left, right, true);
    for (let x = Math.ceil(left / step) * step; x <= right; x += step) path(x, north, south, false);
    minor.draw(group, 'line', 0.35, 3, true);
    major.draw(group, 'line', 0.94, 4);
  }
  function collisions(group, cx, cz) {
    const size = 200,
      data = new Uint8Array(size * size * 4),
      blocked = engine.geoBlocked || engine.blocked;
    for (let i = 0; i < size * size; i++) {
      const x = cx - 50 + (i % size) * 0.5 + 0.25,
        z = cz + 50 - Math.floor(i / size) * 0.5 - 0.25;
      if (here(x, z) && blocked(x, z)) data.set([255, 14, 31, 145], i * 4);
    }
    const texture = new T.DataTexture(data, size, size);
    texture.colorSpace = T.SRGBColorSpace;
    texture.needsUpdate = true;
    const g = new T.PlaneGeometry(100, 100, 100, 100);
    g.rotateX(-Math.PI / 2);
    g.translate(cx, 0, cz);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, alt(p.getX(i), p.getZ(i)) + 0.065);
    const mesh = new T.Mesh(
      g,
      new T.MeshBasicMaterial({
        map: texture,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
        side: T.DoubleSide,
      }),
    );
    mesh.renderOrder = 1;
    group.add(mesh);
  }
  function footprint(f, b, col) {
    const pos = f.points.map(([x, z]) => terrain(x, z, 0.15 + Math.max(0, Number(f.o.h) || 0)));
    if (f.kind === 'Edificio') pos.push(pos[0]);
    if (pos.length === 1) {
      const p = pos[0];
      b.put(
        col,
        p.clone().add(v(-0.6, 0, 0)),
        p.clone().add(v(0.6, 0, 0)),
        p.clone().add(v(0, 0, -0.6)),
        p.clone().add(v(0, 0, 0.6)),
      );
    } else for (let i = 1; i < pos.length; i++) b.put(col, pos[i - 1], pos[i]);
  }
  function survey(group, cx, cz, r) {
    const outlines = batch(),
      markers = batch(),
      fill = batch();
    for (const f of els) {
      if (
        !ui.grade.value.includes(f.grade) ||
        f.left > cx + r ||
        f.right < cx - r ||
        f.top > cz + r ||
        f.bottom < cz - r
      )
        continue;
      const col = colors[f.grade];
      if (f.kind === 'Arredo') markers.put(col, terrain(f.x, f.z, 1.3));
      else {
        footprint(f, outlines, col);
        if (f.kind === 'Edificio' && f.points.length >= 3) {
          const poly = f.points.map((p) => new T.Vector2(...p));
          for (const tri of T.ShapeUtils.triangulateShape(poly, [])) {
            fill.put(col, ...tri.map((i) => terrain(poly[i].x, poly[i].y, (Number(f.o.h) || 0) + 0.1)));
          }
        }
      }
    }
    fill.draw(group, 'face', 0.18, 5);
    outlines.draw(group, 'line', 1, 6);
    markers.draw(group, 'point', 0.9, 7);
  }
  function sectorReview(group, cx, cz, r) {
    const boxes = batch(),
      fill = batch();
    for (const s of geo.sectors) {
      const { x, z } = s;
      if (s.status === 'verificato' || Math.abs(x - cx) > r + 25 || Math.abs(z - cz) > r + 25) continue;
      const col = s.status === 'parziale' ? colors.C : colors.D;
      const a = terrain(x - 25, z - 25),
        b = terrain(x + 25, z - 25),
        c = terrain(x + 25, z + 25),
        d = terrain(x - 25, z + 25);
      boxes.put(col, a, b, b, c, c, d, d, a);
      fill.put(col, a, b, c, c, d, a);
    }
    boxes.draw(group, 'line', 0.64);
    fill.draw(group, 'face', 0.12);
  }
  function refresh() {
    const ortho = camera === aerial,
      p = ortho ? focus : free.position;
    const extent = ortho ? span * Math.max(1, free.aspect) : 60;
    const step = extent > 700 ? 50 : extent > 150 ? 10 : 1;
    const tile = step === 1 ? 20 : 50;
    const x = Math.round(p.x / tile) * tile,
      z = Math.round(p.z / tile) * tile;
    const r = Math.ceil((extent / 2 + tile) / 50) * 50;
    function refreshOne(name, on, cx, cz, draw) {
      const group = layers[name];
      const key = [cx, cz, name === 'block' ? 0 : [r, step], name === 'grade' ? ui.grade.value : ''].join(
        '/',
      );
      group.visible = !!on;
      if (!on || group.userData.key === key) return;
      group.userData.key = key;
      drop(group);
      draw(group, cx, cz, r, step);
    }
    refreshOne('grid', flags.grid, x, z, graticule);
    refreshOne('review', ui.review.checked, x, z, sectorReview);
    refreshOne('grade', ui.grade.value, x, z, survey);
    refreshOne('block', flags.block, Math.round(p.x / 20) * 20, Math.round(p.z / 20) * 20, collisions);
    const s = sector(p);
    if (currentID !== s?.id) {
      currentID = s?.id;
      ui.id.textContent = 'SETTORE  ' + (currentID || '—');
      ui.status.textContent = s?.status === 'verificato' ? 'riscontro mirato' : s?.status || 'fuori area';
      ui.audit.hidden = !s?.audit;
      if (s?.audit) {
        const [trees, hedges, way, height, tint, count] = s.audit;
        const details = [
          height && 'Scarto quota ' + height + ' cm',
          way && 'Viabilità ' + (way > 0 ? '+' : '−') + Math.abs(way) + ' m²',
          trees && 'Alberi +' + trees,
          hedges && 'Siepi +' + hedges + ' m',
          tint && 'Tetti ricolorati ' + tint,
          count && 'Volumi +' + count,
        ].filter(Boolean);
        ui.audit.textContent = details.join(' · ') || 'Controllo cartografico completato';
      }
      ui.status.style.color =
        s?.status === 'verificato' ? colors.A : s?.status === 'parziale' ? colors.C : colors.D;
    }
    const heading = ((Math.round((-camera.rotation.y * 180) / Math.PI) % 360) + 360) % 360;
    ui.bearing.textContent =
      (ortho ? 'N ↑  ·  SUOLO' : String(heading).padStart(3, '0') + '°  ·  CAMERA') +
      (flags.grid ? '  /  ' + step + ' m' : '');
    ui.coords.textContent = coords(p);
    if (performance.now() > toastUntil) ui.toast.hidden = true;
  }
  function resetResult() {
    ui.result.hidden = !flags.measure;
    ui.result.textContent = 'Seleziona il primo punto';
    points = [];
    drop(layers.measure);
  }
  function clearPick() {
    ui.point.textContent = '';
    ui.feature.textContent = '';
    drop(layers.select);
    picked = null;
    resetResult();
  }
  function identify(p, f, material = '') {
    picked = p;
    const s = sector(p);
    ui.point.textContent = (s ? s.id + '   /   ' : '') + coords(p);
    ui.feature.textContent = f
      ? [
          f.o.type || f.kind,
          f.o.id,
          f.grade + ' · ' + descriptions[f.grade],
          f.o.h > 0 ? (f.o.riferimento ? 'h di gronda UV ' : 'h ') + fmt(Number(f.o.h)) + ' m' : '',
        ]
          .filter(Boolean)
          .join('   /   ')
      : (material || 'Suolo') + '   /   Nessun riscontro vicino';
    ui.feature.style.color = f ? colors[f.grade] : '#eee';
    drop(layers.select);
    const b = batch(),
      dot = batch();
    dot.put('#ffffff', p);
    if (f) footprint(f, b, '#ffffff');
    b.draw(layers.select, 'line', 1, 8);
    dot.draw(layers.select, 'point', 1, 9);
  }
  function measure(p) {
    if (points.length === 2) resetResult();
    points.push(p);
    const [a, b] = points;
    const marks = batch(),
      connecting = batch();
    marks.put(colors.B, a);
    if (b) {
      marks.put(colors.C, b);
      connecting.put('#ffedac', a, b);
      connecting.draw(layers.measure, 'line', 1, 10);
      ui.result.textContent =
        '3D  ' +
        fmt(a.distanceTo(b)) +
        ' m   /   Pianta  ' +
        fmt(Math.hypot(a.x - b.x, a.z - b.z)) +
        ' m   /   ΔH  ' +
        (b.y >= a.y ? '+' : '') +
        fmt(b.y - a.y) +
        ' m';
    } else ui.result.textContent = 'Primo punto fissato   /   Seleziona il secondo punto';
    marks.draw(layers.measure, 'point', 1, 11);
  }
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) * 2) / r.width - 1, 1 - ((e.clientY - r.top) * 2) / r.height);
    camera.updateMatrixWorld();
    ray.setFromCamera(pointer, camera);
    const ground = ui.surface.value === 'ground';
    const items = [];
    scene.traverseVisible((o) => {
      if (!o.isMesh || o.renderOrder < 0 || o.material?.visible === false) return;
      if (ground && !o.name.startsWith('Suolo')) return;
      if (
        o.userData?.ruolo === 'prato' ||
        (o.geometry?.type === 'SphereGeometry' && o.geometry.parameters.radius > 1000)
      )
        return;
      items.push(o);
    });
    const hit = ray.intersectObjects(items, false).find((i) => here(i.point.x, i.point.z));
    if (!hit) {
      note('Nessuna intersezione nell’area di rilievo');
      return;
    }
    const p = hit.point;
    identify(p, nearest(els, p), hit.object.material?.name);
    if (flags.measure) measure(p);
  }
  function search(e) {
    e.preventDefault();
    const id = norm(ui.query.value);
    const s = names.get(id),
      f = byID.get(id),
      luogo = puntoLuco(id);
    if (luogo) {
      centerAt(luogo.x, luogo.z, 60);
      const p = terrain(luogo.x, luogo.z);
      identify(p, nearest(els, p), 'Coordinate');
    } else if (s) centerAt(s.x, s.z, 85);
    else if (f) {
      centerAt(f.x, f.z, clamp(Math.max(f.right - f.left, f.bottom - f.top) * 2.2 + 14, 28, 400));
      identify(terrain(f.x, f.z), f);
    } else {
      note(
        /[,;\s]/.test(id)
          ? 'Coordinate non valide o fuori mappa · usa latitudine, longitudine'
          : 'Codice assente · prova ' + String(currentID || geo.sectors[0]?.id),
      );
      return;
    }
    ui.query.blur();
  }
  function next() {
    const i = geo.sectors.findIndex((s) => s.id === currentID);
    for (const status of ['da verificare', 'parziale']) {
      for (let k = 1; k <= geo.sectors.length; k++) {
        const s = geo.sectors[(i + k) % geo.sectors.length];
        if (s.status === status) {
          centerAt(s.x, s.z, 90);
          ui.query.value = s.id;
          refresh();
          return;
        }
      }
    }
    note('Nessun settore in sospeso');
  }
  function fillSaved(n = -1) {
    ui.views.replaceChildren(new Option('Viste salvate  /  ' + bookmarks.length, '-1'));
    for (const [i, b] of bookmarks.entries()) ui.views.add(new Option(b.name, String(i)));
    ui.views.value = String(n);
    ui.delete.disabled = n < 0;
  }
  function persist(next, n) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      note('Salvataggio locale non disponibile');
      return false;
    }
    bookmarks = next;
    fillSaved(n);
    return true;
  }
  function save() {
    const name =
      ui.name.value.trim() ||
      (currentID || 'Luco') +
        ' · ' +
        (camera === aerial ? 'Aerea' : 'Libera') +
        ' ' +
        (bookmarks.length + 1);
    const view = {
      name,
      top: camera === aerial,
      pos: (camera === aerial ? focus : free.position).toArray(),
      yaw: free.rotation.y,
      pitch: free.rotation.x,
      span,
      flags: { ...flags },
      grade: ui.grade.value,
      review: ui.review.checked,
      surface: ui.surface.value,
    };
    if (persist([...bookmarks, view], bookmarks.length)) {
      ui.name.value = '';
      note('Vista salvata   /   ' + name);
    }
  }
  function recall() {
    const b = bookmarks[Number(ui.views.value)];
    ui.delete.disabled = !b;
    if (!b) return;
    (b.top ? focus : free.position).fromArray(b.pos);
    free.rotation.set(b.pitch, b.yaw, 0, 'YXZ');
    span = clamp(b.span, 4, 2000);
    switchMode(b.top, true);
    ui.grade.value = b.grade || '';
    ui.review.checked = !!b.review;
    ui.surface.value = b.surface || 'mesh';
    for (const k of Object.keys(flags)) toggle(k, !!b.flags?.[k]);
    clearPick();
    ui.views.blur();
  }
  function press(e) {
    if (e.code === 'Escape') {
      e.stopPropagation();
      e.preventDefault();
      if (!e.repeat) leave();
      return;
    }
    if (e.target === ui.name && e.code === 'Enter') {
      e.preventDefault();
      if (!e.repeat) save();
    }
    if (e.target.matches?.('input,select') || e.ctrlKey || e.metaKey || e.altKey) return;
    const command = {
      KeyG: 'grid',
      KeyC: 'block',
      KeyF: 'wire',
      KeyM: 'measure',
      KeyV: camera === aerial ? 'fly' : 'aerial',
      KeyH: 'fold',
    }[e.code];
    if (command) {
      e.preventDefault();
      if (!e.repeat) ui[command].click();
      return;
    }
    if (/^(Key[WSADQE]|ShiftLeft|ShiftRight|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(e.code)) {
      e.preventDefault();
      keys.add(e.code);
    }
  }
  function clearInput() {
    keys.clear();
    drag = null;
    canvas.classList.remove('gd-drag');
  }
  function turn(dx, dy) {
    free.rotation.y -= dx;
    free.rotation.x = clamp(free.rotation.x - dy, -1.569, 1.569);
  }
  function down(e) {
    if (drag || e.button > 1) return;
    e.preventDefault();
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, moved: false, pointer: e.pointerId };
    canvas.classList.add('gd-drag');
  }
  function move(e) {
    if (!drag || drag.pointer !== e.pointerId) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.moved = true;
    if (camera === aerial) {
      focus.x -= (dx * span) / innerHeight;
      focus.z -= (dy * span) / innerHeight;
      frameCamera();
    } else turn(dx * 0.004, dy * 0.004);
  }
  function up(e) {
    if (drag?.pointer !== e.pointerId) return;
    const click = !drag.moved;
    clearInputDrag();
    if (click) pick(e);
  }
  function clearInputDrag() {
    drag = null;
    canvas.classList.remove('gd-drag');
  }
  function wheel(e) {
    e.preventDefault();
    const delta = clamp(
      e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1),
      -400,
      400,
    );
    if (camera === aerial) {
      const old = span;
      span = clamp(old * Math.exp(delta * 0.00135), 4, 2000);
      focus.x += ((old - span) * (e.clientX - innerWidth / 2)) / innerHeight;
      focus.z += ((old - span) * (e.clientY - innerHeight / 2)) / innerHeight;
      frameCamera();
      resize();
    } else free.translateZ(delta * (e.shiftKey ? 0.12 : 0.024));
  }
  function drive(dt) {
    const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
    const shift = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 4 : 1;
    const x = axis('KeyD', 'KeyA'),
      z = axis('KeyS', 'KeyW'),
      y = axis('KeyE', 'KeyQ');
    const u = axis('ArrowRight', 'ArrowLeft'),
      w = axis('ArrowDown', 'ArrowUp');
    const d = dt * shift;
    if (camera === aerial) {
      focus.x += (x + u) * span * 0.6 * d;
      focus.z += (z + w) * span * 0.6 * d;
      if (y) {
        span = clamp(span * Math.exp(-y * d), 4, 2000);
        resize();
      }
      frameCamera();
    } else {
      turn(u * dt * 1.3, w * dt * 1.3);
      free.translateX(x * d * 10);
      free.translateZ(z * d * 10);
      const p = free.position;
      p.x = clamp(p.x, -999.99, 999.99);
      p.z = clamp(p.z, -849.99, 949.99);
      p.y = clamp(p.y + y * d * 10, -120, 800);
    }
  }
  function open() {
    if (running) return;
    running = true;
    document.body.classList.add('gd-active');
    ui.node.hidden = false;
    binding = new AbortController();
    const listen = (el, k, fn, extra = {}) =>
      el.addEventListener(k, fn, { ...extra, signal: binding.signal });
    listen(window, 'keydown', press, { capture: true });
    listen(window, 'keyup', (e) => keys.delete(e.code));
    listen(window, 'blur', clearInput);
    listen(canvas, 'wheel', wheel, { passive: false });
    listen(canvas, 'pointerdown', down);
    listen(canvas, 'pointermove', move);
    listen(canvas, 'pointerup', up);
    listen(canvas, 'pointercancel', clearInputDrag);
    listen(canvas, 'lostpointercapture', clearInputDrag);
    listen(canvas, 'contextmenu', (e) => e.preventDefault());
    canvas.focus({ preventScroll: true });
    origin();
    invalidate();
    fillSaved();
    for (const k of Object.keys(flags)) toggle(k, flags[k]);
    refresh();
  }
  function close() {
    if (!running) return;
    running = false;
    binding.abort();
    clearInput();
    switchWire(false);
    for (const group of Object.values(layers)) drop(group);
    ui.node.hidden = true;
    document.body.classList.remove('gd-active');
    engine.touchShadow?.();
  }
  function frame(dt) {
    if (!running) return;
    drive(dt);
    if ((ticks -= dt) <= 0 || shoot) {
      ticks = 0.08;
      refresh();
    }
    camera.updateMatrixWorld();
    engine.geoView(camera);
    const auto = renderer.autoClear;
    renderer.autoClear = false;
    renderer.render(overlay, camera);
    renderer.autoClear = auto;
    if (shoot) {
      shoot = false;
      canvas.toBlob((blob) => {
        if (!blob) {
          note('Impossibile salvare il rendering');
          return;
        }
        const a = document.createElement('a');
        a.download = 'Luco_' + (currentID || 'rilievo') + '_' + Date.now() + '.png';
        const url = URL.createObjectURL(blob);
        a.href = url;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 15000);
      }, 'image/png');
    }
  }
  for (const k of Object.keys(flags)) ui[k].onclick = () => toggle(k);
  ui.aerial.onclick = () => switchMode(true);
  ui.fly.onclick = () => switchMode(false);
  ui.origin.onclick = origin;
  ui.exit.onclick = () => leave();
  ui.next.onclick = next;
  ui.search.onsubmit = search;
  ui.grade.onchange = ui.review.onchange = () => {
    updateGuide();
    invalidate();
  };
  ui.clear.onclick = ui.surface.onchange = clearPick;
  ui.save.onclick = save;
  ui.views.onchange = recall;
  ui.delete.onclick = () => {
    const index = Number(ui.views.value);
    if (
      index >= 0 &&
      persist(
        bookmarks.filter((_, k) => k !== index),
        -1,
      )
    )
      note('Vista eliminata');
  };
  ui.photo.onclick = () => {
    shoot = true;
  };
  ui.fold.onclick = () => {
    ui.node.classList.toggle('gd-compact');
  };
  return { open, close, resize, frame };
}
