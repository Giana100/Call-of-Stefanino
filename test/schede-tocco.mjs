import assert from 'node:assert/strict';
import { browser } from './BrowserLocale.mjs';
import { laboratorio } from './locale.mjs';
import { schermo, iphone } from './Schermo.mjs';
import { NOMI } from '../src/boscaioli/Nomi.js';
await laboratorio((o) =>
  browser(o, async ({ open, sleep }) => {
    const p = await open(
      '',
      844,
      390,
      { profile: { name: 'Stefano' }, opt: { preset: 'mobileMedium', dynamic: false } },
      null,
      { ...iphone, inset: { top: 0, left: 42, right: 42, bottom: 18 } },
    );
    const { tap, dimensione } = schermo(p);
    const { wait, ev } = p;
    await wait('!!window.L&&!document.getElementById("night").disabled', 55000);
    await tap('#night');
    await wait('L.mode==="intro"');
    await tap('#skip');
    await wait('L.mode==="play"');
    await ev('L.c.run.timer("grace",123);true');
    await sleep(3200);
    const tab = JSON.stringify(
      Object.entries(NOMI).map(([id, o], serial) => ({ id, serial, requisito: o.requisito })),
    );
    for (const [w, h] of [
      [844, 390],
      [568, 320],
      [740, 360],
      [390, 844],
      [360, 640],
      [1080, 720],
    ]) {
      await dimensione(w, h);
      await sleep(250);
      const c = await ev(`(()=>{
  const h=L.controlli,b=L.c.comparsa,el=b.carta,lista=${tab},vecchia=h.azione,ris=[];
  for (const layout of [2,3,4])for(const mano of [false,true]){
    h.config.layout=layout;h.config.mancino=mano;
    document.documentElement.dataset.dita=String(layout);document.documentElement.classList.toggle('sinistraT',mano);
    h.posiziona();
    for(const o of lista){
      h.azione=()=>({testo:'Aiuta',alt:o.requisito==='quiz'?'Altra':''});
      b.scheda(o);h.hud(1,L.s,'');
      const r=el.getBoundingClientRect();
 if(!r.width||!r.height||r.top<0||r.left<0||r.right>innerWidth+.2||r.bottom>innerHeight+.2)ris.push([o.id,layout,+mano,'scheda',10000]);
      for(const [k,t] of Object.entries(h.tasti))if(!t.hidden){
        const q=t.getBoundingClientRect();
        const d=Math.max(0,Math.min(q.right,r.right)-Math.max(q.left,r.left))*Math.max(0,Math.min(q.bottom,r.bottom)-Math.max(q.top,r.top));
        if(d>1)ris.push([o.id,layout,+mano,k,Math.round(d)]);
      }
    }
  }
  h.azione=vecchia;
  return [ris.length,ris.sort((a,b)=>b[4]-a[4]).slice(0,4)]
 })()`);
      assert.equal(c[0], 0, JSON.stringify([w, h, c]));
      console.log('Schede di reclutamento', w, h, 6 * Object.keys(NOMI).length, 'combinazioni');
    }
  }),
);
