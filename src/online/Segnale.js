// Il mittente invia una sola traccia mono. L'ID è riscritto dal server.
export const VOCE = 86,
  HEADER = 8,
  MONO = 16000,
  CAMPIONI = 640;
export const VALIDO = HEADER + 3 + CAMPIONI / 2;
export function nuovoFrame(seq, opus, payload) {
  const frame = new Uint8Array(HEADER + payload);
  frame[0] = VOCE;
  frame[1] = opus ? 1 : 0;
  frame[6] = seq & 255;
  frame[7] = seq >>> 8;
  return frame;
}
export function valido(frame) {
  return (
    frame[0] === VOCE &&
    (frame[1] === 0
      ? frame.byteLength === VALIDO && frame[HEADER + 2] <= 88
      : frame[1] === 1 && frame.byteLength > HEADER && frame.byteLength <= HEADER + 384)
  );
}
// Ripiego per browser privi di Opus nativo via WebCodecs. IMA ADPCM a
// pacchetti indipendenti, così una perdita non corrompe l'audio successivo.
const steps = [
  7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88,
  97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658,
  724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660,
  4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818,
  18500, 20350, 22385, 24623, 27086, 29794, 32767,
];
const changes = [-1, -1, -1, -1, 2, 4, 6, 8];
const clip = (x) => Math.max(-32768, Math.min(32767, x | 0));
const next = (i, n) => Math.min(88, Math.max(0, i + changes[n & 7]));
function delta(s, n) {
  const d = (s >> 3) + (n & 4 ? s : 0) + (n & 2 ? s >> 1 : 0) + (n & 1 ? s >> 2 : 0);
  return n & 8 ? -d : d;
}
export function comprimi(block, seq) {
  if (block.length !== CAMPIONI) throw Error('Durata voce inattesa');
  const frame = nuovoFrame(seq, false, VALIDO - HEADER);
  let i = 42,
    sample = clip(block[0] * 32768);
  frame[HEADER] = sample & 255;
  frame[HEADER + 1] = sample >> 8;
  frame[HEADER + 2] = i;
  for (let j = 0; j < CAMPIONI; j++) {
    const step = steps[i],
      d = clip(block[j] * 32768) - sample;
    const n = (d < 0 ? 8 : 0) | Math.min(7, Math.floor((Math.abs(d) * 4) / step));
    sample = clip(sample + delta(step, n));
    i = next(i, n);
    frame[HEADER + 3 + (j >> 1)] |= n << ((j & 1) * 4);
  }
  return frame;
}
export function espandi(frame) {
  const block = new Float32Array(CAMPIONI);
  let i = frame[HEADER + 2],
    sample = ((frame[HEADER] | (frame[HEADER + 1] << 8)) << 16) >> 16;
  for (let j = 0; j < CAMPIONI; j++) {
    const n = (frame[HEADER + 3 + (j >> 1)] >> ((j & 1) * 4)) & 15;
    sample = clip(sample + delta(steps[i], n));
    i = next(i, n);
    block[j] = sample / 32768;
  }
  return block;
}
