import * as T from 'three';
const noise = `
float fr(vec2 v){vec3 p3=fract(v.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float campo(vec2 st){
 vec2 a=floor(st),b=fract(st);b=b*b*(3.-2.*b);
 return mix(mix(fr(a),fr(a+vec2(1.,0.)),b.x),mix(fr(a+vec2(0.,1.)),fr(a+1.),b.x),b.y);
}
float banda(vec2 v){
 mat2 m=mat2(1.7,1.4,-1.4,1.7);
 float r=.53*campo(v); v=m*v;
 r+=.267*campo(v);v=m*v;
 r+=.133*campo(v);v=m*v;
 return r+.07*campo(v);
}
`;
// Il disco solare scende oltre l'orizzonte. La luna guida poi la luce direzionale.
export function preparaCielo(sky) {
  const u = sky.uniforms;
  Object.assign(u, {
    meteo: { value: new T.Vector4() },
    astro: { value: new T.Vector3() },
    folgore: { value: 0 },
  });
  sky.fragmentShader = `
 varying vec3 p;
 uniform vec3 zenith,horizon,lightdir,glow,astro;
 uniform vec4 meteo;
 uniform float folgore;
 ${noise}
 void main(){
 vec3 d=normalize(p);
 float t=meteo.x, notte=meteo.y, tempesta=meteo.z, incubo=meteo.w;
 float f=pow(clamp(d.y*1.52,0.,1.),.61);
 vec3 fondo=mix(horizon,zenith,f);
 float s=max(0.,dot(d,astro));
 float m=max(0.,dot(d,lightdir));
 float luna=smoothstep(.54,.80,notte);
 float alba=smoothstep(.08,.33,notte)*(1.-smoothstep(.46,.80,notte));
 vec2 v=d.xz/(max(d.y,0.)+.126);
 vec2 uv=vec2(1.34,1.92)*v+vec2(t*.016,0.);
 float n=banda(uv);
 float n2=banda(uv*2.44+vec2(9.1,t*.021));
 float nuvole=clamp(.70*n+.33*n2+.29*tempesta,0.,1.);
 float alpha=smoothstep(.438,.743,nuvole)*smoothstep(-.013,.154,d.y);
 float caldo=pow(s,11.);
 vec3 fuoco=mix(horizon*1.25,vec3(1.52,.47,.175),alba);
 vec3 ombra=mix(fondo*.68,zenith*.47,.73*tempesta);
 vec3 nuvola=mix(fuoco,ombra,smoothstep(.428,.832,nuvole));
 nuvola+=caldo*(1.-luna)*(.31+.58*n2)*glow;
 nuvola+=luna*vec3(.043,.062,.113)*pow(m,8.);
 vec3 c=mix(fondo,nuvola,alpha);
 c+=glow*(.39*caldo+.82*pow(s,258.)+6.*smoothstep(.999873,.999914,s))*(1.-luna)*(1.-alpha*.69);
 c+=luna*vec3(.61,.78,1.)*(.078*pow(m,14.)+.153*pow(m,249.)+2.2*smoothstep(.999685,.999755,m))*(1.-alpha*.84);
 vec2 campoStelle=d.xz/(.87+max(0.,d.y))*490.;
 vec2 idx=floor(campoStelle);
 vec2 delta=fract(campoStelle)-vec2(fr(idx+9.4),fr(idx+4.87));
 float stelle=step(.9963,fr(idx))*exp(-42.*dot(delta,delta));
 c+=luna*(1.-alpha)*smoothstep(.085,.36,d.y)*stelle*(.32+.27*sin(t+idx.y));
 float velo=banda(uv*1.07+vec2(.0,t*.058));
 c+=vec3(.25,.002,.029)*incubo*smoothstep(.36,.84,velo)*smoothstep(-.12,.09,d.y);
 c=mix(horizon,c,smoothstep(-.013,.189,d.y)*tempesta+(1.-tempesta));
 c+=vec3(.5,.63,.84)*folgore*(.35+alpha);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`;
  sky.needsUpdate = true;
}
function particelle(count) {
  const geo = new T.InstancedBufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  const pts = new Float32Array(count * 4);
  let r = 139;
  for (let i = 0; i < pts.length; i++) {
    r = (1664525 * r + 1013904223) >>> 0;
    pts[i] = r / 4294967296;
  }
  geo.setAttribute('inizio', new T.InstancedBufferAttribute(pts, 4));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    uniforms: {
      tempo: { value: 0 },
      vento: { value: 0 },
      deriva: { value: 0 },
      tipo: { value: 0 },
      densita: { value: 0 },
      colore: { value: new T.Color() },
    },
    vertexShader: `
   uniform float tempo,vento,tipo,densita,deriva;
   attribute vec4 inizio;
   varying float alfa;
   varying vec2 coord;
   void main(){
     coord=position.xy;
     float k=inizio.w,rapida=1.-step(.5,abs(tipo-1.));
     vec3 periodo=vec3(28.,17.,28.);
     vec3 dir=vec3(.21+vento*2.21,-.21-k*.27,.13+.32*vento);
     vec3 flusso=vec3(1.48+vento*2.71,-14.-k*7.,.44);
     dir=mix(dir,flusso,rapida);
     vec3 p=inizio.xyz*periodo+dir*tempo;
     p.xz+=mix(vec2(2.21,.32),vec2(2.71,0.),rapida)*(deriva-vento*tempo);
     p.xz+=.46*(1.-rapida)*vec2(cos(tempo+43.*k),sin(tempo*.84+27.*k));
     p=mod(p-cameraPosition+periodo*.5,periodo)-periodo*.5;
     float d=length(p);
     vec4 mv=viewMatrix*vec4(p+cameraPosition,1.);
     float radius=.008+.012*k;
     vec2 lluvia=(viewMatrix*vec4(flusso,0.)).xy;
     vec2 axis=lluvia/max(.001,length(lluvia));
     vec2 paso=position.x*vec2(axis.y,-axis.x)*max(.006,.0011*d)+position.y*axis*(.107+.068*k);
     mv.xy+=mix(position.xy*radius,paso,rapida);
     alfa=(1.-smoothstep(6.4,13.9,d))*smoothstep(.42,1.38,d)*densita*(.57+.43*k);
     alfa*=mix(.67+.33*sin(2.65*tempo+k*79.),.49,rapida);
     gl_Position=projectionMatrix*mv;
   }`,
    fragmentShader: `
   uniform vec3 colore;varying float alfa;varying vec2 coord;
   void main(){
     float op=alfa*(1.-smoothstep(.01,1.,dot(coord,coord)));
     gl_FragColor=vec4(colore,op);
     #include <colorspace_fragment>
   }`,
  });
  const o = new T.Mesh(geo, mat);
  o.name = 'Pioggia, cenere e pulviscolo';
  o.frustumCulled = false;
  o.renderOrder = 14;
  o.raycast = () => {};
  return o;
}
export class DynamicWeatherSystem {
  constructor(root) {
    this.motes = particelle(3500);
    root.add(this.motes);
    this.since = 0;
    this.next = 2.75;
    this.flash = 0;
    this.serial = 0;
    this.sunken = 0;
  }
  update(dt, profile) {
    const { weather, quality, time, wind, inside, night, wave } = profile;
    const storm = weather === 'temporale',
      rain = storm || weather === 'pioggia',
      ash = weather === 'cenere';
    if (profile.sharedSky) {
      const { serial, wet, strike } = profile.sharedSky;
      this.serial = serial;
      this.sunken = wet;
      this.flash = storm && serial > 0 ? Math.exp(-Math.max(0, time - strike) * 7.35) : 0;
    } else {
      this.since += dt;
      if (!storm) {
        this.since = 0;
        this.flash = 0;
      } else if (this.since > this.next) {
        this.since = 0;
        this.serial++;
        this.flash = 1;
        this.next = 6 + ((3.7 * this.serial + Math.abs(Math.sin(wave)) * 5) % 7);
      }
      this.flash *= Math.exp(-dt * 7.35);
      this.sunken = rain ? Math.min(1, this.sunken + dt * 0.93) : Math.max(0, this.sunken - dt * 0.11);
    }
    const o = this.motes,
      u = o.material.uniforms;
    o.visible = !inside;
    o.geometry.instanceCount = Math.floor([0.32, 0.71, 1][quality] * (rain ? 3500 : ash ? 1260 : 390));
    u.tempo.value = time;
    u.vento.value = wind;
    u.deriva.value += dt * wind;
    u.tipo.value = rain ? 1 : ash ? 2 : 0;
    u.densita.value = rain ? 0.64 : ash ? 0.8 : 0.41;
    u.colore.value.setHex(rain ? 0xb7d4ed : ash ? 0xffba76 : night > 0.5 ? 0xabc2dc : 0xf8dcb2);
  }
  reset() {
    this.motes.visible = false;
    this.motes.material.uniforms.deriva.value = 0;
    this.since = this.flash = this.sunken = this.serial = 0;
    this.next = 2.75;
  }
}
