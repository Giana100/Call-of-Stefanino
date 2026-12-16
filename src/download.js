// Fetch from a standard static host or use versioned pieces on the game server.
// The timeout measures inactivity. Slow but progressing connections can keep going.
const path = 'assets/luco.bin';
const partBytes = 1024 * 1024;
export async function downloadScene(progress, request = fetch) {
  let previous = -1;
  function report(percent) {
    const n = Math.min(100, Math.floor(percent));
    if (n > previous) progress((previous = n));
  }
  report(0);
  const head = new AbortController();
  const timeout = setTimeout(() => head.abort(), 12000);
  let size, version;
  try {
    const meta = await request(path, { method: 'HEAD', signal: head.signal });
    if (meta.ok) {
      version = meta.headers.get('X-Luco-Version');
      size = Number(meta.headers.get('Content-Length'));
    }
  } catch {
    // Some static servers only allow GET.
  } finally {
    clearTimeout(timeout);
  }
  const segmented =
    /^[a-f0-9]{64}$/i.test(version || '') &&
    Number.isSafeInteger(size) &&
    size > 0 &&
    size < 512 * 1024 * 1024;
  const count = segmented ? Math.ceil(size / partBytes) : 1;
  const seen = new Uint32Array(count);
  const pieces = new Array(count);
  let next = 0,
    received = 0,
    stopped = false;
  const active = new Set();
  async function part(index, attempt) {
    const url = segmented ? 'assets/luco-' + version + '-' + index + '.bin' : path;
    const controller = new AbortController();
    active.add(controller);
    let timer;
    function touch() {
      clearTimeout(timer);
      timer = setTimeout(() => controller.abort(), 35000);
    }
    try {
      touch();
      const res = await request(url, {
        method: 'GET',
        signal: controller.signal,
        cache: attempt ? 'reload' : 'default',
      });
      if (!res.ok || !res.body) throw new Error('HTTP ' + res.status);
      const expected = segmented
        ? Math.min(size - index * partBytes, partBytes)
        : res.headers.has('content-encoding')
          ? 0
          : Number(res.headers.get('content-length'));
      const reader = res.body.getReader();
      const buffers = [];
      let bytes = 0;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        touch();
        buffers.push(value);
        bytes += value.length;
        if (bytes > seen[index]) {
          received += bytes - seen[index];
          seen[index] = bytes;
          const total = segmented ? size : expected;
          if (total) report(Math.min(99, (100 * received) / total));
        }
      }
      if (!bytes || (expected && bytes !== expected)) throw new Error('Dati incompleti');
      pieces[index] = buffers;
    } finally {
      clearTimeout(timer);
      active.delete(controller);
    }
  }
  async function worker() {
    while (next < count && !stopped) {
      const index = next++;
      for (let attempt = 0; !stopped; attempt++) {
        try {
          await part(index, attempt);
          break;
        } catch (cause) {
          if (attempt === 2) {
            stopped = true;
            for (const controller of active) controller.abort();
            throw new Error('Download di Luco interrotto. Controlla la connessione e ricarica la pagina.', {
              cause,
            });
          }
        }
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(count, 4) }, worker));
  const result = new Uint8Array(segmented ? size : pieces[0].reduce((n, v) => n + v.length, 0));
  let offset = 0;
  for (const part of pieces) {
    for (const chunk of part) {
      result.set(chunk, offset);
      offset += chunk.length;
    }
  }
  report(100);
  return result;
}
