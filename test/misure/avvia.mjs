import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dataset, csv } from './riepilogo.mjs';
import assert from 'node:assert/strict';
import { cpus, totalmem, platform, release } from 'node:os';

// Ogni invocazione ha una cartella nuova. Nessuna misurazione precedente viene cancellata.
const label = new Date().toISOString().replaceAll(':', '-');
const output = join('dist', 'misure', label);
const durata = process.argv.includes('--durata');
const breve = process.argv.includes('--breve');
const run = (name, dir, env = {}) =>
  execFileSync(process.execPath, [join('test', 'misure', name + '.mjs'), dir], {
    env: { ...process.env, ...env },
    stdio: 'inherit',
  });
mkdirSync(output, { recursive: true });
console.log('Misure in', output);
const cpu = cpus();
writeFileSync(
  join(output, 'macchina.json'),
  JSON.stringify(
    {
      sistema: platform(),
      release: release(),
      cpu: cpu[0]?.model,
      cores: cpu.length,
      ram: totalmem(),
      node: process.version,
    },
    null,
    2,
  ),
);
for (const [q, free] of [
  ['libero', true],
  ['sincronizzato', false],
]) {
  const dir = join(output, q);
  run('scene', dir, {
    FREE: free ? '1' : '0',
    DUR: breve ? '2200' : '11000',
    WARM: breve ? '940' : '2300',
    ONLY: breve ? 'centro,z100,online' : '',
    LONG: durata && !free ? '1820' : '',
    PRESET: 'high',
    SHOTS: '1',
  });
  const d = dataset(dir, !breve);
  const stats = Object.entries(d.runs).map(([scenario, v]) => ({ scenario, ...v }));
  assert.equal(stats.length, breve ? 3 : 10);
  assert.ok(stats.every((row) => row.width === 1920 && row.height === 1080));
  csv(join(dir, 'risultati.csv'), stats);
  if (d.long.length) csv(join(dir, 'durata.csv'), d.long);
  if (durata && !free) assert(d.stable.sec >= 1800 && !d.stable.mismatch && !d.stable.err);
  writeFileSync(join(dir, 'dati.json'), JSON.stringify(d));
  console.table(
    stats.map(({ scenario, fps, low, draw, tri, slow33, slow50, link, req }) => ({
      scenario,
      fps,
      low,
      draw,
      tri,
      slow33,
      slow50,
      link,
      req,
    })),
  );
  console.log('Media in gioco', d.agg);
}
run('server', output);
const server = JSON.parse(readFileSync(join(output, 'server.json'), 'utf8'));
csv(
  join(output, 'server.csv'),
  Object.entries(server).map(([caso, { detail, ...v }]) => ({ caso, ...v, ...detail })),
);
console.log('Risultati in', output);
