import * as T from 'three';
import { Autista, doppler, dist2 } from './Autista.js';
import { vehicle, bicyclePedals } from './Mezzi.js';
import { TRAFFIC, VEHICLES } from './bilanciamento.js';
import { Batch, Model, group, lit, V, steel } from './Scena.js';
import { leaning } from './Parcheggio.js';
const { sin, cos, PI, min, max, hypot, abs, atan2 } = Math;
const bodies = [
  'panda',
  'panda2',
  'berlina',
  'ape',
  'motorino',
  'bici',
  'camion',
  'trattore',
  'furgone',
  'bus',
];
function mergeShell({ m, lid, hinge }) {
  if (lid)
    for (let j = 0; j < lid.v.length; j++) {
      m.v.push(lid.v[j] + hinge[j % 3]);
      m.n.push(lid.n[j]);
      m.c.push(lid.c[j]);
    }
  return m;
}
function groundShade(root, count) {
  const geo = new T.PlaneGeometry(1, 1);
  geo.rotateX(-PI / 2);
  const mat = new T.MeshBasicMaterial({
    color: 0x111314,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const tex = document.createElement('canvas');
  tex.width = tex.height = 96;
  const q = tex.getContext('2d'),
    grad = q.createRadialGradient(48, 48, 1, 48, 48, 48);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.666, '#ffffffe6');
  grad.addColorStop(1, '#ffffff00');
  q.fillStyle = grad;
  q.fillRect(0, 0, 96, 96);
  mat.map = new T.CanvasTexture(tex);
  return new Batch(root, geo, count, mat);
}
export class TrafficManager {
  constructor(c) {
    this.c = c;
    this.driver = new Autista();
    this.root = group(c.root, 'Vie del Mugello · circolazione');
    this.fleet = new Map();
    this.batches = [];
    this.riders = [];
    this.obstacles = [];
    this.pose = new T.Object3D();
    if (!c.engine.simulation) this.build();
    this.register(c);
  }
  build() {
    this.shadow = groundShade(this.root, TRAFFIC.limit + 10);
    const unit = new Model().box([0, 0, 0], [1, 1, 1], 0xffffff);
    this.light = new Batch(this.root, unit, TRAFFIC.limit * 6, lit, true);
    this.hubs = new Batch(this.root, unit, TRAFFIC.limit * 4, steel, true);
    for (let j = 0; j < 6; j++) {
      const node = group(this.root, 'Pedalata');
      this.riders.push({ node, advance: bicyclePedals(node) });
    }
    for (const kind of bodies) {
      const options = [];
      const paints =
        kind === 'panda'
          ? [0, 1, 4]
          : kind === 'panda2'
            ? [2, 3, 7]
            : kind === 'berlina'
              ? [3, 5, 6]
              : kind === 'ape'
                ? [1, 5]
                : kind === 'motorino'
                  ? [0, 6]
                  : [2];
      for (const col of paints) {
        const m = mergeShell(vehicle(kind, col)),
          batch = new Batch(this.root, m, TRAFFIC.limit, steel);
        this.batches.push(batch);
        options.push(batch);
      }
      this.fleet.set(kind, options);
    }
  }
  register(c) {
    for (const item of this.driver.pool) {
      item.strike = () => {
        item.beep = 0.44;
        item.signal = 1.37;
        item.fright = 1.64;
      };
      c.interactions.add(item);
    }
    this.reset();
  }
  reset() {
    this.driver.reset();
    this.root.visible = false;
    for (const v of this.riders) v.node.visible = false;
  }
  start() {
    this.reset();
    this.driver.start(this.c.seed, this.c.run.night);
    this.obstacles = this.c.interactions.solids.filter(
      (t) => t.kind === 'barrel' || t.kind === 'car' || t.kind === 'store',
    );
  }
  tick(dt, s) {
    const { driver: d, c } = this;
    this.active ??= [];
    this.active.length = 0;
    if (!d.night) {
      for (const b of this.obstacles) this.active.push(b);
      for (const p of c.under.portals) if (p.open) this.active.push(p);
      for (const a of c.game.zombies.actors) if (!a.dead && !a.layer) this.active.push(a);
      if (!c.coop) d.tick(dt, s, this.active);
    }
    if (c.engine.simulation) {
      for (const car of d.fleet) car.y = c.level.alt(car.x, car.z);
      return;
    }
    this.root.visible = s.layer >= 0 && !s.indoor;
    const range = (c.low ? TRAFFIC.near : TRAFFIC.far) ** 2;
    const evening = (c.manager.env.state?.night || 0) > 0.24,
      pose = this.pose;
    let riders = 0;
    for (const a of d.fleet) {
      const r2 = dist2(s, a);
      if (r2 > range || !this.root.visible) continue;
      a.y = leaning(pose, a, c.level, a.hd * 0.69);
      const speed = a.velocity;
      if (a.type === 'motorino' || a.type === 'bici') pose.rotation.z += a.turn * min(0.74, speed * 0.083);
      pose.position.y += a.type === 'trattore' ? 0.026 * sin(a.travel * 4) : 0.007 * sin(a.travel * 5.71);
      pose.updateMatrix();
      const options = this.fleet.get(a.type);
      options[a.skin % options.length].place(pose.matrix);
      this.shadow.at(
        a.x,
        a.y + 0.037,
        a.z,
        pose.rotation.y,
        a.hw * 3.094,
        1,
        a.hd * 2.72,
        pose.rotation.x,
        pose.rotation.z,
      );
      if (a.type === 'bici' && riders < this.riders.length) {
        const r = this.riders[riders++];
        r.node.visible = true;
        r.node.position.copy(pose.position);
        r.node.quaternion.copy(pose.quaternion);
        r.advance(a.travel * 1.13);
      }
      if (r2 < 64 ** 2) {
        const cycle = a.hw < 0.43;
        for (const side of cycle ? [0] : [-1, 1]) {
          const back = a.hd - 0.027;
          const x = a.x + side * a.m * a.hw * 0.733,
            z = a.z - side * a.n * a.hw * 0.733;
          const y = a.y + (cycle ? 0.821 : a.type === 'ape' ? 0.442 : a.type === 'trattore' ? 1.36 : 0.754);
          if (a.brake || evening || (a.signal && a.age % 0.821 < 0.41)) {
            const col = a.signal && a.age % 0.821 < 0.41 ? 0xffb338 : a.brake ? 0xff1e0c : 0x982c19;
            this.light.at(
              x - a.n * back,
              y - a.hd * sin(-pose.rotation.x),
              z - a.m * back,
              pose.rotation.y,
              0.13,
              0.081,
              0.057,
              0,
              0,
              col,
            );
          }
          if (evening && !a.park && a.type !== 'bici') {
            this.light.at(
              x + a.n * back,
              y + a.hd * sin(-pose.rotation.x),
              z + a.m * back,
              pose.rotation.y,
              cycle ? 0.156 : 0.228,
              0.099,
              0.083,
              0,
              0,
              0xffedbb,
            );
          }
          if (!cycle && r2 < 23 ** 2 && a.hw < 0.9 && a.type !== 'ape') {
            const h = side * (a.hw + 0.042),
              angle = -a.travel / 0.291;
            for (const dist of [a.hd - 0.619, -a.hd + 0.634])
              this.hubs.at(
                a.x + h * a.m + dist * a.n,
                a.y + 0.285 + dist * sin(-pose.rotation.x),
                a.z - h * a.n + dist * a.m,
                pose.rotation.y,
                0.014,
                0.295,
                0.027,
                angle,
                0,
                0xadbbc0,
              );
          }
        }
      }
      if (a.beep > 0 && a.type !== 'bici') {
        if ((a.hornDelay || 0) <= d.time) {
          a.hornDelay = d.time + 4.2;
          c.foley.play('hornCar', a, 0.574, 0.83 + a.skin * 0.043, 14);
          c.game.zombies.director.signal(a, 32, 'clacson');
        }
        a.beep = 0;
      }
      const [, , maxSpeed, , sound] = VEHICLES[a.type];
      if (a.park || !sound || r2 > 79 ** 2 || (a.sound -= dt) > 0) continue;
      const along = ((a.x - s.x) * a.n + (a.z - s.z) * a.m) / max(0.01, Math.sqrt(r2));
      const rev = (0.72 + (0.38 * speed) / maxSpeed + 0.074 * sin(a.travel * 0.3)) * doppler(along * speed);
      const volume = a.event && a.type === 'motorino' ? 1.31 : a.type === 'trattore' ? 0.65 : 0.414;
      a.sound = (sound === 'motorino' ? 0.451 : sound === 'motor' ? 0.547 : 0.587) / rev;
      c.foley.play(sound, a, volume, rev, a.event ? 21 : 9);
      if (a.event || a.type === 'trattore')
        c.game.zombies.director.signal(a, a.event ? 35 : 19, 'motore', 1.2);
    }
    for (let j = riders; j < this.riders.length; j++) this.riders[j].node.visible = false;
    if (this.root.visible)
      for (const b of c.parking.cars)
        if (b.node.visible)
          this.shadow.at(
            b.x,
            b.y + 0.032,
            b.z,
            b.node.rotation.y,
            2.68,
            1,
            4.76,
            b.node.rotation.x,
            b.node.rotation.z,
          );
    for (const t of this.batches) t.flush();
    this.light.flush();
    this.shadow.flush();
    this.hubs.flush();
  }
}
