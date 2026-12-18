// IMA mono in blocchi indipendenti. L'audio ha lo stesso attacco su Safari,
// Chromium, nel file HTML offline e senza codec di sistema disponibili.
const passo = [
  7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88,
  97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658,
  724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660,
  4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818,
  18500, 20350, 22385, 24623, 27086, 29794, 32767,
];
const salto = [-1, -1, -1, -1, 2, 4, 6, 8];
function decodifica(v, n, off, block, out) {
  let index = 0;
  for (let b = off; index < n; b += block) {
    let sample = v.getInt16(b, true),
      j = v.getUint8(b + 2);
    if (j > 88) throw Error('Campione IMA non valido');
    out[index++] = sample / 32768;
    for (let i = b + 4; i < b + block && index < n; i++) {
      let code = v.getUint8(i);
      for (let k = 0; k < 2 && index < n; ++k, code >>= 4) {
        const s = passo[j],
          diff = ((2 * (code & 7) + 1) * s) >> 3;
        sample = Math.min(32767, Math.max(-32768, sample + (code & 8 ? -diff : diff)));
        j = Math.min(88, Math.max(0, j + salto[code & 7]));
        out[index++] = sample / 32768;
      }
    }
  }
}
export class Campioni {
  constructor() {
    this.voci = new Map();
    this.numero = 0;
  }
  async prepara(
    input,
    crea = (length, sampleRate) => new AudioBuffer({ length, numberOfChannels: 1, sampleRate }),
  ) {
    if (!input || this.numero) return;
    const data =
      input instanceof ArrayBuffer
        ? new DataView(input)
        : new DataView(input.buffer, input.byteOffset, input.byteLength);
    if (data.getUint32(0) !== 0x494d4131) throw Error('Formato audio sconosciuto');
    const len = data.getUint32(4, true),
      [hz, block, gruppi] = JSON.parse(
        new TextDecoder().decode(new Uint8Array(data.buffer, data.byteOffset + 8, len)),
      );
    const next = new Map();
    let t = performance.now(),
      n = 0;
    for (const [name, lista] of Object.entries(gruppi)) {
      const clips = lista.map(([offset, size]) => {
        const audio = crea(size, hz);
        decodifica(data, size, 8 + len + offset, block, audio.getChannelData(0));
        return audio;
      });
      next.set(name, { clips, coda: [], ultimo: -1 });
      n += clips.length;
      if (performance.now() - t > 6) {
        await new Promise((ok) => setTimeout(ok, 0));
        t = performance.now();
      }
    }
    this.voci = next;
    this.numero = n;
  }
  // Tutti i take suonano prima della ripetizione. L'ultimo passo di una
  // serie non può coincidere con il primo della successiva.
  prendi(nome) {
    const gruppo = this.voci.get(nome);
    if (!gruppo) return;
    const { clips, coda } = gruppo;
    if (!coda.length) {
      for (let i = 0; i < clips.length; i++) coda.push(i);
      for (let i = coda.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [coda[i], coda[j]] = [coda[j], coda[i]];
      }
      const n = coda.length - 1;
      if (coda[n] === gruppo.ultimo) [coda[0], coda[n]] = [coda[n], coda[0]];
    }
    gruppo.ultimo = coda.pop();
    return clips[gruppo.ultimo];
  }
}
export const fondi = [
  'road',
  'gravel',
  'dirt',
  'grass',
  'wood',
  'metal',
  'tile',
  'stone',
  'water',
  'mud',
  'glass',
];
const appoggi = {
  Metallo: 'metal',
  Ferro: 'metal',
  Rete: 'metal',
  Arredo: 'wood',
  Legno: 'wood',
  Pietra: 'stone',
  Pietre: 'stone',
  Siepe: 'grass',
  Muratura: 'stone',
  Intonaco: 'stone',
  Vetro: 'glass',
};
export function pavimento(c, s, material) {
  if (s?.climbing) return 'metal';
  if (s?.indoor) return 'stone';
  const supporto = appoggi[s?.appoggio?.material] ?? s?.appoggio?.material;
  if (s?.layer > 0) return supporto || 'tile';
  if (s?.layer < 0) return c?.under?.sector(s.x, s.z)?.room ? 'stone' : 'water';
  if (supporto) return supporto;
  if (!s || !c) return material;
  const extra = c.notte?.pavimento?.(s);
  if (extra) return extra;
  const meteo = c.manager?.env?.state?.weather;
  if (meteo === 'temporale' || meteo === 'pioggia') {
    if (['grass', 'gravel', 'dirt'].includes(material)) return 'mud';
    if (material === 'road' && Math.sin(s.x * 0.93 + s.z * 0.31) * Math.cos(s.z * 1.12) > 0.72)
      return 'water';
  }
  return material;
}
