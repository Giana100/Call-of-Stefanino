import { laboratorio } from '../../test/locale.mjs';
import { browser } from '../../test/BrowserLocale.mjs';
import { FOOD } from '../../src/sistemi/Dispensa.js';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
const dir = process.argv[2] || 'dist/ottiche';
await mkdir(dir, { recursive: true });
const risultati = [];
function misura() {
  const lente = document.querySelector('#vetro13 svg circle:last-of-type'),
    centro = lente.getScreenCTM();
  const { cam } = L.engine,
    s = L.s;
  return {
    width: innerWidth,
    height: innerHeight,
    numero: L.s.weapon,
    mira: document.querySelector('#vetro13').dataset.tipo,
    ads: s.ads,
    zoom: s.magnification,
    delta: Math.hypot(centro.e - innerWidth / 2, centro.f - innerHeight / 2),
    fov: L.opt.fov,
    ridotto: cam.fov,
    visibile: L.vm.rig.visible,
    matrice: cam.projectionMatrix.elements.slice(8, 10),
  };
}
await laboratorio((o) =>
  browser(o, async ({ open, errors }) => {
    const p = await open('', 1440, 900, {
      profile: { name: 'Stefanino' },
      opt: { preset: 'high', dynamic: false, goal: 0 },
    });
    await p.wait('!!window.L');
    await p.hit('#play');
    await p.wait('L.mode==="play"');
    await p.ev('L.play();L.c.player.moveTo(68.35661,-137.95406,-.786,.04);void 0');
    for (const [w, h] of [
      [960, 540],
      [1440, 900],
      [1920, 1080],
      [2520, 1080],
      [3840, 1080],
    ]) {
      await p.size(w, h);
      for (const fov of [48, 67, 95])
        for (const a of FOOD.filter((x) => x.zoom).sort((a, b) => a.number - b.number)) {
          await p.ev(`L.opt.fov=${fov};L.c.player.equip(${a.id},true);L.action(L.binds.aim,true);true`);
          await p.wait(
            `L.s.ads>.998&&L.s.weapon===${a.id}&&document.querySelector('#vetro13')?.dataset.tipo==='${a.key}'`,
          );
          await p.ev('new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(()=>res(true))))');
          const v = await p.ev('(' + misura.toString() + ')()');
          v.numero = a.number;
          risultati.push(v);
          if (a.number === 31 && (fov === 67 || w === 1920))
            await p.snap(dir + '/Riserva-' + w + '-' + fov);
          const atteso = (360 / Math.PI) * Math.atan(Math.tan((Math.PI * fov) / 360) / a.zoom);
          if (v.delta >= 1 || v.visibile || Math.abs(v.ridotto - atteso) > 0.01) console.log(v, atteso);
          assert(v.width === w && v.height === h && v.delta < 1 && !v.visibile && v.mira === a.key);
          assert.deepEqual(v.matrice, [0, 0]);
          assert(Math.abs(v.ridotto - atteso) < 0.01);
        }
      console.log(w, h, risultati.length);
    }
    await p.ev('L.action(L.binds.aim,false);true');
    await p.wait('L.s.ads<.05&&L.vm.rig.visible&&document.querySelector("#vetro13").hidden');
    assert.equal(errors.length, 0, errors.slice(0, 3).join(' '));
  }),
);
assert.equal(risultati.length, 105);
await writeFile(dir + '/misure.json', JSON.stringify(risultati, null, 1));
console.log(risultati.length, 'misure · errore massimo (px)', Math.max(...risultati.map((v) => v.delta)));
