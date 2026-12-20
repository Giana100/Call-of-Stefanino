import test from 'node:test';
import assert from 'node:assert/strict';
import { disposizione, pagina } from '../src/tocco/Schema.js';
import { preferenze, attivo, periferiche, assi, angoli, orienta } from '../src/tocco/Dispositivo.js';
import { squadra } from './supporto12.js';
import { indizio } from '../src/boscaioli/Nomi.js';
import { contesto } from '../src/tocco/Contesto.js';

test('Controlli in area sicura, separati in tre prese e nei due sensi', () => {
  const dispositivi = [
    [832, 386],
    [680, 337],
    [570, 284],
    [528, 256],
    [320, 545],
    [380, 755],
    [400, 845],
    [1024, 761],
    [1366, 1024],
    [744, 1133],
  ];
  for (const [w, h] of dispositivi)
    for (const layout of [2, 3, 4]) {
      const p = preferenze({ layout }),
        { rect } = disposizione(p, w, h);
      const altri = disposizione({ ...p, mancino: true }, w, h).rect;
      for (const [k, a] of Object.entries(rect)) {
        assert(
          a.x >= a.w / 2 && a.x + a.w / 2 <= w + 0.001 && a.y >= a.h / 2 && a.y + a.h / 2 <= h + 0.001,
        );
        assert(Math.abs(a.x + altri[k].x - w) < 0.001);
        for (const [m, b] of Object.entries(rect)) {
          if (k >= m) continue;
          const dx = Math.abs(a.x - b.x),
            dy = Math.abs(a.y - b.y);
          const gap =
            a.w === a.h && b.w === b.h
              ? Math.hypot(dx, dy) - (a.h + b.h) / 2
              : Math.max(dx - (a.w + b.w) / 2, dy - (a.h + b.h) / 2);
          assert(gap >= -0.01, [w, h, layout, k, m, gap].join(' '));
        }
      }
    }
});
test('Preferenze deformate, sensibilità, zone morte, inversione e giroscopio sui due lati', () => {
  const p = preferenze({
    layout: 8,
    modalita: null,
    sensibilita: 99,
    pad: -1,
    verticale: 1,
    invertiX: true,
    disposizioni: [],
  });
  assert.equal(p.layout, 2);
  assert.equal(p.modalita, 'auto');
  assert.equal(p.sensibilita, 3);
  p.disposizioni[pagina(p, 900, 414)] = { fire: { x: -5, y: 22, scala: 4, alpha: 0 } };
  const { fire: a } = disposizione(p, 900, 414).rect;
  assert.equal(a.alpha, 0.15);
  assert.equal(a.k, 1.8);
  assert.equal(a.x, a.w * 0.5);
  assert.deepEqual(angoli(2, 1, p), [-2, 1]);
  assert.deepEqual(assi(0.04, 0.02), [0, 0]);
  assert(Math.abs(Math.hypot(...assi(1, 1)) - 1) < 1e-5);
  const prima = { alpha: 359, beta: 0, gamma: 42 },
    dopo = { alpha: 2, beta: 1, gamma: 44 };
  assert.deepEqual(orienta(prima, dopo, 90), [-3, -2]);
  assert(Math.abs(orienta(prima, dopo, -90)[1] - 2) < 1e-4);
  assert.deepEqual(orienta(prima, { ...dopo, alpha: 146 }, 90), [0, 0]);
});
test('Un ibrido con mouse resta su mouse finché non si tocca lo schermo', () => {
  const pc = periferiche({
    navigator: { maxTouchPoints: 4 },
    matchMedia: (s) => ({ matches: s.includes('fine') }),
  });
  assert(pc.touch && pc.mouse && !pc.mobile);
  const automatico = preferenze();
  assert.equal(attivo(pc, automatico), 'mouse');
  assert.equal(attivo(pc, automatico, 'touch'), 'touch');
  const tablet = periferiche({
    navigator: { userAgent: 'Macintosh', maxTouchPoints: 5 },
    screen: { width: 810, height: 1080 },
  });
  assert(tablet.ios && tablet.tablet);
  assert.equal(attivo(tablet, automatico), 'touch');
  assert.equal(attivo(tablet, { modalita: 'pad' }, 'touch'), 'pad');
});
test('Il telefono trasmette la scelta del quiz. Il server ricontrolla bersaglio, id, portata e risposta', () => {
  const { g, step } = squadra(2, 195, { frequency: 0 });
  step(2);
  const a = g.people[0],
    { s, c } = a,
    o = g.world.bosco.lista.find((o) => o.posto === 'Valeri');
  Object.assign(o, { id: 'lorenzo', requisito: 'quiz', esito: 0 });
  const x = s.x;
  s.yaw = Math.atan2(o.x - s.x, s.z - o.z);
  s.pitch = -0.11;
  assert.equal(g.world.nearby(a)?.compagno, o);
  const r = contesto(c, s);
  assert.equal(r.alt, indizio.lorenzo[2]);
  const risposta = (scelta, serial = o.serial) => g.action(a.p, { do: 'risposta', serial, scelta });
  assert.equal(risposta(3), 'invalid');
  assert.equal(risposta(1, o.serial + 10), 'range');
  s.x += 8;
  assert.equal(risposta(1), 'range');
  s.x = x;
  assert.equal(risposta(0), null);
  assert.equal(o.stato, 'libero');
  assert.equal(risposta(1), null);
  assert.equal(o.stato, 'libero');
  g.world.bosco.tick(1.2);
  assert.equal(risposta(1), null);
  assert.equal(o.stato, 'attivo');
});
