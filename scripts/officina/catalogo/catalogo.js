import * as T from 'three';
import { LISTINO as items, FAMIGLIE, PESO, VARIANTI } from '../../../src/dispensa/Ricette.js';
import { creaScultura } from '../../../src/dispensa/Modello.js';
import { disegna } from '../../../src/dispensa/Etichetta.js';
import { dimostra, risistema } from '../../../src/moto/Meccanismi.js';
import { maniere } from '../../../src/moto/Repertorio.js';
import { RARITIES as rarities } from '../../../src/sistemi/bilanciamento.js';
import { EVENTI } from '../../../src/dispensa/Sagre.js';
const get = (id) => document.getElementById(id);
const text = (id, val) => (get(id).textContent = val);
const set = (id, val) => {
  get(id).hidden = !val;
  text(id, val || '');
};
const el = (tag, content) => {
  const n = document.createElement(tag);
  n.textContent = content;
  return n;
};
const pad = (x) => String(x).padStart(2, '0');
const n = (x) => x.toLocaleString('it-IT', { maximumFractionDigits: 2 });
const clean = (t) =>
  String(t)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z\d]/g, '');
const bound = (v, a, b) => Math.min(b, Math.max(a, v));
function choice(w) {
  return (
    w.gruppo?.uso ||
    (w.oneUse
      ? 'Monouso. L’evento si attiva al primo utilizzo.'
      : w.carica
        ? 'Tieni premuto per caricare il colpo, poi rilascia.'
        : w.zoom
          ? 'Usa il mirino e la rotella per arrivare a ' + n(w.zoom) + '×.'
          : '')
  );
}
const groups = ['Tutti gli articoli', 'Le 20 novità', 'Preferiti', ...FAMIGLIE];
const records = items.map((w) =>
  clean(
    [
      pad(w.number),
      w.name,
      w.family,
      w.ingredients,
      w.gruppo?.autore || '',
      w.gruppo?.tipo || '',
      rarities[w.rarity].name,
    ].join(' '),
  ),
);
const preference = 'luco.scaffale.preferiti.v1';
let star = new Set();
try {
  star = new Set(JSON.parse(localStorage.getItem(preference) || '[]'));
} catch {}
const va = get('skin'),
  filter = get('filter'),
  query = get('search');
va.addEventListener('change', () => open(current, true));
VARIANTI.forEach(([label], i) => va.add(new Option(label, i)));
groups.forEach((s, i) => filter.add(new Option(s, i)));
// Le anteprime sono dense, i numeri di banco rimangono stabili dopo i ritiri.
const indice = new Map(items.map((w, i) => [w.number, i]));
const shelf = get('shelf');
const buttons = items.map((w) => {
  const b = el('button', '');
  b.dataset.sku = w.number;
  b.title = w.name;
  const img = el('img', '');
  img.alt = '';
  img.src = ANTEPRIME[indice.get(w.number)];
  img.draggable = false;
  b.append(el('span', pad(w.number)), img, el('b', w.name));
  b.onclick = () => {
    open(w);
    if (matchMedia('(max-width:850px)').matches)
      get('stage').parentNode.scrollIntoView({ behavior: calm ? 'instant' : 'smooth', block: 'start' });
  };
  shelf.append(b);
  return b;
});
let current =
  items.find((w) => w.number === Number(location.hash.slice(1))) ||
  items.find((w) => w.key === 'uvetta') ||
  items[0];
let visible = items,
  active = 'play',
  frame = 0,
  zoom = 1,
  yaw,
  pitch,
  spin = 0,
  time = 0;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const photo = get('photo'),
  canvas = get('display3d'),
  port = get('stage');
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(32, 1, 1, 15000),
  rig = new T.Group(),
  anchor = new T.Group(),
  box = new T.Box3(),
  meta = new T.Vector3(),
  center = new T.Vector3();
scene.add(rig);
rig.add(anchor);
let g = null,
  model = null;
function off() {
  g = null;
  photo.hidden = false;
  canvas.hidden = true;
  text('where', 'Render Blender');
  va.value = '0';
  va.disabled = true;
  for (const id of ['check', 'plus', 'minus', 'reset']) get(id).disabled = true;
}
function setup() {
  const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
  if (!context) {
    off();
    return;
  }
  g = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  g.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  g.toneMapping = T.ACESFilmicToneMapping;
  g.toneMappingExposure = 1.035;
  scene.add(new T.HemisphereLight(0xe2f5ff, 0xb29985, 2.14));
  for (const [x, y, z, color, p] of [
    [2, 3, 1, 0xffebcf, 3],
    [-2, 0.65, 3, 0xe6efff, 2.15],
    [-3, 1, -2, 0xcfebff, 4],
    [1, 0.5, -3, 0xff8546, 3],
  ]) {
    const lamp = new T.DirectionalLight(color, p);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }
  canvas.addEventListener('webglcontextlost', off, { once: true });
}
function destroy() {
  if (!model) return;
  anchor.remove(model.root);
  const mats = new Set();
  model.root.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    mats.add(o.material);
  });
  mats.forEach((m) => m.dispose());
  model = null;
}
function reset() {
  const sky = current.throwable || current.key === 'pecorino' || current.oneUse;
  yaw = 1.105;
  pitch = sky ? 0.46 : 0.29;
  zoom = 1;
  spin = 0;
  time = 0;
  draw();
}
function boxOf() {
  const area = new T.Box3();
  model.root.traverseVisible((o) => {
    if (o.isMesh) {
      o.geometry.computeBoundingBox();
      area.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrix));
    }
  });
  return area;
}
function build(same) {
  if (!g) return;
  destroy();
  model = creaScultura(anchor, current, 'studio', +va.value);
  risistema(model);
  model.root.updateMatrixWorld(true);
  box.copy(boxOf());
  box.getCenter(center);
  anchor.position.copy(center).negate();
  box.getSize(meta).multiplyScalar(0.5);
  if (!same) reset();
  else draw();
}
function distance() {
  const q = new T.Vector3(),
    aspect = cam.aspect;
  const F = 1.098 / Math.tan((cam.fov * Math.PI) / 360);
  let d = 0;
  for (let i = 0; i < 8; i++) {
    q.set(i & 1 ? meta.x : -meta.x, i & 2 ? meta.y : -meta.y, i & 4 ? meta.z : -meta.z).applyQuaternion(
      rig.quaternion,
    );
    d = Math.max(d, q.z + F * Math.max(Math.abs(q.x) / aspect, Math.abs(q.y)));
  }
  return Math.max(d, meta.length() * 1.8);
}
let last = 0;
function render(t) {
  frame = 0;
  if (!g || !model) return;
  const dt = bound((t - last) / 1000, 0, 0.042);
  last = t;
  const w = port.clientWidth,
    h = port.clientHeight;
  if (!w || !h) return;
  if (
    canvas.width !== Math.floor(w * g.getPixelRatio()) ||
    canvas.height !== Math.floor(h * g.getPixelRatio())
  ) {
    g.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }
  time += dt;
  spin = Math.max(0, spin - dt);
  const u = spin ? 1 - spin / 4.1 : 0,
    v = Math.sin(u * Math.PI);
  rig.rotation.set(pitch + 0.36 * v, yaw + Math.PI * 2 * u * u * (3 - 2 * u), -0.065 + 0.22 * v, 'XYZ');
  cam.position.z = distance() / zoom;
  dimostra(model, current, dt, u);
  model.movimento.set(time, 0.018 * Math.sin(time * 1.45), v, v * 0.34);
  g.render(scene, cam);
  photo.hidden = true;
  if (spin > 0) draw();
}
function draw() {
  if (!frame && g) frame = requestAnimationFrame(render);
}
const scale = (f) => {
  zoom = bound(zoom * f, 0.63, 3.1);
  draw();
};
get('plus').onclick = () => scale(1.2);
get('minus').onclick = () => scale(1 / 1.2);
get('reset').onclick = reset;
get('check').onclick = () => {
  if (spin) {
    spin = 0;
    draw();
  } else {
    zoom = 1;
    spin = 4.1;
    draw();
  }
};
canvas.onwheel = (e) => {
  e.preventDefault();
  scale(Math.exp(-e.deltaY * 0.0016));
};
canvas.ondblclick = reset;
let dr;
canvas.onpointerdown = (e) => {
  dr = [e.clientX, e.clientY, yaw, pitch];
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (!dr) return;
  spin = 0;
  yaw = dr[2] + (e.clientX - dr[0]) * 0.011;
  pitch = bound(dr[3] + (e.clientY - dr[1]) * 0.01, -1.44, 1.44);
  draw();
};
canvas.onpointercancel =
  canvas.onpointerup =
  canvas.onlostpointercapture =
    () => {
      dr = null;
    };
new ResizeObserver(draw).observe(port);
const pairs = (id, a, field = false) => {
  const p = get(id);
  p.replaceChildren();
  for (const [label, k] of a) {
    if (field) p.append(el('dt', label), el('dd', k));
    else {
      const c = el('div', '');
      c.append(el('span', label), el('b', k));
      p.append(c);
    }
  }
};
function card(w) {
  const q = w.gruppo,
    idx = indice.get(w.number);
  text('family', w.family);
  set('author', q?.autore || '');
  document.querySelector('h1').textContent = w.name;
  document.querySelector('h1').classList.toggle('lungo', w.name.length > 19);
  text('stamp', 'N° ' + pad(w.number) + '   /   ' + w.serial);
  text('rango', rarities[w.rarity].name);
  get('rango').dataset.value = w.rarity;
  text(
    'classe',
    q?.tipo?.replace(/ leggendaria$/i, '') ||
      (w.oneUse
        ? 'Monouso'
        : w.melee
          ? 'Corpo a corpo'
          : w.throwable
            ? 'Da lancio'
            : w.carica
              ? 'A carica'
              : w.zoom
                ? 'Ottica ' + w.zoom + '×'
                : PESO(w.grams)),
  );
  text('desc', w.description);
  set('use', choice(w));
  const can = w.melee ? '—' : w.key === 'proloco' ? '∞' : w.capacity;
  const info = w.oneUse
    ? [
        ['Utilizzi', '1'],
        ['Evento', n(EVENTI[w.key]?.[0] ?? 8.4) + ' s'],
        ['Peso', PESO(w.grams)],
      ]
    : [
        ['Intensità', w.power === 1 ? 'Effetto' : n(w.power)],
        w.melee ? ['Intervallo', n(w.cycle) + ' s'] : ['Capacità', can],
        ['Portata', n(w.range) + ' m'],
      ];
  pairs('stats', info);
  const quote = document.querySelector('blockquote');
  quote.hidden = !q?.frase;
  quote.textContent = q?.frase ? '«' + q.frase + '»' : '';
  text('ingred', w.ingredients + '. Valori per 100 g.');
  const z = w.nutrition;
  pairs('dosi', [
    ['Energia', z.kcal + ' kcal'],
    ['Carboidrati', z.carbs + ' g'],
    ['Proteine', z.protein + ' g'],
    ['Grassi', z.fat + ' g'],
  ]);
  pairs(
    'marchio',
    [
      ['Lotto', w.batch],
      ['Peso netto', PESO(w.grams)],
      ['Scadenza', w.date],
      ['EAN', w.barcode],
    ],
    true,
  );
  const [hi, mid, lo] = TRIANGOLI[idx],
    d = maniere[w.key];
  pairs('geometria', [
    ['Operatore', n(hi)],
    ['Squadra', n(mid)],
    ['A terra', n(lo)],
  ]);
  pairs(
    'mov',
    [
      ['Ispezione', d[5]],
      ['Gesto raro', d[6]],
      ['Ricarica', w.renewable ? n(w.duration[0]) + ' s' : '—'],
      ['Cadenza', w.oneUse ? 'Monouso' : Math.round(60 / w.cycle) + ' al min'],
      ['Fotogramma', pad(w.number)],
    ],
    true,
  );
  const [, bg, fg] = VARIANTI[+va.value];
  get('paint').style.background =
    'linear-gradient(130deg,#' +
    bg.toString(16).padStart(6, '0') +
    ' 60%,#' +
    fg.toString(16).padStart(6, '0') +
    ' 60%)';
  get('preferito').setAttribute('aria-pressed', star.has(w.key));
}

function open(w, same = false) {
  current = w;
  const pos = indice.get(w.number);
  card(w);
  buttons.forEach((b, i) => b.setAttribute('aria-pressed', i === pos));
  reveal();
  photo.src = ANTEPRIME[pos];
  photo.alt = w.name + ' • Blender';
  try {
    build(same);
  } catch (e) {
    console.warn('Vista 3D', e);
    off();
  }
  try {
    history.replaceState(null, '', '#' + w.number);
  } catch {}
}
function reveal() {
  const b = buttons[indice.get(current.number)];
  if (!b.offsetWidth) return;
  const l = shelf.getBoundingClientRect(),
    r = b.getBoundingClientRect();
  if (r.right > l.right + 0.5 || r.left < l.left - 0.5)
    shelf.scrollLeft += r.left - l.left - (l.width - r.width) / 2;
}
new ResizeObserver(reveal).observe(shelf);
function search() {
  const t = clean(query.value),
    f = +filter.value;
  visible = items.filter((w, i) => {
    const yes =
      (!t || records[i].includes(t)) &&
      (!f || (f === 1 ? !!w.gruppo : f === 2 ? star.has(w.key) : w.family === groups[f]));
    buttons[i].hidden = !yes;
    return yes;
  });
  text('amount', visible.length + ' / ' + items.length);
  get('empty').hidden = !!visible.length;
  get('next').disabled = get('prev').disabled = visible.length < 2;
  if (!visible.includes(current) && visible.length) open(visible[0]);
  else reveal();
}
query.oninput = filter.onchange = search;
function jump(d) {
  if (visible.length) open(visible[(visible.indexOf(current) + visible.length + d) % visible.length]);
}
get('clear').onclick = () => {
  query.value = '';
  filter.value = '0';
  search();
};
get('prev').onclick = () => jump(-1);
get('next').onclick = () => jump(1);
get('preferito').onclick = () => {
  if (!star.delete(current.key)) star.add(current.key);
  try {
    localStorage.setItem(preference, JSON.stringify([...star]));
  } catch {}
  search();
  card(current);
};
for (const b of document.querySelectorAll('[data-pane]'))
  b.onclick = () => {
    active = b.dataset.pane;
    for (const q of document.querySelectorAll('[data-pane]')) {
      const yes = q.dataset.pane === active;
      q.setAttribute('aria-pressed', yes);
      get(q.dataset.pane).hidden = !yes;
    }
  };
get('aprire').onclick = () => {
  get('pack').replaceChildren(disegna(current, +va.value, 1024));
  get('stampa').showModal();
  get('pack').scrollLeft = 0;
};
get('close').onclick = () => get('stampa').close();
get('stampa').onclick = (e) => {
  if (e.target === get('stampa')) e.target.close();
};
document.addEventListener('keydown', (e) => {
  if (
    get('stampa').open ||
    ['INPUT', 'SELECT'].includes(e.target.tagName) ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return;
  if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    jump(e.key === 'ArrowLeft' ? -1 : 1);
  }
  if (e.key === '/') {
    e.preventDefault();
    query.focus();
  }
});
function exportCSV() {
  const rows = [
    [
      'N.',
      'Articolo',
      'Famiglia',
      'Autore',
      'Rarità',
      'Descrizione',
      'Comando',
      'Intensità',
      'Portata (m)',
      'Capacità',
      'Pausa (s)',
      'Ricarica (s)',
      'Peso (g)',
      'Ingredienti',
      'Ispezione',
      'Gesto raro',
      'Operatore (tri)',
      'Squadra (tri)',
      'Oggetto (tri)',
    ],
  ];
  for (const w of items)
    rows.push([
      w.number,
      w.name,
      w.family,
      w.gruppo?.autore || '',
      rarities[w.rarity].name,
      w.description,
      choice(w),
      w.power,
      w.range,
      w.key === 'proloco' ? '∞' : w.capacity,
      w.cycle,
      w.duration[0],
      w.grams,
      w.ingredients,
      ...maniere[w.key].slice(5, 7),
      ...TRIANGOLI[indice.get(w.number)],
    ]);
  const s = rows
    .map((r) =>
      r
        .map(
          (v) =>
            '"' +
            (typeof v === 'number' ? String(v).replace('.', ',') : String(v)).replaceAll('"', '""') +
            '"',
        )
        .join(';'),
    )
    .join('\r\n');
  const link = el('a', '');
  link.download = 'DISPENSA-Luco.csv';
  link.href = URL.createObjectURL(new Blob(['\ufeff' + s], { type: 'text/csv;charset=utf-8' }));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}
get('csv').onclick = exportCSV;
const smallScreen = matchMedia('(max-width:620px)');
function prompt() {
  query.placeholder = smallScreen.matches ? 'Cerca…' : 'Cerca nome, autore, ingrediente…';
}
prompt();
smallScreen.addEventListener('change', prompt);
search();
try {
  setup();
} catch {
  off();
}
open(current);
document.fonts.ready.then(() => {
  if (g) open(current, true);
});
