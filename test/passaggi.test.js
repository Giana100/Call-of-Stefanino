import test from 'node:test';
import assert from 'node:assert/strict';
import { spazio } from '../net/Spazio.js';
import { InteractionManager } from '../src/sistemi/InteractionManager.js';
import { Passaggi, indiceStrada } from '../src/sistemi/Passaggi.js';
import { stream } from '../src/sistemi/bilanciamento.js';
import { FlowField } from '../src/infettiNav.js';

test("Luco · equivalenza dell'indice con le collisioni continue, inclusi androni, loggia e strettoia", () => {
  const { engine, level } = spazio(),
    rand = stream(77497);
  let clear = 0,
    blocked = 0;
  for (const [cx, cz, r] of [
    [0, 0, 476],
    [-156, 122, 58],
    [-259, 30, 8],
    [-255, -13, 10],
    [136, -106, 16],
    [0, 0, 1030],
  ]) {
    for (let j = 0; j < 14000; j++) {
      const x = cx + (2 * rand() - 1) * r,
        z = cz + (2 * rand() - 1) * r;
      const hit = !!level.blocked(x, z);
      if (hit) blocked++;
      else clear++;
      assert.equal(!!engine.street(x, z), hit, x + ' ' + z);
    }
  }
  assert.ok(clear > 3500 && blocked > 3500);
  const room = {
    outdoor: [],
    inside: false,
    blocked() {
      return this.inside;
    },
  };
  const f = indiceStrada(new Uint8Array(1800000), [], room);
  assert.ok(!f(-898.42, 214.1));
  room.inside = true;
  assert.ok(f(-898.42, 214.1));
});
test('Luco · percorsi e urti sugli arredi mobili, ante, dislivelli e attraversamenti diagonali', () => {
  const c = { engine: { street: () => false }, level: { alt: () => 0 }, under: { portals: [] } };
  const m = (c.interactions = new InteractionManager(c)),
    rand = stream(10041);
  for (let i = 0; i < 49; i++) {
    const turn = 6.28 * rand();
    m.add({
      x: (rand() - 0.5) * 26,
      z: (rand() - 0.5) * 26,
      y: i % 4 ? 0 : 2.8,
      n: Math.sin(turn),
      m: Math.cos(turn),
      w: 0.08 + rand() * 1.1,
      h: 1.22,
      d: 1.92 * rand(),
      solid: true,
      layer: i % 5 ? 0 : -1,
      pad: i % 9 ? undefined : 0.06,
      force: i % 6 ? null : (a) => a.touch++,
    });
  }
  m.local = m.solids;
  const indexed = new Passaggi(c),
    fallback = new FlowField({ blocked: (x, z) => m.pathBlocked(x, z, 0) });
  for (let round = 0; round < 5; round++) {
    indexed.refresh();
    for (let i = 0; i < 3200; i++) {
      const x = 32 * (rand() - 0.5),
        z = 32 * (rand() - 0.5);
      const a = { y: rand() * 2, touch: 0 },
        b = { ...a };
      assert.equal(indexed.blocked(x, z, a), m.blocked(x, z, 0, b.y, b));
      assert.equal(a.touch, b.touch);
      assert.equal(indexed.blocked(x, z), m.pathBlocked(x, z, 0));
      if (i % 8 === 0) {
        const X = i % 56 === 0 ? x : x + (rand() - 0.5) * 17,
          Z = i % 40 === 0 ? z : z + (rand() - 0.5) * 17;
        assert.equal(indexed.line(x, z, X, Z), fallback.clearLine(x, z, X, Z));
      }
    }
    for (const o of m.solids) {
      o.x += 1.12;
      o.z -= 0.9;
      o.ghost = rand() < 0.05;
      o.disabled = rand() < 0.07;
    }
  }
});
import { ZombieAIController } from '../src/sistemi/ZombieAIController.js';
import { ZombieManager } from '../src/incubo.js';
import * as T from 'three';
test('Orda · ripartizione delle ricerche su più tick, limiti di ritardo e rientro immediato', () => {
  const actors = Array.from({ length: 200 }, (_, i) => ({
    playerDistance: [12, 22, 51, 105, 188][i % 5],
    step: 0,
    simulation: 0,
  }));
  const ai = new ZombieAIController({ actors });
  ai.think = (a) => {
    a.step = 1;
    a.first = clock;
  };
  let clock = 0;
  for (; clock < 0.4; clock += 1 / 60) {
    ai.tick(1 / 60, {});
    for (const a of actors) {
      a.step -= 1 / 60;
      ai.schedule(a, {});
    }
    if (!clock) {
      assert.deepEqual([...ai.tiers], [40, 40, 40, 40, 40]);
      assert.ok(ai.delayed > 100);
    }
  }
  for (const a of actors) {
    assert.ok(a.first <= 0.05 + a.simulation * 0.035 + 1 / 60);
    if (!a.simulation) assert.equal(a.first, 0);
  }
  actors.at(-1).playerDistance = 3;
  ai.schedule(actors.at(-1), {});
  assert.equal(actors.at(-1).first, clock);
});
test('Navigazione · la maschera scorre come una ricerca completa dopo rotazioni di percorso e teletrasporti', () => {
  const level = {
      blocked: (x, z) => Math.sin(x * 0.4 + z * 1.62) > 0.862 || Math.cos(z * 2.2 - x) > 0.993,
    },
    rand = stream(824);
  const rolling = new FlowField(level),
    full = new FlowField(level);
  for (let i = 0; i < 45; i++) {
    const p = { x: (rand() - 0.5) * 14 + Math.floor(i / 13) * 211, z: (rand() - 0.5) * 32 };
    rolling.update(0.26, p);
    full.clear();
    full.update(0.26, p);
    assert.equal(rolling.length, full.length);
    assert.deepEqual(rolling.cost, full.cost);
  }
});
test('Orda · 5 livelli visivi, scheletro fisico completo anche in lontananza e zoom', () => {
  const cam = new T.PerspectiveCamera(72, 16 / 9, 0.06, 500);
  const z = new ZombieManager(
    { scene: new T.Scene(), cam },
    { alt: () => 0, blocked: () => false },
    () => {},
    stream(91),
    12,
  );
  const p = { x: 0, z: 0, yaw: 0 };
  const actors = [5, 16, 36, 77, 123].map((d) => z.add(p, 4, null, { x: 0, z: -d }, 0));
  for (const a of actors) {
    a.birth = 1;
    a.age = 4;
  }
  z.rig.draw(actors, p, 4);
  assert.deepEqual(z.rig.counts, [1, 1, 1, 1, 1]);
  let last = Infinity;
  for (let i = 2; i < 5; i++) {
    const m = z.rig.meshes['sagoma' + i];
    assert.ok(m.count >= 6 && m.count * m.geometry.index.count < last);
    last = m.count * m.geometry.index.count;
    for (let j = 0; j < 16 * m.count; j++) assert.ok(Number.isFinite(m.instanceMatrix.array[j]));
    const a = actors[i];
    z.rig.sample(a, 4);
    assert.equal(a.body.time, 4);
    assert.equal(a.body.bones.length, 11);
    assert.equal(a.body.z, a.z);
  }
  cam.fov = 15;
  z.rig.draw(actors, p, 4.1);
  assert.equal(z.rig.counts[4], 0);
  assert.equal(z.rig.counts[3], 0);
});
