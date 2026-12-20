// Esercita la variante specifica del boss senza aspettare l’estrazione casuale.
// Solo sul server di laboratorio locale. Un browser grafico e sette client in rete.
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { Compagno } from './partecipanti.mjs';

function osserva() {
  const gruppo = L.online.allies;
  const gl = L.engine.renderer.getContext();
  const collega = gl.linkProgram;
  const test = (window.provaSpecchio = {
    candidati: 0,
    visibili: 0,
    passaggi: 0,
    inScena: 0,
    condivisi: 0,
    nuovePose: 0,
    chiamate: 0,
    collegamenti: 0,
    attacco: 0,
    team: gruppo.list.size,
    build: document.querySelector('meta[name="luco-build"]').content,
  });
  gl.linkProgram = function (...args) {
    test.collegamenti++;
    return collega.apply(this, args);
  };
  const disegna = gruppo.draw;
  const viste = new Set();
  for (const a of gruppo.list.values()) {
    const evoca = a.illusion;
    a.illusion = function (...args) {
      const prima = this.mirage;
      const ret = evoca.apply(this, args);
      test.chiamate++;
      if (prima !== this.mirage) test.nuovePose++;
      const m = this.mirage;
      if (!viste.has(m)) {
        viste.add(m);
        const originale = m.onAfterRender;
        m.onAfterRender = function (...params) {
          test.passaggi++;
          return originale.apply(this, params);
        };
      }
      return ret;
    };
  }
  gruppo.draw = function (...args) {
    const before = test.chiamate;
    const start = performance.now();
    const ret = disegna.apply(this, args);
    const elapsed = performance.now() - start;
    if (before === test.chiamate) return ret;
    if (!before) {
      test.attacco = elapsed;
      test.primeCopie = test.chiamate;
    }
    const spell = L.r.last.spell;
    test.candidati = Math.max(test.candidati, spell.ids.length);
    const copie = [...viste];
    test.visibili = Math.max(test.visibili, copie.filter((a) => a.visible).length);
    test.inScena = Math.max(test.inScena, copie.filter((a) => a.parent === L.engine.scene).length);
    test.condivisi = Math.max(
      test.condivisi,
      copie.filter((a) => a.skeleton === a.origine?.skeleton).length,
    );
    return ret;
  };
}

const dir = mkdtempSync('dist/specchio-');
console.log('Specchio', dir);
await laboratorio((origin) =>
  browser(
    origin,
    async ({ open, endpoint, sleep, errors }) => {
      const p = await open('', 1920, 1080, { opt: { preset: 'high', dynamic: false, goal: 0 } });
      await p.wait('!!window.L');
      await p.hit('#multi');
      await p.hit('#createRoom');
      await p.wait('L.online.room&&L.online.net.dev');
      const code = await p.ev('L.online.room.code');
      const peers = Array.from(
        { length: 7 },
        (_, i) => new Compagno(i + 1, endpoint, code, { audio: false }),
      );
      let move;
      try {
        await p.wait(
          'L.online.room?.players.length===8&&L.online.room.players.filter(q=>q.ready).length===7',
          17000,
        );
        await p.hit('#readyRoom');
        await p.hit('#startRoom');
        await p.wait('L.online.playing&&L.r?.me?.ready', 30000);
        await p.ev('L.play()');
        await p.ev('L.online.send("dev",{op:"load",seconds:690,count:100,incantesimo:"mirage"})');
        const start = performance.now();
        move = setInterval(() => peers.forEach((b) => b.step(performance.now() - start)), 31);
        await p.wait('L.z.count>=100&&L.r.last.boss?.id==="specchio"', 16000);
        await sleep(1200);
        await p.ev('(' + osserva.toString() + ')()');
        await p.wait('provaSpecchio.chiamate>=8', 11500);
        await p.ev(
          '(()=>{const a=L.r.horde.get(L.r.last.spell.serial)?.a;if(!a)return;L.s.yaw=Math.atan2(a.x-L.s.x,L.s.z-a.z);L.s.pitch=-.04})()',
        );
        await sleep(670);
        await p.snap(dir + '/miraggi');
        const result = await p.ev(
          '({...provaSpecchio,risorse:L.assets.late,meteo:L.r.sky.state.weather,fase:L.r.last.chapter,infetti:L.z.count})',
        );
        await p.ev('L.online.send("dev",{op:"spell",kind:"flip"})');
        await p.wait('L.r.last.spell?.kind!=="mirage"', 11500);
        await sleep(250);
        result.rimasti = await p.ev(
          '[...L.online.allies.list.values()].filter(a=>a.mirage.visible).length',
        );
        result.errori = errors.length + peers.reduce((s, b) => s + b.errors.length, 0);
        console.log(JSON.stringify(result));
        writeFileSync(dir + '/risultati.json', JSON.stringify(result, null, 2));
        assert.equal(result.team, 8);
        assert.equal(result.candidati, 8);
        assert.equal(result.fase, 5);
        assert.equal(result.meteo, 'temporale');
        assert.equal(result.inScena, 8);
        assert.equal(result.condivisi, 8);
        assert.equal(result.nuovePose, 0);
        assert.equal(result.rimasti, 0);
        assert.equal(result.errori, 0);
        assert.equal(result.collegamenti, 0);
        assert.equal(result.risorse, 0);
        assert(result.visibili > 0 && result.passaggi > 0);
        console.log('PASS · otto miraggi, ossa condivise, rendering e fine del potere');
      } finally {
        clearInterval(move);
        for (const b of peers) b.close();
        await p.ev('L.online.ui.toMenu()').catch(() => {});
      }
    },
    1920,
    1080,
  ),
);
