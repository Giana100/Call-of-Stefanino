import { test } from 'node:test';
import assert from 'node:assert/strict';
import { squadra } from './supporto12.js';
import { INCARICHI } from '../src/alba/Occasioni.js';
import { inviaTesori, riceviTesori } from '../src/alba/Bottino.js';
import { FORME } from '../src/alba/Nascondigli.js';
import { dist, libero, quota } from '../src/boscaioli/Posti.js';
function borgo(seed = 195) {
  const { g, step } = squadra(2, seed, { frequency: 0 });
  step(2);
  const w = g.world,
    p = g.people[0],
    c = p.c,
    s = p.s,
    t = w.tesori,
    ev = t.occasioni;
  const guarda = (o, phi = 0, d = 1.48, attore = p) => {
    const { x, z, layer, y } = o,
      { s, c } = attore;
    Object.assign(s, {
      x: x + Math.sin(phi) * d,
      z: z + Math.cos(phi) * d,
      layer,
      yaw: Math.atan2(-Math.sin(phi), Math.cos(phi)),
    });
    s.feet = quota(w, s.x, s.z, layer);
    s.pitch = Math.atan2(y + (FORME[o.tipo]?.h * 0.64 || 1.15) - s.feet - 1.69, d);
    c.engine.cam.position.set(s.x, s.feet + 1.69, s.z);
    return w.nearby(attore);
  };
  return { g, w, p, c, s, t, ev, guarda, step };
}
test('Al Valeri e da Jimmy i tesori lasciano sempre libero lo sportello del latte', () => {
  const { w, t, guarda } = borgo();
  for (const seed of [6, 8, 11, 25, 30, 41, 195, 3639935000]) {
    t.avvia(seed);
    for (const f of w.provviste.frigo) {
      const yaw = Math.atan2(f.n, f.m);
      const o = guarda(f, yaw, 1.73);
      assert.equal(o?.kind, 'frigo', 'Frigo ' + f.code + ', seed ' + seed + ' · ' + o?.kind);
      assert(
        !t.lista.some((o) => !o.layer && Math.hypot(o.x - f.x - f.n * 1.43, o.z - f.z - f.m * 1.43) < 1.33),
      );
    }
  }
});
test('Dal portone alla vetta. Suolo e visuale liberi per ogni nascondiglio, anche con un secondo seed', () => {
  const { w, s, t, c, guarda } = borgo();
  const a = t.lista.map((o) => [o.x, o.z, o.tipo]),
    n = w.interactions.all.length;
  t.avvia(195);
  assert.deepEqual(
    t.lista.map((o) => [o.x, o.z, o.tipo]),
    a,
  );
  assert.equal(n, w.interactions.all.length);
  for (const seed of [195, 196, 198, 199, 223, 231]) {
    t.avvia(seed);
    if (seed !== 195)
      assert.notDeepEqual(
        t.lista.map((o) => [o.x, o.z, o.tipo]),
        a,
      );
    assert.equal(new Set(t.lista.map((q) => q.tipo)).size, 10);
    assert.equal(new Set(t.lista.map((q) => q.layer)).size, 3);
    for (const o of t.lista) {
      if (!o.layer) assert(w.props.sheds.every((b) => dist(b, o) >= 4.85));
      const d = FORME[o.tipo].h > 1 ? 1.64 : 1.23;
      const visibile = (delta) => {
        const q = guarda(o, o.yaw + delta, d);
        return (
          q?.tesoro === o &&
          Number.isFinite(s.feet) &&
          libero(w, s.x, s.z, s.layer, s.feet) &&
          !c.interactions.blocked(s.x, s.z, s.layer, s.feet)
        );
      };
      assert(
        [0, 0.24, -0.24, 0.81, -0.81, 1.62, -1.62, Math.PI].some(visibile),
        seed + ' · ' + o.tipo + ' ' + o.x + ' ' + o.z,
      );
    }
  }
});
test('Contesa e ingresso tardivo. Una sola ricompensa, con replica completa e differenziale', () => {
  const { g, w, p, c, s, t, ev, guarda } = borgo();
  const b = borgo(113).t;
  b.avvia(195, true, true);
  const last = new Map();
  function invia(full) {
    riceviTesori(b, { full, seconds: t.t, fiera: inviaTesori(t, last, full, 6) });
    assert.equal(t.lista.length, b.lista.length);
  }
  invia(true);
  const o = t.lista.find((o) => o.tipo === 'forziere' && o.layer === 0);
  assert(Math.abs(b.lista.find((q) => q.serial === o.serial).x - o.x) < 0.01);
  const altro = g.people[1];
  assert(!t.apri(c, o));
  for (const a of [p, altro]) assert.equal(guarda(o, o.yaw, 1.31, a)?.tesoro, o);
  w.use(p);
  w.use(altro);
  assert.equal(c.run.stat.tesori, 1);
  assert.equal(c.run.stat.oggetti, 1);
  assert.equal(altro.c.run.stat.oggetti, 0);
  invia(false);
  invia(true);
  assert(b.lista.find((q) => q.serial === o.serial).aperto > 0);
  assert(ev.inizia('frigo', p));
  invia(false);
  assert.equal(b.missione.cassa, t.missione.cassa);
  t.t += 80;
  ev.tick(0.1);
  invia(false);
  assert(!b.missione);
  t.t += 4;
  ev.tick(0.1);
  invia(false);
  assert(!b.lista.find((q) => q.evento));
  assert.equal(c.run.stat.eventi, 0);
});
test('Tutti e tredici gli incarichi condivisi hanno una conclusione e accreditano una sola ricompensa di gruppo', () => {
  const { w, t, c, p, ev, s, g, guarda } = borgo();
  const start = { x: s.x, z: s.z, feet: s.feet, layer: 0, yaw: s.yaw };
  for (const [i, { id }] of INCARICHI.entries()) {
    Object.assign(s, start);
    assert(ev.inizia(id, p), id);
    const m = t.missione;
    const group = ev.presenti(m);
    if (m.cassa) {
      const o = t.lista.find((q) => q.serial === m.cassa);
      assert(guarda(o, o.yaw, 1.43)?.tesoro === o, id);
      w.use(p);
      assert(!t.apri(c, o));
      if (id === 'corrente') assert(w.events.manuale >= 90);
      if (id === 'cofanetto') assert.equal(c.run.timers.malocchio, 18);
    } else if (id === 'difesa') {
      for (let j = 0; j < 600; j++) ev.tick(0.1);
    } else if (id === 'sotto') {
      s.layer = -1;
      s.feet = w.under.portals[0].ladder.lo.y;
      ev.tick(1);
      assert.equal(m.tempo, 1);
      s.layer = 0;
      ev.tick(0.1);
      assert.equal(m.tempo, 0);
      s.layer = -1;
      for (let j = 0; j < 900; j++) ev.tick(0.1);
    } else if (id === 'alto') {
      Object.assign(s, { x: m.p.x, z: m.p.z, feet: m.p.y, layer: 1 });
      ev.tick(0.1);
    } else if (id === 'campana') {
      guarda(m.p, 0, 1.95);
      ev.suona(s);
    } else if (id === 'caccia') {
      assert.equal(g.state.phase, 'warning');
      w.game.defeated++;
      ev.tick(0.1);
    } else {
      const o = group[0];
      guarda(o, 0, 1.51);
      m.allarme = true;
      w.game.zombies.actors.length = 0;
      assert(ev.intervieni(c), id);
      if (id === 'scorta') {
        Object.assign(s, { x: m.p.x, z: m.p.z, feet: m.p.y, layer: 0 });
        Object.assign(o, { ...m.p });
        ev.tick(0.1);
      }
      if (id === 'proteggi') {
        for (let j = 0; j < 400; j++) ev.tick(0.1);
        assert.equal(group.length, 2);
      }
    }
    assert(!t.missione, id);
    for (const a of g.people) assert.equal(a.c.run.stat.eventi, i + 1, id);
    assert(!ev.concludi(p));
  }
  assert(c.run.pending.some((o) => o.special));
  assert(c.run.cimeli.ciondolo);
});
test('Estrazione disponibile dopo la vittoria. Percorso sotto il controllo del caposquadra', () => {
  const { g, p, t, c, s, guarda } = borgo();
  const scegli = (scelta, a = p) => g.action(a.p, { do: 'percorso', scelta });
  assert.equal(scegli(1), 'invalid');
  g.state.finale = true;
  g.state.seconds = 916;
  assert.equal(scegli(3, g.people[1]), 'locked');
  assert.equal(scegli(3), null);
  assert.equal(g.state.secondaAlba, 916);
  assert.equal(scegli(2), null);
  assert(!t.estrai(c));
  assert.equal(scegli(1), null);
  assert(!t.estrai(c));
  assert.equal(guarda(t.uscita)?.kind, 'estrai');
  assert(t.estrai(c));
  assert(g.state.estratto);
});

import { bilancio, personali } from '../src/alba/Bilancio.js';
test('Riepilogo immutato dopo il riavvio. Record separati e consultabili anche senza scrittura', () => {
  const { c } = borgo(),
    r = c.run;
  r.upgrade('canguro');
  r.volti.add('stefano');
  r.oggetto('tessera');
  r.stat.metri = 92.275;
  const d = bilancio(c, 953.28, 254, 3);
  r.volti.clear();
  r.registro.length = 0;
  r.lv.canguro = 0;
  assert.deepEqual(d.alleati, ['stefano']);
  assert.equal(d.metri, 92.3);
  assert(d.finale.some(([id, n]) => id === 'canguro' && n === 1));
  assert.equal(d.oggettiUsati[0][0], 'tessera');
  const m = new Map(),
    db = { getItem: (k) => m.get(k), setItem: (k, v) => m.set(k, v) };
  assert(personali(d, true, true, db).nuovi.has('zombie'));
  assert.equal(personali(d, false, false, db).record.zombie, 0);
  assert.equal(personali(d, true, true, db).nuovi.size, 0);
  assert.equal(personali({ ...d, zombie: 4 }, true, true, db).record.zombie, 254);
  assert.equal(personali(d, false, true, {}).record.tempo, 953);
});
