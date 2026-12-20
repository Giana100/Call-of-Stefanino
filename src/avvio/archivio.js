// Lo strato disco non è indispensabile per giocare. I file verificati sono
// subito disponibili in memoria anche quando il browser rifiuta una scrittura.
export const NOME = 'luco-risorse-1';
export const resourceKey = (hash) => 'assets/' + hash + '.bin';
const clock = () => performance.now();
const MB = 1024 * 1024;

export async function sha(bytes) {
  if (!globalThis.crypto?.subtle) return null;
  const buffer = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  let key = '';
  for (const v of buffer) key += v.toString(16).padStart(2, '0');
  return key;
}

export function daBase64(s) {
  if (Uint8Array.fromBase64) return Uint8Array.fromBase64(s);
  const decoded = atob(s),
    bytes = new Uint8Array(decoded.length);
  for (let i = 0; i < bytes.length; i++) bytes[i] = decoded.charCodeAt(i);
  return bytes;
}

async function depositoDB() {
  const db = await new Promise((resolve, reject) => {
    const req = indexedDB.open(NOME, 1);
    const timer = setTimeout(() => reject(Error('Archivio occupato')), 1900);
    req.onupgradeneeded = () => req.result.createObjectStore('file');
    req.onsuccess = () => {
      clearTimeout(timer);
      resolve(req.result);
    };
    req.onblocked = req.onerror = () => {
      clearTimeout(timer);
      reject(req.error || Error('Archivio in uso'));
    };
  });
  const use = (operation, write = false) =>
    new Promise((resolve, reject) => {
      const tx = db.transaction('file', write ? 'readwrite' : 'readonly');
      const op = operation(tx.objectStore('file'));
      tx.oncomplete = () => resolve(op.result);
      tx.onerror = tx.onabort = () => reject(tx.error || Error('Archivio locale'));
    });
  return {
    type: 'IndexedDB',
    async open(hash) {
      const value = await use((s) => s.get(hash));
      return value ? new Uint8Array(value) : null;
    },
    put: (hash, bytes) => use((s) => s.put(bytes.slice().buffer, hash), true),
    drop: (hash) => use((s) => s.delete(hash), true),
    keys: () => use((s) => s.getAllKeys()),
    close: () => db.close(),
  };
}
async function depositoCache() {
  const cache = await caches.open(NOME);
  return {
    type: 'Cache Storage',
    async open(hash) {
      const r = await cache.match(resourceKey(hash));
      return r?.ok ? new Uint8Array(await r.arrayBuffer()) : null;
    },
    put: (hash, bytes) => cache.put(resourceKey(hash), new Response(bytes)),
    drop: (hash) => cache.delete(resourceKey(hash)),
    async keys() {
      return (await cache.keys())
        .map((r) => r.url.split('/').at(-1).split('.')[0])
        .filter((s) => /^[a-f0-9]{64}$/.test(s));
    },
    close() {},
  };
}
export async function deposito() {
  if (!globalThis.crypto?.subtle) return null;
  // Su WebKit in modalità effimera CacheStorage accetta tutte le scritture
  // ma può esporre un nuovo archivio vuoto alla navigazione successiva.
  // IndexedDB mantiene le transazioni nello stesso profilo.
  const webkit =
    /^Apple/.test(globalThis.navigator?.vendor || '') ||
    globalThis.CSS?.supports?.('-webkit-touch-callout', 'none');
  if (webkit) {
    try {
      const db = await depositoDB();
      // Riutilizza al primo aggiornamento i blocchi validi già sul disco.
      try {
        if (await caches.has(NOME)) {
          const old = await depositoCache();
          return {
            ...db,
            async open(hash) {
              const saved = await db.open(hash);
              if (saved) return saved;
              const previous = await old.open(hash);
              if (previous && (await sha(previous)) === hash) {
                try {
                  await db.put(hash, previous);
                  await old.drop(hash);
                } catch {}
                return previous;
              }
              return null;
            },
            async keys() {
              return [...new Set([...(await db.keys()), ...(await old.keys())])];
            },
            async drop(hash) {
              await db.drop(hash);
              await old.drop(hash);
            },
          };
        }
      } catch {}
      return db;
    } catch {}
  }
  try {
    return await depositoCache();
  } catch {
    if (!webkit)
      try {
        return await depositoDB();
      } catch {}
    return null;
  }
}

export async function spazio() {
  try {
    const { usage, quota } = await navigator.storage.estimate();
    if (Number.isFinite(usage) && Number.isFinite(quota)) return Math.max(0, quota - usage);
  } catch {}
  return Infinity;
}

async function parallelo(list, limit, fn, abort) {
  let next = 0,
    stop = false;
  async function worker() {
    while (next < list.length && !stop) {
      try {
        await fn(list[next++]);
      } catch (e) {
        stop = true;
        abort?.();
        throw e;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(list.length, limit) }, worker));
}

// Una coda per l'avvio. Una risposta troncata o con impronta errata viene
// ritentata da sola. Il timeout si azzera ad ogni pacchetto ricevuto.
export async function scarica({
  files,
  block,
  embedded,
  stats,
  update,
  request = fetch,
  cache,
  free,
  limit = 5,
  conserva,
}) {
  const jobs = new Map(),
    buffers = new Map(),
    missing = [];
  let lastCheck = 0;
  for (const f of files) {
    if (
      !Number.isSafeInteger(f.size) ||
      f.size < 1 ||
      f.size > 512 * MB ||
      f.parts?.length !== Math.ceil(f.size / block) ||
      buffers.has(f.name)
    )
      throw Error('Manifesto non valido');
    const out = new Uint8Array(f.size);
    buffers.set(f.name, out);
    f.parts.forEach((hash, i) => {
      const offset = i * block,
        size = Math.min(block, f.size - offset);
      if (!/^[a-f0-9]{64}$/.test(hash)) throw Error('Blocco privo di impronta');
      const job = jobs.get(hash) || { hash, size, targets: [], url: resourceKey(hash) };
      if (job.size !== size) throw Error('Dimensioni incoerenti');
      job.targets.push({ out, offset, url: f.url, file: f.name });
      jobs.set(hash, job);
    });
  }
  Object.assign(stats, {
    files: jobs.size,
    total: 0,
    cache: 0,
    downloaded: 0,
    network: 0,
    hits: 0,
    saved: 0,
    ready: false,
    late: 0,
    verified: 0,
    errors: 0,
    reduced: !cache && !embedded,
    offline: !!embedded,
    source: embedded ? 'HTML autonomo' : cache?.type || 'Memoria temporanea',
  });
  for (const job of jobs.values()) stats.total += job.size;
  function set(job, b) {
    for (const { out, offset } of job.targets) out.set(b, offset);
    stats.verified++;
  }
  async function validate(job, b) {
    if (b?.length !== job.size) return false;
    const sign = await sha(b);
    return !sign || sign === job.hash;
  }
  await update(2, 0);
  if (embedded) {
    // Il file unico non dipende dallo spazio destinato al sito web.
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const b = daBase64(embedded[i]);
      embedded[i] = null;
      if (b.length !== f.size) throw Error('Archivio incompleto');
      buffers.get(f.name).set(b);
    }
  }
  let inspected = 0;
  await parallelo([...jobs.values()], 6, async (job) => {
    let bytes;
    if (embedded) {
      const { out, offset } = job.targets[0];
      bytes = out.subarray(offset, offset + job.size);
    } else if (cache) {
      try {
        bytes = await cache.open(job.hash);
      } catch {
        stats.reduced = true;
      }
    }
    if (bytes && (await validate(job, bytes))) {
      stats.hits++;
      stats.cache += job.size;
      set(job, bytes);
    } else {
      if (embedded) throw Error('Archivio autonomo danneggiato. Scarica una nuova copia.');
      if (bytes) await cache.drop(job.hash).catch(() => {});
      missing.push(job);
    }
    inspected += job.size;
    if (clock() - lastCheck > 36 || inspected === stats.total) {
      lastCheck = clock();
      update(2, inspected / stats.total);
    }
  });
  stats.required = stats.total - stats.cache;
  if (free != null && stats.required > 0 && free < stats.required * 1.2 + 4 * MB) stats.reduced = true;
  const networkStart = clock();
  await update(3, 0);
  let selected = missing;
  // Su un server statico generico si leggono i file sorgente solo se manca
  // almeno un blocco. Nessun URL specifico dell'applicazione è richiesto.
  if (!embedded && files.some((f) => f.url)) {
    selected = [];
    const need = new Set(missing.map((j) => j.hash));
    for (const f of files) {
      const pending = f.parts.filter((h) => need.has(h)).map((h) => jobs.get(h));
      if (pending.length) selected.push({ url: f.url, size: f.size, parts: f.parts, pending });
    }
    stats.required = selected.reduce((s, j) => s + j.size, 0);
  }
  async function save(job, bytes) {
    set(job, bytes);
    if (cache && !stats.reduced) {
      try {
        await cache.put(job.hash, bytes);
        stats.saved += bytes.length;
      } catch {
        stats.reduced = true;
      }
    }
  }
  const active = new Set();
  let stopped = false;
  function abort() {
    stopped = true;
    for (const c of active) c.abort();
  }
  const refresh = () => {
    stats.elapsed = Math.max(0.001, (clock() - networkStart) * 0.001);
    update(3, stats.required ? stats.downloaded / stats.required : 1);
  };
  async function transfer(job) {
    let seen = 0;
    for (let attempt = 0; attempt < 3 && !stopped; attempt++) {
      const ctrl = new AbortController();
      active.add(ctrl);
      let timeout;
      const touch = () => {
        clearTimeout(timeout);
        timeout = setTimeout(() => ctrl.abort(), 35000);
      };
      try {
        touch();
        const res = await request(job.url, {
          method: 'GET',
          cache: attempt ? 'reload' : cache && !stats.reduced ? 'no-store' : 'default',
          signal: ctrl.signal,
        });
        if (!res.ok || !res.body) throw Error('HTTP ' + res.status);
        const b = new Uint8Array(job.size);
        const reader = res.body.getReader();
        let pos = 0;
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          touch();
          if (pos + value.length > b.length) throw Error('Blocco eccessivo');
          b.set(value, pos);
          pos += value.length;
          stats.network += value.length;
          stats.downloaded += Math.max(0, pos - seen);
          seen = Math.max(pos, seen);
          if (clock() - lastCheck > 70) {
            lastCheck = clock();
            refresh();
          }
        }
        if (pos !== job.size) throw Error('Dati incompleti');
        if (job.parts) {
          const chunks = job.pending.map((j) =>
            b.subarray(job.parts.indexOf(j.hash) * block, job.parts.indexOf(j.hash) * block + j.size),
          );
          for (let i = 0; i < chunks.length; i++)
            if (!(await validate(job.pending[i], chunks[i]))) throw Error('Dati modificati');
          for (let i = 0; i < chunks.length; i++) await save(job.pending[i], chunks[i]);
        } else {
          if (!(await validate(job, b))) throw Error('Impronta errata');
          await save(job, b);
        }
        refresh();
        return;
      } catch (cause) {
        ctrl.abort();
        stats.errors++;
        if (attempt === 2)
          throw new Error('Download di Luco interrotto. Riprova per recuperare i blocchi mancanti.', {
            cause,
          });
        if (!stopped) await new Promise((resolve) => setTimeout(resolve, 120 * (attempt + 1)));
      } finally {
        clearTimeout(timeout);
        active.delete(ctrl);
      }
    }
  }
  try {
    await parallelo(selected, Math.max(1, Math.min(8, limit)), transfer, abort);
    if (stats.verified !== jobs.size) throw Error('Risorse incomplete');
    stats.stored = embedded ? 0 : stats.cache + stats.saved;
    if (cache && !stats.reduced) {
      try {
        for (const k of await cache.keys()) if (!jobs.has(k) && !conserva?.has(k)) await cache.drop(k);
      } catch {}
    }
    refresh();
    return buffers;
  } finally {
    cache?.close();
  }
}
