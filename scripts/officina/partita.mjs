import { laboratorio } from '../../test/locale.mjs';
import { browser } from '../../test/BrowserLocale.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { EQUIPMENT } from '../../src/sistemi/Dispensa.js';
const dir = (process.argv[2] || 'dist/prove') + '/';
const dimensione = Number(process.env.W) || 1440;
const filtro = process.env.NN?.split(',').map(Number);
const ids = filtro
    ? filtro.map((n) => EQUIPMENT.find((w) => w?.number === n).id)
    : process.env.IDS
      ? JSON.parse(process.env.IDS)
      : EQUIPMENT.filter(Boolean).map((w) => w.id),
  anim = process.env.F ? JSON.parse(process.env.F) : [{}, { inspect: 0.46 }, { reload: 0.5 }];
await mkdir(dir, { recursive: true });
function foto(weapon, anim, ammo) {
  const { engine: e, vm, manager: m } = L,
    r = e.renderer;
  const time = 31.52;
  const s = {
    ...L.s,
    weapon,
    ammo,
    time,
    gesture: null,
    inspect: 0,
    speed: 0,
    reload: -1,
    ads: 0,
    motionWeapon: -1,
    shots: 0,
    motionAge: 5,
    swap: 0,
    wall: 0,
    kick: 0,
    ...anim,
  };
  const c = e.cam;
  c.position.set(68.35, e.alt(68.35, -137.95) + 1.69, -137.95);
  c.rotation.set(-0.064, 0.804, 0, 'YXZ');
  c.fov = 67;
  c.updateProjectionMatrix();
  c.updateMatrixWorld(true);
  m.env.update(1 / 60, { mode: 'day', weather: 'sereno', quality: 2, time, night: 0.065 });
  for (let j = 0; j < 24; j++) vm.update(0.016, s, e.scene.userData.atmosfera);
  e.draw(0.016, s, vm);
  e.draw(0.016, s, vm);
  const cr = vm.camera;
  const kit = vm.kits[weapon];
  return {
    b64: r.domElement.toDataURL('image/webp', 0.94).split(',')[1],
    visibile: kit.root.visible,
    cam: [cr.fov, vm.rig.position.toArray(), vm.rig.rotation.toArray()],
  };
}
const data = [];
await laboratorio((o) =>
  browser(o, async ({ open }) => {
    const p = await open('', dimensione, Math.round(dimensione * 0.5625), {
      profile: { name: 'Stefanino' },
      opt: { preset: 'high', dynamic: false, goal: 0 },
    });
    await p.wait('!!window.L');
    await p.ev(
      '(async()=>{L.manager.background=()=>{};L.manager.survey(true,{root:L.c.root});await L.engine.prime();return true;})()',
    );
    for (const id of ids)
      for (let i = 0; i < anim.length; i++) {
        const w = EQUIPMENT[id],
          a = { ...anim[i] };
        if ('reload' in a) {
          if (!process.env.F)
            a.reload = [
              0.22, 0.35, 0.7, 0.35, 0.46, 0.46, 0.35, 0.35, 0.22, 0.35, 0.46, 0.7, 0.38, 0.35, 0.35, 0.46,
              0.7, 0.42, 0.545, 0.46, 0.46, 0.35, 0.5, 0.51, 0.7, 0.46, 0.53, 0.84, 0.35, 0.46, 0.43, 0.46,
              0.35, 0.35, 0.46, 0.52, 0.54, 0.46, 0.35, 0.35, 0.35, 0.35, 0.7, 0.35, 0.7, 0.35, 0.35, 0.46,
              0.28, 0.46, 0.35, 0.43, 0.26, 0.66, 0.48, 0.35, 0.49, 0.43, 0.36, 0.5, 0.27, 0.37, 0.27, 0.46,
              0.54, 0.48, 0.41, 0.51, 0.32, 0.36, 0.42, 0.54, 0.39, 0.46, 0.68, 0.41, 0.45, 0.34, 0.43,
              0.35, 0.35, 0.36, 0.7, 0.38,
            ][w.number - 2];
          if (!process.env.F) a.reload = { 7: 0.4, 24: 0.78, 33: 0.214, 40: 0.405 }[w.number] ?? a.reload;
          if (!w.renewable) {
            a.maintenance = 1 - a.reload;
            a.reload = -1;
          } else a.ammo = Math.floor(0.27 * w.capacity);
        }
        const { b64, ...v } = await p.ev(
          '(' + foto.toString() + ')(' + id + ',' + JSON.stringify(a) + ',' + EQUIPMENT[id].capacity + ')',
        );
        const name = id + '-' + i;
        await writeFile(dir + name + '.webp', Buffer.from(b64, 'base64'));
        data.push({ name, id, numero: w.number, a, key: w.key, i, ...v });
        if (id % 10 === 0) console.log(name, w.key, v.visibile);
      }
  }),
);
await writeFile(dir + 'analisi.json', JSON.stringify(data));
