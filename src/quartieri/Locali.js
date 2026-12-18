import { MeshStandardMaterial, Vector3, Vector4 } from 'three';
import { soloFisica, place } from '../sistemi/Scena.js';
import { smalto } from './Smalto.js';
import { posa } from './Stampi.js';

const { sin, cos, PI, abs, min, max } = Math;
const ferro = 0x353436,
  ruggine = 0x8d4631,
  noce = 0x664334,
  abete = 0xb57d50,
  avorio = 0xe2d2ae,
  ottone = 0xc89649,
  zinco = 0x969d98;
const mezzi = [-1, 1];
// Nessun faretto WebGL per ogni stanza. Gradiente sul cotto, luce indiretta
// dalle vetrate e assorbimento negli angoli in coordinate della stanza.
export function calore(b) {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 0.77, metalness: 0.023 });
  m.name = 'Fondi · calce, tela e legno';
  m.userData.lampada = { value: 1 };
  b.c.engine.chiarore?.accese.set(b.name, m.userData.lampada);
  const superfici = b.c.engine?.pbr?.surfaces;
  const basi = Array.from({ length: 4 }, (_, i) => b.appoggi[i] || new Vector4(90, 90, 0.01, 0.01));
  m.onBeforeCompile = (s) => {
    s.uniforms.appoggio16 = { value: basi };
    if (superfici)
      for (const [k, l] of [
        ['lista', 'legno'],
        ['parete', 'calce'],
        ['fuga', 'cemento'],
      ]) {
        const layer = superfici[l];
        s.uniforms[k + '16'] = { value: layer.map };
        s.uniforms[k + 'Media16'] = { value: layer.mean };
      }
    const carte = superfici
      ? '#define MATERIA_INTERNA\nuniform sampler2D lista16,parete16,fuga16;uniform vec3 listaMedia16,pareteMedia16,fugaMedia16;\n'
      : '';
    s.uniforms.ampiezza16 = { value: new Vector3(b.mid, (b.right - b.left) * 0.5, b.depth) };
    s.uniforms.accesa16 = m.userData.lampada;
    s.vertexShader =
      'varying vec3 punto16;varying vec3 normale16;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n punto16=position;normale16=normal;',
      );
    s.fragmentShader =
      carte +
      'uniform vec4 appoggio16[4];\nvarying vec3 punto16;varying vec3 normale16; uniform vec3 ampiezza16; uniform float accesa16;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
 #include <color_fragment>
 vec3 p16=punto16-vec3(ampiezza16.x,0.,0.);
 vec3 n16=normale16;
 float rumore16=fract(sin(dot(floor(p16*239.),vec3(19.43,72.41,19.23)))*31871.12);
 float lato16=sin(152.*p16.y+.55*sin(p16.y*64.+p16.x*6.+p16.z*.56));
 float legno16=smoothstep(.061,.26,diffuseColor.r-diffuseColor.b);
 float contorno16=1.-smoothstep(.002,.012,length(fwidth(p16)));
 diffuseColor.rgb*=1.+contorno16*((rumore16-.5)*.133+legno16*lato16*.077);
 #ifdef MATERIA_INTERNA
 vec2 uv16=mix(vec2(abs(n16.x)>.53?p16.z:p16.x,p16.y),p16.xz,abs(n16.y));
 float piastrella16=1.-step(.002,abs(p16.y));
 vec3 listello16=texture2D(lista16,uv16/1.71).rgb/max(vec3(.022),listaMedia16);
 vec3 calce16=texture2D(parete16,uv16/2.23).rgb/max(vec3(.022),pareteMedia16);
 vec3 graniglia16=texture2D(fuga16,uv16*.8).rgb/max(vec3(.022),fugaMedia16);
 vec3 pigmento16=mix(mix(calce16,listello16,legno16),graniglia16,piastrella16);
 diffuseColor.rgb*=mix(vec3(1.),clamp(pigmento16,vec3(.36),vec3(1.54)),.52+.29*piastrella16);
 #endif
 float bordi16=min(ampiezza16.y-abs(p16.x),min(ampiezza16.z+p16.z,-p16.z));
 float incrocio16=mix(min(p16.y,2.87-p16.y),bordi16,abs(n16.y));
 float contatto16=.42+.58*smoothstep(0.,.54,incrocio16);
 diffuseColor.rgb*=contatto16;
 `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
 vec3 q16=vec3(.0,2.57,-ampiezza16.z*.5+.12)-p16;
 float em16=(.20+.91*max(.0,dot(normalize(q16),n16)))/(1.+dot(q16,q16)*.42);
 float parete16=smoothstep(-.18,.09,-p16.z);
 vec3 luce16=vec3(1.,.716,.434)*em16*.88*accesa16;
 luce16+=vec3(.068,.076,.091)*exp(min(p16.z*.72,0.));
 float spot16=.08+.89*(1.-smoothstep(.41,2.61,length(vec2(abs(p16.x)-ampiezza16.y*.624,p16.z+ampiezza16.z*.48))));
 float angolo16=.55+.45*smoothstep(-.1,.85,bordi16);
 float penombra16=.45+.39*smoothstep(-ampiezza16.z,-.2,p16.z);
 float bordo16=1.-smoothstep(.0,.29,abs(p16.y));
 float arredo16=1.-.34*bordo16*(1.-smoothstep(.62,1.49,ampiezza16.z+p16.z));
 for(int j=0;j<4;j++){
   vec4 base16=appoggio16[j];
   float d16=length(max(vec2(0.),abs(punto16.xz-base16.xy)-base16.zw));
   float occlusione16=1.-smoothstep(.0,.371,d16);
   arredo16*=1.-.69*occlusione16*bordo16;
 }
 outgoingLight*=penombra16*arredo16;
 outgoingLight+=diffuseColor.rgb*luce16*parete16*vec3(1.67,1.51,1.29);
 outgoingLight+=vec3(.139,.086,.039)*spot16*angolo16*diffuseColor.rgb*accesa16;

 #include <opaque_fragment>
 `,
        );
  };
  m.customProgramCacheKey = () => 'contrade.interno.2.' + !!superfici;
  return m;
}
// Soglia ricavata dalla pendenza del marciapiede. Lo stesso elenco di alzate
// alimenta i solidi del simulatore e i gradini visibili.
export function soglia(b, o, fit, g) {
  const x = o.u;
  const v = b.y - b.c.level.alt(o.x + o.n * 0.75, o.z + o.m * 0.75);
  const n = Math.max(1, Math.ceil(v / 0.186));
  const t = min(0.191, max(0.03, v / n));
  fit.box(x, 0.178, o.w + 0.09, 0.371, 0.353, -0.353, {
    material: 'Pietre',
    kind: 'soglia',
    step: true,
    hit: true,
    solid: false,
    gradinoNav: true,
  });
  for (let j = 1; j < n; j++) {
    const z = 0.357 + (j - 0.5) * 0.299;
    const w = o.w + 0.24 + j * 0.062,
      quota = -j * t;
    const h = max(0.13, v + quota + 0.38);
    fit.box(x, z, w, 0.301, h, quota - h, {
      material: 'Pietre',
      kind: 'gradino',
      step: true,
      hit: true,
      solid: false,
      gradinoNav: true,
    });
    g.box([x, quota - h / 2, z], [w, h, 0.298], 0x8e816e);
    g.box([x, quota - 0.027, z + 0.009], [w + 0.016, 0.053, 0.317], 0xc2b39d);
    g.box([x, quota - 0.061, z + 0.15], [w, 0.013, 0.007], 0x4c463f);
  }
}
function bici(g, x, y, z, col) {
  const a = (u, v, w = 0) => [x + u, y + v, z + w];
  for (const e of mezzi) {
    const q = e * 0.518;
    posa(g, 'ruota', a(q, 0), 0x262529);
    g.drum(a(q, 0), 0.039, 0.105, zinco, [PI / 2, 0, 0]);
    for (let j = 0; j < 18; j++) {
      const t = (PI * j) / 9;
      g.pipe(
        a(q + 0.019 * cos(t + 1), 0.019 * sin(t + 1), j % 2 ? 0.016 : -0.016),
        a(q + 0.311 * cos(t), 0.311 * sin(t)),
        0.0026,
        zinco,
        3,
      );
      g.pipe(
        a(q + 0.311 * cos(t), 0.311 * sin(t)),
        a(q + 0.311 * cos(t + PI / 9), 0.311 * sin(t + PI / 9)),
        0.008,
        zinco,
        5,
      );
    }
  }
  const t = a(-0.136, 0.504),
    k = a(-0.025, 0.027),
    fr = a(0.335, 0.528),
    d = a(0.388, 0.351);
  for (const [p, q, r] of [
    [k, t, 0.024],
    [t, fr, 0.024],
    [k, d, 0.026],
    [d, fr, 0.029],
    [a(-0.518, 0), t, 0.015],
    [a(-0.518, 0), k, 0.016],
  ]) {
    g.pipe(p, q, r, col, 8);
  }
  for (const e of mezzi) {
    g.pipe(a(0.518, 0, e * 0.058), d, 0.014, ferro, 7);
    g.pipe(a(0.376, 0.689), a(0.326, 0.661, e * 0.236), 0.012, zinco);
    g.pipe(a(0.326, 0.661, e * 0.236), a(0.253, 0.65, e * 0.244), 0.019, ferro);
    g.pipe(k, a(-0.025 + e * 0.129, 0.027 + e * 0.064, e * 0.061), 0.011, zinco, 6);
    g.box(a(-0.025 + e * 0.129, 0.027 + e * 0.064, e * 0.091), [0.067, 0.014, 0.081], 0x222222);
  }
  g.pipe(fr, a(0.316, 0.664), 0.016, zinco);
  g.pipe(a(0.316, 0.664), a(0.376, 0.689), 0.013, ferro);
  g.pipe(t, a(-0.17, 0.63), 0.017, zinco);
  g.oval(a(-0.144, 0.646), [0.242, 0.067, 0.127], 0x583729);
  g.drum(a(-0.025, 0.027, 0.041), 0.089, 0.019, ferro, [PI / 2, 0, 0], 18);
  g.drum(a(-0.025, 0.027, 0.052), 0.074, 0.012, zinco, [PI / 2, 0, 0], 18);
  for (const e of mezzi)
    g.pipe(a(-0.52, e * 0.028, 0.054), a(-0.017, 0.027 + e * 0.089, 0.054), 0.006, ferro, 4);
  g.box(a(-0.145, 0.535, 0.018), [0.037, 0.075, 0.028], 0xdf5a35);
}
function banco(a, x, z, w, d, h) {
  const { g, b } = a;
  a.volume(x, z, w, d, h, 'Legno');
  g.box([x, h - 0.05, z], [w, 0.099, d], noce);
  const n = Math.ceil(d / 0.18);
  for (let i = 0; i < n; i++)
    g.box(
      [x, h - 0.01, z + ((i + 0.5 - n / 2) * d) / n],
      [w + 0.037, 0.032, d / n - 0.003],
      i % 2 ? 0xae774f : 0xa37349,
    );
  for (const e of mezzi)
    for (const s of mezzi) {
      g.box([x + e * (w / 2 - 0.096), h * 0.46, z + s * (d / 2 - 0.077)], [0.071, 0.92 * h, 0.074], ferro);
      g.box(
        [x + e * (w / 2 - 0.096), 0.055, z + s * (d / 2 - 0.077)],
        [0.085, 0.104, 0.085],
        b.contrada.tono,
      );
    }
  g.box([x, 0.185, z], [w - 0.111, 0.064, d - 0.09], abete);
}
function insegna(b, n, s, x, y, z, w, h, ry = 0, scuro = '#25413b') {
  if (soloFisica()) return;
  const m = smalto(n, '#fff1c7', scuro, w, h, s, true);
  place(b.node, m, x, y, z, ry);
}
function ciclo(a) {
  const { g, b, d, m, l, r, c } = a;
  const z = -d + 0.574;
  banco(a, m, z, 3.42, 0.781, 0.943);
  a.volume(l + 0.388, -2.22, 0.692, 2.47, 1.15, 'Ferro');
  if (soloFisica()) return;
  // Il cavalletto, la bici sul banco e quella smontata in vetrina.
  const x = l + 0.44;
  bici(g, m - 0.533, 1.393, z, ruggine);
  bici(g, l + 2.794, 0.998, -0.578, c);

  for (const pos of [
    [m - 0.54, z],
    [l + 2.794, -0.578],
  ]) {
    const [u, v] = pos;
    g.pipe([u, pos[1] === z ? 0.94 : 0.01, v], [u, pos[1] === z ? 1.44 : 1.02, v], 0.03, ferro);
    g.box([u, pos[1] === z ? 0.961 : 0.032, v], [0.598, 0.051, 0.43], 0x3d3833);
  }
  for (let i = 0; i < 5; i++) {
    posa(
      g,
      'ruota',
      [x, 1.293 + i * 0.06, -1.28 - i * 0.443],
      i === 2 ? 0x544942 : ferro,
      [1, 1, 1],
      [0, 0.18, 0],
      1,
    );
    g.pipe(
      [l, 1.596 + i * 0.06, -1.28 - i * 0.443],
      [x + 0.04, 1.596 + i * 0.06, -1.28 - i * 0.443],
      0.012,
      zinco,
    );
  }
  for (const h of [0.37, 0.65]) g.box([l + 0.339, h, -2.22], [0.48, 0.053, 2.25], noce);
  for (let j = 0; j < 4; j++) {
    const u = m + 0.45 + j * 0.313;
    g.box([u, 0.572, z + 0.188], [0.303, 0.61, 0.332], j % 2 ? 0x35504c : 0x814235);
    for (let i = 0; i < 5; i++) {
      g.box([u, 0.323 + 0.111 * i, z + 0.359], [0.279, 0.097, 0.027], c);
      g.box([u, 0.34 + 0.111 * i, z + 0.387], [0.151, 0.013, 0.044], zinco);
    }
  }
  g.box([m + 1.04, 1.673, -d + 0.178], [1.406, 1.266, 0.082], 0x765843);
  for (let j = 0; j < 6; j++) {
    const x = m + 0.515 + j * 0.201;
    g.pipe([x, 1.909, -d + 0.239], [x, 1.529 - 0.026 * j, -d + 0.239], 0.018, zinco);
    g.drum([x, 1.915, -d + 0.246], 0.048, 0.035, zinco, [PI / 2, 0, 0], 6);
    g.drum([x, 1.922, -d + 0.254], 0.025, 0.027, noce, [PI / 2, 0, 0], 6);
    g.drum([x, 1.557 - 0.026 * j, -d + 0.239], 0.027, 0.123, j % 2 ? ferro : ruggine);
  }
  for (let j = 0; j < 12; j++) {
    const u = m + 0.48 + (j % 6) * 0.179,
      // Due file di barattoli contro la parete, dietro il registratore di cassa.
      v = z - 0.295 + Math.floor(j / 6) * 0.145;
    g.drum([u, 1.052, v], 0.059, 0.199, j % 2 ? ottone : 0x447875);
    g.drum([u, 1.172, v], 0.049, 0.056, ferro);
    g.drum([u, 1.035, v], 0.06, 0.062, avorio);
  }
  insegna(b, 'IL CAMBIO', 'CICLI E RIPARAZIONI', m - 0.72, 2.34, -d + 0.175, 2.18, 0.55);
  insegna(b, 'CICLI', 'CORSA   •   TURISMO', r - 0.158, 1.682, -d * 0.56, 1.53, 0.94, -PI / 2, '#7d3923');
}
export function spazio(b, fit, g, luci) {
  const { depth: d, mid: m, left: l, right: r } = b;
  b.appoggi = [];
  const volume = (x, z, w, D, h, material = 'Legno') => {
    if (!soloFisica()) b.appoggi.push(new Vector4(x, z, w * 0.44, D * 0.44));
    return fit.box(x, z, w, D, h, 0, { kind: 'arredo', material });
  };
  const a = { g, b, d, m, l, r, c: b.contrada.tono, volume };
  if (b.name === 'ciclo') {
    volume(l + 2.794, -0.578, 1.792, 0.43, 1.637, 'Ferro');
    ciclo(a);
  } else ({ olio, tela, carte, cotto })[b.name](a);
  if (soloFisica()) return;
  for (const e of mezzi) {
    const x = m + e * (r - l) * 0.312;
    g.pipe([x, 2.85, -d * 0.48], [x, 2.51, -d * 0.48], 0.011, ferro);
    posa(g, 'ventola', [x, 2.509, -d * 0.48], a.c, [1, 1, 1], [0, 0, PI]);
    luci.oval([x, 2.397, -d * 0.48], [0.113, 0.111, 0.113], 0xffdf9a);
  }
}

// I ripiani condividono la posizione con la superficie di appoggio dei singoli pezzi.
function credenza(a, x, w, quote, col = noce) {
  const { g, d } = a,
    z = -d + 0.384;
  a.volume(x, z, w, 0.417, quote.at(-1) + 0.063);
  if (!soloFisica()) {
    g.box([x, quote.at(-1) * 0.5, z - 0.187], [w, quote.at(-1), 0.031], col);
    for (const y of quote) g.box([x, y - 0.023, z], [w + 0.037, 0.046, 0.417], abete);
    for (const s of mezzi)
      g.box([x + s * w * 0.5, quote.at(-1) * 0.5, z], [0.052, quote.at(-1) + 0.057, 0.397], col);
  }
  return z;
}
function brocca(g, x, y, z, c, t = 1, manici = false, lod = 0) {
  posa(g, 'orcio', [x, y, z], c, [t, t, t], null, lod);
  if (manici)
    for (const s of mezzi)
      posa(
        g,
        'manico',
        [x + s * 0.103 * t, y + 0.337 * t, z],
        c,
        [t * 0.88, t * 0.83, t],
        [0, s < 0 ? PI : 0, 0.225],
        lod,
      );
  g.drum([x, y + 0.515 * t, z], 0.041 * t, 0.007 * t, 0x251a17, null, 8);
}
function olio(a) {
  const { b, g, m, l, d, c } = a,
    z = -d + 0.68,
    x = m - 1.281;
  const quote = [0.37, 1.013, 1.513, 2.047];
  const v = credenza(a, m + 0.926, 2.17, quote, c);
  a.volume(x, z, 1.173, 1.001, 2.118, 'Legno');
  banco(a, l + 3.136, -0.652, 1.737, 0.653, 0.812);
  a.volume(l + 0.632, -2.662, 0.853, 2.245, 0.914, 'Pietre');
  if (soloFisica()) return;
  // Torchio da esposizione con vite, traversa, doghe e cerchi in ferro.
  for (const s of mezzi) {
    g.box([x + s * 0.487, 1.015, z], [0.161, 1.948, 0.237], noce);
    for (const y of [0.245, 1.523]) g.box([x + s * 0.488, y, z], [0.168, 0.153, 0.252], ferro);
  }
  for (const y of [0.344, 1.762]) g.box([x, y, z], [1.291, 0.245, 0.312], abete);
  g.drum([x, 0.448, z], 0.465, 0.128, ferro, null, 19);
  for (let j = 0; j < 21; j++) {
    const r = (j * 2 * PI) / 21;
    g.box(
      [x + 0.362 * cos(r), 0.801, z + 0.362 * sin(r)],
      [0.055, 0.588, 0.105],
      j % 3 ? abete : 0x915832,
      [0, -r, 0],
    );
  }
  for (const y of [0.598, 0.995]) g.drum([x, y, z], 0.402, 0.075, ferro, null, 21);
  g.drum([x, 1.083, z], 0.331, 0.064, noce, null, 16);
  g.drum([x, 1.686, z], 0.053, 1.241, ferro);
  for (let j = 0; j < 15; j++) g.drum([x, 1.194 + j * 0.068, z], 0.073, 0.023, 0x66554c, [0, 0, 0.115]);
  g.pipe([x - 0.668, 2.152, z + 0.216], [x + 0.668, 2.152, z - 0.216], 0.037, abete, 9);
  for (let j = 0; j < 3; j++)
    brocca(g, l + 0.599, 0, -1.981 - j * 0.709, j === 1 ? 0xa55332 : 0xb76d42, 1.657, true);
  for (let j = 0; j < 4; j++)
    brocca(g, m + 0.213 + 0.458 * j, quote[0], v, j % 2 ? 0x88492d : 0xc98053, 0.85, true, 1);
  const bottiglia = (u, y, w, tinta) => {
    posa(g, 'olio', [u, y, w], tinta, [1.127, 1.07, 1.127], null, 1);
    g.drum([u, y + 0.322, w], 0.018, 0.043, ottone, null, 7);
    g.box([u, y + 0.109, w + 0.046], [0.073, 0.102, 0.008], avorio);
    g.box([u, y + 0.109, w + 0.051], [0.054, 0.034, 0.004], c);
  };
  for (const y of quote.slice(1, 3))
    for (let j = 0; j < 11; j++) bottiglia(m + 0.09 + 0.16 * j, y, v + 0.032, j % 4 ? 0x242f13 : 0x525221);
  for (let i = 0; i < 5; i++) bottiglia(l + 3.139 + 0.156 * i, 0.818, -0.593, 0x4d5424);
  brocca(g, l + 2.691, 0.819, -0.63, 0x91512e, 1.251, true);
  insegna(
    b,
    'LA MACINA',
    'OLIO NUOVO   •   MUGELLO',
    m + 0.944,
    2.349,
    -d + 0.201,
    2.411,
    0.421,
    0,
    '#504f24',
  );
  insegna(b, 'FRANTOIO', 'RACCOLTA DI OTTOBRE', l + 0.172, 1.863, -2.66, 2.026, 0.554, PI / 2, '#784629');
}

const tinte = [0xb6573c, 0x244d53, 0xd5984d, 0xb3a184, 0x4a6886, 0xd9c7a4, 0x6d3140];
function tela(a) {
  const { g, b, l, m, d, c } = a,
    x = m - 0.26,
    z = -d + 1.051;
  banco(a, x, z, 2.57, 1.034, 0.831);
  a.volume(l + 0.473, -2.281, 0.615, 2.321, 1.562);
  for (const e of mezzi) a.volume(l + 1.65 + e * 0.791, -0.544, 0.523, 0.541, 1.674);
  if (soloFisica()) return;
  // Due forme su treppiede, tacche da taglio, fascia e nastro appoggiato sulla spalla.
  for (const e of mezzi) {
    const u = l + 1.65 + e * 0.791,
      v = -0.53;
    g.pipe([u, 0.041, v], [u, 1.689, v], 0.024, ottone);
    for (let j = 0; j < 3; j++) {
      const t = (2 * PI * j) / 3;
      g.pipe([u, 0.215, v], [u + 0.218 * cos(t), 0.026, v + 0.218 * sin(t)], 0.016, noce);
    }
    posa(g, 'busto', [u, 0.826, v], e < 0 ? 0x295261 : avorio);
    g.drum([u, 1.619, v], 0.062, 0.037, noce);
    g.drum([u, 1.681, v], 0.024, 0.053, ottone);
    g.drum([u, 1.124, v], 0.149, 0.046, e < 0 ? ottone : c, null, 15);
    for (const s of mezzi)
      g.beam(
        [u + s * 0.097, 1.512, v + 0.064],
        [u + s * 0.086, 1.159 + s * 0.098, v + 0.169],
        0.026,
        0.013,
        e < 0 ? avorio : c,
      );
  }
  // Telaio e volano di una macchina da cucire a pedale.
  g.box([x, 0.857, z], [0.807, 0.055, 0.398], 0x73543c);
  g.box([x, 0.891, z], [0.732, 0.023, 0.286], ferro);
  g.drum([x + 0.196, 1.066, z], 0.08, 0.341, ferro, null, 11, 0.056);
  g.box([x - 0.017, 1.23, z], [0.573, 0.121, 0.122], ferro);
  g.oval([x - 0.201, 1.196, z], [0.161, 0.221, 0.147], ferro);
  g.pipe([x - 0.201, 1.181, z], [x - 0.201, 0.909, z], 0.006, zinco);
  for (const h of [1.198, 1.268]) g.box([x, h, z + 0.064], [0.294, 0.005, 0.008], ottone);
  g.pipe([x + 0.205, 1.217, z], [x + 0.389, 1.217, z], 0.019, ottone);
  posa(g, 'ruota', [x + 0.346, 1.217, z], ferro, [0.45, 0.45, 0.53], [0, PI / 2, 0], 1);
  for (let j = 0; j < 3; j++) {
    const dy = 0.147 * cos((j * PI) / 3),
      dz = 0.147 * sin((j * PI) / 3);
    g.pipe([x + 0.346, 1.217 - dy, z + dz], [x + 0.346, 1.217 + dy, z - dz], 0.009, ferro);
  }
  g.box([x - 0.452, 0.907, z + 0.035], [0.497, 0.018, 0.326], 0xb97352);
  for (let j = 0; j < 17; j++) {
    const u = x + 0.533 + (j % 5) * 0.142,
      v = z + 0.173 - Math.floor(j / 5) * 0.146;
    posa(g, 'bobina', [u, 0.837, v], tinte[j % 7], [0.833, 1, 0.833], null, 1);
  }
  // Rotoli di tela a colori sfalsati su una spalliera di noce.
  for (const y of [0.146, 1.33]) g.box([l + 0.278, y, -2.281], [0.223, 0.061, 2.393], noce);
  g.box([l + 0.5, 0.148, -2.281], [0.633, 0.089, 2.417], noce);
  for (let j = 0; j < 10; j++) {
    const v = -1.293 - j * 0.221,
      h = 1.269 + 0.126 * (j % 4),
      rot = [0, 0, 0.127];
    g.drum([l + 0.528, 0.194 + h * 0.5, v], 0.103, h, tinte[j % 7], rot, 9);
    g.drum([l + 0.528 - 0.062 * h, 0.208 + h, v], 0.056, 0.046, 0x664332, rot);
    for (let i = 0; i < 3; i++)
      g.drum(
        [l + 0.526 - 0.127 * (0.286 + 0.031 * i), 0.475 + h * 0.5 + 0.031 * i, v],
        0.105,
        0.016,
        i % 2 ? c : avorio,
        rot,
        9,
      );
  }
  for (let j = 0; j < 5; j++) {
    const u = m - 1.556 + j * 0.781,
      h = 1.286 - 0.149 * (j % 2);
    g.pipe([u - 0.349, 2.114, -d + 0.26], [u + 0.349, 2.114, -d + 0.26], 0.017, ottone);
    for (const e of mezzi)
      g.pipe([u + e * 0.303, 2.114, -d + 0.156], [u + e * 0.303, 2.114, -d + 0.26], 0.009, noce);
    for (let i = 0; i < 13; i++) {
      const t = u + (i - 6) * 0.043;
      g.box([t, 2.115 - h * 0.5, -d + 0.268 + 0.014 * cos(i * 2.5)], [0.047, h, 0.032], tinte[j + 1], [
        0,
        i % 2 ? 0.25 : -0.25,
        0,
      ]);
    }
  }
  insegna(b, 'IL ROCCHETTO', '', m, 2.461, -d + 0.217, 2.409, 0.352, 0, '#713327');
}

function carte(a) {
  const { g, b, m, r, d, c } = a,
    z = -d + 0.975,
    x = m - 0.238;
  banco(a, x, z, 2.12, 1.087, 0.809);
  a.volume(r - 0.426, -2.56, 0.527, 2.688, 2.172);
  banco(a, r - 2.791, -0.638, 1.585, 0.65, 0.726);
  if (soloFisica()) return;
  // Piccolo torchio da stampe, piano di composizione e cassettiera.
  for (const e of mezzi) {
    g.drum([x + 0.308 * e, 1.237, z], 0.039, 0.712, ferro);
    for (const h of [0.918, 1.476, 1.563]) g.drum([x + 0.308 * e, h, z], 0.053, 0.034, ottone);
  }
  for (const h of [0.862, 1.526]) g.box([x, h, z], [0.772, 0.083, 0.569], c);
  g.box([x, 0.942, z], [0.554, 0.071, 0.416], abete);
  g.box([x, 0.986, z], [0.491, 0.02, 0.337], avorio);
  g.box([x, 1.162, z], [0.508, 0.105, 0.416], ferro);
  g.drum([x, 1.522, z], 0.039, 0.731, ferro);
  g.drum([x, 1.798, z], 0.083, 0.124, c);
  g.pipe([x - 0.456, 1.796, z - 0.064], [x + 0.456, 1.796, z + 0.064], 0.016, ottone);
  for (const e of mezzi) g.oval([x + 0.456 * e, 1.796, z + 0.064 * e], [0.064, 0.069, 0.064], noce);
  for (let j = 0; j < 13; j++)
    g.box([x + 0.698, 0.823 + j * 0.011, z], [0.417, 0.011, 0.451], j % 3 ? avorio : tinte[j % 7], [
      0,
      0.041 * sin(j * 12),
      0,
    ]);
  const u = r - 0.426;
  for (let j = 0; j < 3; j++) g.box([u, 1.132, -1.27 - j * 1.29], [0.491, 2.264, 0.074], noce);
  for (let i = 0; i < 6; i++) {
    const y = 0.239 + 0.391 * i;
    g.box([u, y, -2.56], [0.52, 0.048, 2.638], abete);
    if (i === 5) break;
    for (let j = 0; j < 20; j++) {
      const h = 0.218 + 0.038 * ((j + 2 * i) % 4);
      const v = -1.397 - j * 0.117 - (j > 9 ? 0.103 : 0);
      if ((i + j) % 9 === 0) continue;
      g.box([u - 0.018, y + 0.024 + h * 0.5, v], [0.322, h, 0.11], tinte[(i * 17 + j * 11) % 7]);
      g.box([u - 0.184, y + 0.077, v], [0.01, 0.021, 0.09], ottone);
      g.box([u - 0.184, y + 0.12, v], [0.01, 0.045, 0.061], avorio);
    }
  }
  for (let j = 0; j < 8; j++) {
    const u = r - 3.437 + 0.184 * j;
    for (const h of [0.789, 0.976, 1.162]) {
      const v = -0.437 - (h - 0.789) * 0.94;
      g.box([u, h - 0.013, v], [0.182, 0.149, 0.166], noce);
      g.box([u, h + 0.087, v + 0.045], [0.162, 0.169, 0.038], avorio, [-0.251, 0, 0]);
      g.box(
        [u, h + 0.101, v + 0.069],
        [0.147, 0.115, 0.015],
        tinte[(j + Math.floor(h * 16)) % 7],
        [-0.251, 0, 0],
      );
    }
  }
  insegna(
    b,
    'CARTE DI LUCO',
    'LEGATORIA   •   INCISIONI',
    m - 0.132,
    2.236,
    -d + 0.188,
    2.417,
    0.681,
    0,
    '#244362',
  );
  for (let j = 0; j < 3; j++) {
    const u = a.l + 0.188,
      v = -1.196 - 0.997 * j;
    g.box([u - 0.022, 1.776, v], [0.076, 1.141, 0.798], noce);
    g.box([u + 0.019, 1.776, v], [0.011, 1.069, 0.716], avorio);
    insegna(
      b,
      ['I', 'II', 'III'][j],
      ['FAGGETA', 'PIEVE', 'VIGNE'][j],
      u + 0.035,
      1.829,
      v,
      0.535,
      0.736,
      PI / 2,
      ['#415742', '#794025', '#385366'][j],
    );
  }
}
function cotto(a) {
  const { g, b, m, l, d, c } = a,
    x = m - 0.743,
    z = -d + 0.392,
    q = [0.198, 0.819, 1.442, 2.066];
  const v = credenza(a, x, 3.105, q);
  const u = m + 1.819;
  a.volume(u, -d + 1.134, 0.818, 0.804, 1.12, 'Pietre');
  banco(a, l + 3.017, -0.671, 1.866, 0.728, 0.896);
  a.volume(l + 0.576, -2.652, 0.682, 2.452, 0.721, 'Pietre');
  if (soloFisica()) return;
  const tinte = [0xda925e, 0x46767c, 0x9f5036, 0xe4cba0, 0xad6739];
  for (let i = 0; i < q.length - 1; i++)
    for (let j = 0; j < 6; j++) {
      const k = i * 6 + j,
        y = q[i],
        w = x + (j - 2.5) * 0.477,
        t = tinte[(k + Math.floor(k / 3)) % 5];
      if ((j + i) % 3 === 1) {
        for (let n = 0; n < 3; n++)
          posa(g, 'piatto', [w, y + n * 0.041, v], n === 1 ? avorio : t, [1.09, 1, 1.09], null, 1);
      } else brocca(g, w, y, v, t, 0.761 + 0.078 * (k % 3), true, 1);
    }
  for (let j = 0; j < 4; j++)
    brocca(g, l + 0.591, 0, -1.778 - j * 0.556, tinte[j], 1.158 + 0.125 * (j % 3), true);
  // Tornio a pedale, piatto che raccoglie la barbottina e argilla ancora cruda.
  const h = -d + 1.134;
  g.drum([u, 0.185, h], 0.354, 0.147, noce, null, 18);
  g.drum([u, 0.397, h], 0.087, 0.745, ferro);
  g.drum([u, 0.685, h], 0.391, 0.108, 0x805033, null, 21);
  g.drum([u, 0.742, h], 0.316, 0.021, 0xb28367, null, 21);
  g.drum([u, 0.786, h], 0.174, 0.082, zinco, null, 17);
  for (const e of mezzi) g.pipe([u + e * 0.36, 0.007, h], [u + e * 0.268, 0.691, h], 0.036, ferro);
  posa(g, 'vaso', [u, 0.828, h], 0x995530, [0.78, 1, 0.78]);
  for (let j = 0; j < 4; j++) {
    const u = l + 2.343 + j * 0.45;
    if (j % 2) brocca(g, u, 0.902, -0.709, tinte[j], 1.129, true);
    else {
      posa(g, 'piatto', [u, 1.159, -0.688], tinte[j + 1], [1.476, 1, 1.476], [1.37, 0, 0]);
      g.drum([u, 1.176, -0.646], 0.069, 0.032, ottone, [1.37, 0, 0]);
      for (const s of mezzi)
        g.pipe([u + 0.016 * s, 1.181, -0.763], [u + s * 0.143, 0.895, -0.528], 0.013, noce);
    }
  }
  insegna(b, 'IL TORNIO', 'TERRACOTTE   •   SMALTI', x, 2.355, z - 0.172, 2.532, 0.461, 0, '#793e25');
  insegna(b, 'TERRA', 'DI MUGELLO', u, 1.875, z - 0.21, 1.324, 0.625, 0, '#385756');
}

// Posa differenziata per bottega. I giunti lasciano intravedere lo strato
// di malta sottostante, sul medesimo piano di collisione.
export function pianoDiPosa(b, g, p) {
  const { left: l, right: r, depth: d, name } = b;
  const [w, h, toni, sfalsa] = {
    ciclo: [0.426, 0.426, [0x928980, 0xbbb2a5], false],
    olio: [0.626, 0.394, [0x987560, 0xb18970, 0xad795c, 0xa68776], true],
    carte: [0.237, 0.941, [0x8a6747, 0x997356, 0xaf8662, 0xa37552], true],
    tela: [0.317, 0.317, [0xb6a692, 0xcbb79d], false],
    cotto: [0.346, 0.346, [0xb67353, 0x9d5e40, 0xac684c, 0xb56b4d], true],
  }[name];
  const n = Math.ceil((r - l) / w),
    m = Math.ceil(d / h),
    s = (r - l) / n,
    t = d / m;
  for (let j = 0; j < m; j++) {
    const k = sfalsa && j & 1 ? 0.5 : 0;
    for (let i = 0; i < n + k; i++) {
      const x = max(l, l + (i - k) * s) + 0.002,
        a = min(r, l + (i + 1 - k) * s) - 0.002;
      const z = -j * t - 0.002,
        v = z - t + 0.004;
      const tinta = toni[sfalsa ? (i * 107 + j * 71 + ((i * j) % 3)) % toni.length : (i + j) % 2];
      const bordo = !sfalsa && (!i || !j || i === n - 1 || j === m - 1);
      g.quad([x, 0, v], [x, 0, z], [a, 0, z], [a, 0, v], bordo ? p.scuro : tinta);
      if (name === 'tela' && !bordo) {
        const q = (x + a) * 0.5,
          o = (z + v) * 0.5;
        g.quad(
          [q, 0.001, o - 0.039],
          [q - 0.039, 0.001, o],
          [q, 0.001, o + 0.039],
          [q + 0.039, 0.001, o],
          p.scuro,
        );
      }
    }
  }
}
