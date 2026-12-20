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
// Rumore periodico a ottave, generato una volta. Le diverse velocità
// dei tre strati conservano dettaglio fino alla linea dell'orizzonte.
export function nubi() {
  const size = 256,
    values = new Float32Array(size * size),
    tessera = new Float32Array(size * size);
  const pixels = new Uint8Array(size * size);
  let seed = 7312;
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    values[i] = seed / 4294967296;
  }
  for (let octave = 0; octave < 6; octave++) {
    const count = 8 << octave,
      mask = count - 1,
      k = count / size;
    const amplitude = 0.446 * Math.pow(0.57, octave);
    const value = (u, v) => values[(u & mask) + size * (v & mask)];
    for (let y = 0; y < size; y++) {
      const z = y * k,
        j = z | 0,
        f = z - j,
        fy = f * f * (3 - 2 * f);
      for (let x = 0; x < size; x++) {
        const t = x * k,
          i = t | 0,
          s = t - i,
          fx = s * s * (3 - 2 * s);
        const lo = value(i, j) * (1 - fx) + value(i + 1, j) * fx;
        const hi = value(i, j + 1) * (1 - fx) + value(i + 1, j + 1) * fx;
        tessera[y * size + x] += amplitude * (lo * (1 - fy) + hi * fy);
      }
    }
  }
  for (let i = 0; i < pixels.length; i++) pixels[i] = Math.min(255, Math.round(tessera[i] * 255));
  const tex = new T.DataTexture(pixels, size, size, T.RedFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.name = 'Nuvole';
  tex.needsUpdate = true;
  return tex;
}
// Il disco solare scende oltre l'orizzonte. La luna guida poi la luce direzionale.
export function preparaCielo(sky) {
  const u = sky.uniforms;
  Object.assign(u, {
    meteo: { value: new T.Vector4() },
    astro: { value: new T.Vector3() },
    folgore: { value: 0 },
    fronte: { value: new T.Vector2() },
    cumuli: { value: nubi() },
    copertura: { value: 0 },
  });
  sky.fragmentShader = `
 varying vec3 p;
 uniform vec3 zenith,horizon,lightdir,glow,astro;
 uniform vec4 meteo;
 uniform float folgore;
 uniform vec2 fronte;
 uniform sampler2D cumuli;
 uniform float copertura;
 float spessore(vec2 uv){
   return texture2D(cumuli,uv).r;
 }
 ${noise}
 void main(){
 vec3 d=normalize(p);
 float t=meteo.x, notte=meteo.y, tempesta=meteo.z, incubo=meteo.w;
 float f=pow(clamp(d.y*1.52,0.,1.),.61);
 vec3 fondo=mix(horizon,zenith,f);
 float s=max(0.,dot(d,astro));
 float m=max(0.,dot(d,lightdir));
 float luna=smoothstep(.54,.80,notte);
 float alba=smoothstep(.08,.33,notte)*(1.-smoothstep(.46,.80,notte))*(1.-copertura*.78);
 vec2 v=d.xz/max(.128,d.y+.104);
 vec2 vento=vec2(.00198,.000521)*t;
 vec2 uv=v*vec2(.234,.397)+vento;
 vec2 alto=vec2(.673,.671)*v+vec2(.015,.002)*t*.324;
 float clima=spessore(.427*uv+vec2(.29,.57));
 float base=spessore(uv);
 float n2=spessore(2.9*uv+vec2(.03,.321)+vento*.65);
 float ampio=.27*clima+.55*base+.18*n2;
 float nuvole=clamp(ampio+.213*tempesta+copertura*.152,0.,1.);
 float altezza=smoothstep(-.04,.189,d.y);
 float alpha=smoothstep(.47,.667,nuvole)*altezza;
 float densita=smoothstep(.493,.783,nuvole);
 float caldo=pow(s,11.);
 float radente=pow(s,32.)*(1.-luna);
 float luce=spessore(uv+astro.xz*.024)-base;
 float ombreggia=clamp(.21+densita*.71+luce*1.48+.11*tempesta,.01,.98);
 vec3 fuoco=mix(horizon*1.65,vec3(1.4,.455,.186)*(.71+.73*caldo),alba);
 fuoco=mix(fuoco,vec3(.061,.078,.122),luna*.77);
 vec3 nubeScura=mix(fondo*.652,zenith*.28,.32+.59*tempesta);
 vec3 nube=mix(fuoco,nubeScura,ombreggia);
 nube+=glow*(.09+.56*radente)*(1.-luna)*(1.-densita)*(.53+n2);
 nube+=luna*vec3(.043,.062,.113)*pow(m,8.);
 float cirri=smoothstep(.486,.812,.67*spessore(alto*vec2(.51,1.47))+.33*spessore(2.16*alto+vento));
 fondo=mix(fondo,fuoco,altezza*cirri*.213);
 fondo+=vec3(1.,.328,.105)*alba*pow(s,3.)*exp(-max(0.,d.y)*6.1)*.58;
 vec3 c=mix(fondo,nube,alpha);
 c=mix(c,mix(horizon,zenith,pow(max(0.,d.y),.653)),copertura*.26);
 float diaframma=1.-.964*alpha-.027*tempesta;
 float sole=smoothstep(.999964,.99998,s);
 c+=glow*(.281*caldo+.749*pow(s,244.)+1.38*pow(s,2144.)+16.*sole)*(1.-luna)*diaframma;
 if(luna>.001){
   float disco=smoothstep(.999829,.99987,m);
   vec3 lunar=vec3(.63,.82,1.);
   vec2 campoStelle=d.xz/(.87+max(0.,d.y))*472.;
   vec2 idx=floor(campoStelle),rand=vec2(fr(idx+9.4),fr(idx+4.87));
   vec2 delta=fract(campoStelle)-(.24+.52*rand);
   float stelle=step(.9953,fr(idx))*exp(-39.*dot(delta,delta));
   c+=luna*(1.-alpha)*smoothstep(.083,.283,d.y)*stelle*(.21+.81*rand.x)*(.84+.15*sin(.64*t+idx.y));
   if(disco>0.){
     vec3 X=normalize(cross(lightdir,vec3(0.,1.,0.)));
     vec2 faccia=vec2(dot(d,X),dot(d,cross(lightdir,X)))*56.;
     float sfera=sqrt(max(0.,1.-dot(faccia,faccia)));
     float polvere=spessore(faccia*.42+vec2(.153,.751));
     float mari=smoothstep(.47,.65,.71*spessore(.18*faccia)+.29*polvere);
     lunar*=(.51+.64*sfera-.38*faccia.x)*(.66+.62*polvere-.42*mari);
   }
   c+=luna*lunar*(.063*pow(m,14.)+.154*pow(m,249.)+2.04*disco)*diaframma;
 }
 float velo=spessore(uv*1.07+vec2(.0,t*.008));
 c+=vec3(.25,.002,.029)*incubo*smoothstep(.36,.84,velo)*altezza;
 c=mix(horizon,c,smoothstep(-.013,.189,d.y)*tempesta+(1.-tempesta));
 if(folgore>.001){
   vec2 dir=normalize(d.xz+vec2(.0001,0.));
   float u=dot(dir,vec2(fronte.y,-fronte.x));
   float mask=smoothstep(.61,.98,dot(dir,fronte))*smoothstep(-.004,.093,d.y)*(1.-smoothstep(.415,.63,d.y));
   float w=d.y,profilo=0.;
   if(mask>.001){
     vec2 key=fronte*17.+vec2(3.24,w*9.);
     float braccio=(banda(key)-.5)*.265+.117*w;
     float k=abs(u-braccio);
     float divisione=abs(u-braccio-.19*(.261-w)-.025*(campo(key*3.)-.571));
     profilo=.34*exp(-k*21.)+5.7*exp(-k*370.);
     profilo+=2.87*exp(-divisione*345.)*smoothstep(.06,.123,w)*(1.-smoothstep(.25,.27,w));
   }
   c+=vec3(.53,.69,1.)*folgore*(.306+alpha+.98*profilo*mask);
 }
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
    const { weather, quality, time, wind, inside, night, degrado } = profile;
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
        this.next = 6 + ((3.7 * this.serial + Math.abs(Math.sin(degrado)) * 5) % 7);
      }
      this.flash *= Math.exp(-dt * 7.35);
      this.sunken = rain ? Math.min(1, this.sunken + dt * 0.93) : Math.max(0, this.sunken - dt * 0.11);
    }
    const o = this.motes,
      u = o.material.uniforms;
    o.visible = !inside && !profile.riparo && !profile.sotto;
    o.geometry.instanceCount = Math.floor(
      (profile.particles ?? [0.32, 0.71, 1][quality]) * (rain ? 3500 : ash ? 1260 : 390),
    );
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
