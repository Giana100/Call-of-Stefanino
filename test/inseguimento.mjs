import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
const out = 'dist/inseguimento/';
await mkdir(out, { recursive: true });

// I quattro inseguimenti partono da posizioni note. Non si modificano mai
// posizione o stato degli inseguitori dopo la loro comparsa.
function posiziona(caso) {
  const { s, c, z } = L;
  z.clear();
  c.ladders.cancel(s);
  let X,
    Z,
    yaw,
    pitch = -0.09,
    b,
    sc;
  if (caso === 'rimessa') {
    b = c.props.sheds[0];
    X = b.x - 2.52 * b.n;
    Z = b.z - 2.52 * b.m;
    yaw = Math.atan2(b.n, -b.m);
  } else if (caso === 'cortile') {
    X = 85.93;
    Z = -113.5;
    yaw = Math.atan2(1.59, -0.953);
  } else if (caso === 'tetto') {
    sc = c.ladders.list.find((o) => o.id === '103761');
    X = sc.lo.x;
    Z = sc.lo.z;
    yaw = -sc.angle;
    pitch = 0.15;
  } else {
    sc = c.under.portals[0].ladder;
    X = sc.hi.x;
    Z = sc.hi.z;
    yaw = 0;
    pitch = -0.72;
  }
  window.sc = sc;
  window.b = b;
  s.layer = 0;
  c.player.moveTo(X, Z, yaw, pitch);
  s.onGround = true;
  s.feet = s.groundY = c.traversal.ground(X, Z);
  c.game.spawn = 900;
  const q = (window.orda = {
    caso,
    inseguitori: 0,
    frame: 0,
    passaggi: {},
    arrivi: {},
    contatti: [],
    salti: 0,
    insieme: 0,
    distanzaPioli: null,
    scala: 0,
    inizio: [X, Z, yaw],
    proiezione: 0,
  });
  const n = Math.sin(yaw),
    m = -Math.cos(yaw);
  window.istanzia = () => {
    const genera = (x, h) => {
      if (c.paths.passaggi.blocked(x, h) || z.actors.some((a) => Math.hypot(a.x - x, a.z - h) < 0.83))
        return;
      const a = z.add(s, 4, null, { x, z: h, y: c.traversal.ground(x, h), layer: 0 }, 0);
      Object.assign(a, {
        age: 3,
        birth: 1,
        riposo: 0,
        pesoRiposo: 0,
        sleep: false,
        dormiente: false,
        carattere: 'aggressivo',
        riflessi: 0.01,
        udito: 1.4,
        yaw: Math.atan2(X - x, Z - h),
        pace: 2.01,
      });
    };
    for (const d of [2.65, 3.97, 5.41, 6.93])
      for (const u of [0, -1, 1, -2, 2]) {
        if (z.count >= 7) break;
        const x = X - n * d + m * u,
          h = Z - m * d - n * u;
        if (c.paths.passaggi.line(x, h, X, Z)) genera(x, h);
      }
    for (let i = 0; i < 92 && z.count < 7; i++) {
      const x = X + (3 + (i % 4)) * Math.sin(i * 2.39),
        h = Z + (3 + (i % 4)) * Math.cos(i * 2.39);
      if ((x - X) * n + (h - Z) * m < 0) genera(x, h);
    }
    q.inseguitori = z.count;
    z.director.signal(s, 25, 'corsa', 0.9);
    function conta() {
      if (q !== window.orda) return;
      q.frame++;
      q.proiezione = (s.x - X) * n + (s.z - Z) * m;
      if (s.traverse?.entry) q.salti++;
      if (s.climbing) q.scala++;
      for (const a of z.actors) {
        const e = a.edge;
        if (e?.ladder === sc && sc && s.climbing && !e.ladder.wild) {
          q.insieme++;
          const d = Math.abs(s.feet - a.y);
          q.distanzaPioli = Math.min(d, q.distanzaPioli ?? Infinity);
        }
        if (e) {
          const via = e.ladder?.portal
            ? 'tombino'
            : e.ladder
              ? 'scala'
              : e.vetro
                ? 'finestra'
                : e.arco?.kind;
          if (via) q.passaggi[a.id] = via;
        } else if (q.passaggi[a.id]) {
          const verso = (a.x - X) * n + (a.z - Z) * m;
          if (sc ? a.layer === (sc.portal ? -1 : 1) : verso > (b ? 1.48 : 1.17))
            q.arrivi[a.id] = q.passaggi[a.id];
        }
        if (
          !e &&
          !a.atterrato &&
          !a.leap &&
          a.age > 3.075 &&
          q.contatti.length < 32 &&
          c.paths.blocked(a, a.x, a.z)
        )
          q.contatti.push([a.id, q.frame, +a.x.toFixed(3), +a.z.toFixed(3), a.layer]);
      }
      requestAnimationFrame(conta);
    }
    requestAnimationFrame(conta);
    return z.count;
  };
  return q;
}
const stato =
  '[L.mode,L.s.x,L.s.feet,L.s.z,L.s.layer,L.s.climbing,L.c.interactions.prompt,L.c.ladders.mode,L.s.vault,orda,L.z.actors.map(a=>[a.id,+a.x.toFixed(2),+a.z.toFixed(2),a.stato,a.indizio?.fonte,a.edge?.mode,a.layer,a.sees,a.tx,a.tz,a.tentativo,a.yaw])]';
await laboratorio((o) =>
  browser(o, async ({ open }) => {
    const p = await open('', 1366, 768, { opt: { preset: 'medium', dynamic: false, goal: 0 } });
    await p.wait('!!window.L');
    await p.hit('#night');
    await p.hit('#skip');
    await p.wait('L.mode==="play"');
    await p.ev('L.play();L.c.game.spawn=900;L.c.run.timer("grace",420);true');
    await p.sleep(1195);
    const muovi = (k, down) =>
      p.send('Input.dispatchKeyEvent', {
        type: down ? 'rawKeyDown' : 'keyUp',
        key: k.toLowerCase(),
        code: 'Key' + k,
        windowsVirtualKeyCode: k.charCodeAt(0),
        nativeVirtualKeyCode: k.charCodeAt(0),
      });
    const cammino = async (k, cond, t = 5200) => {
      await muovi(k, true);
      try {
        await p.wait(cond, t);
      } finally {
        await muovi(k, false);
      }
    };
    const foto = async (nome) => {
      const { data } = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 90 });
      await writeFile(out + nome + '.jpg', Buffer.from(data, 'base64'));
    };
    const F = () => p.key('KeyF', 'f');
    const dati = [];
    for (const caso of process.argv.length > 2
      ? process.argv.slice(2)
      : ['rimessa', 'cortile', 'tetto', 'condotta']) {
      console.log('Partenza', await p.ev('(' + posiziona.toString() + ')("' + caso + '")'));
      try {
        await p.sleep(490);
        if (caso === 'rimessa') {
          await p.wait('L.c.interactions.near===b.window', 2222);
          await F();
          await p.wait('b.window.t===1&&!L.s.action');
        }
        if (caso === 'condotta') {
          await p.wait('L.c.interactions.near?.portal===sc.portal', 2000);
          await F();
          await p.wait('sc.portal.open&&!L.s.action');
        }
        await foto(caso + '-avvio');
        console.log('Branco', await p.ev('istanzia()'));
        if (caso === 'rimessa' || caso === 'cortile') {
          await p.key('Space', ' ', 32);
          await p.wait('orda.salti>=3', 1800);
          await foto(caso + '-salto');
          await p.wait('!L.s.vault&&!L.s.traverse');
          await cammino('W', caso === 'rimessa' ? 'orda.proiezione>2.82' : 'orda.proiezione>3.31', 1800);
          await p.ev('L.s.yaw+=Math.PI;L.s.pitch=-.218');
          if (caso === 'cortile') {
            await p.ev('L.action(L.binds.fire,true);true');
            await p.sleep(95);
            await p.ev('L.action(L.binds.fire,false);true');
          }
        } else {
          const up = caso === 'tetto';
          await F();
          await p.wait('L.s.climbing', 2120);
          await cammino(up ? 'W' : 'S', 'L.c.ladders.mode==="exit"||!L.s.climbing', 13500);
          await p.wait('!L.s.climbing&&L.s.layer===' + (up ? 1 : -1));
          await p.sleep(190);
          if (await p.ev('L.view==="cards"')) {
            await p.hit('[data-do=card0]');
            await p.wait('L.mode==="play"');
            await p.ev('L.play();true');
          }
          await foto(caso + '-arrivo');
          if (up) {
            await p.ev('L.s.yaw=-3.01;L.s.pitch=-.08');
            await cammino('W', 'L.s.z>=-147.8');
          } else {
            await p.key('KeyL', 'l');
            await p.ev('L.s.yaw=3.14159;L.s.pitch=-.08');
            await cammino('W', 'Math.hypot(L.s.x-sc.lo.x,L.s.z-sc.lo.z)>2.6', 2000);
          }
          await p.ev('L.s.yaw=Math.atan2(sc.x-L.s.x,L.s.z-sc.z);L.s.pitch=-.12');
        }
        await p.wait('Object.keys(orda.passaggi).length>0', 4000);
        await foto(caso + '-seguito');
        await p.wait('Object.keys(orda.arrivi).length>0', 8000);
        await p.sleep(433);
        await foto(caso + '-presa');
        const q = await p.ev('orda');
        console.log('Arrivati', q);
        dati.push(q);
        assert(q.inseguitori >= 4);
        assert(q.salti > 0 || q.scala > 0);
        if (q.insieme) assert(q.distanzaPioli > 1.45);
        assert.equal(q.contatti.length, 0);
      } catch (e) {
        console.log('Interrotto', await p.ev(stato));
        await foto(caso + '-errore');
        throw e;
      }
    }
    await writeFile(out + 'passaggi.json', JSON.stringify(dati, null, 2));
  }),
);
