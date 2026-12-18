import test from 'node:test';
import assert from 'node:assert/strict';
import { squadra } from './supporto12.js';
import { provenienza, ferita, conferma } from '../src/sistemi/Risposta.js';
import { Foley } from '../src/sistemi/Foley.js';
const { abs, PI } = Math;

test('Archi • coordinate mondo, angolo di visuale, attraversamento a ±π e colpo senza origine', () => {
  const s = { x: 0, z: 0, yaw: 0 };
  assert.equal(provenienza(s, { x: 0, z: -1 }), 0);
  const b = { x: 1, z: 0 };
  assert.equal(provenienza(s, b), PI / 2);
  s.yaw = PI / 2;
  assert.equal(provenienza(s, b), 0);
  s.yaw = PI + 0.02;
  assert(abs(provenienza(s, { x: 0, z: 1 }) + 0.02) < 1e-9);
  s.x = 2;
  assert(abs(provenienza(s, b) - PI / 2 + 0.02) < 1e-9);
  assert.equal(provenienza(s, s), undefined);
  assert.equal(provenienza(s, {}), undefined);
});
test('Ferite • soglie, continuità e rilascio progressivo fino a piena salute', () => {
  const zero = ferita(1);
  assert(Object.values(zero).every((n) => n === 0));
  for (const [m, s] of Object.entries({
    bordo: 0.75,
    stanchezza: 0.5,
    battito: 0.3,
    colore: 0.15,
    crisi: 0.05,
  })) {
    assert.equal(ferita(s)[m], 0);
    assert(ferita(s - 0.01)[m] > 0);
    for (let i = 0; i <= 1000; i++) {
      const a = ferita(i / 1000)[m],
        b = ferita((i + 1) / 1000)[m];
      assert(a >= b && a - b < 0.031 && b >= 0 && a <= 1);
    }
  }
});
test('Impatto • materiali, testa, eliminazione, gerarchia di lettura', () => {
  assert.equal(conferma({}).classe, 'regular');
  const a = conferma({ armored: true });
  assert.equal(a.classe, 'metal');
  const b = conferma({ critical: true, armored: true });
  assert.equal(b.classe, 'critical');
  const d = conferma({ killed: true });
  assert.equal(d.classe, 'kill');
  assert(
    a.priorita < b.priorita &&
      b.priorita < d.priorita &&
      d.priorita < conferma({ boss: true, killed: true }).priorita,
  );
});
test('Impatto • priorità per rosate, punto di emissione, altezza crescente per eliminazioni consecutive', () => {
  const samples = [],
    effetti = [],
    aptico = [];
  const f = new Foley({ opt: { haptic: true }, audio: { presa: (k, v) => samples.push({ k, v }) } });
  f.feedback = (v, t) => aptico.push({ v, t });
  f.play = (k, p, i, r) => effetti.push({ k, p, i, r });
  const point = { x: 1, y: 2, z: 3 };
  f.emit('impact', { point, armored: true, materia: 'ferro' });
  f.emit('impact', { point, materia: 'tessuto' });
  assert.equal(samples.length, 1);
  f.emit('impact', { point, killed: true, serie: 1, materia: 'osso' });
  assert.equal(samples[0].k, 'clang');
  assert.deepEqual(samples[1].v.position, point);
  assert(aptico[1].t > aptico[0].t);
  f.lastHit = f.lastKill = -1e3;
  f.emit('impact', { point, killed: true, serie: 2, materia: 'tessuto' });
  const note = effetti.filter((e) => e.k === 'tone');
  assert.equal(note.length, 4);
  assert(note[2].r > note[0].r);
});
test('Cooperativa • il server manda la vera origine al destinatario anche se la protezione assorbe tutto', () => {
  const { g, list } = squadra(2);
  const [a, b] = g.people;
  const r = a.c.run,
    hp = r.hp;
  r.corazza = 26;
  r.timers.grace = r.timers.cool = 0;
  const q = { x: a.s.x - 1.63, y: a.s.feet + 1, z: a.s.z + 0.93 };
  g.damage(a, 18, 'Custode', q);
  assert.equal(r.hp, hp);
  assert.equal(r.corazza, 8);
  for (const p of list) {
    const { kind, d } = p.event;
    assert.equal(kind, 'shield');
    assert.equal(d.id, a.id);
    assert.equal(d.x, q.x);
    assert.equal(d.difesa, 'corazza');
    assert.equal(d.left, 8);
  }
  r.timers.cool = 0;
  g.damage(a, 27, 'Custode', q);
  assert.equal(r.corazza, 0);
  assert.equal(r.hp, hp - 19);
  assert.equal(b.c.run.hp, b.c.run.maxHp);
  for (const p of list) {
    const { kind, d } = p.event;
    assert.equal(kind, 'damage');
    assert.equal(d.to, a.id);
    assert.equal(d.z, q.z);
    assert.equal(d.amount, 19);
  }
});
test('Cooperativa • replica di autore, armatura, zona e coordinate del bersaglio', () => {
  const { g, list } = squadra(2);
  const a = g.people[1];
  g.source = a;
  const z = g.z.add(a.s, 1, null, { x: a.s.x + 2, z: a.s.z + 1 }, 0);
  z.armor = 0.52;
  g.z.limbs.apply(z, 9, 1);
  for (const p of list) {
    const { kind, d } = p.event;
    assert.equal(kind, 'impact');
    assert.equal(d.id, a.id);
    assert.equal(d.armored, true);
    assert.equal(d.materia, 'ferro');
    assert.equal(d.pos[0], z.x);
  }
});

test('Relitti • angolo della cerniera, collisione coincidente e passaggio ai lati', () => {
  const { g } = squadra(2);
  const w = g.world,
    cars = w.parking.cars;
  assert.equal(cars.filter((b) => b.anta).length, 5);
  for (const b of cars) {
    if (!b.anta) continue;
    const { u, v, lun } = b.relitti,
      o = b.anta;
    assert(!o.disabled && o.solid && o.climb);
    assert(
      Math.hypot(
        b.x + b.m * u + b.n * v - o.x - o.n * lun * 0.5,
        b.z - b.n * u + b.m * v - o.z - o.m * lun * 0.5,
      ) < 0.001,
    );
    const x = o.x - o.n * lun * 0.41,
      z = o.z - o.m * lun * 0.41;
    assert.equal(w.level.blocked(x, z, 0.16), false);
    assert(w.interactions.blocked(x, z, 0, o.y + 0.24));
    const dx = 0.54 * o.m * b.relitti.lato,
      dz = -0.54 * o.n * b.relitti.lato;
    assert(!w.interactions.blocked(x + dx, z + dz, 0, o.y + 0.24));
  }
});
