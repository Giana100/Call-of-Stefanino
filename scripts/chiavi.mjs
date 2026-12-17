// Solo il bundle browser usa la rappresentazione compatta.
// L'archivio di produzione resta anche l'oracolo per le verifiche del movimento.
import { inflateSync, deflateSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { interpolaChiavi } from '../src/moto/Chiavi.js';
export function riduci(bank) {
  let size = 0,
    original = 0,
    inferred = 0,
    clips = 0;
  const record = {};
  for (const [id, row] of Object.entries(bank)) {
    const encoded = Buffer.from(row[4], 'base64');
    original += encoded.length;
    const initial = inflateSync(encoded);
    const buf = Buffer.from(initial);
    const absent = interpolaChiavi(buf, true);
    const packed = deflateSync(buf, { level: 9 });
    if (packed.length + 2 < encoded.length) {
      const test = inflateSync(packed);
      interpolaChiavi(test);
      if (!test.equals(initial)) throw Error('La compressione ha alterato ' + id);
      record[id] = [...row.slice(0, 4), packed.toString('base64'), 1];
      inferred += absent;
      clips++;
      size += packed.length;
    } else {
      record[id] = row;
      size += encoded.length;
    }
  }
  return { record, original, size, inferred, clips };
}
export const chiavi = {
  name: 'chiavi',
  setup(builder) {
    builder.onLoad({ filter: /[\\/]moto[\\/]banca\.json$/ }, ({ path }) => {
      const { record, original, size, inferred, clips } = riduci(JSON.parse(readFileSync(path)));
      console.log(
        'Luco · ' +
          clips +
          ' clip · ' +
          inferred +
          ' componenti interpolate · ' +
          original +
          ' → ' +
          size +
          ' byte',
      );
      return { contents: JSON.stringify(record), loader: 'json' };
    });
  },
};
