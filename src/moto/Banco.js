import * as T from 'three';
import { Corpo } from './Corpo.js';
import { Posa, smooth } from './Archivio.js';
import { riposo } from './Costume.js';

const { sin, cos, atan2, max, min, sqrt } = Math;
const target = new T.Vector3(),
  gomito = new T.Vector3();
const profili = [
  {
    face: 0,
    hair: 2,
    beard: 1,
    outfit: 0,
    chignon: true,
    occhiali: true,
    skin: 0xe3ab87,
    hairColor: 0x897664,
    cloth: 0xe1cea5,
    apron: 0x38664e,
    girovita: 1.033,
  },
  {
    face: 1,
    hair: 0,
    beard: 2,
    outfit: 7,
    skin: 0xc78b68,
    hairColor: 0x392920,
    cloth: 0x393e41,
    apron: 0x8d3724,
    girovita: 1.102,
  },
  {
    face: 2,
    hair: 1,
    beard: 1,
    outfit: 6,
    baffi: true,
    occhiali: true,
    skin: 0xe1a787,
    hairColor: 0xd2c6ae,
    cloth: 0x78775f,
    apron: 0x345269,
    girovita: 1.013,
  },
];
export function bottegaio(parent, spec, i) {
  const cfg = profili[i];
  const actor = new Corpo(
    { ...cfg, civile: true, vest: cfg.apron, name: spec.clerk, accent: 0xf2dfbd },
    0.24 + i * 0.263,
  ).preparaLod();
  const body = actor.mesh;
  parent.add(body);
  body.position.z = -0.118;
  const posa = new Posa();
  for (let n = 0; n < 18; n++) posa.v[n].copy(riposo[n]);
  posa.root.y = 0.911;
  posa.v[1].set(0, 0.489, 0.016);
  posa.v[2].set(0, 0.705, 0.042);
  posa.v[3].set(0, 0.711, 0.251);
  const destro = new T.Quaternion().setFromEuler(
    new T.Euler(-1.274, i === 2 ? 0.121 : 0.397, i === 1 ? 0.163 : 0.413, 'YXZ'),
  );
  const riposoSinistra = new T.Quaternion().setFromEuler(
    new T.Euler(-1.338, i === 0 ? -0.133 : -0.361, i === 2 ? -0.139 : -0.476, 'YXZ'),
  );
  const alzata = new T.Quaternion().setFromEuler(new T.Euler(-0.19, 1.52, Math.PI, 'ZXY'));
  const wrists = [destro, riposoSinistra.clone()];
  const espressione = {
    wrists,
    hold: 0.96,
    fingers: [0.366, 0.231],
    reach: 0.82,
    emotion: 'attesa',
    look: 0,
    nod: 0,
    tilt: 0,
    gazeX: 0,
    gazeY: 0,
  };

  let last = -10,
    previous = -1;
  function presenza(t, dt, s, a, dist, engine) {
    const cielo = engine?.scene?.userData.atmosfera;
    const accesa = (1 - (cielo?.blackout || 0)) * smooth(((cielo?.night || 0) - 0.09) / 0.452);
    actor.banco.value = accesa * 0.533;
    if (a.base.material.userData.lampada) a.base.material.userData.lampada.value = accesa;
    const metri = sqrt(dist);
    const lod = actor.dettaglio(metri, engine?.cam, engine?.renderer?.domElement.height);
    if (last <= t && lod === previous && t - last < [0, 1 / 28, 1 / 15, 1 / 9, 1 / 6][lod]) return;
    previous = lod;
    const step = last > 0 && last < t ? min(0.14, t - last) : dt;
    last = t;
    const dx = s.x - a.x,
      dz = s.z - a.z;
    const lato = atan2(dx * a.m - dz * a.n, dx * a.n + dz * a.m);
    const verso = max(-0.84, min(0.84, lato)) * (1 - smooth((metri - 4) / 7));
    const saluto = smooth(a.wave / 0.28) * smooth((1.38 - a.wave) / 0.216);
    const r = t * 2.44 + i * 2.1,
      respiro = 0.0071 * sin(r);
    posa.v[1].y = 0.489 + respiro;
    posa.v[2].y = 0.705 + respiro;
    posa.v[3].y = 0.711 + respiro;
    for (let k = 0; k < 2; k++) {
      const h = k ? 1 : -1,
        b = k ? saluto : 0;
      posa.v[4 + k].y = 0.499 + respiro;
      target.set(
        h * (0.177 + i * 0.021 + 0.021 * cos(r + h) + b * (0.146 + 0.103 * sin(t * 10))),
        0.116 + (h === 1 ? i : 2 - i) * 0.013 + 0.012 * cos(t * 2.09 + h) + b * 0.511,
        0.353 + 0.012 * i + 0.021 * sin(r + h) - 0.139 * b,
      );
      gomito.set(0.38 * h, -0.208, 0.027);
      posa.arto(k, false, target, gomito);
    }
    wrists[1].copy(riposoSinistra).slerp(alzata, saluto);
    espressione.simple = lod;
    espressione.nod = 0.027 * cos(t * 3.72) + 0.079 * saluto * sin(t * 5.47);
    espressione.tilt = 0.032 * sin(t * 1.22 + i);
    espressione.look = verso + 0.025 * sin(t * 1.21);
    espressione.gazeX = verso * 0.723;
    espressione.gazeY = max(-0.7, min(0.32, ((s.y || a.y) - a.y + (s.eye || 1.64) - 1.65) / max(1, metri)));
    espressione.emotion =
      a.wave > 0 ? 'saluto' : metri < 4 ? ['sorriso', 'benevolenza', 'ironia'][i] : 'attesa';
    espressione.line = a.wave > 0 ? spec.quote : '';
    espressione.speech = 1 - a.wave / 1.35;
    espressione.fingers[1] = 0.263 - 0.219 * saluto;
    actor.pose(posa, step, t, espressione);
  }
  return { body, presenza, actor };
}
