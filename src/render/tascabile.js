// Un target colore e profondità senza MSAA né cronologia temporale.
// Un'unica passata ricompone bordi, occlusione locale, umidità e atmosfera.
const frammento = `
varying vec2 uv0;
uniform sampler2D luce,quota;
uniform vec4 ottica; // pixel x,y, vicino, lontano
uniform vec4 clima; // notte, pioggia, foschia, ora
uniform vec4 budget; // AO, foschia, riflessi, bloom
uniform vec4 finitura; // fxaa, nitidezza, desaturazione, terrore
uniform vec3 cielo,asse;
uniform vec2 focale;
uniform float scarlatto;
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float profondita(vec2 u){
 float k=texture2D(quota,u).r;
 return ottica.z/(1.-k*(1.-ottica.z/ottica.w));
}
vec3 vista(vec2 u,float z){return vec3((u*2.-1.)*focale,-1.)*z;}
float bordo(vec2 p,float z,float r){
 float d=z-profondita(p);
 return smoothstep(.016*r,.46*r,d)*(1.-smoothstep(.65*r,2.9*r,d));
}
vec3 dettagli(vec3 c, vec2 u){
 vec2 dx=vec2(ottica.x,0.),dy=vec2(0.,ottica.y);
 vec3 x1=texture2D(luce,u-dx).rgb,x2=texture2D(luce,u+dx).rgb;
 vec3 y1=texture2D(luce,u-dy).rgb,y2=texture2D(luce,u+dy).rgb;
 vec4 l=vec4(luma(x1),luma(x2),luma(y1),luma(y2));
 float h=luma(c),a=max(h,max(max(l.x,l.y),max(l.z,l.w))),b=min(h,min(min(l.x,l.y),min(l.z,l.w)));
 float contrasto=a-b;
 vec3 media=(x1+x2+y1+y2)*.25;
 vec3 recupero=(c-media)*finitura.y;
 if(finitura.x>.5&&contrasto>max(.014,a*.195)){
    vec2 d=vec2(l.z-l.w,l.y-l.x);
    d*=ottica.xy/max(.0002,max(abs(d.x),abs(d.y)));
    vec3 sx=texture2D(luce,u-d*.53).rgb,dx1=texture2D(luce,u+d*.53).rgb;
    vec3 linea=(sx+dx1)*.5;
    float peso=clamp(abs(luma(media)-h)/contrasto,.0,.6);
    if(luma(linea)<b||luma(linea)>a)linea=media;
    c=mix(c,linea,.65)+.25*peso*(media-c);
    recupero*=.08;
 }
 return max(vec3(0.),c+recupero+budget.w*.12*max(vec3(0.),media-.67));
}
void main(){
 vec2 u=uv0;
 vec3 c=texture2D(luce,u).rgb;
 if(finitura.x>.5||finitura.y>.0||budget.w>.0)c=dettagli(c,u);
 float z=profondita(u);
 vec3 p=vista(u,z);
 vec3 n=cross(dFdx(p),dFdy(p));
 n*=inversesqrt(max(dot(n,n),1.e-25));
 if(budget.x>.0&&z<47.){
   float r=.22+z*.026;
   vec2 pas=ottica.xy*clamp(.087/(ottica.y*max(.4,z)),1.4,6.);
   vec2 d=vec2(pas.x,.29*pas.y),e=vec2(-.29*pas.x,pas.y);
   float occ=bordo(u+d,z,r)+bordo(u-d,z,r)+bordo(u+e,z,r)+bordo(u-e,z,r);
   c*=1.-min(.21,max(.0,occ-.67)*(.044+.025*budget.x))*(1.-smoothstep(12.,47.,z));
 }
 if(budget.z>.0&&clima.y>.03&&z<38.&&dot(asse,n)>.88){
   vec3 r=reflect(normalize(p),n);
   float grazing=1.-clamp(-dot(normalize(p),n),0.,1.);
   vec3 refl=cielo;float w=.035;
   if(budget.z>.92){
     // Solo sulle superfici orizzontali bagnate. Scarta i campioni
     // oltre bordo, dietro il muro o provenienti dal primo piano.
     for(int i=1;i<=5;i++){
       float f=float(i);
       vec3 q=p+r*(.37*f*f);
       if(q.z>-.2)break;
       vec2 tc=.5-.5*q.xy/(q.z*focale);
       if(any(greaterThan(abs(tc-.5),vec2(.485))))break;
       float dz=-q.z-profondita(tc);
       if(dz>-.04&&dz<.23*f*f){
         refl=texture2D(luce,tc).rgb;
         w=.26*(1.-smoothstep(.34,.49,max(abs(tc.x-.5),abs(tc.y-.5)))); break;
       }
     }
   }
   c=mix(c,refl,clima.y*w*(.31+.69*grazing*grazing));
 }
 if(budget.y>.0&&z<510.){
   float alt=dot(p,asse);
   float umido=clima.z*min(98.,z)*(.105+.062*budget.y);
   if(budget.y>1.5){
     float x=.41*p.x+.31*p.z+clima.w*.35;
     umido*=.94+.26*sin(x*.61+sin(x*.19+alt*.34));
     umido*=1.35-smoothstep(.0,4.,alt+1.);
   }
   c=mix(c,cielo,clamp(umido,.0,.23));
 }
 float k=clima.x;
 c*=(1.06+.46*k)*(1.-(.24+.15*k+.22*finitura.w)*dot(u-.5,u-.5));
 c*=vec3(1.+.049*scarlatto,1.-.039*k,1.+.06*k);
 c=mix(c,vec3(luma(c)),clamp(.044+.052*k+finitura.z,0.,.91));
 vec3 altas=max(vec3(0.),c-.47);
 c=min(c,vec3(.47))+.53*altas/(altas+.53);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
export function tascabile(T, r) {
  const hdr = !!r.getContext().getExtension('EXT_color_buffer_float');
  const size = new T.Vector2();
  const u = {
    luce: { value: null },
    quota: { value: null },
    ottica: { value: new T.Vector4() },
    clima: { value: new T.Vector4() },
    budget: { value: new T.Vector4() },
    finitura: { value: new T.Vector4() },
    cielo: { value: new T.Color() },
    asse: { value: new T.Vector3() },
    focale: { value: new T.Vector2() },
    scarlatto: { value: 0 },
  };
  const plane = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: frammento,
    }),
  );
  plane.frustumCulled = false;
  const cam2 = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const opts = { portatile: true };
  let rt;
  function libera() {
    rt?.dispose();
    rt = undefined;
    u.luce.value = u.quota.value = null;
  }
  function disegna(scene, cam, evening, player) {
    if (!rt) {
      rt = new T.WebGLRenderTarget(2, 2, {
        samples: 0,
        depthTexture: new T.DepthTexture(2, 2, T.UnsignedIntType),
        stencilBuffer: false,
        ...(opts.hdr
          ? { type: T.HalfFloatType }
          : { type: T.UnsignedByteType, colorSpace: T.SRGBColorSpace }),
      });
      u.luce.value = rt.texture;
      u.quota.value = rt.depthTexture;
    }
    r.getDrawingBufferSize(size);
    rt.setSize(size.x, size.y);
    const a = scene.userData.atmosfera;
    const buio = T.MathUtils.smoothstep(a?.night ?? (evening ? 0.33 : 0), 0.39, 0.88);
    const dentro = player?.indoor || a?.inside;
    cam.updateMatrixWorld();
    u.asse.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse);
    const v = cam.projectionMatrix.elements;
    u.focale.value.set(1 / v[0], 1 / v[5]);
    u.ottica.value.set(1 / size.x, 1 / size.y, cam.near, cam.far);
    u.cielo.value.copy(scene.fog?.color ?? nero);
    u.clima.value.set(buio, dentro ? 0 : a?.wet || 0, scene.fog?.density || 0, a?.time || 0);
    u.scarlatto.value = a?.scarlet || 0;
    u.budget.value.set(opts.ambient, dentro ? 0 : opts.volume, opts.riflessi, opts.bloom);
    u.finitura.value.set(
      +(opts.aa === 'fxaa'),
      opts.sharp,
      (scene.userData.perdita || 0) + 0.085 * (a?.inquietudine || 0),
      a?.horror || 0,
    );
    r.setRenderTarget(rt);
    try {
      r.render(scene, cam);
    } finally {
      r.setRenderTarget(null);
    }
    r.render(plane, cam2);
  }
  const nero = new T.Color(0);
  disegna.tune = (o) => {
    const piena = hdr && o.quality >= 2 && !(o.step >= 4);
    if (piena !== opts.hdr) libera();
    Object.assign(opts, {
      quality: o.quality,
      hdr: piena,
      volume: o.volumeLight,
      ambient: o.ao ? o.ambient : 0,
      riflessi: o.reflections,
      aa: o.aa,
      sharp: o.sharp,
      bloom: o.bloom,
    });
  };
  disegna.stats = opts;
  disegna.invalidate = libera;
  return disegna;
}
