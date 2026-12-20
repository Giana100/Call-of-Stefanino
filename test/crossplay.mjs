// Solo server locale. Due dispositivi WebGL, un terzo che entra in corsa
// e cinque client del protocollo con ritardi diversi. Non invia inviti reali.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { browser } from './BrowserLocale.mjs';
import { laboratorio } from './locale.mjs';
import { schermo, iphone, android } from './Schermo.mjs';
import { Compagno } from './partecipanti.mjs';

const dir = mkdtempSync('dist/crossplay-') + '/';
console.log('Prova crossplay su loopback ·', dir);
await laboratorio((origin) =>
  browser(origin, async ({ open, sleep, errors }) => {
    const a = await open('', 1200, 710, { profile: { name: 'Pino' }, opt: { preset: 'low' } });
    const dev = (op, data = {}) =>
      a.ev('L.online.send("dev",' + JSON.stringify({ op, ...data }) + ');true');
    await a.hit('#multi');
    await a.hit('#createRoom');
    await a.wait('L.online.room&&L.online.net.dev', 16000);
    const code = await a.ev('L.online.room.code');
    const invito = await a.ev('L.online.link()');
    assert.equal(invito, origin + '/join/' + code);
    await dev('seme', { seed: 195 });
    const mobile = async (nome, device, w, h) => {
      const p = await open(
        'join/' + code,
        w,
        h,
        { profile: { name: nome, outfit: 3 }, opt: { preset: 'low', combattimento: 0 } },
        null,
        device,
      );
      await p.wait(
        '!document.querySelector("#preview").hidden&&!document.querySelector("#joinRoom").disabled',
      );
      assert.equal(await p.ev('L.controlli.tipo'), 'touch');
      await p.snap(dir + nome + '-invito');
      await schermo(p).tap('#joinRoom');
      await p.wait('L.online.room&&L.online.net.dev', 16000);
      assert.equal(await p.ev('L.online.room.code'), code);
      return p;
    };
    const b = await mobile(
      'Gianni',
      { ...iphone, inset: { left: 43, right: 43, top: 0, bottom: 18 } },
      844,
      390,
    );
    const { tap, tasto, tocca, dito, dimensione } = schermo(b),
      { ev, wait, snap } = b;
    const id = await ev('L.online.net.me');
    const peers = Array.from({ length: 5 }, (_, i) => new Compagno(i + 2, origin, code, { audio: false }));
    let timer;
    const tutti = [a, b];
    const verifica = (exp, t = 9000) => Promise.all(tutti.map((q) => q.wait(exp, t)));
    const vista = async () =>
      console.log(
        await ev(
          '[L.mode,L.view,L.r?.me?.life,L.c.game.state.seconds,L.c.run.level,L.c.run.pending.length,L.c.run.hand?.level,Object.values(L.c.run.lv).reduce((s,v)=>s+v,0),L.c.game.state.phase,L.s.x,L.s.z,L.s.yaw,L.s.pitch,L.c.interactions.near?.kind,L.controlli.azione()?.testo,L.c.bosco.attivi.length,L.c.tesori.missione?.id]',
        ),
      );
    const ripresa = async (p) => {
      await p.wait('L.online.playing&&L.r?.me?.ready', 52000);
      if (p === a) await a.ev('L.play();true');
    };
    try {
      await a.wait('L.online.room.players.length===7');
      await a.hit('#readyRoom');
      await tap('#readyRoom');
      await a.wait('L.online.room.players.every(q=>q.ready)');
      await snap(dir + 'stanza');
      await a.hit('#startRoom');
      await Promise.all(tutti.map(ripresa));
      const t0 = performance.now();
      timer = setInterval(() => peers.forEach((p) => p.step(performance.now() - t0)), 34);
      await verifica(
        'L.online.room.seed===195&&L.c.tesori.lista.length>=142&&L.c.bosco.lista.some(q=>q.id==="leonardo")',
      );
      console.log('Partenza al Valeri');
      await dev('safe');
      await dev('visita', { id, kind: 'amico' });
      await wait('L.c.interactions.near?.compagno?.id==="leonardo"');
      await wait('!!document.querySelector("#bordoTouch [data-comando=interact]").getClientRects().length');
      await snap(dir + 'recluta');
      await tasto('interact');
      await verifica('L.c.bosco.attivi.some(q=>q.id==="leonardo"&&q.resto>37)');
      await snap(dir + 'alleato');
      const durata = await Promise.all(tutti.map((p) => p.ev('L.c.bosco.attivi[0].resto')));
      assert(Math.abs(durata[0] - durata[1]) < 0.55);
      console.log('Alleato', durata);
      await dev('visita', { id, kind: 'frigo' });
      await wait('L.c.interactions.near?.tesoro?.tipo==="frigo"');
      await sleep(220);
      await tasto('interact');
      await verifica('L.c.tesori.lista.some(o=>o.tipo==="frigo"&&o.aperto>0)');
      await wait('Object.keys(L.c.run.cimeli).length===1');
      await dev('xp');
      await verifica('L.c.run.pending.length>=2&&!!L.c.run.hand');
      const ot = await ev('L.c.game.state.seconds'),
        mano = await ev('L.c.run.hand.id');
      await wait('!!document.querySelector("#bordoTouch [data-comando=cards]").getClientRects().length');
      assert(
        await ev(
          'L.controlli.tasti.cards.getBoundingClientRect().bottom<=document.querySelector("#expTouch").getBoundingClientRect().top',
        ),
      );
      await tasto('cards');
      await wait('L.view==="cards"');
      await tap('.drawing .offer:not(:disabled):nth-of-type(2)');
      await snap(dir + 'conferma');
      assert.equal(await ev('Object.values(L.c.run.lv).reduce((s,v)=>s+v,0)'), 0);
      await tap('.confermaT button');
      await wait(
        'Object.values(L.c.run.lv).reduce((s,v)=>s+v,0)===1&&L.c.run.hand.id!==' + JSON.stringify(mano),
      );
      await wait('L.c.game.state.seconds>' + ot + '+.6');
      assert.equal(await a.ev('Object.values(L.c.run.lv).reduce((s,v)=>s+v,0)'), 0);
      if (await ev('L.view==="cards"')) await tap('#survivalPanel [data-do="leave"]');
      await wait('L.mode==="play"');
      assert(await ev('L.c.run.hand&&L.c.run.pending.length>=1'));
      console.log('Livello condiviso, mani individuali e tempo continuo');
      const d = await mobile('Nadia', android, 780, 360);
      tutti.push(d);
      await ripresa(d);
      await verifica(
        'L.r.members.size===8&&L.c.tesori.lista.some(o=>o.tipo==="frigo"&&o.aperto>0)&&L.c.bosco.attivi[0]?.id==="leonardo"',
      );
      await dev('safe');
      await wait('L.c.game.state.seconds>=18', 21000);
      const stato = await Promise.all(
        tutti.map((q) =>
          q.ev(
            '[L.r.members.size,L.c.game.state.seconds,L.c.game.state.danger,L.c.run.level,L.c.bosco.attivi[0]?.resto,L.c.tesori.missione?.id,L.c.tesori.lista.length]',
          ),
        ),
      );
      console.log('Ingresso tardivo', stato);
      for (const v of stato) {
        for (const i of [0, 3, 5, 6]) assert.equal(stato[0][i], v[i]);
        for (const i of [1, 2, 4]) assert(Math.abs(stato[0][i] - v[i]) < 0.65);
      }
      await d.snap(dir + 'rinforzo');
      await snap(dir + 'otto');
      await a.snap(dir + 'pc');
      await tasto('menu');
      await tap('[data-extra=team]');
      await snap(dir + 'tabella');
      await tap('#closeBoard');
      await tasto('menu');
      await tap('[data-extra=chat]');
      await tap('#chiudiChat');
      await tasto('menu');
      await tap('[data-extra=emote]');
      await tap('[data-index="0"]');
      await a.wait('L.online.room.players.some(q=>q.id===' + id + '&&q.emote?.code===0)');
      await dimensione(390, 844);
      await dimensione(844, 390);
      assert.equal(await ev('L.online.net.me'), id);
      await snap(dir + 'rientro');
      // Una chiusura improvvisa della connessione non deve accreditare una
      // seconda carta né ripristinare un tesoro. Conserviamo la stessa scheda.
      const acquisito = await ev('JSON.stringify([L.c.run.lv,L.c.run.cimeli])');
      await ev('window.primaSocket=L.online.net.socket;primaSocket.close();true');
      await wait('L.online.net.socket!==primaSocket&&L.online.net.live&&L.r.me?.ready', 18000);
      assert.equal(await ev('L.online.net.me'), id);
      assert.equal(await ev('JSON.stringify([L.c.run.lv,L.c.run.cimeli])'), acquisito);
      if (await ev('L.view==="pause"')) await tap('#continue');
      await verifica('L.c.tesori.lista.some(o=>o.tipo==="frigo"&&o.aperto>0)');
      console.log('Identità, oggetti e carte conservati dopo la riconnessione');
      await verifica('L.c.bosco.lista.some(q=>q.id==="leonardo"&&(q.frasi&4))', 33000);
      await verifica('L.c.bosco.lista.some(q=>q.id==="leonardo"&&q.stato==="via")', 12500);
      await verifica('!L.c.bosco.lista.some(q=>q.id==="leonardo")', 10000);
      console.log('Richiamo a dieci secondi, uscita e rimozione sincronizzati');
      await dev('down', { id });
      await wait('L.r.me.life==="down"');
      await snap(dir + 'a-terra');
      await dev('esaurito', { id });
      await wait('L.r.me.life==="dead"');
      const morte = await ev('L.r.last.time');
      assert(Math.abs((await ev('L.r.me.ritorno-L.r.last.time')) - 45) < 0.6);
      await snap(dir + 'osserva');
      const seguivo = await ev('L.online.aid.follow');
      await tasto('interact');
      await wait('L.online.aid.follow!==' + seguivo);
      await wait('L.r.me.life==="up"', 60000);
      const delta = (await ev('L.r.last.time')) - morte;
      console.log('Rientro dopo', delta, 'secondi');
      assert(Math.abs(delta - 45) < 0.5);
      await dev('safe');
      await dev('time', { seconds: 897 });
      await verifica('L.r.last.seconds>=900&&L.r.last.boss?.ruolo==="finale"&&L.r.last.boss.hp>0', 18000);
      const boss = await Promise.all(
        tutti.map((q) => q.ev('[L.r.last.boss.serial,L.r.last.boss.volto,L.r.last.boss.name]')),
      );
      console.log('Boss finale', boss);
      for (const v of boss) {
        assert(v[0] && v[1]);
        assert.deepEqual(v, boss[0]);
      }
      await snap(dir + 'boss');
      await a.snap(dir + 'bossPC');
      await dev('colpo');
      await verifica('L.r.last.boss?.phase===0');
      await verifica('L.r.last.boss?.phase===2&&L.r.last.boss.hp>0');
      await snap(dir + 'ritornoBoss');
      await dev('colpo');
      await verifica('L.c.game.state.finale');
      for (const scelta of [2, 3, 1]) {
        await a.ev('L.c.fiera.scegli(' + scelta + ');true');
        await verifica('L.c.game.state.scelta===' + scelta);
      }
      await dev('visita', { kind: 'bus' });
      await a.wait('L.c.interactions.near?.kind==="estrai"');
      await a.key('KeyF', 'f');
      await verifica('L.online.room.phase==="over"', 9500);
      await verifica('!!document.querySelector("#miaAlba").children.length');
      await snap(dir + 'fine');
      await a.snap(dir + 'finePC');
      console.log(
        'Conclusione',
        await ev('[L.online.room.phase,L.online.room.board?.awards?.length,L.online.room.players.length]'),
      );
      for (const p of peers) {
        assert(p.frames > 400);
        assert.deepEqual(p.errors, []);
      }
    } catch (e) {
      await vista().catch(() => {});
      console.log('Errori', errors.slice(0, 10));
      await snap(dir + 'problema').catch(() => {});
      throw e;
    } finally {
      clearInterval(timer);
      for (const q of peers) q.close();
    }
    assert.deepEqual(errors, []);
    console.log('Crossplay verificato');
  }),
);
