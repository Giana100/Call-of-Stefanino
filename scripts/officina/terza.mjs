import { laboratorio } from '../../test/locale.mjs';
import { browser } from '../../test/BrowserLocale.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
import { FOOD } from '../../src/sistemi/Dispensa.js';
const dir = (process.argv[2] || 'dist/prove') + '/';
const dimensione = Number(process.env.W) || 1280;
const ids = process.env.N ? process.env.N.split(',').map(Number) : FOOD.map((w) => w.number),
  anim = process.env.F
    ? JSON.parse(process.env.F)
    : [
        { orbita: 0.83 },
        { ads: 1, muta: 1 },
        { sprint: 1, speed: 1, vz: 6.67, muta: 1 },
        { reload: 0.42, muta: 1 },
        { pitch: 0.55, muta: 1 },
        { pitch: -0.55, muta: 1 },
        { cambio: 0.79, muta: 1 },
        { orbita: -1.03 },
        { orbita: 0.59, distanza: 2.89, fov: 23 },
      ];
await mkdir(dir, { recursive: true });
function foto(weapon, anim, ammo) {
  const { engine: e, manager: m, online: o } = L,
    r = e.renderer;
  const time = 31.52,
    dt = 1 / 60,
    c = e.cam;
  const x = 66.59,
    z = -139.64,
    y = e.alt(x, z);
  const yaw = 0.804;
  const s = {
    ...L.s,
    weapon,
    ammo,
    time,
    x,
    z,
    y,
    feet: y,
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
    fire: 0,
    aspetto: 0,
    cambio: 0,
    ready: true,
    id: 48,
    eye: 1.56,
    action: '',
    yaw: Math.PI - yaw - (anim.orbita ?? 0.94),
    pitch: 0,
    life: 'up',
    vx: 0,
    vy: 0,
    vz: 0,
    phase: 0.04,
    ...anim,
  };
  const t = anim.fuoco ?? 0.26,
    zc = anim.distanza || 2.52;
  const ox = x + t * Math.sin(Math.PI - s.yaw),
    oz = z + t * Math.cos(Math.PI - s.yaw);
  c.position.set(ox + Math.sin(yaw) * zc, y + (anim.altezza ?? 1.64), oz + Math.cos(yaw) * zc);
  c.lookAt(ox, y + (anim.centra ?? 1.355), oz);
  c.fov = anim.fov || 23;
  c.updateProjectionMatrix();
  c.updateMatrixWorld(true);
  m.env.update(dt, { mode: 'day', weather: 'sereno', quality: 2, time, night: 0.065 });
  if (!window.attore) {
    const p = { id: 48, slot: 1, profile: { ...L.profile, name: 'Stefanino' }, online: true };
    o.allies.sync({ players: [p] });
    const a = o.allies.list.get(48);
    a.host = {
      net: { me: 48 },
      c: { ...L.c, player: { s: { x: 99, z: 99 } } },
      allies: { regia: { on: false } },
    };
    window.attore = { a, p };
  }
  const { a, p } = window.attore;
  a.motion.reset();
  a.show(true);
  for (let i = 0; i < 24; i++) a.tick(dt, time * 1000 + i * dt * 1000, s, p, false);
  a.root.updateMatrixWorld(true);
  if (!anim.muta) {
    e.draw(dt, s, null, false);
    e.draw(dt, s, null, false);
  }
  const pts = [8, 9].map((i) => a.body.bones[i].getWorldPosition(c.position.clone()).toArray());
  const piv = a.pivot.getWorldPosition(c.position.clone()).toArray();
  const gr = a.model.grip;
  const A = a.body.positions,
    R = a.body.rotations;
  const arti = [0, 1].map((k) => {
    const dir = A[k + 8]
      .clone()
      .sub(A[k + 6])
      .normalize();
    const kn = dir
      .clone()
      .set(0, -1, 0)
      .applyQuaternion(R[8 + k]);
    const theta = (Math.acos(Math.max(-1, Math.min(1, dir.dot(kn)))) * 180) / Math.PI;
    const w = a.guanti.mani[k].clone().add(a.body.poseData.v[0]);
    const rel = dir
      .clone()
      .applyQuaternion(a.pivot.quaternion.clone().multiply(a.model.root.quaternion).invert());
    return { err: A[8 + k].distanceTo(w) * 1000, dir: rel.toArray(), theta };
  });
  return {
    arti,
    b64: anim.muta ? '' : r.domElement.toDataURL('image/webp', 0.95).split(',')[1],
    piv,
    pts,
    gr,
    lod: a.model.lod,
    id: a.model.id,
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
    for (const n of ids)
      for (const [i, params] of anim.entries()) {
        const w = FOOD.find((a) => a.number === n);
        const { b64, ...v } = await p.ev(
          '(' + foto.toString() + ')(' + w.id + ',' + JSON.stringify(params) + ',' + w.capacity + ')',
        );
        const name = n + '-' + i;
        if (b64) await writeFile(dir + name + '.webp', Buffer.from(b64, 'base64'));
        data.push({ name, numero: n, key: w.key, i, ...v });
        if (n % 5 === 0) console.log(name, v.lod, v.id, v.pts[0]);
      }
  }),
);
await writeFile(dir + 'analisi.json', JSON.stringify(data));
