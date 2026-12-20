import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RoguelikeProgression as Run } from '../src/sistemi/RoguelikeProgression.js';
import { PowerUpManager, POWER_UPS } from '../src/sistemi/PowerUpManager.js';
import { stream, RARITIES } from '../src/sistemi/bilanciamento.js';
import { capitolo, pericolo, tenebra, orologio, percorso, statoIniziale } from '../src/alba/Tempo.js';
import { DONI, SEGNI } from '../src/alba/Doni.js';
import { CIMELI } from '../src/alba/Cimeli.js';
import { COMBINAZIONI } from '../src/sistemi/SynergyManager.js';
import { ShopManager } from '../src/sistemi/ShopManager.js';
import { setup, V } from './banco.js';
import { squadra } from './supporto12.js';
import { unpack } from '../src/online/Pacchetti.js';

test('Alba · tempo, pericolo continuo ed esito persistente', () => {
  assert.equal(orologio(599.999), '09:59');
  assert.equal(orologio(9102), '151:42');
  assert.deepEqual(
    [0, 120, 240, 360, 480, 600, 720, 899, 900, 1200].map((t) => capitolo(t)),
    [0, 1, 2, 3, 4, 5, 6, 6, 7, 7],
  );
  for (let t = 1; t < 1800; t++) {
    assert.ok(tenebra(t) >= tenebra(t - 1));
    assert.ok(pericolo(t) > pericolo(t - 1) && pericolo(t) - pericolo(t - 1) < 0.05);
  }
  const s = statoIniziale(901);
  assert(!percorso(s, 1));
  s.finale = true;
  assert(!percorso(s, '2'));
  assert(percorso(s, 3));
  s.seconds++;
  assert(percorso(s, 2));
  assert.equal(s.secondaAlba, 901);
  s.estratto = true;
  assert(!percorso(s, 2));
});
test('Alba · centomila carte di ogni campione, Fortuna, mani senza doppioni', () => {
  assert.equal(new Set(POWER_UPS.map((a) => a[0])).size, POWER_UPS.length);
  assert.equal(new Set(DONI.map((a) => SEGNI[a[4]])).size, DONI.length);
  for (const [, name, mx, , , f] of DONI) {
    for (let i = 1; i <= mx; i++) {
      assert.match(f(i), /\d/, name);
      assert.notEqual(f(i - 1), f(i), name);
    }
  }
  const stats = [0, 10].map((n) => {
    const pm = new PowerUpManager(stream(8398));
    pm.ranks.luck = n;
    const hist = [0, 0, 0, 0, 0, 0];
    for (let i = 0; i < 20000; i++) {
      const q = pm.deal();
      assert.equal(new Set(q.map((x) => x.id)).size, 5);
      for (const v of q) hist[v.rarity]++;
    }
    return hist.map((i) => i / 1000);
  });
  for (let i = 0; i < 6; i++) {
    assert.ok(Math.abs(stats[0][i] - RARITIES[i].weight) < (i >= 4 ? 0.1 : 0.65));
    if (i >= 2) assert.ok(stats[1][i] > stats[0][i]);
  }
});
test('Alba · cumulo, bonus boss e scoperta simultanea, 120 livelli senza perdite', () => {
  const r = new Run({ random: stream(315) });
  for (let i = 0; i < 120; i++) r.gain(r.threshold);
  const main = r.deal();
  r.reward('boss', {}, false);
  assert.equal(r.pending.length, 121);
  assert.equal(r.deal(), main);
  let n = 0;
  while (r.pending.length) {
    const h = r.deal();
    if (++n === 2) assert.ok(h.special);
    assert.equal(new Set(h.cards.map((x) => x.id)).size, 5);
    assert.ok(r.choose(n % 5));
  }
  assert.equal(n, 121);
  assert.equal(r.level, 121);
  assert.equal(r.deal(), null);
  assert.ok(r.storia.length >= 121);
});
test('Alba · progressione di riferimento a piedi, ritmo variabile e cristalli raccolti al 78%', () => {
  let n = 0;
  const gr = stream(1987),
    r = new Run({
      random: stream(14),
      emit: (k, v) => {
        if (k === 'orb' && gr() < 0.78) r.gain(v.xp, v.kind !== 'boss');
      },
    });
  const attesi = {
    30: [2, 3],
    60: [4, 5],
    180: [8, 12],
    300: [15, 20],
    600: [30, 40],
    900: [45, 60],
    1800: [80, 130],
  };
  for (let t = 1; t <= 1800; t++) {
    const m = t / 60;
    n += 1 / (4.5 / (1 + 0.06 * m * m) + 0.31);
    r.tick(1);
    r.esplora(1, { x: (t * 2.3) % 660, z: Math.trunc(t / 288) * 34 });
    if (t === 240 || t === 600 || t === 900) r.killed({ boss: true });
    while (n >= 1) {
      n--;
      r.killed({ tier: gr() < Math.min(0.56, m * 0.035) ? 'special' : 'common' });
    }
    if (attesi[t]) assert.ok(r.level >= attesi[t][0] && r.level <= attesi[t][1], t + 's, LV ' + r.level);
  }
});
test('Cimeli · limiti, formule, sinergie e sconto compreso in bottega', () => {
  const r = new Run({ random: stream(96) }),
    shop = new ShopManager(r);
  r.hp = 25;
  r.oggetto('idromiele');
  assert.equal(r.hp, 80);
  assert.equal(shop.price({ price: 100 }), 100);
  r.oggetto('tessera');
  assert.equal(shop.price({ price: 100 }), 85);
  r.upgrade('valeri');
  assert.equal(shop.price({ price: 100 }), 79);
  for (const x of CIMELI) {
    while (r.oggetto(x.id)) assert.ok(r.cimeli[x.id] <= x.max);
    assert.equal(r.cimeli[x.id], x.max);
  }
  for (const [k] of POWER_UPS) r.upgrade(k);
  for (const { id } of COMBINAZIONI) assert.equal(r.syn[id], true, id);
  assert.ok(r.durataPlanata > 6 && r.frequenza > 1.6);
  assert(r.corazza > 400);
  assert.ok(r.freeRolls > 1);
  assert.ok(r.storia.length > POWER_UPS.length);
  assert(!new Run().cimeli.idromiele);
});
test('Prodigi · vortice, gelo, lava, gorgonzola e ritorni rispettano muri e piani', () => {
  for (const wall of [null, 1.5]) {
    const { add, combat, run: r, s, events } = setup(wall);
    for (const k of [
      'gorgonzola',
      'lava',
      'zeus',
      'gelo',
      'domino',
      'rimpallo',
      'tornado',
      'diluvio',
      'candela',
    ])
      r.upgrade(k);
    const a = add(0, -2.8),
      b = add(0.3, -3.9),
      alto = add(0, -0.6);
    a.hp = a.maxHp = b.hp = b.maxHp = 5000;
    alto.layer = -1;
    const old = alto.hp;
    s.vx = 8;
    s.sprint = 1;
    combat.prodigi.tick(1 / 30, s);
    assert.equal(alto.hp, old);
    assert.equal(a.hp < 5000, !wall);
    assert.equal(!!a.frozen, !wall);
    assert.equal(!!events.find((e) => e[1]?.tipo === 'zeus'), !wall);
    assert.equal(combat.prodigi.scie.length, 1);
    r.rng = () => 0;
    combat.prodigi.ucciso({ x: 0, y: 0, z: -1, layer: 0 });
    assert.equal(combat.prodigi.coda.length, 1);
    const prev = b.hp;
    combat.prodigi.tick(0.18, s);
    assert.equal(combat.prodigi.coda.length, 0);
    assert.equal(b.hp < prev, !wall);
    combat.prodigi.rimbalza({ point: V(0, 0.8, -0.8), actor: a }, { key: 'uvetta' }, 45, new Set([a]));
    assert.equal(b.hp < prev, !wall);
  }
});
test('Cooperativa · effetti veri sul server, dati personali anche dopo un pacchetto completo', () => {
  const { g, step, list } = squadra(2);
  const a = g.people[0],
    r = a.c.run;
  r.oggetto('coop');
  r.upgrade('canguro');
  r.upgrade('piccione');
  r.upgrade('zeus');
  const mob = g.z.add(a.s, 5, null, { x: a.s.x + 0.45, z: a.s.z + 0.22 });
  mob.hp = mob.maxHp = 350;
  mob.birth = 1;
  step(2);
  assert.ok(mob.hp < 350);
  assert.ok(r.stat.danno > 0);
  g.snapshot(a.p, true);
  const u = unpack(list[0].buf.slice().buffer).you;
  assert.equal(u.cimeli.coop, 1);
  assert.equal(u.lv.zeus, 1);
  assert.equal(g.people[1].c.run.lv.zeus, 0);
  assert(r.syn.rapace);
});

test('Alba · cristalli in eccesso, frazioni conservate e ricompense piene lontano dall’orda', () => {
  const r = new Run({ random: stream(9217) });
  r.time = 30;
  r.level = 8;
  assert.equal(r.gain(3, true), 0);
  assert(r.frazione > 0 && r.frazione < 1);
  for (let i = 0; i < 20; i++) r.gain(3, true);
  assert(r.xp > 0 && r.xp < 4);
  const resto = r.frazione;
  assert.equal(r.gain(13), 13);
  assert.equal(r.frazione, resto);
  r.time = 200;
  assert.equal(r.gain(3, true), 3);
  r.upgrade('scholar');
  assert.equal(r.gain(10, true), 11);
});
test('Alba · concatenazioni e raccolta del 100% con forti bonus non esauriscono le carte', () => {
  const r = new Run({
    random: stream(399),
    emit: (k, v) => {
      if (k === 'orb') r.gain(v.xp, v.kind !== 'boss');
    },
  });
  for (let t = 1; t <= 1800; t++) {
    r.tick(1);
    r.esplora(1, { x: t * 3, z: t / 2 });
    for (let i = 0; i < (Math.floor(t / 83) % 10) + 1; i++) {
      if (t >= 80 || (i === 0 && t % 2 === 0)) r.killed({ tier: i % 2 ? 'common' : 'special' });
    }
    if (t === 240 || t === 600 || t === 900) r.killed({ boss: true });
    if (t % 120 === 0) r.upgrade('scholar');
    if (t === 600) assert(r.level >= 30 && r.level <= 40, r.level);
    if (t === 900) assert(r.level >= 45 && r.level <= 60, r.level);
  }
  assert(r.level >= 80);
  assert.equal(r.pending.length, r.level - 1 + 3);
});
