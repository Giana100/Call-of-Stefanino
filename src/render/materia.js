import { lucePars, lucePorte } from '../quartieri/Lanterne.js';
import { stagione, usoDelSuolo } from './stagioni.js';
import { misuraVetri, vetriPars, vetrina } from './vetrine.js';
import { Vector4, Vector2 } from 'three';
import { sondaGI, sondaPars } from './sonde.js';

// Ampiezza in metri per ripetizione, contributo dell'albedo, rilievo,
// proiezione e conservazione della tinta originaria dell'edificio.
const materiali = {
  Cotto: ['coppi', 3.34, 3.62, 0.96, 0.88, 'falda', 0.16],
  Calce: ['calce', 3.21, 3.21, 0.91, 0.62, 'parete', 0],
  Intonaco: ['calce', 3.21, 3.21, 0.87, 0.58, 'parete', 0],
  Annessi: ['macchie', 3.91, 3.91, 0.39, 0.46, 'parete', 0.06],
  Sasso: ['pietra', 2.75, 2.75, 0.9, 0.78, 'parete', 0.41],
  'Pietra a vista': ['pietra', 2.86, 2.86, 0.94, 0.81, 'parete', 0.35],
  Muratura: ['pietra', 3.13, 3.13, 0.73, 0.69, 'parete', 0.24],
  Pietre: ['pietra', 2.54, 2.54, 0.85, 0.72, 'parete', 0.28],
  Laterizio: ['porfido', 2.58, 2.64, 0.56, 0.6, 'parete', 0.07],
  Loggiato: ['cemento', 2.37, 2.37, 0.37, 0.36, 'parete', 0.04],
  Monumenti: ['cemento', 2.41, 2.41, 0.49, 0.45, 'parete', 0.11],
  Villa: ['calce', 2.69, 2.69, 0.5, 0.37, 'parete', 0],
  'Legno vivo': ['corteccia', 1.96, 2.38, 0.92, 0.79, 'parete', 0.34],
  Portoni: ['legno', 1.85, 1.94, 0.59, 0.57, 'vena', 0.02],
  'Persiane verdi': ['legno', 1.67, 1.78, 0.41, 0.39, 'vena', 0],
  'Persiane in legno': ['legno', 1.94, 1.78, 0.67, 0.5, 'vena', 0.03],
  'Persiane chiuse': ['legno', 1.56, 1.72, 0.45, 0.45, 'vena', 0.01],
  Ferro: ['lamiera', 1.4, 1.33, 0.31, 0.29, 'parete', 0],
  Vernice: ['asfalto', 3.35, 3.35, 0.77, 0.72, 'segni', 0],
  Segnali: ['lamiera', 0.89, 0.93, 0.25, 0.32, 'cartelli', 0],
  Pitture: ['usura', 1.37, 1.37, 0.52, 0.65, 'ghisa', 0],
  Strade: ['asfalto', 3.35, 3.35, 0.88, 0.86, 'strada', 0.17],
  Parcheggi: ['usura', 2.94, 2.94, 0.86, 0.79, 'strada', 0.12],
  Marciapiedi: ['porfido', 2.95, 2.95, 0.86, 0.77, 'piano', 0.27],
  Piazze: ['porfido', 3.61, 3.61, 0.91, 0.71, 'piano', 0.22],
  Sentieri: ['terra', 2.69, 2.71, 0.84, 0.74, 'piano', 0.26],
  Campo: ['prato', 3.68, 3.68, 0.53, 0.58, 'prato', 0.04],
  Campagna: ['prato', 3.33, 3.33, 0.82, 0.63, 'prato', 0.02],
};
const vetri = new Set(['Serramenti', 'Cristalli auto', 'Vetro botteghe', 'Finestre di contrada']);
const extra = new Set(['Vernice auto', 'Arredo', 'Dettagli', 'Alberi', 'Erbe', 'Siepe', 'Torrenti']);
const world = `
  vec4 pos13=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    pos13=instanceMatrix*pos13;
  #endif
  l13P=(modelMatrix*pos13).xyz;
  #include <project_vertex>
`;
const header = `
uniform sampler2D base13,normal13,arm13;
uniform vec3 mean13;
uniform vec4 scala13;
uniform vec2 tinta13;
vec3 tangente13(vec3 n,vec2 uv,vec2 xy,vec3 viewPos) {
  vec3 dx=dFdx(-viewPos),dy=dFdy(-viewPos);
  vec2 du=dFdx(uv),dv=dFdy(uv);
  vec3 a=cross(dy,n), b=cross(n,dx);
  vec3 T=a*du.x+b*dv.x, B=a*du.y+b*dv.y;
  float inv=inversesqrt(max(1.e-20,max(dot(T,T),dot(B,B))));
  return normalize(n*sqrt(max(.09,1.-dot(xy,xy)))+inv*(xy.x*T-xy.y*B));
}
`;
const surface = `
  vec2 ground13=l13P.xz;
  float dist13=length(vViewPosition);
  float near13=1.-smoothstep(19.,82.,dist13);
  vec3 face13=abs(cross(dFdx(l13P),dFdy(l13P)));
  vec2 wall13=face13.x>face13.z? l13P.zy:l13P.xy;
  wall13.y=-wall13.y;
  vec2 uv13=ground13/scala13.xy;
  #if defined(L13_PARETE) || defined(L13_VENA) || defined(L13_CARTELLI)
    if(max(face13.x,face13.z)>face13.y) uv13=wall13/scala13.xy;
    #ifdef L13_VENA
      uv13=uv13.yx;
    #endif
  #elif defined(L13_FALDA) && defined(USE_MAP)
    uv13=vMapUv*vec2(1.07,-1.04);
  #elif defined(L13_PRATO) || defined(L13_STRADA) || defined(L13_SEGNI)
    uv13=mat2(.94883,.31578,-.31578,.94883)*uv13;
  #endif
  vec4 mat13=texture2D(arm13,uv13);
  vec3 albedo13=texture2D(base13,uv13).rgb;
  vec3 rel13=clamp(albedo13/max(mean13,vec3(.013)),.085,3.7);
  vec3 pigment13=mix(vec3(dot(rel13,vec3(.27,.61,.12))),rel13,.51);
  float amount13=scala13.z;
  float height13=mat13.a-.5;
  float ao13=mat13.r;
  // Variazioni su più metri, ancorate al terreno.
  float macro13=sin(.405*l13P.x+.22*l13P.y+.49*l13P.z+.56*sin(.171*l13P.z+l13P.y*.83))*.5+
                sin(.316*l13P.z-.169*l13P.x+l13P.y*.268)*.5;
  #if defined(L13_FALDA)
    vec3 terra13=vec3(.328,.112,.054);
    diffuseColor.rgb=mix(diffuseColor.rgb,terra13,.35);
    pigment13=mix(pigment13,vec3(dot(pigment13,vec3(.33))),.4);
  #elif defined(L13_SEGNI)
    float mancanza=smoothstep(.01,.37,-height13+.121*macro13);
    diffuseColor.rgb=mix(.72*diffuseColor.rgb,vec3(.091,.088,.083),.07+mancanza*near13*.87);
  #elif defined(L13_STRADA)
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.088,.086,.082),.41);
    pigment13=mix(pigment13,vec3(dot(pigment13,vec3(.33))),.79);
  #elif defined(L13_PRATO)
    float erba13=smoothstep(-.015,.047,diffuseColor.g-diffuseColor.r);
    vec3 suolo13=mix(vec3(.139,.106,.061),vec3(.103,.16,.042),erba13);
    diffuseColor.rgb=mix(diffuseColor.rgb,suolo13,.32*near13);
    vec2 orto=(ground13+vec2(1000.,850.))/vec2(2000.,1800.);
    float appezzamento=floor(texture2D(raccolto13,orto).r*255.+.5);
    if(appezzamento>0. && appezzamento<=32.){
      float theta=(appezzamento-1.)*.09817477;
      float fila=dot(vec2(-sin(theta),cos(theta)),ground13)*14.28;
      float trama=sin(fila)*(1.-smoothstep(1.,4.,fwidth(fila)));
      vec3 terra=mix(vec3(.131,.096,.048),vec3(.314,.224,.074),anno13.w);
      terra=mix(terra,vec3(.112,.201,.053),anno13.x);
      diffuseColor.rgb=mix(diffuseColor.rgb,terra,.22+.19*near13+.05*macro13)*(.97+trama*.089);
    }else{
      diffuseColor.rgb*=vec3(1.+anno13.y*.13,1.+anno13.x*.127-anno13.y*.094,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.g*vec3(.866,.752,.56),anno13.z*.45);
    }
    amount13*=.43+.57*near13;
  #endif
  vec3 c13=mix(diffuseColor.rgb,mean13,tinta13.x);
  diffuseColor.rgb=c13*mix(vec3(1.),pigment13,amount13);
  diffuseColor.rgb*=1.+tinta13.y*macro13+clamp(height13*.105,-.047,.047)*near13;
  diffuseColor.rgb*=mix(1.,ao13,.39);
`;
const patches = `
  float patch13=smoothstep(-.11,.19,macro13+.36*(height13-.12));
  vec2 extraUV13=mat2(.622,.783,-.783,.622)*uv13*1.631+vec2(.31,.19);
  float pits13=texture2D(spot13,extraUV13).a;
  float mark13=(1.-smoothstep(.18,.42,pits13))*patch13*(.29+.71*near13);
  diffuseColor.rgb*=1.-.52*mark13;
  #ifdef L13_SEGNI
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.086,.083,.08),mark13*.81);
  #endif
  height13-=mark13*.39;
`;
const normal = `
  vec2 xy13=texture2D(normal13,uv13).ra*2.-1.;
  float detail13=scala13.w*mix(.31,1.,near13)*(1.-l13Sole.y*.17);
  vec3 fine13=tangente13(normal,uv13,xy13*detail13,vViewPosition);
  vec3 s13=vec3(dFdx(height13),dFdy(height13),0.);
  normal=normalize(fine13-(s13-fine13*dot(s13,fine13))*.173*near13);
`;
const relief = `
  roughnessFactor=mix(roughnessFactor,clamp(mat13.g,.23,.99),.71);
  #if !defined(L13_FALDA)
    roughnessFactor=max(.21,roughnessFactor*(1.-.23*l13Sole.y));
  #else
    roughnessFactor=mix(roughnessFactor,.24,l13Sole.y*.85);
    diffuseColor.rgb*=1.-.32*l13Sole.y;
  #endif
`;
// Il colore più caldo dei soli vani abitati seleziona il tendaggio retroilluminato.
// Il sole della stessa sonda regola l'intensità durante le transizioni di orario.
const tende = `
  float t16=dot(l13P.xz,vec2(.98,.68))*47.+.13*sin(3.*l13P.y);
  float piega16=.827+.128*sin(t16)*(1.-smoothstep(1.,4.,fwidth(t16)));
  float acceso16=(1.-smoothstep(.15,.67,l13Sole.x))*step(.012,vColor.r-vColor.b);
  outgoingLight+=vec3(.459,.242,.081)*acceso16*piega16;
`;
const glass = `
  vec3 v13=normalize(vViewPosition);
  vec3 ray13=normalize(inverseTransformDirection(reflect(-v13,normal),viewMatrix));
  vec3 org13=l13P+l13N*.86;
  float shade13=max(l13wall(org13,ray13,3.2),max(l13wall(org13,ray13,7.2),l13wall(org13,ray13,13.5)));
  float fres13=pow(1.-clamp(dot(v13,normal),.0,1.),3.);
  float soil13=texture2D(glassDust13,l13P.xy*.387+l13P.zy*vec2(.41,.15)).a;
  float stencil13=1.;
  #ifdef L13_WINDOW
    stencil13=smoothstep(.016,.066,diffuseColor.b)*(1.-smoothstep(.147,.32,diffuseColor.r));
  #endif
  vec3 tint13=mix(vec3(.052,.078,.09),vec3(.21,.159,.104),shade13)*l13Sole.x;
  float coat13=clamp(.14+.61*fres13+.11*(soil13-.51),0.,.91)*stencil13;
  outgoingLight=mix(outgoingLight,outgoingLight*(1.-.69*shade13)+tint13,coat13);
  outgoingLight+=.026*stencil13*max(soil13-.33,0.)*l13Sole.x;
`;
const foglie = `
  float back13=pow(clamp(dot(normalize(vViewPosition),normalize((viewMatrix*vec4(l13Dir,0.)).xyz)),0.,1.),3.);
  float sunlit13=.035+.186*back13;
  outgoingLight+=sunlit13*diffuseColor.rgb*vec3(.96,1.,.58)*l13Sole.x*(1.-l13gi.a*.63);
`;

export function rivesti(model, pbr, gi, sky, tempo = stagione()) {
  const campi = usoDelSuolo();
  let n = 0;
  const seen = new Set(),
    s = pbr.surfaces;
  model.traverse((o) => {
    const m = o.material;
    const shop = m?.name === 'Vetro botteghe';
    if (shop && o.geometry) misuraVetri(o.geometry);
    if (!o.isMesh || !m?.isMeshStandardMaterial || seen.has(m)) return;
    seen.add(m);
    const cfg = materiali[m.name],
      layer = s[cfg?.[0]];
    const reflect = vetri.has(m.name) && s.macchie;
    const leaf = ['Alberi', 'Erbe', 'Siepe'].includes(m.name);
    if (!layer && !reflect && !extra.has(m.name)) return;
    const weather =
      layer &&
      (cfg[0] === 'asfalto' || cfg[0] === 'usura' ? s.crepe : cfg[0] === 'calce' ? s.macchie : null);
    if (layer) m.bumpMap = null;
    if (reflect && m.name !== 'Serramenti') {
      m.roughness = 0.156;
      m.metalness = 0.12;
    }
    const id = m.customProgramCacheKey(),
      before = m.onBeforeCompile;
    const uniforms = { ...gi.u };
    let pars = 'varying vec3 l13P;\n' + sondaPars;
    const sera =
      gi.u.lanterne16 &&
      ((layer && ['parete', 'vena', 'piano', 'prato', 'strada'].includes(cfg[5])) || m.name === 'Arredo');
    const ghisa = sera && m.name === 'Ferro' && m.vertexColors;
    if (sera) pars += lucePars + (ghisa ? '#define L16_GHISA\n' : '');
    if (layer) {
      const [name, x, y, mix, scale, orientation, tint] = cfg;
      pars += '#define L13_' + orientation.toUpperCase() + '\n' + header;
      if (orientation === 'prato') {
        pars += 'uniform vec4 anno13;uniform sampler2D raccolto13;\n';
        uniforms.anno13 = tempo;
        uniforms.raccolto13 = { value: campi };
      }
      if (weather) {
        pars += 'uniform sampler2D spot13;\n';
        uniforms.spot13 = { value: weather.mask };
      }
      Object.assign(uniforms, {
        base13: { value: layer.map },
        arm13: { value: layer.mask },
        normal13: { value: layer.normal },
        mean13: { value: layer.mean },
        scala13: { value: new Vector4(x, y, mix, scale) },
        tinta13: { value: new Vector2(tint, name === 'coppi' ? 0.187 : 0.098) },
      });
      m.userData.superficie = name;
    }
    if (reflect) {
      pars += 'uniform sampler2D glassDust13;\n' + (m.name === 'Serramenti' ? '#define L13_WINDOW\n' : '');
      if (shop) pars += 'uniform float l13Orario;\n' + vetriPars;
      uniforms.glassDust13 = { value: s.macchie.mask };
    }
    if (leaf) {
      pars += 'uniform vec3 l13Dir;\n';
      uniforms.l13Dir = sky.lightdir;
    }
    m.onBeforeCompile = function (shader, r) {
      before.call(this, shader, r);
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader =
        'varying vec3 l13P;\n' + shader.vertexShader.replace('#include <project_vertex>', world);
      if (shop)
        shader.vertexShader =
          'attribute vec3 vetrina; varying vec3 telaio;\n' +
          shader.vertexShader.replace(
            '#include <begin_vertex>',
            '#include <begin_vertex>\ntelaio=vetrina;',
          );
      let f = pars + shader.fragmentShader;
      if (layer) {
        // Riduce i dettagli sovrapposti delle vecchie tessiture a bassa risoluzione.
        if (['coppi', 'pietra', 'porfido'].includes(cfg[0]) && m.map && !m.alphaTest) {
          f = f.replace(
            '#include <map_fragment>',
            `
          #ifdef USE_MAP
          diffuseColor*=texture2D(map,vMapUv,4.6);
          #endif`,
          );
        }
        f = f
          .replace(
            '#include <color_fragment>',
            '#include <color_fragment>\n' + surface + (weather ? patches : ''),
          )
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + relief)
          .replace(
            '#include <metalnessmap_fragment>',
            '#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,mat13.b,' +
              (cfg[0] === 'lamiera' ? '.68' : '.26') +
              ');\n',
          )
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal);
      }
      shader.fragmentShader = f
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + sondaGI)
        .replace(
          '#include <opaque_fragment>',
          (reflect
            ? glass + (shop ? vetrina : m.name === 'Finestre di contrada' ? tende : '')
            : leaf
              ? foglie
              : '') +
            (sera ? lucePorte : '') +
            '\n#include <opaque_fragment>',
        );
    };
    m.customProgramCacheKey = () =>
      id +
      '.luco13.' +
      (sera ? (ghisa ? 'lume.' : 'sera.') : '') +
      (layer
        ? cfg[5] + '_' + (weather ? 'patina' : 'base') + (cfg[0] === 'lamiera' ? 'ferro' : '')
        : leaf
          ? 'verde'
          : m.name);
    m.needsUpdate = true;
    n++;
  });
  return n;
}
