import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { access } from 'node:fs/promises';
const root = fileURLToPath(new URL('../', import.meta.url));

// Porta effimera e sola interfaccia loopback. Il banco di prova non accetta URL esterni.
export async function laboratorio(job) {
  await access(new URL('../dist/laboratorio.html', import.meta.url));
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'inherit'],
    env: { NODE_ENV: 'development', LUCO_DEV: '1', PORT: '0', PATH: process.env.PATH },
  });
  const stop = () => child.kill('SIGTERM');
  const done = once(child, 'exit');
  process.once('exit', stop);
  try {
    const port = await Promise.race([
      new Promise((resolve, reject) => {
        let line = '';
        child.stdout.setEncoding('utf8').on('data', (chunk) => {
          if (line.includes('\n')) return;
          line += chunk;
          const m = line.match(/Call of Stefanino · (\d+)\r?\n/);
          if (m) resolve(m[1]);
        });
        child.once('error', reject);
      }),
      done.then(() => {
        throw Error('Il server di prova è uscito prima di aprire la porta');
      }),
    ]);
    const origin = 'http://127.0.0.1:' + port;
    const ok = await fetch(origin + '/healthz', { signal: AbortSignal.timeout(4000) });
    if (!ok.ok || (await ok.text()) !== 'ok') throw Error('Controllo di avvio fallito');
    return await job(origin);
  } finally {
    process.off('exit', stop);
    stop();
    const timer = setTimeout(() => child.kill('SIGKILL'), 4500);
    try {
      await done;
    } finally {
      clearTimeout(timer);
    }
  }
}
