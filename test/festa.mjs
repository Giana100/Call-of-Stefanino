// Tutto sul loopback. Il banco prepara la scala, il carico e le dotazioni.
// La salita, lo zoom e l'uso del Lanciamortadelle attraversano due client WebGL.
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { Compagno } from './partecipanti.mjs';
import { PRODUCTS_BY_ID } from '../src/sistemi/Dispensa.js';
import { riepilogo } from '../src/video/Regolatore.js';
const pagine = Number(process.argv[2] || 2);
assert(Number.isInteger(pagine) && pagine >= 2 && pagine <= 8);
const nomi = ['Nanni', 'Gemma', 'Bruno', 'Dina', 'Lapo', 'Ivana', 'Nello', 'Viola'];
const dir = mkdtempSync('dist/festa-');
const vino = PRODUCTS_BY_ID.vinsanto.id;
const salume = PRODUCTS_BY_ID.mortadella.id;
console.log('Festa', dir, pagine, 'WebGL +', 8 - pagine, 'WebSocket');
function osserva(idLancio, idVino) {
  const lab = window.L;
  const q = (window.provaFesta = {
    serie: [],
    persone: 0,
    tagli: 0,
    insieme: 0,
    gesti: 0,
    boss: 0,
    arma: 0,
    abilita: '',
    effetti: new Set(),
    attiva: true,
  });
  const ricevi = lab.online.receive.bind(lab.online);
  lab.online.receive = (m) => {
    if (m.t === 'event') {
      if (m.kind === 'kill' && m.d.item === idLancio) q.arma++;
      if (m.kind === 'spell') q.abilita = m.d.kind;
      if (m.kind === 'siren' || m.kind === 'mortadella') q.effetti.add(m.kind);
    }
    ricevi(m);
  };
  let frame = 0,
    prima = 0;
  function leggi(t) {
    if (!q.attiva) return;
    requestAnimationFrame(leggi);
    if (frame === lab.engine.video.frame) return;
    frame = lab.engine.video.frame;
    const r = lab.r,
      v = r.last,
      c = lab.c,
      f = r.flights;
    const vivi = lab.online.room.players.filter((a) => a.online).length;
    q.persone = Math.max(q.persone, vivi);
    if (!v || v.seconds < 690 || !v.boss || r.sky.state.weather !== 'temporale') return;
    q.boss++;
    if (f.catastrophe > 0) {
      if (prima > 0) q.serie.push(t - prima);
      prima = t;
      q.tiratore = f.show[6];
      if (f.personal > 0) q.gesti++;
      q.tagli = Math.max(q.tagli, c.fx.affettate);
      if (
        vivi === 8 &&
        v.active >= 101 &&
        c.fx.affettate > 0 &&
        lab.s.ads > 0.95 &&
        lab.s.layer === 1 &&
        lab.s.weapon === idVino &&
        f.personal === 0 &&
        lab.engine.cam.fov < 45 &&
        lab.mode === 'play' &&
        !document.getElementById('vetro13')?.hidden
      )
        q.insieme++;
    }
  }
  requestAnimationFrame(leggi);
}
function esito() {
  const L = window.L,
    n = L.online.net.stats,
    q = window.provaFesta;
  q.attiva = false;
  return {
    ...q,
    effetti: [...q.effetti],
    utente: L.online.net.me,
    profilo: L.opt.preset,
    errore: !document.getElementById('fail').hidden,
    erroreGL: L.engine.renderer.getContext().isContextLost(),
    ping: n.ping,
    jitter: n.jitter,
    link: n.linkErrors,
    errori: n.errors,
    late: L.assets.late,
    tick: L.online.metrics?.hz,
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
      const b = pages[1],
        id = await b.ev('L.online.net.me');
      for (let i = pagine; i < 8; i++) peers.push(new Compagno(i, endpoint, stanza, { audio: false }));
      await a.wait('L.online.room.players.length===8');
      await each((p) => p.hit('#readyRoom'));
      await a.wait('L.online.room.players.every(q=>q.ready)');
      await a.snap(dir + '/stanza');
      await a.hit('#startRoom');
      await each(async (p) => {
        await p.wait('L.online.playing&&L.r?.me?.ready', 49000);
        await p.ev('L.play()');
        await p.ev('(' + osserva.toString() + ')(' + salume + ',' + vino + ')');
      });
      const t0 = performance.now();
      timer = setInterval(() => {
        for (const o of peers) o.step(performance.now() - t0);
      }, 34);
      await dev('safe');
      await dev('scala', { scala: '103761' });
      await a.wait('L.c.ladders.list.some(l=>l.id==="103761"&&Math.hypot(l.lo.x-L.s.x,l.lo.z-L.s.z)<.6)');
      await act(a, 'interact', true);
      await act(a, 'interact', false);
      await a.wait('L.s.climbing');
      await act(a, 'forward', true);
      await a.wait('L.c.ladders.mode==="exit"||L.s.layer===1', 21000);
      await act(a, 'forward', false);
      await a.wait('L.s.layer===1&&!L.s.climbing&&L.s.feet>4');
      await a.ev('L.s.yaw=-3.01;L.s.pitch=-.08');
      await act(a, 'forward', true);
      await a.wait('L.s.z>=-147.8');
      await act(a, 'forward', false);
      await sleep(435);
      console.log('Scala', await a.ev('[L.s.x,L.s.z,L.s.feet,L.s.layer]'));
      assert.equal(await a.ev('L.s.layer'), 1);
      await dev('kit', { item: vino });
      await dev('kit', { item: salume, id });
      await b.wait('L.s.weapon===' + salume);
      await a.wait('L.s.weapon===' + vino);
      await a.ev('L.s.yaw=2.52;L.s.pitch=-.37');
      await act(a, 'aim', true);
      await a.wait('L.s.ads>.95');
      for (let i = 0; i < 5; i++)
        await a.send('Input.dispatchMouseEvent', {
          type: 'mouseWheel',
          x: 960,
          y: 540,
          deltaY: 125,
          deltaX: 0,
        });
      await a.wait('L.engine.cam.fov>38&&L.engine.cam.fov<45');
      await dev('load', { seconds: 690, count: 101, incantesimo: 'copies' });
      await each((p) =>
        p.wait(
          'L.r.last.seconds>=690&&L.r.last.active>=101&&L.r.last.boss?.id==="specchio"&&L.r.sky.state.weather==="temporale"',
          16000,
        ),
      );
      await a.snap(dir + '/contagio');
      await a.key('F10');
      await a.wait('L.diagnosi.dati.rate>0', 8300);
      await a.snap(dir + '/rete');
      await a.ev('window.provaFesta.hz=L.diagnosi.dati.rate');
      await a.key('F10');
      await each(async (p, i) => {
        if (i > 1) {
          await p.ev('L.s.yaw=' + (i - 5) * 0.64);
          await act(p, 'forward', true);
        }
      });
      await act(b, 'fire', true);
      await sleep(120);
      await act(b, 'fire', false);
      await each((p) => p.wait('window.provaFesta.tagli>0', 11000));
      await sleep(840);
      await a.snap(dir + '/fette');
      await b.snap(dir + '/sfilata');
      await a.snap(dir + '/pioggia');
      await each(async (p, i) => {
        if (i > 1) await act(p, 'forward', false);
      });
      await a.wait('window.provaFesta.arma>=100', 12000);
      await a.snap(dir + '/esito');
      await a.wait('L.c.combat.catastrophe<=0');
      await sleep(600);
      const risultati = await each((p) => p.ev('(' + esito.toString() + ')()'));
      const bots = peers.map((q) => ({ frames: q.frames, errori: q.errors }));
      writeFileSync(dir + '/risultati.json', JSON.stringify({ pagine, risultati, bots }, null, 2));
      for (const q of risultati)
        console.log(
          q.utente,
          q.profilo,
          q.tiratore,
          q.arma,
          q.insieme,
          q.gesti,
          q.tagli,
          q.abilita,
          q.tick,
          q.errori,
          Math.round(riepilogo(q.serie).fps) + ' fps',
        );
      assert.equal(new Set(risultati.map((q) => q.utente)).size, pagine);
      for (const q of risultati) {
        assert.equal(q.tiratore, id);
        assert.equal(q.persone, 8);
        assert.equal(q.arma, 100);
        assert(q.tagli > 0 && q.boss > 10);
        assert.equal(q.errori + q.link + q.late, 0);
        assert(!q.errore && !q.erroreGL);
        assert.equal(q.gesti > 0, q.utente === id);
        assert(q.effetti.includes('mortadella'));
      }
      assert(risultati[0].insieme >= 5);
      assert(risultati[0].hz > 0 && risultati[0].hz < 60);
      assert(bots.every((q) => q.frames > 0 && !q.errori.length));
      await act(a, 'aim', false);
      console.log('PASS · tetto, mira e lancio da due browser, boss, minuto 11, temporale e 100 infetti');
    } catch (e) {
      console.error(
        await a
          .ev(
            '[L.mode,L.s.layer,L.s.climbing,L.s.feet,L.s.x,L.s.z,L.s.ads,L.s.weapon,L.r?.last?.chapter,L.r?.last?.active,L.r?.last?.boss?.id,L.r?.sky?.state.weather,L.engine.cam.fov,L.c.fx.affettate,window.provaFesta?.arma,document.getElementById("fail").textContent]',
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
