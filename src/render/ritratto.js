import { filato, microSuperficie } from './tessuto.js';

// Tag conservati quando il sarto riunisce il guardaroba e le espressioni
// nel singolo draw dello scheletro. Il ritratto usa le stesse finiture.
export const INDUMENTO = 0,
  MANICA = 1,
  PELLE = 2,
  OCCHIO = 3,
  RIFLESSO = 4,
  CAPELLI = 5,
  DENTI = 6,
  LENTE = 7,
  TESSUTO = 8;

export function ritratto(s, zona = null) {
  const intero = zona === null;
  s.uniforms.epidermide13 = { value: filato(true) };
  s.uniforms.filato13 = { value: filato() };
  const pars = 'varying vec3 ritratto13; varying float zona13;\n';
  s.vertexShader =
    pars +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n' +
        (intero
          ? 'ritratto13=(position-vec3(0.,.738,0.))*100.;zona13=zona;'
          : 'ritratto13=position;zona13=' + zona + '.0;'),
    );
  s.fragmentShader =
    pars +
    'uniform sampler2D epidermide13,filato13;\n' +
    microSuperficie +
    s.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    float regione13=floor(zona13+.5);
    bool pelle13=regione13==2.,occhio13=regione13==3.,peli13=regione13==5., lente13=regione13==7.;
    vec3 p13=ritratto13;
    vec2 uv13=vec2(p13.x+.456*p13.z,p13.y-.346*p13.z);
    uv13+=.062*sin(p13.yx*1.06+p13.z*.619);
    uv13/=pelle13?6.85:11.528;
    vec4 derma13=texture2D(epidermide13,uv13);
    vec4 tela13=texture2D(filato13,uv13);
    vec4 tess13=pelle13?derma13:tela13;
    float distanza13=length(fwidth(p13));
    float macro13=1.-smoothstep(.117,.61,distanza13);
    float pori13=derma13.b-.54;
    float umido13=0.;
    float solco13=.928;
    if(pelle13){
      vec4 secondo=texture2D(epidermide13,uv13*.327+.19);
      float viso=smoothstep(3.2,7.3,p13.z);
      float lentiggini=smoothstep(.67,.737,derma13.a)*smoothstep(.55,.61,secondo.a)*macro13;
      float naso=exp(-.39*p13.x*p13.x-.229*(p13.y+3.7)*(p13.y+3.7));
      float labbra=(1.-smoothstep(.23,.74,abs(p13.y+7.07-.025*p13.x*p13.x)))*(1.-smoothstep(2.13,2.84,abs(p13.x)));
      float fronte=exp(-.14*(p13.y-4.1)*(p13.y-4.1));
      float piega=sin(p13.y*10.2-.187*p13.x*p13.x+.521*sin(p13.x*1.7)+1.225*derma13.a);
      float rose=secondo.a-.52;
      diffuseColor.rgb*=1.+vec3(.187,.285,.236)*pori13*macro13+vec3(.143,.207,.237)*rose-vec3(.267,.428,.546)*lentiggini;
      diffuseColor.rgb*=1.-.116*smoothstep(.8,.993,piega)*fronte*macro13*viso;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.986,.849,.823),labbra*viso);
      diffuseColor.rgb*=.756+.244*smoothstep(-17.,-11.,p13.y);
      umido13=(.196*naso+.15*fronte+.32*labbra)*viso;
      solco13=.593;
    }else if(peli13){
      float ciocche=sin(p13.x*38.8+p13.y*10.24+13.*p13.z+7.8*derma13.a);
      diffuseColor.rgb*=1.+(.566*(derma13.a-.48)+.237*ciocche)*macro13;
      solco13=.56;
    }else if(occhio13||regione13==4.||lente13||regione13==6.){
      solco13=0.;
    }else{
      float piega=sin(1.136*p13.y+1.12*sin(.376*p13.x+.312*p13.z)+.51*derma13.a);
      float traccia=smoothstep(.58,.825,tela13.a+.039*piega);
      diffuseColor.rgb*=1.+.391*(tela13.b-.51)+.083*piega*macro13;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.083,.06,.044),traccia*.276);
    }
  `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
    #include <roughnessmap_fragment>
    if(pelle13)roughnessFactor=clamp(.638-umido13+.229*pori13,.222,.817);
    if(occhio13||lente13)roughnessFactor=.113;
    if(peli13)roughnessFactor=.58;
    if(regione13==6.)roughnessFactor=.314;
  `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
    #include <normal_fragment_maps>
    normal=microRilievo(normal,uv13,(tess13.rg-.5)*solco13,vViewPosition);
  `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
    vec3 al13=normalize(vViewPosition);
    float bordo13=1.-abs(clamp(dot(al13,normal),-1.,1.));
    if(occhio13||lente13){
      vec3 raggi=reflect(-al13,normal);
      float fascia=smoothstep(-.12,.26,raggi.y);
      float cielo=.34+.66*fascia;
      float colpo=pow(max(0.,dot(raggi,normalize(vec3(-.45,.48,.74)))),54.);
      float riflesso=cielo*(.092+.34*bordo13*bordo13)+.83*colpo;
      vec3 ambiente13=(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse);
      outgoingLight+=vec3(.71,.882,1.)*riflesso*(lente13?.72:.54)*clamp(.06+5.7*length(ambiente13),.063,1.);
    }
    if(regione13==4.)outgoingLight+=vec3(.21,.216,.20);
    if(pelle13)outgoingLight+=vec3(.214,.097,.063)*diffuseColor.rgb*bordo13*bordo13;
    #include <opaque_fragment>
  `,
      );
}
export function primoPiano(mat, zona) {
  mat.userData.ritratto = zona;
  mat.onBeforeCompile = (s) => ritratto(s, zona);
  mat.customProgramCacheKey = () => 'luco13.viso.' + zona;
  return mat;
}
