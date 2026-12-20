// Otto partecipanti. Dal secondo parametro dipende quante viste WebGL girano sulla stessa macchina.
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { Compagno } from './partecipanti.mjs';
import { riepilogo } from '../src/video/Regolatore.js';
const pagine = Number(process.argv[2] || 8);
assert(Number.isInteger(pagine) && pagine >= 1 && pagine <= 8);
const nomi = ['Nanni', 'Gemma', 'Bruno', 'Dina', 'Lapo', 'Ivana', 'Nello', 'Viola'];
const dir = mkdtempSync('dist/tempesta-');
console.log('Tempesta', dir, pagine, 'WebGL +', 8 - pagine, 'WebSocket');

function registra() {
  const { r, c, s, engine: e, manager: m } = L;
  const q = (window.tempesta = {
    serie: [],
    persone: 0,
    sopravvissuti: 0,
    insieme: 0,
    torce: 0,
    coni: 0,
    suoni: 0,
    binaurali: 0,
    audioSquadra: false,
    pioggia: 0,
    foschia: 0,
    buio: 0,
    recinti: 0,
    infetti: 0,
    completo: false,
  });
  let frame = -1,
    prima = 0;
  const fine = performance.now() + 15500;
  function conta(t) {
    if (t >= fine) {
      q.completo = true;
      return;
    }
    requestAnimationFrame(conta);
    if (frame === e.video.frame) return;
    frame = e.video.frame;
    const stato = r.last,
      v = m.env.state,
      persone = L.online.room.players.filter((a) => a.online).length;
    const up = stato.players.filter(
      (a) => r.members.get(a.id)?.last?.life === 'up' || a.id === r.net.me,
    ).length;
    const altre = [...r.members].filter(([id, a]) => a.last?.torcia && id !== r.net.me).length;
    const torce = +!!s.torcia + altre,
      canali = c.audio.canali;
    const tempo = r.sky.state.weather;
    q.persone = Math.max(q.persone, persone);
    q.sopravvissuti = Math.max(q.sopravvissuti, up);
    q.torce = Math.max(q.torce, torce);
    q.coni = Math.max(q.coni, c.torce.compagni.length + +(c.torce.io.intensity > 0));
    q.suoni = Math.max(q.suoni, canali.attivi);
    q.binaurali = Math.max(q.binaurali, canali.hrtf);
    q.audioSquadra ||= !!canali.parlano;
    if (tempo === 'temporale') q.pioggia++;
    q.foschia = Math.max(q.foschia, e.scene.fog.density);
    q.buio = Math.max(q.buio, c.game.piazza.buio.size);
    q.recinti = Math.max(q.recinti, c.game.piazza.sfondati.size);
    q.infetti = Math.max(q.infetti, stato.active);
    if (
      stato.boss?.hp > 0 &&
      stato.active >= 101 &&
      tempo === 'temporale' &&
      v.haze > 0.015 &&
      persone === 8 &&
      c.notte.secondi >= 689 &&
      c.game.piazza.buio.size >= 5 &&
      c.torce.io.intensity > 0 &&
      c.torce.altra.intensity > 0 &&
      torce === 8 &&
      canali.attivi > 1
    )
      q.insieme++;
    if (prima > 0) q.serie.push(t - prima);
    prima = t;
  }
  requestAnimationFrame(conta);
}
function rapporto() {
  const L = window.L,
    n = L.online.net.stats,
    d = L.engine.renderer.domElement;
  return {
    ...window.tempesta,
    utente: L.online.net.me,
    profilo: L.opt.preset,
    pixel: [d.width, d.height],
    errore: !document.getElementById('fail').hidden,
    erroreGL: L.engine.renderer.getContext().isContextLost(),
    ping: n.ping,
    jitter: n.jitter,
    link: n.linkErrors,
    errori: n.errors,
    late: L.assets.late,
    tick: L.online.metrics?.hz,
    visibilita: L.manager.env.state.visibilita,
    team: [...L.r.members].map(([id, q]) => [id, q.last?.torcia, q.last?.life]),
    piano: L.c.notte.secondi,
    js: performance.memory?.usedJSHeapSize,
  };
}
await laboratorio((origin) =>
  browser(origin, async ({ open, endpoint, sleep }) => {
    const pages = [],
      peers = [];
    const each = (job) => Promise.all(pages.map(job));
    const act = (p, key, on) => p.ev('L.action(L.binds.' + key + ',' + on + ')');
    const enter = async (i, path) => {
      const p = await open(
        path,
        i === 0 ? 1920 : i === 1 ? 1120 : 844,
        i === 0 ? 1080 : i === 1 ? 630 : 475,
        {
          profile: { name: nomi[i], outfit: i },
          opt: {
            preset: i === 0 ? 'high' : i === 1 ? 'medium' : 'potato',
            dynamic: false,
            goal: i === 0 ? 60 : 30,
          },
        },
      );
      pages.push(p);
      await p.wait('!!window.L');
      if (i === 0) {
        await p.hit('#multi');
        await p.hit('#createRoom');
      } else await p.hit('#joinRoom');
      await p.wait('L.online.room&&L.online.net.dev', 16000);
      console.log(
        'Ingresso',
        i + 1,
        await p.ev('[L.profile.name,L.online.net.me,L.opt.preset,L.engine.renderer.domElement.width]'),
      );
      return p;
    };
    const a = await enter(0, '');
    const stanza = await a.ev('L.online.room.code');
    const dev = (op, data = {}) => a.ev('L.online.send("dev",' + JSON.stringify({ op, ...data }) + ')');
    let timer;
    try {
      for (let i = 1; i < pagine; i++) await enter(i, 'join/' + stanza);
      const b = pages[1];
      for (let i = pagine; i < 8; i++) peers.push(new Compagno(i, endpoint, stanza, { audio: true }));
      await a.wait('L.online.room.players.length===8');
      await each((p) => p.hit('#readyRoom'));
      await a.wait('L.online.room.players.every(q=>q.ready)');
      await a.snap(dir + '/stanza');
      await a.hit('#startRoom');
      await each(async (p) => {
        await p.wait('L.online.playing&&L.r?.me?.ready', 49000);
        await p.ev('L.play()');
      });
      const t0 = performance.now();
      timer = setInterval(() => {
        for (const o of peers) o.step(performance.now() - t0);
      }, 34);
      await dev('safe');

      const tap = async (p, key) => {
        await act(p, key, true);
        await act(p, key, false);
      };
      const posto = async (kind) => {
        await dev('place', { kind });
        await sleep(940);
      };
      if (pagine === 8) {
        await dev('down', { id: 2 });
        await a.wait('L.r.you.hint===2', 9000);
        await act(a, 'interact', true);
        await a.wait('L.r.me.progress>.24', 7000);
        await b.snap(dir + '/soccorso');
        await b.wait('L.r.me.life==="up"&&L.r.me.health>0', 11000);
        await act(a, 'interact', false);
        await dev('safe');
        console.log('Rianimazione confermata dal secondo giocatore');
        await posto('frigo');
        const scorta = await a.ev('L.r.you.scorte[22]');
        await a.wait('L.c.interactions.near?.kind==="frigo"');
        await tap(a, 'interact');
        await a.wait('L.r.you.scorte[22]>' + scorta + '&&!L.s.action');
        await each((p) => p.wait('L.c.provviste.frigo[0].prese.includes(1)'));
        const casse = await each((p) => p.ev('L.c.provviste.frigo[0].quanti'));
        assert.equal(new Set(casse).size, 1);
        await posto('chest');
        await Promise.all([a, b].map((p) => tap(p, 'interact')));
        await each((p) => p.wait('L.c.loot.all[450].taken'));
        const mani = await each((p) => p.ev('L.r.you.weapons.includes(20)'));
        assert.equal(mani.filter(Boolean).length, 1);
        await posto('door');
        await tap(a, 'interact');
        await each((p) => p.wait("L.c.interactions.all.find(o=>o.kind==='door').t===1"));
        await posto('lid');
        await tap(a, 'interact');
        await each((p) => p.wait('L.c.under.portals[0].open'));
        console.log('Otto riscontri per scorte, raccolta contesa, porta e tombino');
        await posto('valeri');
        await a.ev('L.s.yaw=Math.PI;L.s.pitch=.24;true');
        await tap(a, 'grenade');
        await a.wait('L.c.loadout.quantita===0&&!L.s.rapida');
        await sleep(1100);
      }
      for (const q of peers) q.luce = true;
      await each(async (p, i) => {
        await p.ev('L.s.yaw=' + (-2.28 + i * 0.75) + ';L.s.pitch=-.09;true');
        await tap(p, 'torch');
      });
      await a.wait('L.s.torcia&&L.c.torce.compagni.length===7', 15000);
      await dev('load', { seconds: 690, count: 101, incantesimo: 'copies' });
      await each((p) =>
        p.wait(
          'L.r.last?.active>=101&&L.c.notte.secondi>=689&&L.r.last.boss?.id==="specchio"&&L.r.sky.state.weather==="temporale"',
          23000,
        ),
      );
      await sleep(1450);
      await a.snap(dir + '/inizio');
      console.log('Otto torce · 100 infetti e Doppio · temporale');
      await each((p) => p.ev('(' + registra.toString() + ')();true'));
      for (let j = 0; j < 6; j++) {
        await each(async (p, i) => {
          await p.ev(
            '(()=>{const {z,s,c}=L;let a=z.actors.filter(a=>!a.dead&&!a.boss).sort((a,b)=>a.playerDistance-b.playerDistance)[0];if(!a)return; s.yaw=Math.atan2(a.x-s.x,s.z-a.z); s.pitch=Math.atan2(a.y+1.15*a.scale-s.feet-s.eye,a.playerDistance);})()',
          );
          await act(p, 'fire', true);
        });
        await sleep(241);
        await each((p) => act(p, 'fire', false));
        if (j === 3) await each((p) => tap(p, 'reload'));
        await sleep(1230);
      }
      await each((p) => p.wait('tempesta.completo', 22000));
      const risultati = await each((p) => p.ev('(' + rapporto.toString() + ')()'));
      const bots = peers.map((q) => ({ frames: q.frames, errori: q.errors }));
      for (const q of risultati) {
        q.metriche = riepilogo(q.serie);
        console.log(
          q.utente,
          q.profilo,
          q.persone,
          q.torce,
          q.coni,
          q.suoni,
          q.infetti,
          q.insieme + '/' + (q.serie.length + 1),
          q.errori,
          Math.round(q.metriche.fps * 10) / 10 + ' fps',
          Number(q.metriche.p95.toFixed(2)) + ' ms',
        );
      }
      writeFileSync(dir + '/risultati.json', JSON.stringify({ pagine, risultati, bots }, null, 2));
      await a.snap(dir + '/ordine');
      if (b) await b.snap(dir + '/squadra');
      for (const q of risultati) {
        assert(q.persone === 8 && q.torce === 8 && q.coni >= 2 && q.pioggia >= 50);
        assert(q.suoni > 1 && q.infetti >= 101 && q.insieme > 10);
        assert(!q.errore && !q.erroreGL && !q.errori && !q.link && !q.late);
      }
      assert(bots.every((q) => q.frames > 0 && !q.errori.length));
      console.log('PASS', dir);
    } catch (e) {
      console.error(
        await a
          .ev(
            '[L.mode,L.r?.last?.active,L.r?.last?.chapter,L.c.torce.compagni.length,L.s.torcia,L.c.audio.canali,L.c.notte.secondi,L.c.game.piazza.buio.size,L.r?.me?.life,L.c.interactions.near?.kind,L.r?.you?.hint,document.getElementById("fail").textContent]',
          )
          .catch(() => null),
      );
      await a.snap(dir + '/errore').catch(() => {});
      throw e;
    } finally {
      clearInterval(timer);
      for (const b of peers) b.close();
    }
  }),
);
