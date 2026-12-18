import { pubblici } from '../notte/Piante.js';

const nomi = ['Frantoio', 'Officina · Armeria', 'Sartoria', 'Legatoria · Cofanetto', 'Ceramiche'];
// La carta indica l'imbocco. In esplorazione si arriva a qualche passo di
// distanza dalla porta, con la visuale rivolta all'insegna, sul terreno libero.
export const mete = Object.fromEntries(
  [...pubblici]
    .sort((a, b) => a.contrada.zona - b.contrada.zona)
    .map((b) => {
      const p = b.porte.find((d) => d.kind === 'libera');
      const { zona, titolo: name } = b.contrada;
      const arrivo = [p.x + p.n * 4.05, p.z + p.m * 4.05, Math.atan2(-p.n, p.m), 0.043, name];
      return [b.name, { x: p.x, z: p.z, zona, name, mestiere: nomi[zona - 1], arrivo }];
    }),
);
