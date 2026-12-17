import * as T from 'three';
import { filato, microSuperficie } from './tessuto.js';

// Le misure sono in cm e nello spazio di riposo. Il numero dell'entità
// resta stabile fra due snapshot e non dipende dall'ordine degli attori.
const settori = {
  jacket: 1,
  upper: 1,
  head: 2,
  jaw: 3,
  hair: 4,
  fore: 5,
  foreL: 5,
  digits: 5,
  double: 6,
  glasses: 7,
  shoe: 8,
  cap: 9,
  toque: 10,
  hood: 11,
};
export function attributo(g, key, count) {
  const a = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4);
  a.setUsage(T.DynamicDrawUsage);
  g.setAttribute('fisionomia', a);
  return settori[key] ?? 0;
}
export function identita(a, v) {
  let n = Math.imul(((a.serialNo || 0) + 1) ^ (a.type << 16) ^ (a.style << 20), 0x45d9f3b);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  n = (n ^ (n >>> 16)) >>> 0;
  const danni = a.maxHp > 0 ? 1 - T.MathUtils.clamp(a.hp / a.maxHp, 0, 1) : 0;
  v.x = (n & 1023) / 1023;
  v.y = ((n >>> 10) & 1023) / 1023;
  v.z = Math.min(
    1,
    0.09 +
      ((n >>> 20) / 4095) * 0.58 +
      0.33 * danni +
      (a.boss ? 0.095 : 0) +
      Math.min(0.13, (a.stage || 0) * 0.032),
  );
  return v;
}
export function epidermide(mat) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.cuoio13 = { value: filato(true) };
    s.uniforms.ordito13 = { value: filato() };
    const pars = 'varying vec3 riposo13; varying vec4 tratti13;\n';
    s.vertexShader =
      pars +
      'attribute vec4 fisionomia;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     riposo13=position;
     tratti13=fisionomia;
     float parte=floor(fisionomia.w);
     tratti13.w=parte;
     float f=fisionomia.x-.5,g=fisionomia.y-.5;
     if(parte==1.){
       transformed.x*=1.+.091*f;
       transformed.z*=1.+.148*f;
     }
     if(parte==2.||parte==3.){
       float y=position.y-(parte==3.?6.27:0.);
       float meta=smoothstep(1.2,6.,abs(position.x));
       transformed.x*=1.+(.155*f+.112*g)*meta*(1.-smoothstep(-5.,.2,y));
       if(parte==2.){
         float bocca=fract(fisionomia.w)*smoothstep(7.05,8.11,-y)*smoothstep(6.,8.4,position.z)*(1.-smoothstep(3.1,4.8,abs(position.x)));
         transformed.y-=bocca*8.96;
         transformed.z+=bocca*(y+6.27)-4.35*bocca*bocca;
         float naso=exp(-.77*position.x*position.x-.39*(y+3.)*(y+3.))*smoothstep(7.,9.,position.z);
         transformed.z+=1.09*g*naso;
         float sopracciglio=smoothstep(7.,8.9,position.z)*exp(-2.8*(y-1.75)*(y-1.75));
         transformed.y+=sopracciglio*(.52*g+.27*sign(position.x)*f);
       }
     }
     if(parte==4.){
       float calvizie=smoothstep(.65,.91,fisionomia.y);
       transformed.xz*=1.-.175*calvizie;
       transformed.y+=.46*max(g,0.)-1.24*calvizie;
       transformed.x+=(f-.03)*smoothstep(6.5,11.,position.y)*1.76;
       transformed.y+=.71*f*sin(position.x*.61+position.z*.419);
     }
   `,
      );
    s.fragmentShader =
      pars +
      'uniform sampler2D cuoio13,ordito13;\n' +
      microSuperficie +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    vec3 b13=riposo13;
    float zona13=tratti13.w, decad13=tratti13.z;
    vec2 caso13=tratti13.xy;
    bool cute13=zona13==2.||zona13==3.||zona13==5.||zona13==6.;
    bool barba13=zona13==2.||zona13==3.;
    bool capelli13=zona13==4.;
    b13.y-=(zona13==3.?6.27:0.);
    vec2 q13=vec2(b13.x+.464*b13.z,b13.y-.251*b13.z)+.36*vec2(sin(b13.y*.34),sin(.31*b13.x));
    vec2 uv13=q13*(cute13?.138:.085)+caso13;
    vec4 filo13=texture2D(ordito13,uv13);
    vec4 pori13=texture2D(cuoio13,uv13);
    vec4 orma13=texture2D(cuoio13,q13*.036+caso13.yx);
    vec4 tess13=cute13?pori13:filo13;
    float sporco13=smoothstep(.59-.215*decad13,.807-.178*decad13,.59*orma13.a+.28*pori13.a+.13*pori13.b);
    float fibra13=.809+.343*tess13.b;
    float ruvido13=.847+(tess13.a-.5)*.26;
    float rilievo13=.89;
    if(cute13){
       diffuseColor.rgb*=mix(vec3(.82,.866,.933),vec3(1.184,1.069,.985),caso13.y);
       diffuseColor.rgb*=mix(vec3(1.),vec3(.693,.765,.746),decad13);
       ruvido13-=.219;
       rilievo13=.619;
       if(barba13){
         float sinistra=caso13.x>.5?1.:-1.;
         float guancia=smoothstep(.3,4.,b13.z)*(1.-smoothstep(-3.,1.5,b13.y));
         float peli=guancia*smoothstep(.0,3.,abs(b13.x))*smoothstep(-7.,-3.,-b13.y-8.+.39*abs(b13.x)+2.9*pori13.a);
         float barba=smoothstep(.46,.82,caso13.x);
         diffuseColor.rgb*=1.-peli*barba*(.14+.68*pori13.b);
         float fessura=b13.x*sinistra-3.47+.21*b13.y+1.04*(orma13.a-.5)+.34*sin(3.*pori13.a);
         float taglio=1.-smoothstep(.02,.26,abs(fessura));
         taglio*=guancia*decad13*(1.-smoothstep(2.,4.,abs(b13.y+3.4)));
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.079,.012,.014),taglio);
         float riga=sin(7.2*b13.y+.31*b13.x+.62*sin(b13.x*.97)+pori13.a);
         diffuseColor.rgb*=1.-.187*smoothstep(.64,.99,riga)*smoothstep(3.,5.3,b13.y)*smoothstep(4.,8.,b13.z);
         float saliva=smoothstep(8.9,9.6,b13.z)*(1.-smoothstep(1.,3.,abs(b13.y+7.)));
         ruvido13-=.367*saliva;
         sporco13*=1.-.89*saliva;
       }
    }else if(capelli13){
       float ciocca=sin(b13.x*15.+b13.z*6.+b13.y*2.3+6.2*pori13.a);
       fibra13*=.67+.64*pori13.a+.21*ciocca;
       ruvido13-=.225;
       float cenere=smoothstep(.48,.97,caso13.y)*smoothstep(.32,.76,pori13.a+.137*ciocca);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.21,.195),cenere*.684);
       sporco13*=.26;
    }else if(zona13==7.){
       ruvido13=.136;
       rilievo13=.08;
       sporco13*=.12;
       float banda=smoothstep(.73,.94,cos(b13.y*1.47+.57*b13.x+.55*b13.z));
       diffuseColor.rgb+=vec3(.07,.094,.098)*banda;
    }else{
       float piega=sin(.91*q13.y+1.71*sin(.283*q13.x+.48*b13.z)+1.02*orma13.a);
       fibra13*=.968+.144*piega;
       if(zona13==1.){
         vec2 riga=abs(fract((q13-.08*b13.z)*.202+caso13)-.5);
         float scacchi=step(.43,caso13.x)*(1.-smoothstep(.011,.086,min(riga.x,riga.y)));
         float fascia=step(.81,caso13.y)*(1.-smoothstep(.07,.12,riga.y));
         fibra13*=.927+.397*scacchi+.32*fascia;
         diffuseColor.rgb*=mix(vec3(.82,.916,1.05),vec3(1.186,1.095,.82),caso13.y);
       }
       if(zona13==8.) ruvido13-=.25;
       if(zona13==9.||zona13==10.||zona13==11.){
         float cucito=sin(16.*atan(b13.z,b13.x)+sin(.52*b13.y));
         fibra13*=1.-.346*smoothstep(.932,.998,cucito);
         sporco13*=.52;
       }
    }
    diffuseColor.rgb*=fibra13;
    vec3 morchia13=mix(vec3(.067,.041,.024),vec3(.091,.016,.011),smoothstep(.32,.73,decad13+.39*(pori13.a-.5)));
    diffuseColor.rgb=mix(diffuseColor.rgb,morchia13,sporco13*(.483+.42*decad13));
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(ruvido13-.142*sporco13,.124,.971);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
    #include <normal_fragment_maps>
    normal=microRilievo(normal,uv13,(tess13.rg-.5)*rilievo13,vViewPosition);
    `,
        );
  };
  mat.customProgramCacheKey = () => 'luco13.infezione';
}
