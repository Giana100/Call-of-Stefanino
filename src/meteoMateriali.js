import { Vector4 } from 'three';
// Stato condiviso fra le superfici originali e i settori caricati dopo l'avvio.
// Non cambiamo i parametri PBR del GLB quando inizia una partita.
const version = 'luco.temporale.6';
const numbers = [
  'tempoLuco',
  'notteLuco',
  'rovinaLuco',
  'bagnatoLuco',
  'rovescioLuco',
  'energiaLuco',
  'incuboLuco',
  'ventoLuco',
];
const declarations = 'varying vec3 paeseP; uniform float ' + numbers.join(',') + ';\n';
const noise = `
// Proiezione sul piano dominante. La somma x+z annullerebbe la larghezza
// delle facciate a 45 gradi, stirando le crepe fino ai bordi del fabbricato.
vec2 profiloBorgo(vec3 p){
 vec3 n=abs(cross(dFdx(p),dFdy(p)));
 return vec2((n.x>n.z?p.z:p.x),p.y);
}
float granaBorgo(vec2 x){
 vec3 v=fract(vec3(x.xyx)*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float nubeBorgo(vec2 x){
 vec2 k=floor(x),t=fract(x);
 t=t*t*(3.-2.*t);
 return mix(mix(granaBorgo(k),granaBorgo(k+vec2(1.,0.)),t.x),
 mix(granaBorgo(k+vec2(0.,1.)),granaBorgo(k+1.),t.x),t.y);
}
`;
const pavimento = `
float piscina=0.;
if(bagnatoLuco+rovinaLuco>.001){
 vec2 p=paeseP.xz;
 float r=nubeBorgo(p*vec2(.56,.84)+3.2);
 float macchia=.58*r+.27*nubeBorgo(p*1.8)+.15*nubeBorgo(p*6.);
 piscina=smoothstep(.45,.68,macchia+.116*bagnatoLuco)*bagnatoLuco;
 roughnessFactor=mix(roughnessFactor,.12+.13*r,piscina);
 diffuseColor.rgb*=1.-.44*bagnatoLuco-.19*piscina;
 vec2 a=p*.74;
 float crepa=abs(nubeBorgo(a+vec2(.25*nubeBorgo(5.*a),.3*macchia))-.5);
 float paura=1.-smoothstep(.002,.012+.007*length(fwidth(a)),crepa);
 diffuseColor.rgb*=1.-.78*paura*smoothstep(.48,.75,r)*smoothstep(.26,.7,rovinaLuco);
}
`;
const riflesso = `
if(piscina>.012){
 float anello=0.;
 if(rovescioLuco>.05 && length(vViewPosition)<27.){
   vec2 u=paeseP.xz*3.06;
   vec2 id=floor(u);
   float seed=granaBorgo(id);
   vec2 offset=fract(u)-.372-.256*vec2(seed,granaBorgo(id.yx-34.13));
   float dist=length(offset);
   float t=fract(tempoLuco*(1.21+.39*seed)+seed*39.4);
   float x=dist-.36*t;
   anello=sin(104.*x)*exp(-abs(49.*x))*(1.-t)*smoothstep(0.,.052,dist);
   anello*=rovescioLuco*(1.-smoothstep(4.,27.,length(vViewPosition)));
   vec2 grad=anello*offset/max(dist,.01);
   normal=normalize(normal+(viewMatrix*vec4(grad.x,0.,grad.y,0.)).xyz*.243);
 }
 vec3 r=normalize(inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix));
 vec2 q=paeseP.xz*vec2(5.1,2.6);
 float sottile=nubeBorgo(q+tempoLuco*.17)+.219*anello;
 float f=.057+.39*pow(max(.0,1.-abs(dot(normalize(vViewPosition),normal))),2.6);
 float skyline=.21+.075*sin(r.x*7.+r.z*5.)+.063*sin(21.*r.z)+.12*(sottile-.5);
 vec3 refl=mix(vec3(.022,.029,.041),lucoRiflesso,smoothstep(skyline-.16,skyline+.17,r.y));
 float incidenza=pow(max(0.,dot(r,lucoRaggio)),64.);
 refl+=vec3(.51,.56,.62)*(incidenza+.173*abs(anello));
 outgoingLight=mix(outgoingLight,refl,clamp((f+.073*sottile)*piscina,0.,.58));
}
`;
const facciate = `
if(rovinaLuco>.01){
 vec2 p=profiloBorgo(paeseP);
 float fumo=nubeBorgo(p*vec2(.683,.35));
 float g=nubeBorgo(p*1.45);
 float n=nubeBorgo(p*6.7);
 float pat=.54*fumo+.31*g+.15*n;
 float danno=smoothstep(.89-.44*rovinaLuco,.984-.42*rovinaLuco,pat);
 float fil=abs(nubeBorgo(vec2(p.x+g*.24+.075*n,p.y*.38+.085*n))-.52);
 float taglio=(1.-smoothstep(.004,.014+.013*length(fwidth(p)),fil))*smoothstep(.29,.72,fumo);
 diffuseColor.rgb*=1.-rovinaLuco*(.26*fumo+.56*danno);
 diffuseColor.rgb*=1.-.86*taglio*smoothstep(.07,.48,rovinaLuco);
 if(rovinaLuco>.37){
   vec2 giunto=p*vec2(3.2,8.0);giunto.x+=floor(giunto.y)*.5;
   vec2 piede=abs(fract(giunto)-.5);
   float malta=smoothstep(.394,.49,max(piede.x,piede.y));
   float blocco=.52+.36*granaBorgo(floor(giunto));
   vec3 laterizio=mix(vec3(.239,.088,.043)*blocco,vec3(.18,.148,.11),malta);
   float scaglia=smoothstep(.78,.854,pat+.18*rovinaLuco+.067*n);
   diffuseColor.rgb=mix(diffuseColor.rgb,laterizio,.73*scaglia*smoothstep(.39,.83,rovinaLuco));
 }
}
`;
const vetri = `
if(notteLuco>.001){
 vec2 cell=profiloBorgo(paeseP);
 float idLuce=granaBorgo(floor(cell/vec2(3.7,3.24)));
 float t=.94+.06*sin(tempoLuco*9.+idLuce*28.);
 #if defined(LUCO_AUTO) || defined(LUCO_NEGOZIO)
 float lamp=0.;
 #else
 float lamp=smoothstep(.74,.80,idLuce)*energiaLuco;
 if(lucoFinestra.w!=0.){
    vec3 v=paeseP-lucoFinestra.xyz;
    if(dot(v,v)<abs(lucoFinestra.w)) lamp=lucoFinestra.w>0.?1.16:0.;
 }
 #endif
 float windowMask=smoothstep(.015,.066,diffuseColor.b)*(1.-smoothstep(.147,.32,diffuseColor.r));
 outgoingLight+=windowMask*lamp*t*vec3(.79,.34,.092);
 if(rovinaLuco>.04){
   vec2 pane=cell*vec2(.725,.681);
   float chance=granaBorgo(floor(pane));
   float seed=granaBorgo(floor(pane)+vec2(5.3,-2.61));
   vec2 st=fract(pane)-vec2(.21+.57*seed,.27+.43*fract(chance*3.63));
   st.y*=.77+.48*seed;
   float rd=length(st);
   float zz=atan(st.y,st.x+.0001)+seed*13.671;
   float chiave=nubeBorgo(st*24.+seed*33.);
   float raggio=fract(zz*(.956+.674*seed)+chance+.068*chiave+.19*nubeBorgo(st*4.));
   float bordo=abs(rd-.09-.16*seed+.05*sin(zz*4.)+.056*chiave);
   float rete=max((1.-smoothstep(.001,.006,bordo))*smoothstep(.39,.56,chiave),1.-smoothstep(.004,.025,min(raggio,1.-raggio)));
   float rotto=smoothstep(1.-.38*rovinaLuco,1.09-.37*rovinaLuco,chance)*(1.-smoothstep(.13,.32+.11*seed,rd));
   outgoingLight=mix(outgoingLight,vec3(.009,.011,.016),rotto*(1.-smoothstep(.04,.061,rd+.019*cos(zz*6.)+.041*chiave)));
   outgoingLight+=vec3(.099,.124,.166)*rotto*rete;
   outgoingLight*=1.-.43*rovinaLuco;
 }
}
`;
const auto = `
if(rovinaLuco>.04){
 vec2 st=vec2(paeseP.x+paeseP.y,paeseP.z-paeseP.y);
 float macchia=nubeBorgo(st*3.)+.33*nubeBorgo(st*31.);
 float rust=smoothstep(.96-.41*rovinaLuco,1.09-.36*rovinaLuco,macchia);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.162,.052,.025),rust*.91);
 roughnessFactor=mix(roughnessFactor,.94,rust);
}
`;
const vegetazione = `
if(incuboLuco>.001){
 float fluorescenza=.5+.5*sin(paeseP.y*3.7+paeseP.x+2.6*tempoLuco+paeseP.z*.36);
 outgoingLight*=vec3(1.,1.-.27*incuboLuco,1.);
 outgoingLight+=vec3(.094,.004,.023)*pow(fluorescenza,7.)*(.22+.78*nubeBorgo(paeseP.xz*3.))*incuboLuco;
}
`;
const oscillazione = `
vec3 pLuco = transformed;
#ifdef USE_INSTANCING
 vec3 baseLuco=instanceMatrix[3].xyz;
 float forzaLuco=smoothstep(.043,.86,transformed.y);
 float vsLuco=sin(tempoLuco*2.5+baseLuco.z*.41+baseLuco.x*.36);
 transformed.x+=forzaLuco*(.0083+.034*ventoLuco)*vsLuco;
 transformed.z+=forzaLuco*(.0034+.014*ventoLuco)*cos(tempoLuco*1.37+baseLuco.z*.41);
 pLuco=(instanceMatrix*vec4(transformed,1.)).xyz;
#endif
paeseP=(modelMatrix*vec4(pLuco,1.)).xyz;
`;
export function aggiornaMateriali(engine) {
  const u = Object.fromEntries(numbers.map((key) => [key, { value: 0 }]));
  u.lucoFinestra = { value: new Vector4(0, 0, 0, 0) };
  u.lucoRiflesso = engine.skyMat.uniforms.horizon;
  u.lucoRaggio = engine.skyMat.uniforms.lightdir;
  const seen = new Set();
  engine.model.traverse((o) => {
    const m = o.material;
    if (!o.isMesh || !m?.isMeshStandardMaterial || seen.has(m)) return;
    seen.add(m);
    const strada = ['Strade', 'Marciapiedi', 'Sentieri', 'Parcheggi', 'Piazze'].includes(m.name);
    const muro = [
      'Intonaco',
      'Calce',
      'Sasso',
      'Pietre',
      'Pietra a vista',
      'Laterizio',
      'Muratura',
      'Annessi',
    ].includes(m.name);
    const vetro = ['Serramenti', 'Vetro botteghe', 'Cristalli auto'].includes(m.name);
    const vernice = m.name === 'Vernice auto';
    const albero = ['Alberi', 'Erbe', 'Siepe'].includes(m.name);
    if (!strada && !muro && !vetro && !vernice && !albero) return;
    const precedente = m.onBeforeCompile,
      key = m.customProgramCacheKey();
    m.onBeforeCompile = function (shader, renderer) {
      precedente.call(this, shader, renderer);
      Object.assign(shader.uniforms, u);
      shader.vertexShader =
        declarations +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          (albero ? oscillazione : 'paeseP=(modelMatrix*vec4(transformed,1.)).xyz;\n') +
            '#include <project_vertex>',
        );
      shader.fragmentShader =
        declarations +
        noise +
        '\nuniform vec3 lucoRiflesso,lucoRaggio; uniform vec4 lucoFinestra;\n' +
        shader.fragmentShader
          .replace(
            '#include <metalnessmap_fragment>',
            (strada ? pavimento : muro ? facciate : vernice ? auto : '') +
              '\n#include <metalnessmap_fragment>',
          )
          .replace(
            '#include <opaque_fragment>',
            (strada
              ? riflesso
              : vetro
                ? m.name === 'Cristalli auto'
                  ? '\n#define LUCO_AUTO\n' + vetri
                  : m.name === 'Vetro botteghe'
                    ? '\n#define LUCO_NEGOZIO\n' + vetri
                    : vetri
                : albero
                  ? vegetazione
                  : '') + '\n#include <opaque_fragment>',
          );
      if (strada)
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <fog_fragment>',
          '#include <fog_fragment>\ngl_FragColor.a=1.+piscina;',
        );
    };
    // Nell'HDR il valore oltre uno è una maschera di riflessione.
    m.customProgramCacheKey = () => key + '.' + version + '.' + m.name;
    m.needsUpdate = true;
  });
  return u;
}
