import { paese } from './decodifica.js';

self.onmessage = async ({ data }) => {
  try {
    const result = await paese(data);
    self.postMessage(result, [result.glb, result.map.buffer, result.nav.buffer]);
  } catch (e) {
    self.postMessage({ error: String(e.message || e) });
  }
};
self.postMessage({ open: true });
