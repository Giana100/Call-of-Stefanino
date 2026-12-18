import assert from 'node:assert/strict';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { mkdir, writeFile } from 'node:fs/promises';
const out = 'dist/assalto/';
await mkdir(out, { recursive: true });
await laboratorio((o) =>
  browser(o, async ({ open }) => {
    const p = await open('', 1376, 774, { opt: { preset: 'medium', dynamic: false, goal: 0 } });
    await p.wait('!!window.L');
    await p.hit('#night');
    await p.hit('#skip');
    await p.wait('L.mode==="play"');
    await p.ev('L.play();L.c.game.spawn=300;L.s.yaw=-.776;L.s.pitch=-.234;L.c.run.timer("warp",60);true');
    await p.sleep(2096);
    const ev = (code) => p.ev('(()=>{const {s,c,z}=L,r=c.run;' + code + '})()');
    const snap = async (name) => {
      const { data } = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 91 });
      await writeFile(out + name + '.jpg', Buffer.from(data, 'base64'));
    };
    await ev(
      'const a=window.infetto=z.add(s,8,null,{x:s.x+Math.sin(s.yaw)*1.19,z:s.z-Math.cos(s.yaw)*1.19},2);a.birth=1;a.age=3;a.sleep=a.dormiente=false;a.pesoRiposo=a.riposo=a.wake=0;a.cool=.681;a.sees=true;r.timers.cool=r.timers.grace=0;window.registro=[];const log=()=>{let q=a.assalto,o=a.motion?.p;if(o&&q){const v=o.v[8+q.mano].clone().add(o.root);let x=a.x+(v.x*Math.cos(a.yaw)+v.z*Math.sin(a.yaw))*a.scale;let z=a.z+(v.z*Math.cos(a.yaw)-v.x*Math.sin(a.yaw))*a.scale;registro.push([1-a.swing,r.hp,q.esito,Math.hypot(s.x-x,s.z-z),a.motion.id,s.x,s.z])}if(!a.dead&&L.mode==="play"&&registro.length<290)requestAnimationFrame(log)};requestAnimationFrame(log);return [a.kind,a.piastre];',
    );
    try {
      await p.sleep(811);
      await snap('prima');
      await p.wait('infetto.swing>0&&infetto.swing<.86', 5206);
      await snap('anticipo');
      await p.wait('infetto.swing<.677', 1765);
      await snap('affondo');
      await p.wait('L.c.run.hp<L.c.run.maxHp', 2006);
      await snap('contatto');
      await p.sleep(286);
      await snap('recupero');
      const misure = await ev(
        'const i=registro.findIndex(v=>v[1]<r.maxHp);return [i,registro.slice(i-2,i+3),aDto(infetto)];function aDto(a){return [a.kind,a.piastre,a.cool,a.assalto?.esito]}',
      );
      console.log('Prima ferita', misure);
      assert(misure[0] > 8);
      const u = misure[1][2];
      assert(Math.abs(u[0] - 0.531) < 0.03 && u[2] === 1 && u[3] < 0.38);
      await p.wait('infetto.swing===0', 2220);
      await ev('r.timer("grace",0);r.timers.cool=0;r.heal(r.maxHp);infetto.cool=.59;window.registro=[]');
      await p.wait('infetto.swing>.56&&infetto.swing<.686', 3800);
      await p.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code: 'KeyD', key: 'd' });
      await p.sleep(472);
      await p.send('Input.dispatchKeyEvent', { type: 'keyUp', code: 'KeyD', key: 'd' });
      await snap('schivata');
      const dopo = await ev('return [registro.find(v=>v[2]),r.hp,r.maxHp,infetto.kind]');
      console.log('Schivata laterale', dopo);
      assert(dopo[0]?.[2] === 2 && dopo[1] === dopo[2]);
    } catch (e) {
      console.log(
        await ev(
          'const a=infetto;return [L.mode,registro.slice(-2),s.x,s.z,r.hp,a.x,a.z,a.cool,a.awake,a.age,a.sees,a.intent,a.bash,a.swing]',
        ),
      );
      await snap('errore');
      throw e;
    }
  }),
);
