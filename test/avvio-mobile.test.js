import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { basiPBR, preparaPBR, unisciPBR } from '../src/avvio/Strati.js';
import { elenco, calcolaPeso, impronte } from '../src/avvio/Scelta.js';
import { matrice } from '../src/video/Profili.js';
import { ritagliaKTX, estensione, combinaBasi } from '../scripts/taglie.mjs';

test('Avvio · basi ETC1S e canali ricomposti identici in tutti i preset', () => {
  const nome = 'pbr/pietra';
  const orig = readFileSync('assets/superfici/pietra.bin');
  const base = ritagliaKTX(orig, 128);
  const mip = combinaBasi(new Map([[nome, base]]));
  for (const lato of [512, 1024, 2048]) {
    const target = ritagliaKTX(orig, lato);
    const q = estensione(base, target);
    assert(q.length < target.length);
    const tutto = new Map([
      ['mip', mip],
      [nome, q],
    ]);
    const livello = preparaPBR(tutto);
    assert(!tutto.has('mip'));
    assert(target.equals(tutto.get(nome)));
    const rapido = new Map([['mip', mip]]);
    preparaPBR(rapido);
    assert(base.equals(rapido.get(nome)));
    assert(target.equals(unisciPBR(livello.get(nome), q)));
    assert.throws(() => unisciPBR(base, q.slice(0, -1)));
    assert.throws(() => unisciPBR(base.slice(2), q));
  }
  assert.throws(() => basiPBR(mip.subarray(0, -1)));
});

test('Avvio · carichi disgiunti e nessun atlante o modello da desktop su telefono', () => {
  const f = (name, size) => ({ name, size, parts: [name + '-' + size] });
  const atlas = 'atlante',
    p = 'pbr/calce';
  const m = {
    block: 10000,
    web: [
      f('mappa', 3080),
      f('compagnia', 250),
      f('vicini', 170),
      f(atlas, 4096),
      f(p, 2048),
      f('mip', 128),
    ],
    ridotti: {
      512: [f(atlas, 512), f(p, 512)],
      1024: [f(atlas, 1024), f(p, 1024)],
      2048: [f(atlas, 2048)],
    },
  };
  const tutti = impronte(m);
  assert.equal(tutti.size, 11);
  for (const [id, px] of [
    ['mobileLow', 512],
    ['mobileMedium', 1024],
    ['mobileHigh', 2048],
    ['ultra', 4096],
  ]) {
    const o = matrice(id);
    const r = elenco(m, o);
    assert.deepEqual(
      r.subito.map((x) => x.name),
      ['mappa', 'compagnia', 'atlante', 'mip'],
    );
    assert.equal(
      r.tutto.some((x) => x.name === 'vicini'),
      px >= 2048,
    );
    assert.equal(r.tutto.find((x) => x.name === atlas).size, px);
    assert.equal(r.veloce.rete + r.aggiunte.rete, r.completo.rete);
    assert.equal(elenco(m, o, 2048, tutti).dopo.length, 0);
    const parziale = elenco(m, o, 2048, new Set(r.subito.flatMap((x) => x.parts)));
    assert.equal(parziale.veloce.rete, 0);
    assert.equal(parziale.completo.rete, r.aggiunte.rete);
  }
  const stretto = elenco(m, matrice('mobileHigh'), 1024);
  assert(!stretto.hd);
  assert.equal(stretto.atlante, 1024);
  const r = calcolaPeso(
    [
      { size: 10, parts: ['a', 'b', 'c'] },
      { size: 8, parts: ['a', 'd'] },
    ],
    4,
    new Set(['a', 'c']),
  );
  assert.deepEqual(r, { totale: 14, cache: 6, rete: 8 });
});
