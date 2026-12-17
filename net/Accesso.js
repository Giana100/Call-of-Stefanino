import { isIP } from 'node:net';
import { CODICI } from '../src/online/Protocollo.js';

// Una sede locale senza URL e, facoltativamente, altre origini TLS fidate.
// Il prefisso occupa un carattere soltanto quando si configura più di una sede.
export function sedi(config) {
  if (!config) return [];
  const rows = JSON.parse(config);
  const prefixes = new Set(),
    origins = new Set();
  if (!Array.isArray(rows) || !rows.length || rows.length > CODICI.length)
    throw Error('LUCO_REGIONS deve contenere almeno la sede locale');
  const nodes = rows.map((row) => {
    if (!Array.isArray(row) || row.length !== 3) throw Error('LUCO_REGIONS non valido');
    const [id, name, origin] = row;
    if (typeof id !== 'string' || id.length !== 1 || !CODICI.includes(id) || prefixes.has(id))
      throw Error('Prefisso di regione non valido o duplicato');
    if (typeof name !== 'string' || !/^[\p{L}\p{N} ._-]{1,32}$/u.test(name) || !name.trim())
      throw Error('Nome di regione non valido');
    if (
      typeof origin !== 'string' ||
      origins.has(origin) ||
      (origin && (!origin.startsWith('https://') || new URL(origin).origin !== origin))
    )
      throw Error('Origine di regione non valida o duplicata');
    prefixes.add(id);
    origins.add(origin);
    return { id, name: name.trim(), origin };
  });
  if (!origins.has('')) throw Error('Manca la sede locale in LUCO_REGIONS');
  return nodes.sort((a, b) => Number(!!a.origin) - Number(!!b.origin));
}
export function accesso(env = process.env) {
  const production = !!env.DYNO || env.NODE_ENV === 'production';
  const proxy = !!env.DYNO || env.TRUST_PROXY === '1';
  const hosts = new Set(
    (env.LUCO_HOSTS || '')
      .toLowerCase()
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean),
  );
  const nodes = sedi(env.LUCO_REGIONS);
  return {
    production,
    nodes,
    prefix: nodes[0]?.id || '',
    secure: (req) => !!req.socket.encrypted || (proxy && req.headers['x-forwarded-proto'] === 'https'),
    valid: (host) => {
      if (!host || !/^(?:[a-z0-9.-]+|\[::1\])(?::\d{1,5})?$/i.test(host)) return false;
      const name = host.toLowerCase();
      return !hosts.size || hosts.has(name);
    },
    address(req) {
      const last = proxy && req.headers['x-forwarded-for']?.split(',').at(-1).trim();
      return last && isIP(last) ? last : req.socket.remoteAddress;
    },
  };
}
