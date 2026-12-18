import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Campioni } from '../src/suono/Campioni.js';
import { BOSSES, WAVE_CONFIG } from '../src/incubo.js';
import { CalendarioPresagi, EVENTI } from '../src/notte/Presagi.js';

test('Presagi · canali indipendenti con riposo, ascolto della voce e priorità al combattimento', () => {
  const s = { layer: 0 };
  const liste = [];
  for (const seed of [309, 312, 634, 1, 81, 53, 127, 1024]) {
    const cal = new CalendarioPresagi(seed);
    const ultimi = new Map(),
      log = [];
    let prec = 0;
    for (let sec = 0; sec < 621; sec += 0.05) {
      const vicino = sec >= 300 && sec < 380;
      if (!cal.aggiorna(0.05, { valore: 0.053, fase: 'relax' }, { solo: true, minimo: vicino ? 3.19 : 40 }))
        continue;
      const parlano = sec > 476;
      const k = cal.scegli(s, parlano, () => true);
      assert.ok(k);
      assert.ok(!vicino);
      if (parlano) assert.ok(!['telefono', 'voce', 'campane', 'radio', 'risata'].includes(k));
      if (ultimi.has(k)) assert.ok(sec - ultimi.get(k) >= EVENTI.find(([q]) => q === k)[2] - 0.05);
      assert.ok(sec - prec > 11.92 || !log.length);
      log.push(k);
      ultimi.set(k, sec);
      prec = sec;
      cal.ricorda(k);
    }
    assert.ok(log.length >= 8 && log.length < 31);
    liste.push(log.join(','));
  }
  assert.equal(new Set(liste).size, 8);
});
test('Voci italiane · archivio locale integro e battute allineate al personaggio', async () => {
  const meta = JSON.parse(readFileSync('assets/suono/battute.json', 'utf8'));
  const bytes = readFileSync('assets/suono/battute.bin');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), meta.sha256_banca);
  const clips = new Campioni();
  await clips.prepara(bytes, (n, sr) => {
    const campioni = new Float32Array(n);
    return { campioni, duration: n / sr, getChannelData: () => campioni };
  });
  assert.equal(clips.numero, 11);
  for (const boss of BOSSES) {
    assert.equal(meta.testi[boss.id], boss.line);
    const b = clips.prendi(boss.id);
    assert.ok(b.duration > 2.74 && b.duration + 0.27 < WAVE_CONFIG.warningSeconds);
  }
  for (const k of Object.keys(meta.testi)) {
    const b = clips.prendi(k);
    assert.ok(b.campioni.every(Number.isFinite));
    const rms = Math.sqrt(b.campioni.reduce((s, x) => s + x * x, 0) / b.campioni.length);
    assert.ok(rms > 0.035 && rms < 0.18, k + ' ' + rms);
  }
});
