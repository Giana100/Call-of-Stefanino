import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Ray, Vector3 } from 'three';
import { PlayerTraversalSystem } from '../src/sistemi/PlayerTraversalSystem.js';
import { Contorni, RAGGIO, BORDI } from '../src/fisica/Contorni.js';
import { fascia, traiettoria } from '../src/fisica/Scavalco.js';
import { makePlayer, tools } from '../src/player.js';
import { spazio } from '../net/Spazio.js';
import { squadra } from './supporto12.js';

const cerca = (a, b, eps = 0.0001) => assert(Math.abs(a - b) < eps, a + ' rispetto a ' + b);
const opt = { fov: 72, bob: 0.7, shake: 1, sensitivity: 1 };
function campo(alt = () => 0) {
  const cam = new PerspectiveCamera(72, 16 / 9, 0.05, 1300);
  const contorni = new Contorni(alt, false),
    events = [];
  const c = {
    level: { cam, alt, hit: () => null, blocked: () => false, surface: () => 'stone' },
    engine: { contorni, roofs: { roof: () => -Infinity } },
    under: { vis: { hole: { value: { z: 0 } }, hit: () => null } },
    ladders: { cancel: () => {} },
  };
  const traversal = (c.traversal = new PlayerTraversalSystem(c));
  const player = makePlayer(c.level, { play: (name) => events.push(name) }, tools, c);
  const ostacolo = (h, opt = {}) =>
    contorni.aggiungi({ x: 0, z: -0.88, w: 3, d: 0.16, h, material: 'Muratura', kind: 'muro', ...opt });
  const run = (n, key = {}, o = opt) => {
    for (let i = 0; i < n; i++) player.update(1 / 120, key, o);
  };
  player.moveTo(0, 0, 0);
  return { ...player, traversal, c, run, ostacolo, events, prova: () => traversal.vault(player.s, 0, -1) };
}
test('Fisica · velocità a regime e quattro andature, controllo in aria regolabile', () => {
  for (const [key, v] of [
    [{}, 5.5],
    [{ sprint: true }, 7.2],
    [{ walk: true }, 3.5],
    [{ crouch: true }, 2],
  ]) {
    const p = campo();
    if (key.crouch) p.press('crouch');
    p.run(120, { forward: true, ...key });
    cerca(p.s.vz, -v);
  }
  for (const airControl of [0, 1]) {
    const p = campo();
    p.press('jump');
    p.run(12);
    p.run(18, { right: true }, { ...opt, airControl });
    assert.equal(p.s.vx > 4, !!airControl);
  }
});
test('Fisica · pendenza, gradino automatico di 30 cm e coyote time di 90 ms', () => {
  const p = campo((x, z) => -z * 0.54);
  p.run(120, { forward: true });
  cerca(p.s.feet, -p.s.z * 0.54);
  assert(p.s.z < -3.7 && p.s.z > -4.5);
  for (const frames of [8, 13]) {
    const t = campo();
    t.ostacolo(0.3, { d: 0.7 });
    t.run(24, { forward: true });
    cerca(t.s.feet, 0.3);
    t.ostacolo(0.7, { z: -0.88, d: 0.7 });
    t.s.feet = 0.7;
    let n = 0;
    while (t.s.onGround && n++ < 35) t.run(1, { forward: true });
    assert(!t.s.onGround);
    t.run(frames);
    t.press('jump');
    t.run(1);
    assert.equal(t.s.vertical > 0, frames === 8);
  }
});
test('Fisica · nessun tunnel con scatto, niente incastro in angolo, deriva tangenziale', () => {
  const p = campo(),
    s = p.s;
  p.ostacolo(3, { d: 0.018, w: 11 });
  p.ostacolo(3, { x: 1, z: -0.79, w: 0.02, d: 4 });
  s.vx = 18;
  s.vz = -21;
  p.c.fisica.sposta(s, 5, -8, true);
  cerca(s.z, -0.88 + 0.009 + RAGGIO, 0.002);
  cerca(s.x, 1 - 0.01 - RAGGIO, 0.002);
  p.run(60, { back: true, left: true });
  assert(s.x < 0 && s.z > 0);
  p.moveTo(0, 0, 0);
  p.run(46, { forward: true, left: true });
  assert(s.x < -1.14 && s.z > -0.68);
  p.moveTo(BORDI.est - 0.5, BORDI.sud - 0.4, 0);
  p.run(36, { right: true, back: true });
  cerca(s.x, BORDI.est - RAGGIO);
  cerca(s.z, BORDI.sud - RAGGIO);
});
for (const [h, name] of [
  [0.3, 'passo'],
  [0.301, 'rapido'],
  [0.8, 'rapido'],
  [0.801, 'appoggio'],
  [1.3, 'appoggio'],
  [1.301, 'salita'],
  [1.9, 'salita'],
  [1.901, 'presa'],
  [2.3, 'presa'],
  [2.31, null],
])
  test('Scavalco · ' + h + ' m · ' + name, () => {
    assert.equal(fascia(h), name);
    const p = campo();
    p.ostacolo(h);
    const e = p.prova();
    if (!name || name === 'passo') {
      assert(!e);
      return;
    }
    assert.equal(e?.fascia, name);
    cerca(e.focus.y, h);
    p.press('jump');
    p.run(7);
    assert(p.s.traverse && p.s.grips && p.s.rungs);
    cerca(p.s.feet, traiettoria(e, p.s.traverse.t, {}).feet);
    p.run(148);
    assert.equal(p.events.filter((a) => a === 'land').length, 1);
    assert(!p.s.traverse);
    cerca(p.s.z, e.z);
    cerca(p.s.feet, 0);
    assert(p.s.z < -1.32);
  });
test('Scavalco · la capsula annulla la traiettoria contro architrave, muro di uscita o vuoto', () => {
  const p = campo();
  p.ostacolo(1.18);
  const ceiling = p.ostacolo(0.27, { y: 2, d: 0.74 });
  assert(!p.prova());
  ceiling.disabled = true;
  assert(p.prova());
  const other = p.ostacolo(4, { z: -1.59 });
  assert(!p.prova());
  other.disabled = true;
  assert(p.prova());
  const q = campo((x, z) => (z < -1.27 ? -3 : 0));
  q.ostacolo(0.88);
  assert(!q.prova());
});
test('Scavalco · presa potenziata, cofano e sosta in quota senza caduta', () => {
  const p = campo();
  p.ostacolo(2.39, { z: -1.7, d: 2.4, kind: 'balcony' });
  assert(!p.prova());
  p.c.run = { lv: { jump: 1 }, timers: {}, syn: {} };
  assert.equal(p.prova()?.fascia, 'presa');
  const q = campo();
  q.ostacolo(1.48, { d: 2.02, z: -1.62, kind: 'car' });
  q.press('jump');
  q.run(210);
  cerca(q.s.feet, 1.48);
  assert.equal(q.s.appoggio.kind, 'car');
  q.run(110, { forward: true });
  cerca(q.s.feet, 0);
});
test('Rimesse · apertura e architrave su tutte le finestre effettive della partita', () => {
  const { g, step } = squadra(1, 31, { frequency: 0 });
  step(3);
  const c = g.people[0].c,
    windows = c.interactions.solids.filter((o) => o.window);
  assert(windows.length >= 4);
  for (const o of windows) {
    const { x, z, n, m } = o;
    const s = { x: x - n * 0.83, z: z - m * 0.83, layer: 0, posture: 0, phase: 0, onGround: true };
    s.feet = c.level.alt(s.x, s.z);
    c.interactions.local = c.interactions.solids;
    assert(!c.traversal.vault(s, n, m));
    o.broken = o.open = o.ghost = true;
    const e = c.traversal.vault(s, n, m);
    assert(e?.window, 'davanzale ' + x + ',' + z);
    assert.equal(e.entry.mode, 'davanzale');
    const b = { ...s, x: e.x, z: e.z, feet: e.y };
    assert(c.traversal.vault(b, -n, -m)?.window, 'uscita ' + x + ',' + z);
  }
});
test('Valeri · la camera rimane davanti ai triangoli GLB dalla corsa allo scatto', () => {
  const { level, engine } = spazio();
  const p = campo(level.alt);
  p.c.fisica.map = engine.contorni;
  p.moveTo(68.35661, -137.95406, -0.776);
  p.run(175, { forward: true });
  p.press('jump');
  p.run(260, { forward: true, sprint: true });
  const s = p.s;
  assert(!level.contorni.edificio(s.x, s.z));
  assert(s.z < -142);
  const hit = level.hit(
    new Ray(new Vector3(s.x, s.feet + 1.68, s.z), new Vector3(Math.sin(s.yaw), 0, -Math.cos(s.yaw))),
    1,
  );
  assert(hit && hit.distance > 0.15 && hit.distance < 0.46);
});
test('Villa · passaggio nelle logge, pilastri, falda e nuovi muri di via Farnocchia', () => {
  const { engine } = spazio(),
    m = engine.contorni;
  const xy = (u, v) => [8.9 - 0.770376 * u - 0.63759 * v, 0.72 - 0.63759 * u + 0.770376 * v];
  assert(!m.edificio(...xy(0.49, 3.4)));
  assert(!m.edificio(...xy(18.446, 0.68)));
  assert(!m.edificio(...xy(9.87, 11.2)));
  assert(m.edificio(...xy(10, 7.1)));
  assert(engine.roofs.roof(...xy(7, 6)) > 3.3);
  assert(m.occupato(...xy(0.01, 5.32)));
  assert(m.elenco.some((o) => o.id === 'RT0202090200096869'));
  const p = campo(engine.alt);
  p.c.fisica.map = m;
  p.moveTo(...xy(0.49, 0.85), Math.atan2(-0.63759, -0.770376));
  p.s.feet = 0.322;
  p.run(144, { forward: true });
  cerca(p.s.feet, 0.322);
  assert(Math.hypot(p.s.x - xy(0.49, 0.85)[0], p.s.z - xy(0.49, 0.85)[1]) > 5.61);
});
test('Tombino · solo il foro centrale aggancia i pioli, il bordo è percorribile', () => {
  const { g, step } = squadra(1, 383, { frequency: 0 });
  step(2);
  const c = g.people[0].c,
    p = c.player,
    a = c.under.portals[0];
  p.moveTo(a.x, a.z, 0);
  p.update(0.05, {}, opt);
  assert(!p.s.climbing);
  a.open = true;
  p.moveTo(a.x + 0.59, a.z, 0);
  p.update(0.05, {}, opt);
  assert(!p.s.climbing);
  p.moveTo(a.x, a.z, 0);
  p.update(0.05, {}, opt);
  assert(p.s.climbing);
  for (let i = 0; i < 68; i++) p.update(1 / 30, { back: true, sprint: true }, opt);
  assert.equal(p.s.layer, -1);
  assert(!p.s.climbing);
  cerca(p.s.feet, a.y, 0.021);
});
test('Cinquantasette auto · verificare entrambe le fiancate, il cofano e il baule se liberi', () => {
  const { engine: e } = spazio(),
    p = campo(e.alt);
  p.c.fisica.map = e.contorni;
  p.c.engine.roofs = e.roofs;
  let ok = 0,
    liberi = 0;
  const errori = [];
  assert.equal(e.contorni.automobili.length, 57);
  for (const o of e.contorni.automobili)
    for (const t of [0, 1])
      for (const k of [-1, 1]) {
        const n = k * (t ? o.m : o.n),
          m = k * (t ? -o.n : o.m),
          d = (t ? o.hw : o.hd) + 0.54,
          x = o.x - n * d,
          z = o.z - m * d;
        p.moveTo(x, z, Math.atan2(n, -m));
        if (!p.c.fisica.libero(p.s, x, z)) continue;
        liberi++;
        const step = p.traversal.vault(p.s, n, m);
        if (step?.pose && ['cofano', 'car'].includes(step.kind)) ok++;
        else errori.push([o.x, o.z, t, k].join('/'));
      }
  assert(liberi > 179);
  assert.equal(ok, liberi, errori.join(' '));
});
