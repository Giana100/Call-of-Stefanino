import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Ray, Group } from 'three';
import { setup, V } from './banco.js';
import { PRODUCTS_BY_ID, FOOD } from '../src/sistemi/Dispensa.js';
import { creaScultura } from '../src/dispensa/Modello.js';
import { maniere, repertorio } from '../src/moto/Repertorio.js';
import { dimostra, risistema, squadra, assettoDado } from '../src/moto/Meccanismi.js';
import { aspetto, configura } from '../src/brigata/Aspetto.js';
import { createViewmodel } from '../src/viewmodel.js';

function banco(k, muro) {
  const b = setup(muro);
  b.player.equip(PRODUCTS_BY_ID[k].id, true);
  function sparo(serie = 1, dir = V(0, 0, -1)) {
    b.s.serie = serie;
    b.s.shots++;
    return b.combat.fire(new Ray(V(0, 1.17, 0), dir.normalize()), b.s);
  }
  return { ...b, sparo };
}
test('Pistacchio · due gusci su due infetti visibili, nessuno attraverso il muro', () => {
  const { add, sparo, events } = banco('pistacchio', 4);
  const a = add(),
    b = add(1, -3),
    c = add(-1.2, -3),
    d = add(0, -4.42),
    e = add(1.72, -3);
  sparo();
  for (const m of [a, b, c]) assert.ok(m.hp < m.maxHp);
  assert.equal(d.hp, d.maxHp);
  assert.equal(e.hp, e.maxHp);
  assert.equal(events.filter((x) => x[0] === 'trace').length, 3);
  const dietro = banco('pistacchio', 1),
    z = dietro.add(0, -1.81);
  dietro.sparo();
  assert.equal(z.hp, z.maxHp);
});
test('Rigatoni · il quarto passa attraverso tre infetti ma si ferma sulla muratura', () => {
  for (const [n, m, attesi] of [
    [3, 0, 1],
    [4, 0, 3],
    [12, 5.3, 2],
  ]) {
    const { add, sparo } = banco('rigatoni', m);
    const fila = [-3, -4.5, -6, -7.5].map((z) => add(0, z));
    sparo(n);
    assert.equal(fila.filter((a) => a.hp < a.maxHp).length, attesi);
  }
});
test('Pastina · nove stelline nella stessa raffica rallentano il gruppo', () => {
  const { add, sparo } = banco('pastina');
  add();
  const a = add(1.36, -3);
  sparo(8);
  assert.equal(a.hp, a.maxHp);
  sparo(9);
  assert.ok(a.hp < a.maxHp && a.snare > 0);
});
test('Uvetta · cinque chicchi consecutivi, interruzione per errore, ritardo e sostituzione del bersaglio', () => {
  const { add, sparo, tick } = banco('uvetta');
  const a = add(),
    b = add(1.53, -3);
  a.hp = a.maxHp = 4000;
  for (let i = 0; i < 4; i++) sparo();
  sparo(1, V(1, 0, 0));
  sparo();
  assert.equal(b.hp, b.maxHp);
  tick(0.61);
  for (let i = 0; i < 4; i++) sparo();
  assert.equal(b.hp, b.maxHp);
  a.serialNo += 100;
  for (let i = 0; i < 4; i++) sparo();
  assert.equal(b.hp, b.maxHp);
  sparo();
  assert.ok(b.hp < b.maxHp && b.impulseX < 0 && b.snare > 0);
});
test('Spara Fagioli · le tre bolle arrivano in tempi e a distanze distinte', () => {
  const { add, sparo, tick, events } = banco('fagioli');
  add();
  const a = add(2.36, -3);
  sparo(7);
  tick(0.71);
  assert.equal(events.filter((x) => x[0] === 'blast').length, 0);
  sparo(8);
  tick(0.16);
  assert.equal(events.filter((x) => x[0] === 'blast').length, 1);
  tick(0.22);
  assert.equal(events.filter((x) => x[0] === 'blast').length, 2);
  assert.equal(a.hp, a.maxHp);
  tick(0.31);
  assert.ok(a.hp < a.maxHp);
  assert.deepEqual(
    events.filter((x) => x[0] === 'blast').map((x) => x[1].r),
    [1.25, 1.99, 2.84],
  );
});
test('Espresso e Vinsanto · fiato e brindisi solo a segno e senza superare il massimo', () => {
  const { add, sparo, s } = banco('caffe');
  s.stamina = 0.98;
  sparo();
  assert.equal(s.stamina, 0.98);
  add();
  sparo();
  assert.equal(s.stamina, 1);
  for (let [ads, y, n] of [
    [0, 0.26, 0],
    [1, 0, 0],
    [1, 0.26, 5],
  ]) {
    const b = banco('vinsanto');
    b.s.ads = ads;
    b.add();
    b.run.hp = 34;
    b.sparo(1, V(0, y, -3));
    assert.equal(b.run.hp, 34 + n);
  }
});

import { Manualita } from '../src/moto/Manualita.js';
import { GRIPS } from '../src/sistemi/AnimationController.js';
function movimenti(rig, kit, params) {
  const gesti = [rig, ...kit.pieces, ...(kit.details?.root.children || [])];
  const serie = gesti.flatMap((x) => {
    x.updateMatrix();
    return x.visible ? [...x.matrix.elements] : [-1];
  });
  if (params)
    serie.push(...params.left, ...params.right, params.open, params.rOpen, params.lRot, params.rRot);
  assert.ok(serie.every(Number.isFinite), kit.root.name);
  return serie.map((x) => Math.round(x * 10000)).join(',');
}
test('Ottantacinque ispezioni e altrettante varianti rare con gesti o effetti diversi', () => {
  assert.equal(repertorio.length, 85 * 20);
  const titoli = new Set(),
    ferme = [];
  for (const w of FOOD) {
    const [normale, rara] = maniere[w.key].slice(5);
    titoli.add(normale);
    titoli.add(rara);
    const rig = new Group(),
      kit = creaScultura(rig, w);
    function campione(rare) {
      kit.mano = null;
      const mano = new Manualita();
      const m = [];
      for (let j = 1; j < 20; j++) {
        risistema(kit);
        rig.position.set(0, 0, 0);
        rig.rotation.set(0, 0, 0);
        const [R, L] = GRIPS[w.key];
        const params = { left: L.slice(), right: R.slice(), open: 0, rOpen: 0, lRot: 0, rRot: 0 };
        mano.applica(
          0.04,
          { weapon: w.id, time: j / 20, rare, inspect: 1 - j / 20, ads: 0 },
          rig,
          kit,
          w,
          params,
          0,
        );
        m.push(movimenti(rig, kit, params));
      }
      return m.join('/');
    }
    if (campione(true) === campione(false)) ferme.push(w.key);
  }
  assert.deepEqual(ferme, []);
  assert.equal(titoli.size, 170);
});
test('Banco e cooperativa · varianti, gesti numerici, snodi che tornano a riposo, tutte le prese', () => {
  const s = {
    alt: true,
    gruppo: {
      barca: 8,
      pezzi: [1, 2, 3, 1, 2],
      yogurt: 2,
      santino: 1,
      dente: 1,
      gancio: 1,
      dado: 19,
      giri: 200,
    },
  };
  const segni = aspetto(s);
  assert.deepEqual(configura(segni), { ...s.gruppo, alt: 1 });
  for (const w of FOOD) {
    const rig = new Group(),
      k = creaScultura(rig, w, 'studio'),
      b = creaScultura(rig, w, 'squadra');
    const start = movimenti(rig, k);
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      dimostra(k, w, 0.04, t);
      movimenti(rig, k);
      squadra(b, w, 0.044, { aspetto: segni, fire: 7, reload: t, inspect: 1 - t, rare: true }, i === 0);
      movimenti(rig, b);
    }
    risistema(k);
    assert.equal(movimenti(rig, k), start, w.key);
  }
});
test('D20 · venti orientamenti distinti assegnati alle venti isole UV', () => {
  const k = creaScultura(new Group(), PRODUCTS_BY_ID.dado);
  const facce = new Set();
  for (let numero = 1; numero <= 20; numero++) {
    const q = assettoDado(k.cell.geometry, numero);
    assert.ok(Math.abs(q.length() - 1) < 1e-5);
    facce.add(
      q
        .toArray()
        .map((v) => Math.round(v * 1000))
        .join(),
    );
  }
  assert.equal(facce.size, 20);
});
test('I gomiti restano fuori dal fotogramma anche durante il gesto raro e la transizione ottica', () => {
  const vm = createViewmodel();
  for (const w of FOOD)
    for (let j = 0; j <= 10; j++) {
      const a = j / 10;
      vm.update(0.016, {
        weapon: w.id,
        time: a,
        inspect: 1 - a,
        ads: w.zoom ? a : 0,
        rare: true,
        shots: 3,
        motionWeapon: w.id,
        motionAge: 8,
        reload: -1,
      });
      for (const b of vm.arms) {
        assert.ok(b.elbow.y + 71 < b.elbow.z * 0.5096, w.key);
        assert.equal(b.part.visible, vm.rig.visible);
      }
    }
});
