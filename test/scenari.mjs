// Accettazione attraverso il gioco WebGL. I comandi di laboratorio servono
// solo ad allestire gli scenari. Input, acquisti e rete passano dal client.
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { ROOM_RE } from '../src/online/Protocollo.js';

const folder = mkdtempSync('dist/squadra-');
const ready = 'L.online?.playing&&L.r?.me?.ready';
const action = (p, code, active) => p.ev('L.action(L.binds.' + code + ',' + active + ')');
const tap = async (p, code) => {
  await action(p, code, true);
  await action(p, code, false);
};
const dev = (p, op, args = {}) => p.ev("L.online.send('dev'," + JSON.stringify({ op, ...args }) + ')');
const play = async (p) => {
  await p.wait(ready, 29000);
  await p.ev('L.play()');
};
const connect = async (p) => {
  await p.hit('#joinRoom');
  await p.wait('L.online.room', 17000);
};
const equal = async (group, expr) => {
  const results = await Promise.all(group.map((p) => p.ev(expr)));
  for (const other of results.slice(1)) assert.deepEqual(other, results[0]);
  return results[0];
};
async function comune(a, b, sleep) {
  // Si mira alle coordinate disegnate dal client. La verifica dei colpi e
  // dei danni resta sul server. Nessuna modifica a salute o identificativi.
  await Promise.all(
    [a, b].map((p) =>
      p.ev(`(()=>{
    const old=L.online.receive.bind(L.online);
    window.impatti=[];
    L.online.receive=m=>{
      if(m.t==='event'&&['kill','impact'].includes(m.kind))
        impatti.push([m.kind,m.id,m.d.id,m.d.serial,m.d.amount||0]);
      old(m)
    }
  })()`),
    ),
  );
  const together =
    "impatti.find(e=>e[0]==='kill'&&new Set(impatti.filter(q=>q[0]==='impact'&&q[3]===e[3]).map(q=>q[2])).size===2)?.[3]";
  for (let i = 0; i < 70; i++) {
    const target = await a.ev(
      'L.z.actors.filter(q=>!q.dead&&q.age>.5&&q.z>-139).sort((x,y)=>x.serialNo-y.serialNo)[0]?.serialNo',
    );
    if (target)
      await (i % 2 === 0 ? a : b).ev(`(()=>{
      const o=L.z.actors.find(q=>q.serialNo===${target}&&!q.dead);
      if(!o)return;
      const s=L.s,dx=o.x-s.x,dz=o.z-s.z;
      s.yaw=Math.atan2(dx,-dz);
      s.pitch=Math.atan2(o.y+1.15*o.scale-s.feet-s.eye,Math.hypot(dx,dz));
      L.action(L.binds.fire,true);
      L.action(L.binds.fire,false)
    })()`);
    await sleep(124);
    const id = await a.ev(together);
    if (!id) continue;
    await b.wait('(' + together + ')===' + id);
    const hits = await equal([a, b], 'impatti.filter(v=>v[3]===' + id + ')');
    assert.equal(hits.filter((x) => x[0] === 'kill').length, 1);
    console.log(
      'Danni condivisi',
      hits.map((v) => v.slice(2)),
    );
    return;
  }
  assert.fail('Nessuna eliminazione con contributo di entrambi');
}

await laboratorio((origin) =>
  browser(
    origin,
    async ({ open, sleep }) => {
      console.log('Prove e immagini', folder);
      const a = await open();
      await a.ev('L.profile.name="Bruno"');
      await a.hit('#multi');
      await a.hit('#createRoom');
      await a.wait('L.online.room&&L.online.net.dev');
      const code = await a.ev('L.online.room.code');
      assert(ROOM_RE.test(code));
      const b = await open('join/' + code);
      await b.ev('L.profile.name="Martina"');
      await connect(b);
      const c = await open();
      await c.ev('L.profile.name="Diego"');
      await c.hit('#multi');
      await c.hit('#roomInput');
      await c.send('Input.insertText', { text: code.toLowerCase() });
      await c.hit('#findRoom button');
      await c.wait('L.online.preview?.players.length===2');
      const pair = (fn) => Promise.all([a, b].map(fn));
      await pair((p) => p.hit('#readyRoom'));
      await a.hit('#startRoom');
      await c.wait("L.online.preview?.phase==='countdown'&&document.getElementById('joinRoom').disabled");
      await pair(play);
      await dev(a, 'safe');
      await c.wait("L.online.preview?.phase==='play'&&!document.getElementById('joinRoom').disabled");
      await pair((p) => p.wait('L.online.allies.list.get(3-L.online.net.me)?.root.visible'));
      await equal([a, b], 'L.online.room.seed');
      console.log('Ingresso, sala, conto alla rovescia e attesa OK');
      await comune(a, b, sleep);
      await dev(a, 'safe');
      await dev(a, 'down', { id: 2 });
      await a.wait('L.r.you.hint===2');
      await tap(b, 'interact');
      await tap(a, 'discard');
      await a.wait('L.r.me.carry===2');
      await action(a, 'forward', true);
      await sleep(460);
      await action(a, 'forward', false);
      await tap(a, 'discard');
      await a.wait('!L.r.me.carry&&L.r.you.hint===2');
      await action(a, 'interact', true);
      await a.wait('L.r.me.progress>.25');
      await a.snap(folder + '/soccorso');
      await b.wait("L.r.me.life==='up'&&L.r.me.health>0", 6700);
      await action(a, 'interact', false);
      await dev(a, 'safe');
      console.log('Trasporto e rianimazione OK');
      const place = async (kind) => {
        await dev(a, 'place', { kind });
        await sleep(710);
      };
      await place('frigo');
      const base = await a.ev('L.r.you.scorte[22]');
      await a.wait('L.c.interactions.near?.kind==="frigo"');
      await tap(a, 'interact');
      await a.wait('L.r.you.scorte[22]>' + base + '&&!L.s.action');
      await pair((p) => p.wait('L.c.provviste.frigo[0].prese.includes(1)'));
      await equal([a, b], 'L.c.provviste.frigo[0].quanti');
      await dev(a, 'kit', { item: 66 });
      await a.wait('L.c.loadout.selezionata===66');
      await b.ev(
        'window.visto=false;window.manico=setInterval(()=>{const q=L.online.allies.list.get(1);if(q?.state.action==="grenade"&&q?.w===15)window.visto=true},15);true',
      );
      await tap(a, 'selectGrenade');
      await a.wait('L.r.you.bombe[4]===0&&L.c.loadout.selezionata===15');
      await tap(a, 'torch');
      await b.wait('L.r.members.get(1).last.torcia&&L.c.torce.altra.intensity>0');
      await a.ev('L.s.yaw=Math.PI;L.s.pitch=.28');
      await tap(a, 'grenade');
      await a.wait('L.r.you.bombe[0]===null&&L.c.loadout.quantita===1&&!L.s.rapida');
      await b.wait('window.visto');
      await b.ev('clearInterval(window.manico);true');
      assert.equal(await b.ev('L.c.loadout.quantita'), 1);
      await tap(a, 'melee');
      await b.wait('L.r.members.get(1).last.action==="melee"');
      await a.wait('!L.s.rapida');
      await a.key('KeyB', 'b', 66);
      await a.wait('L.view==="journal"');
      await a.snap(folder + '/zaino');
      await a.hit('[data-do=leave]');
      await a.wait('L.mode==="play"');
      console.log('Scorte, torcia, lancio visto dal compagno, mischia e zaino OK');
      await place('chest');
      await pair((p) => tap(p, 'interact'));
      await pair((p) => p.wait('L.c.loot.all[450].taken'));
      const weapons = await pair((p) => p.ev('L.r.you.weapons.includes(20)'));
      assert.equal(weapons.filter(Boolean).length, 1);
      await place('door');
      await tap(a, 'interact');
      await pair((p) => p.wait('L.c.interactions.all.find(o=>o.kind==="door").t===1'));
      await place('lid');
      await tap(a, 'interact');
      await pair((p) => p.wait('L.c.under.portals[0].open'));
      console.log('Oggetto conteso, porta e tombino OK');
      await dev(a, 'money');
      await place('edicola');
      await tap(a, 'interact');
      await a.hit('[data-do=buy-uav1]');
      await pair((p) => p.wait('L.c.radar.left>0'));
      assert((await a.ev('L.r.me.money')) < 5000);
      assert.equal(await b.ev('L.r.me.money'), 5000);
      if (await a.ev("L.view==='shop'")) await a.hit('[data-do=leave]');
      await dev(a, 'xp');
      await pair((p) => p.wait('L.c.run.hand?.cards.length===5'));
      await pair((p) => p.key('KeyT', 't', 84));
      const cards = await pair((p) => p.ev('L.c.run.hand.cards.map(x=>x.id)'));
      assert(cards.every((xs) => new Set(xs).size === 5));
      const chosen = [0, cards[1].findIndex((x) => x !== cards[0][0])];
      await pair((p, i) => p.hit('[data-do=card' + chosen[i] + ']'));
      await pair((p, i) => p.wait('L.c.run.lv.' + cards[i][chosen[i]] + '===1'));
      await pair(async (p) => {
        if (await p.ev('!!L.c.run.hand')) await p.key('KeyT', 't', 84);
      });
      console.log('Radar di squadra e carte distinte OK');

      // Il quarto browser apre una partita indipendente, poi cambia stanza.
      const d = await open();
      await d.ev('L.profile.name="Enrica"');
      await d.hit('#multi');
      await d.hit('#createRoom');
      await d.wait("L.online.room?.phase==='lobby'");
      assert.notEqual(await d.ev('L.online.room.code'), code);
      await dev(a, 'time', { seconds: 208 });
      await c.wait('L.online.preview?.elapsed>=208');
      await c.snap(folder + '/rinforzo');
      await c.hit('#lateBuilds button:nth-child(2)');
      await connect(c);
      await play(c);
      assert.equal(await c.ev('L.r.me.weapon'), 33);
      assert.equal(await c.ev('L.c.run.lv.medic'), 1);
      assert((await c.ev('L.r.me.grace')) > 0);
      assert.equal(await d.ev('L.online.room.players.length'), 1);
      await d.ev('L.online.ui.toMenu()');
      await d.hit('#multi');
      await d.ev(`(()=>{
    const data=new DataTransfer();
    data.setData('text/plain','Appuntamento al Valeri. '+location.origin+'/join/${code}');
    document.getElementById('roomInput').dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,cancelable:true}));
  })()`);
      assert.equal(await d.ev("document.getElementById('roomInput').value"), code);
      await d.hit('#findRoom button');
      await connect(d);
      await play(d);
      const group = [a, b, c, d],
        all = (fn) => Promise.all(group.map(fn));
      await all((p) => p.wait('L.online.room.players.length===4'));
      await dev(a, 'safe');
      await equal(group, 'L.c.run.level');
      console.log('Due stanze, minuto 3, rinforzi e invito incollato OK');
      await dev(a, 'down', { id: 2 });
      await b.wait("L.r.me.life==='down'");
      const marker = await b.ev('L.r.n');
      await b.send('Page.reload', { ignoreCache: true });
      await sleep(320);
      await b.ready();
      await b.wait('L.online?.playing&&L.r?.n>' + marker, 27000);
      await b.ev('L.play()');
      assert.equal(await b.ev('L.r.me.life'), 'down');
      const identity =
        'JSON.stringify([L.online.net.me,L.r.me.life,L.r.me.money,L.r.me.health,L.r.you.weapons,L.r.you.lv,L.r.you.level,L.r.you.pending])';
      const baseline = await a.ev(identity),
        before = await a.ev('L.r.n'),
        start = Date.now();
      const offline = (on) =>
        a.send('Network.emulateNetworkConditions', {
          offline: on,
          latency: 0,
          downloadThroughput: -1,
          uploadThroughput: -1,
        });
      await a.ev('L.online.net.delay=200');
      await offline(true);
      await a.ev('L.online.net.socket?.close()');
      await d.wait('L.online.room.leader!==1');
      await sleep(Math.max(10, 30100 - (Date.now() - start)));
      await offline(false);
      await a.wait('L.online.net.live&&L.r.me?.ready&&L.r.n>' + (before + 750), 24000);
      assert.equal(await a.ev(identity), baseline);
      await b.wait("L.r.me.life==='dead'");
      const leader = group[(await equal(group, 'L.online.room.leader')) - 1];
      assert.notEqual(leader, a);
      await a.wait('L.online.net.stats.ping>=190', 6000);
      console.log(
        'Rientro dopo',
        Date.now() - start,
        'ms,',
        (await a.ev('L.r.n')) - before,
        'passi simulati, RTT',
        await a.ev('L.online.net.stats.ping'),
      );
      await action(a, 'forward', true);
      await sleep(580);
      await action(a, 'forward', false);
      await sleep(840);
      assert((await a.ev('Math.hypot(L.s.x-L.r.me.x,L.s.z-L.r.me.z)')) < 0.35);
      await dev(leader, 'boss', { seconds: 402 });
      await all((p) => p.wait('L.r.last?.phase==="warning"&&L.c.incontro.storia?.scorso>1.01', 10000));
      await equal(group, '[L.c.incontro.storia.a.id,L.c.incontro.storia.a.serialNo,L.r.last.chapter]');
      await leader.snap(folder + '/segnale');
      await all((p) => p.wait('L.c.incontro.storia?.passi>=3&&L.c.incontro.foschia>.8', 6500));
      await leader.wait('L.c.incontro.storia?.scorso>3.11', 5000);
      await leader.snap(folder + '/ritratto');
      await all((p) =>
        p.wait(
          'L.c.incontro.storia?.scorso>3.26&&L.c.audio.campo.ascolto.distanceTo(L.engine.cam.position)<.13&&L.engine.scene.userData.fanali.at(-1).light.intensity>4.7',
          5000,
        ),
      );
      await all((p) => p.wait('L.r.last?.seconds>=402&&L.manager.game.state.boss?.hp>0', 16000));
      await all((p) => p.wait("L.r.me?.life==='up'"));
      const boss = await equal(group, '[L.manager.game.state.boss.id,L.manager.game.state.boss.hp]');
      await a.snap(folder + '/boss');
      console.log('Boss condiviso', boss);
      await dev(leader, 'all');
      await all((p) => p.wait("L.online.room.phase==='over'"));
      const board = await equal(group, 'L.online.room.board');
      assert.equal(board.rows.length, 4);
      assert(board.rows.find((q) => q.id === 1).revives > 0);
      await leader.snap(folder + '/fine');
      // La classifica deve sopravvivere anche a un nuovo caricamento della
      // pagina, dopo che il server ha già liberato la simulazione 3D.
      await c.send('Page.reload', { ignoreCache: true });
      await sleep(350);
      await c.ready();
      await c.wait("L.online?.room?.phase==='over'&&L.online.page==='fallen'", 27000);
      assert.deepEqual(await c.ev('L.online.room.board'), board);
      await leader.wait('L.online.room.players.every(p=>p.online)');
      const seed = await equal(group, 'L.online.room.seed');
      await a.hit('#changeRoom');
      await a.hit('#doneEdit');
      await sleep(580);
      await leader.hit('#againRoom');
      await all(play);
      assert.equal(await equal(group, 'L.online.room.code'), code);
      assert.notEqual(await equal(group, 'L.online.room.seed'), seed);
      assert.equal(await equal(group, 'L.online.room.players.length'), 4);
      assert.equal(await equal(group, 'L.online.net.stats.errors'), 0);
      assert.equal(await equal(group, 'L.r.me.money'), 0);
      await all((p) => p.ev('L.online.ui.toMenu()'));
      console.log('PASS · quattro browser, classifica e rivincita');
    },
    1120,
    648,
  ),
);
