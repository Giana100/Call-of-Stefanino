import { Data3DTexture, LinearFilter, RGBAFormat, MathUtils } from 'three';

// LUT 33³ nel dominio della radice quadrata. In questo modo più campioni
// descrivono le basse luci senza troncare le alte luci già compresse.
export function pellicola() {
  const lato = 33,
    table = new Uint8Array(lato ** 3 * 4);
  const smooth = MathUtils.smoothstep;
  let offset = 0;
  for (let i = 0; i < lato; i++)
    for (let j = 0; j < lato; j++)
      for (let k = 0; k < lato; k++) {
        const r = (k / 32) ** 2,
          g = (j / 32) ** 2,
          b = (i / 32) ** 2;
        const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        const ombra = 1 - smooth(y, 0.009, 0.216);
        const sole = smooth(y, 0.2, 0.81);
        const croma = 0.93 - 0.085 * sole - 0.047 * ombra;
        const toni = [
          1.008 - 0.112 * ombra + 0.027 * sole,
          0.998 + 0.007 * sole,
          1.01 + 0.092 * ombra - 0.065 * sole,
        ];
        for (const [c, v] of [r, g, b].entries()) {
          const u = Math.max(0, y + (v - y) * croma);
          const p = u * (1 + 0.118 * (u - 0.18) * (1 - u)) * toni[c];
          table[offset++] = Math.round(255 * Math.sqrt(Math.min(1, p)));
        }
        table[offset++] = 255;
      }
  const t = new Data3DTexture(table, lato, lato, lato);
  t.name = 'Negativo Mugello · 33';
  t.format = RGBAFormat;
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

export const composizione = `
varying vec2 t;
uniform sampler2D immagine;
uniform vec2 vp;
uniform vec4 finitura;
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){
 vec2 dx=vec2(1./vp.x,0.),dy=vec2(0.,1./vp.y);
 vec3 mid=texture2D(immagine,t).rgb;
 vec3 l=texture2D(immagine,t-dx).rgb,r=texture2D(immagine,t+dx).rgb;
 vec3 u=texture2D(immagine,t+dy).rgb,b=texture2D(immagine,t-dy).rgb;
 vec3 lo=min(mid,min(min(l,r),min(u,b))),hi=max(mid,max(max(l,r),max(u,b)));
 float edge=lum(hi-lo);
 vec3 o=mid;
 if(finitura.x>.5&&edge>max(.031,lum(hi)*.104)){
   vec2 gradient=vec2(lum(u-b),lum(l-r));
   float den=max(abs(gradient.x),abs(gradient.y));
   vec2 dir=gradient/(den+.0007)/vp;
   vec3 sub=.5*(texture2D(immagine,t+.48*dir).rgb+texture2D(immagine,t-.48*dir).rgb);
   vec3 span=.5*sub+.25*(texture2D(immagine,t+dir*1.46).rgb+texture2D(immagine,t-dir*1.46).rgb);
   if(lum(span)<lum(lo)||lum(span)>lum(hi))span=sub;
   o=mix(mid,span,smoothstep(.028,.22,den)*.67);
 }
 float gain=finitura.y*(1.-.71*smoothstep(.064,.34,edge))*smoothstep(.009,.14,lum(o));
 vec3 diff=o-(l+r+u+b)*.25;
 o=clamp(o+diff*gain,max(vec3(0.),lo-.014),min(vec3(1.),hi+.014));
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy+floor(finitura.w*25.),vec2(.06711,.005837))));
 o+=(grain-.5)*finitura.z*smoothstep(.045,.32,lum(o));
 gl_FragColor=vec4(o*o,1.);
 #include <colorspace_fragment>
}`;

export const storia = `
uniform highp sampler3D sviluppo;
uniform sampler2D prima;
uniform mat4 indietro;
uniform vec4 lente;
vec3 spalla(vec3 c){
 vec3 bright=max(vec3(0.),c-.413);
 c=min(c,vec3(.413))+.587*bright/(bright+.587);
 return texture(sviluppo,(sqrt(clamp(c,0.,1.))*32.+.5)/33.).rgb;
}
float logZ(float depth){return clamp(log2(1.+depth)/13.,0.,1.);}
vec3 persist(vec3 current,vec2 uv,float z,float motion){
 vec4 old=texture2D(prima,uv);
 float dist=abs(old.a-logZ(z));
 float confidence=(1.-smoothstep(.0036,.011,dist))*(1.-smoothstep(.04,.19,motion));
 // Il confronto di luminanza limita le scie di personaggi e particelle in movimento.
 vec3 d=old.rgb-current;
 float change=max(max(abs(d.r),abs(d.g)),abs(d.b));
 float k=(1.-smoothstep(.024,.20,change))*.71+.095;
 float limit=mix(.121,.043,smoothstep(.003,.05,motion));
 return current+clamp(d,vec3(-limit),vec3(limit))*k*confidence;
}`;
