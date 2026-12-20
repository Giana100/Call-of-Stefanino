import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Mira, richiedeGesto } from '../src/alba/Mira.js';
import { EQUIPMENT, FOOD, PRODUCTS_BY_ID as P } from '../src/sistemi/Dispensa.js';
import { PlayerTraversalSystem } from '../src/sistemi/PlayerTraversalSystem.js';
import { Contorni, RAGGIO } from '../src/fisica/Contorni.js';
import { squadra } from './supporto12.js';
import { setup, opt } from './banco.js';

function campo(wall = false) {
  const c = setup(wall ? 3 : null);
  c.context.raycast = (ray, d) => c.context.level.hit(ray, d);
  c.loadout.inizia(c.context);
  const mira = new Mira(),
    o = { ...opt, combattimento: 2, aiutoMira: 0.56 };
  const guida = (keys = {}, dt = 1 / 60) => mira.tick(dt, c.context, keys, o);
  return { ...c, mira, guida, o };
}
test('Roguelike Auto · mira, proiettile, mouse prioritario e blocco della visuale', () => {
  for (const wall of [false, true]) {
    const { o, mira, guida, add, player, s, combat } = campo(wall);
    const dietro = add(0, 7);
    const laterale = add(0.68, -7);
    const pos = s.yaw;
    o.combattimento = 0;
    assert.deepEqual(guida(), {});
    assert.equal(s.yaw, pos);
    o.combattimento = 1;
    guida({ aim: true });
    assert.equal(s.yaw > pos, !wall);
    o.combattimento = 2;
    let colpi = 0;
    for (let i = 0; i < 100; i++) {
      const ray = player.update(1 / 60, guida(), o);
      if (ray) {
        colpi++;
        combat.fire(ray, s);
      }
    }
    assert.equal(dietro.hp, dietro.maxHp);
    assert.equal(colpi > 0, !wall);
    assert.equal(laterale.hp < laterale.maxHp, !wall);
    assert.equal(s.yaw > pos, !wall);
    mira.manuale();
    assert.deepEqual(guida({ forward: true }), { forward: true });
    assert.deepEqual(guida({ fire: true }), { fire: true });
  }
});
test('Mira · nessun monouso, grado mitologico o granata attivabile in automatico', () => {
  const { s, add, loadout: l, guida } = campo();
  add(0, -6);
  for (const w of FOOD.filter((a) => a.oneUse || a.throwable || a.rarity === 5)) {
    assert(richiedeGesto(w, l));
    s.weapon = w.id;
    s.ammo = 1;
    assert.deepEqual(guida(), {});
  }
  s.weapon = P.uvetta.id;
  l.levels.set(s.weapon, 5);
  assert(richiedeGesto(EQUIPMENT[s.weapon], l));
  assert.deepEqual(guida(), {});
});
test('Arma esaurita · cambio opzionale, slot mitologico ignorato e ricarica automatica', () => {
  const { loadout: l, s, guida, o, player: p } = campo();
  l.items.push(P.salame.id);
  s.mag[P.salame.id] = 1;
  s.ammo = 0;
  s.mag[s.weapon] = 0;
  guida();
  assert(s.reload >= 0);
  s.reload = -1;
  l.reserve[s.weapon] = 0;
  o.cambioAuto = true;
  l.levels.set(P.salame.id, 5);
  for (let i = 0; i < 60; i++) {
    guida();
    p.update(1 / 60, {}, o);
  }
  assert.equal(s.weapon, P.uvetta.id);
  l.levels.set(P.salame.id, 3);
  for (let i = 0; i < 90; i++) {
    guida();
    p.update(1 / 60, {}, o);
  }
  assert.equal(s.weapon, P.salame.id);
});
test('Acrobazie · quattro salti, scatto laterale in aria e planata a durata finita', () => {
  const { s, run: r, player: p, o } = campo();
  for (const k of ['double', 'double', 'double', 'falco', 'dash', 'piccione', 'luna']) r.upgrade(k);
  const passa = (n, k = {}) => {
    for (let i = 0; i < n; i++) {
      r.tick(1 / 60);
      p.update(1 / 60, k, o);
    }
  };
  for (let i = 0; i < 4; i++) {
    p.press('jump');
    passa(16);
    assert.equal(s.airJumps, i);
  }
  assert.ok(r.timers.falco > 2);
  assert.ok(s.feet > 3);
  const v = s.vertical;
  p.press('jump');
  passa(1);
  assert(s.vertical < v);
  p.press('dash');
  passa(2, { left: true });
  assert(s.vx < -12 && s.dashTime > 0);
  passa(77, { jump: true });
  assert(s.glideTime > 0 && s.glideTime <= 1.17);
  passa(150);
  assert(s.onGround);
  assert.equal(s.airJumps, 0);
});
test('Aviazione rurale · quattro salti non feriscono in piano, dal tetto conta il dislivello', () => {
  for (const hz of [30, 60, 120]) {
    for (const dislivello of [0, 1.5, 8]) {
      const { s, player: p, run: r, o, context: c, events } = campo();
      for (const k of [
        'canguro',
        'canguro',
        'canguro',
        'canguro',
        'canguro',
        'piccione',
        'double',
        'double',
        'shock',
      ])
        r.upgrade(k);
      assert(r.syn.rapace);
      let altezza = dislivello;
      c.level.alt = () => altezza;
      p.moveTo(0, 0, 0);
      const dt = 1 / hz;
      const passa = (n) => {
        for (let i = 0; i < n; i++) p.update(dt, {}, o);
      };
      for (let i = 0; i < 4; i++) {
        p.press('jump');
        passa(Math.round(hz * 0.35));
        assert.equal(s.airJumps, i);
        altezza = 0;
      }
      assert(s.feet - dislivello > 4);
      passa(2 * hz);
      assert(s.onGround);
      assert.equal(s.airJumps, 0);
      assert(events.some(([k]) => k === 'impulse'));
      assert.equal(
        r.hp < 100,
        dislivello > 3,
        'Salute ' + r.hp + ' · ' + hz + ' Hz · dislivello ' + dislivello,
      );
      if (dislivello > 3) assert(r.hp > 45, 'Restano solo i danni da caduta dal tetto');
    }
  }
});
test('Parete · contatto reale della capsula, tratto tangente, rimbalzo e ripristino dello scatto', () => {
  const { context: c, run: r, s, player: p, o } = campo();
  c.engine.contorni = new Contorni(() => 0, false);
  c.engine.roofs = { roof: () => -Infinity };
  c.engine.contorni.aggiungi({
    x: RAGGIO + 0.14,
    z: -2,
    w: 0.2,
    d: 25,
    h: 7,
    material: 'Muratura',
    kind: 'muro',
  });
  c.under = { vis: { hole: { value: { z: 0 } } }, hit: () => null };
  c.ladders = { cancel() {} };
  c.traversal = new PlayerTraversalSystem(c);
  for (const id of ['parete', 'molla', 'dash']) r.upgrade(id);
  p.press('jump');
  for (let i = 0; i < 33; i++) p.update(1 / 60, { jump: true, forward: true }, o);
  assert(s.corsaMuro > 0.3 && Math.abs(s.inclina) > 0.4);
  const avant = s.z;
  r.dashes = 0;
  r.timers.dash = 3;
  p.press('jump');
  p.update(1 / 60, { forward: true }, o);
  assert(s.vx < -5 && s.vertical > 5 && s.z < avant);
  assert.equal(s.rimbalzi, 1);
  assert.equal(r.dashes, 1);
});
test('Rete · assi analogici normalizzati, soste e perdita di connessione', () => {
  const { g, list, step } = squadra(1);
  const a = g.people[0];
  const push = (seq, stick) => a.input({ seq, stick, press: 0, mask: 1, pitch: 0, yaw: 0 });
  push(1, [0, 64]);
  step(3);
  assert.equal(a.keys.asseY, 64 / 127);
  assert(a.s.vz > -3);
  push(2, [0, 888]);
  step();
  assert.equal(a.keys.asseY, undefined);
  push(3, [127, 127]);
  step(6);
  assert(Math.hypot(a.s.vx, a.s.vz) <= 5.6);
  step(14);
  assert(!a.keys.forward && a.keys.asseX == null);
});
