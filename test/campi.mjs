import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import assert from 'node:assert/strict';

// Confronto prima del TAA sullo stesso target HDR di Luco. Per ogni
// posizione fermiamo il tempo e ricalcoliamo anche le due cascate del sole.
async function confronto() {
  L.manager.background = () => {};
  L.manager.survey(true, { root: L.c.root });
  await L.engine.prime();
  const { engine: e, manager: m } = L,
    c = e.cam,
    r = e.renderer,
    g = r.getContext(),
    o = r.render,
    unita = [],
    w = g.drawingBufferWidth,
    h = g.drawingBufferHeight;
  let target;
  r.render = function (s, c) {
    if (s === e.scene) target = r.getRenderTarget();
    return o.apply(this, arguments);
  };
  e.model.traverse((a) => {
    if (Object.hasOwn(a, 'intersectsFrustum')) unita.push(a);
  });
  const samples = [new Float32Array(w * h * 4), new Float32Array(w * h * 4)];
  window.scena = ([x, z, y, yaw, pitch, fov, night, weather]) => {
    c.position.set(x, e.alt(x, z) + y, z);
    c.rotation.set(pitch, yaw, 0, 'YXZ');
    c.fov = fov;
    c.updateProjectionMatrix();
    c.updateMatrixWorld(true);
    m.env.update(1 / 60, { mode: 'day', weather: weather || 'sereno', quality: 2, time: 35, night });
    e.touchShadow();
    e.setRange(1.4);
    e.draw(0.016, L.s, null);
    const stats = [];
    if (!target || target.width !== w || target.height !== h)
      throw Error('target ' + target?.width + ' ' + w);
    r.setRenderTarget(target);
    for (let j = 0; j < 2; j++) {
      for (let a of unita) a.frustumCulled = !!j;
      r.info.reset();
      r.shadowMap.needsUpdate = true;
      r.render(e.scene, c);
      stats.push([r.info.render.calls, r.info.render.triangles]);
      g.readPixels(0, 0, w, h, g.RGBA, g.FLOAT, samples[j]);
      if (g.getError() !== 0) throw Error('errore readpixels');
    }
    r.setRenderTarget(null);
    let change = 0,
      diff = 0,
      lit = 0;
    for (let i = 0; i < w * h * 4; i++) {
      let d = Math.abs(samples[0][i] - samples[1][i]);
      if (!Number.isFinite(d)) throw Error('Canale HDR non finito');
      if (d > 0.0001) {
        change++;
        diff = Math.max(diff, d);
      }
      if (samples[0][i] > 0.04) lit++;
    }
    if (lit < 12) throw Error('vuoto');
    return { w, h, n: unita.length, stats, change, diff, lit };
  };
}
const shots = [
  [68.35, -137.95, 1.69, 0.806, 0.081, 67, 0.015],
  [68.35, -137.95, 1.69, -0.45, 0.08, 70, 0.09],
  [68.35, -137.95, 1.69, -2.56, -0.04, 62, 0.008],
  [-156.1, 122.3, 1.69, 0.718, 0.012, 68, 0.107],
  [-156.1, 122.3, 1.69, 2.19, 0.099, 65, 0.12],
  [-156.1, 122.3, 1.69, -0.716, 0.12, 56, 0.32],
  [-259.3, 27.85, 1.62, 0.989, 0.04, 68, 0.088],
  [-150.4, 125.2, 1.72, 0.1, 0.034, 69, 0.19, 'temporale'],
  [-181.8078, 125.86, 14.91, -2.315, -0.15, 61, 0.02],
  [41, -88, 25, 0.85, -0.21, 47, 0.303],
  [68.35, -137.95, 1.69, 0.806, 0.081, 67, 0.891],
  [-156.1, 122.3, 1.69, 0.718, 0.012, 68, 0.971],
];
for (let i = 0; i < 19; i++)
  shots.push([
    i % 2 ? -164 : 66,
    i % 2 ? 121 : -139,
    i % 3 === 0 ? 14.54 : 1.56,
    i * 0.797,
    i % 3 === 0 ? -0.251 : 0.015,
    i % 5 === 1 ? 18 : 67,
    0.128,
  ]);
await laboratorio((origin) =>
  browser(
    origin,
    async ({ open }) => {
      const p = await open('', 1920, 1080, {
        opt: { preset: 'high', quality: 2, dynamic: false, goal: 0, ao: true, evening: false, blur: false },
      });
      await p.wait('!!window.L');
      await p.ev('(' + confronto.toString() + ')()');
      let base = [0, 0],
        ridotto = [0, 0];
      for (const [i, v] of shots.entries()) {
        const a = await p.ev('scena(' + JSON.stringify(v) + ')');
        assert.equal(
          a.change,
          0,
          'Vista ' + i + ' · canali alterati ' + a.change + ' · scarto massimo ' + a.diff,
        );
        assert.ok(a.n > 0 && a.w === 1920 && a.h === 1080);
        for (const k of [0, 1]) {
          base[k] += a.stats[0][k];
          ridotto[k] += a.stats[1][k];
        }
      }
      assert.ok(base[0] > ridotto[0] && base[1] > ridotto[1]);
      console.log(
        shots.length,
        'viste a 1080p · disegni e triangoli inclusi i passaggi di profondità',
        base,
        '→',
        ridotto,
      );
    },
    1920,
    1080,
  ),
);
