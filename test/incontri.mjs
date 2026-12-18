import assert from 'node:assert/strict';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';

function tracciaAudio() {
  const a = L.c.audio,
    play = a.play;
  window.voci = [];
  a.play = function (k, opts) {
    if (k === 'campo') {
      const cue = [...a.paese.voci].find(([, o]) => o.clips.includes(opts.buffer));
      const { x, y, z } = opts.position;
      voci.push([cue?.[0], x, y, z, a.context?.state]);
    }
    return play.apply(this, arguments);
  };
  return [a.paese.numero, a.context?.state ?? 'spento'];
}

function misura() {
  const tasto = document.getElementById('meganavi'),
    g = L.engine.renderer.getContext();
  const dati = (window.dati = {
    link: 0,
    mem: 0,
    inizi: [],
    fini: [],
    intervalli: [],
    tempi: [],
    spese: [],
    visti: 0,
    mostra: false,
  });
  for (const [k, x] of [
    ['linkProgram', 'link'],
    ['createBuffer', 'mem'],
  ]) {
    const prima = g[k];
    g[k] = function (...args) {
      dati[x]++;
      return prima.apply(this, args);
    };
  }
  const spy = new MutationObserver(() => {
    if (tasto.hidden) dati.fini.push(performance.now());
    else dati.inizi.push(performance.now());
  });
  spy.observe(tasto, { attributes: true, attributeFilter: ['hidden'] });
  const c = L.c.paese,
    tick = c.tick;
  let precedente = performance.now();
  c.tick = function (...args) {
    const o = L.incontri.prendi('nave'),
      a = performance.now();
    const tempo = a - precedente;
    precedente = a;
    const risultato = tick.apply(this, args);
    if (tempo < 450) dati.intervalli.push(tempo);
    dati.tempi.push([a, tempo]);
    dati.spese.push(performance.now() - a);
    if (o?.radice.visible) dati.visti++;
    return risultato;
  };
  return true;
}

await laboratorio((origin) =>
  browser(origin, async ({ open }) => {
    const p = await open('', 1280, 720, {
      profile: { name: 'Sopralluogo' },
      opt: { preset: 'high', dynamic: false, goal: 0 },
    });
    const { ev, wait, hit, key, sleep } = p;
    await wait('!!window.L', 30000);
    const audio = await ev('(' + tracciaAudio.toString() + ')()');
    assert.equal(audio[0], 10);
    assert.ok(audio[1] !== 'running', 'la visita alla pagina da sola non deve emettere suoni');
    console.log('Caricamento, audio', audio);
    await hit('#play');
    await wait('L.mode==="play"&&L.c.audio.context?.state==="running"');
    const visita = (id, i = 0, d = undefined, lato = 0) =>
      ev('L.incontri.visita(' + JSON.stringify(id) + ',' + i + ',' + d + ',' + lato + ')');
    const obj = (id) => 'L.incontri.prendi("' + id + '")';
    const voce = (id) => 'voci.filter(a=>a[0]==="' + id + '").length';
    const usa = () => key('KeyF', 'f', 70);
    await sleep(570);
    assert.equal(await ev('L.incontri.lista().length'), 26);
    assert(await ev('L.c.incontri.elenco.every(o=>o.radice&&o.radice.children.length)'));
    await visita('pinguino', 0, 12);
    await sleep(325);
    assert.equal(await ev(voce('pinguino')), 0);
    await visita('pinguino', 0, 4, 0.57);
    await wait(voce('pinguino') + '===1');
    assert.equal(await ev('document.getElementById("vociLuco").textContent'), 'But why?');
    assert(await ev("voci[0].slice(1,4).every(Number.isFinite)&&voci[0][4]==='running'"));
    await sleep(1658);
    assert(await ev(obj('pinguino') + '.pos.d>0'));
    await ev('L.playerWasHere = L.s.x; L.incontri.guarda(68,-138,64,6,-143);true');
    await sleep(250);
    await ev(
      '(()=>{let o=L.incontri.prendi("pinguino");L.incontri.guarda(o.x,o.z,o.pos.x,o.pos.y+.46,o.pos.z);return true})()',
    );
    await sleep(312);
    assert.equal(await ev(voce('pinguino')), 1);
    await ev('L.opt.voice=false;true');
    await visita('pinguino', 1);
    await wait(obj('pinguino') + '.sentito');
    assert.equal(await ev(voce('pinguino')), 1);
    assert.equal(await ev('document.getElementById("vociLuco").hidden'), false);
    await ev('L.opt.voice=true;L.opt.didascalie=false;L.opt.master=0;true');
    await visita('pinguino', 2);
    await wait(obj('pinguino') + '.sentito');
    assert.equal(await ev(voce('pinguino')), 1);
    assert.equal(await ev('document.getElementById("vociLuco").hidden'), true);
    await ev('L.opt.didascalie=true;L.opt.master=.77;true');
    console.log('Pinguino · distanza, salita, one-shot, voci e sottotitoli separati');
    for (const id of ['cartello', 'dogana', 'gamba', 'skate']) {
      await visita(id, 0, id === 'gamba' ? 1.28 : 2.55, id === 'gamba' ? -0.36 : 0);
      await wait(voce(id) + '===1', 3700);
    }
    for (const id of ['piano', 'citofono']) {
      await visita(id, 0, 1.39);
      await wait('L.c.interactions.near?.incontro?.spec.id==="' + id + '"');
      await usa();
      await wait(voce(id) + '===1');
      await usa();
      await sleep(313);
      assert.equal(await ev(voce(id)), 1);
    }
    console.log('Battute, campanello e nota singola', await ev('voci.map(v=>v[0])'));
    await visita('gatto', 0, 2.79, 1.11);
    await wait(obj('gatto') + '.pos.salto>.49');
    await wait(obj('gatto') + '.pos.d>7.97');
    assert.equal(await ev(voce('gatto')), 1);
    assert.equal(await ev('!!L.s.action'), false);
    const armato = await ev('L.c.loadout.items.slice()');
    for (const id of ['coltello', 'scheda', 'custodia', 'pane']) {
      await visita(id, 1, 1.28);
      await wait('L.c.interactions.near?.incontro?.spec.id==="' + id + '"');
      await usa();
      await wait(obj(id) + '.ritirato&&L.c.diary.data.ricordi.includes("' + id + '")');
    }
    assert.deepEqual(await ev('L.c.loadout.items.slice()'), armato);
    await visita('idromiele', 1, 1.38);
    await wait('L.c.interactions.near?.incontro?.spec.id==="idromiele"');
    await usa();
    await sleep(213);
    assert.equal(await ev(obj('idromiele') + '.ritirato'), false);
    await ev('L.c.run.hp=43;L.c.run.lastDamage=0;true');
    await usa();
    await wait(voce('idromiele') + '===1');
    await usa();
    assert.equal(await ev('L.c.run.hp'), 68);
    console.log('Fuga, raccolta senza armi aggiunte, idromiele +25');

    // La facciata e la chioma fra il giocatore e il cielo non devono consumare il titolo.
    await ev(
      "L.opt.fov=53; L.incontri.prepara('nave'); L.incontri.guarda(80,-64,68,39,-245);L.incontri.prendi('nave').partenza=L.c.run.time-43.2;true",
    );
    await sleep(666);
    console.log('Chioma reale', await ev("[L.incontri.prendi('nave').annunciata,!!L.c.paese.vedetta]"));
    assert.equal(await ev(obj('nave') + '.annunciata'), false);
    await ev('L.opt.riduci=true; L.incontri.visita("nave",0,undefined,0,undefined,64);true');
    await sleep(1343);
    assert.equal(await ev(obj('nave') + '.radice.visible'), false);
    await ev('(' + misura.toString() + ')()');
    await sleep(1364);
    const prima = await ev('[dati.link,dati.mem,dati.intervalli.splice(0)]');
    await ev('L.incontri.prendi("nave").partenza=L.c.run.time-40.5;true');
    await wait('dati.inizi.length>0', 2500);
    assert.equal(await ev('document.getElementById("meganavi").textContent'), 'MEGANAVI');
    assert.equal(await ev('document.getElementById("meganavi").getAnimations().length'), 0);
    await wait('dati.fini.length===1', 6800);
    await ev('L.s.yaw+=Math.PI; true');
    await sleep(228);
    await ev('L.s.yaw-=Math.PI; true');
    await sleep(311);
    const dati = await ev('dati');
    assert.equal(dati.inizi.length, 1);
    assert.equal(await ev(voce('nave')), 1);
    const durata = dati.fini[0] - dati.inizi[0];
    assert(durata >= 4920 && durata < 5290, durata);
    const P = (a, p) =>
      Number(
        a
          .slice()
          .sort((x, y) => x - y)
          [Math.floor((a.length - 1) * p)].toFixed(2),
      );
    const vicino = dati.tempi.filter(([t]) => Math.abs(t - dati.inizi[0]) < 85).map((v) => v[1]);
    console.log(
      'MEGANAVI · durata, frame, nuovi link WebGL e buffer, tempi in ms',
      JSON.stringify({
        durata,
        frame: dati.visti,
        link: dati.link - prima[0],
        buffer: dati.mem - prima[1],
        p50Prima: P(prima[2], 0.5),
        p95Prima: P(prima[2], 0.95),
        p50Durante: P(dati.intervalli, 0.5),
        p95Durante: P(dati.intervalli, 0.95),
        peggiorFrameAllIngresso: P(vicino, 1),
        maxAggiornamentoPaese: P(dati.spese, 1),
      }),
    );
    await ev('L.incontri.prendi("nave").partenza=L.c.run.time-89;true');
    await wait('!L.incontri.prendi("nave").radice.visible');
    assert.equal(await ev('L.incontri.prendi("nave").volume===undefined'), true);
    console.log('Passaggio concluso, nessuna collisione, movimento ridotto rispettato');
  }),
);
