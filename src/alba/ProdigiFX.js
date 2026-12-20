import * as T from 'three';
import { raggioForma } from './Prodigi.js';
import { Batch } from '../sistemi/Scena.js';
const { sin, cos, atan2, hypot, random, PI, min, max } = Math;
const giro = 2 * PI;

export class ProdigiFX {
  constructor(c) {
    this.c = c;
    this.ora = this.refresh = this.prossima = 0;
    this.p = new T.Vector3();
    this.q = new T.Vector3();
    this.v = new T.Vector3();
    this.cicatrici = new Batch(
      c.root,
      new T.RingGeometry(0.24, 1, 10).rotateX(-PI / 2),
      144,
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.54,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
      }),
      true,
    );
    this.tracce = [];
    this.vortici = [];
    this.senso = document.createElement('div');
    this.senso.id = 'pericolo';
    this.senso.setAttribute('aria-hidden', 'true');
    this.senso.style.cssText = 'position:absolute;left:50%;top:50%;pointer-events:none;z-index:3';
    this.aghi = Array.from({ length: 12 }, (_, i) => {
      const el = document.createElement('i');
      el.style.cssText =
        'position:absolute;display:block;left:-16px;top:-7px;width:32px;height:14px;background:#ff7746;clip-path:polygon(0% 100%,50% 0%,100% 100%,50% 54%);transform:rotate(' +
        i * 30 +
        'deg) translateY(-16vmin);opacity:0;transition:opacity 100ms';
      this.senso.append(el);
      return el;
    });
    document.getElementById('hud')?.append(this.senso);
    this.segnali = new Float32Array(12);
    this.reset();
  }
  reset() {
    this.tracce.length = this.vortici.length = 0;
    this.senso.hidden = true;
    this.cicatrici.flush();
    this.refresh = this.prossima = this.ora = 0;
  }
  tratto(a, b, color, r, vita) {
    const v = this.v.subVectors(b, a),
      d = v.length();
    const o = this.c.fx.piece(a, color, 0, r, vita, 'raggio', 0);
    o.p.lerp(b, 0.5);
    o.v.setScalar(0);
    o.yaw = atan2(v.x, v.z);
    o.pitch = -atan2(v.y, hypot(v.x, v.z));
    o.span = d * 0.55;
  }
  mostra(d) {
    const { x, y, z, tipo } = d,
      c = this.c;
    if (hypot(x - c.player.s.x, y - c.player.s.feet, z - c.player.s.z) > 54) return;
    if (tipo === 'lava') {
      if (this.tracce.length >= 144) this.tracce.shift();
      this.tracce.push({ ...d, al: this.ora + d.life });
      return;
    }
    if (tipo === 'tornado') {
      this.vortici.push({ ...d, al: this.ora + 2 });
      return;
    }
    const p = this.p.set(x, y + 0.16, z),
      colore = tipo === 'zeus' ? 0x80edff : tipo === 'diluvio' ? 0x558aff : 0xffd472;
    if (tipo === 'zeus') {
      for (let j = 1; j < 12; j++) {
        const q = this.q.set(x + (random() - 0.5) * 0.91, y + j * 1.22, z + (random() - 0.5) * 0.91);
        this.tratto(p, q, colore, 0.085, 0.39);
        this.tratto(p, q, 0xffffff, 0.031, 0.3);
        p.copy(q);
      }
      if (!this.colpo || this.ora > this.colpo) {
        this.colpo = this.ora + 0.56;
        c.foley?.chord(0.36, [0.5, 0.678, 1]);
      }
    }
    p.set(x, y + 0.16, z);
    c.fx.ring(p, tipo === 'diluvio' ? 20 : 2.25, colore, 0.85);
    for (let i = 0; i < 10; i++) c.fx.piece(p, colore, 1.74, 0.066, 0.8, 'glow', 2);
  }
  tick(dt, s) {
    const c = this.c,
      r = c.run,
      l = r.lv;
    this.ora += dt;
    if ((this.refresh -= dt) <= 0) {
      this.refresh = 0.09;
      const grado = Math.max(l.senso, r.timers.segnale ? 4 : 0);
      this.senso.hidden = !grado;
      if (grado) {
        const f = this.segnali;
        f.fill(0);
        for (const a of c.game.zombies.actors) {
          if (a.dead || a.layer !== s.layer) continue;
          const d = hypot(a.x - s.x, a.z - s.z);
          if (d > 6 * grado) continue;
          const j = Math.round(((atan2(a.x - s.x, s.z - a.z) - s.yaw) * 12) / giro);
          const i = ((j % 12) + 12) % 12;
          f[i] = max(f[i], 1 - (0.72 * d) / (6 * grado));
        }
        this.aghi.forEach((el, i) => {
          el.style.opacity = f[i].toFixed(2);
        });
      }
    }
    const low = c.opt.quality === 0 || c.opt.mobileLow;
    const scintille = this.ora > this.prossima;
    if (scintille) this.prossima = this.ora + (low ? 0.15 : 0.085);
    const p = this.p;
    if (l.gorgonzola && scintille) {
      const radius = raggioForma(r);
      if (this.anello == null || this.anello < this.ora) {
        this.anello = this.ora + 1.07;
        c.fx.ring(p.set(s.x, s.feet + 0.07, s.z), radius, 0x80af37, 1.83);
      }
      for (let i = 0; i < (low ? 3 : 7); i++) {
        const a = this.ora * 1.67 + (giro * i) / (low ? 3 : 7),
          d = radius * (0.67 + 0.2 * sin(a * 4 + this.ora));
        p.set(s.x + d * cos(a), s.feet + 0.16, s.z + d * sin(a));
        const o = c.fx.piece(
          p,
          i % 2 ? 0x83b635 : 0xbbde52,
          0.35,
          i % 2 ? 0.32 : 0.029,
          0.95,
          i % 2 ? 'dust' : 'glow',
          -0.37,
        );
        o.v.set(-sin(a), 0.53 + random() * 0.75, cos(a));
      }
    }
    for (let i = this.tracce.length - 1; i >= 0; i--) {
      const o = this.tracce[i],
        t = o.al - this.ora;
      if (t <= 0) {
        this.tracce.splice(i, 1);
        continue;
      }
      if (o.layer !== s.layer || hypot(o.x - s.x, o.z - s.z) > 29) continue;
      const size = min(1, t * 2) * (0.84 + 0.11 * sin(this.ora * 14 + i));
      this.cicatrici.at(o.x, o.y + 0.056, o.z, i, size, 1, size, 0, 0, i % 3 ? 0xdd4810 : 0xf0801a);
      if (scintille && random() < (low ? 0.14 : 0.45))
        c.fx.piece(p.set(o.x, o.y + 0.12, o.z), 0xff7319, 0.43, 0.086, 0.44, 'glow', -1.6);
    }
    this.cicatrici.flush();
    for (let j = this.vortici.length - 1; j >= 0; j--) {
      const v = this.vortici[j];
      if (v.al < this.ora) {
        this.vortici.splice(j, 1);
        continue;
      }
      if (!scintille) continue;
      const centro = !v.id || v.id === s.member ? s : v;
      for (let i = 0; i < (low ? 9 : 22); i++) {
        const t = random(),
          a = this.ora * 5 + i * 2.4,
          d = 1.8 + 4.3 * t;
        p.set(centro.x + d * cos(a), (centro.feet ?? centro.y) + t * 3, centro.z + d * sin(a));
        const o = c.fx.piece(
          p,
          i % 3 ? 0xd0c0a1 : 0xe6eee7,
          0.51,
          i % 3 ? 0.24 : 0.061,
          0.39,
          i % 3 ? 'dust' : 'glow',
          -0.7,
        );
        o.v.set(-sin(a) * 6, 2, cos(a) * 6);
      }
    }
  }
}
