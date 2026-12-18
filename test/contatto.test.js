import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Incubo, BOSSES } from '../src/incubo.js';
import {
  attacca,
  distanzaAssalto,
  urtaInfisso,
  orienta,
  BATTUTA,
  GESTO,
  faseAttacco,
} from '../src/sistemi/Contatto.js';
import { Branco } from '../src/moto/Branco.js';
import { inizio, ritmo } from '../src/moto/RegoleOrda.js';
import { stream } from '../src/sistemi/bilanciamento.js';
import { horde, pack, subset, unpack } from '../src/online/Pacchetti.js';
import { Traccia } from '../src/online/Replica.js';
import { squadra } from './supporto12.js';
function prova() {
  const rnd = stream(173),
    eventi = [];
  const g = new Incubo(
    { scene: new T.Scene(), cam: new T.PerspectiveCamera() },
    { alt: () => 0, blocked: () => false },
    (k, d) => eventi.push([k, d]),
    {},
    rnd,
  );
  const z = g.zombies;
  z.paths = { line: () => true, floor: () => 0 };
  const p = { x: 0, z: 1, feet: 0, yaw: Math.PI, posture: 0, member: 125, layer: 0 };
  function crea(tipo, boss) {
    const a = z.add(p, 12, boss, { x: 0, z: 0 }, tipo);
    Object.assign(a, {
      age: 4,
      cool: 0,
      birth: 1,
      sleep: false,
      dormiente: false,
      riposo: 0,
      pesoRiposo: 0,
      wake: 0,
      chant: 0,
      sees: true,
      stun: 0,
      aimId: p.member,
    });
    z.cooldown = 0;
    eventi.length = 0;
    return a;
  }
  return { g, z, p, evt: eventi, crea, rnd };
}
test('Contatto • tutte le fasi in ordine e un solo danno a 20, 30, 60 e 144 Hz', () => {
  const { crea, z, p, evt } = prova();
  for (const hz of [20, 30, 60, 144]) {
    const a = crea(0);
    const f = new Set();
    for (let j = 0; j < hz; j++) {
      a.cool -= 1 / hz;
      attacca(z, a, p, 1 / hz);
      if (a.swing) {
        const u = 1 - a.swing;
        f.add(faseAttacco(u));
        assert.equal(evt.length, +(u >= BATTUTA.contatto));
        if (a.assalto.esito === 1) assert.equal(evt[0][1].to, p.member);
      }
    }
    assert.deepEqual([...f], ['preparazione', 'anticipo', 'movimento', 'contatto', 'recupero', 'ritorno']);
    assert.equal(evt.length, 1);
    assert.equal(a.assalto, null);
  }
});
test('Contatto • schivata, giocatore prono, cambio di livello o bersaglio, stordimento, serramento chiuso', () => {
  const { crea, z, p, evt } = prova();
  for (const gesto of [
    () => (p.x = 0.878),
    () => (p.z = 2),
    () => p.member++,
    () => (p.feet = 1.73),
    () => (p.posture = 2),
    () => (p.layer = -1),
    () => (z.paths.line = () => false),
    (a) => (a.stun = 1),
    (a) => (a.frozen = 1),
    (a) => (a.dead = true),
  ]) {
    z.paths.line = () => true;
    Object.assign(p, { x: 0, z: 0.946, feet: 0, posture: 0, layer: 0 });
    const a = crea(0);
    for (let j = 0; j < 75; j++) {
      if (j === 16) {
        assert(a.swing && 1 - a.swing > BATTUTA.carica);
        gesto(a);
      }
      attacca(z, a, p, 1 / 60);
    }
    assert.equal(evt.length, 0, gesto.toString());
  }
});
test('Contatto • non colpisce di schiena, rotazione limitata e angolo bloccato in affondo', () => {
  const { crea, z, p, evt } = prova();
  const a = crea(0);
  a.yaw = Math.PI;
  attacca(z, a, p, 0.016);
  assert(!a.swing);
  for (let i = 0; i < 50; i++) {
    const v = a.yaw;
    orienta(a, p, 0, 0.02);
    assert(Math.abs(a.yaw - v) < 0.104);
  }
  for (let i = 0; i < 15; i++) attacca(z, a, p, 0.018);
  assert(a.swing > 0);
  const prima = a.yaw;
  p.x = 0.65;
  orienta(a, p, 1, 0.02);
  assert.equal(a.yaw, prima);
  assert(!evt.length);
});
test('Contatto • la scala richiede tempo e lo stesso appiglio, conserva il destinatario', () => {
  const { crea, z, p, evt } = prova();
  p.z = 0.22;
  p.feet = 0.71;
  for (const fuga of [0, 1, 2]) {
    const a = crea(0);
    a.edge = { ladder: { x: 0, z: 0 } };
    p.climbing = { x: 0, z: 0 };
    for (let j = 0; j < 60; j++) {
      if (j === 15) {
        assert.equal(evt.length, 0);
        assert(a.swing);
        if (fuga === 1) p.climbing = null;
        if (fuga === 2) p.climbing = { x: 1, z: 0.61 };
      }
      attacca(z, a, p, 1 / 60, true);
    }
    assert.equal(evt.length, fuga ? 0 : 1);
    if (!fuga) {
      assert.equal(evt[0][1].to, p.member);
      assert.equal(evt[0][1].gesto.tipo, GESTO.scala);
    }
  }
});
test('Contatto • spallata contro una porta, colpo a vuoto se si apre prima, nessun danno al giocatore', () => {
  const { crea, z, p, evt } = prova();
  for (const apri of [false, true]) {
    const a = crea(0),
      o = { x: 0, z: 0.326, y: 0, hw: 0.52, h: 2, m: 1, n: 0, radius: 0.53 };
    let volte = 0;
    urtaInfisso(a, o, () => volte++);
    for (let j = 0; j < 54; j++) {
      if (j === 9) {
        o.open = apri;
        assert.equal(volte, 0);
      }
      attacca(z, a, p, 1 / 60);
    }
    assert.equal(volte, apri ? 0 : 1);
    assert(!evt.length);
  }
});
test('Contatto • rete, nessuna riproduzione all’indietro, errori di quantizzazione sotto 4 mm', () => {
  const { crea, z, p } = prova();
  const a = crea(2);
  const shot = () => unpack(pack({ players: [] }, subset(horde([crea(0), a]), [1])).buffer).zombies[0];
  const t = new Traccia();
  t.push({ ...shot(), at: 100 });
  attacca(z, a, p, 0.043);
  const v = shot();
  assert(v.assalto);
  assert.equal(v.piastre, 3);
  for (const k of ['x', 'h', 'z']) assert(Math.abs(v.assalto[k] - a.assalto[k]) < 0.004);
  t.push({ ...v, at: 166 });
  let last = 1;
  for (let i = 101; i <= 166; i++) {
    const q = t.sample(i, true);
    if (q.swing) {
      assert(q.swing <= last && q.swing > 0.85);
      last = q.swing;
    }
  }
});
test('Muratore • le lastre proteggono il torace e cedono singolarmente. La testa resta esposta', () => {
  const { crea, z } = prova(),
    a = crea(2);
  const head = z.limbs.apply(a, 2, 0);
  assert(!head.armored);
  assert.equal(a.piastre, 3);
  for (let j = 0; j < 3; j++) {
    const d = z.limbs.apply(a, 12, 1);
    assert(d.armored && d.lastra);
    assert.equal(d.amount, 6);
    assert.equal(a.piastre, 2 - j);
  }
  assert.equal(z.limbs.apply(a, 12, 1).amount, 12);
});

test('Contatto • verifica la posa nel fotogramma del danno, tre posture e cinque boss', () => {
  const { crea, z, p, evt, rnd } = prova();
  const motore = new Branco();
  for (const tipo of [0, 1, 2, 3, 5, 7, 'morso', 'monco', 'boss'])
    for (let h = 0; h < 3; h++)
      for (let i = 0; i < 15; i++) {
        const a = crea(typeof tipo === 'number' ? tipo : 0, tipo === 'boss' ? BOSSES[i % 5] : null);
        if (tipo === 'monco' || tipo === 'morso') {
          a.armLoss = 1;
          a.body.removed[(i % 2) + 2] = 1;
        }
        if (tipo === 'morso') {
          a.armLoss = 2;
          a.body.removed[2] = a.body.removed[3] = 1;
          a.bite = true;
        }
        const d = distanzaAssalto(a) * (0.68 + 0.32 * rnd());
        p.x = (rnd() - 0.5) * 0.265;
        p.z = Math.sqrt(d * d - p.x * p.x);
        p.posture = h;
        a.yaw = 0;
        motore.reset();
        inizio(a);
        a.sees = true;
        for (let j = 0; j < 35; j++) {
          a.age += 1 / 60;
          attacca(z, a, p, 1 / 60);
          ritmo(a, 1 / 60);
          const pose = motore.sample(a, a.age, 0, () => 0);
          if (!evt.length) continue;
          const q = a.assalto;
          const m = pose.v[a.bite ? 2 : 8 + q.mano].clone().add(pose.root).multiplyScalar(a.scale);
          const errore = Math.hypot(m.x - p.x, m.z - p.z, Math.max(0, m.y - [1.8, 1.23, 0.6][h], -m.y));
          assert(errore < 0.337, JSON.stringify({ tipo, h, errore }));
          assert(1 - a.swing === BATTUTA.contatto);
          if (!a.bite) {
            assert(!a.body.removed[2 + q.mano]);
            assert(Math.abs(pose.v[8 + q.mano].distanceTo(pose.v[6 + q.mano]) - 0.266) < 1e-6);
          }
          break;
        }
        assert.equal(evt.length, 1);
        z.actors.pop();
        z.pool.push(a);
      }
});
test('Rete • il fotogramma che toglie salute e quello dello scudo portano lo stesso contatto', () => {
  const { g, list } = squadra(3);
  const a = g.people[1],
    r = a.c.run;
  r.timers.grace = r.timers.cool = 0;
  r.corazza = 5;
  const q = {
    x: 1,
    z: 2,
    y: 3,
    serial: 4,
    gesto: { tipo: GESTO.presa, x: 0.15, h: 1, z: 0.86, esito: 1, mano: 1 },
  };
  g.damage(a, 19, 'Infetto', q);
  for (const p of list) {
    const [scudo, danno] = p.events.filter((e) => e.kind === 'shield' || e.kind === 'damage').slice(-2);
    assert.equal(danno.d.to, a.id);
    assert.equal(scudo.d.id, a.id);
    assert.deepEqual(danno.d.gesto, q.gesto);
    assert.deepEqual(scudo.d.gesto, q.gesto);
    assert.equal(danno.d.serial, 4);
  }
});

test('Scala · il polso raggiunge la scarpa soltanto se il giocatore si ferma sui pioli', () => {
  const { crea, z, p, evt } = prova();
  for (const scappa of [false, true]) {
    const a = crea(0);
    a.edge = { ladder: { x: 0, z: 0 } };
    p.z = 0.019;
    p.climbing = { x: 0, z: 0 };
    p.feet = a.y + 1.852 * a.scale;
    for (let f = 0; f < 56; f++) {
      if (f === 16) {
        assert(a.swing > 0 && a.assalto.tipo === GESTO.scala);
        assert(a.assalto.h > 1.68 && a.assalto.h * 145 < 255);
        if (scappa) p.feet += 0.32;
      }
      attacca(z, a, p, 1 / 60, true);
    }
    assert.equal(evt.length, scappa ? 0 : 1);
  }
});
