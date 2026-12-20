import {
  Data3DTexture,
  DataTexture,
  DataUtils,
  HalfFloatType,
  RedFormat,
  LinearFilter,
  RepeatWrapping,
  Matrix4,
  Vector4,
} from 'three';

// Un volume periodico di rumore fitto e una carta delle quote di Luco.
// Si condividono fra tutti i campioni del passaggio a risoluzione ridotta.
export function campoDensita(alt) {
  const n = 512,
    l = 48;
  const quote = new Uint16Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const h = alt(i * 4 - 1022, j * 4 - 1022);
      quote[i + j * n] = DataUtils.toHalfFloat(Number.isFinite(h) ? h : 0);
    }
  const suolo = new DataTexture(quote, n, n, RedFormat, HalfFloatType);
  suolo.name = 'Bruma · quote a 4 m';
  suolo.magFilter = suolo.minFilter = LinearFilter;
  suolo.needsUpdate = true;
  let seed = 92891;
  const values = new Uint8Array(l * l * l);
  for (let j = 0; j < values.length; j++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    values[j] = seed >>> 24;
  }
  const spazio = new Data3DTexture(values, l, l, l);
  spazio.name = 'Bruma · volume';
  spazio.format = RedFormat;
  spazio.wrapS = spazio.wrapT = spazio.wrapR = RepeatWrapping;
  spazio.minFilter = spazio.magFilter = LinearFilter;
  spazio.needsUpdate = true;
  return { suolo, spazio };
}
const vettori = (n) => ({ value: Array.from({ length: n }, () => new Vector4(0, 0, 0, 0)) });
export function risorseBruma() {
  return {
    mondo14: { value: new Matrix4() },
    bruma14: { value: new Vector4() },
    luci14: vettori(4),
    origine14: vettori(8),
    asse14: vettori(8),
    numero14: { value: 0 },
    suolo14: { value: null },
    spazio14: { value: null },
  };
}
export function aggiornaBruma(u, scene, cam, stato, volume) {
  const f = scene.userData.campoDensita;
  u.suolo14.value = f?.suolo ?? null;
  u.spazio14.value = f?.spazio ?? null;
  const br = u.bruma14.value;
  br.set(0, 0, 0, 0);
  if (!volume || !f || !stato?.buio) return;
  const { ventoX, ventoZ, raggio, sotto, riparo, mira } = stato;
  u.mondo14.value.copy(cam.matrixWorld);
  br.set(ventoX, ventoZ, Math.min(1.24, 35 / raggio) * (1 - 0.32 * mira), sotto ? 0.29 : riparo ? 0.21 : 1);
  const map = scene.userData;
  const a = map.lanterne;
  u.numero14.value = Math.min(8, a?.lunghezza ?? 0);
  for (let i = 0; i < u.numero14.value; i++) {
    u.origine14.value[i].copy(a.origini[i]);
    u.asse14.value[i].copy(a.assi[i]);
  }
  for (let i = 0; i < 4; i++) {
    const q = map.fanali?.[i],
      p = u.luci14.value[i];
    if (!q?.src || q.light.intensity < 0.03 || sotto) p.set(0, 0, 0, 0);
    else {
      const { position: v, intensity: f } = q.light;
      p.set(v.x, v.y, v.z, (q.src.shop ? -0.38 : 0.059) * f);
    }
  }
}

export const brumaGLSL = `
 uniform mat4 mondo14;
 uniform vec4 bruma14, luci14[4],origine14[8],asse14[8];
 uniform int numero14;
 uniform highp sampler3D spazio14;
 uniform sampler2D suolo14;

 // Ripartizione verticale del banco, modulata in coordinate mondo.
 // Il trasporto è nel riferimento del vento. Ruotare la camera non sposta la nebbia.
 float banco14(vec3 p){
   float terra=texture2D(suolo14,p.xz/2048.+.5).r;
   vec3 q=vec3(p.x-bruma14.x,p.y+.16*bruma14.y,p.z-bruma14.y);
   float n=texture(spazio14,q*vec3(.00222,.00937,.00289)).r;
   float f=texture(spazio14,q*vec3(.00577,.02176,.00712)+vec3(.41,0,.21)).r;
   float alt=max(0.,p.y-terra);
   float valle=1.-smoothstep(-13.,12.,terra);
   float raso=1.-smoothstep(.26,2.93+valle*1.6+2.*n,alt);
   float velo=smoothstep(.23,.78,.648*n+.352*f);
   return (.146+.28*velo+raso*(.28+.46*valle+1.31*velo))*bruma14.w;
 }
 vec3 fiato14(vec3 p,float dist,float medium){
   float arancio=0.;
   if(dist<48.){
    for(int j=0;j<4;j++){
      vec4 l=luci14[j];if(l.w==0.)continue;
      vec3 v=l.xyz-p;
      float d2=dot(v,v);
      float centro=1./(.48+d2);
      float cono=smoothstep(.1,.89,v.y*inversesqrt(d2+.001));
      float stretta=l.w>0.?.75:.4;
      arancio+=min(abs(l.w)*centro,1.47)*(.27+stretta*cono)*(1.-smoothstep(13.,92.,d2));
    }
   }
   float bianco=0.;
   for(int i=0;i<8;i++){
     if(i>=numero14)break;
     vec3 v=p-origine14[i].xyz;
     float z=dot(asse14[i].xyz,v);
     if(z<=0.||z>=asse14[i].w)continue;
     float r=dot(v,v)-z*z;
     float taglio=1.-smoothstep(0.,.161*z*z+.002,max(0.,r));
     bianco+=taglio*taglio*origine14[i].w*(.46+.54*taglio)/(1.+z*z*.0103)*smoothstep(.22,1.32,z);
   }
   vec3 colore=vec3(.023,.039,.061)*(.65+bruma14.z*.78);
   colore+=vec3(1.,.452,.151)*arancio*.744+vec3(.81,.888,1.)*min(bianco,1.6)*.268;
   return colore*medium;
 }
`;
