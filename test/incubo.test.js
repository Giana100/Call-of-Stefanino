import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Incubo, BOSSES, BossManager } from '../src/incubo.js';
import { FlowField } from '../src/infettiNav.js';
const player = { x: 0, z: 0, yaw: 0, feet: 0 };
function seed(n = 33) {
  return () => ((n = Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function game(cfg = {}, blocked = () => false) {
  const events = [],
    scene = new T.Scene(),
    cam = new T.PerspectiveCamera();
  const g = new Incubo(
    { scene, cam },
    { alt: () => 0, blocked },
    (type, data) => events.push({ type, ...data }),
    cfg,
    seed(),
  );
  return { g, events, scene };
}
test('Dopo il tramonto · popolazione configurabile e rotazione senza ripetizioni', () => {
  const { g } = game();
  assert.deepEqual(
    [0, 60, 120, 600, 900, 1800].map((t) => g.director.capacity(t)),
    [7, 11, 17, 124, 210, 210],
  );
  assert.ok(g.director.interval(1, () => 0) > g.director.interval(600, () => 1));
  const bag = new BossManager(seed());
  let last;
  for (let pass = 0; pass < 8; pass++) {
    const chosen = BOSSES.map(() => bag.next().id);
    assert.equal(new Set(chosen).size, BOSSES.length);
    assert.notEqual(chosen[0], last);
    last = chosen.at(-1);
  }
});
test('Nav · aggiramento di un muro continuo, senza tagliare gli angoli', () => {
  const blocked = (x, z) => x > 1 && x < 2 && Math.abs(z) < 2;
  const field = new FlowField({ blocked });
  const a = { x: 4.25, z: 0.25 },
    p = { x: 0.25, z: 0.25 };
  field.update(0.02, p);
  assert.equal(field.clearLine(a.x, a.z, p.x, p.z), false);
  let detour = 0;
  for (let i = 0; i < 180; i++) {
    assert.ok(field.steer(a, p));
    const r = Math.hypot(a.tx - a.x, a.tz - a.z);
    if (r < 0.08) break;
    a.x += ((a.tx - a.x) * 0.08) / r;
    a.z += ((a.tz - a.z) * 0.08) / r;
    detour = Math.max(detour, Math.abs(a.z));
    assert.equal(blocked(a.x, a.z), false);
  }
  assert.ok(detour >= 2);
  assert.ok(Math.hypot(a.x - p.x, a.z - p.z) < 0.1);
});
test('Onorare gli ostacoli e raggiungere il miniboss anche con i bersagli in vista', () => {
  const { g, events } = game({ warningSeconds: 0.3 });
  g.start(239.65, 'campanaro');
  const aim = (a) => {
    const from = new T.Vector3(0, 1.64, 0);
    return new T.Ray(from, new T.Vector3(a.x, a.y + a.scale, a.z).sub(from).normalize());
  };
  g.update(0.04, player);
  const a = g.zombies.actors[0];
  assert.ok(a);
  assert.equal(g.hit(aim(a), 0.1, 200), null);
  assert.equal(g.hit(aim(a), 120, 500)?.killed, true);
  assert.equal(g.state.active, 0);
  g.update(0.05, player);
  assert.equal(g.state.phase, 'warning');
  for (let i = 0; i < 9; i++) g.update(0.05, player);
  assert.equal(g.state.phase, 'boss');
  assert.equal(g.state.boss.id, 'campanaro');
  assert.equal(g.hit(aim(g.state.boss), 190, 9000)?.boss, true);
  g.update(0.05, player);
  assert.equal(g.state.phase, 'hunt');
  for (let i = 0; i < 81; i++) g.update(0.1, player);
  assert.ok(g.state.active > 0);
  assert.equal(events.filter((e) => e.type === 'kill').length, 2);
  assert.equal(events.filter((e) => e.type === 'warning').length, 1);
  g.clear();
  assert.equal(g.zombies.count, 0);
  assert.equal(g.state.phase, 'idle');
});
test('Infetti · anteprima del doppio e verifiche di sei momenti della partita', () => {
  const { g, events, scene } = game();
  g.preview(0.06, { name: 'Stefanino', beard: 2, accessory: 1 }, [
    { x: 2, z: 4 },
    { x: -2, z: 2 },
  ]);
  assert.ok(g.zombies.rig.meshes.double.geometry.attributes.position.count > 5000);
  for (const [i, n] of [1, 5, 10, 15, 20, 30].entries()) {
    const id = BOSSES[i % BOSSES.length].id;
    g.start((n - 1) * 28, id);
    g.summon(id);
    for (let k = 0; k < 360; k++) g.update(1 / 30, player);
    assert.ok(Math.abs(g.state.seconds - (n - 1) * 28 - 12) < 1e-7);
    assert.equal(g.state.boss.id, id);
    assert.ok(g.state.active > 1 && g.state.active <= g.config.maxActive + 1);
    assert.ok(g.zombies.pool.length + g.zombies.actors.length === g.config.maxActive + 10);
    for (const a of g.zombies.actors) {
      assert.ok(Number.isFinite(a.x) && Number.isFinite(a.z) && Number.isFinite(a.yaw));
      assert.ok(a.walk < 350);
    }
    scene.traverse((o) => {
      if (o.isInstancedMesh && o.count > 0) {
        assert.ok(o.count <= o.instanceMatrix.count);
        assert.ok(o.instanceMatrix.array.every(Number.isFinite), o.name);
        assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), o.name);
      }
    });
  }
  assert.equal(events.filter((e) => e.type === 'boss').length, 6);
  assert.ok(events.some((e) => e.type === 'ability'));
  assert.ok(events.some((e) => e.type === 'damage' && e.amount > 0));
});

test('Nove divise del doppio · sagome finite, riuso della geometria e del pool', () => {
  const { g } = game();
  const poses = [{ x: 0, z: -5 }];
  const signatures = new Set();
  for (let outfit = 0; outfit < 9; outfit++) {
    const p = { outfit, hair: outfit % 3, accessory: outfit % 3, beard: outfit % 3 };
    g.preview(0.017, p, poses);
    const geometry = g.zombies.rig.meshes.double.geometry;
    const vertices = geometry.attributes.position;
    signatures.add(vertices.count);
    assert.ok(vertices.array.every(Number.isFinite));
    assert.ok(geometry.attributes.normal.array.every(Number.isFinite));
    g.preview(0.017, p, poses);
    assert.equal(g.zombies.rig.meshes.double.geometry, geometry);
    assert.equal(g.zombies.actors.length, 1);
  }
  assert.equal(signatures.size, 9);
  g.clear();
  assert.equal(g.zombies.pool.length, g.config.maxActive + 10);
});

test('Apocalisse · la folla resta sul tracciato del borgo e rispetta il budget di dettaglio', async () => {
  const { readFileSync } = await import('node:fs');
  const { gunzipSync } = await import('node:zlib');
  const { collisions } = await import('../src/territorio.js');
  const raw = gunzipSync(readFileSync(new URL('../assets/luco.bin', import.meta.url)));
  const offset = 12 + raw.readUInt32LE(0);
  const nav = raw.subarray(offset, offset + raw.readUInt32LE(4));
  const trees = collisions([]);
  const blocked = (x, z) => {
    const k = Math.floor((z + 850) * 2) * 4000 + Math.floor((x + 1000) * 2);
    return !!(nav[k >> 3] & (1 << (k & 7))) || trees(x, z);
  };
  const { g, events } = game({}, blocked);
  const p = { x: 68.35661, z: -137.95406, yaw: -0.776, feet: 0 };
  g.zombies.engine.cam.position.set(p.x, 1.68, p.z);
  g.start(889, 'campanaro');
  g.stress(p, seed(), 209);
  for (let frame = 0; frame < 480; frame++) {
    g.update(1 / 30, p);
    for (const a of g.zombies.actors) assert.equal(blocked(a.x, a.z), false);
    assert.ok(g.zombies.rig.visible.filter((a) => a.detail && !a.boss).length <= 11);
  }
  assert.ok(g.state.active >= g.config.maxActive);
  assert.ok(events.some((e) => e.type === 'damage'));
  const crowd = g.zombies.actors;
  for (let i = 0; i < crowd.length; i++) {
    const a = crowd[i];
    assert.ok(Math.hypot(a.x - p.x, a.z - p.z) > 0.5);
    for (let b of crowd.slice(i + 1)) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.38);
  }
});

test('La pressione non dipende dai superstiti. Tre sfide al minuto stabilito e poi Apocalisse', () => {
  const { g, events } = game();
  g.start(231, 'campanaro', {}, 319);
  for (const seconda of [240, 600, 900, 1020, 1140]) {
    if (seconda !== 240) g.update(0.033, player, seconda - 6 - g.state.seconds);
    while (g.state.seconds < seconda - 0.11) g.update(0.1, player);
    assert.equal(g.state.phase, 'warning');
    const presenti = g.zombies.count;
    g.update(0.1, player);
    assert.ok(g.zombies.count > presenti);
    assert.equal(g.state.phase, 'boss');
    const a = g.state.boss;
    assert.equal(a.ruolo, seconda < 900 ? 'mini' : seconda === 900 ? 'finale' : 'apocalisse');
    if (seconda === 240) continue;
    assert.ok(g.zombies.actors.some((b) => !b.dead && b.ruolo === 'mini'));
    a.dead = true;
    g.zombies.kill(a);
    assert.equal(g.state.finale, seconda >= 900);
    assert.ok(g.state.active >= 1);
  }
  for (const tipo of ['warning', 'boss']) assert.equal(events.filter((e) => e.type === tipo).length, 5);
  assert.equal(g.state.chapter, 8);
});
test('Il pool si ricicla e le uccisioni non anticipano le sfide', () => {
  const { g, events } = game();
  g.start(605);
  for (let k = 0; k < 1200; k++) {
    g.update(0.1, player);
    const a = g.zombies.actors.find((n) => !n.dead);
    if (!a) continue;
    g.zombies.rig.sample(a, g.zombies.time);
    const { u, v } = a.body.bones[2],
      from = u.clone().lerp(v, 0.5);
    from.z += 1.5;
    assert.ok(g.hit(new T.Ray(from, new T.Vector3(0, 0, -1)), 2, 1e5)?.killed, a.kind);
  }
  assert.ok(events.filter((e) => e.type === 'kill').length > 225);
  assert.equal(g.state.phase, 'hunt');
  assert.equal(g.defeated, 0);
  assert.equal(g.zombies.pool.length + g.zombies.actors.length, g.config.maxActive + 10);
});
