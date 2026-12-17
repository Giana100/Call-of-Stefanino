// Eseguito in un worker dedicato o in un modulo locale se i worker sono disattivati.
// BASIS è la libreria Apache 2 distribuita con la versione locale di Three.
let encoder;
async function prepara(wasmBinary) {
  encoder = await BASIS({ wasmBinary });
  encoder.initializeBasis();
}
function decodifica(bytes, config) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (dv.getUint32(0) !== 0x50425231) throw Error('Superficie non valida');
  const data = { color: [bytes[4], bytes[5], bytes[6]], planes: [] };
  let offset = 20;
  for (let channel = 0; channel < 3; channel++) {
    const length = dv.getUint32(8 + 4 * channel, true);
    const input = new encoder.KTX2File(bytes.subarray(offset, offset + length));
    offset += length;
    try {
      if (
        !input.isValid() ||
        !input.isETC1S() ||
        input.getFaces() !== 1 ||
        Boolean(input.getHasAlpha()) !== Boolean(channel) ||
        !input.startTranscoding()
      )
        throw Error('Flusso Basis non leggibile');
      const code = channel ? config.mask : config.base;
      const mips = [];
      for (let i = 0; i < input.getLevels(); i++) {
        const { origWidth: width, origHeight: height } = input.getImageLevelInfo(i, 0, 0);
        if (width > config.limit || height > config.limit) continue;
        const buffer = new Uint8Array(input.getImageTranscodedSizeInBytes(i, 0, 0, code));
        if (!input.transcodeImage(buffer, i, 0, 0, code, 0, -1, -1)) throw Error('Mip non disponibile');
        mips.push({ data: buffer, width, height });
      }
      if (!mips.length || mips.at(-1).width !== 1) throw Error('Catena dei mip non valida');
      data.planes.push(mips);
    } finally {
      input.close();
      input.delete();
    }
  }
  if (offset !== bytes.byteLength) throw Error('Dati di superficie fuori indice');
  return data;
}
