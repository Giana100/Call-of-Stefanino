import assert from 'node:assert/strict';
import { stanzaProva } from './visita.mjs';
import { banchi } from '../src/paese/Atlante.js';

await stanzaProva(async ({ a, b, dev, sleep, leggi, uguali, entrambi }) => {
  const apri = async (sportello) => {
    const { x, z, id } = sportello;
    await dev('place', { kind: id });
    await entrambi((p) => p.wait(`Math.hypot(L.s.x-(${x}),L.s.z-(${z}))<2.1`));
    await entrambi((p) => p.ev(`L.s.yaw=Math.atan2(${x}-L.s.x,L.s.z-(${z})); L.s.pitch=-.399; true`));
    await entrambi((p) => p.wait(`L.c.interactions.near?.banco==='${id}'`, 4500));
    await sleep(165);
    await entrambi((p) => p.key('KeyF', 'f', 70));
    await entrambi((p) => p.wait(`L.c.gui.page==='banco'&&L.c.gui.punto==='${id}'`, 5000));
    console.log(id, 'aperto su entrambi');
  };
  const esci = async () => {
    await entrambi((p) => p.hit('.fine-banco [data-do=leave]'));
    await entrambi((p) => p.wait('L.mode==="play"'));
    await sleep(237);
  };
  const attesa = async (p, s) => p.wait(`+document.querySelector('#saldo').textContent===${s}`, 2200);
  await apri(banchi[0]);
  await a.hit('[data-do=ritira]');
  await attesa(a, 120);
  await attesa(b, 0);
  await esci();
  await apri(banchi[1]);
  const stato = '[L.c.loadout.items,L.c.loadout.granate,L.s.weapon,L.c.run.economy.balance]';
  const prima = await leggi(stato);
  await attesa(a, 120);
  assert(await b.ev('document.querySelector("[data-do=scegli]").disabled'));
  await a.hit('[data-do=scegli]');
  await a.hit('[data-do=conferma-40]');
  await attesa(a, 45);
  await a.hit('[data-do=dotazione]');
  assert.deepEqual(await leggi('L.c.diary.fiorini.posseduta("tortello")'), [true, false]);
  await esci();
  await a.ev('L.online.send("state",{repair:true})');
  await sleep(610);
  assert.deepEqual(await leggi(stato), prima);
  assert.equal(await uguali('L.r.net.stats.errors'), 0);
  assert.deepEqual(await leggi('L.c.diary.fiorini.saldo'), [45, 0]);
  console.log(
    'Nessuna differenza negli zaini o negli Stefanini. Due profili distinti anche dopo la sincronizzazione.',
  );
});
