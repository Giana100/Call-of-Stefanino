// Vera scheda precedente nella cronologia. Gli eventi CDP sono trusted nel DOM di Chrome.
// Un gesto nativo di un altro browser può essere intercettato prima che raggiunga la pagina.
import assert from 'node:assert/strict';
import { laboratorio } from './locale.mjs';
import { browser } from './BrowserLocale.mjs';

await laboratorio((origin) =>
  browser(
    origin,
    async ({ open, sleep, command }) => {
      const p = await open(),
        { ev, wait, hit, send } = p;
      const info = await command('Browser.getVersion');
      console.log(info.product, 'profilo temporaneo locale');
      const history = async () => {
        const h = await send('Page.getNavigationHistory');
        return h.entries.slice(0, h.currentIndex + 1).map((q) => q.url);
      };
      const install = async () =>
        ev(`(()=>{
  window.casi=[];
  for(const k of ['pointerdown','mousedown','mouseup','contextmenu','auxclick','click','pointerlockchange','wheel']){
   window.addEventListener(k,e=>window.casi.push({k,b:e.button,m:e.buttons,t:e.target.id||e.target.tagName||'document',c:e.defaultPrevented,l:!!document.pointerLockElement,trust:e.isTrusted}));
  }
  return true
 })()`);
      let buttons = 0;
      async function tap(button, down, x = 125, y = 196) {
        const bit = { right: 2, left: 1, back: 8, forward: 16 }[button];
        buttons = down ? buttons | bit : buttons & ~bit;
        await send('Input.dispatchMouseEvent', {
          type: down ? 'mousePressed' : 'mouseReleased',
          button,
          buttons,
          x,
          y,
          clickCount: 1,
        });
      }
      const pulse = async (pattern, x, y) => {
        await tap('right', true, x, y);
        if (pattern === 'separati') await tap('right', false, x, y);
        await tap('left', true, x, y);
        if (pattern === 'incrociati') await tap('right', false, x, y);
        await tap('left', false, x, y);
        if (pattern === 'tenuto') await tap('right', false, x, y);
      };
      const series = async (label, protect, repeat = 1) => {
        const start = await history();
        await ev('window.casi.length=0');
        for (const k of ['separati', 'tenuto', 'incrociati'])
          for (let j = 0; j < repeat; j++) await pulse(k);
        await sleep(130);
        assert.deepEqual(await history(), start, label);
        const records = await ev('window.casi');
        const context = records.filter((o) => o.k === 'contextmenu' && o.trust);
        const clicks = records.filter((o) => o.k === 'mousedown' && o.b === 0 && o.trust);
        console.log(
          label,
          'sequenze',
          clicks.length,
          'menu soppressi',
          context.filter((e) => e.c).length,
          '/',
          context.length,
          'lock',
          !!(await ev('!!document.pointerLockElement')),
          'target',
          [...new Set(context.map((o) => o.t))],
        );
        assert.equal(clicks.length, 3 * repeat);
        // Chrome con lock attivo non emette contextmenu. Controlliamo che i due pulsanti arrivino davvero.
        const right = records.filter((o) => o.k === 'mousedown' && o.b === 2 && o.trust);
        assert.equal(right.length, 3 * repeat);
        if (right.every((e) => !e.l)) assert.equal(context.length, 3 * repeat);
        if (protect) assert.equal(await native('#game'), false);
        assert(
          context.every((e) => e.c === protect),
          label,
        );
      };
      await send('Page.navigate', { url: origin + '/crediti' });
      await wait("location.pathname==='/crediti'&&document.readyState==='complete'");
      await install();
      assert.equal((await history()).at(-2), origin + '/');
      await series('pagina neutra', false);
      await send('Page.navigate', { url: origin + '/' });
      await wait("location.pathname==='/'&&!!document.querySelector('#play')");
      await p.ready();
      assert.equal((await history()).at(-2), origin + '/crediti');
      await install();
      const native = (sel) =>
        ev(
          `document.querySelector('${sel}').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2}))`,
        );
      assert.equal(await native('#hub'), true);
      await hit('#play');
      await wait("L.mode==='play'");
      await wait("document.pointerLockElement===document.querySelector('#game')");
      await sleep(620);
      await tap('right', true);
      await wait('L.s.ads>0.7');
      assert.equal(await ev("window.dispatchEvent(new Event('beforeunload',{cancelable:true}))"), true);
      const old = await ev('L.s.shots');
      await tap('left', true);
      await sleep(124);
      await tap('left', false);
      assert((await ev('L.s.shots')) > old);
      assert((await ev('L.s.ads')) > 0.5);
      await tap('right', false);
      await wait('L.s.ads<0.15');
      await series('agganciato', true, 4);
      assert.equal(await ev("L.mode==='play'&&!L.keys().fire&&!L.keys().aim"), true);
      await tap('right', true);
      await ev('document.exitPointerLock()');
      await wait("L.view==='pause'&&!document.pointerLockElement");
      const [x, y] = await ev(
        "(()=>{const b=document.querySelector('#pause .return').getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()",
      );
      await tap('left', true, x, y);
      await tap('right', false, x, y);
      await tap('left', false, x, y);
      assert.equal(await ev('L.view'), 'pause');
      const frozen = await ev('L.s.shots');
      await series('pausa dopo perdita', true);
      assert.equal(await ev('L.s.shots'), frozen);
      await sleep(170);
      await p.key('Escape');
      await wait("L.mode==='play'");
      await series('riaggancio da Esc', true);
      await wait('!!document.pointerLockElement', 5000);
      await series('nuova cattura', true);
      await p.key('KeyM', 'm', 77);
      await wait("L.view==='mapBox'&&!document.pointerLockElement");
      await series('mappa', true);
      await p.key('Escape');
      await wait("L.mode==='play'");
      await ev("window.dispatchEvent(new Event('blur'))");
      await wait("L.view==='pause'&&!document.pointerLockElement");
      assert.equal(await ev('!!L.keys().fire||!!L.keys().aim'), false);
      await hit('#pause .return');
      await wait("L.mode==='menu'");
      assert.equal(await native('#hub'), true);
      await hit('#hub .settings');
      await wait("L.view==='settings'");
      const form = await native('#settings input');
      console.log('Menu contesto disponibile nelle impostazioni', form);
      assert.equal(form, true);
      assert.equal((await history()).at(-2), origin + '/crediti');
      await send('Page.navigateToHistoryEntry', {
        entryId: (await send('Page.getNavigationHistory')).entries.at(-2).id,
      });
      await wait("location.pathname==='/crediti'");
      console.log('Indietro esplicito OK');
      // Chromium con identificazione Opera. Il secondo pulsante può non arrivare
      // alla pagina. Simuliamo direttamente Indietro, mentre il destro è premuto.
      const ua = await ev('navigator.userAgent');
      await send('Network.setUserAgentOverride', { userAgent: ua + ' OPR/125.0' });
      await send('Page.navigate', { url: origin + '/' });
      await wait("location.pathname==='/'&&!!document.querySelector('#play')");
      await p.ready();
      await hit('#hub .settings');
      await wait("!!document.querySelector('#miraOpera')");
      await p.key('Escape');
      await hit('#play');
      await wait("L.mode==='play'&&!!document.pointerLockElement");
      await sleep(530);
      const guardia = () => ev("!window.dispatchEvent(new Event('beforeunload',{cancelable:true}))");
      const prima = await history();
      assert.equal(await guardia(), false);
      await tap('right', true);
      await wait('L.s.ads>.55');
      assert.equal(await guardia(), true);
      const colpi = await ev('L.s.shots');
      await tap('left', true);
      await wait('L.s.shots>' + colpi, 2000);
      await tap('left', false);
      await tap('right', false);
      assert.equal(await guardia(), false);
      assert.deepEqual(await history(), prima);
      await tap('right', true);
      await wait('L.s.ads>.55');
      const precedente = (await send('Page.getNavigationHistory')).entries.at(-2).id;
      const indietro = send('Page.navigateToHistoryEntry', { entryId: precedente });
      let conferma = false;
      for (let i = 0; i < 20 && !conferma; i++) {
        await sleep(80);
        conferma = await send('Page.handleJavaScriptDialog', { accept: false }).then(
          () => true,
          () => false,
        );
      }
      await indietro;
      assert(conferma, 'Conferma prima di perdere la partita');
      await tap('right', false);
      assert.deepEqual(await history(), prima);
      assert.equal(await guardia(), false);
      await send('Page.navigateToHistoryEntry', { entryId: precedente });
      await wait("location.pathname==='/crediti'");
      console.log(
        'Opera simulato · tiro in mira, conferma di uscita, annullamento e Indietro dopo il rilascio OK',
      );
      await send('Network.setUserAgentOverride', { userAgent: ua });
      // Ripeti con una presa del puntatore negata dal browser. La prima pressione
      // riattiva il gioco, quelle successive devono consentire sia tiro che mira.
      await send('Page.addScriptToEvaluateOnNewDocument', {
        source:
          "HTMLCanvasElement.prototype.requestPointerLock=function(){return Promise.reject(new DOMException('test', 'NotAllowedError'))}",
      });
      await send('Page.navigate', { url: origin + '/' });
      await wait("location.pathname==='/'&&!!document.querySelector('#play')");
      await p.ready();
      await install();
      await hit('#play');
      await wait("L.mode==='play'&&!document.pointerLockElement");
      await series('cattura negata', true, 2);
      await tap('right', true);
      await wait('L.s.ads>.55');
      const old2 = await ev('L.s.shots');
      await tap('left', true);
      await sleep(179);
      await tap('left', false);
      await tap('right', false);
      assert((await ev('L.s.shots')) > old2);
      assert.equal(await native('#hud'), false);
      console.log('Mira e tiro attivi anche senza lock');
    },
    1366,
    840,
  ),
);
