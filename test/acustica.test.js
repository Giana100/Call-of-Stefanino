import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { Campioni, fondi, pavimento } from '../src/suono/Campioni.js';
import { Acustica, sale, ambiente, trasmissione, doppler } from '../src/suono/Acustica.js';
import { statoMusicale, contatto } from '../src/suono/Presenze.js';
import { oggetto, timbro } from '../src/suono/Dispensa.js';
import { FOOD } from '../src/sistemi/Dispensa.js';
const banca = new Campioni();
const bytes = readFileSync('assets/suono/luco.bin');
await banca.prepara(bytes, (n, sr) => {
  const a = new Float32Array(n);
  return { a, sr, getChannelData: () => a };
});
test('Audio · banca IMA, durata e livelli di tutti i campioni. Nessuna ripetizione consecutiva', () => {
  const inventario = JSON.parse(readFileSync('assets/suono/inventario.json'));
  assert.equal(banca.numero, 239);
  assert.ok(bytes.length < 1_600_000);
  for (const [nome, { clips }] of banca.voci) {
    assert.equal(clips.length, inventario.gruppi[nome].length);
    for (const { a, sr } of clips) {
      assert.equal(sr, 24000);
      assert.ok(a.length > 700 && a.length < sr * 2, nome);
      const potenza = Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
      assert.ok(potenza > 0.003 && potenza < 0.38, nome + ' ' + potenza);
      assert.ok(Math.abs(a[a.length - 1]) < 0.08, nome);
    }
  }
  for (const k of fondi) {
    const n = banca.voci.get(k).clips.length;
    assert.ok(n >= 5 && n <= 8, k);
    let prev;
    for (let i = 0; i < 6; i++) {
      const gruppo = new Set();
      for (let j = 0; j < n; j++) {
        const c = banca.prendi(k);
        assert.notEqual(c, prev);
        gruppo.add(c);
        prev = c;
      }
      assert.equal(gruppo.size, n);
    }
  }
});
test('Audio · 85 firme diverse, sei gesti completi per articolo, nessuna dipendenza da un codec esterno', () => {
  const unici = new Set();
  for (const w of FOOD) {
    const signature = timbro(w),
      parti = [];
    for (const gesto of ['estrai', 'usa', 'vuoto', 'ricarica', 'ispeziona', 'lascia', 'chiudi']) {
      const v = [];
      oggetto(
        {
          presa: (take, opts) => {
            assert.ok(banca.voci.has(take), w.key + ' ' + take);
            assert.ok(opts.rate > 0 && opts.intensity > 0);
            v.push([take, opts.rate]);
          },
        },
        w,
        gesto,
        null,
        1,
      );
      assert.ok(v.length, gesto + ' ' + w.key);
      parti.push(v);
    }
    unici.add(JSON.stringify([signature, parti]));
  }
  assert.equal(unici.size, 85);
});
test('Audio · otto spazi, coperture filtranti, spostamento Doppler e selezione delle superfici', () => {
  const a = new Acustica(),
    s = { layer: 0, feet: 0, x: 0, z: 0 };
  const c = (a.c = {
    player: { s },
    level: { alt: () => 0, surface: () => 'Erba' },
    engine: { blocked: () => false, hit: () => ({ material: 'Porta in legno' }) },
  });
  a.aggiorna(s, 0.2, new Vector3(0, 1.65, 0));
  assert.equal(Object.keys(sale).length, 8);
  assert.equal(ambiente(c, s), 'strada');
  assert.equal(ambiente(c, { ...s, indoor: true }), 'valeri');
  assert.equal(ambiente(c, { ...s, x: 135, z: -102 }), 'chiesa');
  assert.equal(ambiente(c, { ...s, layer: -1 }), 'cunicoli');
  assert.equal(ambiente(c, { ...s, layer: 1 }), 'tetti');
  assert.equal(ambiente(c, { ...s, x: 650 }), 'bosco');
  assert.equal(ambiente({ ...c, props: { ceiling: () => 3 } }, s), 'casa');
  assert.equal(ambiente({ ...c, engine: { blocked: (x) => Math.abs(x) > 2 } }, s), 'vicolo');
  assert.equal(pavimento({}, { ...s, layer: 1 }, 'grass'), 'tile');
  assert.equal(pavimento({ manager: { env: { state: { weather: 'pioggia' } } } }, s, 'grass'), 'mud');
  const p = a.campiona({ x: 8, y: 1.65, z: 0 }, { x: -10 });
  assert.ok(p.gain < 0.5 && p.hz < 2000 && p.pitch > 1);
  assert.ok(trasmissione('Muratura')[1] < p.hz && p.hz < trasmissione('Vetro')[1]);
  assert.ok(doppler(12) < doppler(0));
  assert.equal(doppler(0), 1);
});
test('Audio · la musica segue i vivi e il pericolo. Niente passi da fermi o dopo un riallineamento', () => {
  const s = { mode: 'night', team: { solo: true, minimo: 23 } };
  assert.equal(statoMusicale(s), 'solo');
  s.team.minimo = 7;
  assert.equal(statoMusicale(s), 'presenza');
  s.team.minimo = 4;
  assert.equal(statoMusicale(s), 'caccia');
  s.team.vicini = 9;
  assert.equal(statoMusicale(s), 'orda');
  s.team.ultimo = true;
  assert.equal(statoMusicale(s), 'ultimo');
  assert.equal(statoMusicale({ ...s, boss: true }), 'boss');
  assert.equal(statoMusicale({ ...s, phase: 'rest' }), 'sollievo');
  assert.equal(statoMusicale({ ...s, mode: 'over' }), 'fine');
  const m = {};
  for (const x of [0, 0, 0, 30, 30, 0]) assert.equal(contatto(m, { x, z: 0 }, 0.1), false);
  assert.ok(Array.from({ length: 10 }, (_, i) => contatto(m, { x: 0.32 * i, z: 0 }, 0.1)).some(Boolean));
});
