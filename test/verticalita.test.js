import test from 'node:test';
import assert from 'node:assert/strict';
import { squadra } from './supporto12.js';
import { placeNear } from '../src/sistemi/InteractionManager.js';
import { scavalco } from '../src/fisica/Scavalco.js';
import { stacco } from '../src/sistemi/Soglie.js';
import { Branco } from '../src/moto/Branco.js';
import { horde, pack, unpack } from '../src/online/Pacchetti.js';

const rete = (a) => unpack(pack({ players: [] }, horde([a])).buffer).zombies[0];
function prova() {
  const { g, step } = squadra(1),
    pl = g.people[0],
    p = pl.s,
    c = pl.c,
    z = g.z;
  g.game.waiting = 0;
  g.game.spawn = 350;
  c.run.timer('grace', 900);
  function colloca(b, u, v) {
    const loc = placeNear(b, u, v);
    c.player.moveTo(loc.x, loc.z, Math.atan2(-b.n, b.m), 0);
    step(5);
  }
  function genera(b, u, v, layer = 0, kind = 0) {
    const q = placeNear(b, u, v),
      y = layer ? c.engine.roofs.roof(q.x, q.z) + 0.041 : c.traversal.ground(q.x, q.z);
    const a = z.add(p, 4, null, { ...q, layer, y }, kind);
    Object.assign(a, {
      age: 3,
      birth: 1,
      riposo: 0,
      pesoRiposo: 0,
      sleep: false,
      dormiente: false,
      carattere: 'aggressivo',
      riflessi: 0.01,
    });
    return a;
  }
  return { g, step, p, c, z, colloca, genera };
}
test('Rimesse · la quota non ostruisce il percorso, una finestra chiusa ferma il giocatore, aperta lo lascia passare in entrambi i sensi', () => {
  const { g, p, c, colloca } = prova();
  for (const b of g.world.props.sheds) {
    colloca(b, 0, -0.71);
    const salto = (v, l) => {
      const a = placeNear(b, 0, v);
      return scavalco(
        c.fisica,
        { x: a.x, z: a.z, layer: 0, feet: c.traversal.ground(a.x, a.z), onGround: true },
        l * b.n,
        l * b.m,
      );
    };
    assert(!g.world.passaggi.blocked(b.x, b.z));
    assert(!salto(-2.52, 1));
    b.window.applyNetwork(true, 1, false, 1);
    assert(salto(-2.52, 1)?.window);
    assert(salto(-0.679, -1)?.window);
    assert(Math.abs(p.feet - b.y) < 0.07);
  }
});
test('Rimesse · un infetto vede attraverso il vetro, lo rompe, passa sotto l’architrave e posa i piedi in ciascuna delle otto rimesse', () => {
  const { g, z, c, p, colloca, genera, step } = prova();
  for (const [i, b] of g.world.props.sheds.entries()) {
    colloca(b, 0, 0.67);
    const aperta = i % 2 === 0;
    b.window.applyNetwork(aperta, 1, false, +aperta);
    const a = genera(b, 0, -3.85);
    const motore = new Branco();
    let picco = 0,
      tocchi = 0,
      arcate = 0;
    for (let j = 0; j < 320; j++) {
      step(1);
      if (a.assalto?.tipo === 5 && a.assalto.esito === 1 && Math.abs(a.swing - 0.469) < 0.001) tocchi++;
      if (a.edge?.arco) {
        const v = rete(a);
        assert(v.salto?.vetro && Math.abs(v.salto.t - a.edge.t) < 0.0021);
        assert(Math.abs(v.salto.appoggio - a.edge.appoggio) < 0.089);
        const q = motore.sample(a, z.time, 0, () => b.y);
        for (let k = 1; k < 18; k++) {
          const u = q.v[k].clone().add(q.root).multiplyScalar(a.scale);
          const d =
            (a.x + u.x * Math.cos(a.yaw) + u.z * Math.sin(a.yaw) - b.x) * b.n +
            (a.z - u.x * Math.sin(a.yaw) + u.z * Math.cos(a.yaw) - b.z) * b.m +
            1.58;
          const h = a.y + u.y - b.y;
          if (Math.abs(d) < 0.16) assert(h >= 0.87 && h <= 2.2, JSON.stringify({ i, k, d, h }));
        }
        picco = Math.max(picco, a.y - b.y);
        arcate++;
      } else if ((a.x - b.x) * b.n + (a.z - b.z) * b.m > -0.84) break;
    }
    assert.equal(tocchi, aperta ? 0 : 2);
    assert.equal(b.window.broken, !aperta);
    assert(arcate >= 13 && picco > 0.96 && picco < 1.115);
    assert(Math.hypot(a.x - p.x, a.z - p.z) < 1.63 && Math.abs(a.y - b.y) < 0.055);
    assert(!c.paths.blocked(a, a.x, a.z));
    z.actors.splice(z.actors.indexOf(a), 1);
    z.pool.push(a);
  }
});
test('Gronda · traiettoria libera, gravità, recupero e inibizione temporanea degli attacchi', () => {
  const { g, z, p, c, genera, colloca, step } = prova();
  const b = g.world.props.sheds[0];
  colloca(b, 0, -4);
  const a = genera(b, 0, -1.85, 1, 10);
  assert(stacco(c.paths, a, p));
  assert(rete(a).salto.caduta);
  const y0 = a.y,
    v = [];
  for (let i = 0; i < 70 && a.edge; i++) {
    step();
    v.push(a.y);
  }
  assert(!a.edge && a.layer === 0 && a.atterrato > 0.58 && y0 - a.y > 2.55);
  assert(rete(a).atterrato > 0.58);
  assert(v.slice(4, -2).every((h, i) => v[i + 5] - h < h - v[i + 3] + 0.0001));
  a.cool = 0;
  step(5);
  assert(!a.swing);
  step(22);
  assert(!a.atterrato);
});

test('Cortili · dieci punti di presa completi solo durante la notte', () => {
  const { c, p } = prova();
  c.interactions.local = c.interactions.solids;
  const punti = c.notte.cortili.filter((o) => o.kind !== 'ringhiera' && o.h > 0.45);
  assert.equal(punti.length, 10);
  const tipi = {};
  for (const o of punti) {
    const d = o.hd + 0.81,
      x = o.x + d * o.n,
      z = o.z + d * o.m,
      feet = c.traversal.ground(x, z);
    Object.assign(p, { x, z, feet, onGround: true, posture: 0, layer: 0, phase: 0 });
    assert(c.fisica.libero(p, x, z));
    const e = c.traversal.vault(p, -o.n, -o.m);
    assert.equal(e?.kind, o.kind);
    if (o.kind === 'panca')
      assert(
        Math.abs(e.cima - e.handY - 0.35) < 0.001,
        'I piedi superano lo schienale, le mani poggiano sulla seduta',
      );
    if (o.kind === 'balcony') assert.equal(e.fascia, 'presa');
    tipi[o.kind] = (tipi[o.kind] || 0) + 1;
  }
  assert.deepEqual(tipi, { panca: 3, cassonetto: 3, balcony: 4 });
  c.notte.avvia(false);
  assert(c.notte.cortili.every((o) => o.disabled));
  c.notte.avvia(true);
  assert(c.notte.cortili.every((o) => !o.disabled));
});

test("Cortile · l'inseguitore prende la rincorsa prima della deviazione e atterra oltre il muro", () => {
  const { p, c, z, step } = prova(),
    yaw = Math.atan2(1.59, -0.953),
    n = Math.sin(yaw),
    m = -Math.cos(yaw);
  const X = 85.93,
    Z = -113.5;
  c.player.moveTo(X + n * 3.6, Z + m * 3.6, yaw + Math.PI, 0);
  step(5);
  const x = X - n * 2.65,
    h = Z - m * 2.65,
    y = c.traversal.ground(x, h);
  const a = z.add(p, 4, null, { x, z: h, y, layer: 0 }, 0);
  Object.assign(a, {
    age: 3,
    birth: 1,
    riposo: 0,
    pesoRiposo: 0,
    sleep: false,
    dormiente: false,
    carattere: 'aggressivo',
    riflessi: 0.01,
    udito: 1.4,
    yaw: Math.atan2(n, m),
    pace: 2.01,
  });
  let rincorsa = 0,
    salti = 0;
  for (let i = 0; i < 130; i++) {
    step();
    if (a.rincorsa) rincorsa++;
    if (a.edge?.arco?.kind === 'muro') salti++;
    if (!a.edge) {
      assert(!c.paths.blocked(a, a.x, a.z));
      if (salti) break;
    }
  }
  assert(rincorsa > 4 && salti > 12);
  assert(!a.edge && (a.x - X) * n + (a.z - Z) * m > 1.52);
});
