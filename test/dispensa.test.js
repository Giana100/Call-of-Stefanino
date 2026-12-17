import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Incubo } from '../src/incubo.js';
import { FOOD, EQUIPMENT, PRODUCTS_BY_ID, Loadout } from '../src/sistemi/Dispensa.js';
import { CombatSystem } from '../src/sistemi/CombatSystem.js';
import { RoguelikeProgression } from '../src/sistemi/RoguelikeProgression.js';
import { stream } from '../src/sistemi/bilanciamento.js';
import { makePlayer } from '../src/player.js';
const V = (x, y, z) => new T.Vector3(x, y, z);
const opt = { fov: 76, shake: 1, bob: 1 };
function setup(wall) {
  const events = [],
    emit = (k, v) => events.push([k, v]);
  const engine = { scene: new T.Scene(), cam: new T.PerspectiveCamera() };
  const level = {
    ...engine,
    blocked: () => false,
    vault: () => null,
    surface: () => 0,
    alt: () => 0,
    hit(ray, m) {
      const dz = ray.direction.z,
        dy = ray.direction.y;
      const floor = dy < 0 ? -ray.origin.y / dy : Infinity;
      const w = wall && dz < 0 ? (-wall - ray.origin.z) / dz : Infinity;
      const t = Math.min(floor, w);
      if (t < 0 || t > m) return null;
      return { point: ray.at(t, V()), normal: t === w ? V(0, 0, 1) : V(0, 1, 0), distance: t };
    },
  };
  const game = new Incubo(engine, level, emit, {}, stream(44));
  game.start(9);
  game.waiting = 0;
  const run = new RoguelikeProgression({ emit }),
    loadout = new Loadout();
  const context = { emit, engine, level, game, run, loadout };
  const player = makePlayer(level, { play() {} }, EQUIPMENT, context);
  player.moveTo(0, 0, 0);
  const { s } = player;
  const combat = new CombatSystem(context);
  const add = (x = 0, z = -3, boss = null, kind = 0) => {
    const a = game.zombies.add(s, 9, boss, { x, z }, kind);
    a.birth = 1;
    a.age = 2;
    game.zombies.rig.sample(a, 0);
    return a;
  };
  const fire = (key, dir = V(0, 0, -1)) => {
    const item = PRODUCTS_BY_ID[key];
    loadout.pickup(item, player, run);
    player.equip(item.id, true);
    s.releasedPower = 1;
    return combat.fire(new T.Ray(V(0, 1.17, 0), dir.normalize()), s);
  };
  const tick = (t = 1) => {
    for (let j = 0; j < t * 60; j++) combat.tick(1 / 60, s);
  };
  return { combat, add, fire, game, player, s, loadout, tick, events, run, context };
}
test('Dispensa · 80 identità, strumenti ricaricabili, colpi e traiettorie finite, bersagli nella portata', () => {
  assert.equal(FOOD.length, 80);
  assert.equal(new Set(FOOD.map((t) => t.key)).size, 80);
  for (const t of FOOD) {
    const { add, fire, events, tick, combat } = setup();
    const a = add(0, t.key === 'pecorino' ? -5 : -1.62);
    fire(t.key);
    tick(5);
    assert.ok(events.some(([k]) => k === 'fireFood'));
    assert.ok(a.hp < a.maxHp, t.key + ' · impatto');
    assert.ok(!combat.shots.some((v) => v.live || !Number.isFinite(v.pos.length())));
  }
});
test('Muro · la schiacciatina rimbalza, la pala e il caffè non colpiscono oltre un muro', () => {
  const { add, fire, events, tick } = setup(1),
    a = add(0, -1.69);
  fire('pala');
  fire('caffe');
  const v = fire('schiaccio');
  tick(0.12);
  assert.equal(a.hp, a.maxHp);
  assert.ok(v.velocity.z > 0);
  assert.ok(events.some(([k]) => k === 'bounce'));
});
test('Aree, combo, scudo e boom di ritorno', () => {
  const { combat, add, fire, run, tick } = setup();
  const a = add(0, -1.65, null, 'muratore');
  combat.zone(V(0, 0, -2), 2, 2, 'soup', 4);
  tick(0.2);
  assert.ok(a.snare > 0);
  combat.zone(V(0, 0, -2), 2, 2, 'wine', 0);
  tick(0.1);
  assert.ok(a.confused > 0);
  for (let i = 0; i < 3; i++) {
    fire('salame');
    tick(0.31);
  }
  assert.equal(combat.combo, 3);
  run.shieldUp = true;
  fire('parmigiano');
  run.hurt(81);
  assert.equal(run.hp, 100);
  assert.equal(run.shield, 99);
  const v = fire('prosciutto');
  tick(0.74);
  assert.ok(v.back && v.velocity.z > 0);
  tick(1.1);
  assert.ok(!v.live);
});
test('Una sola catastrofe, Sirena → stordimento dei boss → ritorno della musica', () => {
  const { add, fire, loadout, tick, events } = setup(),
    a = add(0, -27),
    b = add(4, -30, { id: 'test', name: 'Boss' }),
    c = add(-40, -12, null, 'fame');
  fire('mortadella');
  assert.ok(loadout.consumed);
  assert.ok(!loadout.items.includes(PRODUCTS_BY_ID.mortadella.id));
  tick(2.9);
  assert.ok(!a.dead);
  tick(0.5);
  assert.ok(a.dead && c.dead && !b.dead && b.stun >= 8);
  tick(5.4);
  assert.deepEqual(
    events.map((e) => e[0]).filter((k) => ['siren', 'mortadella', 'musicBack'].includes(k)),
    ['siren', 'mortadella', 'musicBack'],
  );
});
test('Operatore · scivolata, salto potenziato, planata, scatti concatenati, caduta e scudo', () => {
  const { run, player, s } = setup();
  const move = (t, key) => {
    for (let j = 0; j < t * 120; j++) {
      player.update(1 / 120, key, opt);
      run.tick(1 / 120);
    }
  };
  const sprint = { forward: 1, sprint: 1 };
  move(1, sprint);
  player.press('crouch');
  move(0.3, sprint);
  assert.ok(s.slide > 0.8 && s.eye < 0.95);
  move(0.7, sprint);
  assert.ok(s.slide < 0.05 && s.posture === 0);
  for (const k of ['dash', 'speed', 'ghost', 'feather', 'double', 'jump']) run.upgrade(k);
  player.press('dash');
  const x = s.x;
  move(0.3, { right: true });
  assert.ok(s.x - x > 2.96 && run.dashes === 1 && run.timers.ghost > 0);
  player.press('dash');
  move(0.33, { left: true });
  assert.equal(run.dashes, 0);
  player.press('jump');
  move(0.335, { jump: true });
  assert.ok(!s.onGround && s.feet > 0.92);
  player.press('jump');
  move(0.36, { jump: true });
  assert.ok(s.feet > 1.8 && s.vertical >= -1.75 && s.airJumps === 1);
  player.press('jump');
  move(0.06, {});
  assert.ok(s.vertical < 0);
  move(0.8, {});
  assert.ok(s.onGround && s.airJumps === 0);
  run.shield = 70;
  player.equip(PRODUCTS_BY_ID.parmigiano.id, true);
  move(0.21, { aim: 1 });
  assert.ok(s.guarding && run.shieldUp);
  move(0.23, {});
  assert.equal(run.shieldUp, false);
  s.feet = 14;
  s.onGround = false;
  player.press('jump');
  move(2, {});
  assert.ok(s.onGround && run.hp < 100);
});
test('Rilascio dei ceci tostati, munizioni ordinarie infinite e superarma esaurita', () => {
  const { s, player, run, loadout } = setup();
  const tick = (fire) => player.update(1 / 60, { fire }, opt);
  player.equip(PRODUCTS_BY_ID.ceci.id, true);
  for (let i = 0; i < 60; i++) assert.equal(tick(1), null);
  assert.ok(tick(0) instanceof T.Ray && s.releasedPower === 1);
  run.timer('energy', 100);
  player.equip(PRODUCTS_BY_ID.uvetta.id, true);
  tick(1);
  assert.equal(s.ammo, 48);
  player.equip(PRODUCTS_BY_ID.mortadella.id, true);
  // L'energia infinita non deve consumare il lancio durante il cambio, né restituirlo dopo il clic.
  assert.equal(tick(1), null);
  assert.equal(s.ammo, 1);
  tick(0);
  assert.ok(tick(1) instanceof T.Ray);
  assert.equal(s.ammo, 0);
  loadout.consume(s.weapon);
  player.press('reload');
  assert.equal(s.reload, -1);
  for (let i = 0; i < 110; i++) tick(0);
  assert.equal(s.weapon, loadout.items[0]);
});

test('La scarica sceglie i vicini in vista e non passa oltre una casa', () => {
  const { add, fire, events } = setup(4.2);
  const a = add(0, -2.2),
    b = add(2.2, -2.9),
    d = add(1, -6.1);
  fire('lambrusco');
  assert(a.hp < a.maxHp && b.hp < b.maxHp);
  assert.equal(d.hp, d.maxHp);
  assert.equal(events.filter(([e]) => e === 'trace').length, 2);
});
test('Una pressione serve tre tortelli, niente quarta uscita o raffiche dopo un cambio', () => {
  const { s, player } = setup();
  player.equip(PRODUCTS_BY_ID.tortello.id, true);
  for (const fps of [30, 60, 120]) {
    const old = s.ammo;
    for (let i = 0; i < fps; i++) player.update(1 / fps, { fire: i === 0 }, opt);
    assert.equal(s.ammo, old - 3);
  }
  player.update(0.015, { fire: true }, opt);
  player.equip(1, true);
  const old = s.ammo;
  for (let i = 0; i < 60; i++) player.update(1 / 60, {}, opt);
  assert.equal(s.ammo, old);
});
test('Raffreddamento, legatura, infusione e fermentazione hanno effetti diversi', () => {
  const { add, fire, tick } = setup();
  const a = add(0, -3.35);
  a.hp = a.maxHp = 15000;
  fire('gelato');
  assert(a.snare > 0 && !a.frozen);
  fire('gelato');
  assert(a.frozen > 2);
  fire('miele');
  assert(a.honey > 0);
  fire('gorgonzola');
  tick(0.16);
  assert(a.ink);
  fire('balsamico');
  const val = a.hp;
  tick(0.9);
  assert(a.hp < val);
});
test('Impasto mobile, tortello a inseguimento e cavatappi seguono la propria traiettoria', () => {
  const { add, fire, tick } = setup();
  const a = add(0, -2.55);
  a.hp = a.maxHp = 30000;
  const b = fire('burrata');
  tick(0.26);
  assert.equal(b.target, a);
  a.x = 3.25;
  tick(0.04);
  assert.equal(b.pos.x, a.x);
  const spiral = fire('cavatappi');
  tick(0.136);
  assert(Math.abs(spiral.pos.x) > 0.06);
  const enemy = add(-3.1, -15);
  const v = fire('guidato');
  tick(0.14);
  assert.equal(v.target?.serialNo, enemy.serialNo);
  assert(v.velocity.x < 0);
  tick(3);
  assert(!b.live && !v.live);
});
test('Una mitologica non consuma le altre e non si può duplicare con una seconda pressione', () => {
  for (const w of FOOD.filter((t) => t.oneUse)) {
    const { s, add, fire, events, combat, tick, loadout } = setup();
    const a = add(0, -4);
    a.hp = a.maxHp = 60000;
    fire(w.key);
    combat.fire(new T.Ray(V(0, 1.1, 0), V(0, 0, -1)), s);
    assert.equal(events.filter(([k]) => k === 'fireFood').length, 1);
    assert(!loadout.items.includes(w.id));
    tick(1.6);
    if (w.key === 'forno') assert(a.baked > 1);
    if (w.key === 'lampredotto') assert(a.float > 0);
    if (w.key === 'sagra') assert(combat.attese.some((q) => q.live));
    tick(9);
    assert.equal(combat.feste.length, 0);
  }
});
test('Ottiche · ingrandimento geometrico, rientro e rotella entro i limiti', () => {
  const { player, s, context } = setup();
  for (const w of FOOD.filter((q) => q.zoom)) {
    player.equip(w.id, true);
    for (let i = 0; i < 60; i++) player.update(1 / 60, { aim: true }, opt);
    assert(Math.abs(s.magnification - w.zoom) < 0.01);
    s.zoomTarget = -4;
    for (let i = 0; i < 60; i++) player.update(1 / 60, { aim: true }, opt);
    assert(Math.abs(s.magnification - 1.5) < 0.01);
    for (let i = 0; i < 60; i++) player.update(1 / 60, {}, opt);
    assert.equal(s.magnification, 1);
  }
});
import { traiettorie } from '../src/dispensa/Lanci.js';
import { EffettiDispensa } from '../src/sistemi/EffettiDispensa.js';
test('Effetti · tutti i lanci in aria usano una geometria disponibile in locale e in cooperativa', () => {
  const { context: c, player, combat, fire, tick, s } = setup();
  Object.assign(c, { root: new T.Group(), floor: () => 0, opt: { shake: 0 }, player, combat });
  const fx = new EffettiDispensa(c);
  const keys = Object.keys(traiettorie);
  assert.deepEqual(Object.keys(fx.flying).sort(), keys.slice().sort());
  for (const key of keys) {
    combat.reset();
    const v = fire(key);
    tick(0.032);
    assert.ok(v.live, key);
    for (const coop of [
      null,
      { flights: { shots: [v], zones: [], feste: [], attese: [], catastrophe: 0 } },
    ]) {
      c.coop = coop;
      fx.tick(1 / 60, s);
      const m = fx.flying[key].mesh;
      assert.equal(m.count, 1, key);
      assert.ok(m.visible);
      assert.ok(m.geometry.attributes.position.count > 0);
      assert.ok(m.instanceMatrix.array.every(Number.isFinite), key);
    }
    c.coop = null;
    fx.reset();
    assert.equal(fx.flying[key].mesh.count, 0);
  }
});
