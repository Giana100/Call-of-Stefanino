import assert from 'node:assert/strict';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { PROFILI } from '../src/video/Profili.js';
import { LISTINO } from '../src/dispensa/Ricette.js';

await laboratorio((origin) =>
  browser(origin, async ({ open }) => {
    // Al primo sguardo verso il settore 541 non deve partire neppure un collegamento
    // sincrono per i materiali delle piante. Il profilo va caricato a freddo.
    const first = await open('', 1920, 1080, { opt: { preset: 'medium', dynamic: false, goal: 0 } });
    await first.wait('!!window.L');
    assert.equal(await first.ev('L.opt.preset'), 'medium');
    await first.ev(`(()=>{
      const gl=L.engine.renderer.getContext(),link=gl.linkProgram;
      window.lateLinks=0;
      gl.linkProgram=function(...args){ window.lateLinks++;return link.apply(this,args) }
    })()`);
    await first.hit('#play');
    await first.wait('L.mode==="play"');
    await first.ev('L.play();L.c.player.moveTo(68.35661,-137.95406,-.786,.04);void 0');
    await first.ev(`new Promise(ok=>{
      let f=0;
      function vista(){
        L.s.yaw=-.786+.73*Math.sin(Math.PI*2*f/90);
        if(++f>90)ok(true);else requestAnimationFrame(vista)
      }
      requestAnimationFrame(vista);
    })`);
    assert.equal(await first.ev('window.lateLinks'), 0);
    assert.equal(await first.ev('L.assets.late'), 0);
    // Due giri superano la capacità della cache e verificano anche il
    // riutilizzo dei programmi dopo aver smontato ciascun kit iniziale.
    const ordine = LISTINO.map((w) => w.id);
    for (let giro = 0; giro < 2; giro++) {
      const attivi = await first.ev(`(async()=>{
        const visti=[];
        for(const id of ${JSON.stringify(ordine)}){
          L.c.player.equip(id,true);
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          if (L.vm.kits[id]?.root.visible && L.s.weapon===id) visti.push(id);
        }
        return visti;
      })()`);
      assert.deepEqual(attivi, ordine);
      assert.equal(await first.ev('window.lateLinks'), 0);
      assert.equal(await first.ev('L.assets.late'), 0);
      assert(await first.ev('L.vm.kits.filter(Boolean).length<=5'));
    }
    await first.close();
    console.log('Valeri · profilo Medio senza nuovi programmi o richieste durante la rotazione.');
    console.log('DISPENSA · due giri di 84 articoli in soggettiva senza nuovi programmi o richieste.');
    const p = await open('', 1440, 900);
    await p.wait('!!window.L');
    const select = async (k, v) =>
      p.ev(
        `(()=>{const el=document.querySelector('[data-video=${k}]');el.value='${v}';el.dispatchEvent(new Event('change'))})()`,
      );
    const profile = (id) => p.hit('[data-profile=' + id + ']');
    await p.hit('#menu .settings');
    await p.hit('#sections button:nth-child(2)');
    for (const [i, id] of PROFILI.entries()) {
      await profile(id);
      assert.deepEqual(await p.ev('[L.opt.preset,L.engine.ombre.stats.level,L.opt.distance,L.opt.lod]'), [
        id,
        i,
        i,
        i,
      ]);
    }
    await select('lod', 2);
    await select('textureSize', 1024);
    await select('goal', 0);
    assert.equal(await p.ev('L.opt.dynamic'), false);
    await select('dynamic', true);
    await profile('low');
    await profile('custom');
    assert.deepEqual(await p.ev('[L.opt.lod,L.opt.textureSize,L.opt.dynamic,L.opt.goal]'), [
      2,
      1024,
      true,
      60,
    ]);
    await profile('high');
    const before = await p.ev('JSON.stringify(L.opt)');
    await p.hit('.prova13');
    await p.wait('L.banco.acceso && L.banco.sagome.length===50');
    await p.key('Escape');
    await p.wait('!L.banco.acceso');
    assert.equal(await p.ev('JSON.stringify(L.opt)'), before);
    await p.hit('.prova13');
    await p.wait('L.banco.risultato?.voci.length===5&&!L.banco.acceso', 65000);
    assert.equal(await p.ev('JSON.stringify(L.opt)'), before);
    assert.equal(await p.ev('document.querySelectorAll(".esito13 tbody tr").length'), 5);
    await p.hit('#settings .closePanel');
    await p.hit('#play');
    await p.wait('L.mode==="play"');
    await p.ev('L.play()');
    await p.key('F10');
    await p.wait('L.diagnosi?.aperto && L.diagnosi.dati.frames.length>12');
    for (let i = 1; i <= 7; i++) {
      const frame = await p.ev('L.engine.video.frame');
      await p.key('PageDown', 'PageDown', 34);
      await p.wait('L.diagnosi.viste.id===' + i + '&&L.engine.video.frame>' + (frame + 4));
      if (i === 4) assert(await p.ev('L.diagnosi.viste.rete.geometry.drawRange.count>0'));
    }
    await p.key('F10');
    await p.wait(
      '!L.diagnosi.aperto && !L.engine.scene.userData.diagnosi && !L.engine.scene.overrideMaterial',
    );
    assert.equal(await p.ev('L.diagnosi.gpu.queue.length'), 0);
    assert.equal(await p.ev('L.assets.late'), 0);
    assert(await p.ev('document.getElementById("fail").hidden'));
    console.log(
      'Video · 5 preset, personalizzazione, annullamento, consiglio, F10 e ritorno al gioco verificati.',
    );
  }),
);
