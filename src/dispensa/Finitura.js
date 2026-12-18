import * as T from 'three';
import { creaLivello, curvaVino, sezioneVertici } from './Livello.js';
import { micro } from './Satinatura.js';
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
vec2 uvAtelier=qm/119.;
vec2 difNorm=vec2(0.);
float occl=1.;
bool forno=sD==4.||sD==22.||sD==33.;
bool acciaio=sD==1.||sD==2.||sD==28.||sD==31.;
bool organismo=forno||sD==5.||sD==6.||sD==32.||sD==29.;
bool legno=sD==9.;
if(dettagli18 && (acciaio || organismo || legno)){
  bool venaL=legno && opK.r>.49;
  vec2 cella=legno?(venaL?vec2(0.):vec2(1.,0.)):acciaio?vec2(0.,1.):vec2(1.);
  uvAtelier=qm/(legno?vec2(233.,141.):acciaio?vec2(162.,83.):sD==22.?vec2(57.):sD==32.?vec2(24.):vec2(86.));
  vec2 par=.5*(cella+.01172+fract(uvAtelier)*.97656);
  vec2 dx=dFdx(uvAtelier)*.48828,dy=dFdy(uvAtelier)*.48828;
  vec3 te=textureGrad(superficie18,par,dx,dy).rgb;
  vec4 arm=textureGrad(rugosita18,par,dx,dy);
  difNorm=(textureGrad(normali18,par,dx,dy).ra*2.-1.)*(legno?.69:acciaio?.17:forno?.39:.26);
  occl=mix(1.,arm.r,legno?.71:acciaio?.31:.59);
  float reflectance=dot(te,vec3(.21,.72,.07));
  if(legno) {
    tinta=mix(tinta,tinta*clamp(.35+te*2.5,vec3(.26),vec3(1.42)),.89);
    tinta*=.48+1.52*arm.a;
  } else if(acciaio)tinta*=.903+.203*reflectance;
  else tinta*=mix(.65,1.14,arm.a);
  d+=.42*(arm.g-.5); v+=.30*(arm.a-.58);
}
if(sD==1.||sD==2.||sD==28.){
  // Striature lungo l'asse di tornitura.
  float graffio=texture2D(mollica13,vec2(qm.x*.001,qm.y*.0625)).b;
  metalD=sD==1.?.84:sD==28.?.53:.8;
  roughD=(sD==28.?.38:.201)+.223*graffio;ril=.034;
  tinta*=.94+graffio*.183;
  tinta=mix(tinta,mezzo,.14*smoothstep(.69,.76,poro.a));
}else if(forno){
  float bolle=smoothstep(.59,.81,poro.a+.24*vari+.21*d);
  float dorata=sD==4.?1.:sD==33.?.05:.24;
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
  tinta*=.86+.164*sqrt(abs(vera))+.24*vari+.13*t;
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
}else if(sD==15.||sD==31.){
  tinta=texture2D(stampa13,opUV).rgb;
  tinta*=.975+.135*d+.072*vari;
  ril=.026;roughD=.461;
  if(sD==31.){
    metalD=.47+.29*tinta.r;
    roughD=.36-.165*tinta.r;
    difNorm+=clamp(vec2(dFdx(tinta.r),dFdy(tinta.r)),vec2(-.66),vec2(.66))*.37;
  }
}else if(sD==26.) {
  roughD=.112;metalD=.063;ril=.004;
}else if(sD==27.||sD==30.) {
  tinta*=.96+vari*.244;
  roughD=.133;metalD=.016;ril=.014;
}else if(sD==29.||sD==10.||sD==21.){
  float fibra=texture2D(mollica13,vec2(qm.x*.028,qm.y*.22)).b;
  tinta*=.94+.18*fibra+.13*v+(sD==29.?.32:.14)*d;
  roughD=sD==21.?.539:.729;ril=sD==10.?.073:.174;
}else if(sD==32.){
  float solco=sin(.76*qm.x+6.7*v+.37*qm.y);
  tinta*=.98+.27*solco+.355*vari+.29*d;
  roughD=.319;ril=.272;
}else if(sD==34.||sD==35.||sD==36.){
  tinta*=.98+.31*d+.23*v+.25*vari;
  roughD=sD==36.?.63:.311;ril=sD==34.?.16:.093;
  if(sD==35.)tinta=mix(tinta,vec3(.48,.21,.04),smoothstep(.63,.79,gr.a+.29*d)*.69);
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
if(sD!=15.&&sD!=31.) occl*=1.-.45*opUV.x;
diffuseColor.rgb*=tinta*occl;
`;
const finitura = `
float bordo=pow(1.-max(.0,dot(normal,normalize(vViewPosition))),3.3);
if(sD==14.)outgoingLight+=tinta*1.18;
if(sD==7.||sD==8.||metalD>.5||sD==19.||sD==24.){
  vec3 rr=reflect(-normalize(vViewPosition),normal);
  float box13=smoothstep(.27,.41,rr.y)-smoothstep(.55,.75,rr.y);
  float strip=smoothstep(.935,.98,rr.x)*smoothstep(-.51,-.19,rr.y);
  outgoingLight+=mix(vec3(.32,.243,.196),vec3(.84,.915,1.),smoothstep(-.3,.29,rr.y))*(.017+.08*bordo+.318*strip+.144*box13)*(.73+metalD);
}
if(sD==25.){
  vec3 rr=reflect(-normalize(vViewPosition),normal);
  float riflesso=smoothstep(.80,.975,dot(rr,normalize(vec3(-.66,.55,.66))));
  outgoingLight+=vec3(.42,.25,.59)*bordo+tinta*(.16+bordo*.62)+vec3(.88,.74,1.)*riflesso*.38;
}
if(sD==7.)outgoingLight+=tinta*.26+vec3(.065,.09,.112)*bordo;
if(organismo||sD==11.||sD==12.||sD==23.||sD==34.||sD==35.) {
  float rim=1.-abs(dot(normal,normalize(vViewPosition)));
  outgoingLight+=tinta*vec3(.228,.125,.073)*rim*rim*.83;
}
if(sD==26.||sD==27.||sD==30.||sD==23.||sD==34.||sD==35.){
  vec3 rd=reflect(-normalize(vViewPosition),normal);
  float fascia=smoothstep(.46,.56,rd.y)-smoothstep(.653,.769,rd.y);
  float finestra=(1.-smoothstep(.018,.108,abs(rd.x+.59)))*smoothstep(-.34,.28,rd.y);
  float risalto=(fascia*.37+finestra*.77+bordo*.47);
  if(sD==26.){
    diffuseColor.a=clamp(.097+.51*bordo+risalto*.74,.10,.87);
    outgoingLight=tinta*(.68+.14*rd.y)+vec3(.93,.965,1.)*risalto;
  } else {
    outgoingLight+=tinta*(sD==27.?.245:.045)+vec3(.98,.90,.78)*risalto*(sD==30.?.74:sD==27.?.467:.124);
  }
}
outgoingLight=outgoingLight/(1.+.391*outgoingLight);
#include <opaque_fragment>
`;
export function finisci(w, level, variante, dimensione) {
  const [label, bg, fg] = VARIANTI[variante];
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 1 });
  m.name = 'DISPENSA™ · ' + label;
  const movimento = new T.Vector4(w.id * 0.41, 0, 0, 0);
  const stampa = etichetta(w, variante, dimensione);
  const livello =
    w.key === 'vinsanto' && (level === 3 || level === 0 || level === 1) ? creaLivello() : null;
  const unif = {
    ...livello,
    ...micro,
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
      (livello ? sezioneVertici : '') +
      'attribute vec4 ricetta;uniform vec4 vivo13;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    opK=ricetta;opP=position;opUV=uv;
    // Le parti aderenti sono animate sul nodo di montaggio comune.
    // La sola deformazione libera è quella del menisco interno.
    float tipo=floor(ricetta.a*255.+.5);
    ${livello ? curvaVino : ''}
    if(tipo==8.) transformed.y+=.51*sin(opP.x*.04+vivo13.x*2.71);
    `,
      );
    shader.fragmentShader =
      varying +
      microSuperficie +
      'uniform sampler2D mollica13,stampa13,superficie18,normali18,rugosita18;uniform bool dettagli18;uniform vec3 lacca13,avorio13; uniform float dorata13;\n' +
      shader.fragmentShader
        .replace('#include <color_fragment>', pigmento)
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=metalD;')
        .replace(
          '#include <roughnessmap_fragment>',
          'float roughnessFactor=clamp(roughD+.113*d+.09*v,.154,.97);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          '#include <normal_fragment_maps>\nnormal=microRilievo(normal,pq,ril*(poro.rg*2.-1.)+difNorm,vViewPosition);' +
            (livello
              ? `\nvec3 macchia18=cross(dFdx(vViewPosition),dFdy(vViewPosition));if(sD==27. && dot(macchia18,macchia18)>1.e-18)normal=normalize(macchia18);`
              : ''),
        )
        .replace('#include <opaque_fragment>', finitura);
  };
  m.customProgramCacheKey = () => (livello ? 'dispensa18.riserva' : 'dispensa18.inox');
  m.addEventListener('dispose', () => stampa?.dispose());
  return { m, movimento, stampa, livello };
}
