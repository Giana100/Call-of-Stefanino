import * as T from 'three';
import { RAGGIO, quota, passaggio, BORDI } from './Contorni.js';
import { ROOM_EDGE, PIPE_EDGE } from '../sistemi/Rete.js';
import { traiettoria } from './Scavalco.js';
// Solo al comando di verifica. Si disegna l'identico ingombro metrico
// consultato dalla simulazione, senza triangolare nuovamente il paese.
const C = {
  solido: 0xff5249,
  mobile: 0xffba34,
  passo: 0x5dffaf,
  volta: 0x36dbff,
  riva: 0xff55ed,
  asse: 0xfffbb8,
};
const palette = new Map(Object.values(C).map((i) => [i, new T.Color(i).toArray()]));
const { hypot, abs, PI, sin, cos, floor } = Math;
function disegno() {
  const xyz = [],
    rgb = [];
  function linea(a, b, c) {
    const t = palette.get(c);
    xyz.push(...a, ...b);
    rgb.push(...t, ...t);
  }
  function scatola(o, col) {
    const pt = (u, v, h) => {
      const x = o.x + o.m * u + o.n * v,
        z = o.z - o.n * u + o.m * v;
      return [x, quota(o, x, z) - o.h + h, z];
    };
    const a = o.hw,
      b = o.hd;
    for (const i of [-1, 1]) {
      for (const y of [0.016, o.h]) {
        linea(pt(-a, i * b, y), pt(a, i * b, y), col);
        linea(pt(i * a, -b, y), pt(i * a, b, y), col);
      }
      for (const j of [-1, 1]) linea(pt(i * a, j * b, 0), pt(i * a, j * b, o.h), col);
    }
  }
  function foglio(x, y, z, n, m, hw, hd, k) {
    scatola({ x, y: y - 0.015, z, n: -m, m: n, hw: hd, hd: hw, h: 0.026, pendenza: k }, C.passo);
  }
  function aggiungi(root) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    const mat = new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      fog: false,
    });
    const a = new T.LineSegments(g, mat);
    a.name = 'Verifica ingombri';
    a.renderOrder = 1102;
    root.add(a);
    return a;
  }
  return { linea, scatola, foglio, aggiungi };
}
function perimetro(d, alt, x, z, r) {
  const { ovest, est, nord, sud } = BORDI;
  for (const [a, b, axis] of [
    [ovest, x, 0],
    [est, x, 0],
    [nord, z, 1],
    [sud, z, 1],
  ]) {
    if (abs(a - b) > r) continue;
    const min = axis ? ovest : nord,
      max = axis ? est : sud;
    const pt = (t, y) => (axis ? [t, alt(t, a) + y, a] : [a, alt(a, t) + y, t]);
    for (let i = Math.max(min, floor((axis ? x : z) - r)); i < Math.min(max, (axis ? x : z) + r); i++) {
      for (const h of [0.01, 2.76]) d.linea(pt(i, h), pt(i + 1, h), C.riva);
      if (i % 4 === 0) d.linea(pt(i, 0), pt(i, 2.76), C.riva);
    }
  }
}
function fissi(d, e, x, z, r, c) {
  let n = 0;
  for (const o of e.contorni.vicini(x, z, r)) {
    if (passaggio(o.x, o.z) === false || c?.fisica?.escluso(o, o.x, o.z)) continue;
    d.scatola(o, o.h <= 0.3 ? C.passo : C.solido);
    n++;
  }
  perimetro(d, e.alt, x, z, r);
  return n;
}
export function pianta(group, e, x, z) {
  const d = disegno();
  fissi(d, e, x, z, 64);
  d.aggiungi(group);
}
function falde(d, roofs, x, z, r) {
  const seen = new Set();
  for (let i = floor((x - r) / 10); i <= floor((x + r) / 10); i++)
    for (let j = floor((z - r) / 10); j <= floor((z + r) / 10); j++) {
      const rows = roofs.grid.get(i * 4096 + j);
      if (!rows) continue;
      for (const f of rows) {
        if (seen.has(f)) continue;
        seen.add(f);
        const det = f.ax * f.bz - f.bx * f.az;
        const p = (a, b) => [f.x + a / det, f.y + 0.02 + (a * f.sx + b * f.sz) / det, f.z + b / det],
          a = p(0, 0),
          b = p(f.bz, -f.bx),
          c = p(-f.az, f.ax);
        d.linea(a, b, C.passo);
        d.linea(b, c, C.passo);
        d.linea(c, a, C.passo);
      }
    }
  for (const t of roofs.decks)
    if (hypot(t.x - x, t.z - z) < r + t.rad) d.foglio(t.x, t.y, t.z, t.n, t.m, t.hw, t.hl, t.rise);
}
function rete(d, u, x, z, layer) {
  for (const a of u.portals) {
    if (hypot(x - a.x, z - a.z) > 23) continue;
    for (let i = 0; i < 24; i++) {
      const pt = (t) => [a.x + cos((t * PI) / 12) * 0.57, a.top + 0.035, a.z + sin((t * PI) / 12) * 0.57];
      d.linea(pt(i), pt(i + 1), a.open ? C.volta : C.mobile);
    }
  }
  if (layer >= 0) return;
  for (const a of u.rooms)
    if (hypot(x - a.x, z - a.z) < 38)
      d.scatola({ ...a, m: 1, n: 0, hw: ROOM_EDGE, hd: ROOM_EDGE, h: 3.37 }, C.volta);
  for (const a of u.segments) {
    if (hypot(x - a.x, z - a.z) > 34 + a.len / 2) continue;
    const y = u.height(a, 0),
      h = u.height(a, a.len);
    d.scatola(
      {
        x: a.x,
        y: (h + y) / 2,
        z: a.z,
        n: -a.m,
        m: a.n,
        hw: a.len / 2,
        hd: PIPE_EDGE,
        pendenza: (h - y) / a.len,
        h: 2.04,
      },
      C.volta,
    );
    for (const i of [-1, 1])
      for (let j = -8; j < 8; j++) {
        const pt = (t) => [
          a.x + (a.n * a.len * i) / 2 + sin((t * PI) / 16) * a.m * PIPE_EDGE,
          (i < 0 ? y : h) + 2.04 + 1.18 * cos((t * PI) / 16),
          a.z + (a.m * a.len * i) / 2 - sin((t * PI) / 16) * a.n * PIPE_EDGE,
        ];
        d.linea(pt(j), pt(j + 1), C.volta);
      }
  }
}
export function rilievo(e) {
  let mesh,
    on = false,
    next = 0;
  const lab = document.createElement('output');
  lab.hidden = true;
  lab.id = 'contorni';
  Object.assign(lab.style, {
    position: 'fixed',
    top: '13%',
    left: '2%',
    pointerEvents: 'none',
    padding: '9px 12px',
    font: 'bold 12px/1.58 monospace',
    letterSpacing: '.04em',
    whiteSpace: 'pre',
    color: '#ffe9ad',
    background: '#101817db',
    borderLeft: '2px solid #ff674b',
    zIndex: 27,
  });
  document.body.append(lab);
  function libera() {
    if (mesh) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh = null;
    }
  }
  function toggle(v = !on) {
    on = v;
    lab.hidden = !on;
    next = 0;
    if (!v) libera();
  }
  function tick(c, s, dt) {
    if (!on || (next -= dt) > 0) return;
    next = 0.103;
    libera();
    const d = disegno(),
      { x, z } = s;
    let n = 0;
    if (!s.indoor) {
      if (s.layer >= 0) {
        n += fissi(d, e, x, z, 26, c);
        falde(d, c.engine.roofs, x, z, 19);
      }
      rete(d, c.under, x, z, s.layer);
    }
    for (const row of s.indoor ? [c.level.interne] : [c.interactions.solids, c.fisica.ripari])
      for (const o of row) {
        if (
          o.disabled ||
          o.ghost ||
          (!o.solid && !o.step) ||
          o.layer < 0 !== s.layer < 0 ||
          hypot(o.x - x, o.z - z) > 26 + o.radius
        )
          continue;
        d.scatola(o, o.step ? C.passo : C.mobile);
        n++;
      }
    const a = s.traverse || c.traversal.vault(s, sin(s.yaw), -cos(s.yaw));
    if (a?.fascia) {
      let v;
      for (let t = 0; t <= 28; t++) {
        const p = traiettoria(a, t / 28, {}),
          q = [p.x, p.feet + 0.05, p.z];
        if (t) d.linea(v, q, C.asse);
        if (t % 4 === 0) d.linea(q, [p.x, p.feet + p.eye + 0.12, p.z], C.asse);
        v = q;
      }
    }
    mesh = d.aggiungi(e.scene);
    lab.textContent = [
      'F4   /   ' + n + ' SAGOME   ·   r ' + (100 * RAGGIO).toFixed(1) + ' cm',
      'ROSSO fisse   GIALLO mobili',
      'VERDE piani   AZZURRO condotti',
      x.toFixed(2) + '  ' + s.feet.toFixed(2) + '  ' + z.toFixed(2) + ' m',
      (a?.entry?.name || c.fisica.collisione?.kind || 'Passo') +
        '  ·  ' +
        hypot(s.vx, s.vz).toFixed(2) +
        ' m/s',
    ].join('\n');
  }
  return { toggle, tick };
}
