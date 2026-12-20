import { paese } from './decodifica.js';

export async function preparaGeometria(input, stats, source) {
  if (typeof Worker === 'function' && source) {
    const url = URL.createObjectURL(new Blob([source], { type: 'application/javascript' }));
    let worker;
    try {
      worker = new Worker(url, { name: 'Luco · geometria' });
      const out = await new Promise((resolve, reject) => {
        let timer;
        const wait = (ms) => {
          clearTimeout(timer);
          timer = setTimeout(() => reject(Error('Decoder non raggiungibile')), ms);
        };
        wait(3500);
        worker.onmessage = ({ data }) => {
          if (data.open) {
            // I dati restano al mittente fino al segnale di disponibilità.
            wait(45000);
            worker.postMessage(input, [
              input.mappa.buffer,
              input.settori.buffer,
              input.livelli.buffer,
              ...(input.atlante ? [input.atlante.buffer] : []),
            ]);
            return;
          }
          clearTimeout(timer);
          if (data.error) reject(new Error(data.error));
          else resolve(data);
        };
        worker.onerror = (e) => {
          e.preventDefault();
          clearTimeout(timer);
          reject(new Error(e.message || 'Worker non disponibile'));
        };
      });
      stats.worker = true;
      return out;
    } catch (e) {
      if (!input.mappa.byteLength) throw e;
    } finally {
      worker?.terminate();
      URL.revokeObjectURL(url);
    }
  }
  stats.worker = false;
  return paese(input);
}
