import { mete } from '../quartieri/Mete.js';
import geo from '../geo.json' with { type: 'json' };
import streets from './vie.json' with { type: 'json' };
import { distance2 } from './Scena.js';
const $ = (id) => document.getElementById(id);
const { PI, min, max, round, sqrt, ceil, floor, hypot, atan2, abs } = Math;
const ink = '#101d20',
  ivory = '#f6efda',
  water = '#70dfdf',
  orange = '#ffbd48',
  sky = '#9bbbff';
const legend = [
  [
    ['▲', orange, 'La tua posizione'],
    ['H', sky, 'Scala o impalcatura'],
    ['◎', water, 'Tombino'],
    ['V', ivory, 'Bottega'],
    ['1–5', '#99e2b0', 'Laboratori artigiani'],
    ['◇', '#eba6ff', 'Punto di servizio'],
  ],
  [
    ['▲', orange, 'La tua posizione'],
    ['◎', water, 'Uscita in strada'],
    ['■', ivory, 'Locale tecnico'],
    ['━', '#5fb5ff', 'Tratto allagato'],
  ],
];
function line(ctx, a, b, color, w = 2) {
  ctx.beginPath();
  ctx.moveTo(...a);
  ctx.lineTo(...b);
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke();
}
function circle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * PI);
  ctx.fillStyle = color;
  ctx.fill();
}
function clamp(n, a, b) {
  return max(a, min(n, b));
}
export class Atlante {
  constructor(c) {
    this.c = c;
    const artigiani = $('meteArtigiani');
    const gruppo = (attivo) => {
      $('metePaese').setAttribute('aria-pressed', String(!attivo));
      $('meteBotteghe').setAttribute('aria-pressed', String(attivo));
      artigiani.hidden = !attivo;
      $('meteBase').hidden = attivo;
    };
    $('metePaese').onclick = () => gruppo(false);
    $('meteBotteghe').onclick = () => gruppo(true);
    artigiani.replaceChildren(
      ...Object.entries(mete).map(([k, a]) => {
        const b = document.createElement('button');
        b.dataset.meta = k;
        b.dataset.n = a.zona;
        b.title = a.mestiere;
        const voce = document.createElement('span');
        voce.textContent = a.name;
        const via = document.createElement('em');
        via.textContent = a.mestiere;
        voce.append(via);
        b.append(voce, document.createElement('small'));
        return b;
      }),
    );
    const cv = (this.cv = $('atlas'));
    this.ctx = cv.getContext('2d');
    this.r = 1.5;
    this.under = false;
    // Mantiene il punto sotto le dita durante lo zoom. Quando si
    // solleva un dito il trascinamento prosegue dalla posizione corrente.
    const contatti = new Map();
    const estremi = () => {
      const [a, b = a] = contatti.values();
      if (!a) return null;
      const r = cv.getBoundingClientRect();
      return {
        x: (a.x + b.x) * 0.5 - r.left,
        y: (a.y + b.y) * 0.5 - r.top,
        d: hypot(a.x - b.x, a.y - b.y),
      };
    };
    cv.onpointerdown = (e) => {
      contatti.set(e.pointerId, { x: e.clientX, y: e.clientY });
      cv.setPointerCapture(e.pointerId);
    };
    cv.onpointermove = (e) => {
      if (!contatti.has(e.pointerId)) return;
      const a = estremi();
      contatti.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const b = estremi();
      this.x -= (b.x - a.x) / this.r;
      this.z -= (b.y - a.y) / this.r;
      if (a.d > 12 && b.d > 12) this.zoom(b.d / a.d, b.x, b.y);
      else this.draw();
    };
    cv.onlostpointercapture = cv.onpointercancel = cv.onpointerup = (e) => contatti.delete(e.pointerId);
    cv.onwheel = (e) => {
      e.preventDefault();
      this.zoom(Math.exp(clamp(-e.deltaY * 0.0022, -0.51, 0.51)), e.offsetX, e.offsetY);
    };
    $('surface').onclick = () => this.layer(false);
    $('dive').onclick = () => this.layer(true);
    $('atlasPlus').onclick = () => this.zoom(1.53);
    $('atlasMinus').onclick = () => this.zoom(0.65);
    $('atlasSelf').onclick = () => this.open();
    window.addEventListener('resize', () => {
      if (!$('mapBox').hidden) this.draw();
    });
  }
  zoom(step, x = this.w / 2, y = this.h / 2) {
    const r = this.r;
    this.r = clamp(this.r * step, 0.293, 9);
    this.x += (x - this.w / 2) * (1 / r - 1 / this.r);
    this.z += (y - this.h / 2) * (1 / r - 1 / this.r);
    this.draw();
  }
  goto(id) {
    const a = this.places[id];
    this.x = a.x;
    this.z = a.z;
    this.r = 2.9;
    this.layer(false);
  }
  open() {
    const s = this.c.player.s,
      [val, jim, edi] = this.c.stores.stores,
      [x, z] = this.c.level.rangePoint;
    this.places = { val, jim, edi, ...mete, range: { x, z, name: 'Bersagli' } };
    this.x = s.x;
    this.z = s.z;
    this.r = 2.7;
    for (const [k, id] of Object.entries({ val: 'goVal', jim: 'goJim', edi: 'goEdi', range: 'goRan' })) {
      $(id).querySelector('small').textContent = round(sqrt(distance2(s, this.places[k]))) + ' m';
    }
    for (const b of $('meteArtigiani').children) {
      b.querySelector('small').textContent = round(sqrt(distance2(s, mete[b.dataset.meta]))) + ' m';
    }
    this.layer(s.layer < 0);
  }
  layer(under) {
    this.under = under;
    if (under) {
      this.x = -42;
      this.z = 0;
      this.r = min(this.cv.clientWidth / 335, this.cv.clientHeight / 313);
    }
    $('surface').classList.toggle('active', !under);
    $('dive').classList.toggle('active', under);
    $('legend').innerHTML = legend[+under]
      .map(
        ([sign, color, label]) =>
          '<span><b style="color:' + color + '">' + sign + '</b>' + label + '</span>',
      )
      .join('');
    this.draw();
  }
  underground(ctx, r, s, yaw) {
    const c = this.c;
    ctx.save();
    ctx.rotate(-yaw);
    ctx.scale(r, r);
    ctx.translate(-s.x, -s.z);
    ctx.lineCap = 'round';
    for (const a of c.under.segments) {
      if ([a.a, a.b].some((p) => p.kind === 'segreto' && !c.under.visited.has(p.id))) continue;
      line(ctx, [a.a.x, a.a.z], [a.b.x, a.b.z], a.wet ? '#509ada' : '#849898', max(3.55, 3 / r));
    }
    ctx.restore();
  }
  draw() {
    const { c, cv, ctx: a, r } = this;
    const w = (this.w = cv.clientWidth),
      h = (this.h = cv.clientHeight),
      s = c.player.s;
    if (!w || !h) return;
    cv.width = round(w * 2);
    cv.height = round(h * 2);
    a.scale(2, 2);
    this.x = clamp(this.x, -1000, 1000);
    this.z = clamp(this.z, -850, 950);
    const x = this.x,
      z = this.z;
    const X = (v) => (v - x) * r + w * 0.5,
      Z = (v) => (v - z) * r + h * 0.5;
    a.fillStyle = ink;
    a.fillRect(0, 0, w, h);
    const map = $('mapImg');
    if (map.naturalWidth) {
      a.globalAlpha = this.under ? 0.106 : 0.44;
      a.drawImage(map, X(-1000), Z(-850), 2000 * r, 1800 * r);
      a.globalAlpha = 1;
    }
    a.save();
    a.translate(w / 2, h / 2);
    if (this.under) this.underground(a, r, this, 0);
    else {
      a.scale(r, r);
      a.translate(-x, -z);
      a.lineJoin = a.lineCap = 'round';
      for (const [, type, , p] of streets) {
        a.beginPath();
        for (const v of p) a.lineTo(...v);
        a.lineWidth = max([6.6, 5.2, 4.7, 3.4, 2.7, 1.56, 1.32][type], 1.4 / r);
        a.strokeStyle = type > 3 ? '#b6c1ac60' : '#d2c5aa8a';
        a.stroke();
      }
      for (const b of geo.buildings) {
        if (abs(b.p[0][0] - x) > (w * 0.5) / r + 80 || abs(b.p[0][1] - z) > (h * 0.5) / r + 80) continue;
        a.beginPath();
        for (const v of b.p) a.lineTo(...v);
        a.fillStyle = '#233335';
        a.fill();
        a.lineWidth = 0.7 / r;
        a.strokeStyle = '#c7d0c28c';
        a.stroke();
      }
      if (r > 3)
        for (const b of geo.walls) {
          a.beginPath();
          for (const v of b.p) a.lineTo(...v);
          a.lineWidth = 1.2 / r;
          a.strokeStyle = '#acaa95';
          a.stroke();
        }
    }
    a.restore();
    const step = r < 0.61 ? 250 : r < 1.87 ? 100 : r < 4 ? 50 : 25;
    for (let i = ceil((x - (w * 0.5) / r) / step) * step; X(i) < w; i += step)
      line(a, [X(i), 0], [X(i), h], '#e6f6e614', 1);
    for (let j = ceil((z - (h * 0.5) / r) / step) * step; Z(j) < h; j += step)
      line(a, [0, Z(j)], [w, Z(j)], '#e6f6e614', 1);
    const text = (u, v, t, col = ivory, size = 12) => {
      a.font = 'bold ' + size + 'px barlow, sans-serif';
      a.textAlign = 'center';
      a.lineJoin = 'round';
      a.lineWidth = 3;
      a.strokeStyle = ink;
      a.strokeText(t, u, v);
      a.fillStyle = col;
      a.fillText(t, u, v);
    };
    const marker = (o, t, col = ivory) => {
      const u = X(o.x),
        v = Z(o.z);
      circle(a, u, v, 10.6, ink);
      circle(a, u, v, 9, col);
      circle(a, u, v, 7.5, ink);
      text(u, v + 4.5, t, col, 13);
    };
    if (!this.under) {
      if (r > 1.35) {
        const labels = [];
        for (const [, type, n, p] of streets) {
          if (!n || type >= 4) continue;
          let length = 0;
          for (let j = 1; j < p.length; j++) {
            const ax = X(p[j - 1][0]),
              az = Z(p[j - 1][1]),
              bx = X(p[j][0]),
              bz = Z(p[j][1]);
            const d = hypot(ax - bx, az - bz);
            if (d < 1) continue;
            length += d;
            if (length < 100) continue;
            let ang = atan2(bz - az, bx - ax);
            if (abs(ang) > PI / 2) ang += PI;
            const u = clamp((ax + bx) / 2, 70, w - 70),
              v = clamp((az + bz) / 2, 28, h - 28);
            const f = clamp(((u - ax) * (bx - ax) + (v - az) * (bz - az)) / (d * d), 0.02, 0.98);
            const dx = ax + (bx - ax) * f,
              dz = az + (bz - az) * f;
            if (
              dx < 36 ||
              dx > w - 36 ||
              dz < 18 ||
              dz > h - 18 ||
              labels.some((q) => hypot(q[0] - dx, q[1] - dz) < (q[2] === n ? 336 : 124))
            )
              continue;
            labels.push([dx, dz, n]);
            length = -253;
            a.save();
            a.translate(dx, dz);
            a.rotate(ang);
            text(0, 3, n, '#d9d7c3', 11);
            a.restore();
          }
        }
      }
      for (const q of c.ladders.outdoor) {
        const u = X(q.x),
          v = Z(q.z);
        if (r < 1.16) {
          circle(a, u, v, 2.1, sky);
          continue;
        }
        a.fillStyle = ink;
        a.fillRect(u - 5, v - 6, 10, 12);
        a.fillStyle = sky;
        for (const i of [-1, 1]) a.fillRect(u - 1 + i * 2.6, v - 4.5, 2, 9);
        for (const i of [-1, 1]) a.fillRect(u - 2, v - 1 + i * 1.9, 4, 2);
      }
      for (const q of c.props?.places || [])
        if (r > 1.16) {
          text(X(q.x), Z(q.z) + 5, '◇', '#eba6ff', 18);
          if (r > 3) text(X(q.x), Z(q.z) - 12, q.name, '#eecffa', 10);
        }
      for (const q of c.props?.market || []) if (!q.disabled && !q.picked) marker(q, 'M', '#ffb75d');
      for (const q of Object.values(this.places)) {
        const col = q.mestiere ? '#99e2b0' : q.spec?.color || ivory;
        marker(q, q.mestiere ? String(q.zona) : q.spec ? q.id[0].toUpperCase() : '×', col);
        if (r > 1.13) text(X(q.x), Z(q.z) - 15, q.name, col, 13);
      }
    } else {
      for (const q of c.under.rooms) {
        if (q.lid || (q.kind === 'segreto' && !c.under.visited.has(q.id))) continue;
        a.fillStyle = ivory;
        const d = max(r * 6, 7);
        a.fillRect(X(q.x) - d * 0.5, Z(q.z) - d * 0.5, d, d);
        if (r > 1.38)
          text(
            X(q.x),
            Z(q.z) + (q.name === 'Botti vecchie' ? d * 0.5 + 15 : -d * 0.5 - 5),
            q.name,
            ivory,
            11,
          );
      }
    }
    for (const q of c.under.portals) {
      const u = X(q.x),
        v = Z(q.z);
      circle(a, u, v, 8, ink);
      circle(a, u, v, 6, water);
      circle(a, u, v, 4, ink);
      circle(a, u, v, 2, water);
      if (this.under || r >= 4.5) text(u, v + (q.name === 'Jimmy' ? -12 : 20), q.name, water);
    }
    a.save();
    a.translate(X(s.x), Z(s.z));
    a.rotate(s.yaw);
    a.beginPath();
    for (const p of [
      [0, -13],
      [10, 11],
      [0, 7],
      [-10, 11],
    ])
      a.lineTo(...p);
    a.closePath();
    a.strokeStyle = ink;
    a.lineWidth = 4;
    a.stroke();
    a.fillStyle = orange;
    a.fill();
    a.restore();
    const width = step * r;
    a.fillStyle = ink + 'd9';
    a.fillRect(w - width - 28, h - 45, width + 20, 35);
    text(w - 18 - width / 2, h - 26, step + ' m', ivory, 11);
    line(a, [w - width - 18, h - 19], [w - 18, h - 19], ivory, 2);
    text(w - 26, 25, 'N', ivory, 13);
    a.fillStyle = ivory;
    a.beginPath();
    a.moveTo(w - 26, 31);
    a.lineTo(w - 31, 47);
    a.lineTo(w - 26, 43);
    a.lineTo(w - 21, 47);
    a.fill();
  }
}
