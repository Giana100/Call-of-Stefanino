// Gli assi e i sensori sono simulati. Il rendering, gli eventi touch e la
// gestione degli ingressi appartengono alla build del gioco in Chrome.
import assert from 'node:assert/strict';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';
import { android, schermo } from './Schermo.mjs';

await laboratorio((o) =>
  browser(o, async ({ open, sleep, errors }) => {
    const p = await open('', 844, 390, { opt: { combattimento: 0, tocco: { gyro: true } } }, null, android);
    const { ev, wait } = p;
    const { tap } = schermo(p);
    await tap('#night');
    await tap('#skip');
    await wait('L.mode==="play"&&!document.getElementById("tocco").hidden');
    await wait('L.controlli.gyro.attivo');
    const delta = await ev(`(()=>{
 const prima=L.s.yaw;
 L.controlli.gyro.azzera();
 for(const alpha of [30,32])dispatchEvent(new DeviceOrientationEvent('deviceorientation',{alpha,beta:0,gamma:0}));
 return Math.abs(L.s.yaw-prima);
 })()`);
    assert(delta > 0.015 && delta < 0.04);
    await ev(
      `window.simPad={connected:true,mapping:"standard",buttons:Array.from({length:17},()=>({value:0,pressed:false})),axes:[0,0,0,0]};Object.defineProperty(navigator,"getGamepads",{value:()=>[simPad]});L.c.run.timer("grace",96);true`,
    );
    await wait('L.controlli.gamepad.collegato');
    await ev('simPad.buttons[7].pressed=true;simPad.axes=[.16,-.89,.47,.18];true');
    await wait('L.controlli.tipo==="pad"&&L.s.shots>0&&L.keys().fire&&L.keys().asseY>.65');
    await ev('simPad.buttons[7].pressed=false;simPad.axes=[0,0,0,0];true');
    await wait('!L.keys().fire&&!L.keys().asseY');
    const button = async (i) => {
      await ev('simPad.buttons[' + i + '].pressed=true');
      await sleep(160);
      await ev('simPad.buttons[' + i + '].pressed=false');
      await sleep(221);
    };
    await button(9);
    await wait('L.view==="pause"');
    await button(9);
    await wait('L.mode==="play"');
    await ev('L.c.run.pending.push({level:2,special:false});true');
    await wait('L.view==="cards"');
    await sleep(481);
    await button(15);
    await button(15);
    await button(0);
    await wait('L.mode==="play"&&L.c.run.storia.length===1');
    await ev('simPad.buttons[7].pressed=true;true');
    await wait('L.keys().fire');
    await ev('window.simPad=null');
    await wait('L.mode==="pause"&&L.controlli.tipo==="touch"&&!L.keys().fire');
    await tap('#continue');
    await wait('L.mode==="play"&&!L.keys().fire');
    assert.deepEqual(errors, []);
    console.log(
      'Simulazione · giroscopio, controller, movimento e fuoco, pausa, carte e ritorno al touch dopo perdita del pad.',
    );
  }),
);
