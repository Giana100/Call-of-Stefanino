import assert from 'node:assert/strict';
import { stanzaProva } from './visita.mjs';

await stanzaProva(async ({ a, b, dev, sleep, leggi, uguali, entrambi }) => {
  const elenco = await uguali('L.c.incontri.attivi.map(o=>[o.spec.id,o.indice,o.x,o.z,o.y.toFixed(2)])');
  assert.ok(elenco.length > 5);
  console.log(elenco.length, 'incontri identici');
  const leggiRiga = (id) => "L.incontri.prendi('" + id + "')";
  const F = (p) => p.key('KeyF', 'f', 70);
  const raccolta = async (id) => {
    const r = leggiRiga(id);
    await dev('gita', { kind: id });
    await entrambi((p) => p.wait('Math.hypot(L.s.x-' + r + '.x,L.s.z-' + r + '.z)<2.1'));
    await entrambi((p) =>
      p.ev(
        '(()=>{const o=' + r + '; L.s.yaw=Math.atan2(o.x-L.s.x,L.s.z-o.z);L.s.pitch=-.846;return true})()',
      ),
    );
    if (id !== 'gatto') {
      await entrambi((p) => p.wait('L.c.interactions.near?.incontro?.spec.id==="' + id + '"', 6500));
      await entrambi(F);
    }
    await entrambi((p) => p.wait(r + '.contatore===1', 3800));
    const stato = await uguali('L.c.incontri.stato(' + r + ')');
    console.log(id, stato);
    if (id !== 'gatto') {
      await entrambi(F);
      await sleep(285);
      assert.deepEqual(await uguali('L.c.incontri.stato(' + r + ')'), stato);
      assert.equal(await uguali(r + '.radice.visible'), false);
    }
    return stato;
  };
  await raccolta('gatto');
  await sleep(3400);
  assert.equal(await uguali('L.incontri.prendi("gatto").pos.d>=7.99'), true);
  assert.deepEqual(await leggi('!!L.s.action'), [false, false]);
  const armi = await leggi('L.c.loadout.items.slice()');
  for (const id of ['coltello', 'scheda', 'custodia', 'pane']) {
    const [, , who] = await raccolta(id);
    const premi = await leggi('L.c.diary.data.ricordi.includes("' + id + '")');
    assert.deepEqual(premi, [who === 1, who === 2]);
  }
  const [, , id, hp] = await raccolta('idromiele');
  assert.equal(hp, 25);
  const vita = await leggi('L.c.run.hp');
  assert.deepEqual(vita, id === 1 ? [63, 38] : [38, 63]);
  assert.deepEqual(await leggi('L.c.loadout.items.slice()'), armi);
  console.log('Cura singola, inventari invariati', vita);
  await a.ev('L.online.send("state",{repair:true})');
  await sleep(640);
  assert.equal(await uguali('L.incontri.prendi("idromiele").contatore'), 1);
  assert.deepEqual(await leggi('L.r.net.stats.errors'), [0, 0]);
});
