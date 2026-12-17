import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Incubo } from '../src/incubo.js';
import { INFECTED } from '../src/sistemi/ZombieAIController.js';
import { ZONES } from '../src/sistemi/LimbDamageSystem.js';
import { stream } from '../src/sistemi/bilanciamento.js';
const p = { x: 0, z: 0, feet: 0, yaw: 0 };
function setup() {
  const events = [];
  const g = new Incubo(
    { scene: new T.Scene(), cam: new T.PerspectiveCamera() },
    { blocked: () => false, alt: () => 0 },
    (k, v) => events.push([k, v]),
    {},
    stream(7),
  );
  g.start(12);
  g.waiting = 0;
  const z = g.zombies;
  function add(kind = 'paesano', x = 0, y = -4) {
    const a = z.add(p, 12, null, { x, z: y }, kind);
    a.birth = 1;
    a.age = 2;
    z.rig.sample(a, z.time);
    return a;
  }
  const tick = (n = 1) => {
    for (let i = 0; i < n; i++) g.update(1 / 60, p);
  };
  return { g, z, events, tick, add };
}
function from(a, key, dx = 0, dy = 0, dz = 1) {
  const axis = new T.Vector3(dx, dy, dz).normalize();
  const { u, v } = a.body.bones[key];
  return new T.Ray(u.clone().lerp(v, 0.5).addScaledVector(axis, 2), axis.negate());
}
test('Articolazioni · sei hitbox separate seguono la posa in movimento, critico e reazioni', () => {
  const { z, add, tick } = setup(),
    a = add();
  for (let f = 0; f < 30; f++) {
    tick();
    for (const [i, j, type] of [
      [0, 0, 'head'],
      [1, 2, 'torso'],
      [2, 4, 'rightArm'],
      [3, 6, 'leftArm'],
      [4, 8, 'rightLeg'],
      [5, 10, 'leftLeg'],
    ]) {
      const sign = i % 2 ? 1 : -1;
      const dirs =
        i === 0
          ? [[0, 1, 0]]
          : i === 1
            ? [
                [0, 0, -1],
                [0, 0, 1],
              ]
            : [
                [sign, 0, 0],
                [0, 0, -1],
                [sign, 0.2, 0.5],
                [sign, 0, -1],
              ];
      assert.ok(
        dirs.some((d) => z.hit(from(a, j, ...d), 2.5, 0)?.zone === type),
        type + ' fotogramma ' + f,
      );
    }
  }
  const hit = z.hit(from(a, 0, 0, 1, 0), 2.5, 10);
  assert.equal(hit.critical, true);
  assert.equal(hit.amount, 23);
  assert.ok(a.stun > 0);
  assert.equal(a.body.damage[0], 10);
});
test('Stato modulare · zoppia, strisciamento, trascinamento, morso e oggetti riutilizzabili', () => {
  const { g, z, add, tick, events } = setup(),
    a = add('muratore');
  const hit = (id, n) => z.limbs.apply(a, a.maxHp * n, id);
  hit(4, 0.2);
  assert.ok(a.limp && !a.crawl);
  hit(4, 0.27);
  tick(29);
  assert.ok(a.crawl);
  assert.equal(a.body.removed[4], 1);
  assert.ok(a.body.bones[2].u.y < 0.87);
  hit(5, 0.47);
  assert.ok(a.dragging);
  const b = add('contadino', 2, -5);
  z.limbs.apply(b, b.maxHp * 0.39, 2);
  assert.equal(b.armLoss, 1);
  z.limbs.apply(b, b.maxHp * 0.39, 3);
  assert.equal(b.bite, true);
  assert.ok(b.hp > 0);
  assert.ok(z.rig.physics.parts.filter((d) => d.active).length >= 4);
  const old = b.body.bones[0].u.y;
  z.limbs.apply(b, 1337, 1);
  tick(43);
  assert.ok(b.ragdoll?.active && b.ragdoll.bones[0].first.p.y < old);
  assert.equal(events.filter(([k]) => k === 'kill').length, 1);
  tick(71);
  assert.equal(z.rig.physics.parts.filter((r) => r.active).length, 0);
  const c = add('cento', 2, -5);
  assert.equal(c, b);
  assert.ok(!c.crawl && !c.bite && !c.ragdoll);
  for (const k in ZONES) assert.equal(c.body.damage[k], 0);
  g.clear();
  assert.ok(z.rig.physics.bodies.every((d) => !d.active));
});
test('Percezione · rumore, memorizzazione e ricerca, orda disaccoppiata, 14 sagome', () => {
  const { z, add, tick } = setup(),
    a = add('paesano', 0, -10);
  tick();
  assert.equal(a.intent, 'chase');
  z.director.signal({ x: 5, z: -9 }, 42, 'allarme', 3);
  tick(12);
  assert.equal(a.intent, 'listen');
  assert.equal(a.tx, 5);
  const actors = INFECTED.map((v, i) => add(v.id, 4 + i * 0.6, -7 - i * 0.74));
  tick(90);
  assert.equal(new Set(actors.map((o) => o.kind)).size, 14);
  assert.ok(new Set(actors.map((o) => o.walk)).size > 12);
  const food = actors[12],
    cloud = actors[7],
    veil = actors[8];
  z.limbs.apply(food, 15, 1, { food: true });
  assert.ok(food.grow > 0);
  z.limbs.apply(veil, 5, 2, { ink: 3 });
  assert.ok(!veil.translucent);
  z.limbs.apply(cloud, 1000, 1);
  assert.equal(z.ai.patches.length, 1);
  z.limbs.apply(a, 2, 1, { confuse: 2 });
  tick(15);
  assert.equal(a.intent, 'dazed');
});
test('Pool · 108 presenze simulate, 8 andature, 6 corse, 5 attacchi e cadute', () => {
  const { z, add, tick } = setup();
  for (let i = 0; i < 108; i++) add(i % 14, ((i % 12) - 5.5) * 1.31, -5 - Math.floor(i / 12) * 1.64);
  tick(71);
  assert.equal(z.count, 108);
  for (const [field, n] of Object.entries({ gait: 8, runStyle: 6, attackStyle: 5, fallStyle: 5 }))
    assert.equal(new Set(z.actors.map((a) => a[field])).size, n);
  for (const m of z.rig.root.children) {
    assert.ok(m.count <= m.instanceMatrix.count);
    assert.ok(m.instanceMatrix.array.every(Number.isFinite));
  }
});
