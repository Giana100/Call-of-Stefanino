import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Vector3, PerspectiveCamera } from 'three';
import { inquadratura } from '../src/online/Foto.js';

test('Selfie · otto volti, formati diversi e ostacoli davanti al telefono', () => {
  const roster = Array.from(
    { length: 8 },
    (_, i) => new Vector3((i % 4) * 1.315 - (i >= 4 ? 0.836 : 0), 0, i >= 4 ? 1.83 : 0),
  );
  const center = roster.reduce((v, g) => v.add(g), new Vector3()).multiplyScalar(0.125);
  center.y = 1.36;
  const before = roster.map((v) => v.toArray());
  for (const ratio of [16 / 9, 4 / 3, 1]) {
    const cam = new PerspectiveCamera(69, ratio, 0.05, 300);
    const eye = inquadratura(center, roster, -0.58, cam, () => null);
    cam.position.copy(eye);
    cam.lookAt(center);
    cam.updateMatrixWorld();
    const coords = roster.map((p) =>
      p
        .clone()
        .add(new Vector3(0, 1.63, 0))
        .project(cam),
    );
    for (const p of coords) {
      assert(Math.abs(p.x) < 0.8 && Math.abs(p.y) < 0.8 && p.z < 1);
      assert(coords.every((q) => q === p || Math.hypot((q.x - p.x) * ratio, p.y - q.y) > 0.116));
    }
    const back = inquadratura(center, roster, -0.58, cam, (r) =>
      r.direction.z < 0 ? { distance: 0.55 } : null,
    );
    assert(back.z > center.z);
    assert.equal(
      inquadratura(center, roster, -0.58, cam, () => ({ distance: 0.56 })),
      undefined,
    );
  }
  assert.deepEqual(
    roster.map((v) => v.toArray()),
    before,
  );
});
