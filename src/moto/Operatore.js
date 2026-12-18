import { MathUtils, Group, Quaternion, Ray } from 'three';
import { V } from './Appoggi.js';
import { warpa } from './Passaggi.js';
import { Locomozione } from './Locomozione.js';
import { PresaIntera } from './PresaIntera.js';
import { EQUIPMENT } from '../sistemi/Dispensa.js';
import { Corpo } from './Corpo.js';
import { Posa, smooth, windowed, angle, ossa } from './Archivio.js';
const { clamp, damp, lerp } = MathUtils;
const { max, cos, sin, PI } = Math;
const pole = V(),
  v = V(),
  w = V(),
  up = V(0, 1),
  q = new Quaternion();

export class Operatore {
  constructor(c) {
    this.c = c;
    this.loco = new Locomozione();
    this.action = new Posa();
    this.guanti = new PresaIntera();
    this.hand = [V(), V()];
    this.fingers = [0.73, 0.65];
    this.correct = (p, s) => {
      const ref = s.action;
      if (!ref) return;
      const lid = ref.kind === 'lid',
        a = p.v,
        t = ref.phase ?? ref.t / ref.duration;
      const active = lid ? ref.lean : windowed(t, 0.04, 0.32, 0.71, 1);
      const clip = ref.clip || (ref.kind === 'pickup' ? 'lu_raccogli' : 'lu_aprire');
      p.interpola(this.action.leggi(clip, t), active * (lid ? 0.376 : 0.46), ossa.busto);
      if (lid) {
        const low = ref.dip || 0;
        a[0].y -= low * 0.567;
        p.ruota(q.setFromAxisAngle(v.set(1, 0, 0), low * 0.95), ossa.busto);
      }
    };
    this.anchor = V();
    this.prop = new Group();
    this.prop.name = 'Attrezzo esterno';
    this.prop.scale.setScalar(0.001);
    const ray = new Ray(V(), V(0, -1)),
      cache = new Map();
    this.alt = (x, z, y, planted) => {
      const s = this.state,
        t = c.traversal;
      if (s.indoor) return c.level.alt(x, z);
      if (s.layer === -1) return t.under.floor(x, z);
      if (s.layer === 1) return t.roofs.roof(x, z) + 0.035;
      const low = t.ground(x, z);
      if (!planted) return low;
      // La scarpa campiona anche i cordoli più sottili della griglia di collisione.
      const k = Math.round(x * 52) * 131072 + Math.round(z * 52);
      let hit = cache.get(k);
      if (hit === undefined) {
        ray.origin.set(x, low + 0.275, z);
        const surface = c.engine.hit(ray, 0.355);
        if (cache.size >= 72) cache.clear();
        hit = surface && Math.abs(surface.normal.y) > 0.62 ? surface.point.y : low;
        cache.set(k, hit);
      }
      return max(hit, low - 0.048);
    };
  }
  start(profile) {
    if (!this.body || this.record !== JSON.stringify(profile)) {
      this.record = JSON.stringify(profile);
      this.body?.dispose();
      this.body = new Corpo(profile, 0.117);
      // Una sola copia degli indici. Il passaggio colore in prima persona
      // finisce dopo busto e gambe. L'ombra e la regia mantengono tutto il corpo.
      const { mesh, fp } = this.body;
      mesh.onBeforeRender = (_r, _s, _cam, g) => {
        if (fp.value && g.userData.soggettiva) g.setDrawRange(0, g.userData.soggettiva);
      };
      mesh.onAfterRender = (_r, _s, _cam, g) => g.setDrawRange(0, Infinity);
      this.c.root.add(this.body.mesh);
      this.body.mesh.add(this.prop);
    }
    this.loco.reset();
    this.previous = null;
    this.pain = 0;
    this.view(false);
  }
  view(external) {
    this.external = external;
    this.prop.visible = external;
    if (this.body) this.body.fp.value = external ? 0 : 1;
  }
  impulse(d) {
    this.loco.impact(clamp(d / 31, 0.27, 1.16), sin(this.loco.exp) > 0 ? 1 : -1);
    this.pain = 1;
  }
  // Il modello è condiviso con l'overlay. Durante la presa esterna viene cambiato
  // il genitore solo per la chiamata di disegno, senza duplicare mesh o materiali.
  attach(vm, s) {
    const obj = vm.kits[s.weapon]?.root;
    if (!obj || !this.external || !this.prop.visible) return;
    this.prop.add(obj);
    this.current = obj;
  }
  detach(vm) {
    if (this.current) {
      vm.rig.add(this.current);
      this.current = null;
    }
  }
  tick(dt, s, vm) {
    if (!this.body) return;
    if (this.previous !== s.teleport) {
      this.loco.reset();
      this.previous = s.teleport;
    }
    this.state = s;
    const body = this.body,
      l = this.loco,
      cam = this.c.engine.cam,
      yaw = PI - s.yaw + (s.rungs?.ladder ? s.rungs.turn * s.rungs.on : 0);
    const offset = -0.164 - 0.025 * s.crouch;
    const base = offset * (1 - s.prone) * (1 - (s.rungs?.on || 0));
    this.anchor.set(s.x + sin(yaw) * base, s.feet, s.z + cos(yaw) * base);
    const p = l.tick(dt, s, { alt: this.alt, offset: base, correct: this.correct }),
      a = p.v;
    if (s.rungs) warpa(p, s.rungs, yaw, l.origin, this.action);
    this.pain = max(0, this.pain - dt * 2.14);
    const ref = s.action;
    const active = ref ? (ref.grasp ?? windowed(ref.t / ref.duration, 0.04, 0.32, 0.71, 1)) : 0;
    // Le coordinate del rig FPS sono in millimetri e seguono un FOV autonomo.
    // Per il corpo e la sua ombra si riportano le due prese al bacino.
    q.setFromAxisAngle(up, -yaw).multiply(cam.quaternion);
    w.copy(cam.position).sub(l.origin).applyAxisAngle(up, -yaw);

    v.copy(vm.rig.position).multiplyScalar(0.001).applyQuaternion(q).add(w);
    this.prop.position.copy(v);
    this.prop.quaternion.multiplyQuaternions(q, vm.rig.quaternion);
    this.prop.visible = !!(this.external && !s.climbing && s.vault < 0.35 && active < 0.41);

    const kit = vm.kits[s.weapon];
    const corpoIntero =
      kit &&
      this.prop.visible &&
      !ref &&
      !s.rungs &&
      !s.inspect &&
      !s.maintenance &&
      this.guanti.applica(
        p,
        this.prop,
        kit,
        EQUIPMENT[s.weapon].key,
        s.reload > 0 ? sin(PI * s.reload) : 0,
      );
    if (!corpoIntero)
      for (let k = 0; k < 2; k++) {
        const g = k ? 1 : -1,
          arm = vm.arms[k];
        const hand = this.hand[k].copy(arm.wrist).multiplyScalar(0.001).applyQuaternion(q).add(w);
        this.fingers[k] = 0.71;
        if (s.rungs) {
          const r = s.rungs;
          v.copy(r.hands[k]).sub(l.origin).applyAxisAngle(up, -yaw);
          v.z -= 0.068;
          if (r.ladder) v.y -= 0.024;
          hand.lerp(v, r.on);
          this.fingers[k] = 0.97 - 0.78 * r.air[k];
        }
        if (ref?.world && (ref.kind === 'lid' || k === (ref.hand ?? 1))) {
          v.copy(ref.world).sub(l.origin).applyAxisAngle(up, -yaw);
          v.z -= 0.069;
          if (ref.kind === 'lid') v.x += g * 0.09;
          hand.lerp(v, active);
          this.fingers[k] = lerp(0.25, 0.81, windowed(ref.t / ref.duration, 0.29, 0.46, 0.67, 0.92));
        }
        pole.set(g * (0.397 + 0.23 * s.sprint), -0.715, -0.255).applyAxisAngle(up, 0.1 * s.strafe);
        v.copy(hand).sub(a[0]);
        // L'assetto della spalla segue la mira. L'avambraccio conserva la lunghezza anatomica.
        const extension = v.distanceTo(a[4 + k]);
        if (extension > 0.55) {
          const follow = clamp((extension - 0.543) / extension, 0, 0.15);
          a[4 + k].lerp(v, follow);
        }
        p.arto(k, false, v, pole);
        if (k === 0) this.prop.position.add(v.copy(a[8]).add(a[0]).sub(hand));
      }
    body.place(s.x, s.feet, s.z, yaw);
    body.pose(p, dt, s.time, {
      object: true,
      fingers: corpoIntero ? this.guanti.dita : this.fingers,
      wrists: corpoIntero ? this.guanti.polsi : null,
      emotion:
        this.pain > 0.18
          ? 'dolore'
          : s.vault > 0.15 || s.climbing
            ? 'sforzo'
            : s.stamina < 0.32
              ? 'stanchezza'
              : s.ads > 0.68
                ? 'diffidenza'
                : 'riposo',
      fatigue: l.tired,
      gazeX: clamp(s.lookX * 14, -1, 1),
      gazeY: s.pitch * 0.36,
    });
  }
}
