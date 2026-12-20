import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3, Matrix4, Scene } from 'three';
import { condizioni } from '../src/atmosfera.js';
import { portata, foschiaLocale } from '../src/notte/Visibilita.js';
import { Coni } from '../src/notte/Coni.js';
import { risorseBruma, aggiornaBruma } from '../src/render/Bruma.js';
import { Loadout, PRODUCTS_BY_ID as armi, STARTERS } from '../src/sistemi/Dispensa.js';

test('Notte · la durata della partita oscura il cielo anche se il paese non è decaduto', () => {
  const p = (buio) => condizioni({ mode: 'night', degrado: 1, buio, time: 20 });
  assert.deepEqual(
    Array.from({ length: 20 }, (_, i) => p(i + 1).visibilita),
    [120, 120, 90, 90, 70, 70, 70, 50, 50, 50, 35, 35, 35, 35, 35, 25, 25, 25, 25, 25],
  );
  assert.ok(p(15).night > 0.97 && p(15).night > p(1).night);
  assert.equal(p(15).stage, 1);
  assert.ok(p(2).power > p(17).power);
  assert.notEqual(portata(21, 0), portata(21, 1));
  const strada = p(14),
    alta = p(14),
    mirino = p(14),
    cunicolo = p(14);
  const engine = { cam: { position: new Vector3(70, 1.6, -134) }, alt: () => 0 };
  foschiaLocale(strada, engine, {});
  foschiaLocale(mirino, engine, { mira: 1 });
  foschiaLocale(cunicolo, engine, { sotto: true });
  engine.cam.position.y = 11;
  foschiaLocale(alta, engine, {});
  assert.ok(mirino.raggio > strada.raggio && alta.raggio > strada.raggio);
  assert.ok(cunicolo.raggio <= 21.5);
  assert.ok(Math.abs(Math.exp(-((strada.haze * strada.raggio) ** 2)) - 0.09) < 1e-8);
});

test('A digiuno · uno slot libero, quattro colpi senza riserva, una pagnotta', () => {
  const id = armi.cantucci.id;
  const scena = condizioni({ mode: 'night', buio: 1, orePiccole: true });
  assert.equal(scena.visibilita, 30);
  assert.ok(scena.night > 0 && scena.night < 0.5);
  const kit = new Loadout(null, true, true);
  const s = { mag: new Uint16Array(128) };
  kit.inizia({ player: { s, equip: (i) => (s.weapon = i) } });
  assert.deepEqual(kit.items, [id]);
  assert.deepEqual(kit.granate, [armi.pane.id, null]);
  assert.equal(s.weapon, id);
  assert.equal(s.mag[id], 4);
  assert.equal(kit.reserve[id], 0);
  assert.deepEqual(new Loadout(null, true).items, [STARTERS[0]]);
  assert.equal(new Loadout(null, false, true).orePiccole, false);
});

test('Otto coni · occlusione, ritorno degli occhi e spegnimento di tutti i fasci', () => {
  const scene = new Scene();
  const c = {
    engine: { scene },
    opt: { volumeLight: 2 },
    run: { time: 1 },
    raycast: () => ({ distance: 5 }),
  };
  const luci = new Coni(c);
  const asse = new Vector3(0, 0, -1);
  const io = { intensity: 29, position: new Vector3() };
  const squadra = Array.from({ length: 7 }, (_, id) => ({
    id,
    x: 1.1 + id,
    z: 0,
    y: 0,
    yaw: 0,
    pitch: 0,
    eye: 1.68,
  }));
  luci.aggiorna(squadra, io, asse, 6);
  assert.equal(luci.lunghezza, 8);
  assert.ok(luci.led.visible);
  assert.equal(luci.led.geometry.drawRange.count, 7 * 12);
  const v = new Matrix4();
  assert.ok(luci.echi(v.makeTranslation(0, 0, -4)) > 0.5);
  assert.ok(luci.echi(v.makeTranslation(2.28, 1.542, -4)) > 0.5);
  assert.equal(luci.echi(v.makeTranslation(2.28, 1.542, -7)), 0);
  assert.equal(luci.echi(v.makeTranslation(0, 0, 3)), 0);
  assert.equal(luci.echi(v.makeTranslation(-3, 0, -3)), 0);
  const u = risorseBruma();
  scene.userData.campoDensita = {};
  aggiornaBruma(u, scene, { matrixWorld: v }, condizioni({ mode: 'night', onda: 8 }), 2);
  assert.equal(u.numero14.value, 8);
  assert.equal(u.asse14.value[6].w, 5);
  assert.ok(u.bruma14.value.w > 0);
  aggiornaBruma(u, scene, { matrixWorld: v }, condizioni({ mode: 'day' }), 3);
  assert.equal(u.bruma14.value.w, 0);
  luci.reset();
  assert.equal(luci.led.visible, false);
  assert.equal(luci.lunghezza, 0);
});
