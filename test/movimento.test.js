import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Posa, indice, tracce, Canale } from '../src/moto/Archivio.js';
import { passo, toWorld, V } from '../src/moto/Appoggi.js';
import { azioni, voci } from '../src/moto/Catalogo.js';
import { passaggi, warpa, pinza, puntiScala } from '../src/moto/Passaggi.js';
import { Locomozione, gesti } from '../src/moto/Locomozione.js';
import { Incubo, BOSSES } from '../src/incubo.js';
import { INFECTED } from '../src/sistemi/ZombieAIController.js';
import { Branco } from '../src/moto/Branco.js';
import { inizio } from '../src/moto/RegoleOrda.js';
import { orda, avversari } from '../src/moto/Morsi.js';
import { stream } from '../src/sistemi/bilanciamento.js';

test('Archivio, sorgenti e marcatori sul confine tra due cicli', () => {
  assert.equal(new Set(voci.map((g) => g.id)).size, voci.length);
  assert.equal(tracce.length, 289);
  for (const g of azioni) {
    if (g.base) assert.ok(indice[g.base], g.id);
    assert.ok(g.seconds > 0, g.id);
  }
  const channel = new Canale();
  for (const src of tracce)
    for (const t of [0, 0.143, 0.488, 0.764, 0.937, 1]) {
      channel.leggi(src.id, t, 0.016, 0.09, false);
      assert.ok(
        channel.pose.v.every((v) => Number.isFinite(v.length())),
        src.id,
      );
    }
  channel.reset();
  channel.leggi('xs_Zombie_FW', 0.946, 0.016, 0, true);
  channel.leggi('xs_Zombie_FW', 0.037, 0.016, 0, true);
  assert.ok(channel.passato(0.997) && channel.passato(0.033) && !channel.passato(0.11));
});
test('Piedi in carico su strada al 9,2% e continuità del bacino', () => {
  let n = 0,
    dist = 0,
    slip = 0,
    drops = [],
    rise = 0;
  for (let g of gesti) {
    const l = new Locomozione(),
      q = V(),
      dt = 1 / 60,
      m = g.mode;
    let prev = [null, null],
      prevY = null;
    for (let i = 0; i < 90; i++) {
      let run = /jog|sprint|fwd|back|creep|diag|side/.test(m),
        speed = run ? (m === 'sprint' ? 6.95 : m === 'creep' ? 2.05 : m === 'jog' ? 3.91 : 2.55) : 0;
      let vx = -Math.sin((g.dir * Math.PI) / 4) * speed,
        vz = Math.cos((g.dir * Math.PI) / 4) * speed,
        t = i * dt;
      let s = {
        phase: (Math.PI * 2 * t * speed) / passo(speed, +(m === 'creep'), +(m === 'sprint')),
        x: vx * t,
        z: vz * t,
        feet: vz * t * 0.092,
        yaw: Math.PI,
        vx,
        vz,
        sprint: +(m === 'sprint'),
        stamina: 1,
        ads: 0,
        slide: +(m === 'slide'),
        prone: +/crawl|prone/.test(m),
        onGround: true,
        crouch: +/crouch|creep/.test(m),
      };
      let p = l.tick(dt, s, { entry: g, t: i / 90, alt: (x, z) => z * 0.092 });
      if (!p.v.every((f) => Number.isFinite(f.length()))) throw Error(g.id);
      n++;
      for (let k = 0; k < 2; k++) {
        if (!l.feet.init || !l.feet.feet[k].contact) {
          prev[k] = null;
          continue;
        }
        const world = toWorld(V(), p.v[14 + k].clone().add(p.root), l.feet);
        if (prev[k]) slip = Math.max(slip, prev[k].distanceTo(world));
        prev[k] = world;
      }
      if (run && prevY && Math.abs(p.root.y - prevY) > 0.038)
        drops.push([g.id, i, prevY.toFixed(2), p.root.y.toFixed(2)]);
      prevY = p.root.y;
    }
  }
  assert.ok(slip < 1e-5, slip);
  assert.equal(drops.length, 0, JSON.stringify(drops.slice(0, 2)));
  assert.ok(n >= 9000);
});
test('Scala lenta e rapida, 801 quote per velocità. Pioli raggiungibili', () => {
  let q = new Posa(),
    spare = new Posa(),
    r = pinza(),
    l = new Locomozione();
  assert.ok(passaggi.length >= 50);
  for (let type of [0, 1]) {
    let a = { n: 0, m: 1, x: 0, z: 0, angle: 0, count: 32, base: 0, gap: 0.313 },
      maxerr = 0,
      maxArm = 0,
      worst,
      armAt = 0,
      ankle = 0;
    for (let j = 0; j <= 800; j++) {
      let h = 0.01 * j,
        s = {
          x: 0,
          z: 0.476,
          yaw: 0,
          feet: h,
          pitch: 0,
          speed: 0,
          phase: 0,
          ads: 0,
          vy: 0,
          vx: 0,
          vz: 0,
          sprint: 0,
          crouch: 0,
          stamina: 1,
          prone: 0,
          slide: 0,
          climbing: true,
          onGround: false,
        };
      let p = l.tick(1 / 60, s, {});
      puntiScala(r, a, 'hold', h, 1, true, 1, !!type, Math.PI);
      warpa(p, r, Math.PI, l.origin, spare);
      for (let k = 0; k < 2; k++) {
        const ref = { at: l.origin, yaw: Math.PI },
          foot = toWorld(V(), p.v[14 + k].clone().add(p.root), ref);
        const e = foot.distanceTo(r.feet[k]);
        const shoulder = toWorld(V(), p.v[4 + k].clone().add(p.root), ref),
          arm = shoulder.distanceTo(r.hands[k].clone().add(V(0, -0.024, 0.068)));
        if (e > maxerr) {
          maxerr = e;
          worst = h;
        }
        if (arm > maxArm) {
          maxArm = arm;
          armAt = h;
        }
        if (r.air[2 + k] < 0.01) ankle = Math.max(ankle, e);
      }
    }
    assert.ok(ankle < 0.00001, ankle);
    assert.ok(maxArm < 0.565, maxArm);
  }
});
function partita() {
  const g = new Incubo(
    { scene: new T.Scene(), cam: new T.PerspectiveCamera() },
    { alt: () => 0, blocked: () => false },
    () => {},
    {},
    stream(137),
  );
  const z = g.zombies;
  const p = { x: 0, z: 0, feet: 0, yaw: 0 };
  const create = (i = 0, b = null) => {
    const a = z.add(p, 12, b, { x: 0, z: -4 }, i);
    a.motion = new Branco();
    a.scale = 1;
    a.size = 1;
    a.seed = 2;
    a.birth = 1;
    a.age = 1;
    inizio(a);
    return a;
  };
  return { z, create, p };
}
test('Orda e boss, tutte le 377 azioni hanno traiettorie articolate finite e distinte', () => {
  const { create } = partita();
  const A = [create(), ...BOSSES.map((b) => create(0, b))],
    data = [];
  let issues = [],
    m = 0;
  for (const e of [...orda, ...avversari]) {
    const a = e.actor ? A.find((b) => b.id === e.actor) : A[0],
      path = [];
    for (let j = 0; j <= 40; j++) {
      const b = a.motion.sample(a, (j * e.seconds) / 40, 0, null, e, j / 40);
      const q = b.v;
      let bad = !q.every((v) => Number.isFinite(v.length())) || b.root.y < 0.05 || b.root.y > 1.32;
      if (bad) issues.push([e.id, j, b.root.toArray()]);
      path.push(...q.flatMap((v) => v.toArray().map((x) => Math.round(x * 1000))));
    }
    data.push({ id: e.id, path });
  }

  assert.equal(issues.length, 0);
  assert.equal(new Set(data.map((e) => e.path.join(','))).size, 377);
  for (const boss of BOSSES) assert.ok(avversari.filter((g) => g.actor === boss.id).length >= 30);
});
test('Le letture balistiche non avanzano la posa. I cinque stadi seguono i punti vita', () => {
  const { z, p, create } = partita();
  const a = create(0, BOSSES[2]);
  const f = a.film;
  const seen = [];
  for (const life of [1, 0.749, 0.481, 0.249, 0.08]) {
    a.hp = a.maxHp * life;
    z.collect(p, 1 / 60);
    z.update(1 / 60, p);
    const old = a.body.bones.map((h) => h.matrix.clone());
    z.rig.sample(a, z.time);
    assert.ok(a.body.bones.every((v, k) => v.matrix.equals(old[k])));
    seen.push(f.stage);
  }
  assert.deepEqual(seen, [0, 1, 2, 3, 4]);
});
