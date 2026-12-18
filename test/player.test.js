import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Ray, Vector3 } from 'three';
import { makePlayer, tools } from '../src/player.js';

const options = { fov: 72, shake: 0.65, bob: 0.7, sensitivity: 1 };
const rates = [30, 60, 120];
function close(value, expected, tolerance = 1e-5) {
  assert.ok(Math.abs(value - expected) <= tolerance, `${value} ≠ ${expected} ± ${tolerance}`);
}

// The real controller advances at the chosen frame rate, independently of wall time.
// Only the surrounding level and sound device are replaced.
function setup(hz, level = {}) {
  const dt = 1 / hz;
  const cam = new PerspectiveCamera(options.fov, 16 / 9, 0.05, 2000);
  const events = [],
    rays = [],
    shotTimes = [];
  const world = {
    cam,
    alt: () => 3,
    blocked: () => false,
    vault: () => null,
    hit: () => null,
    surface: () => 'stone',
    ...level,
  };
  const player = makePlayer(
    world,
    {
      play: (name, data) => events.push({ name, data }),
    },
    tools,
  );
  const { s } = player;
  const count = (name) => events.filter((e) => e.name === name).length;
  function frame(keys = {}) {
    const ray = player.update(dt, keys, options);
    for (const [k, v] of Object.entries(s)) if (typeof v === 'number') assert.ok(Number.isFinite(v), k);
    assert.ok(cam.position.toArray().every(Number.isFinite));
    assert.ok(cam.quaternion.toArray().every(Number.isFinite));
    assert.ok(cam.projectionMatrix.elements.every(Number.isFinite));
    assert.equal(s.ammo, s.mag[s.weapon]);
    assert.equal(s.maxAmmo, tools[s.weapon].capacity);
    assert.ok(s.mag.every((n, i) => Number.isInteger(n) && n >= 0 && n <= tools[i].capacity));
    for (const k of [
      'ads',
      'speed',
      'sprint',
      'kick',
      'flash',
      'crouch',
      'prone',
      'swap',
      'stamina',
      'wall',
      'vault',
    ]) {
      assert.ok(s[k] >= 0 && s[k] <= 1, `${k} = ${s[k]}`);
    }
    if (ray) {
      assert.ok(ray instanceof Ray);
      close(ray.direction.length(), 1);
      assert.ok(ray.origin.equals(cam.position));
      rays.push(ray);
      shotTimes.push(s.time);
    }
    assert.equal(rays.length, s.shots);
    return ray;
  }
  function run(seconds, keys) {
    for (let i = 0; i < Math.round(seconds * hz); i++) frame(keys);
  }
  function until(done, keys, maxSeconds = 5) {
    let n = 0;
    while (!done() && n < Math.ceil(maxSeconds * hz)) {
      frame(keys);
      n++;
    }
    assert.ok(done(), `Condizione non raggiunta in ${maxSeconds}s`);
    return n * dt;
  }
  return { ...player, world, cam, events, count, rays, shotTimes, frame, run, until, dt };
}

for (const hz of rates) {
  const check = (name, fn) => test(`${name} · ${hz} Hz`, fn);

  check('Spawn al Valeri e input vuoto senza deriva', () => {
    const { s, cam, run, events, look } = setup(hz);
    close(s.x, 68.35661);
    close(s.z, -137.95406);
    const initial = cam.position.clone();
    run(2, Object.create(null));
    assert.equal(cam.position.x, initial.x);
    assert.equal(cam.position.z, initial.z);
    close(cam.position.y, initial.y, 0.0041);
    assert.equal(s.speed, 0);
    assert.equal(events.length, 0);
    look(90, -100000, options);
    run(0.1);
    assert.ok(s.yaw > -0.776 && s.pitch < Math.PI / 2);
    look(0, 100000, options);
    run(0.1);
    assert.ok(s.pitch > -Math.PI / 2 && s.pitch < 0);
  });

  check('Corsa, scatto, diagonale normalizzata, arresto e consumo', () => {
    function distance(keys) {
      const p = setup(hz);
      p.moveTo(0, 0, 0);
      p.run(1, keys);
      const d = Math.hypot(p.s.x, p.s.z);
      assert.ok(p.count('step') >= 2);
      assert.equal(p.events.find((e) => e.name === 'step').data.material, 'stone');
      p.run(0.5);
      assert.ok(Math.hypot(p.s.vx, p.s.vz) < 0.001);
      assert.ok(Math.hypot(p.s.x, p.s.z) - d < 0.31);
      return { d, stamina: p.s.stamina };
    }
    const run = distance({ forward: true });
    const sprint = distance({ forward: true, sprint: true });
    close(run.d, 5.195, 0.03);
    close(sprint.d, 6.8, 0.03);
    close(distance({ forward: true, right: true }).d, run.d);
    assert.ok(sprint.stamina < run.stamina);
  });

  check('Collisione lungo un asse e scorrimento tangenziale', () => {
    const p = setup(hz, { blocked: (x, z) => z < -1 });
    p.moveTo(0, 0, 0);
    p.run(1, { forward: true, right: true });
    assert.ok(p.s.z >= -1 && p.s.z < -0.95);
    assert.ok(p.s.x > 2.5);
    p.run(0.5, { back: true });
    assert.ok(p.s.z > 0);
  });

  check('Accovacciamento, postura prona e rialzata prima del salto', () => {
    const p = setup(hz);
    p.press('crouch');
    p.run(0.7);
    close(p.s.eye, 1.08, 0.001);
    assert.ok(p.s.crouch > 0.99);
    p.press('prone');
    p.run(1, { forward: true });
    close(p.s.eye, 0.43, 0.001);
    assert.ok(p.s.prone > 0.99);
    close(Math.hypot(p.s.vx, p.s.vz), 1.04);
    p.press('jump');
    p.run(1);
    close(p.s.eye, 1.68);
    assert.equal(p.count('jump'), 0);
    p.press('crouch');
    p.run(0.5, { sprint: true, forward: true });
    assert.equal(p.s.posture, 0);
  });

  check('Salto con gravità, nessun doppio salto, un solo atterraggio', () => {
    const p = setup(hz);
    p.press('jump');
    p.run(0.3);
    close(p.s.feet - p.s.groundY, 0.9, 0.013);
    p.press('jump');
    p.run(0.4);
    assert.equal(p.count('jump'), 1);
    assert.equal(p.count('land'), 1);
    close(p.s.feet, p.s.groundY);
    assert.ok(p.s.land > 0);
    p.run(1);
    assert.ok(p.s.land < 0.001);
  });

  check('Scavalcamento, dislivello e blocco dei comandi incompatibili', () => {
    const p = setup(hz, {
      blocked: (x, z) => z < -0.5 && z > -1.3,
      alt: (x, z) => (z < -1.3 ? 3.25 : 3),
      vault: (x, z, fx, fz) => ({ x: x + fx * 2, z: z + fz * 2 }),
    });
    p.moveTo(0, 0, 0);
    p.press('jump');
    p.run(0.25, { aim: true });
    assert.ok(p.s.vault > 0.98 && p.s.feet > 4);
    p.press('two');
    p.press('fire');
    p.run(0.55);
    assert.equal(p.count('vault'), 1);
    assert.equal(p.count('land'), 1);
    assert.equal(p.s.weapon, 0);
    assert.equal(p.s.shots, 0);
    close(p.s.z, -2);
    close(p.s.feet, 3.25);
  });

  check('Mira progressiva, direzione del raggio e rientro presso una parete', () => {
    const p = setup(hz);
    p.frame({ aim: true });
    assert.ok(p.s.ads > 0 && p.s.ads < 0.9);
    p.run(0.5, { aim: true });
    close(p.s.ads, 1, 0.001);
    close(p.cam.fov, options.fov * 0.695, 0.01);
    const fired = p.frame({ aim: true, fire: true });
    assert.ok(fired.direction.angleTo(p.cam.getWorldDirection(new Vector3())) < 0.0004);
    assert.equal(p.s.flash, 1);
    assert.equal(p.s.kick, 1);
    p.world.hit = () => ({ distance: 0.2 });
    p.run(0.5, { aim: true });
    assert.ok(p.s.wall > 0.99 && p.s.ads < 0.01);
    close(p.cam.fov, options.fov, 0.05);
    p.world.hit = () => null;
    p.run(0.5, { aim: true });
    assert.ok(p.s.ads > 0.99);
  });

  check('Uscita dallo sprint e cancellazione degli input in pausa', () => {
    const p = setup(hz);
    p.run(1, { forward: true, sprint: true });
    p.press('fire');
    assert.equal(p.frame(), null);
    p.run(0.3);
    assert.equal(p.s.shots, 1);
    p.press('fire');
    p.press('jump');
    p.cancel();
    p.run(0.5);
    assert.equal(p.s.shots, 1);
    assert.equal(p.count('jump'), 0);
  });

  check('Comandi durante la ricarica e ritorno alla mira', () => {
    const p = setup(hz);
    p.press('fire');
    p.run(0.2, { aim: true });
    p.press('reload');
    p.press('fire');
    p.run(0.5, { aim: true, forward: true, sprint: true, fire: true });
    assert.ok(p.s.ads < 0.01);
    assert.equal(p.s.shots, 1);
    assert.equal(p.s.ammo, tools[0].capacity - 1);
    p.run(2, { aim: true });
    assert.ok(p.s.ads > 0.99);
    assert.equal(p.s.shots, 1);
    assert.equal(p.s.ammo, tools[0].capacity);
  });

  check('Salto anticipato nel breve intervallo prima di atterrare', () => {
    const p = setup(hz);
    p.press('jump');
    p.run(0.57);
    assert.ok(p.s.vertical < 0 && p.s.feet > p.s.groundY);
    p.press('jump');
    p.run(0.3);
    assert.equal(p.count('jump'), 2);
    assert.equal(p.count('land'), 1);
    p.run(0.7);
    assert.equal(p.count('land'), 2);
    assert.equal(p.s.feet, p.s.groundY);
  });

  check('Cambio durante la ricarica senza duplicare le cariche', () => {
    const p = setup(hz);
    p.press('reload');
    assert.equal(p.s.reload, -1);
    p.press('fire');
    p.run(0.2);
    p.press('reload');
    p.run(0.5);
    assert.ok(p.s.reload > 0);
    p.press('two');
    p.press('fire');
    p.press('reload');
    p.run(0.085);
    assert.equal(p.s.weapon, 0);
    p.run(0.105);
    assert.equal(p.s.weapon, 1);
    assert.equal(p.s.reload, -1);
    p.run(0.32);
    assert.equal(p.s.weapon, 1);
    assert.equal(p.s.shots, 1);
    p.press('one');
    p.run(0.6);
    assert.equal(p.s.ammo, tools[0].capacity - 1);
    assert.equal(p.count('insert'), 0);
    assert.equal(p.count('swap'), 2);
  });

  for (const [index, tool] of tools.entries()) {
    check(`${tool.name} · ciclo, ricarica parziale e ricarica automatica a secco`, () => {
      const p = setup(hz);
      if (index) {
        p.press('two');
        p.run(0.6);
      }
      p.frame({ fire: true });
      assert.equal(p.s.ammo, tool.capacity - 1);
      p.press('reload');
      p.press('reload');
      assert.equal(p.s.empty, false);
      const partial = p.until(() => p.s.reload < 0);
      close(partial, tool.duration[0], p.dt + 1e-6);
      assert.equal(p.s.ammo, tool.capacity);
      assert.equal(p.count('insert'), 1);
      p.until(() => !p.s.ammo, { fire: true });
      // At each frame boundary the device can be at most one frame late.
      // A timing remainder discarded on every shot would accumulate here.
      const burst = p.shotTimes.slice(1);
      assert.equal(burst.length, tool.capacity);
      for (let i = 0; i < burst.length; i++) {
        close(burst[i] - burst[0], i * tool.cycle, p.dt + 1e-6);
      }
      assert.equal(p.rays.length, tool.capacity + 1);
      assert.equal(p.count('shot'), 0); // il suono è emesso da CombatSystem
      p.until(() => p.s.reload >= 0, { fire: true });
      assert.equal(p.count('dry'), 1);
      assert.equal(p.s.empty, true);
      const empty = p.until(() => p.s.reload < 0);
      close(empty, tool.duration[1], p.dt + 1e-6);
      assert.ok(empty > partial);
      assert.equal(p.count('insert'), 2);
      assert.equal(p.count('reload'), 2);
      assert.equal(p.s.ammo, tool.capacity);
    });
  }
}
