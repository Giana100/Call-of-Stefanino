import test from 'node:test';
import assert from 'node:assert/strict';
import { puntoLuco } from '../src/coordinate.js';
import geo from '../src/geo.json' with { type: 'json' };

const sector = ({ x, z }) => geo.sectors[Math.floor((x + 1000) / 50) + 40 * Math.floor((z + 850) / 50)].id;

test('Rilievo · al nodo dell’origine viene selezionata la stessa cella della griglia di gioco', () => {
  for (const q of ['44.000130, 11.396039', '44.00013 11.396039', '44,000130; 11,396039', '44,00013 11,396039']) {
    const p = puntoLuco(q);
    assert.equal(Math.hypot(p.x, p.z), 0);
    assert.equal(sector(p), 'U18');
  }
  assert.equal(sector(puntoLuco('44.000131, 11.396038')), 'T17');
  assert.equal(sector(puntoLuco('44.000131, 11.396040')), 'U17');
  assert.equal(sector(puntoLuco('44.000129, 11.396038')), 'T18');
  assert.equal(sector(puntoLuco('44.000129, 11.396040')), 'U18');
});

test('Rilievo · riscontri PROJ agli angoli, presso i locali e al campo est', () => {
  for (const [q, x, z] of [
    ['44.008036029, 11.383884720', -999.9, -849.9],
    ['44.007513076, 11.408808868', 999.9, -849.9],
    ['43.991845862, 11.383236279', -999.9, 949.9],
    ['43.991323203, 11.408153662', 999.9, 949.9],
    ['44.001289244, 11.396592064', 40.6, -130.05],
    ['43.999111545, 11.394026923', -158.04, 117.81],
    ['44.000773185, 11.399713699', 292.55, -80.01],
  ]) {
    const p = puntoLuco(q);
    assert.ok(p && Math.hypot(p.x - x, p.z - z) < 0.002, q);
  }
});

test('Rilievo · non vengono agganciate celle per punti esterni, codici o valori ambigui', () => {
  for (const q of [
    '43.999867626, 11.408513107',
    '43.991575316, 11.395694657',
    '44.000391015, 11.383564738',
    '44.007785127, 11.396347277',
    '11.396039, 44.000130',
    'U18',
    'S5-N',
    '101595',
    '44.000130 11.396039 abc',
    '44.00013011.396039',
    '',
  ]) assert.equal(puntoLuco(q), null, q);
});
