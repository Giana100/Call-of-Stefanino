// Chrome in due contesti completamente separati. Il microfono usa solo il segnale di prova.
// Il protocollo di debug passa su pipe, senza aprire porte per il controllo di Chrome.
import { spawn } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

export async function browser(origin, job, width = 1120, height = 648, misura = null) {
  if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) throw Error('Richiesto il server locale');
  return conProfilo((profile) => avviaChrome(origin + '/', profile, job, width, height, misura));
}

// Stessa directory temporanea, un processo Chrome nuovo per ogni passaggio.
// Il profilo di chi esegue il test non viene mai aperto.
export function riaperture(file, prove, width = 1440, height = 810) {
  if (!file.endsWith('.html')) throw Error('Richiesto il file HTML locale');
  const endpoint = pathToFileURL(file).href;
  return conProfilo(async (profile) => {
    for (const verifica of prove) await avviaChrome(endpoint, profile, verifica, width, height, null);
  });
}
async function conProfilo(prova) {
  const profile = await mkdtemp(join(tmpdir(), 'luco-coop-'));
  try {
    return await prova(profile);
  } finally {
    await rm(profile, { recursive: true, force: true, maxRetries: 3 });
  }
}

async function avviaChrome(endpoint, profile, job, width, height, misura) {
  const offline = endpoint.startsWith('file:');
  const programs = {
    darwin: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    win32: join(process.env.ProgramFiles || 'C:/Program Files', 'Google/Chrome/Application/chrome.exe'),
    linux: 'google-chrome',
  };
  const app = spawn(
    process.env.CHROME_BIN || programs[process.platform] || 'chromium',
    [
      '--headless=new',
      ...(misura ? ['--enable-precise-memory-info', '--enable-benchmarking'] : []),
      ...(misura?.free ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : []),
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--disable-component-update',
      '--user-data-dir=' + profile,
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--hide-scrollbars',
      '--remote-debugging-pipe',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] },
  );
  let id = 0,
    rx = '',
    watch = new Map(),
    sid,
    closed = false;
  const errors = [],
    events = [];
  const command = (method, params = {}, sessionId = sid) =>
    new Promise((resolve, reject) => {
      if (closed) return reject(Error('Browser chiuso'));
      const key = ++id;
      const timeout = setTimeout(
        () => {
          watch.delete(key);
          reject(Error('timeout ' + method));
        },
        misura ? 60000 : 25000,
      );
      watch.set(key, (re) => {
        clearTimeout(timeout);
        if (re.error) reject(Error(JSON.stringify(re.error)));
        else resolve(re.result);
      });
      app.stdio[3].write(
        JSON.stringify({ id: key, method, params, sessionId: sessionId ?? undefined }) + '\0',
      );
    });

  const finished = new Promise((r) => app.once('close', r));
  function fail(e) {
    closed = true;
    for (const fn of watch.values()) fn({ error: e.message });
    watch.clear();
  }
  app.once('error', fail);
  app.once('exit', () => fail(Error('Chrome chiuso')));
  app.stdio[3].on('error', fail);
  app.stdio[4].setEncoding('utf8');
  app.stdio[4].on('data', (s) => {
    rx += s;
    let cut;
    while ((cut = rx.indexOf('\0')) !== -1) {
      const a = JSON.parse(rx.slice(0, cut));
      rx = rx.slice(cut + 1);
      if (a.id) {
        const fn = watch.get(a.id);
        if (fn) {
          fn(a);
          watch.delete(a.id);
        }
      } else if (a.method === 'Tracing.dataCollected') {
        for (const q of a.params.value)
          if (q.name.includes('GC') || q.name.includes('CompileShader')) events.push(q);
      } else if (a.method === 'Tracing.tracingComplete') events.push('fine');
      else if (
        a.method === 'Log.entryAdded' &&
        process.env.LUCO_GL &&
        /WebGL|INVALID/i.test(a.params.entry.text)
      )
        errors.push(a.params.entry.text.slice(0, 240));
      else if (a.method === 'Runtime.exceptionThrown')
        errors.push(
          String(a.params.exceptionDetails.exception?.description || a.params.exceptionDetails.text).slice(
            0,
            240,
          ),
        );
      else if (a.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(a.params.type))
        errors.push(
          a.params.args
            .map((o) => o.value || o.description)
            .join(' ')
            .slice(0, 240),
        );
      else if (a.method === 'Network.loadingFailed' && a.params.errorText !== 'net::ERR_ABORTED')
        errors.push('resource ' + a.params.errorText);
    }
  });
  let count = 0;
  const open = async (
    pathname = '',
    w = width,
    h = height,
    saved = null,
    context = null,
    telefono = null,
  ) => {
    const url = endpoint + pathname,
      serial = ++count;
    const { browserContextId } = offline
      ? {}
      : (context ?? (await command('Target.createBrowserContext', { disposeOnDetach: true })));
    const { targetId } = await command('Target.createTarget', {
      url: 'about:blank',
      browserContextId,
      newWindow: true,
    });
    const { sessionId } = await command('Target.attachToTarget', { targetId, flatten: true });
    const send = (m, opts) => command(m, opts, sessionId);
    const ev = async (exp) => {
      const a = await send('Runtime.evaluate', {
        expression: exp,
        returnByValue: true,
        awaitPromise: true,
        userGesture: true,
      });
      if (a.exceptionDetails)
        throw Error((a.exceptionDetails.exception?.description || a.exceptionDetails.text).slice(0, 400));
      return a.result.value;
    };
    async function wait(expression, t = 10000) {
      const end = Date.now() + t;
      while (Date.now() < end) {
        if (await ev(expression)) return;
        await sleep(65);
      }
      throw Error('timeout ' + expression);
    }
    async function size(width, height, mobile = false) {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
      await sleep(160);
    }
    async function snap(name) {
      await sleep(190);
      const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 89 });
      await writeFile(name + '.jpg', Buffer.from(data, 'base64'));
    }
    async function click(x, y) {
      for (const type of ['mousePressed', 'mouseReleased'])
        await send('Input.dispatchMouseEvent', { type, x, y, clickCount: 1, button: 'left' });
    }
    async function key(
      code,
      key = code,
      k = code === 'Escape' ? 27 : code.startsWith('F') ? 111 + Number(code.slice(1)) : key.charCodeAt(0),
    ) {
      for (const type of ['rawKeyDown', 'keyUp'])
        await send('Input.dispatchKeyEvent', {
          type,
          key,
          code,
          windowsVirtualKeyCode: k,
          nativeVirtualKeyCode: k,
        });
    }
    await send('Runtime.enable');
    await send('Page.enable');
    if (process.env.LUCO_GL) await send('Log.enable');
    await send('Network.enable');
    if (offline)
      await send('Network.emulateNetworkConditions', {
        offline: true,
        latency: 0,
        downloadThroughput: 0,
        uploadThroughput: 0,
      });
    if (telefono) {
      await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 10 });
      if (telefono.userAgent)
        await send('Emulation.setUserAgentOverride', {
          userAgent: telefono.userAgent,
          platform: telefono.platform || 'Android',
        });
      await send('Emulation.setDeviceMetricsOverride', {
        width: w,
        height: h,
        deviceScaleFactor: telefono.dpr || 1,
        mobile: true,
        screenWidth: w,
        screenHeight: h,
      });
      if (telefono.inset) await send('Emulation.setSafeAreaInsetsOverride', { insets: telefono.inset });
    } else await size(w, h);
    if (saved)
      await send('Page.addScriptToEvaluateOnNewDocument', {
        source:
          'if (location.hostname === "127.0.0.1") localStorage.setItem("stefanino.1",' +
          JSON.stringify(JSON.stringify(saved)) +
          ')',
      });
    if (misura) {
      await send('Performance.enable');
      await send('Page.addScriptToEvaluateOnNewDocument', { source: misura.source });
    }
    await send('Page.navigate', { url });
    async function ready() {
      const stato =
        'location.href!=="about:blank"&&document.querySelector("#play")&&(!document.getElementById("play").disabled||!document.getElementById("fail").hidden||document.querySelector("#attesa.scegli #preRapido"))';
      await wait('!!(' + stato + ')', misura ? 175000 : 72000);
      if (telefono?.avvio === 'attendi') return;
      const selettore = telefono?.avvio === 'subito' ? '#preRapido' : '#preCompleto';
      await ev(`document.querySelector('#attesa.scegli ${selettore}')?.click()`);
      await wait(
        'location.href!=="about:blank"&&document.querySelector("#play")&&(!document.getElementById("play").disabled||!document.getElementById("fail").hidden)',
        misura ? 175000 : 72000,
      );
      let issue = await ev(
        '!document.getElementById("fail").hidden&&document.getElementById("fail").textContent',
      );
      if (issue) throw Error(issue);
    }
    const hit = async (id) => {
      await wait(
        '!!document.querySelector("' +
          id +
          '")?.getClientRects().length&&!document.querySelector("' +
          id +
          '").disabled',
      );
      const [x, y] = await ev(
        '(()=>{const el=document.querySelector("' +
          id +
          '");el.scrollIntoView({block:"center"});let r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()',
      );
      await click(x, y);
    };
    const log = async (exp) => console.log(serial, await ev(exp));
    const close = () =>
      offline
        ? command('Target.closeTarget', { targetId })
        : command('Target.disposeBrowserContext', { browserContextId });
    await ready();
    return {
      send,
      ev,
      wait,
      size,
      snap,
      sleep,
      click,
      key,
      hit,
      log,
      close,
      ready,
      targetId,
      sessionId,
      browserContextId,
    };
  };
  try {
    await job({ open, sleep, command, errors, endpoint, events });
    if (errors.length) throw Error('errori ' + errors.length);
  } finally {
    if (errors.length) console.error(errors.slice(0, 7));
    if (!closed) await command('Browser.close', {}, null).catch(() => {});
    if (!closed) await Promise.race([finished, sleep(1200)]);
    if (!closed) app.kill('SIGTERM');
    await finished;
  }
}
