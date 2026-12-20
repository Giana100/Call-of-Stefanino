import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Contorni } from '../src/fisica/Contorni.js';
import { Sensi, indole, caratteri, ricorda } from '../src/sistemi/Sensi.js';
import { ZombieAIController } from '../src/sistemi/ZombieAIController.js';
import { HordeDirector } from '../src/sistemi/HordeDirector.js';
import { FlowField } from '../src/infettiNav.js';
import { horde, pack, unpack } from '../src/online/Pacchetti.js';
import { ritmo, inizio } from '../src/moto/RegoleOrda.js';
import { Branco } from '../src/moto/Branco.js';
function scena(k = 0) {
  const m = new Contorni(() => 0, false);
  const env = { blocked: (x, z) => m.occupato(x, z), alt: () => 0 };
  const c = { engine: { contorni: m }, interactions: { local: [] } };
  const z = {
    engine: c.engine,
    level: env,
    director: new HordeDirector(),
    paths: { c, street: env, steer: () => false },
    field: new FlowField(env),
    actors: [],
    emit() {},
  };
  const ai = (z.ai = new ZombieAIController(z));
  const a = {
    x: 0,
    y: 0,
    z: -5,
    yaw: 0,
    age: 0,
    scale: 1,
    seed: 2.05,
    body: { blink: new Float32Array(6), removed: new Uint8Array(6), damage: new Float32Array(6) },
    danger: 4,
    index: 1,
    id: 2,
    type: 0,
    alert: 1,
    hp: 100,
    maxHp: 100,
    layer: 0,
    walk: 2,
    cool: 0,
    leap: 0,
    swing: 0,
    vx: 0,
    vz: 0,
    style: 1,
    aim: 0,
    size: 1,
  };
  const p = { x: 0, z: 5, layer: 0, feet: 0, yaw: 0 };
  ai.init(a, { id: 'paesano' }, p, 4, () => 0.1 * k + 0.026);
  Object.assign(a, { playerDistance: 10, udito: 1 });
  inizio(a);
  ai.tick(0.1, p);
  return {
    ai,
    a,
    z,
    p,
    c,
    m,
    s: ai.sensi,
    wall: (h = 2.24) =>
      m.aggiungi({
        x: 0,
        z: 0,
        y: 0,
        w: 3,
        d: 0.026,
        h,
        n: 0.37,
        m: 0.883,
        kind: 'facciata',
        material: 'Mattone',
      }),
  };
}
test('Sensi · linea tridimensionale e postura davanti a un cofano, anta da 26 mm e porta aperta', () => {
  const { a, s, p, wall } = scena();
  const o = wall(1.14);
  assert(s.vede(a, p, 10));
  p.posture = 2;
  a.perception = 23;
  assert(!s.vede(a, p, 10));
  p.posture = 0;
  o.h = 2.22;
  assert(!s.vede(a, p, 10));
  o.ghost = true;
  assert(s.vede(a, p, 10));
  o.ghost = false;
  o.material = 'Rete';
  assert(s.vede(a, p, 10));
});
test('Sensi · fascio da dietro, nebbia, gesto furtivo, materiali e soletta', () => {
  const { a, s, p, wall } = scena();
  a.yaw = Math.PI;
  assert(!s.vede(a, p, 10));
  p.torcia = true;
  assert(s.vede(a, p, 10, false, true) && a.luce);
  p.yaw = 1.82;
  assert(!s.vede(a, p, 10));
  p.yaw = 0;
  p.sprint = 0.85;
  assert(s.passi(a, p, 10) > 0);
  const o = wall();
  assert(!s.vede(a, p, 10) && !s.passi(a, p, 10));
  assert.equal(s.ascolta(a, p, 10, 12), 0);
  assert(s.ascolta(a, p, 10, 45) > 0);
  o.ghost = true;
  p.sprint = 0;
  p.speed = 3.5;
  p.silenzioso = true;
  assert(!s.passi(a, p, 3.1));
  p.silenzioso = false;
  assert(s.passi(a, p, 3.1));
  p.layer = -1;
  assert(!s.ascolta(a, p, 4, 67) && !s.vede(a, p, 10));
});
test('Sensi · perde un bersaglio dietro casa, cerca il punto visto, segue un richiamo separato', () => {
  const { a, ai, p, z, wall } = scena();
  ai.near(a, p);
  assert.equal(a.stato, 'avvista');
  ai.step(a, 0.12);
  ai.near(a, p);
  assert.equal(a.stato, 'insegue');
  wall();
  a.age += 0.23;
  p.z = 12;
  p.x = 0.56;
  ai.near(a, p);
  assert.equal(a.stato, 'perso');
  assert.equal(a.seekZ, 5);
  assert.equal(a.visto.x, 0);
  a.age += 0.99;
  ai.near(a, p);
  assert.equal(a.stato, 'cerca');
  assert.equal(a.indizio.z, 5);
  z.director.signal({ x: 1.33, z: -3.81 }, 22, 'vetro');
  a.age += 1;
  ai.near(a, p);
  assert.equal(a.stato, 'sente');
  assert.equal(a.sentito.x, 1.33);
  a.age += 0.41;
  ai.near(a, p);
  assert.equal(a.stato, 'indaga');
  a.memory = 0;
  ai.near(a, p);
  assert.equal(a.stato, 'cerca');
  a.age += 13;
  a.memory = 0;
  ai.near(a, p);
  assert.equal(a.stato, 'vaga');
});
test('Sensi · dieci temperamenti, soprassalto, attesa, urlo e risposta allo stordimento', () => {
  const v = caratteri.map((_, i) => scena(i));
  assert.deepEqual(
    v.map(({ a }) => a.carattere),
    caratteri,
  );
  assert(v[7].a.riflessi > v[1].a.riflessi && v[1].a.riflessi > v[0].a.riflessi);
  for (const k of [3, 8]) {
    const { a, ai, p } = v[k];
    ai.near(a, p);
    assert.equal(a.stato, 'inattivo');
    p.torcia = true;
    ai.near(a, p);
    assert(a.wake > 0 && !a.dormiente && !a.sleep);
  }
  const { a, ai, z, p } = v[5];
  a.stun = 0.11;
  ai.step(a, 0.05);
  assert.equal(a.stato, 'stordito');
  ai.step(a, 0.07);
  assert(a.berserk > 0 && a.rush > 0);
  const b = v[6].a;
  b.x = -1;
  z.player = p;
  z.actors = [a, b];
  ai.call(a, 'howl', 23, 4);
  assert.equal(b.seekZ, a.z);
  assert.notEqual(b.seekZ, p.z);
});
test('Tracce · aggira un edificio e raggiunge il punto ricordato senza consultare il campo del giocatore', () => {
  const { a, ai, p, wall, z } = scena();
  wall();
  ricorda(a, p, 'passi', 12);
  p.x = 25;
  p.z = 38;
  z.field.steer = () => {
    throw Error('Percorso vivo non consentito');
  };
  let deviazione = 0;
  for (let i = 0; i < 320; i++) {
    ai.tracce.tick(0.036, 1);
    a.age += 0.036;
    assert(ai.muovi(a, a.indizio));
    const dx = a.tx - a.x,
      dz = a.tz - a.z,
      d = Math.hypot(dx, dz);
    if (d > 0.001) {
      a.x += (dx / d) * Math.min(d, 0.057);
      a.z += (dz / d) * Math.min(d, 0.057);
    }
    deviazione = Math.max(deviazione, Math.abs(a.x));
    assert(!z.level.blocked(a.x, a.z));
    if (Math.hypot(a.x, a.z - 5) < 0.13) break;
  }
  assert(deviazione > 1.4 && Math.hypot(a.x, a.z - 5) < 0.13);
});
test('Pose · prova spalla a parete, seduta, ginocchio, guardia, risveglio e replica', () => {
  const { a, ai, z, wall } = scena(3);
  const motore = new Branco();
  a.riposo = 2;
  a.z = -0.32;
  const o = wall();
  o.n = 0;
  o.m = 1;
  ai.posa(a);
  assert.equal(a.riposo, 2);
  assert(a.riparo > 0.22 && a.riparo < 0.4);
  for (const k of [1, 2, 3, 4, 5, 6]) {
    a.riposo = k;
    a.stato = 'inattivo';
    a.sleep = k === 6;
    a.dormiente = !a.sleep;
    motore.reset();
    ritmo(a, 0.02);
    const pose = motore.sample(a, 2, 0, () => 0);
    const snap = () => unpack(pack({ players: [] }, horde([a])).buffer).zombies[0];
    const v = snap();
    assert.equal(v.riposo, k);
    assert.equal(v.pesoRiposo, 1);
    assert.equal(v.dormiente, a.dormiente);
    assert(pose.v.every((t) => Number.isFinite(t.length())));
    if (k === 3) assert(pose.root.y < 0.255);
    if (k === 4) assert(pose.root.y < 0.595 && pose.root.y > 0.422);
    a.wake = 0.34;
    assert(Math.abs(snap().wake - 0.34) < 0.015);
    a.wake = 0;
  }
});
