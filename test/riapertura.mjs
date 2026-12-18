// Offline e senza window.L. Tutte le azioni passano dall'interfaccia di gioco.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { riaperture } from './BrowserLocale.mjs';

const out = 'dist/riapertura/';
await mkdir(out, { recursive: true });
const file = process.argv[2] ?? 'dist/Call_of_Stefanino.html';
const saldo = async (p, n) => p.wait('document.getElementById("saldo")?.textContent==="' + n + '"', 3500);
const inventario = () => '["gearName","altraArma"].map(id=>document.getElementById(id).textContent)';
async function viaggio(p, meta) {
  const nome = meta === 'carte' ? 'Cofanetto dei fiorini' : 'Armeria DISPENSA';
  await p.key('KeyM', 'm', 77);
  await p.hit('#meteBotteghe');
  await p.hit('[data-meta=' + meta + ']');
  await p.wait('document.getElementById("overlay").hidden');
  await p.sleep(450);
  const passo = (type) =>
    p.send('Input.dispatchKeyEvent', { type, code: 'KeyW', key: 'w', windowsVirtualKeyCode: 87 });
  await passo('rawKeyDown');
  try {
    await p.wait(
      'document.getElementById("context").textContent.includes(' + JSON.stringify(nome) + ')',
      4500,
    );
  } catch (e) {
    await p.snap(out + 'ostacolo-' + meta);
    throw e;
  } finally {
    await passo('keyUp');
  }
  await p.sleep(360);
  await p.key('KeyF', 'f', 70);
  await p.wait('!!document.querySelector(".fiera")');
  await p.sleep(270);
}
async function entra(p) {
  await p.hit('#play');
  await p.wait('!document.getElementById("hud").hidden');
  await p.sleep(900);
}
async function conferma(p) {
  await p.key('Escape');
  await p.wait('document.getElementById("survivalPanel").hidden');
  await p.sleep(325);
}
async function verifica({ open }, dopo) {
  const p = await open();
  assert(await p.ev('!navigator.onLine && typeof window.L==="undefined"'));
  assert.match(await p.ev('document.getElementById("multi").textContent'), /richiede server/i);
  await p.hit('#guida');
  const cifra = dopo ? 45 : 0;
  assert.match(
    await p.ev('document.getElementById("saldoGuida").textContent'),
    new RegExp('^' + cifra + ' fiorini'),
  );
  if (dopo) await p.snap(out + 'saldo');
  await p.key('Escape');
  await p.wait('!document.getElementById("libretto").open');
  await p.hit('#armamento');
  await p.wait('!!document.getElementById("objName").textContent');
  assert.equal(await p.ev('document.querySelectorAll("#cards [data-item]").length'), 84);
  assert(await p.ev('![...document.querySelectorAll("#cards [data-item]")].some(b=>b.dataset.item==="1")'));
  assert.match(
    await p.ev('document.getElementById("objName").textContent'),
    dopo ? /Tortello/i : /Rigatoni/i,
  );
  if (dopo) await p.snap(out + 'tortello');
  await p.key('Escape');
  await p.wait('document.querySelector("#arsenal").hidden');
  await entra(p);
  const kit = await p.ev(inventario());
  assert.match(kit[0], dopo ? /Tortello/i : /Rigatoni/i);
  assert.match(kit[1], /uvetta/i);
  if (dopo) await p.snap(out + 'giorno');
  await viaggio(p, 'carte');
  await saldo(p, cifra);
  if (!dopo) {
    await p.hit('[data-do=ritira]');
    await saldo(p, 120);
  }
  assert(await p.ev('document.querySelector("[data-do=ritira]").disabled'));
  await conferma(p);
  await viaggio(p, 'ciclo');
  if (!dopo) {
    await saldo(p, 120);
    await p.hit('[data-do=scegli]');
    await p.wait('!!document.querySelector("[data-do=conferma-40]")');
    await saldo(p, 120);
    await p.hit('[data-do=conferma-40]');
    await saldo(p, 45);
    await p.hit('[data-do=dotazione]');
  }
  await saldo(p, 45);
  await p.wait('!!document.querySelector("[data-do=dotazione]:disabled")');
  assert.equal(
    await p.ev('document.querySelector(".carta small").textContent.trim().replace(/ +/g," ")'),
    'Posseduta / Equipaggiata',
  );
  const ricevuta = await p.ev('JSON.parse(localStorage.getItem("luco.fiorini.1"))');
  assert.equal(ricevuta.ritirato, true);
  assert.deepEqual(ricevuta.acquisti, ['tortello']);
  assert.equal(ricevuta.guadagni, 0);
  assert.deepEqual(ricevuta.cimeli, []);
  await p.snap(out + (dopo ? 'dopo' : 'prima'));
  await conferma(p);
  assert.deepEqual(await p.ev(inventario()), kit);
  console.log(
    dopo ? 'Chrome riaperto con lo stesso profilo' : 'Profilo vuoto',
    '· senza rete ·',
    kit.join(' / '),
    '· una dote, una ricevuta, saldo 45',
  );
}
await riaperture(file, [(contesto) => verifica(contesto, false), (contesto) => verifica(contesto, true)]);
