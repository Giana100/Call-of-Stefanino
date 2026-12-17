import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suoloLuco } from '../src/sistemi/Suolo.js';
function ground(name, vertices, indices) {
  return {
    material: { name },
    geometry: {
      index: { array: indices },
      attributes: { position: { array: new Float64Array(vertices) } },
    },
  };
}
test('Suolo · oltre 65.536 facce, quota frazionaria, collinearità e sovrapposizioni', () => {
  const { terrain, alt } = suoloLuco();
  const count = 65536,
    ids = new Uint32Array(3 * (count + 2));
  // Il primo triangolo è degenere. L'ultimo inizia il secondo blocco.
  for (let i = 3; i < ids.length - 3; i += 3) ids.set([0, 1, 2], i);
  ids.set([3, 4, 5], ids.length - 3);
  terrain(ground('Colline', [0, 4, 0, 4, 12, 0, 0, 8, 4, 60, 10.01, 0, 62, 12.01, 0, 60, 18.01, 4], ids));
  terrain(ground('Strada', [60, 99, 0, 62, 99, 0, 60, 99, 4, 62, 99, 4], [0, 1, 2, 1, 3, 2]));
  assert.equal(alt(1, 1), 7);
  assert.equal(alt(1, 1, true), 'Colline');
  assert.equal(alt(60.5, 1), 10.01 + 0.25 * (12.01 - 10.01) + 0.25 * (18.01 - 10.01));
  assert.equal(alt(61, 2, true), 'Colline');
  assert.equal(alt(61.8, 2, true), 'Strada');
  assert.equal(alt(61.8, 2), 99);
  assert.equal(alt(90, 20), 0);
});

test('Suolo · un raccordo sottile conserva la quota anche sul confine tra celle', () => {
  const { terrain, alt } = suoloLuco();
  terrain(ground('Bordo', [19.999999, 2, 9.5, 20.000001, 2, 9.5, 20, 6, 10.5], [0, 1, 2]));
  assert.equal(alt(20, 10, true), 'Bordo');
  assert(Math.abs(alt(20, 10) - 4) < 1e-10);
});
