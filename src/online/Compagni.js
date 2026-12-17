import { Group, Vector3, MathUtils } from 'three';
import { Corpo } from '../moto/Corpo.js';
import { Locomozione } from '../moto/Locomozione.js';
import { creaScultura } from '../officina.js';
import { EQUIPMENT } from '../sistemi/Dispensa.js';
import { GRIPS } from '../sistemi/AnimationController.js';
import { colori } from './Protocollo.js';
const { PI, cos, sin, hypot, abs, max, min } = Math;
const target = new Vector3(),
  pole = new Vector3(),
  point = new Vector3();
function clearKit(a) {
  a.model?.root.traverse((n) => {
    if (n.isMesh) {
      n.geometry.dispose();
      n.material.dispose();
    }
  });
  a.pivot.clear();
  a.model = null;
}
class Sopravvissuto {
  constructor(host, p) {
    this.host = host;
    this.id = p.id;
    this.profile = JSON.stringify(p.profile);
    this.body = new Corpo(p.profile, 0.075 + p.slot * 0.117);
    this.root = this.body.mesh;
    this.pivot = new Group();
    this.root.add(this.pivot);
    this.host.c.engine.scene.add(this.root);
    this.motion = new Locomozione();
    this.arrival = host.net.now();
    this.shot = 0;
    this.kick = 0;
    this.tag = document.createElement('div');
    this.tag.className = 'ally';
    this.tag.style.setProperty('--ally', colori[p.slot]);
    document.body.append(this.tag);
    this.state = {
      sprint: 0,
      ads: 0,
      stamina: 1,
      pitch: 0,
      posture: 0,
      slide: 0,
      slideTime: 0,
      phase: 0,
      prone: 0,
      crouch: 0,
      layer: 0,
    };
  }
  dispose() {
    clearKit(this);
    this.body.dispose();
    this.tag.remove();
  }
  show(value) {
    this.root.visible = value;
    this.tag.hidden = !value;
  }
  arms(p, s, dt) {
    const tool = EQUIPMENT[s.weapon];
    if (!tool) return;
    if (this.w !== s.weapon) {
      clearKit(this);
      this.w = s.weapon;
      this.model = creaScultura(this.pivot, tool);
      this.model.root.scale.setScalar(0.001);
      this.model.root.rotation.y = PI;
      this.model.root.traverse((n) => {
        if (n.isMesh) {
          n.castShadow = true;
          n.receiveShadow = true;
        }
      });
    }
    if (s.fire !== this.shot) {
      this.shot = s.fire;
      this.kick = 1;
      this.host.c.foley.play(tool.index, point.set(s.x, s.y + 1.4, s.z), 0.61);
    }
    this.kick = MathUtils.damp(this.kick, 0, 19, dt);
    const reload = sin(PI * max(0, s.reload)),
      hold = GRIPS[tool.key];
    const base = p.v[1],
      object = this.pivot;
    object.position.copy(p.v[0]).add(base);
    object.position.x -= 0.131 - 0.1 * reload;
    object.position.y += -0.074 + 0.082 * s.ads + 0.045 * reload - 0.072 * s.sprint;
    object.position.z += 0.38 - this.kick * 0.062 - 0.056 * reload;
    object.rotation.set(
      -s.pitch * 0.79 + 0.16 - 0.15 * s.ads + 0.35 * s.sprint - 0.59 * reload - 0.18 * this.kick,
      0.23 + reload * 0.36,
      0.36 * reload,
      'YXZ',
    );
    for (let k = 0; k < 2; k++) {
      const a = hold[k];
      target
        .set(-a[0], a[1], -a[2])
        .multiplyScalar(0.001)
        .applyQuaternion(object.quaternion)
        .add(object.position)
        .sub(p.v[0]);
      target.z -= 0.052;
      if (k) {
        target.x += 0.02 + reload * 0.092;
        target.y -= reload * 0.165;
      }
      p.arto(k, false, target, pole.set(k ? 0.73 : -0.7, -0.27, 0.125));
    }
  }
  tick(dt, time, v, p, lobby) {
    const s = this.state,
      c = this.host.c;
    if (lobby) {
      const dx = ((p.slot % 4) - 1.5) * 1.54 + (p.slot >= 4 ? 0.72 : 0),
        dz = p.slot >= 4 ? -1.55 : 0;
      const slide = 1 - MathUtils.smoothstep(time - this.arrival, 0, 890);
      s.x = 69.4 + 0.819 * dx + 0.574 * dz;
      s.z = -135.44 - 0.574 * dx + 0.819 * dz - slide;
      s.y = c.level.alt(s.x, s.z);
      s.vx = 0;
      s.vz = slide * 1.87;
      s.phase += slide * dt * 9;
      s.yaw = PI - 0.6 + dx * 0.07;
      s.pitch = 0.06 * sin(time * 0.001 + this.id);
      Object.assign(s, {
        crouch: 0,
        prone: 0,
        climb: false,
        air: false,
        slide: 0,
        ads: 0,
        layer: 0,
        sprint: 0,
      });
    } else Object.assign(s, v);
    s.feet = s.y;
    s.climbing = s.climb;
    s.onGround = !s.air;
    this.body.place(s.x, s.feet, s.z, PI - s.yaw);
    const k = this.motion.tick(dt, s, { alt: s.layer ? () => s.y : c.level.alt });
    const armed = !lobby && s.life === 'up' && !s.climb;
    this.pivot.visible = armed;
    if (armed) this.arms(k, s, dt);
    this.body.pose(k, dt, time / 1000, {
      simple: lobby ? 0 : 1,
      reach: armed ? 0.91 : 0,
      fingers: armed ? [0.9, 0.76] : null,
    });
    const cam = c.engine.cam;
    point.set(s.x, s.y + (lobby ? 2.06 : s.eye + 0.43), s.z);
    const dist = cam.position.distanceTo(point);
    point.project(cam);
    const tag = this.tag;
    tag.hidden = point.z > 1 || point.z < -1 || abs(point.x) > 1 || abs(point.y) > 1;
    if (tag.hidden) return;
    const top = (p.id === this.host.room.leader ? '★ ' : '') + p.profile.name;
    const line = !p.online
      ? 'Assente'
      : lobby
        ? (p.ready ? '✓ Pronto  ' : '') + (p.ping ?? '–') + ' ms'
        : Math.round(dist) + ' m';
    const text = top + '\n' + line;
    if (tag.textContent !== text) tag.textContent = text;
    tag.style.left = (point.x + 1) * 50 + '%';
    tag.style.top = (1 - point.y) * 50 + '%';
  }
}
export class Compagni {
  constructor(host) {
    this.host = host;
    this.list = new Map();
  }
  clear() {
    for (const a of this.list.values()) a.dispose();
    this.list.clear();
  }
  sync(room) {
    for (const [id, a] of this.list)
      if (!room.players.some((p) => p.id === id && JSON.stringify(p.profile) === a.profile)) {
        a.dispose();
        this.list.delete(id);
      }
    for (const p of room.players)
      if (!this.list.has(p.id)) this.list.set(p.id, new Sopravvissuto(this.host, p));
  }
  draw(dt, time, lobby = false) {
    const { room, net, replica } = this.host;
    for (const p of room.players) {
      const a = this.list.get(p.id);
      const v = replica?.members.get(p.id)?.sample(time);
      const visible = lobby || !!(v && v.id !== net.me && v.ready && v.life !== 'dead' && p.online);
      a.show(visible);
      if (visible) a.tick(dt, time, v, p, lobby);
    }
  }
}
