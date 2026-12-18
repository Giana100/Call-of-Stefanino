import { affettata } from '../dispensa/Pioggia.js';
import { bricioleInVolo } from '../dispensa/Bocconi.js';
import { Spettacolo } from '../brigata/Spettacolo.js';
import * as T from 'three';
import { V, Model, Batch, group, lit, matte } from './Scena.js';
import { Pozze } from './Pozze.js';
import { zoneColors } from './CombatSystem.js';
import { LOOT } from './bilanciamento.js';

const { sin, cos, PI, max, min, atan2, hypot, random } = Math;
const rose = new T.Color(0xff7caa),
  sugar = new T.Color(0xffb0b3),
  tint = new T.Color();
const flat = [PI / 2, 0, 0],
  across = [0, 0, PI / 2],
  tau = PI * 2;
const mix = (a, b) => a + (b - a) * random();
function wheel(m, x, y, z, r, h) {
  m.drum([x, y, z], r, h, 0xe89586, flat, 24);
  for (const sign of [-1, 1]) {
    m.drum([x, y, z + sign * h * 0.51], r * 0.94, h * 0.025, 0xfe9d97, flat, 24);
    for (let i = 0; i < 12; i++) {
      const d = r * (0.26 + (i % 4) * 0.17);
      m.box(
        [x + sin(i * 2.39) * d, y + cos(i * 2.39) * d, z + sign * h * 0.53],
        [r * 0.18, r * 0.106, 0.004],
        i % 5 ? 0xffe2ce : 0x829240,
        [0, 0, i],
      );
    }
  }
  return m;
}
function steam() {
  const n = 64,
    data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) {
    const x = ((i % n) + 0.5) / 32 - 1,
      y = (Math.floor(i / n) + 0.5) / 32 - 1;
    const edge = max(0, 1 - Math.sqrt(x * x + y * y));
    const value =
      edge ** 1.63 *
      (0.77 +
        0.1 * sin(7 * x + cos(y * 11)) +
        0.085 * cos(31 * y + sin(17 * x)) +
        0.044 * cos(49 * (x + y)));
    data.set([255, 255, 255, Math.floor(255 * value)], i * 4);
  }
  const map = new T.DataTexture(data, n, n);
  map.needsUpdate = true;
  map.minFilter = map.magFilter = T.LinearFilter;
  return new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.87,
    map,
    fog: false,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
}
function rocket() {
  const m = new Model().drum([0, 0, 0], 0.195, 1.26, 0xe6b57c, across, 24);
  m.drum([0, 0, 0], 0.203, 1.17, 0xa52538, across, 32);
  for (let i = 0; i < 7; i++) m.drum([-0.54 + 0.177 * i, 0, 0], 0.207, 0.011, 0xf4dfa9, across, 24);
  for (let j = 0; j < 8; j++) {
    const a = j * PI * 0.25;
    m.pipe([-0.61, 0.2 * sin(a), 0.2 * cos(a)], [0.61, 0.2 * sin(a), 0.2 * cos(a)], 0.004, 0xd6ae78);
  }
  for (const x of [-1, 1]) {
    m.drum([x * 0.643, 0, 0], 0.191, 0.09, 0xbf4941, across, 24);
    m.drum([x * 0.705, 0, 0], 0.106, 0.06, 0xd19863, across, 20);
    m.drum([x * 0.767, 0, 0], 0.06, 0.097, 0xfbd28b, across, 20, x > 0 ? 0.16 : 0.029);
  }
  // Un taglio a vista sotto la fascetta.
  m.drum([-0.33, 0, 0], 0.213, 0.205, 0xf29882, across, 24);
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4;
    m.oval(
      [-0.4 + 0.036 * (i % 5), 0.213 * sin(a), 0.213 * cos(a)],
      [0.035, 0.024, 0.026],
      i % 5 ? 0xffe4c1 : 0x95a453,
      null,
      5,
    );
  }
  m.drum([0.14, 0, 0], 0.212, 0.31, 0xe5cb90, across, 24);
  m.drum([0.14, 0, 0], 0.215, 0.247, 0x274c44, across, 24);
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7;
    m.oval([0.14, 0.216 * sin(a), 0.216 * cos(a)], [0.186, 0.17, 0.01], 0xe4b96e, [-a, 0, 0]);
    m.oval([0.14, 0.222 * sin(a), 0.222 * cos(a)], [0.145, 0.128, 0.01], 0xb63736, [-a, 0, 0]);
  }
  return m;
}
import { inVolo } from '../dispensa/InVolo.js';
export class EffettiDispensa {
  constructor(c) {
    this.c = c;
    this.root = group(c.root, 'Dispensa · traiettorie');
    const { vetroGazzosa, ...forme } = inVolo();
    this.flying = Object.fromEntries(
      Object.entries(forme).map(([k, m]) => [k, new Batch(this.root, m, LOOT.rollingLimit, matte)]),
    );
    // Due superfici, un solo buffer delle trasformazioni. Flacone e
    // contenuto seguono la medesima parabola anche sugli altri client.
    this.bottiglie = new Batch(this.root, vetroGazzosa, LOOT.rollingLimit, matte);
    const vetro = this.bottiglie.mesh;
    vetro.material = new T.MeshStandardMaterial({
      color: 0x9eead7,
      transparent: true,
      opacity: 0.31,
      roughness: 0.17,
      depthWrite: false,
    });
    vetro.instanceMatrix = this.flying.gazzosa.mesh.instanceMatrix;
    this.assaggi = Object.create(null);
    for (const [k, m] of Object.entries(bricioleInVolo())) {
      const b = (this.assaggi[k] = new Batch(
        this.root,
        m,
        38,
        k === 'meganavi' || k === 'pastina' ? lit : matte,
      ));
      b.mesh.name = 'In volo · ' + k;
      b.mesh.castShadow = b.mesh.receiveShadow = false;
    }
    this.vassoi = Object.values(this.assaggi);
    this.rings = new Batch(
      this.root,
      new T.RingGeometry(0.974, 1, 64),
      32,
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0.24,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
      true,
    );
    this.spores = new Batch(
      this.root,
      new T.IcosahedronGeometry(1, 1),
      180,
      new T.MeshBasicMaterial({ transparent: true, opacity: 0.108, depthWrite: false, color: 0xbbdb56 }),
    );
    this.stain = new Pozze(c);
    this.dust = new Batch(this.root, new T.PlaneGeometry(1, 1), 119, steam(), true);
    this.crumb = new Batch(
      this.root,
      new T.BoxGeometry(1, 1, 1),
      730,
      new T.MeshLambertMaterial({ emissive: 0x29211b }),
      true,
    );
    this.light = new Batch(this.root, new T.OctahedronGeometry(1), 730, lit, true);
    this.cuts = new Batch(
      this.root,
      wheel(new Model(), 0, 0, 0, 0.21, 0.024),
      220,
      new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x9c4742 }),
    );
    const flare = new T.MeshBasicMaterial({
      color: 0xffe6cb,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    });
    this.wave = new T.Mesh(new T.RingGeometry(0.942, 1, 64), flare);
    this.root.add(this.wave);
    this.festival = new Batch(
      this.root,
      this.cuts.mesh.geometry,
      61,
      new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x843747, fog: false }),
    );
    this.plumes = new Batch(this.root, new T.PlaneGeometry(1, 1), 36, steam(), true);
    this.billboard = new T.Object3D();
    this.sparks = new Batch(
      this.root,
      new T.OctahedronGeometry(1),
      119,
      new T.MeshBasicMaterial({ fog: false }),
      true,
    );
    this.deli = rocket().mesh(
      this.root,
      new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x6c271f, fog: false }),
    );
    this.bits = Array.from({ length: 730 }, () => ({ p: V(), v: V(), live: false }));
    this.arcs = Array.from({ length: 32 }, () => ({ p: V(), live: false }));
    this.spettacolo = new Spettacolo(this);
    this.preview = V();
    this.vec = V();
    this.reset();
  }
  reset() {
    this.spettacolo.reset();
    for (const v of [...this.bits, ...this.arcs]) v.live = false;
    this.wave.visible = false;
    this.festival.flush();
    this.plumes.flush();
    this.sparks.flush();
    this.deli.visible = false;
    this.affettate = 0;
    this.drop = 0;
    this.kick = 0;
    this.time = 0;
    this.cursor = 0;
    for (const v of [
      ...Object.values(this.flying),
      this.bottiglie,
      ...this.vassoi,
      this.spores,
      this.rings,
      this.stain,
      this.dust,
      this.crumb,
      this.light,
      this.cuts,
    ])
      v.flush();
  }
  piece(pos, color, speed, size, t, kind = 'crumb', gravity = 10) {
    const a = this.bits[this.cursor++ % this.bits.length];
    a.p.copy(pos);
    a.v.set(mix(-speed, speed), mix(0.6, speed * 1.72), mix(-speed, speed));
    Object.assign(a, { color, live: true, kind, size, t, life: t, seed: random() * tau, gravity });
    return a;
  }
  ring(pos, r, color, life = 0.43) {
    const a = this.arcs.find((a) => !a.live) || this.arcs[0];
    a.p.copy(pos);
    Object.assign(a, { live: true, life, t: life, r, color });
  }
  shock(k, d) {
    if (k === 'trace') {
      const v = this.vec.subVectors(d.end, d.start),
        dist = v.length();
      if (!dist) return;
      const key = d.key,
        forma = this.assaggi[key];
      const laser = key === 'comune' || key === 'lambrusco' || key === 'retro';
      if (laser) {
        const colore = key === 'comune' ? 0xffdd8b : key === 'lambrusco' ? 0xfc72e6 : 0x97f9ff;
        for (let i = 0; i < 2; i++) {
          const a = this.piece(d.start, i ? colore : 0xffffff, 0, i ? 0.032 : 0.014, 0.112, 'raggio', 0);
          a.p.addScaledVector(v, 0.5);
          a.v.set(0, 0, 0);
          a.span = dist * 0.5;
          a.yaw = atan2(v.x, v.z);
          a.pitch = -atan2(v.y, hypot(v.x, v.z));
        }
        return;
      }
      const getto =
        key === 'caffe' ||
        key === 'yogurt' ||
        key === 'nduja' ||
        key === 'prosecco' ||
        key === 'miele' ||
        key === 'viola';
      const punta = key === 'grissini' || key === 'balestra';
      const velocita = min(dist / (forma ? 0.078 : getto ? 0.086 : 0.049), getto ? 46 : forma ? 77 : 108);
      v.normalize();
      if (forma) {
        const a = this.piece(d.start, 0xffffff, 0, 1, dist / velocita, 'boccone', 0);
        a.v.copy(v).multiplyScalar(velocita);
        a.yaw = atan2(v.x, v.z);
        a.pitch = -atan2(v.y, hypot(v.x, v.z));
        a.forma = forma;
        a.spin = key === 'meganavi' || key === 'nonci' ? 0.64 : key === 'pastina' ? 27 : punta ? 5 : 11;
        a.seed = key === 'meganavi' ? -0.08 : a.seed;
      }
      // Fine della scia limitata al punto d'impatto anche nei vicoli corti.
      const n = getto ? (dist < 2.75 ? 4 : this.c.low ? 7 : 12) : forma ? 1 : 2;
      const colore =
        key === 'yogurt'
          ? 0xf6f2e8
          : key === 'caffe'
            ? 0x682e18
            : key === 'nduja'
              ? 0xff7229
              : key === 'viola'
                ? 0x9f36c4
                : d.tool.color;
      for (let i = 0; i < n; i++) {
        const gap = min(i * 0.17, (dist * 0.52 * i) / n);
        const a = this.piece(
          d.start,
          i % 3 ? colore : key === 'caffe' ? 0x9b5126 : 0xffefc2,
          0,
          getto ? (key === 'yogurt' ? 0.062 : 0.041) : forma ? 0.008 : 0.014,
          (dist - gap) / velocita,
          'line',
          0,
        );
        a.v.copy(v).multiplyScalar(velocita);
        a.p.addScaledVector(v, gap);
        a.span = min((dist - gap) * 0.11, punta ? 0.26 : getto ? 0.193 : forma ? 0.073 : 0.092);
        if (getto) {
          a.v.y += mix(-0.45, 0.45);
          a.v.x += mix(-0.38, 0.38);
        }
      }
    }
    if (k === 'spray') {
      for (let i = 0; i < 22; i++)
        this.piece(
          d.pos,
          i % 3 ? 0xc563f8 : 0x843cd6,
          2.14,
          mix(0.018, 0.063),
          0.26,
          'glow',
          3,
        ).v.addScaledVector(d.dir, 14);
    }
    if (k === 'crumbs' || k === 'blast') {
      const burst = k === 'blast',
        n = burst ? Math.floor(min(72, d.r * 14)) : d.n || 6;
      const lod = this.c.engine.video?.particles ?? (this.c.low ? 0.48 : 1);
      const powder = d.key === 'filone' || d.key === 'pane',
        heat = d.key === 'pizza' || d.key === 'zuppa';
      if (burst && d.key === 'pastina') {
        for (let i = 0; i < 5; i++) {
          const theta = (tau * i) / 5;
          const a = this.piece(d.pos, 0xffdf64, 0, 0.98, 0.31, 'boccone', 3.2);
          a.v.set(5.1 * cos(theta), 2.71, 5.1 * sin(theta));
          a.yaw = theta;
          a.pitch = 0.58;
          a.forma = this.assaggi.pastina;
          a.spin = 17;
        }
      }
      if (powder || heat || burst) {
        for (let i = 0; i < (burst ? 16 : powder ? 2 : 1) * lod; i++) {
          const puff = this.piece(
            d.pos,
            powder ? 0xffdaa7 : heat ? 0xff8725 : d.color,
            burst ? 3.1 : 0.9,
            burst ? mix(0.94, 3.6) : powder ? 0.66 : 0.47,
            burst ? 0.77 : 0.47,
            'dust',
            1.3,
          );
          puff.v.y *= 0.76;
        }
      }
      if (burst) {
        this.ring(d.pos, d.r, d.color, 0.51);
        this.kick = max(
          this.kick,
          min(1, d.r * 0.23) / (1 + 0.12 * this.c.engine.cam.position.distanceTo(d.pos)),
        );
      }
      for (let i = 0; i < n * lod; i++) {
        const a = this.piece(
          d.pos,
          i % 3 ? d.color || 0xecc794 : powder ? 0xffefcf : 0xffd599,
          burst ? 5 : powder ? 1.78 : 1.3,
          mix(0.017, burst ? 0.129 : 0.057),
          mix(0.21, burst ? 1.2 : 0.67),
          i % 4 ? 'crumb' : 'glow',
          powder ? 6.9 : 14,
        );
        if (d.normal) a.v.addScaledVector(d.normal, 1.26);
      }
    }
    if (k === 'siren') {
      const s = this.c.player.s;
      this.angle = s.yaw;
      this.kick = 0.45;
      this.anchor = V(s.x, s.feet, s.z);
    }
    if (k === 'mortadella') {
      this.kick = 2;
      this.ring(d.pos, 34, 0xff8dc2, 1);
      this.shock('blast', {
        pos: V(d.pos.x, d.pos.y + 0.23, d.pos.z),
        color: 0xff8698,
        key: 'mortadella',
        r: 18,
      });
    }
  }
  film(s, t, dt) {
    const c = this.c,
      cam = c.engine.cam;
    this.wave.visible = false;
    this.deli.visible = t > 5.1 && s.layer >= 0;
    this.affettate = this.deli.visible
      ? affettata(this.cuts, c.game.zombies.actors, t, c.engine.video?.particles ?? 0.85, cam.position)
      : 0;
    if (t <= 3.38 || t > 5.1 || s.layer < 0) {
      this.festival.flush();
      this.plumes.flush();
      this.sparks.flush();
    }
    if (!t) return;
    const u = c.engine.skyMat.uniforms,
      q = min(1, (8.4 - t) * 1.75, t * 0.68),
      flash = (c.opt.lampi ?? 1) * (c.opt.riduci ? 0.256 : 1) * max(0, 1 - Math.abs(5.1 - t) * 2.1);
    const sky = tint.copy(rose).lerp(sugar, flash);
    u.zenith.value.lerp(sky, 0.94 * q);
    u.horizon.value.lerp(sky, 0.88 * q);
    u.glow.value.lerp(sky, 0.71 * q);
    c.engine.scene.fog?.color.lerp(sky, 0.72 * q);
    c.engine.fill.color.lerp(sugar, 0.56 * q);
    c.engine.fill.intensity += q * 0.84 + flash * 3;
    const a = this.angle ?? s.yaw,
      r = 8.4 - t;
    if (this.deli.visible) {
      const offset = 18 - 134 * ((3.71 - r) / 3.71) ** 1.66;
      this.deli.position.set(
        this.anchor.x + sin(a) * 43 + cos(a) * offset,
        this.anchor.y + 67 + sin(r * 2.1) * 2.2,
        this.anchor.z - cos(a) * 43 + sin(a) * offset,
      );
      this.deli.rotation.set(r * 1.14, -a + 0.3, 0.07 + cos(r * 6) * 0.042, 'YZX');
      this.deli.scale.setScalar(37.5);
      if (!c.low && Math.abs(offset) < 60)
        this.piece(
          this.preview.copy(this.deli.position).addScaledVector(this.vec.set(cos(a), 0, sin(a)), -26),
          0xffdfc6,
          1,
          1.2,
          0.64,
          'glow',
          0,
        );
    } else {
      if (t > 3.38 && s.layer >= 0) this.fireworks(5.1 - t, cam);
      this.drop -= dt;
      while (this.drop <= 0) {
        this.drop += 0.013 / (c.engine.video?.particles ?? (c.low ? 0.46 : 1));
        const p = this.preview.set(
          s.x + mix(-10, 10) + sin(a) * 8,
          s.feet + (s.layer < 0 ? 2.4 : mix(8, 13)),
          s.z + mix(-10, 10) - cos(a) * 8,
        );
        const a1 = this.piece(p, 0xff96a2, 0.63, mix(0.76, 1.87), 2.8, 'cut', 2.15);
        a1.v.y = -mix(3.7, 6.86);
      }
    }
  }
  fireworks(age, cam) {
    const center = this.deli.position,
      q = min(1, age / 1.64);
    const fade = min(1, age * 9) * (1 - q ** 3);
    const distance = (1 - (1 - q) ** 2) * 82;
    this.wave.visible = age < 0.81;
    this.wave.position.copy(center);
    this.wave.quaternion.copy(cam.quaternion);
    this.wave.scale.setScalar(2 + distance);
    this.wave.material.opacity = max(0, 0.85 - age * 1.12);
    const total = Math.ceil(171 * (this.c.engine.video?.particles ?? (this.c.low ? 0.43 : 1)));
    for (let i = 0; i < total; i++) {
      const a = 2.39996 * i,
        k = 0.18 + (0.71 * (i % 11)) / 10,
        r = distance * k;
      const h = (2 * ((i * 71) % total)) / total - 1,
        radial = Math.sqrt(1 - h * h);
      const x = center.x + radial * r * sin(a),
        y = center.y + h * r - age * age * 11,
        z = center.z + radial * r * cos(a);
      if (i % 3 === 0) {
        const d = (7.2 + (12 * (i % 7)) / 6) * fade;
        this.festival.at(x, y, z, a + age * 4, d, d, d, age * 5.2 + h, a);
      } else {
        const d = (0.078 + 0.088 * (i % 4)) * fade;
        this.sparks.at(x, y, z, a, d, d, d * 8.1, -Math.asin(h), a, i % 5 === 0 ? 0xf7327c : 0xffefc6);
      }
    }
    for (let j = 0; j < Math.ceil(total * 0.187); j++) {
      const o = this.billboard,
        yaw = j * 2.39996;
      const r = distance * 0.61 * (0.21 + 0.73 * sin(j * 1.773) ** 2);
      o.position.set(
        center.x + cos(yaw) * r,
        center.y + sin(yaw) * r + 9 * age,
        center.z + r * 0.68 * cos(j),
      );
      o.scale.setScalar((33 + (18 * (j % 5)) / 5) * fade);
      o.quaternion.copy(cam.quaternion);
      o.rotateZ(j + age);
      o.updateMatrix();
      this.plumes.place(o.matrix, j % 5 === 1 ? 0xffe5b7 : j % 4 ? 0xae2732 : 0xff915d);
    }
    this.festival.flush();
    this.plumes.flush();
    this.sparks.flush();
  }
  tick(dt, s) {
    this.time += dt;
    const battle = this.c.coop?.flights || this.c.combat;
    this.spettacolo.tick(dt, s, battle);
    this.film(s, battle.catastrophe, dt);
    for (const v of battle.shots)
      if (v.live) {
        const { x, y, z } = v.pos;
        const yaw = atan2(v.velocity.x, v.velocity.z);
        const forma = this.flying[v.key];
        if (!forma) continue;
        if (v.key === 'pecorino') forma.at(x, y, z, yaw, 1, 1, 1, v.age * 70);
        else if (
          v.key === 'filone' ||
          v.key === 'baguette' ||
          v.key === 'guidato' ||
          v.key === 'cavatappi' ||
          v.key === 'mortadellina'
        )
          forma.at(
            x,
            y,
            z,
            yaw,
            1,
            1,
            1,
            -atan2(v.velocity.y, hypot(v.velocity.x, v.velocity.z)),
            v.age * (v.key === 'guidato' ? 1 : 7),
          );
        else
          forma.at(
            x,
            y,
            z,
            yaw + v.age * 11,
            1,
            1,
            1,
            sin(v.age * 12) * 0.34,
            v.age * (v.key === 'schiaccio' || v.key === 'pizza' ? 0.2 : 7),
          );
      }
    this.bottiglie.n = this.flying.gazzosa.n;
    this.bottiglie.flush();
    for (const b of Object.values(this.flying)) b.flush();
    for (const a of this.arcs)
      if (a.live) {
        if ((a.t -= dt) <= 0) {
          a.live = false;
          continue;
        }
        const r = a.r * (1 - (a.t / a.life) ** 2);
        this.rings.at(a.p.x, a.p.y + 0.13, a.p.z, 0, r, r, r, PI * 0.5, 0, a.color);
      }
    for (const a of battle.zones)
      if (a.live) {
        const r = a.r * min(1, a.left * 2.2, 0.4 + (a.life - a.left) * 3);
        const color = zoneColors[a.kind];
        const fade = min(1, a.left * 1.4, (a.life - a.left) * 6);
        this.stain.add(a, a.r, color, fade * (a.kind === 'holy' ? 0.5 : 0.76));
        if (
          a.kind === 'fire' &&
          random() < dt * (14 * (this.c.engine.video?.particles ?? (this.c.low ? 0.36 : 1)))
        ) {
          const angle = random() * tau,
            d = random() * r * 0.71;
          const f = this.piece(
            a.pos,
            random() < 0.38 ? 0xffac26 : 0xeb2f04,
            0.44,
            0.66,
            0.51,
            'dust',
            -1.8,
          );
          f.p.x += sin(angle) * d;
          f.p.z += cos(angle) * d;
          f.v.y += 0.64;
        }
        if (random() < dt * (17 * (this.c.engine.video?.particles ?? (this.c.low ? 0.35 : 1)))) {
          const angle = random() * tau,
            d = Math.sqrt(random()) * r;
          const v = this.piece(a.pos, color, 0.23, mix(0.015, 0.09), 0.77, 'glow', -0.26);
          v.p.x += sin(angle) * d;
          v.p.z += cos(angle) * d;
          v.v.y += a.kind === 'fire' ? 0.69 : 0.023;
        }
      }
    for (const v of this.c.game.zombies.ai.patches) {
      if (v.layer < 0 !== s.layer < 0 || (s.x - v.x) ** 2 + (s.z - v.z) ** 2 > 43 * 43) continue;
      const fade = min(1, v.duration * 2.7, (5 - v.duration) * 3.96);
      const r = v.r * min(1, fade + 0.33);
      this.stain.add(v, v.r, 0x95a146, 0.61 * fade);
      for (let i = 0; i < 17 * (this.c.engine.video?.particles ?? (this.c.low ? 0.48 : 1)); i++) {
        const u = i * 2.394 + this.time * 0.149,
          d = r * (0.13 + (0.63 * (i % 7)) / 6),
          w = (0.74 + 0.18 * sin(i + this.time)) * fade;
        this.spores.at(
          v.x + d * sin(u),
          v.y + 0.54 + 0.44 * cos(i * 1.3 + this.time),
          v.z + d * cos(u),
          u,
          w * 1.14,
          w * 0.74,
          w,
        );
      }
      if (random() < dt * 22) {
        const a = this.piece(v, 0xddea75, 0.33, 0.032, 0.9, 'glow', -0.43);
        const yaw = random() * tau;
        a.p.x += 0.82 * r * cos(yaw);
        a.p.z += 0.82 * r * sin(yaw);
        a.v.y += 0.37;
      }
    }
    this.spores.flush();
    const g = this.c.events?.gravity ?? 1;
    for (const a of this.bits)
      if (a.live) {
        if ((a.t -= dt) <= 0) {
          a.live = false;
          continue;
        }
        a.v.y -= dt * a.gravity * g;
        a.p.addScaledVector(a.v, dt);
        const { x, y, z } = a.p,
          w = a.size * min(1, a.t * 5),
          u = a.t * 4 + a.seed;
        if (a.kind === 'boccone') {
          const sc = a.size * min(1.64, 1 + 7 * (a.life - a.t)) * min(1, a.t * 42);
          a.forma.at(x, y, z, a.yaw, sc, sc, sc, a.pitch, a.seed + (a.life - a.t) * a.spin);
        } else if (a.kind === 'raggio') {
          const r = (a.size * a.t) / a.life;
          this.light.at(x, y, z, a.yaw, r, r, a.span, a.pitch, 0, a.color);
        } else if (a.kind === 'dust') {
          const q = a.t / a.life,
            d = a.size * (1 - 0.56 * q) * min(1, q * 3.7),
            o = this.billboard;
          o.position.copy(a.p);
          o.quaternion.copy(this.c.engine.cam.quaternion);
          o.rotateZ(a.seed + q);
          o.scale.set(d, d, 1);
          o.updateMatrix();
          tint.set(a.color).multiplyScalar(0.69 * q);
          this.dust.place(o.matrix, tint);
        } else if (a.kind === 'cut') this.cuts.at(x, y, z, u, w, w, w, a.t * 3, u * 0.52);
        else if (a.kind === 'line') {
          const v = a.v;
          this.light.at(
            x,
            y,
            z,
            atan2(v.x, v.z),
            a.size,
            a.size,
            a.span,
            -atan2(v.y, hypot(v.x, v.z)),
            0,
            a.color,
          );
        } else if (a.kind === 'glow') this.light.at(x, y, z, u, w, w * 1.41, w, u, u, a.color);
        else this.crumb.at(x, y, z, u, w, w * 0.66, w * 1.26, u * 2, a.seed, a.color);
      }
    for (const v of this.vassoi) v.flush();
    this.dust.flush();
    this.cuts.flush();
    this.light.flush();
    this.crumb.flush();
    this.stain.flush();
    this.rings.flush();
    if (this.kick > 0.004) {
      const cam = this.c.engine.cam,
        amount = this.kick * this.c.opt.shake * (this.c.opt.riduci ? 0.27 : 1);
      cam.rotation.x += sin(this.time * 93) * 0.015 * amount;
      cam.rotation.z += cos(this.time * 48) * 0.021 * amount;
      this.kick *= Math.exp(-dt * 6.7);
    }
  }
}
