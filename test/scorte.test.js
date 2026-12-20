import test from 'node:test';
import assert from 'node:assert/strict';
import { squadra } from './supporto12.js';
import { unpack } from '../src/online/Pacchetti.js';
import { mask } from '../src/online/Protocollo.js';
import { defaults, ripristinaComandi } from '../src/player.js';
import { FAMIGLIE, capienza, pacco, famiglia, lanciabile } from '../src/dispensa/Scorte.js';
import { Loadout, PRODUCTS_BY_ID as T, EQUIPMENT, FOOD } from '../src/sistemi/Dispensa.js';
import { bilancia } from '../src/sistemi/Provviste.js';
import { placeNear } from '../src/sistemi/InteractionManager.js';
import { firma } from '../src/online/Oggetti.js';

const foto = (g, p) => {
  g.snapshot(p.player, true);
  return unpack(p.buf.slice().buffer);
};
const { uvetta, pane, rigatoni, vinsanto, burrata, farina, mortadella, parmigiano } = T;
test('Comandi · nessuna sovrapposizione, anche migrando il vecchio G e tasti del mouse', () => {
  for (const stored of [
    undefined,
    { discard: 'KeyG', jump: 'KeyX', walk: 'KeyK' },
    { vote: 'KeyL', crouch: 'KeyV', fire: 'Mouse1', inspect: 'Mouse4', jump: 'KeyJ', aim: 'KeyY' },
  ]) {
    const b = ripristinaComandi(stored);
    assert.equal(Object.keys(b).length, Object.keys(defaults).length);
    assert.equal(new Set(Object.values(b)).size, Object.keys(defaults).length);
    for (const [k, v] of Object.entries(stored || {})) if (k !== 'discard') assert.equal(b[k], v);
    assert.equal(b.grenade, 'KeyG');
    assert(Object.values(b).every(Boolean));
  }
});
test('Ricette · otto famiglie esplicite e dieci lanciabili, nessuna ricarica dei monouso', () => {
  assert.equal(FAMIGLIE.length, 8);
  assert.equal(EQUIPMENT.filter(lanciabile).length, 10);
  for (const w of FOOD) {
    const f = famiglia(w);
    if (f < 0) {
      assert.equal(capienza(w), 0);
      continue;
    }
    assert(FAMIGLIE[f].chiavi.split(' ').includes(w.key), w.key);
    assert(pacco(w).reserve > 0);
    assert.equal(pacco(w, { reserve: 99999 }).reserve, capienza(w));
  }
  assert.equal(pacco(mortadella, { reserve: 100 }).reserve, 0);
  assert(!lanciabile(T.prosciutto));
});
test('Riserva finita, ricarica parziale, pacco condiviso, due armi della stessa famiglia', () => {
  const l = new Loadout();
  const w = T.pepe;
  assert.equal(famiglia(w), famiglia(uvetta));
  l.items = [uvetta.id, w.id];
  l.reserve[w.id] = capienza(w) - 1;
  l.reserve[uvetta.id] = 3;
  assert.equal(l.carica(uvetta, 8), 3);
  assert.equal(l.carica(uvetta, 8), 0);
  assert.equal(l.rifornisci(famiglia(rigatoni)), 0);
  assert.equal(l.rifornisci(famiglia(w), 1), 1);
  assert.equal(l.reserve[uvetta.id], uvetta.capacity);
  assert.equal(l.reserve[w.id], capienza(w) - 1);
  l.pieno();
  assert(!l.manca());
  assert.equal(l.rifornisci(famiglia(w)), 0);
});
test('Scorte · tre armi, un lanciabile, un pacco e una cassetta per ciascuna cella di Luco', () => {
  const { g } = squadra(1);
  const { loot } = g.world;
  const v = g.world.provviste;
  const seed = g.world.seed;
  const firma1 = firma(g.world);
  for (const n of [seed, 13, 475, 454516]) {
    g.world.seed = n;
    loot.start();
    v.start();
    assert.equal(loot.ordinari, 1080);
    assert.equal(loot.items.length, 1440);
    assert.equal(loot.riserve.length, 720);
    for (let i = 0; i < 360; i++) {
      const armi = loot.items.slice(i * 3, i * 3 + 3),
        granata = loot.items[1080 + i];
      assert(armi.every((a) => a.cell === i && !lanciabile(EQUIPMENT[a.id])));
      assert.equal(new Set(armi.map((o) => o.id)).size, 3);
      assert.equal(granata.cell, i);
      assert(lanciabile(EQUIPMENT[granata.id]));
      const siti = [...armi, granata, ...loot.riserve.slice(i * 2, i * 2 + 2)];
      assert.equal(new Set(siti.map((o) => [o.x, o.z, o.layer].join('/'))).size, 6);
      assert(siti.slice(3).every((o) => o.cell === i && !g.world.level.blocked(o.x, o.z)));
    }
    if (n === seed) assert.equal(firma1, firma(g.world));
  }
  assert(
    v.frigo.length >= 2 &&
      v.all.filter((o) => o.tipo === 'scaffale').length > 0 &&
      v.all.some((o) => o.layer < 0),
  );
});
test('Scambio · una sola copia del caricatore e dello scudo passa di mano, inclusi i residui', () => {
  const { g, step, list } = squadra(2);
  const [a, b] = g.people,
    l = a.c.loadout,
    r = b.c.loadout;
  assert(l.pickup({ ...parmigiano, guard: 118 }, a.player, a.c.run, null, true));
  assert.equal(a.c.run.shield, 118);
  assert(l.pickup({ ...vinsanto, reserve: 7, charge: 3, rank: 5 }, a.player, a.c.run, null, true));
  assert.equal(a.c.run.shield, 0);
  const o = g.world.loot.dropped.find((t) => t.id === parmigiano.id);
  assert.equal(o.guard, 118);
  const offerta = { do: 'offer', item: vinsanto.id, to: b.id };
  assert.equal(g.action(a.p, offerta), null);
  const atto = { do: 'acceptItem', to: a.id, serial: a.offered.serial };
  assert.equal(g.action(b.p, atto), null);
  assert.equal(g.action(b.p, atto), 'unavailable');
  assert(!l.items.includes(vinsanto.id));
  assert.equal(a.s.mag[vinsanto.id], 0);
  assert.equal(b.s.mag[vinsanto.id], 3);
  assert.equal(r.reserve[vinsanto.id], 7);
  assert.equal(r.levels.get(vinsanto.id), 5);
  step(2);
  const m = foto(g, list[1]);
  assert.equal(m.you.scorte[vinsanto.id], 7);
  assert.equal(m.you.mag[vinsanto.id], 3);
  assert.equal(m.world.d[0].find((row) => row?.[1] === parmigiano.id)[10], 118);
});
test('Granate · coppia uguale, sostituzione senza duplicati e consumo al contatto anche in rete', () => {
  const { g, send, step, list } = squadra(2);
  const [a] = g.people,
    l = a.c.loadout;
  const armi = l.items.slice();
  assert(l.pickup(pane, a.player, a.c.run));
  assert.deepEqual(l.granate, [pane.id, pane.id]);
  assert(l.pickup(burrata, a.player, a.c.run));
  assert.equal(g.world.loot.dropped.at(-1).id, pane.id);
  assert.deepEqual(l.granate, [pane.id, burrata.id]);
  send(0, { press: mask.selectGrenade | mask.torch });
  step(2);
  assert.equal(l.selezionata, pane.id);
  assert(a.s.torcia);
  send(0, { press: mask.grenade });
  step(3);
  assert.equal(l.quantita, 2);
  const m = foto(g, list[1]),
    p = m.players.find((p) => p.id === a.id);
  assert.equal(p.rapido, pane.id);
  assert.equal(p.action, 'grenade');
  assert(p.torcia);
  assert(p.doing > 0 && p.doing < 0.436);
  step(20);
  assert.equal(l.quantita, 1);
  assert.equal(l.selezionata, burrata.id);
  assert.deepEqual(l.items, armi);
  assert.deepEqual(foto(g, list[0]).you.bombe.slice(0, 2), l.granate);
  send(0, { press: mask.grenade });
  step(2);
  g.aid.down(a);
  step(24);
  assert.equal(l.selezionata, burrata.id);
  assert(!a.s.torcia && !a.s.rapida);
});
test('Presa · due giocatori contendono lo stesso oggetto abbandonato con 3 e 7 colpi', () => {
  const { g, step, send } = squadra(2);
  const [a, b] = g.people;
  const s = a.s;
  const p = { x: s.x, y: s.feet + 0.01, z: s.z - 1.06, layer: 0, appoggio: true };
  b.player.moveTo(s.x + 0.37, s.z, 0, -0.87);
  assert(a.c.loot.rilascia(pacco(vinsanto, { charge: 3, reserve: 7, rank: 4 }), p));
  step(11);
  for (let i = 0; i < 2; i++) send(i, { press: mask.interact, yaw: 0, pitch: -0.87 });
  step(30);
  const presi = [a, b].filter((p) => p.c.loadout.items.includes(vinsanto.id));
  assert.equal(presi.length, 1);
  assert.equal(presi[0].s.mag[vinsanto.id], 3);
  assert.equal(presi[0].c.loadout.reserve[vinsanto.id], 7);
  assert.equal(g.world.loot.dropped.length, 0);
  assert.deepEqual(presi[0].c.loadout.items, [uvetta.id, vinsanto.id]);
});
test('Frigo · otto quote indipendenti, nessun doppio addebito, stato coerente dopo un rientro', () => {
  const { g, list, step } = squadra(8);
  const v = g.world.provviste,
    o = v.frigo[0];
  for (const a of g.people) a.c.loadout.reserve[uvetta.id] = 0;
  for (const a of g.people) {
    assert(v.ritira(o, a.c));
    assert(!v.ritira(o, a.c));
    assert(a.c.loadout.reserve[uvetta.id] > 0);
  }
  step(2);
  for (const p of list) {
    const m = foto(g, p);
    assert.deepEqual(
      m.world.r.find((row) => row[0] === o.code),
      [o.code, o.quanti, o.prese],
    );
    assert(m.you.scorte[uvetta.id] > 0);
  }
  v.tempo = o.ripristino - 0.01;
  v.rifornisci();
  assert.ok(o.prese.length > 0);
  v.tempo += 0.02;
  v.rifornisci();
  assert.equal(o.quanti, -1);
  assert.deepEqual(o.prese, []);
});
test('Punto vendita · bancone e frigo sono indipendenti e il Valeri rifiuta lo spreco', () => {
  const { g, step, send } = squadra(2);
  const a = g.people[0],
    c = a.c,
    o = g.world.provviste.frigo[0],
    p = placeNear(o, 0, 1.693);
  c.loadout.reserve[uvetta.id] = 0;
  a.player.moveTo(p.x, p.z, -Math.atan2(o.n, o.m), -0.35);
  send(0, { press: mask.interact, yaw: a.s.yaw, pitch: a.s.pitch });
  step(26);
  assert(c.loadout.reserve[uvetta.id] > 0);
  c.run.economy.balance = 350;
  assert(c.shops.buy('valeri', 'spesa').ok);
  assert(!c.shops.buy('valeri', 'spesa').ok);
  assert.equal(c.run.economy.balance, 230);
  assert.equal(c.loadout.reserve[uvetta.id], capienza(uvetta));
});
test('Scarsità · risponde a pressione e autonomia, riuso delle sacche, premio boss garantito', () => {
  const magro = bilancia(20, 8, 0),
    ricco = bilancia(1, 1, 1);
  assert(magro.porzioni > ricco.porzioni && magro.probabilita > ricco.probabilita);
  const { g } = squadra(2),
    v = g.world.provviste,
    s = g.people[0].s;
  for (let i = 0; i < 110; i++) v.premio({ x: s.x, y: s.feet, z: s.z, layer: 0, boss: true });
  assert.equal(v.sacche.length, 48);
  assert(v.sacche.every((o) => o.tipo === 'boss'));
  assert(Math.hypot(v.sacche[0].x - s.x, v.sacche[0].z - s.z) > 0.9);
});

test('Partita lunga · si raccolgono ancora armi oltre il vecchio limite, replica dei soli oggetti vicini', () => {
  const { g, step, list } = squadra(1);
  const a = g.people[0],
    s = a.s;
  for (let i = 0; i < 112; i++)
    assert(
      a.c.loot.rilascia(pacco(rigatoni, { charge: 3, reserve: i }), {
        x: 418 + i,
        z: 128,
        y: 2.7,
        layer: 0,
        appoggio: true,
      }),
    );
  const l = a.c.loadout;
  assert(l.pickup(rigatoni, a.player, a.c.run, null, true));
  assert.equal(a.c.loot.dropped.length, 112);
  const item = { ...vinsanto, charge: 4, reserve: 9 };
  assert(l.pickup(item, a.player, a.c.run, null, true));
  assert.equal(a.c.loot.dropped.length, 113);
  step(1);
  assert.equal(foto(g, list[0]).world.d[0].length, 2);
  assert.equal(s.ammo, 4);
  const vicino = a.c.loot.dropped.at(-1);
  assert((vicino.x - s.x) ** 2 + (vicino.z - s.z) ** 2 < 4);
});
