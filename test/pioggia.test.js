import { test } from 'node:test';
import assert from 'node:assert/strict';
import { affettata } from '../src/dispensa/Pioggia.js';

const pos = { x: 56, z: -150 };
const orda = Array.from({ length: 101 }, (_, i) => ({
  x: 55 + (i % 9),
  y: 5,
  z: -119 - (i % 17),
  layer: 0,
  scale: 1,
  serialNo: i + 1,
  boss: i === 0,
}));
function mostra(tempo, densita, attori = orda) {
  const posizioni = [];
  const b = {
    n: 0,
    max: 220,
    at(...d) {
      this.n++;
      posizioni.push(d);
    },
  };
  const n = affettata(b, attori, tempo, densita, pos);
  assert.equal(n, b.n);
  assert(posizioni.flat().every(Number.isFinite));
  return posizioni;
}
test('Mortadella · la pioggia segue il tempo della partita, precede il colpo e si dirada sui preset ridotti', () => {
  assert.equal(mostra(8.4, 1).length, 0);
  assert.equal(mostra(4.9, 1).length, 0);
  const pieno = mostra(5.3, 0.85);
  assert.equal(pieno.length, 101);
  assert.deepEqual(pieno, mostra(5.3, 0.85));
  assert(mostra(5.3, 0.15).length < pieno.length);
  const prima = mostra(5.8, 1);
  assert(prima.every((q, i) => q[1] > pieno[i][1]));
  const finale = mostra(5.1, 1);
  for (const [i, [x, y, z]] of finale.entries()) {
    assert(Math.hypot(x - orda[i].x, z - orda[i].z) < 0.0001);
    assert(Math.abs(y - orda[i].y - 1.52) < 0.001);
  }
});
test('Mortadella · niente tempesta nei cunicoli o su attori morti, lontani o illusori', () => {
  const attori = [{ dead: true }, { layer: -1 }, { x: -250 }, { echo: true }].map((q) => ({
    ...orda[1],
    ...q,
  }));
  assert.equal(mostra(7.7, 1, attori).length, 0);
});
