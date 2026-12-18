import * as T from 'three';
import { Batch, Model, V, group, distance2 } from './Scena.js';
import { doppler } from './Autista.js';
import { FLIGHTS, stream } from './bilanciamento.js';
import { aircraftModel, pigeons } from './Velivoli.js';
const { PI, sin, cos, sqrt, hypot, max, min, abs, atan2 } = Math;
const TAU = PI * 2;
const shadowStyle = {
  liner: [39, 40],
  tour: [12, 10],
  heli: [12, 13],
  night: [12, 13],
  balloon: [16, 16],
  birds: [1.13, 0.77],
};
const sat = (a) => max(0, min(1, a));
// Una proiezione morbida e mobile, indipendente dalla cadenza della shadow map statica.
function shade(kind) {
  const tex = document.createElement('canvas');
  tex.width = tex.height = 128;
  const g = tex.getContext('2d');
  g.translate(64, 64);
  g.scale(1, -1);
  g.filter = 'blur(' + (kind === 'liner' ? 5 : 3) + 'px)';
  g.fillStyle = 'white';
  const dot = (x, z, w, h) => {
    g.beginPath();
    g.ellipse(x, z, w, h, 0, 0, TAU);
    g.fill();
  };
  if (kind === 'balloon') dot(0, 0, 52, 52);
  else if (kind === 'heli' || kind === 'night') {
    dot(0, 1, 15, 29);
    g.fillRect(-3, -55, 6, 45);
    g.fillRect(-13, -52, 26, 4);
    g.globalAlpha = 0.28;
    dot(0, 0, 55, 55);
  } else if (kind === 'birds') {
    dot(0, 0, 12, 35);
    dot(-27, 0, 31, 12);
    dot(27, 0, 31, 12);
  } else {
    dot(0, 0, 8, 53);
    g.fillRect(-23, -47, 46, 7);
    g.beginPath();
    g.moveTo(-56, -12);
    g.lineTo(0, 19);
    g.lineTo(56, -12);
    g.lineTo(55, -21);
    g.lineTo(0, -2);
    g.lineTo(-55, -21);
    g.fill();
  }
  return new T.MeshBasicMaterial({
    map: new T.CanvasTexture(tex),
    transparent: true,
    opacity: kind === 'liner' ? 0.172 : 0.283,
    color: 0x0d111a,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetUnits: -1,
    polygonOffsetFactor: -1,
  });
}
function project(c, f, x, z, scale = 1) {
  const d = c.engine.skyMat.uniforms.lightdir.value;
  const h = c.level.alt(x, z);
  // Limita la proiezione anche al tramonto, in presenza di luce diffusa.
  const a = max(0, f.pos.y - h) / max(0.62, d.y);
  const u = x - a * d.x,
    v = z - a * d.z;
  const q = c.player.s;
  if ((u - q.x) ** 2 + (v - q.z) ** 2 > 101 ** 2) return;
  const ground = c.level.alt(u, v);
  const slope = f.slope;
  let y = c.engine.roofs.roof(u, v, slope);
  const [w, l] = shadowStyle[f.id];
  let gx = slope.x,
    gz = slope.z;
  if (!Number.isFinite(y) || y <= ground) {
    y = ground;
    gx = (c.level.alt(u + 0.8, v) - c.level.alt(u - 0.8, v)) / 1.6;
    gz = (c.level.alt(u, v + 0.8) - c.level.alt(u, v - 0.8)) / 1.6;
  } else scale *= min(1, 15 / w);
  f.shade.at(
    u,
    y + 0.037,
    v,
    f.yaw,
    w * scale,
    1,
    l * scale,
    -atan2(gx * f.n + gz * f.m, 1),
    atan2(gx * f.m - gz * f.n, 1),
  );
}
export class AerialEventManager {
  constructor(c) {
    this.c = c;
    this.root = group(c.root, 'Cielo · Mugello');
    const shadow = new T.PlaneGeometry(1, 1);
    shadow.rotateX(-PI / 2);
    const { bird, wing, skin } = pigeons();
    this.birds = new Batch(this.root, bird, 52, skin);
    this.wings = new Batch(this.root, wing, 104, skin);
    this.condensation = new Batch(
      this.root,
      new T.SphereGeometry(1, 7, 4),
      72,
      new T.MeshBasicMaterial({
        transparent: true,
        color: 0xedf6ff,
        depthWrite: false,
        fog: false,
        opacity: 0.26,
      }),
    );
    this.all = FLIGHTS.map((a) => ({
      ...a,
      slope: { x: 0, z: 0 },
      pos: V(),
      active: false,
      model: a.id === 'birds' ? null : aircraftModel(this.root, a.id),
      shade: new Batch(this.root, shadow, a.id === 'birds' ? 52 : 1, shade(a.id)),
    }));
    this.reset();
  }
  reset() {
    for (const f of this.all) {
      f.active = false;
      if (f.model) f.model.root.visible = false;
      f.shade.flush();
    }
    this.root.visible = false;
    this.wings.flush();
    this.birds.flush();
    this.condensation.flush();
  }
  start() {
    this.reset();
    this.rng = stream(this.c.seed ^ 9842);
    this.formation = Array.from({ length: 52 }, (_, i) => ({
      u: (i % 2 ? 1 : -1) * (0.7 + i * 0.315 + 2.58 * this.rng()),
      v: -i * 0.641 + 3.1 * this.rng(),
      y: this.rng() * 3.22,
      phase: this.rng() * TAU,
      rate: 18 + 8 * this.rng(),
      size: 1.06 + this.rng() * 0.621,
    }));
  }
  launch(id, s, swarm = false) {
    if (this.c.run?.night && id !== 'birds') return;
    const f = this.all.find((a) => a.id === id);
    if (!f || f.active || s.layer < 0 || s.indoor) return;
    const { rng, c } = this;
    const sign = rng() > 0.5 ? 1 : -1;
    const yaw = s.yaw + (PI / 2) * sign + (rng() - 0.5) * 0.74;
    const gap =
      id === 'balloon' ? 109 : id === 'liner' ? 142 : id === 'birds' ? 17 : id === 'night' ? 9 : 48;
    const x = s.x + sin(s.yaw) * gap,
      z = s.z - cos(s.yaw) * gap;
    Object.assign(f, {
      active: true,
      age: 0,
      sound: 0,
      passed: false,
      x,
      z,
      y: max(c.level.alt(x, z), s.feet) + f.height,
      progress: -f.span,
      yaw: PI - yaw,
      n: sin(yaw),
      m: -cos(yaw),
      count: swarm ? 52 : 15 + Math.floor(rng() * 10),
    });
    if (f.model) f.model.root.visible = true;
    if (id === 'night') c.emit('radio', { line: 'Volo Fiorino. Ti cala un pacco. La tovaglia rendila.' });
    return f;
  }
  live() {
    return this.all.filter((a) => a.active).map((a) => a.id);
  }
  flock(f, s) {
    const { x, y, z } = f.pos,
      t = f.age;
    for (let i = 0; i < f.count; i++) {
      const a = this.formation[i],
        u = a.u + sin(0.57 * t + a.phase) * 0.981,
        v = a.v + sin(0.458 * t + 0.3 * i) * 1.43;
      const px = x + u * f.m + f.n * v,
        pz = z - u * f.n + v * f.m;
      const py = y + a.y + sin(t * 1.7 + a.phase) * 0.86 + sin(0.45 * t + i * 0.2) * 1.62;
      this.birds.at(px, py, pz, f.yaw, a.size);
      const bend = 0.21 + sin(a.rate * t + a.phase) * (0.48 + 0.33 * sin(0.94 * t + a.phase));
      for (const side of [-1, 1])
        this.wings.at(px, py, pz, f.yaw + (side < 0 ? PI : 0), a.size, a.size, a.size * side, 0, bend);
      if (!this.c.low || i % 3 === 0) project(this.c, f, px, pz, a.size);
    }
  }
  trail(f) {
    const { x, y, z } = f.pos;
    for (let j = 0; j < 32; j++) {
      const len = j * 8 + ((f.progress + f.span) % 8);
      if (len > f.progress + f.span) break;
      const w = 0.39 + len * 0.008;
      for (const u of [-6, 6])
        this.condensation.at(
          x + u * f.m - f.n * (len + 4),
          y - 2.25 - 0.21 * sin(j),
          z - u * f.n - f.m * (len + 4),
          f.yaw,
          w,
          w * 0.73,
          7.13,
        );
    }
  }
  sound(f, s) {
    const { id, speed, height, pos: p } = f;
    const c = this.c;
    const d = hypot(s.x - p.x, s.feet - p.y, s.z - p.z);
    const along = ((p.x - s.x) * f.n + (p.z - s.z) * f.m) / max(d, 0.01);
    const rate = doppler(speed * along);
    const heli = id === 'heli' || id === 'night',
      birds = id === 'birds',
      flame = id === 'balloon';
    const key = heli ? 'helicopter' : flame ? 'jet' : 'plane';
    const pitch = rate * (id === 'night' ? 0.91 : id === 'tour' ? 1.36 : flame ? 0.39 : 1);
    f.sound = (birds ? 0.87 : heli ? 0.743 : flame ? 6.3 : 1.014) / pitch;
    // Lo stormo visivo conserva il suo passaggio per la simulazione dell'orda.
    if (!birds) c.foley.play(key, p, id === 'liner' ? 0.38 : heli ? 0.68 : 0.53, pitch, height * 0.88);
    if (birds || heli)
      c.game.zombies.director.signal(
        { x: p.x, z: p.z, y: c.level.alt(p.x, p.z) },
        birds ? 21 : 38,
        birds ? 'stormo' : 'rotore',
        1.54,
      );
  }
  tick(dt, s) {
    const clear = (this.root.visible = s.layer >= 0 && !s.indoor);
    const c = this.c;
    for (const f of this.all) {
      if (!f.active) continue;
      f.progress += f.speed * dt;
      f.age += dt;
      if (f.progress > f.span) {
        f.active = false;
        if (f.model) f.model.root.visible = false;
        f.shade.flush();
        continue;
      }
      const { id, age, model, progress: t, pos: p } = f;
      const swing =
        id === 'birds'
          ? sin(age) * 3
          : id === 'balloon'
            ? sin(age * 0.24) * 2
            : id === 'night'
              ? 0
              : sin(age * 0.71) * 0.77;
      const x = f.x + t * f.n + f.m * swing,
        z = f.z + t * f.m - f.n * swing;
      p.set(x, max(f.y + 0.47 * swing, c.level.alt(x, z) + min(28, f.height)), z);
      if (!clear) continue;
      if (id === 'birds') this.flock(f, s);
      else {
        model.root.position.copy(p);
        const tilt = id === 'balloon' || id === 'liner' ? 0.012 : 0.046;
        model.root.rotation.set(
          model.turn.length === 2 ? 0.083 : -0.012,
          f.yaw,
          sin(age * 0.85) * tilt,
          'YXZ',
        );
        model.lamps.visible = id === 'balloon' ? age % 5 < 1.29 : age % 0.98 < 0.194;
        for (const [i, r] of model.turn.entries()) r.rotation.y = age * (i ? 61 : 36);
        if (id === 'liner') this.trail(f);
        project(c, f, x, z);
        if (!c.coop && id === 'night' && t >= 0 && !f.passed) {
          f.passed = true;
          c.events?.supplies.drop(f.x, f.z, f.y - 2.3, 3);
        }
      }
      if ((f.sound -= dt) <= 0) this.sound(f, s);
      f.shade.flush();
    }
    this.birds.flush();
    this.wings.flush();
    this.condensation.flush();
  }
}
