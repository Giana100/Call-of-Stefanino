import * as T from 'three';
import { filato, microSuperficie } from '../render/tessuto.js';
import { VARIANTI } from './Ricette.js';
import { etichetta } from './Etichetta.js';

const varying = 'varying vec3 opP; varying vec4 opK; varying vec2 opUV;\n';
const pigmento = `
#include <color_fragment>
vec2 qm=vec2(opP.z+.784*opP.x,opP.y-.414*opP.x+.229*opP.z);
float sD=floor(opK.a*255.+.5);
vec2 pq=qm/66.;
vec4 poro=texture2D(mollica13,pq),gr=texture2D(mollica13,pq*.32);
float v=poro.a-.5, d=poro.b-.5, vari=gr.a-.5;
float metalD=0.,roughD=.56,ril=0.09;
vec3 tinta=sRGBTransferEOTF(vec4(opK.rgb,1.)).rgb;
float t=smoothstep(.42,.67,gr.a+.22*v);
vec3 mezzo=vec3(.77,.582,.39);
if(sD==1.||sD==2.){
  // Striature lungo l'asse di tornitura.
  float graffio=texture2D(mollica13,vec2(qm.x*.001,qm.y*.0625)).b;
  metalD=sD==1.?.76:.74;
  roughD=.224+.24*graffio;ril=.034;
  tinta*=.94+graffio*.183;
  tinta=mix(tinta,mezzo,.14*smoothstep(.69,.76,poro.a));
}else if(sD==4.||sD==22.){
  float bolle=smoothstep(.59,.81,poro.a+.24*vari+.21*d);
  float dorata=sD==4.?1.:.31;
  tinta*=.96+.36*d+.46*v+.24*vari;
  tinta*=1.-dorata*vec3(.24,.46,.58)*t;
  tinta=mix(tinta,vec3(.092,.024,.005),bolle*.83);
  float farina=texture2D(mollica13,pq*2.86).b;
  tinta=mix(tinta,vec3(.961,.832,.645),smoothstep(.68,.89,farina-v*.28)*.42);
  ril=.31;roughD=.86;
}else if(sD==5.||sD==23.){
  float fat=smoothstep(.596,.66,poro.a+.125*vari+.16*d);
  float vena=sin(qm.y*.21+vari*5.+4.*v+sin(.09*qm.x)*.52);
  tinta*=1.+.24*v+(.03+.04*t)*vena+.11*d;
  if(sD==5.)tinta=mix(tinta,vec3(.91,.71,.58),fat*.86);
  roughD=.402;ril=.162;
}else if(sD==6.){
  float piega=1.-smoothstep(.19,.34,poro.a);
  tinta*=1.+.19*d+.38*v-.39*piega;
  roughD=.524;ril=.18;
}else if(sD==7.||sD==8.||sD==24.){
  roughD=sD==7.?.164:.25;metalD=sD==7.?.225:.053;ril=.011;
  tinta*=1.+.22*vari;
}else if(sD==9.){
  float vera=sin(qm.y*1.371+7.*sin(qm.x*.024)+9.45*vari+v);
  tinta*=.72+.33*sqrt(abs(vera))+.31*vari+.23*t;
  roughD=.469;ril=.127;
}else if(sD==11.){
  roughD=.32;ril=.064;tinta*=1.+.22*v+.21*d;
}else if(sD==12.||sD==18.){
  tinta*=.974+.21*d+.46*vari+.237*v;
  if(sD==12.)tinta*=.86+abs(sin(qm.y*.49+vari*1.53))*.26;
  ril=.162;roughD=.39;
}else if(sD==25.){
  float cera=smoothstep(.34,.75,.5+.63*vari+.33*v);
  tinta=mix(tinta,vec3(.57,.356,.685),.17*cera);
  roughD=.165+.154*cera;ril=.039;
}else if(sD==13.||sD==3.){
  ril=.26;roughD=.754;
}else if(sD==15.){
  tinta=texture2D(stampa13,vec2(opUV.x*3.-2.,opUV.y)).rgb;
  tinta*=.975+.135*d+.072*vari;
  ril=.025;roughD=.55;
}else if(sD==16.||sD==17.){
  tinta=sD==16.?lacca13:avorio13;
  metalD=dorata13;roughD=.34;ril=.05;
}else if(sD==19.||sD==0.){
  roughD=.275;ril=.027;metalD=sD==0.?.27:0.;
}else if(sD==20.){
  tinta*=1.+.22*vari+.26*d+.21*v;
  ril=.127;roughD=.65;
}
tinta*=max(.52,1.+v*.132+d*.096+vari*.137);
diffuseColor.rgb*=tinta;
`;
const finitura = `
float bordo=pow(1.-max(.0,dot(normal,normalize(vViewPosition))),3.3);
if(sD==14.)outgoingLight+=tinta*1.18;
if(sD==7.||sD==8.||metalD>.5||sD==19.||sD==24.){
  vec3 rr=reflect(-normalize(vViewPosition),normal);
  float box13=smoothstep(.27,.41,rr.y)-smoothstep(.55,.75,rr.y);
  float strip=smoothstep(.935,.98,rr.x)*smoothstep(-.51,-.19,rr.y);
  outgoingLight+=mix(vec3(.32,.243,.196),vec3(.84,.915,1.),smoothstep(-.3,.29,rr.y))*(.029+.13*bordo+.49*strip+.21*box13)*(.73+metalD);
}
if(sD==25.){
  vec3 rr=reflect(-normalize(vViewPosition),normal);
  float riflesso=smoothstep(.80,.975,dot(rr,normalize(vec3(-.66,.55,.66))));
  outgoingLight+=vec3(.42,.25,.59)*bordo+tinta*(.16+bordo*.62)+vec3(.88,.74,1.)*riflesso*.38;
}
if(sD==7.)outgoingLight+=tinta*.26+vec3(.065,.09,.112)*bordo;
if(sD==4.||sD==11.||sD==12.)outgoingLight+=tinta*vec3(.17,.119,.084)*bordo;
outgoingLight=outgoingLight/(1.+.391*outgoingLight);
#include <opaque_fragment>
`;
export function finisci(w, level, variante, dimensione) {
  const [label, bg, fg] = VARIANTI[variante];
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 1 });
  m.name = 'DISPENSA™ · ' + label;
  const movimento = new T.Vector4(w.id * 0.41, 0, 0, 0);
  const stampa = etichetta(w, variante, dimensione);
  const unif = {
    mollica13: { value: filato(true) },
    stampa13: { value: stampa },
    lacca13: { value: new T.Color(bg) },
    avorio13: { value: new T.Color(fg) },
    vivo13: { value: movimento },
    dorata13: { value: variante === 8 ? 0.81 : 0.056 },
  };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, unif);
    shader.vertexShader =
      varying +
      'attribute vec4 ricetta;uniform vec4 vivo13;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    opK=ricetta;opP=position;opUV=uv;
    float tipo=floor(ricetta.a*255.+.5);
    if(tipo==8.) transformed.y+=1.3*sin(opP.x*.04+vivo13.x*2.71)+opP.z*clamp(vivo13.y,-.08,.08);
    if(tipo==23.)transformed.x+=max(0.,-opP.z)*.034*sin(vivo13.x*3.59-opP.z*.004)*(.27+vivo13.z);
    if(tipo==10.)transformed.x*=1.-.068*vivo13.w;
    `,
      );
    shader.fragmentShader =
      varying +
      microSuperficie +
      'uniform sampler2D mollica13,stampa13;uniform vec3 lacca13,avorio13; uniform float dorata13;\n' +
      shader.fragmentShader
        .replace('#include <color_fragment>', pigmento)
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalD;')
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor=clamp(roughD+.113*d+.09*v,.154,.97);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\nnormal=microRilievo(normal,pq,ril*(poro.rg*2.-1.),vViewPosition);',
        )
        .replace('#include <opaque_fragment>', finitura);
  };
  m.customProgramCacheKey = () => 'vendemmia15';
  m.addEventListener('dispose', () => stampa?.dispose());
  return { m, movimento, stampa };
}
