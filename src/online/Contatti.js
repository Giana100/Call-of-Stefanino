import { Vector3, MathUtils } from 'three';
import { pinza, gruppi, puntiScala, cornice, warpa } from '../moto/Passaggi.js';
import { Posa, smooth } from '../moto/Archivio.js';
import { Caduta } from '../moto/Caduta.js';
const { min, PI } = Math;
const up = new Vector3(0, 1, 0);
const pole = new Vector3(),
  goal = new Vector3(),
  target = new Vector3();
// Ricostruisce gli appoggi con la stessa cinematica del giocatore locale.
// In rete passano solo l'identificativo della scala, quota e fase del passo.
export class Contatti {
  constructor() {
    this.handle = pinza();
    this.key = new Posa();
    this.collapse = new Caduta();
    this.fall = new Posa();
    this.focus = new Vector3();
  }
  read(s, ladders, lobby) {
    this.yaw = PI - s.yaw;
    this.hold = s.traverse = null;
    if (lobby) {
      this.collapse.stop();
      this.lastLife = '';
      return;
    }
    const l = s.climb && ladders.list[s.ladder];
    if (l) {
      const r = (this.hold = puntiScala(
        this.handle,
        l,
        s.ladderPhase,
        s.ladderH,
        s.ladderU,
        s.ladderUp,
        s.ladderDir,
        s.ladderFast,
        this.yaw,
      ));
      this.yaw += r.turn * r.on;
    } else if (s.hold) {
      const [mode, index, axis, at, x, y, z] = s.hold;
      const entry = gruppi[mode]?.[index];
      if (entry) {
        s.traverse = { entry, t: s.tVault, at, axis, focus: this.focus.set(x, y, z) };
        this.hold = cornice(this.handle, s.traverse);
      }
    }
  }
  apply(p, s, origin, dt) {
    const r = this.hold;
    if (r) {
      warpa(p, r, this.yaw, origin, this.key);
      for (let i = 0; i < 2; i++) {
        goal.copy(r.hands[i]).sub(origin).applyAxisAngle(up, -this.yaw).sub(p.v[0]);
        goal.z -= 0.068;
        if (r.ladder) goal.y -= 0.024;
        target.copy(p.v[8 + i]).lerp(goal, r.on);
        p.arto(i, false, target, pole.set(i ? 0.41 : -0.41, -0.715, -0.24));
      }
    } else if (s.hand && s.action && s.life === 'up' && !s.carry) {
      const blend = smooth(min(1, s.doing * 4.3, (1 - s.doing) * 5));
      for (let i = 0; i < 2; i++) {
        goal.fromArray(s.hand).sub(origin).applyAxisAngle(up, -this.yaw).sub(p.v[0]);
        goal.x += i ? 0.075 : -0.075;
        goal.z -= 0.07;
        target.copy(p.v[8 + i]).lerp(goal, blend * (i || s.help || s.action === 'lid' ? 1 : 0.38));
        p.arto(i, false, target, pole.set(i ? 0.42 : -0.42, -0.62, -0.2));
      }
    }
    const f = this.collapse;
    if (s.life === 'down' && !s.carriedBy && this.lastLife === 'up' && s.bleed > s.limit - 0.65)
      f.start(p, 1, 0.49);
    this.lastLife = s.life;
    if (f.active) {
      if (s.life !== 'down' || s.carriedBy || f.age >= 0.95) {
        f.stop();
        return;
      }
      this.fall.copia(p);
      f.tick(this.fall, dt);
      const amount = 1 - MathUtils.smoothstep(f.age, 0.44, 0.95);
      const root = this.fall.root;
      root.x = MathUtils.clamp(root.x, -0.29, 0.29);
      root.z = MathUtils.clamp(root.z, -0.31, 0.31);
      p.interpola(this.fall, amount);
    }
  }
}
