import test from 'node:test';
import assert from 'node:assert/strict';
import { Ray } from 'three';
import { setup, V, opt } from './banco.js';
import { FOOD, PRODUCTS_BY_ID as W, EQUIPMENT } from '../src/sistemi/Dispensa.js';
import { Diario } from '../src/sistemi/Diario.js';
import { GRUPPO } from '../src/brigata/Registro.js';
import { scatta, sfoglia } from '../src/brigata/Memoria.js';
import { Piazza, luci } from '../src/brigata/Piazza.js';
import { InteractionManager } from '../src/sistemi/InteractionManager.js';
import { steccati, sfonda, varco } from '../src/brigata/Varchi.js';
import { azioni } from '../src/brigata/Attacchi.js';
import { squadra } from './supporto12.js';
import { unpack } from '../src/online/Pacchetti.js';
function campo(wall) {
  const b = setup(wall),
    { game, combat, context, s, player, add, loadout } = b;
  const m = game.piazza,
    B = combat.banda;
  const ray = (x = 0, y = 0, z = -1) => new Ray(V(0, 1.11, 0), V(x, y, z).normalize());
  const scegli = (k) => {
    loadout.pickup(W[k], player, b.run);
    player.equip(W[k].id, true);
    B.prepara(s);
    B.attiva(W[k]);
    return W[k];
  };
  const prendi = (k) => m.azioni.find((q) => q.k === k && !q.fine);
  const mira = (a) => {
    const cam = context.engine.cam;
    cam.position.set(0, 1.22, 0);
    cam.lookAt(a.x, a.y + 1, a.z);
    cam.updateMatrixWorld(true);
    s.ads = 1;
    return B.mira();
  };
  const forte = (x = 0, z = -3, t = 0) => {
    const a = add(x, z, null, t);
    a.hp = a.maxHp = 3000;
    return a;
  };
  const usa = (r = ray()) => combat.fire(r, s);
  const alt = (r = ray()) => B.alternativa(r, s, W[B.w.key]);
  return { ...b, m, B, scegli, prendi, mira, forte, usa, alt, ray };
}
test('Venti nuove specialità, ricette precedenti presenti e migrazione senza perdita di varianti', () => {
  assert.equal(FOOD.length, 84);
  assert.deepEqual(Object.keys(GRUPPO).sort(), Object.keys(azioni).sort());
  const k = FOOD.filter((w) => w.gruppo);
  assert.equal(k.length, 20);
  const equip = k.map((w) => w.gruppo.prima);
  const storage = {
    getItem: () =>
      JSON.stringify({
        edizione: 13,
        equipment: [...equip, 'ceci', 'gorgonzola', 'lambrusco', 'grissini', 'lampredotto'],
        prodotti: { compact: { usi: 57, eliminati: 26, variante: 8 } },
        dayKit: 2,
      }),
    setItem() {},
  };
  const diary = new Diario(storage);
  diary.importa({});
  assert.equal(diary.data.dayKit, 2);
  assert.equal(EQUIPMENT[2].key, 'dado');
  assert.deepEqual(diary.scheda(2), { usi: 57, eliminati: 26, variante: 8 });
  for (const w of k) {
    assert(diary.data.equipment.includes(w.key));
    assert(!W[w.gruppo.prima]);
  }
  for (const w of ['viola', 'fionda', 'chianti', 'balestra', 'brodo'])
    assert(diary.data.equipment.includes(w));
  const fresh = new Diario({
    getItem: () => JSON.stringify({ edizione: 14, equipment: ['ceci'] }),
    setItem() {},
  });
  assert(!fresh.data.equipment.includes('fionda'));
});
test('01 · Giana manda una nave al messaggio 150 e conserva il conteggio a ricarica parziale', () => {
  const { scegli, prendi, usa, tick, forte, B, ray } = campo();
  assert.equal(scegli('meganavi').cycle * 150, 60);
  for (let i = 0; i < 149; i++) usa();
  assert.equal(B.d.navi, 149);
  assert(!prendi('nave'));
  const a = forte(6, -8),
    lontano = forte(23, -8);
  usa();
  assert(prendi('nave'));
  tick(6.3);
  assert(a.dead);
  assert(!lontano.dead);
  assert.equal(B.d.navi, 0);
});
test('02 · Menga acceca per cinque secondi, lascia lo spavento e rischia il richiamo', () => {
  const { scegli, prendi, usa, alt, tick, forte, B, mira } = campo();
  scegli('mimetico');
  const a = forte();
  usa(mira(a));
  tick(0.23);
  assert.equal(a.regia.k, 'camaleonte');
  tick(5.1);
  assert(!a.regia);
  assert(a.confused > 0);
  assert(!prendi('camaleonte'));
  usa(mira(a));
  tick(0.78);
  alt();
  tick(1.07);
  assert(B.d.accecato > 0);
  assert(!a.regia);
});
test('03 · Pie ferma i raggi alla copertura e attraversa una strettoia solo ruotato', () => {
  for (const angolo of [false, true]) {
    const { context, prendi, scegli, usa, tick, s } = campo();
    context.under = { portals: [] };
    const porte = (context.interactions = new InteractionManager(context));
    for (let i of [-1, 1]) porte.add({ x: i * 1.02, y: 0, z: -3, h: 3, w: 1.07, d: 0.25, solid: true });
    context.raycast = (r, d) => porte.raycast(r, d);
    scegli('divano');
    s.alt = angolo;
    usa();
    tick(1);
    const o = prendi('riparo');
    assert(o);
    assert.equal(o.z < -3, angolo);
    assert(porte.blocked(o.x, o.z, 0, o.y));
    assert(porte.raycast(new Ray(V(0, 0.7, 0), V(0, 0, -1)), 40));
    assert(!porte.raycast(new Ray(V(0, 1.8, 0), V(0, 0, -1)), 40));
    tick(63);
    assert(!porte.blocked(o.x, o.z, 0, o.y));
  }
});
test('04 · A ogni ricarica di Tizzi cambia esattamente un pezzo. Alla nona compare il cannone', () => {
  const { scegli, prendi, s, player, combat, usa } = campo();
  const w = scegli('teseo');
  for (let i = 0; i < 9; i++) {
    const prima = [...(s.gruppo.pezzi || [0, 0, 0, 0, 0])];
    s.ammo = --s.mag[w.id];
    player.press('reload');
    for (let j = 0; j < 123; j++) {
      player.update(1 / 60, {}, opt);
      combat.tick(1 / 60, s);
    }
    assert.equal(s.gruppo.pezzi.filter((x, j) => x !== prima[j]).length, 1);
  }
  assert.equal(s.gruppo.barca, 9);
  usa();
  assert(prendi('palla'));
});
test('05 · Solo un velivolo ostile subisce danno. Il trampolino solleva anche un boss', () => {
  const { add, scegli, mira, usa, alt, tick } = campo();
  const a = add(0, -4, { id: 'merenda', name: 'Prova', color: 0x887755 });
  scegli('nofly');
  usa(mira(a));
  assert.equal(a.hp, a.maxHp);
  alt(mira(a));
  tick(0.52);
  assert(a.volante && a.y > 1);
  usa(mira(a));
  assert(a.hp < a.maxHp);
  tick(2.5);
  assert.equal(a.y, 0);
  assert(!a.regia);
});
test('06 · Le luci di Luco si consumano una volta sola e ritornano con la nuova partita', () => {
  const { scegli, s, usa, player, m, tick, prendi } = campo();
  const w = scegli('comune');
  assert.equal(w.capacity, luci.length);
  for (let i = 0; i < luci.length; i++) usa();
  assert.equal(m.buio.size, luci.length);
  assert.equal(s.ammo, 0);
  player.press('reload');
  tick(0.1);
  assert(s.gruppo.ticket);
  assert.equal(s.ammo, 0);
  m.pulisci();
  tick(0.1);
  assert.equal(s.ammo, luci.length);
  assert(!prendi('scossa'));
});
test('05b · Il bersaglio sopravvissuto non resta sospeso', () => {
  const { forte, scegli, mira, usa, alt, tick } = campo();
  const a = forte();
  scegli('nofly');
  alt(mira(a));
  tick(0.9);
  usa(mira(a));
  assert(!a.dead);
  assert(a.hp < a.maxHp);
  tick(2.5);
  assert.equal(a.y, 0);
  assert(!a.regia);
  assert(!a.volante);
});
test('07 · Il cinghiale sfonda una campata senza aprire varchi nei muri, poi sceglie il tortello', () => {
  const { scegli, m, usa, B, forte, tick, prendi, events } = campo();
  const w = scegli('cinghiale'),
    v = steccati[0];
  assert(!sfonda(B, { point: v, material: 'Calce' }, V(1, 0, 0), w));
  assert(sfonda(B, { point: v, material: v.legno ? 'Arredo' : 'Rete' }, V(1, 0, 0), w));
  assert(varco(m, v.x, v.z));
  const a = forte();
  usa();
  tick(0.32);
  assert(a.hp < a.maxHp);
  const q = prendi('cinghiale');
  B.crea('pasta', V(q.x + 2, 0, q.z), 4);
  tick(0.71);
  assert(q.mangia);
  assert(!events.some(([k]) => k === 'bounce'));
});
test('08 · Simo strappa due persone da una foto, cambia oggetto e ricompone entrambi', () => {
  const { scegli, usa, B, s, forte, alt, tick, game } = campo();
  const a = forte(-0.6, -4),
    z = forte(0.83, -5),
    fuori = forte(8, -4);
  scegli('foto');
  usa();
  assert.equal(B.d.carta[1].length, 2);
  alt();
  tick(0.6);
  alt();
  assert(a.dead && z.dead && !fuori.dead);
  scegli('salame');
  scegli('foto');
  s.albumAperto = true;
  s.ordine = 1;
  tick(0.04);
  assert.equal(game.zombies.count, 1);
  s.alt = true;
  tick(0.04);
  assert.equal(game.zombies.count, 3);
  sfoglia(B, true);
  assert.equal(game.zombies.count, 3);
});
test('09 · Yogurt, tre guarnizioni e porzione trattenuta alla ricarica', () => {
  const { scegli, usa, B, forte, alt, tick, s, combat, player, events } = campo();
  const a = forte();
  const w = scegli('yogurt');
  usa();
  assert(a.snare > 0);
  assert(events.filter(([k]) => k === 'trace').length >= 5);
  alt();
  usa();
  assert(a.honey > 0);
  tick(0.21);
  alt();
  s.shots = 3;
  usa();
  assert(combat.attese.some((q) => q.live));
  s.ammo = --s.mag[w.id];
  player.press('reload');
  for (let j = 0; j < 141; j++) {
    player.update(1 / 60, {}, opt);
    tick(1 / 60);
  }
  assert.equal(s.ammo, w.capacity - 5);
});
test('10 · Il dado dà tutti e venti gli esiti, la bandierina è innocua', () => {
  for (let i = 1; i <= 20; i++) {
    const { scegli, forte, usa, context, B, tick, prendi, mira } = campo();
    const a = forte(),
      dietro = forte(0, 3);
    scegli('dado');
    context.rng = () => (i - 0.5) / 20;
    usa(mira(a));
    assert.equal(B.d.dado, i);
    if (i === 1) {
      assert.equal(a.hp, a.maxHp);
      assert(dietro.hp < dietro.maxHp);
    } else if (i < 6) {
      assert.equal(a.hp, a.maxHp);
      assert.equal(prendi('fumetto').info[0], 'BANG');
    } else if (i === 15) {
      assert(prendi('finestra'));
      tick(0.8);
      assert(a.hp < a.maxHp);
    } else if (i === 20) assert(a.dead);
    else if (i > 15) assert(a.maxHp - a.hp > 200);
    else assert(a.hp < a.maxHp);
  }
});
test('11 · Usucapione richiede una mira continua. Contratto, protezione e alleato persistono', () => {
  const { scegli, forte, mira, tick, run, s, prendi, game } = campo();
  const a = forte();
  scegli('usucapione');
  mira(a);
  tick(2.5);
  s.ads = 0;
  tick(0.1);
  mira(a);
  tick(3);
  assert(!a.disarmato);
  tick(2.13);
  assert(a.disarmato);
  assert(!a.espropriato);
  tick(5.13);
  assert(a.espropriato && run.corazza > 0);
  assert(!a.dead);
  tick(10);
  assert(a.dead && prendi('amico'));
  const e = forte(1, -5);
  scegli('pane');
  tick(1.3);
  assert(e.hp < e.maxHp);
  assert(prendi('amico'));
});
test('12 · Quattordici tortelli e una tavolata che interrompe l’attacco', () => {
  const { scegli, forte, prendi, usa, combat, tick } = campo(4);
  const a = forte(2, -3);
  a.hp = a.maxHp = 1e5;
  scegli('quattordici');
  for (let i = 0; i < 13; i++) usa();
  tick(2.7);
  assert(!prendi('cena'));
  usa();
  tick(0.25);
  assert(combat.zones.some((q) => q.live && q.kind === 'sugo'));
  tick(2.2);
  assert(prendi('cena'));
  assert.equal(a.regia?.k, 'cena');
  tick(9);
  assert(!a.regia);
});
test('13 · Tornio del Poiana, velocità crescente e lancio al rilascio senza legare lo slot riciclato', () => {
  const { scegli, s, forte, usa, tick, B, prendi, game } = campo();
  const a = forte(0, -1.41),
    v = forte(1.21, -2);
  scegli('tornio');
  s.primario = true;
  usa();
  tick(0.31);
  const giri = B.d.giri;
  tick(0.72);
  assert(B.d.giri > giri);
  assert(v.hp < v.maxHp);
  s.primario = false;
  tick(0.3);
  assert(a.z < -3);
  tick(3);
  assert(!prendi('giro'));
  assert(!a.regia);
});
test('14 · IO NON CI e risposta rinviata del boss per una sola ondata', () => {
  const { forte, add, context, scegli, usa, mira, tick, game, m } = campo();
  scegli('nonci');
  const a = forte();
  usa(mira(a));
  tick(1.21);
  assert(a.dead);
  const capo = add(0, -4, { id: 'merenda', name: 'Boss', color: 0x995533 });
  context.rng = () => 0.1;
  usa(mira(capo));
  tick(1.22);
  assert(capo.dead);
  assert.equal(m.ritorni.length, 1);
  // Anche la decima ha un boss previsto. Non deve rinviare il rientro all'undicesima.
  game.begin(10);
  tick(0.15);
  assert.equal(m.ritorni.length, 0);
  const invitato = game.state.boss,
    serial = invitato.serialNo;
  assert.equal(invitato?.id, 'merenda');
  assert.equal(game.warned, false);
  game.state.remaining = 0;
  game.waiting = 0;
  game.update(0.05, context.player.s);
  assert.equal(game.state.boss, invitato);
  context.combat.banda.congeda(invitato);
  game.update(0.05, context.player.s);
  assert.equal(game.state.phase, 'warning');
  assert.equal(game.done, false);
  game.pending = { x: 0, z: -11 };
  game.state.timer = 0.01;
  game.update(0.05, context.player.s);
  assert.equal(game.state.phase, 'boss');
  assert.notEqual(game.state.boss?.serialNo, serial);
  context.combat.banda.congeda(game.state.boss);
  game.update(0.05, context.player.s);
  assert.equal(game.state.phase, 'rest');
});
test('15 · Undici euro, armatura rimossa, deviazione, morso singolo e metà portata', () => {
  const { scegli, usa, alt, tick, B, forte, run, s } = campo();
  scegli('undici');
  const a = forte(0, -3.4);
  a.boss = true;
  a.armor = 0.57;
  const q = B.crea('palla', V(0.2, 1, -1.8), 1, null, { vel: V(0, 0, 10) });
  usa();
  assert.equal(a.armor, 0);
  assert(a.stun > 1);
  assert(q.deviato && q.vel.z < 0);
  const hp = a.hp;
  run.hp = 21;
  alt();
  tick(1.3);
  const curato = run.hp;
  assert(curato > 21);
  alt();
  assert.equal(curato, run.hp);
  assert(s.gruppo.dente);
  usa();
  assert.equal(a.hp, hp);
});
test('16 · Pari forza all’infinito e nessun blocco quando si passa a un’altra arma', () => {
  const { scegli, mira, usa, forte, tick, prendi, m } = campo();
  const a = forte(-1.5, -3),
    z = forte(1.5, -3);
  scegli('fune');
  usa(mira(a));
  usa(mira(z));
  scegli('caffe');
  tick(16);
  assert(prendi('fune'));
  assert(a.dead && z.dead);
  const remoto = new Piazza();
  remoto.applica(JSON.parse(JSON.stringify(m.quadro())));
  assert.equal(remoto.azioni.find((q) => q.k === 'fune').info[3], 0);
});
test('17 · Il pinguino si avvia a nord verso la croce e l’osservatore lascia l’orda', () => {
  const { scegli, usa, tick, prendi, forte } = campo();
  const a = forte(0.32, -16.9);
  a.yaw = 0;
  scegli('pinguino');
  usa();
  tick(2);
  assert(!a.dead);
  tick(2.9);
  assert(a.dead);
  assert(prendi('corteo'));
  const v = prendi('pinguino');
  assert(v.z < -14);
  assert(v.x < 0);
});
test('18 · Il sondaggio si ripete al pareggio e ciascuna delle cinque delibere è eseguibile', () => {
  for (let k = 0; k < 5; k++) {
    const { scegli, forte, s, m, usa, tick, prendi } = campo();
    const a = forte();
    s.member = 1;
    scegli('sondaggio');
    usa();
    const id = m.proposte.id;
    assert(m.vota(1, id, 1));
    assert(m.vota(2, id, 2));
    assert(!m.vota(3, id, 5));
    tick(5.03);
    assert.notEqual(m.proposte.id, id);
    assert(!m.vota(1, id, 4));
    m.vota(1, m.proposte.id, k);
    m.vota(1, m.proposte.id, k);
    assert.equal(m.proposte.voti.size, 1);
    tick(5.03);
    assert(!m.proposte);
    assert(a.dead);
    if (k === 1) assert(prendi('capra'));
    if (k === 2) assert(prendi('corriera'));
    if (k === 3) assert(prendi('amico'));
    if (k === 4) assert(m.ritorni.length);
  }
  const { scegli, forte, m, usa, tick } = campo();
  forte();
  scegli('sondaggio');
  usa();
  tick(3.81);
  assert.equal(m.proposte.voti.size, 3);
});
test('19 · Tavolo, porzioni senza fine e santino sotto il piede corto', () => {
  const { scegli, s, player, alt } = campo();
  scegli('proloco');
  const raffica = () => {
    let n = 0,
      r = 0;
    for (let i = 0; i < 126; i++) {
      const t = player.update(1 / 60, { fire: true }, opt);
      if (t) {
        n++;
        r += Math.abs(t.direction.x);
      }
    }
    assert(n > 24);
    return r / n;
  };
  const aperto = raffica();
  alt();
  const chiuso = raffica();
  assert.equal(s.ammo, 1);
  assert(s.gruppo.santino);
  assert(aperto > chiuso * 4);
});
test('20 · Tre secondi per la conferma, ritorno allo scadere e seconda vittima nel passato', () => {
  const { scegli, forte, usa, mira, tick, s, B, prendi } = campo();
  scegli('retro');
  const a = forte();
  mira(a);
  tick(0.01);
  assert.equal(a.hp, 0);
  assert(a.sospeso);
  tick(3.09);
  assert.equal(a.hp, a.maxHp);
  assert(!a.sospeso);
  assert.equal(prendi('fumetto').info[0], 'Oh, allora?');
  tick(1.42);
  assert(a.sospeso);
  usa(mira(a));
  tick(0.44);
  assert(a.dead);
  assert.equal(B.d.passato, 1);
  assert.equal(prendi('ieri').info[2], 1164);
});
test('Carrello di Luco · le altre sette persone vedono il voto, lo stesso lampione spento e il riparo', () => {
  const { g, list, step, room } = squadra(8, 1723, { frequency: 0 });
  const a = g.people[0],
    c = a.c,
    b = c.combat.banda;
  const mira = new Ray(V(a.s.x, a.s.feet + 1.19, a.s.z), V(0, 0, -1));
  const usa = (k) => {
    c.loadout.pickup(W[k], a.player, c.run);
    a.player.equip(W[k].id, true);
    g.source = a;
    g.fire(a, mira);
    g.source = null;
  };
  usa('comune');
  const x = g.z.add(a.s, 1, null, { x: a.s.x, z: a.s.z - 1.63 });
  x.birth = 1;
  g.z.rig.sample(x, g.z.time);
  usa('sondaggio');
  const q = g.game.piazza.proposte;
  assert(q);
  const p = mira.at(4, V());
  p.y = g.world.level.alt(p.x, p.z);
  b.crea('riparo', p, 62, null, { yaw: 1.32, info: [0] });
  for (let i = 0; i < 8; i++)
    list[i].write('act', { seq: 1, round: room.round, do: 'voto', urna: q.id, scelta: i % 3 });
  step(3);
  assert.equal(q.voti.size, 8);
  for (let p of list) {
    g.snapshot(p.player, true);
    const u = unpack(p.buf.slice().buffer);
    const m = new Piazza();
    m.applica(u.piazza);
    assert.equal(m.buio.size, 1);
    assert.equal(m.proposte.id, q.id);
    assert.equal(m.ripari.length, 1);
    assert.deepEqual(m.proposte.info.slice(0, 5), [3, 3, 2, 0, 0]);
  }
});
test('Retroattiva · lasciare la partita ripristina il bersaglio senza creare un altro effetto', () => {
  const { scegli, forte, mira, tick, m, combat } = campo();
  scegli('retro');
  const a = forte();
  mira(a);
  tick(0.11);
  assert(a.sospeso);
  combat.reset();
  assert.equal(a.hp, 3000);
  assert.ok(!a.regia && !a.sospeso);
  assert.equal(m.azioni.length, 0);
});
test('Ritorni · due boss ricomposti non fanno finire l’ondata alla prima uscita', () => {
  const { B, game, add, s, scegli, usa, mira, tick, m, context } = campo();
  scegli('nonci');
  context.rng = () => 0.1;
  const a = add(0, -4, { id: 'merenda', name: 'Boss 1', color: 0x77ff55 });
  const b = add(-3, -4, { id: 'panino', name: 'Boss 2', color: 0x887733 });
  usa(mira(a));
  tick(1.22);
  usa(mira(b));
  tick(1.22);
  assert.equal(m.ritorni.length, 2);
  game.begin(11);
  tick(0.15);
  assert.equal(m.ritorni.length, 0);
  const primo = game.state.boss;
  assert.ok(primo);
  B.congeda(primo);
  assert.notEqual(game.state.boss?.id, primo.id);
  assert.equal(game.done, false);
  B.congeda(game.state.boss);
  assert.equal(game.done, true);
  assert.equal(game.state.boss, null);
});
test('Undici · la parata rimanda il lancio in arrivo, rispetta i muri e scade dopo 420 ms', () => {
  for (const [muro, attesa, atteso] of [
    [0, 0.18, true],
    [1, 0.13, false],
    [0, 0.48, false],
  ]) {
    const { s, scegli, usa, combat, tick } = campo(muro);
    scegli('mozzarella');
    const v = usa();
    v.pos.set(0, 1.15, -17);
    v.velocity.set(0, 0, 1);
    v.gravity = 0;
    scegli('undici');
    usa();
    tick(attesa);
    v.pos.set(0, 1.15, -1.44);
    v.velocity.set(0, 0, 8);
    combat.fly(v, 0.012, s);
    assert.equal(v.velocity.z < 0, atteso);
  }
});
test('Undici · il colpo rimanda le spore fresche del Gonfio senza raddoppiare il danno', () => {
  const { s, scegli, usa, forte, add, prendi, tick, game } = campo();
  const gonfio = add(0, -2, null, 'gonfio'),
    lontano = forte(0, -6.4);
  gonfio.hp = 1;
  scegli('undici');
  usa();
  assert(gonfio.dead);
  assert(prendi('sputo'));
  assert.equal(game.zombies.ai.patches.length, 0);
  tick(0.68);
  assert(!prendi('sputo'));
  assert(lontano.hp < lontano.maxHp);
});
