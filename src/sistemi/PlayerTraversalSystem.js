import * as T from 'three';
import { pinza, configPasso, cornice, calata, project } from '../moto/Passaggi.js';
import { V, distance2 } from './Scena.js';
const { sin, cos, hypot, abs, max, min } = Math;
// Il piano corrente segue i triangoli delle falde, le pedane e la rete dei condotti.
// Lasciando un bordo cambia il piano d'appoggio, mai la quota dei piedi.
import { Capsula, MOVIMENTO } from '../fisica/Capsula.js';
import { scavalco } from '../fisica/Scavalco.js';
import { varco } from '../brigata/Varchi.js';
export class PlayerTraversalSystem {
  constructor(c) {
    this.c = c;
    if (c.engine.contorni) this.fisica = c.fisica = new Capsula(c);
    this.ladders = c.ladders;
    this.roofs = c.engine.roofs;
    this.under = c.under;
    this.point = V();
    this.side = V(1, 0, 0);
    this.plants = pinza();
    this.hands = { left: V(), right: V() };
    this.gradient = { x: 0, z: 0 };
    this.ray = new T.Ray(V(), V(0, 1, 0));
  }
  cancel(s) {
    this.ladders.cancel(s);
  }
  climb(s, key, dt) {
    return this.ladders.step(s, key, dt);
  }
  detach(s, jump) {
    return this.ladders.detach(s, jump);
  }
  ground(x, z) {
    const h = this.c.level.alt(x, z);
    return max(
      h,
      this.c.notte?.dentro(x, z)?.y ?? -Infinity,
      this.c.interactions?.floor(x, z) ?? -Infinity,
    );
  }
  blocked(s, x, z) {
    const c = this.c;
    if (this.fisica) return !this.fisica.libero(s, x, z, s.feet + MOVIMENTO.gradino, 1.51);
    if (s.indoor) return c.level.blocked(x, z);
    if (c.interactions?.blocked(x, z, s.layer, s.feet)) return true;
    if (s.layer === -1) return this.under.blocked(x, z);
    if (x < -996 || x > 996 || z < -846 || z > 946) return true;
    if (s.layer > 0 || !s.onGround) {
      const y = this.roofs.roof(x, z);
      if (Number.isFinite(y)) {
        if (y <= s.feet + 0.36) return false;
        if (y > s.feet + 0.36 && s.layer > 0) return true;
      }
      if (s.layer > 0 && s.feet > c.level.alt(x, z) + 1.4) return false;
    }
    return !varco(c.game?.piazza, x, z) && c.level.blocked(x, z);
  }
  floor(s, x, z) {
    const step = s.onGround ? MOVIMENTO.gradino : 0.04;
    const sotto = (base) => (this.fisica ? this.fisica.sotto(s, x, z, s.feet, step, base) : base);
    if (s.indoor) return sotto(this.c.level.alt(x, z));
    if (s.layer === -1) {
      const value = this.under.floor(x, z);
      return Number.isFinite(value) ? sotto(value) : s.groundY;
    }
    const h = this.fisica ? sotto(this.c.level.alt(x, z)) : this.ground(x, z);
    if (s.layer > 0 || (!s.onGround && s.feet > h + 0.52)) {
      const g = this.gradient;
      const y = this.roofs.roof(x, z, g);
      if (y <= s.feet + 0.37 && y > h + 0.46) {
        s.layer = 1;
        if (s.onGround) {
          const pitch = hypot(g.x, g.z);
          s.vx -= g.x * min(0.122, 0.038 * pitch);
          s.vz -= g.z * min(0.122, 0.038 * pitch);
        }
        s.appoggio = null;
        return y + 0.035;
      }
    }
    return h;
  }
  surface(p) {
    const h = this.c.level.alt(p.x, p.z);
    if (p.y < h - 0.63) {
      const y = this.under.floor(p.x, p.z);
      if (Number.isFinite(y)) return y;
    }
    const y = this.roofs.roof(p.x, p.z);
    return y <= p.y + 0.42 ? max(h, y) : h;
  }
  ceiling(s) {
    if (this.fisica && s.vertical > 0) {
      const h = this.fisica.tetto(s, s.x, s.z, s.feet, s.feet + s.eye + 0.14);
      if (h < s.feet + s.eye + 0.14) {
        s.feet = h - s.eye - 0.14;
        s.vertical = 0;
      }
    }
    if (!s.layer && s.vertical > 0) {
      const h = this.c.props?.ceiling(s);
      if (h && s.feet + s.eye + 0.14 > h && s.feet < h - 0.41) {
        s.feet = h - s.eye - 0.14;
        s.vertical = 0;
      }
    }
    if (s.layer < 0 && s.vertical > 0) {
      const region = this.under.sector(s.x, s.z);
      if (!region) return;
      const dx = region.room ? 0 : (s.x - region.ax) * region.m - (s.z - region.az) * region.n;
      const ceiling =
        s.groundY + (region?.room ? 3.37 : 2.04 + 1.18 * Math.sqrt(max(0, 1 - (dx / 1.85) ** 2)));
      if (s.feet + s.eye + 0.16 > ceiling) {
        s.feet = ceiling - s.eye - 0.16;
        s.vertical = 0;
      }
    }
  }
  land(s, end) {
    if (end) {
      s.feet = s.groundY = end.y ?? this.ground(s.x, s.z);
      if (this.fisica) s.appoggio = null;
      s.layer = end.layer ?? s.layer;
    }
    if (s.layer < 0 || s.indoor) return;
    const y = this.roofs.roof(s.x, s.z);
    if (Number.isFinite(y) && abs(s.feet - y) < 0.41) {
      s.layer = 1;
      return;
    }
    if (this.fisica) {
      // Dopo una caduta il contatto ha già proiettato la capsula fuori
      // dalla gronda. Evita di riportarla a terra attraverso un altro solido.
      s.layer = 0;
      return;
    }
    if (s.layer === 1 && this.c.level.blocked(s.x, s.z)) {
      // Una gronda può sporgere meno del margine conservativo della griglia da 50 cm.
      const angle = Math.atan2(s.vx, s.vz);
      for (let d = 0.15; d < 2.6; d += 0.15)
        for (let j = 0; j < 20; j++) {
          const x = s.x + d * sin(angle + j * 2.4),
            z = s.z + d * cos(angle + j * 2.4);
          if (this.c.level.blocked(x, z) || this.c.interactions?.blocked(x, z, 0, s.feet)) continue;
          s.x = x;
          s.z = z;
          s.groundY = this.ground(x, z);
          s.layer = 0;
          return;
        }
    }
    s.layer = 0;
  }
  vault(s, x, z) {
    if (this.fisica) {
      const e = scavalco(this.fisica, s, x, z, 0.16 * (this.c.run?.lv?.jump || 0));
      return e && configPasso(s, e, x, z);
    }
    const item = this.c.interactions?.vault(s, x, z);
    if (item || item === false) return configPasso(s, item, x, z);
    if (s.indoor || s.layer !== 0 || !s.onGround) return;
    const p = this.c.level.vault(s.x, s.z, x, z);
    if (p && !this.blocked(s, p.x, p.z)) return configPasso(s, p, x, z);
  }
  pose(s, cam) {
    if (s.climbing) this.ladders.pose(s, cam);
    else if (s.traverse?.entry) {
      s.rungs = cornice(this.plants, s.traverse);
      s.grips = calata(this.hands, s.rungs, cam);
    } else s.grips = s.rungs = null;
    const a = s.action;
    if (!a?.world) return;
    cam.updateMatrixWorld();
    if (a.kind === 'lid') {
      project(a.left, this.point.copy(a.world).addScaledVector(this.side, -a.span), cam, 126, 547);
      project(a.right, this.point.copy(a.world).addScaledVector(this.side, a.span), cam, 126, 547);
      a.target = a.left;
      return;
    }
    const z = Math.tan((27 * Math.PI) / 180) / Math.tan((cam.fov * Math.PI) / 360);
    const p = this.point.copy(a.world).applyMatrix4(cam.matrixWorldInverse).multiplyScalar(1000);
    p.x *= z;
    p.y *= z;
    if (p.z > -10) {
      a.target = null;
      return;
    }
    p.clampLength(160, 572);
    a.target = p;
  }
  raycast(ray, reach) {
    const well = this.under.vis.hole.value;
    let hit = this.c.notte?.attiva ? this.c.notte.raggio(ray, reach) : this.c.level.hit(ray, reach);
    if (
      hit &&
      well.z > 0 &&
      (hit.point.x - well.x) ** 2 + (hit.point.z - well.y) ** 2 < well.z ** 2 &&
      abs(hit.point.y - this.c.level.alt(hit.point.x, hit.point.z)) < 0.42
    )
      hit = null;
    const under = this.under.vis.hit(ray, hit?.distance ?? reach);
    return under || hit;
  }
}
