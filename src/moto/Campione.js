import * as T from 'three';
import { createViewmodel } from '../viewmodel.js';
import { campioneArma } from './Repertorio.js';
import { Corpo } from './Corpo.js';
import { Posa, padri, indice, wrap, smooth } from './Archivio.js';
import { V, passo } from './Appoggi.js';
import { Locomozione, stabilizza } from './Locomozione.js';
import { samplePasso } from './Passaggi.js';
import { PalcoOrda } from './PalcoOrda.js';
import { Caduta } from './Caduta.js';
const { PI, abs, cos, sin, min, max } = Math;
const u = V(),
  v = V(),
  a = V(),
  b = V(),
  q = new T.Quaternion(),
  up = V(0, 1),
  unit = V(1, 1, 1);
const joint = new T.Object3D();
const zones = [
  [0, 1, 0.153],
  [2, 2, 0.11],
  [4, 6, 0.064],
  [5, 7, 0.064],
  [6, 8, 0.05],
  [7, 9, 0.05],
  [10, 12, 0.088],
  [11, 13, 0.088],
  [12, 14, 0.064],
  [13, 15, 0.064],
  [4, 5, 0.091],
];
function helpers(parent) {
  const balls = new T.InstancedMesh(
    new T.SphereGeometry(1, 9, 6),
    new T.MeshBasicMaterial({ depthTest: false, transparent: true, opacity: 0.85 }),
    80,
  );
  const hit = new T.InstancedMesh(
    new T.CapsuleGeometry(1, 1, 3, 8),
    new T.MeshBasicMaterial({
      depthTest: false,
      transparent: true,
      opacity: 0.189,
      wireframe: true,
      color: 0xfe6049,
    }),
    zones.length,
  );
  const axis = new T.BufferGeometry();
  axis.setAttribute('position', new T.BufferAttribute(new Float32Array(6 * 92), 3));
  const lines = new T.LineSegments(
    axis,
    new T.LineBasicMaterial({ depthTest: false, color: 0x60dbff, transparent: true, opacity: 0.91 }),
  );
  for (let [i, h] of [hit, lines, balls].entries()) {
    h.frustumCulled = false;
    h.renderOrder = 20 + i;
    parent.add(h);
  }
  const c = new T.Color();
  function point(pos, r, col) {
    joint.position.copy(pos);
    joint.scale.setScalar(r);
    joint.quaternion.identity();
    joint.updateMatrix();
    balls.setMatrixAt(balls.count, joint.matrix);
    balls.setColorAt(balls.count++, c.set(col));
  }
  return {
    tick(pose, body, opt, enemy) {
      balls.count = 0;
      hit.count = 0;
      let j = 0;
      const pos = axis.attributes.position;
      const line = (a, b) => {
        pos.setXYZ(j++, a.x, a.y, a.z);
        pos.setXYZ(j++, b.x, b.y, b.z);
      };
      function get(t, i) {
        t.copy(pose.root);
        if (i) t.add(pose.v[i]);
        return t;
      }
      if (opt.skel) {
        for (let i = 0; i < 18; i++) {
          get(a, i);
          point(a, 0.014, 0xd9f6fd);
          if (padri[i] >= 0) line(a, get(b, padri[i]));
        }
      }
      if (opt.bones && enemy)
        for (const h of enemy.bones) {
          point(h.u, 0.009, 0x8cfbcc);
          point(h.v, 0.009, 0x8cfbcc);
          line(h.u, h.v);
        }
      if (opt.bones && body && !enemy) {
        const mesh = body.mesh;
        mesh.updateMatrixWorld(true);
        mesh.getWorldPosition(v);
        for (const bone of body.bones) {
          a.copy(bone.position);
          bone.parent.localToWorld(a);
          mesh.worldToLocal(a);
          point(a, 0.0067, 0x8cfbcc);
          if (bone.parent.isBone) {
            bone.parent.getWorldPosition(b);
            mesh.worldToLocal(b);
            line(a, b);
          }
        }
      }
      if (opt.ik) {
        for (const i of [8, 9, 14, 15, 16, 17]) {
          const h = i <= 9 ? 0xffaf47 : 0x87f08c;
          get(a, i);
          point(a, 0.029, h);
          if (i > 9) line(a, b.set(a.x, 0.006, a.z));
        }
      }
      if (opt.hit)
        for (const [j, [i, k, rad]] of zones.entries()) {
          let r = rad;
          if (enemy) {
            a.copy(enemy.bones[j].u);
            b.copy(enemy.bones[j].v);
            r = [0.139, 0.202, 0.18, 0.092, 0.095, 0.092, 0.095, 0.109, 0.105, 0.109, 0.105][j];
          } else {
            get(a, i);
            get(b, k);
          }
          const length = u.subVectors(a, b).length();
          if (length > 0.0001) q.setFromUnitVectors(up, u.normalize());
          else q.identity();
          joint.position.lerpVectors(a, b, 0.5);
          joint.scale.set(r, (length + r * 1.29) / 3, r);
          joint.quaternion.copy(q);
          joint.updateMatrix();
          hit.setMatrixAt(hit.count++, joint.matrix);
        }
      axis.setDrawRange(0, j);
      pos.needsUpdate = true;
      hit.instanceMatrix.needsUpdate = balls.instanceMatrix.needsUpdate = true;
      if (balls.instanceColor) balls.instanceColor.needsUpdate = true;
    },
  };
}
export class Campione {
  constructor(scene, profile) {
    this.scene = scene;
    this.profile = profile;
    this.g = new T.Group();
    scene.add(this.g);
    this.helpers = helpers(this.g);
    this.loco = new Locomozione();
    this.p = new Posa();
    this.back = new Posa();
    this.caduta = new Caduta();
    this.speed = 0;
    this.ik = 0;
    this.reset();
  }
  reset() {
    this.loco.reset();
    this.caduta.stop();
    this.last = null;
    this.previous = -1;
    this.mix = 0;
    this.elapsed = 0;
  }
  actor(spec) {
    if (this.spec === spec) return;
    this.spec = spec;
    if (spec.creature) {
      if (this.body) this.body.mesh.visible = false;
      (this.stage ??= new PalcoOrda(this.g, this.profile)).set(spec);
    } else {
      if (this.stage) this.stage.rig.hide();
      this.body?.dispose();
      this.body = new Corpo(spec.dress(this.profile), 0.11);
      this.g.add(this.body.mesh);
    }
    this.reset();
  }
  move(g, t, dt) {
    const k = g.mode,
      L = this.loco;
    const low = k === 'creep' || k === 'crouch',
      prone = k === 'prone' || k === 'crawl';
    let speed =
      {
        creep: 1.52,
        crawl: 1,
        side: 2.47,
        diag: 3.56,
        jog: 3.91,
        fwd: 2.28,
        back: 2.51,
        sprint: 6.95,
        start: 3.81 * smooth(t),
        stop: 3.5 * (1 - smooth(t)),
        cut: 3.37,
      }[k] || 0;
    const sprint = +(k === 'sprint'),
      angle = (g.dir * PI) / 4,
      cycle = passo(speed, +low, sprint);
    const time = g.seconds * t,
      dist = t * cycle;
    const s = {
      x: -sin(angle) * dist,
      z: cos(angle) * dist,
      vx: -sin(angle) * speed,
      vz: cos(angle) * speed,
      feet: 0,
      phase: t * 2 * PI,
      yaw: PI,
      pitch: 0,
      sprint,
      stamina: 1,
      ads: 0,
      crouch: +low,
      prone: +prone,
      slide: +(k === 'slide'),
      onGround: k !== 'jump',
    };
    const p = L.tick(dt, s, { entry: g, t });
    if (k === 'jump') p.root.y += sin(PI * t) * (g.n === 1 ? 0.834 : 0.678);
    this.p.copia(p);
  }
  startFall() {
    if (this.isFPS) this.p.leggi('xs_Neutral_ID', 0.1);
    this.caduta.start(this.p, 1, 0.73);
  }
  sample(g, t, dt, opt) {
    const p = this.p,
      back = this.back,
      c = this.caduta,
      body = this.body;
    if (g !== this.last || t < this.previous || t - this.previous > 0.22) {
      if (this.last && g !== this.last && opt.fade > 0) {
        back.copia(p);
        this.mix = 1;
      }
      c.stop();
      this.loco.reset();
    }
    this.last = g;
    this.previous = t;
    if (!c.active) this.elapsed += dt;
    this.isFPS = g.classe === 'Arsenale' && !c.active;
    this.g.visible = !this.isFPS;
    if (this.isFPS) {
      if (!this.vm) {
        this.vm = createViewmodel();
        this.vm.customize(this.profile);
        this.vmPoints = new T.Group();
        this.vm.scene.add(this.vmPoints);
        const shape = new T.SphereGeometry(1, 12, 6),
          paint = new T.MeshBasicMaterial({ color: 0xffbf46, depthTest: false, transparent: true });
        const blue = new T.MeshBasicMaterial({ color: 0x58ceff, depthTest: false, transparent: true });
        for (let j = 0; j < 6; j++) {
          const m = new T.Mesh(shape, j % 3 ? blue : paint);
          m.renderOrder = 56;
          m.scale.setScalar(7);
          this.vmPoints.add(m);
        }
        this.hands = [];
        for (const arm of this.vm.arms) {
          const obj = new T.SkeletonHelper(arm.hand);
          obj.material.depthTest = false;
          obj.material.transparent = true;
          obj.renderOrder = 54;
          this.vm.scene.add(obj);
          this.hands.push(obj);
        }
      }
      const input = campioneArma(g, t);
      this.vm.resize(opt.aspect);
      this.vm.update(dt, input);
      this.vmPoints.visible = opt.ik || opt.skel || opt.hit;
      this.vm.scene.updateMatrixWorld(true);
      for (let j = 0; j < 2; j++) {
        const { hand, elbow, wrist } = this.vm.arms[j];
        const [p, q, r] = this.vmPoints.children.slice(3 * j, 3 * j + 3);
        hand.getWorldPosition(p.position);
        q.position.copy(wrist);
        r.position.copy(elbow);
        p.visible = opt.ik || opt.hit;
        q.visible = r.visible = opt.skel;
        this.hands[j].visible = opt.bones;
      }
      return;
    }
    const args = { emotion: opt.expression || 'riposo' };
    const time = g.seconds * t;
    let forced = false;
    if (g.classe === 'Locomozione') this.move(g, t, dt);
    else if (g.classe === 'Orda' || g.classe === 'Boss') {
      if (!this.stage) {
        this.stage = new PalcoOrda(this.g, this.profile);
        this.stage.set({ id: 'paesano' });
      }
      this.stage.sample(p, g, t);
    } else if (g.classe === 'Attraversamento') samplePasso(p, g, t);
    else if (g.classe === 'Espressioni') {
      stabilizza(p.leggi('xs_Neutral_ID', t));
      args.emotion = g.mode;
      args.affect = smooth(t * 5) * smooth((1 - t) * 6);
      args.gazeX = 0.413 * sin(5 * t);
      args.gazeY = 0.357 * cos(11 * t);
    } else if (g.base) stabilizza(p.leggi(g.base, t, false));
    else p.leggi('xs_Neutral_ID', t);
    if (this.mix) {
      this.mix = max(0, this.mix - dt / max(0.001, opt.fade));
      p.interpola(back, smooth(this.mix));
    }
    if (c.active) c.tick(p, dt);
    if (this.spec.creature) {
      this.stage.show(p, g, t, opt);
      this.eyes = this.stage.eye;
      this.helpers.tick(p, null, opt, this.stage.actor.body);
    } else {
      body.pose(p, dt || 0.09, time, args);
      this.eyes = body.positions[2];
      this.helpers.tick(p, body, opt);
    }
  }
}
