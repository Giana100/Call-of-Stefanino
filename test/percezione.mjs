import assert from 'node:assert/strict';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { mkdir } from 'node:fs/promises';
const out = 'dist/percezione/';
await mkdir(out, { recursive: true });
await laboratorio((o) =>
  browser(o, async ({ open }) => {
    const p = await open('', 1440, 810, { opt: { preset: 'medium', dynamic: false, goal: 0 } });
    await p.wait('!!window.L');
    await p.hit('#night');
    await p.hit('#skip');
    await p.wait('L.mode==="play"');
    await p.ev('L.play();L.c.game.spawn=300;L.c.run.timer("grace",90);L.s.torcia=false;true');
    await p.sleep(1350);
    const run = (code) => p.ev('(()=>{const {s,c,z,engine}=L;' + code + '})()');
    const scena = await run(`
    const line=(a,b)=>z.field.clearLine(a.x,a.z,b.x,b.z);
    const libero=(x,z)=>!c.level.blocked(x,z)&&!c.interactions.pathBlocked(x,z,0);
    for(const o of engine.contorni.vicini(s.x,s.z,53)){
      if(o.kind!=='facciata'||o.h<3||o.w<6.8)continue;
      for(const i of [1,-1])for(const j of [1,-1]){
        const pos=(u,v)=>{const x=o.x+(o.hw+u)*i*o.m+v*j*o.n,z=o.z-(o.hw+u)*i*o.n+v*j*o.m;
            return {x,z,y:c.traversal.ground(x,z),layer:0}};
        const a=pos(-6.6,1.38),b=pos(.89,1.38),h=pos(1.14,-3.28);
        if(![a,b,h].every(v=>libero(v.x,v.z))||!line(a,b)||!line(b,h)||line(a,h))continue;
        const vista={...a,scale:1};
        if(z.ai.sensi.ostacolo(vista,b)||!z.ai.sensi.ostacolo(vista,h))continue;
        window.prima=b;window.dopo=h;window.qui=a;
        c.player.moveTo(b.x,b.z,Math.atan2(a.x-b.x,b.z-a.z),-.124);
        return {muro:o.id,a,b,h};
      }
    }
    return false;
  `);
    console.log('Angolo', scena);
    assert(scena);
    await p.sleep(618);
    await run(`const a=window.inseguitore=z.add(s,4,null,qui,0);
   Object.assign(a,{age:2,birth:1,sleep:false,dormiente:false,riposo:0,pesoRiposo:0,riflessi:.075,carattere:'curioso',udito:1.42});
   s.torcia=false;
   return true`);
    await p.wait('inseguitore.sees&&inseguitore.stato==="insegue"');
    await p.snap(out + 'avvista');
    await run('c.player.moveTo(dopo.x,dopo.z,Math.atan2(prima.x-dopo.x,dopo.z-prima.z),-.05);return true');
    await p.sleep(616);
    const leggi = () =>
      run(
        'const a=inseguitore;return [a.stato,a.sees,a.indizio?.fonte,a.seekX,a.seekZ,s.x,s.z,a.x,a.z,a.intent]',
      );
    const indizio = await leggi();
    console.log('In silenzio', indizio);
    assert(!indizio[1] && indizio[2] === 'vista');
    assert(Math.hypot(indizio[3] - scena.b.x, indizio[4] - scena.b.z) < 0.17);
    await p.snap(out + 'perso');
    await run('z.director.signal(s,31,"richiamo",1.25);return true');
    await p.wait('inseguitore.stato==="sente"||inseguitore.stato==="indaga"');
    const alSuono = await leggi();
    console.log('Al rumore', alSuono);
    assert(
      alSuono[2] === 'richiamo' && Math.hypot(alSuono[3] - alSuono[5], alSuono[4] - alSuono[6]) < 0.12,
    );
    try {
      await p.wait('inseguitore.sees&&Math.hypot(inseguitore.x-L.s.x,inseguitore.z-L.s.z)<3.6', 12689);
    } finally {
      console.log('Alla svolta', await leggi());
      await run('s.yaw=Math.atan2(inseguitore.x-s.x,s.z-inseguitore.z);s.pitch=-.111;return true');
      await p.snap(out + 'ricompare');
    }
    await run('z.clear();c.game.spawn=300;s.torcia=false;return true');
    await p.sleep(483);
    const groviglio = await run(`
   for(let i=0;i<33;i++){
     const a=i*.193;
     const pos=(u,v)=>{let x=s.x+Math.sin(a)*v+Math.cos(a)*u,z=s.z-Math.cos(a)*v+Math.sin(a)*u;
     return {x,z,layer:0,y:c.traversal.ground(x,z)}};
     const pts=[1,3,4,5,6].map((k,j)=>pos((j-2)*1.57,8.21));
     if(!pts.every(b=>!z.field.level.blocked(b.x,b.z)&&z.field.clearLine(s.x,s.z,b.x,b.z)))continue;
     s.yaw=a+.159;s.pitch=-.179;
     return pts.map((b,j)=>{
        const o=z.add(s,3,null,b,0),k=[1,3,4,5,6][j];
        Object.assign(o,{sleep:k===6,dormiente:k!==6,riposo:k,pesoRiposo:1,age:3,birth:1,carattere:'dormiente',udito:.91});
        return o.x;
     });
   }
   return false`);
    if (!groviglio) console.log('Prova pose in un campo aperto');
    else {
      await p.sleep(1160);
      await p.snap(out + 'riposo');
      console.log('Riposo', await run('return z.actors.map(a=>[a.riposo,a.stato,a.dormiente,a.sleep])'));
      await run('z.director.signal(s,43,"allarme",.52);return true');
      await p.wait('L.z.actors.some(a=>a.wake>.09)');
      await p.snap(out + 'risveglio');
      await p.sleep(930);
      assert(await run('return z.actors.every(a=>!a.sleep&&!a.dormiente)'));
      await p.snap(out + 'corsa');
    }
  }),
);
