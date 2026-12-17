import { DataTexture, RedFormat, Vector4 } from 'three';
import parcelle from './seminativi.json' with { type: 'json' };

// Un solo byte ogni quattro metri. 0 è prato, 1..32 seminativo
// con orientamento della trama, 255 campo sportivo da tenere rasato.
const mappa = new Uint8Array(500 * 450);
for (let z = 0; z < 450; z++) {
  const row = parcelle[z];
  for (let k = 0; k < row.length; k += 3) mappa.fill(row[k + 2], 500 * z + row[k], 500 * z + row[k + 1]);
}
export function raccolto(x, z) {
  const i = (x + 1000) * 0.25,
    j = (z + 850) * 0.25;
  return i < 0 || j < 0 || i >= 500 || j >= 450 ? 0 : mappa[Math.floor(i) + 500 * Math.floor(j)];
}
export function usoDelSuolo() {
  const t = new DataTexture(mappa, 500, 450, RedFormat);
  t.name = 'Seminativi di Luco';
  t.needsUpdate = true;
  return t;
}
export function stagione() {
  const u = { value: new Vector4(), index: 1 };
  u.set = (n) => {
    const id = Number.isInteger(n) && n >= 0 && n < 4 ? n : 1;
    u.value.set(id === 0 ? 1 : 0, id === 2 ? 1 : 0, id === 3 ? 1 : 0, [0.44, 1, 0.2, 0.09][id]);
    u.index = id;
  };
  u.set(1);
  return u;
}
export const toni = `
 uniform vec4 foglia13;
 vec3 coloreFronde(vec3 tinta,float seme,float caduca) {
   float d=.16+.84*caduca;
   vec3 c=tinta*mix(vec3(1.),vec3(.91,1.24,.88),foglia13.x*d);
   c=mix(c,mix(vec3(1.44,.75,.25),vec3(2.83,.541,.155),seme)*c.g,foglia13.y*d*(.39+.55*seme));
   c=mix(c,c.g*vec3(.57,.485,.321),foglia13.z*d*.88);
   return c;
 }`;
