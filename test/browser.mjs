// Testa il file consegnato, senza esporre lo stato interno del gioco alla pagina.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { StringDecoder } from 'node:string_decoder';

const html = process.argv[2] || 'dist/Call_of_Stefanino.html';
let address = html;
if (!/^https?:\/\//.test(html)) {
  await access(html);
  address = pathToFileURL(html).href;
}
const programs = {
  darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  win32: join(process.env.ProgramFiles || 'C:\\Program Files', 'Google/Chrome/Application/chrome.exe'),
  linux: 'google-chrome',
};
const folder = await mkdtemp(join(tmpdir(), 'luco-test-'));
const chrome = spawn(
  process.env.CHROME_BIN || programs[process.platform] || 'chromium',
  [
    '--headless=new',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-component-update',
    '--hide-scrollbars',
    '--user-data-dir=' + folder,
    '--remote-debugging-pipe',
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
);

let sessionId,
  serial = 0,
  pending = '',
  stopped;
const failures = [],
  calls = new Map(),
  decoder = new StringDecoder('utf8');
const finished = new Promise((resolve) => chrome.once('close', resolve));
function stop(error) {
  stopped = error;
  for (const next of calls.values()) next({ error });
}
chrome.once('error', stop);
chrome.once('exit', () => stop(new Error('Il browser si è chiuso')));
chrome.stdio[3].on('error', stop);
chrome.stdio[4].on('data', (chunk) => {
  const messages = (pending + decoder.write(chunk)).split('\0');
  pending = messages.pop();
  for (const s of messages) {
    const { id, method, params, ...payload } = JSON.parse(s);
    if (id) calls.get(id)?.(payload);
    if (method === 'Runtime.exceptionThrown')
      failures.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text);
    if (method === 'Runtime.consoleAPICalled' && params.type === 'error')
      failures.push(params.args.map((x) => x.value || x.description).join(' '));
    if (method === 'Network.loadingFailed' && !params.canceled) failures.push(params.errorText);
  }
});
function send(method, params = {}, target = sessionId) {
  return new Promise((resolve, reject) => {
    if (stopped) return reject(stopped);
    const id = ++serial;
    const timeout = setTimeout(() => {
      calls.delete(id);
      reject(new Error('Tempo scaduto per ' + method));
    }, 35000);
    calls.set(id, ({ result, error }) => {
      calls.delete(id);
      clearTimeout(timeout);
      if (error) reject(new Error(error.message || method));
      else resolve(result);
    });
    chrome.stdio[3].write(JSON.stringify({ method, params, id, sessionId: target }) + '\0');
  });
}
async function evaluate(expression) {
  const { result, exceptionDetails } = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
  return result.value;
}
async function wait(expression, timeout = 8000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (failures.length) throw new Error(failures[0]);
    if (await evaluate(expression)) return;
    const message = await evaluate('document.querySelector("#fail:not([hidden])")?.textContent');
    if (message) throw new Error(message);
    await delay(95);
  }
  throw new Error('Attesa scaduta per ' + expression);
}
const active = (selector) =>
  'document.querySelector(' + JSON.stringify(selector) + ')?.getClientRects().length';
async function click(selector) {
  await wait(active(selector));
  const { x, y } = await evaluate(
    '(()=>{const r=document.querySelector(' +
      JSON.stringify(selector) +
      ').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()',
  );
  for (const type of ['mousePressed', 'mouseReleased']) {
    await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    if (type === 'mousePressed') await delay(44);
  }
}
async function press(code, key, which) {
  for (const type of ['rawKeyDown', 'keyUp'])
    await send('Input.dispatchKeyEvent', {
      type,
      key,
      code,
      windowsVirtualKeyCode: which,
      nativeVirtualKeyCode: which,
    });
  await delay(205);
}

async function verify() {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
  for (const domain of ['Runtime', 'Page', 'Network']) await send(domain + '.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send('Page.navigate', { url: address });
  if (/^https?:/.test(address)) {
    await wait(active('#preRapido') + ' || ' + active('#play:enabled'), 55000);
    if (await evaluate(active('#preRapido'))) await click('#preRapido');
  }
  await wait('document.readyState==="complete" && document.querySelector("#play:enabled")!==null', 55000);
  assert.equal(await evaluate('document.querySelectorAll("#sampleWeapon option").length-1'), 84);
  await delay(350);
  await press('F8', 'F8', 119);
  await wait(active('#asScreen'));
  assert.ok((await evaluate('document.querySelector("#asActor").options.length')) >= 20);
  await evaluate(
    'document.querySelector("#asType").value="Orda";document.querySelector("#asType").dispatchEvent(new Event("change"));true',
  );
  await wait('document.querySelector("#asCount").textContent==="217"');
  await click('#asCompare');
  await click('#asHit');
  await click('#asIK');
  await delay(287);
  assert.equal(await evaluate('document.querySelector("#asActor").value'), 'paesano');
  await click('#asCompare');
  await click('#asClose');
  await wait(active('#hub'));
  console.log('Studio F8, orda, confronto e ritorno alla partita verificati.');
  await click('#play');
  await wait(active('#hud'));
  await delay(660);
  await press('KeyM', 'm', 77);
  await click('#dive');
  await wait(active('#dive.active'));
  // L'HUD rimane visibile dietro mappa e zaino. Verificare il pannello stesso
  // prima di inviare Esc, altrimenti il tasto chiude il menu precedente.
  const inGame =
    'document.querySelector("#overlay").hidden && document.querySelector("#survivalPanel").hidden && !document.querySelector("#hud").hidden';
  await send('Page.bringToFront');
  await press('Escape', 'Escape', 27);
  await wait(inGame);
  await press('KeyB', 'b', 66);
  await click('#survivalPanel [data-do="leave"]');
  await wait(inGame);
  await delay(310);
  await press('Escape', 'Escape', 27);
  await click('#pause .return');
  await wait(active('#hub'));
  console.log('Esplorazione, mappa del sottosuolo, zaino e rientro al menu verificati.');
  await delay(500);
  await press('F9', 'F9', 120);
  await wait(active('#sampleWeapon'));
  await evaluate('document.querySelector("#sampleWeapon").value="19"');
  await click('#benchmark');
  // La prova parte da 200. Prima del primo aggiornamento del monitor la regia
  // continua ad aggiungere infetti fino al limite del minuto 14.
  await wait('document.querySelector("#hud").textContent.includes("200 infetti già presenti")', 25000);
  await wait('/\\b(?:20\\d|210) NPC/.test(document.querySelector("#perf").textContent)', 9000);
  await delay(2850);
  const frames = await evaluate(`new Promise(resolve=>{
    const dt=[];
    let previous=0,start=0;
    function tick(){
      const now=performance.now();
      if(previous)dt.push(now-previous);
      else start=now;
      previous=now;
      if(now-start<10000)requestAnimationFrame(tick);
      else resolve(dt);
    }
    requestAnimationFrame(tick);
  })`);
  assert.ok(frames.length > 0);
  const fps = (1000 * frames.length) / frames.reduce((a, b) => a + b, 0);
  frames.sort((a, b) => a - b);
  const p95 = frames[Math.floor(frames.length * 0.95)];
  console.log(
    'F9 · ' +
      fps.toFixed(1) +
      ' FPS · P95 ' +
      p95.toFixed(1) +
      ' ms · ' +
      frames.length +
      ' intervalli misurati con performance.now()',
  );
  const metrics = await evaluate('document.querySelector("#perf").textContent');
  console.log(metrics);
  assert.match(metrics, /\b(?:20\d|210) NPC/);
  // Alcuni browser usano il primo clic per concedere il blocco del puntatore.
  await click('#game');
  await delay(225);
  await click('#game');
  await wait(active('#survivalPanel .offer'), 19500);
  const options = await evaluate(
    'Array.from(document.querySelectorAll("#survivalPanel .offer h3"),o=>o.textContent)',
  );
  assert.equal(new Set(options).size, 5);
  const before = await evaluate('document.querySelector("#survivalPanel").textContent');
  await press('Digit1', '1', 49);
  await wait('document.querySelector("#survivalPanel").textContent!==' + JSON.stringify(before));
  assert.deepEqual(failures, []);
  console.log('Lanciamortadelle, cinque proposte diverse e scelta con 1 verificati.');
}
try {
  await verify();
} finally {
  if (!stopped) await send('Browser.close', {}, null).catch(() => {});
  if (!stopped) await Promise.race([finished, delay(1800)]);
  if (!stopped) chrome.kill();
  await finished;
  await rm(folder, { recursive: true, force: true, maxRetries: 4 });
}
