import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
const out = 'dist/colpi/';
await mkdir(out, { recursive: true });
await laboratorio((o) =>
  browser(o, async ({ open }) => {
    const p = await open('', 1440, 810, {
      opt: { preset: 'medium', dynamic: false, goal: 0, direction: true, haptic: false },
    });
    await p.wait('!!window.L');
    await p.hit('#night');
    await p.hit('#skip');
    await p.wait('L.mode==="play"');
    await p.ev('L.play();L.c.run.timer("grace",120);L.s.yaw=-.776;L.s.pitch=-.129;true');
    const snap = async (name, t = 47) => {
      await p.sleep(t);
      const { data } = await p.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
      await writeFile(out + name + '.jpg', Buffer.from(data, 'base64'));
    };
    const ev = (code) => p.ev('(()=>{const {s,c,z}=L,r=c.run,q=c.risposta;' + code + '})()');
    await p.sleep(1259);
    const crea = async () =>
      await ev(
        'const u=3.7;const a=z.add(s,4,null,{x:s.x+u*Math.sin(s.yaw),z:s.z-u*Math.cos(s.yaw)},0);a.birth=1;a.hp=a.maxHp=305;a.stun=32;window.attore=a;return [a.x,a.y,a.z,a.scale,s.x,s.feet,s.z,s.weapon];',
      );
    console.log('Bersaglio e giocatore', await crea());
    await p.sleep(346);
    // L'IA può partire seduta o in ginocchio. Centrare il torace animato,
    // anziché sparare a un'altezza costante sopra un bersaglio abbassato.
    const miraTorace = async () => {
      const posa = await ev(`
        const a=attore;
        z.rig.sample(a,z.time);
        const b=a.body.bones[1],v=b.u.clone().lerp(b.v,.5).sub(c.engine.cam.position);
        s.yaw=Math.atan2(v.x,-v.z);
        s.pitch=Math.atan2(v.y,Math.hypot(v.x,v.z));
        return [a.motion?.id,a.riposo,a.sleep,a.crawl,a.dormiente,a.body.bones[1].u.y-a.y,s.pitch]`);
      console.log('Posa, altezza del torso e inclinazione', posa);
      await p.sleep(56);
    };
    await miraTorace();
    const mouse = (type) =>
      p.send('Input.dispatchMouseEvent', { type, button: 'left', x: 720, y: 405, clickCount: 1 });
    await mouse('mousePressed');
    await p.sleep(99);
    await mouse('mouseReleased');
    await snap('tiro', 35);
    const danno = await ev('return [attore.hp,attore.body.damage,s.mag[s.weapon],q.attivo]');
    console.log('Tiro', danno);
    assert(danno[0] < 305);
    assert(danno[2] < 48);
    await ev('s.yaw=-.776;s.pitch=-.129;');
    const colpo = async (name, part = 1, armor = 0, power = 9) => {
      let v = await ev(
        'attore.armor=' +
          armor +
          ';z.limbs.apply(attore,' +
          power +
          ',' +
          part +
          ',{weapon:"uvetta"});return [q.attivo.classe,q.serie,c.stop,s.time,q.gui.insegna.textContent]',
      );
      await snap(name);
      console.log(name, v);
      assert.equal(v[0], name.split('-')[0]);
      if (part === 0 && name === 'critical') {
        assert(v[2] > 0);
        assert((await ev('return s.time')) > v[3]);
      }
      return v;
    };
    await p.sleep(269);
    await colpo('regular');
    await p.sleep(196);
    await colpo('metal', 1, 0.54);
    const mira = await ev(
      "const b=q.gui.segno.querySelector('svg').getBoundingClientRect();return [b.x+b.width*.5-innerWidth*.5,b.y+b.height*.5-innerHeight*.5,b.width]",
    );
    console.log('Allineamento', mira);
    assert(Math.abs(mira[0]) < 1 && Math.abs(mira[1]) < 1 && mira[2] > 28);
    await p.sleep(311);
    await colpo('critical', 0);
    await p.sleep(240);
    await colpo('kill', 0, 0, 2000);
    await crea();
    const twice = await colpo('kill-doppio', 1, 0, 2000);
    assert.equal(twice[1], 2);
    assert(twice[4].includes('× 2'));
    await p.sleep(1147);
    const ferisci = async (hp, scudo, amount, ang = 0) =>
      ev(
        'r.hp=' +
          hp +
          ';r.corazza=' +
          scudo +
          ';r.timers.grace=r.timers.cool=0;const dir=s.yaw+' +
          ang +
          ';c.emit("damage",{amount:' +
          amount +
          ',name:"Grembiule",x:s.x+4*Math.sin(dir),z:s.z-4*Math.cos(dir),y:s.feet+1});r.timer("grace",120);return [r.hp,r.corazza,q.gui.archi.filter(a=>a.t>0).map(a=>a.ang)]',
      );
    const shield = await ferisci(100, 20, 20, 1.57);
    console.log('Protezione', shield);
    assert.deepEqual(shield.slice(0, 2), [100, 0]);
    await snap('scudo', 83);
    const hit = await ferisci(100, 0, 27, -1.57);
    assert.equal(hit[2].length, 2);
    await snap('ferito', 95);
    const archi = await ev('s.yaw+=Math.PI*.5;return q.gui.archi.map(a=>a.ang)');
    await snap('rotazione', 83);
    const dopo = await ev('return q.gui.archi.map(a=>a.ang)');
    console.log('Direzione archi', archi, dopo);
    assert(Math.abs(dopo[0]) < 0.015 && Math.abs(dopo[1]) > 3.1);
    await p.sleep(1230);
    const colori = [];
    for (const hp of [100, 61, 41, 21, 8, 2]) {
      await ev('r.hp=' + hp);
      await snap('residuo-' + hp, 560);
      colori.push(await ev('return [+q.gui.bordo.style.opacity,c.engine.scene.userData.perdita]'));
    }
    console.log('Bordo e desaturazione', colori);
    assert(colori[5][1] > 0.5 && colori[3][0] > 0.23 && colori[0][0] < 0.035);
    await ev('L.opt.riduci=true;L.opt.shake=L.opt.lampi=0;L.opt.direction=false;s.yaw=-.776;');
    await crea();
    await p.sleep(616);
    const ridotti = await colpo('critical-ridotto', 0);
    assert.equal(ridotti[2], 0);
    await ferisci(20, 0, 17);
    await snap('ridotto', 166);
    const rid = await ev(
      'return [+q.gui.bordo.style.opacity,c.engine.scene.userData.perdita,q.gui.anello.hidden]',
    );
    console.log('Riduzione', rid);
    assert(rid[0] < 0.411 && rid[1] < 0.411 && rid[2]);
    await ev('r.heal(r.maxHp)');
    await snap('guarito', 1516);
    assert((await ev('return +q.gui.bordo.style.opacity+c.engine.scene.userData.perdita')) < 0.04);
  }),
);
