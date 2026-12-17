import { BufferAttribute } from 'three';
import { jimmy, valeri } from './parti.js';

// Riferimento locale continuo fra i due battenti. Il traverso e lo
// zoccolo mantengono il materiale del rilievo. Nessuna stanza collidibile.
export function misuraVetri(g) {
  const p = g.attributes.position;
  const dati = new Float32Array(p.count * 3);
  for (let j = 0; j < p.count - 3; j += 4) {
    let lo = Infinity,
      hi = -Infinity;
    for (let i = j; i < j + 4; i++) {
      lo = Math.min(lo, p.getY(i));
      hi = Math.max(hi, p.getY(i));
    }
    if (hi - lo < 1.15) continue;
    const x = p.getX(j),
      z = p.getZ(j);
    const val = Math.hypot(x - 63, z + 143) < 5;
    const bar = Math.hypot(x + 161, z - 117) < 14;
    const b = val ? valeri : bar ? jimmy : [0, 0, 1, 0];
    const dx = p.getX(j + 1) - x,
      dz = p.getZ(j + 1) - z;
    const len = Math.max(0.00001, Math.hypot(dx, dz));
    const ux = bar || val ? b[2] : dx / len,
      uz = bar || val ? b[3] : dz / len;
    for (let i = j; i < j + 4; i++) {
      const u = (p.getX(i) - b[0]) * ux + (p.getZ(i) - b[1]) * uz;
      dati[3 * i] = u;
      dati[3 * i + 1] = p.getY(i) - lo;
      dati[3 * i + 2] = val ? 1 : bar ? (u > 8.69 && u < 15.21 ? 2 : u > 15.21 ? 4 : 5) : 3;
    }
  }
  g.setAttribute('vetrina', new BufferAttribute(dati, 3));
}
export const vetriPars = `
 varying vec3 telaio;
 float cgRandom(float x){return fract(71.33*fract(x*.16227)*fract(x*.12139+3.61));}
 float bordo(float a,float b,float z,float aa){return smoothstep(a-aa,a+aa,z)*(1.-smoothstep(b-aa,b+aa,z));}
 vec3 localeDietro(vec2 uv,vec2 delta,float tipo,float luce){
   vec2 ripiano=uv+2.64*delta;
   float h=ripiano.y;
   float aa=clamp(fwidth(h)+fwidth(ripiano.x),.004,.105);
   vec3 legno=vec3(.17,.068,.023);
   vec3 ambiente=vec3(.119,.082,.052);
   vec2 lastre=fract(ripiano*vec2(1.16,2.3));
   ambiente*=mix(.73,1.,smoothstep(.012,.055,min(lastre.x,lastre.y)));
   float stecca=abs(fract(ripiano.x*.88)-.5);
   float metallo=bordo(.47,.5,stecca,aa);
   vec2 cell=vec2(ripiano.x*6.,(h-1.07)/.322);
   float k=cgRandom(floor(cell.x)+floor(cell.y)*97.+tipo);
   float x=abs(fract(cell.x)-.5),y=fract(cell.y);
   float spalla=.41+k*.26;
   float resto=1.-smoothstep(.29,.39,x);
   float vetro=bordo(.09,spalla,y,aa)*resto+bordo(spalla-.01,spalla+.2,y,aa)*(1.-smoothstep(.092,.121,x));
   float lucido=exp(-66.*abs(x-.135))*(1.-smoothstep(.29,.47,x));
   vec3 bottiglia=mix(vec3(.036,.105,.032),vec3(.123,.041,.013),k);
   bottiglia+=vec3(.41,.329,.207)*bordo(.254,.411,y,aa)*step(.19,k);
   bottiglia+=lucido*vec3(.3,.22,.17);
   vec3 prodotti=mix(ambiente*.49,bottiglia,min(1.,vetro)*smoothstep(.12,.22,k));
   prodotti=mix(prodotti,vec3(.236,.181,.129),max(metallo,1.-smoothstep(.10,.113,y)));
   if(tipo>2.5){
     // Laterali del Jimmy, farmacia e fondi commerciali con espositori differenti.
     vec2 cartoni=fract(ripiano*vec2(4.45,3.43));
     vec3 scatola=mix(vec3(.42,.385,.29),vec3(.118,.22,.161),k);
     scatola*=1.-.61*bordo(.33,.46,cartoni.y,aa);
     if(tipo>3.5)scatola*=vec3(1.,.77,.62);
     prodotti=mix(ambiente*.34,scatola,bordo(.09,.89,cartoni.x,aa)*bordo(.09,.75,cartoni.y,aa));
     if(tipo>4.5)prodotti=mix(vec3(.053,.047,.04),vec3(.31,.219,.134),bordo(.13,.86,fract(ripiano.x*.32),aa));
   }
   float scaffale=bordo(1.07,2.368,h,aa);
   float parete=smoothstep(.025,.052,abs(fract(.176*ripiano.x)-.5));
   ambiente=mix(ambiente,prodotti,scaffale*parete);
   if(tipo<2.5 && abs(ripiano.x-(tipo>1.5?10.32:2.55))<.475){
     float g=abs(fract(ripiano.y*6.75)-.5);
     vec3 lista=mix(vec3(.016,.026,.019),vec3(.51,.48,.329),bordo(.015,.234,g,.098)*bordo(.12,.84,fract(ripiano.x*1.06+.23),aa));
     ambiente=mix(ambiente,lista,bordo(1.27,2.24,h,aa));
   }
   ambiente*=.68+.32*smoothstep(.01,.73,h);
   float soffitto=smoothstep(2.57,2.63,h);
   ambiente=mix(ambiente,vec3(.169,.133,.11),soffitto);
   ambiente=mix(ambiente,vec3(.049,.033,.021),1.-smoothstep(-.05,0.,h));
   vec2 banco=uv+1.58*delta;
   float phase=fract(banco.x*.255+tipo*.12);
   float pos=bordo(.09,.912,phase,aa*.21);
   vec3 noce=legno*(.61+.23*sin(banco.x*58.4));
   noce=mix(noce,vec3(.41,.28,.146),bordo(.944,1.018,banco.y,aa));
   ambiente=mix(ambiente,noce,pos*bordo(0.,1.024,banco.y,aa));
   vec2 lamp=uv+.82*delta;
   float d=abs(fract(lamp.x*.71+.137)-.5);
   float corda=(1.-smoothstep(.003,.008+aa,d))*smoothstep(2.182,2.206,lamp.y);
   float bordoLuce=1.-smoothstep(.01,.018+aa,d+(lamp.y-2.24)*.86);
   float ombra=clamp(corda+bordoLuce*bordo(2.109,2.245,lamp.y,aa),0.,1.);
   ambiente=mix(ambiente,vec3(.035,.025,.021),ombra);
   float disco=(1.-smoothstep(.09,.104+aa,d))*bordo(2.076,2.11,lamp.y,aa);
   float emissione=disco*1.2+.59*exp(-17.*length(vec2(d,lamp.y-2.07)));
   float beam=exp(-9.*d*d)*bordo(.72,2.1,lamp.y,.21);
   ambiente*=mix(vec3(.28,.37,.44),vec3(2.24,1.62,.97),luce*(.61+.63*beam));
   return ambiente+vec3(1.52,.93,.48)*emissione*(.21+.79*luce);
 }`;

export const vetrina = `
  if (telaio.z>.5 && length(vViewPosition)<91.){
    vec3 occhio=normalize(cameraPosition-l13P);
    vec3 tangente=normalize(cross(vec3(0.,1.,0.),l13N));
    float incidenza=max(.084,dot(l13N,occhio));
    vec2 delta=-vec2(dot(tangente,occhio),occhio.y)/incidenza;
    float interno=.23*l13Sole.x+.57*l13Orario;
    vec3 stanza=localeDietro(telaio.xy,delta,telaio.z,interno);
    float sporco=smoothstep(.05,.71,soil13);
    float trasparenza=(.76+.135*sporco)*(1.-smoothstep(.12,.88,fres13));
    trasparenza*=1.-smoothstep(54.,91.,length(vViewPosition));
    outgoingLight=mix(outgoingLight,stanza,trasparenza);
  }`;
