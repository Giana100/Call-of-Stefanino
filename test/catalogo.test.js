import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import * as T from 'three';
import { ProgressionManager } from '../src/catalogo.js';
import { FOOD, EQUIPMENT } from '../src/sistemi/Dispensa.js';
import { LootManager } from '../src/arsenale.js';
import { makePlayer } from '../src/player.js';
import { createViewmodel } from '../src/viewmodel.js';
import { createEffects } from '../src/effetti.js';

test('Profilo · acquisizione unica, equipaggiamento, persistenza e recupero con dati corrotti', () => {
  let value = '{"found":[-2,0,0,99],"current":74,"record":500}';
  const disk = {
    getItem() {
      return value;
    },
    setItem(_, s) {
      value = s;
    },
  };
  const p = new ProgressionManager(disk);
  assert.deepEqual(p.data.found, [0, 22]);
  assert.equal(p.equip(14), false);
  assert.ok(p.discover(14));
  assert.equal(p.discover(14), false);
  assert.ok(p.equip(14));
  assert.equal(p.record(250), 500);
  assert.equal(new ProgressionManager(disk).data.current, 14);
  assert.equal(p.record(1023), 1023);
  assert.equal(new ProgressionManager(disk).data.record, 1023);
  value = '{';
  assert.deepEqual(new ProgressionManager(disk).data.found, [0, 22]);
});

test('Depositi · occlusione, interni e rimozione dopo la scoperta', () => {
  const p = new ProgressionManager(),
    engine = { scene: new T.Scene() };
  const barrier = (x, z) => Math.abs(x - 67) < 0.13 && z < 0;
  const loot = new LootManager(engine, { alt: () => 0, blocked: barrier }, p);
  assert.equal(loot.items.length, EQUIPMENT.filter((a) => Number.isFinite(a.x)).length);
  const item = loot.items[0];
  loot.update(0.016, { x: 68, z: item.z });
  assert.equal(loot.near, null);
  loot.update(0.016, { x: item.x, z: item.z, indoor: 1 });
  assert.equal(loot.near, null);
  for (const e of loot.items) {
    loot.update(0.016, e);
    assert.equal(loot.near.id, e.spec.id);
    p.discover(e.spec.id);
    loot.update(0.016, e);
    assert.equal(loot.near, null);
  }
  assert.equal(loot.draws[0].mesh.count, 0);
});

function firmaMateriale(mesh) {
  const m = mesh.material;
  return [
    m.type,
    m.customProgramCacheKey(),
    m.side,
    m.transparent,
    m.vertexColors,
    !!mesh.isInstancedMesh,
    !!mesh.instanceColor,
  ].join('/');
}

test('Le varianti per il caricamento restano separate dai kit e dalla scena anche cambiando qualità', () => {
  const vm = createViewmodel();
  const iniziali = vm.kits.slice();
  const campioni = vm.campioniArmi();
  assert.equal(campioni.parent, null);
  assert.equal(campioni.visible, false);
  assert.deepEqual(vm.kits, iniziali);
  const firme = new Set(campioni.children.map(firmaMateriale));
  const riserva = campioni.children.filter((m) =>
    m.material.customProgramCacheKey().includes('dispensa18.riserva'),
  );
  // La Riserva aggiunge una coppia opaca/trasparente col livello variabile.
  assert.deepEqual(riserva.map((m) => m.material.transparent).sort(), [false, true]);
  assert.equal(firme.size, 9);
  const smontati = [];
  for (const mesh of campioni.children)
    mesh.material.addEventListener('dispose', () => smontati.push(mesh.name));
  for (const misura of [512, 2048, 4096, 1024]) {
    vm.regola(misura);
    assert.equal(vm.campioniArmi(), campioni);
    assert.equal(vm.kits.filter(Boolean).length, 0);
  }
  assert.deepEqual(smontati, []);
});

test('84 modelli con geometria distinta, ispezione animata, carica e ripristino', () => {
  const vm = createViewmodel(),
    seen = new Set();
  const pronti = new Set(vm.campioniArmi().children.map(firmaMateriale));
  const level = { cam: new T.PerspectiveCamera(), alt: () => 0, blocked: () => false, hit: () => null };
  const audio = { play() {} };
  const player = makePlayer(level, audio, EQUIPMENT);
  const opt = { fov: 69, shake: 0.75, bob: 0.7 };
  for (const l of FOOD) {
    player.equip(l.id, true);
    const s = player.s;
    assert.equal(s.maxAmmo, l.capacity);
    assert.equal(s.ammo, l.capacity);
    player.press('inspect');
    for (let i = 0; i < 28; i++) {
      player.update(1 / 30, {}, opt);
      vm.update(1 / 30, s);
    }
    assert.ok(s.inspect > 0 && s.inspect < 1);
    const root = vm.kits[l.id].root;
    assert.ok(root.visible);
    const digest = createHash('sha256');
    root.traverse((o) => {
      if (!o.geometry) return;
      assert(pronti.has(firmaMateriale(o)), l.name + ' · materiale non preparato ' + o.name);
      const p = o.geometry.attributes.position.array;
      assert.ok(p.every(Number.isFinite));
      digest.update(p);
    });
    seen.add(digest.digest('hex'));
    let ray = player.update(0.04, { fire: true }, opt);
    if (l.carica) ray = player.update(0.04, {}, opt);
    assert.ok(ray);
    assert.equal(s.ammo, l.capacity - Number(l.oneUse || l.renewable));
    vm.update(0.04, s);
    assert.ok(vm.muzzle.toArray().every(Number.isFinite));
    player.press('reload');
    for (let j = 0; j < 251; j++) player.update(1 / 30, {}, opt);
    assert.equal(s.ammo, l.oneUse ? 0 : l.capacity);
  }
  assert.equal(seen.size, 84);
});

test('Nessun segno sospeso su infetti e nessun effetto residuo alla nuova partita', () => {
  const fx = createEffects(new T.Scene(), () => 0, { play() {} });
  const cam = new T.PerspectiveCamera();

  fx.hit(new T.Vector3(0, 0, -10), new T.Vector3(0, 0, 1), 'Infetto');
  for (let i = 0; i < 60; i++) fx.update(0.09, {}, cam);
  assert.ok(fx.root.children.every((e) => !e.visible));
  fx.hit(new T.Vector3(0, 0, -9), new T.Vector3(0, 0, 1), 'Pietra');
  fx.update(0.016, {}, cam);
  assert.ok(fx.root.children.some((e) => e.visible));
  fx.reset();
  assert.ok(fx.root.children.every((e) => !e.visible));
  fx.dispose();
});

test('Il nuovo catalogo recupera gli indici della versione precedente e la scelta attiva', () => {
  const found = [0, 1, 12, 2, 4, 3, 7, 8, 13, 6, 9, 5, 11, 14, 10];
  const data = { found, current: 12, record: 357 };
  const p = new ProgressionManager({
    getItem(key) {
      assert.equal(key, 'luco.scoperte.2');
      return JSON.stringify(data);
    },
  });
  assert.deepEqual(p.data, { ...data, found: [0, 22, ...found.slice(2)] });
  assert.equal(new Set(FOOD.map((l) => l.name)).size, 84);
  for (const i of p.data.found) assert.equal(EQUIPMENT[i].id, i);
});
