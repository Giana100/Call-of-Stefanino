import * as T from 'three';
import { stampa } from '../render/stampa.js';
import { bottegaio } from '../moto/Banco.js';
import { soloFisica } from './Scena.js';
import { Model, group, place, lit, steel, V, distance2 } from './Scena.js';
import { SHOPS } from './ShopManager.js';
import { placeNear } from './InteractionManager.js';
import access from './accessi.json' with { type: 'json' };

const { PI, cos, sin, atan2, hypot, min, max } = Math;
const cap = [PI / 2, 0, 0];
const tar = 0x202828,
  cream = 0xffedcb,
  brass = 0xd2a257,
  wood = 0x7f5137;
export function signboard(text, ink, bg, width, height, small = '') {
  if (typeof document === 'undefined') return new T.Group();
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = Math.ceil((height / width) * 768);
  const w = canvas.width,
    h = canvas.height;
  const a = canvas.getContext('2d');
  a.fillStyle = bg;
  a.fillRect(0, 0, w, h);
  a.lineWidth = 4;
  a.strokeStyle = ink;
  a.strokeRect(9, 9, w - 18, h - 18);
  a.fillStyle = ink;
  a.textAlign = 'center';
  a.textBaseline = 'middle';
  a.font = '800 ' + Math.round(h * (small ? 0.63 : 0.83)) + 'px barlow-condensed, sans-serif';
  a.fillText(text, w / 2, h * (small ? 0.37 : 0.47), w - 74);
  if (small) {
    a.font = '500 ' + Math.round(h * 0.163) + 'px ibm-plex-mono,monospace';
    a.fillText(small, w / 2, h * 0.788, w - 57);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new T.MeshBasicMaterial({ map: tex, toneMapped: false });
  return new T.Mesh(new T.PlaneGeometry(width, height), mat);
}
function legnoBanco() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.642, metalness: 0.036 });
  m.name = 'Legno e tela · banco';
  m.userData.lampada = { value: 0 };
  m.onBeforeCompile = (s) => {
    s.uniforms.banco13 = m.userData.lampada;
    s.vertexShader =
      'varying vec3 bottega13;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nbottega13=position;');
    s.fragmentShader =
      'varying vec3 bottega13;uniform float banco13;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    vec3 bancoP=bottega13;
    float piano13=1.-smoothstep(.912,.952,bancoP.y);
    float legno13=(1.-smoothstep(.0,.006,abs(bancoP.y-.9505)))+piano13;
    float legnoX=bancoP.z+.03*sin(bancoP.x*3.4)+.011*sin(12.7*bancoP.x+.41*bancoP.z);
    float vena=sin(legnoX*252.+3.1*sin(legnoX*124.+1.51*bancoP.x)+sin(bancoP.z*41.+13.*bancoP.x));
    float fibra=fract(sin(dot(floor(bancoP*411.),vec3(71.06,19.378,36.871)))*4617.214);
    diffuseColor.rgb*=1.+.117*legno13*vena+.123*(fibra-.5)*(1.-smoothstep(.003,.009,length(fwidth(bancoP))));
    if(bancoP.y>.943&&bancoP.y<.956){
       float ombra=1.-smoothstep(.026,.188,abs(abs(bancoP.x)-.612));
       diffuseColor.rgb*=1.-.28*ombra*(1.-smoothstep(.184,.361,abs(bancoP.z-.453)));
    }
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float zonaLampada=smoothstep(.69,.92,bancoP.y)*(1.-smoothstep(1.86,2.22,bancoP.y));
      outgoingLight+=diffuseColor.rgb*vec3(.57,.392,.219)*zonaLampada*banco13;
      #include <opaque_fragment>
    `,
        );
  };
  m.customProgramCacheKey = () => 'luco13.banco';
  return m;
}

function counter(store, i) {
  const m = new Model(),
    accent = store.color;
  const base = [0x234b3f, 0x81342a, 0x315061][i];
  m.box([0, 0.38, 0.36], [1.935, 1.006, 0.619], wood);
  for (let j = 0; j < 14; j++)
    m.box([(j - 6.5) * 0.135, 0.425, 0.674], [0.13, 0.917, 0.039], j % 3 ? base : tar);
  m.box([0, 0.838, 0.36], [1.991, 0.059, 0.681], brass);
  m.box([0, 0.904, 0.36], [2.107, 0.093, 0.712], 0xb69a6d);
  for (const sign of [-1, 1]) {
    m.box([sign * 0.935, 1.091, 0.257], [0.063, 2.345, 0.063], tar);
    m.box([sign * 0.93, 0.772, 0.704], [0.064, 1.1, 0.054], 0x765236);
    m.pipe([sign * 0.934, 1.461, 0.261], [sign * 0.935, 2.12, 0.858], 0.02, brass);
    m.drum([sign * 0.932, 1.864, 0.295], 0.082, 0.157, cream);
    m.drum([sign * 0.932, 1.998, 0.295], 0.096, 0.124, brass, null, 10, 0.039);
    m.drum([sign * 0.932, 1.758, 0.295], 0.089, 0.056, tar);
  }
  m.box([0, 2.228, 0.175], [2.197, 0.092, 1.525], base);
  for (let j = 0; j < 15; j++) {
    m.box([(j - 7) * 0.148, 2.317, 0.305], [0.146, 0.057, 1.515], j % 2 ? base : cream, [0.12, 0, 0]);
    m.box([(j - 7) * 0.148, 2.147, 1.053], [0.149, 0.166, 0.055], j % 2 ? base : cream);
  }
  m.box([0, 2.479, 0.989], [1.797, 0.465, 0.108], tar);
  m.box([0, 0.431, 0.72], [1.59, 0.414, 0.036], accent);
  if (i === 0) {
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const x = s * (0.457 + j * 0.105);
        m.oval(
          [x, 1.024, 0.46],
          [0.102, 0.117, 0.253],
          j % 2 ? 0xc4792a : 0xecaa57,
          [0.09, 0.071 * sin(j), 0],
          14,
        );
        for (let h = -1; h <= 1; h++)
          m.oval(
            [x, 1.079 - h * 0.004 - 0.003 * Math.abs(h), 0.46 + h * 0.053],
            [0.059, 0.014, 0.021],
            0xf5cc8f,
            [0.08, 0.581, 0.029],
            8,
          );
      }
      m.box([s * 0.65, 0.991, 0.596], [0.526, 0.074, 0.049], wood);
    }
  } else if (i === 1) {
    for (let j = 0; j < 6; j++) {
      const x = j < 3 ? -0.825 + j * 0.133 : 0.438 + (j - 3) * 0.13;
      m.drum([x, 1.086, 0.448], 0.052, 0.268, 0x203327, null, 16);
      m.drum([x, 1.351, 0.448], 0.026, 0.071, j % 3 ? 0xd2a159 : 0x913f2d, null, 16);
      m.drum([x, 1.246, 0.448], 0.053, 0.064, 0x224337, null, 8, 0.025);
      m.drum([x, 1.328, 0.448], 0.025, 0.105, 0x224337);
      m.drum([x, 1.389, 0.448], 0.027, 0.018, brass);
      m.drum([x, 1.084, 0.448], 0.054, 0.124, j % 3 ? cream : 0xc1302d);
    }
  } else {
    for (let j = 0; j < 6; j++)
      for (const side of [-1, 1]) {
        const col = [cream, 0x9cbeca, 0xec9376, 0xbbb999, cream, 0x83a9bf][j];
        m.box([side * 0.6, 0.981 + j * 0.026, 0.411], [0.39, 0.024, 0.412], col, [0, sin(j) * 0.073, 0]);
        m.box([side * 0.6, 0.978 + j * 0.026, 0.611], [0.362, 0.014, 0.003], cream, [0, sin(j) * 0.073, 0]);
      }
    m.pipe([0.93, 2.345, -0.051], [0.93, 3.38, -0.051], 0.016, tar);
    for (let j = 0; j < 3; j++)
      m.box([0.93, 3.31 - 0.117 * j, -0.051], [0.51 - j * 0.1, 0.013, 0.023], 0x9ea5a3);
  }
  return m;
}
export class Botteghe {
  constructor(c) {
    this.c = c;
    this.stores = [];
    const root = (this.root = group(c.root, 'Botteghe del paese'));
    access.negozi.forEach(([x, z, n, m], i) => {
      const spec = SHOPS[i],
        h = c.level.alt(x, z);
      const face = new T.Ray(V(x, h + 0.56, z), V(0, -1, 0));
      const y = c.level.hit(face, 0.9)?.point.y ?? h;
      const node = group(root, spec.name);
      node.position.set(x, y, z);
      node.rotation.y = atan2(n, m);
      const base = counter(spec, i).mesh(node, soloFisica() ? undefined : legnoBanco(), true);
      const etichette = soloFisica() ? null : stampa(node, i);
      const personaggio = soloFisica() ? {} : bottegaio(node, spec, i);
      place(node, signboard(spec.name.toUpperCase(), spec.color, '#142022', 1.74, 0.426), 0, 2.478, 1.046);
      place(
        node,
        signboard(
          ['PROVVISTE', 'GASTRONOMIA', 'RADIO LUCO'][i],
          '#142022',
          spec.color,
          1.51,
          0.357,
          'S T E F A N I N I',
        ),
        0,
        0.43,
        0.742,
      );
      const lights = new Model();
      for (let j = 0; j < 8; j++)
        lights.oval([j * 0.263 - 0.919, 2.024, 1.05], [0.046, 0.075, 0.046], 0xffe296);
      lights.mesh(node, lit);
      const store = c.interactions.add({
        id: spec.id,
        name: spec.name,
        x,
        z,
        y,
        n,
        m,
        w: 2.05,
        d: 1.54,
        h: 1.61,
        solid: true,
        get label() {
          return c.run?.night
            ? 'Cassa automatica · ' + spec.name
            : 'Parla con ' + spec.clerk + ' · ' + spec.name;
        },
        reach: 3.28,
        aim: 1.34,
        kind: 'store',
        spec,
        base,
        etichette,
        ...personaggio,
        node,
        use: () => {
          store.wave = 1.35;
          c.run.discover(spec.name);
          c.gui.buyAt(spec.id);
        },
      });
      this.stores.push(store);
    });
  }
  tick(dt, s) {
    const t = this.c.run.time;
    for (const a of this.stores) {
      const dist = distance2(s, a);
      a.node.visible = dist < (this.c.low ? 57 : 104) ** 2 && !s.indoor && s.layer >= 0;
      if (!a.node.visible) continue;
      if (!a.body) continue;
      if (a.etichette) a.etichette.visible = dist < 32 * 32;
      a.body.visible = !this.c.run.night && dist < (this.c.low ? 43 : 90) ** 2;
      if (!a.body.visible) continue;
      a.wave = max(0, (a.wave || 0) - dt);
      a.presenza(t, dt, s, a, dist, this.c.engine);
    }
  }
}
