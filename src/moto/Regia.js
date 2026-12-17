import { PerspectiveCamera, Ray, MathUtils } from 'three';
import { V } from './Appoggi.js';
import { expFade, smooth } from './Archivio.js';
const { sin, cos, PI, hypot } = Math;
const { clamp, damp } = MathUtils;
const offset = V(),
  aim = V(),
  look = V(),
  delta = V(),
  eye = V();
export class Regia {
  constructor(c) {
    this.c = c;
    this.enabled = 0;
    this.cam = new PerspectiveCamera(46, 1, 0.081, 5200);
    this.cam.rotation.order = 'YXZ';
    this.velocity = V();
    this.ray = new Ray();
    this.flag = false;
    this.keys = {};
    this.fov = 46;
    this.yaw = 0;
    this.pitch = 0;
    const note = (this.note = document.createElement('div'));
    note.id = 'directorNotice';
    note.hidden = true;
    document.body.appendChild(note);
  }
  get free() {
    return this.enabled === 1;
  }
  get live() {
    return !!this.enabled;
  }
  message(s) {
    this.note.textContent = s;
    this.note.hidden = false;
    this.timer = 3.7;
  }
  clean() {
    document.body.classList.toggle('riprese', this.live || this.flag);
  }
  toggleHud() {
    this.flag = !this.flag;
    this.clean();
  }
  mode(n, s) {
    this.enabled = n;
    this.c.engine.regia = n ? this.cam : null;
    this.keys = {};
    this.velocity.set(0, 0, 0);
    this.clean();
    this.c.operatore.view(!!n);
    this.note.hidden = true;
    this.elapsed = 0;
    if (n === 1) {
      this.yaw = s.yaw + 0.345;
      this.pitch = -0.164;
      const d = 3.17;
      this.cam.position.set(s.x - d * sin(this.yaw), s.feet + 1.71, s.z + d * cos(this.yaw));
      this.frame(s, 0);
      this.cam.rotation.set(this.pitch, -this.yaw, 0);
      this.message(
        'LIBERA  /  WASD  ·  Spazio e C quota  ·  Maiusc accelera  ·  Rotella zoom  ·  F7 segui',
      );
    }
    if (n === 2) {
      this.resetFollow = true;
      this.message('INSEGUIMENTO  /  Comandi al giocatore  ·  Rotella zoom  ·  F7 prima persona');
    }
  }
  end() {
    this.flag = false;
    this.mode(0);
    this.timer = 0;
  }
  look(dx, dy, sensitivity = 1) {
    this.yaw += dx * 0.00171 * sensitivity;
    this.pitch = clamp(this.pitch - dy * 0.00171 * sensitivity, -1.55, 1.55);
  }
  frame(s, dt) {
    this.elapsed += dt;
    if ((this.timer -= dt) <= 0) this.note.hidden = true;
    const cam = this.cam;
    cam.fov = damp(cam.fov, this.fov, 9, dt);
    cam.aspect = this.c.engine.cam.aspect;
    cam.updateProjectionMatrix();
    if (this.free) {
      const k = this.keys,
        hold = (a, b) => Number(!!k[a]) - Number(!!k[b]);
      this.look(hold('ArrowRight', 'ArrowLeft') * dt * 940, hold('ArrowDown', 'ArrowUp') * dt * 870);
      cam.rotation.x = damp(cam.rotation.x, this.pitch, 21, dt);
      cam.rotation.y = damp(cam.rotation.y, -this.yaw, 21, dt);
      const d = k.ShiftLeft || k.ShiftRight ? 11.4 : k.AltLeft ? 1.11 : 3.81;
      delta.set(hold('KeyD', 'KeyA'), 0, hold('KeyS', 'KeyW')).applyQuaternion(cam.quaternion);
      delta.y += hold('Space', 'KeyC');
      delta.clampLength(0, 1).multiplyScalar(d);
      this.velocity.lerp(delta, expFade(7, dt));
      cam.position.addScaledVector(this.velocity, dt);
    } else {
      this.track(s, dt);
    }
    cam.updateMatrixWorld(true);
  }
  track(s, dt) {
    const c = this.cam,
      q = this.resetFollow ? 1 : expFade(8, dt);
    this.resetFollow = false;
    const yaw = s.yaw + 0.19,
      d = 2.96 - 0.58 * s.ads;
    aim.set(s.x, s.feet + Math.max(0.42, s.eye * 0.806), s.z);
    offset.set(-d * sin(yaw) + 0.245 * cos(yaw), 0.57 - 0.67 * s.pitch, d * cos(yaw) + 0.245 * sin(yaw));
    this.ray.origin.copy(aim);
    this.ray.direction.copy(offset).normalize();
    const wall = this.c.traversal.raycast(this.ray, offset.length() + 0.12);
    if (wall) offset.clampLength(0, Math.max(0.42, wall.distance - 0.16));
    eye.copy(aim).add(offset);
    if (s.layer >= 0) eye.y = Math.max(eye.y, this.c.level.alt(eye.x, eye.z) + 0.16);
    c.position.lerp(eye, q);
    if (wall && c.position.distanceTo(aim) > offset.length() + 0.23) c.position.lerp(eye, 0.71);
    look.copy(aim);
    look.y += 0.23 * s.pitch;
    look.x += sin(s.yaw) * 0.8;
    look.z -= cos(s.yaw) * 0.8;
    c.lookAt(look);
  }
  draw(dt, s, vm) {
    this.frame(s, dt);
    const { engine, operatore } = this.c;
    operatore.attach(vm, s);
    try {
      engine.esterna(dt, s, this.cam);
    } finally {
      operatore.detach(vm);
    }
  }
}
