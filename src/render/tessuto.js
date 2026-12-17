import * as T from 'three';

let tessuto, pelle;
const sat = (x) => Math.max(0, Math.min(1, x));
// RG = inclinazione del filo o del poro. B = fibra. A = maschera di usura.
// Tutti i fotogrammi e i personaggi riusano le stesse due tessere.
export function filato(cute = false) {
  if (cute ? pelle : tessuto) return cute ? pelle : tessuto;
  const n = 512,
    total = n * n;
  const h = new Float32Array(total),
    noise = new Float32Array(total),
    rgba = new Uint8Array(total * 4);
  let seed = 27874;
  for (let i = 0; i < total; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    noise[i] = seed / 4294967296;
  }
  const index = (x, y) => (x & 511) + n * (y & 511);
  function grana(x, y, step) {
    const u = x / step,
      v = y / step;
    const i = u | 0,
      j = v | 0,
      fx = u - i,
      fy = v - j;
    const ax = fx * fx * (3 - 2 * fx),
      ay = fy * fy * (3 - 2 * fy);
    const mask = 512 / step - 1;
    const a = (i + 1) & mask,
      b = (j + 1) & mask;
    const near = noise[i + n * j] * (1 - ax) + ax * noise[a + n * j];
    const far = noise[i + n * b] * (1 - ax) + ax * noise[a + n * b];
    return near * (1 - ay) + ay * far;
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const j = index(x, y),
        k = j * 4;
      const lane = x + ((y >> 3) & 1) * 4;
      const px = ((lane & 7) + 0.5) / 8 - 0.5,
        py = ((y & 7) + 0.5) / 8 - 0.5;
      const st = ((x >> 3) ^ (y >> 3)) & 1;
      const a = st ? px : py,
        b = st ? py : px;
      const fibra = 1 - 3.62 * a * a - 1.31 * b * b;
      const trama = ((y + 4) & 63) < 2 || (lane & 63) < 2 ? 0.125 : 0;
      const f = grana(x, y, 4),
        medium = grana(x, y, 16);
      const v = 0.44 * grana(x, y, 64) + 0.26 * medium + 0.17 * f + 0.13 * noise[j];
      if (cute) {
        const pore = sat((0.247 - f) * 5.1);
        const crease = sat((0.061 - Math.abs(medium + 0.18 * f - 0.552)) * 16.1);
        h[j] = 0.5 + 0.122 * noise[j] - 0.44 * pore + 0.21 * f + 0.09 * medium - 0.091 * crease;
      } else h[j] = 0.19 + 0.63 * fibra + 0.147 * noise[j] + trama;
      rgba[k + 2] = Math.round(255 * sat(0.39 * h[j] + 0.46 * noise[j] + 0.15 * v));
      rgba[k + 3] = Math.round(255 * sat(v));
    }
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = index(x, y) * 4;
      rgba[k] = Math.round(255 * sat(0.5 + 0.69 * (h[index(x - 1, y)] - h[index(x + 1, y)])));
      rgba[k + 1] = Math.round(255 * sat(0.5 + 0.69 * (h[index(x, y - 1)] - h[index(x, y + 1)])));
    }
  const t = new T.DataTexture(rgba, n, n, T.RGBAFormat);
  t.name = cute ? 'Pori e pieghe' : 'Ordito e trama';
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  if (cute) pelle = t;
  else tessuto = t;
  return t;
}
export const microSuperficie = `
 vec3 microRilievo(vec3 n,vec2 uv,vec2 dettaglio,vec3 vista){
   vec3 p=dFdx(-vista),q=dFdy(-vista);
   vec2 a=dFdx(uv),b=dFdy(uv);
   vec3 u=cross(q,n),v=cross(n,p);
   vec3 X=u*a.x+v*b.x,Y=u*a.y+v*b.y;
   float f=inversesqrt(max(max(dot(X,X),dot(Y,Y)),.0000000000001));
   return normalize(n+f*(dettaglio.x*X+dettaglio.y*Y));
 }
`;

export function sporco() {
  const tracce = { value: new T.Vector4() };
  let r = 0,
    d = 0;
  const update = (dt, s, meteo) => {
    if (s.time < r - 0.01 || meteo?.mode === 'menu') d = 0;
    r = s.time || 0;
    const w = meteo?.wet || 0;
    const h =
      (s.speed || 0) * (0.0069 + 0.012 * w) +
      0.088 * (s.slide || 0) +
      (s.prone || 0) * 0.054 +
      (s.vault || 0) * 0.026;
    d = sat(d + dt * (h - 0.017 * d));
    tracce.value.set(d, w, meteo?.damage || 0, s.time || 0);
  };
  return { tracce, update };
}

export function contatti(tracce) {
  const sinistra = { value: new T.Vector4() },
    destra = { value: new T.Vector4() };
  const uniformi = { sinistra13: sinistra, destra13: destra, sporco13: tracce };
  const gia = new WeakSet();
  function vesti(kit) {
    if (gia.has(kit)) return;
    gia.add(kit);
    kit.root.traverse((o) => {
      const m = o.material;
      if (!m?.isMeshStandardMaterial || gia.has(m)) return;
      gia.add(m);
      const before = m.onBeforeCompile,
        key = m.customProgramCacheKey();
      m.onBeforeCompile = function (shader, renderer) {
        before.call(this, shader, renderer);
        Object.assign(shader.uniforms, uniformi);
        shader.fragmentShader =
          'uniform vec4 sinistra13,destra13,sporco13;\n' +
          shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
            float contattoL=length(-vViewPosition-sinistra13.xyz)*sinistra13.w;
            float contattoR=length(-vViewPosition-destra13.xyz)*destra13.w;
            float tocco=smoothstep(.49,1.,min(contattoL,contattoR));
            outgoingLight*=mix(.553,1.,tocco);
            #include <opaque_fragment>
         `,
          );
      };
      m.customProgramCacheKey = () => key + '.appoggio13';
    });
  }
  function appoggio(u, arm, rig, s) {
    const v = u.value;
    v.set(16 * s, -3, -17, 1);
    v.applyMatrix4(arm.hand.matrix);
    v.applyMatrix4(rig.matrix);
    v.w = 1 / (86 - 18 * arm.apertura.value);
  }
  function update(kit, rig, left, right) {
    vesti(kit);
    rig.updateMatrix();
    left.hand.updateMatrix();
    right.hand.updateMatrix();
    appoggio(sinistra, left, rig, -1);
    appoggio(destra, right, rig, 1);
  }
  return { update, uniformi, vesti };
}

export function tessileFPS(m, pattern, tint, apertura, tracce, braccio) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uniformStyle: pattern,
      mano13: tint,
      presa13: apertura,
      sporco13: tracce,
      rigato13: { value: filato() },
      epidermide13: { value: filato(true) },
    });
    const pars = 'varying vec3 p13,tag13;\n';
    s.vertexShader =
      pars +
      'attribute vec3 superficie13;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\np13=position;tag13=superficie13;',
      );
    s.fragmentShader =
      pars +
      `
      uniform sampler2D rigato13,epidermide13;
      uniform vec3 mano13;
      uniform vec4 sporco13;
      uniform float uniformStyle,presa13;
      ` +
      microSuperficie +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 p=p13;
      bool corto=uniformStyle==1.||uniformStyle==6.;
      vec2 coord13=${braccio ? 'vec2(p.x*.761+p.y*.678,p.z+.23*p.y)' : 'vec2(.812*p.x+.572*p.y,p.z-.413*p.x+.677*p.y)'};
      float pelle13=${braccio ? 'uniformStyle==1.?smoothstep(67.,69.,p.z):0.' : 'corto?smoothstep(.507,.536,tag13.x):0.'};
      float unghia13=tag13.y;
      if(unghia13>.05 && !corto)discard;
      if(unghia13<-.5 && corto)discard;
      float nail13=max(0.,unghia13);
      vec2 uv13=coord13/96.;
      vec4 pelle=texture2D(epidermide13,coord13/64.);
      vec4 filo=texture2D(rigato13,uv13);
      vec4 tessera=mix(filo,pelle,pelle13);
      vec3 cute=mano13*mix(vec3(.87,.76,.68),vec3(1.12,1.16,1.23),pelle.b);
      float vascolare=cos(dot(p.xyz,vec3(.046,.129,.013))+.76*sin(p.z*.05));
      cute*=1.-vec3(.117,.021,.044)*pow(max(0.,vascolare),16.);
      ${
        braccio
          ? `
        float melanin=smoothstep(.613,.72,pelle.a)*smoothstep(.64,.78,texture2D(epidermide13,coord13/149.).a);
        cute*=1.-melanin*.51;
      `
          : `
        float perno=tag13.x+.016*sin(.22*p.y+.4*p.x)+.007*sin(.91*p.y+.22*p.z);
        float grinza=exp(-pow(abs(perno-.69)*36.,2.))*smoothstep(.12,.47,pelle.a);
        float piega=1.-smoothstep(.04,.28,abs(sin(perno*136.)));
        cute*=1.-vec3(.062,.196,.238)*grinza*(.59+.61*piega);
        cute*=mix(vec3(1.),vec3(1.025,.89,.862),smoothstep(.777,.98,tag13.x));
        cute*=.73+.27*smoothstep(.533,.579,tag13.x);
      `
      }
      cute=mix(cute,mix(mano13*vec3(1.19,1.017,1.04),vec3(.843,.55,.413),.327+.32*smoothstep(.9,1.,nail13)),min(1.,nail13*2.));
      diffuseColor.rgb=mix(diffuseColor.rgb*(.769+.437*filo.b),cute,pelle13);
      diffuseColor.rgb*=tag13.z;
      ${
        braccio
          ? `
      float polso=smoothstep(27.,72.,p.z);
      if(p.z>63. && uniformStyle!=1.){
        if(uniformStyle==2.||uniformStyle==5.||uniformStyle==7.){
           vec3 v=uniformStyle==5.?p*.039:floor(p*.197)*.31;
           float f=sin(v.x+sin(v.z*1.4))+sin(v.z+v.x*.42)*cos(v.y)+.45*cos(v.x*3.-v.z*2.)+.43*(filo.a-.55);
           diffuseColor.rgb*=f<-.79?vec3(.452,.49,.44):f>.44?vec3(1.63,1.35,1.09):vec3(.83,.88,.71);
        }
        float cucitura=abs(p.x*.64+p.y*.77+sin(p.z*.037)*2.8);
        diffuseColor.rgb*=1.-.36*exp(-cucitura*.56)+.21*exp(-abs(cucitura-3.))*(.5+.5*sin(p.z*1.6));
      }
      diffuseColor.rgb*=.736+.264*polso;
      `
          : `
      vec2 contatto=vec2(p.x,p.z+8.);
      float occlusione=(1.-smoothstep(22.,49.,length(contatto)))*(1.-.76*presa13);
      diffuseColor.rgb*=1.-.55*occlusione;
      `
      }
      float sporco=smoothstep(.535,.763,texture2D(rigato13,uv13*.42+vec2(.25,.167)).a*.39+.51*tessera.a+.1*filo.b+.146*sporco13.x);
      float segno=clamp(.082+sporco13.x*.76+sporco13.z*.42,0.,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.097,.065,.042),sporco*segno);
      float acqua=sporco13.y*(.47+.53*tessera.a);
      diffuseColor.rgb*=1.-acqua*.239;
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.864,.691,pelle13)+.197*(tessera.a-.48)-.31*nail13-.304*acqua;
      roughnessFactor=clamp(roughnessFactor,.191,.97);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      normal=microRilievo(normal,uv13,(tessera.rg-.5)*mix(.941,.511,pelle13)*(1.-nail13*.82),vViewPosition);
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float bordo13=pow(1.-clamp(dot(normal,normalize(vViewPosition)),.0,1.),2.);
      outgoingLight+=diffuseColor.rgb*bordo13*mix(vec3(.072),vec3(.191,.079,.036),pelle13);
      #include <opaque_fragment>
    `,
        );
  };
  m.customProgramCacheKey = () => (braccio ? 'luco13.polso' : 'luco13.mano');
}
