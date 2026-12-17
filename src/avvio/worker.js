import { paese } from './decodifica.js';

self.onmessage = async ({ data }) => {
  try {
    const result = await paese(data);
    const transfer = [result.glb, result.map.buffer, result.nav.buffer];
    for (const row of result.livelli.values()) {
      transfer.push(row.labels.buffer);
      for (const level of row.lods) transfer.push(level.counts.buffer, level.indices.buffer);
    }
    self.postMessage(result, transfer);
  } catch (e) {
    self.postMessage({ error: String(e.message || e) });
  }
};
self.postMessage({ open: true });
