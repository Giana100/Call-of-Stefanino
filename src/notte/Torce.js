import { Coni } from './Coni.js';
import { SpotLight, Vector3, MathUtils, Ray } from 'three';
import { distance2 } from '../sistemi/Scena.js';

const { sin, cos } = Math;
const { damp, smoothstep } = MathUtils;

// Due proiettori riutilizzati, sempre nello stesso ordine. L'intensità
// può arrivare a zero senza ricompilare i materiali della scena.
export class Torce {
  constructor(c) {
    this.c = c;
    this.io = new SpotLight(0xfff1d6, 0, 38, 0.398, 0.804, 1.43);
    this.io.name = 'Luce a spalla';
    this.altra = new SpotLight(0xe9f4ff, 0, 29, 0.396, 0.792, 1.58);
    this.altra.name = 'Fascio della squadra';
    const ombra = this.io.shadow;
    this.io.castShadow = true;
    ombra.autoUpdate = false;
    ombra.needsUpdate = true;
    ombra.mapSize.setScalar(512);
    ombra.camera.near = 0.099;
    ombra.camera.far = 38;
    ombra.bias = -0.0004;
    ombra.normalBias = 0.027;
    ombra.radius = 1.37;
    for (const l of [this.io, this.altra]) {
      l.position.set(0, 1, 0);
      l.target.position.set(0, 1, -1);
      c.engine.scene.add(l, l.target);
    }
    this.ray = new Ray();
    this.asse = new Vector3(0, 0, -1);
    this.last = new Vector3();
    this.stati = new Map();
    this.compagni = [];
    this.coni = new Coni(c);
    this.reset();
  }
  reset() {
    this.io.intensity = this.altra.intensity = this.fase = this.ciclo = 0;
    this.ultima = null;
    this.stati.clear();
    this.coni.reset();
    this.compagni.length = 0;
  }
  gruppo(s, dt) {
    const c = this.c,
      r = c.coop,
      altra = this.altra;
    let best = 41 ** 2,
      vicina;
    this.compagni.length = 0;
    if (r)
      for (const [id, m] of r.members) {
        if (id === r.net.me) continue;
        const a = m.last;
        if (!a?.ready) continue;
        const accesa = a.torcia && a.life === 'up';
        const prev = this.stati.get(id);
        if (accesa !== prev) {
          this.stati.set(id, accesa);
          if (prev !== undefined && distance2(s, a) < 18 ** 2)
            c.audio.presa?.('switch', { position: a, intensity: 0.39, rate: accesa ? 1.05 : 0.81 });
        }
        if (!accesa || a.layer < 0 !== s.layer < 0) continue;
        const d = distance2(s, a);
        if (d < 65 ** 2) this.compagni.push(a);
        if (d < best) {
          vicina = a;
          best = d;
        }
      }
    if (!vicina) {
      altra.intensity = 0;
      return;
    }
    const { x, y, z, yaw, pitch, eye } = vicina;
    altra.position.set(x + 0.18 * cos(yaw), y + eye - 0.138, z + 0.18 * sin(yaw));
    altra.target.position
      .set(sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch))
      .add(altra.position);
    altra.intensity = damp(altra.intensity, 20 * (1 - smoothstep(best, 25 ** 2, 41 ** 2)), 22, dt);
  }
  tick(dt, s) {
    const c = this.c,
      { cam, renderer } = c.engine;
    this.gruppo(s, dt);
    const active = s.torcia && c.run?.hp > 0 && !c.coop?.host.showBoss?.live;
    const l = this.io;
    const fase = (this.fase = damp(this.fase, active ? 1 : 0, active ? 19 : 29, dt));
    if (fase < 0.006) {
      l.intensity = 0;
      this.ultima = null;
      this.coni.aggiorna(this.compagni, l, this.asse, 0);
      return;
    }
    const attenua = c.terrore?.interferenza ?? 1;
    const ray = this.ray,
      t = c.run.time;
    const offset = 0.118 - 0.066 * s.ads;
    l.position
      .set(offset, -0.096 - 0.023 * sin(s.phase || 0) * s.sprint, -0.064)
      .applyQuaternion(cam.quaternion)
      .add(cam.position);
    cam.getWorldDirection(ray.direction);
    ray.direction.y += -0.129 * (1 - fase) + 0.0024 * sin(t * 2.37);
    ray.direction.normalize();
    if (this.ultima === null || this.ultima !== s.teleport) this.asse.copy(ray.direction);
    else this.asse.lerp(ray.direction, 1 - Math.exp(-dt * 24)).normalize();
    ray.origin.copy(l.position);
    ray.direction.copy(this.asse);
    this.ciclo -= dt;
    const taglia = c.low ? 256 : c.opt.shadows >= 3 ? 768 : 512;
    const shadow = l.shadow;
    if (shadow.mapSize.x !== taglia) {
      shadow.mapSize.setScalar(taglia);
      shadow.map?.dispose();
      shadow.map = null;
    }
    if (!shadow.map || this.ciclo <= 0 || this.last.dot(this.asse) < 0.994 || this.ultima !== s.teleport) {
      this.ciclo = c.low ? 0.107 : taglia === 768 ? 0.041 : 0.063;
      this.last.copy(this.asse);
      const ostacolo = c.raycast(ray, 38);
      this.distanza = ostacolo?.distance ?? 38;
      shadow.needsUpdate = true;
      renderer.shadowMap.needsUpdate = true;
    }
    this.ultima = s.teleport;
    // Al contatto con una superficie chiara il ritorno riduce il flusso.
    const flusso = 4 + 34 * smoothstep(this.distanza, 0.13, 5.32);
    l.intensity = damp(l.intensity, attenua * fase * flusso, 17, dt);
    l.target.position.copy(this.asse).multiplyScalar(8).add(l.position);
    this.coni.aggiorna(this.compagni, l, this.asse, this.distanza);
  }
}
