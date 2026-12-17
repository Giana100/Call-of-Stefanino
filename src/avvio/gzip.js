// Nel Worker di un documento file: WebKit può negare la lettura dei Blob
// locali. Alimentiamo il decoder con viste dei dati già verificati, senza
// creare un URL intermedio o una copia completa dell'archivio.
export function espandi(input) {
  const bytes = ArrayBuffer.isView(input)
    ? new Uint8Array(input.buffer, input.byteOffset, input.byteLength)
    : new Uint8Array(input);
  let pos = 0;
  const source = new ReadableStream({
    pull(controller) {
      const end = Math.min(pos + 256 * 1024, bytes.length);
      if (end > pos) controller.enqueue(bytes.subarray(pos, end));
      pos = end;
      if (pos === bytes.length) controller.close();
    },
  });
  return new Response(source.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
