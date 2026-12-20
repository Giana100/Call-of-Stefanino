import { risorseBruma, aggiornaBruma } from './Bruma.js';
import { aria, umido } from './aria.js';
import { pellicola, storia, composizione } from './negativo.js';

// Rendering lineare HDR, occlusione in spazio schermo a due scale e curva di spalla.
// Si legge la profondità dello stesso fotogramma, senza ridisegnare la città.
export function cinema(T, renderer, coarse, ombre) {
  const gl = renderer.getContext();
  if (!gl.getExtension('EXT_color_buffer_float') || coarse) return null;
  const rt = new T.WebGLRenderTarget(2, 2, {
    samples: 0,
    type: T.HalfFloatType,
    format: T.RGBAFormat,
    depthTexture: new T.DepthTexture(2, 2, T.UnsignedIntType),
    stencilBuffer: false,
  });
  const wh = new T.Vector2(),
    mat = new T.ShaderMaterial({
      uniforms: {
        ...risorseBruma(),
        rgba: { value: rt.texture },
        depth6: { value: rt.depthTexture },
        vp: { value: new T.Vector2() },
        fv: { value: new T.Vector2() },
        nf: { value: new T.Vector2() },
        sera: { value: 0 },
        sunNdc: { value: new T.Vector3() },
        exposure: { value: null },
        status: { value: new T.Vector4() },
        perdita: { value: 0 },
        enableAO: { value: 1 },
        alternanza: { value: -1 },
        grade: { value: new T.Vector3() },
        freddo: { value: 0 },
        limiti: { value: new T.Vector2() },
        heightAxis: { value: new T.Vector3() },
        centre: { value: new T.Vector2() },
        atlas: { value: null },
        firstZone: { value: new T.Matrix4() },
        secondZone: { value: new T.Matrix4() },
        indietro: { value: new T.Matrix4() },
        lente: { value: new T.Vector4() },
        effetti: { value: new T.Vector4() },
        weather: { value: new T.Vector3() },
        sunTint: { value: new T.Color() },
        prima: { value: null },
        sviluppo: { value: pellicola() },
        foschia: { value: null },
        lightView: { value: new T.Vector3() },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 t;void main(){t=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
  varying vec2 t;
  uniform vec2 vp,fv,nf,centre,limiti;
  uniform sampler2D foschia;
  uniform vec3 weather;
  uniform vec4 effetti;
  uniform vec3 sunNdc;
  uniform sampler2D rgba,depth6;
  uniform float sera, enableAO, alternanza;
  uniform sampler2D exposure;
  uniform vec4 status;uniform float perdita;
  uniform vec3 grade,lightView;uniform float freddo;
  vec3 eye(vec2 q){
   float dz=texture2D(depth6,q).x;
   float z=nf.x*nf.y/(nf.y-dz*(nf.y-nf.x));
   return vec3((2.*q-1.+centre)*z/fv,-z);
  }
  ${storia}
  ${umido}
  vec3 norm(vec3 p){
   vec2 dp=1./vp;
   vec3 r=eye(t+vec2(dp.x,0.))-p,l=p-eye(t-vec2(dp.x,0.));
   vec3 a=eye(t+vec2(0.,dp.y))-p,b=p-eye(t-vec2(0.,dp.y));
   return normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(a.z)<abs(b.z)?a:b));
  }
  float obscurity(vec3 p,vec3 N,bool storiaValida){
   vec2 dp=1./vp;
   float z=-p.z;
   float radius=mix(.54,1.72,smoothstep(2.,28.,z));
   float siz=clamp(radius*vp.y*fv.y*.5/z,2.,68.);
   float u=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   vec2 vec=vec2(cos(u*6.283),sin(u*6.283));
   float ao=0.;
   float samples=enableAO>2.5?16.:(enableAO>1.5?10.:6.);
   // Solo con una storia attendibile distribuisci il disco su due
   // fotogrammi. In rotazione veloce o al cambio camera torna al disco intero.
   bool coppia=alternanza>=0. && storiaValida;
   float n=coppia?samples*.5:samples;
   mat2 giro=mat2(-.73737,.67549,-.67549,-.73737);
   if(coppia&&alternanza>.5)vec=giro*vec;
   if(coppia)giro=mat2(.08743,-.99617,.99617,.08743);
   for(int i=0;i<16;i++){
    if(float(i)>=n)break;
    float k=((coppia?2.*float(i)+alternanza:float(i))+.73)/samples;
    vec2 off=vec*max(1.5,siz*k*k);
    vec3 q=eye(t+floor(off+.5)*dp)-p;
    float d=length(q);
    float harm=max(0.,dot(q,N)-(.014+.00039*z))/(d+.001);
    ao+=harm*max(0.,1.-d/radius);
    vec=giro*vec;
   }
   // Traccia cortissima verso la sorgente per saldare piedi e arredi al terreno.
   float contatto=0.;
   if(z<21.&&dot(N,lightView)>.03){
     for(int k=1;k<=6;k++){
       float lung=.013+(float(k)+u)*.058;
       vec3 tratto=p+N*.017+lightView*lung;
       vec2 screenP=vec2(.5)+.5*(fv*tratto.xy/max(.01,-tratto.z)-centre);
       vec3 vero=eye(screenP);
       float distacco=vero.z-tratto.z;
       float occ=smoothstep(.002,.017,distacco)*(1.-smoothstep(.044,.186,distacco));
       contatto=max(contatto,occ);
     }
   }
   return min(.52,ao*1.73/n+.169*contatto*(1.-smoothstep(13.,21.,z)))*(1.-smoothstep(45.,106.,z));
  }
  void main(){
   vec3 p=eye(t);
   vec2 tex=t;
   float ora=status.x, luci=status.y, terrore=status.z;
   if(terrore>.01) {
      float onda=smoothstep(.71,.996,sin(ora*1.79+status.w));
      tex+=terrore*onda*.006*vec2(sin(19.*t.y+ora*3.6),sin(14.*t.x-ora*4.23));
   }
   // La turbolenza interessa unicamente la fascia di aria calda sul fondo.
   if(weather.z>.01 && -p.z>76. && -p.z<1250.){
     float w=smoothstep(76.,188.,-p.z)*weather.z;
     tex.y+=w*.57*(sin(t.x*141.+ora*3.)+.41*sin(t.y*118.+t.x*211.-ora*5.))/vp.y;
   }
   vec4 src=texture2D(rgba,tex);
   vec3 c=max(vec3(0.),src.rgb);
   vec4 oldView=indietro*vec4(p,1.);
   vec2 oldUV=.5+.5*(oldView.xy/max(.001,oldView.w));
   vec2 vMotion=(oldUV-t);
   float motion=length(vMotion);
   float z=-p.z;
   bool valid=lente.x>.5 && oldView.w>.0 && all(greaterThan(oldUV,vec2(.001)))&&all(lessThan(oldUV,vec2(.999)));
   float coc=lente.z*clamp(abs(1.-lente.w/z)-.14,0.,1.);
   if((valid && motion>.00075 && lente.y>.01)||coc>.004){
     vec2 path=vMotion*min(.013/max(.001,motion),lente.y*.21)*float(valid);
     vec2 k=vec2(0.,1.);
     float mass=1.;
     for(int j=0;j<6;j++){
       float a=(float(j)+.5)/6.;
       vec2 uv=tex+path*(a-.5)+k*(sqrt(a)*coc*6.6)/vp;
       float keep=1.-smoothstep(.03,.34,abs(eye(uv).z-p.z)/max(.003,z));
       c+=texture2D(rgba,uv).rgb*keep;mass+=keep;
       k=mat2(-.73737,.67549,-.67549,-.73737)*k;
     }
     c/=mass;
   }
   if(z<106.){
    vec3 n=norm(p);
    if(effetti.y>.5&&src.a>1.02&&z<44.) c=riflessi(p,n,c,src.a-1.);
    if(enableAO>.5)c*=vec3(1.)-obscurity(p,n,valid && motion<.014)*vec3(.99,.947,.863);
   }
   if(effetti.x>.5||effetti.w>.0) c+=atmosferaSchermo(z);
   float dist2=dot(t-.5,t-.5);
   float gain=texture2D(exposure,vec2(.5)).r;
   c*=clamp(gain,.72,1.94)*(1.086-(.22+.45*terrore+.23*luci)*dist2);
   float luma=dot(c,vec3(.2126,.7152,.0722));
   c=mix(vec3(luma),c,.931+.054*sera-.061*luci-freddo*(.181-.126*smoothstep(.014,.311,max(0.,c.r-c.b))));
   c*=grade;
   c=max(vec3(0.),c-vec3(.0027,.0017,.0012));
   // Dispersione radiale nella foschia, campionata sulla profondità della scena.
   if(sunNdc.z>.0){
    vec2 d=sunNdc.xy-t;
    float solar=smoothstep(.99994,.999998,texture2D(depth6,sunNdc.xy).r);
    vec2 aspect=vec2(vp.x/vp.y,1.);
    float distSun=length(aspect*d);
    vec2 toCentre=(sunNdc.xy-.5)*aspect;
    vec2 centreUV=(t-.5)*aspect;
    float ghost=length(centreUV+.69*toCentre);
    float orb=length(centreUV+1.22*toCentre);
    vec3 flare=vec3(.044,.056,.031)*exp(-pow(49.*abs(ghost-.081),2.));
    flare+=vec3(.041,.061,.093)*(1.-smoothstep(.033,.038,orb));
    flare+=vec3(.192,.078,.016)*exp(-27.*distSun);
    flare+=vec3(.117,.078,.025)*exp(-245.*abs(d.y)-5.*abs(d.x));
    c+=flare*solar*sunNdc.z*(1.-.84*luci);

    float shaft=0.;
    float shift=fract(dot(gl_FragCoord.xy,vec2(.75487,.56984)));
    for(int j=0;j<11;j++){
     vec2 q=t+d*(float(j)+shift)/11.;
     shaft+=smoothstep(.99975,.999993,texture2D(depth6,q).r);
    }
    c+=shaft*mix(vec3(1.,.92,.74),vec3(1.,.62,.31),sera)*sunNdc.z
      *exp(-5.*length(d))*smoothstep(1.8,12.,-p.z)*.0085;
   }
   c=spalla(c);
   if(valid&&effetti.z>.5)c=persist(c,oldUV,oldView.w,motion);
   c=mix(c,vec3(dot(c,vec3(.213,.715,.072))),clamp(perdita,0.,.88));
   gl_FragColor=vec4(c,logZ(z));
  }`,
    });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const worldSun = new T.Vector3();
  // Esposimetro su due target 1 × 1 distinti. Il valore precedente rimane sulla
  // GPU e si adatta alla media logaritmica di 49 campioni a prevalenza centrale.
  const meterRT = () => new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false });
  let eyeA = meterRT(),
    eyeB = meterRT(),
    prevTime = 0;
  const metering = new T.Mesh(
    quad.geometry,
    new T.ShaderMaterial({
      uniforms: {
        frame: { value: rt.texture },
        previous: { value: eyeA.texture },
        param: { value: new T.Vector3() },
      },
      depthWrite: false,
      depthTest: false,
      vertexShader: mat.vertexShader,
      fragmentShader: `
      uniform sampler2D frame,previous;
      uniform vec3 param;
      void main(){
        float luma=0.;
        for(int j=0;j<7;j++){
          for(int i=0;i<7;i++){
            vec2 pt=vec2(.11)+vec2(float(i),float(j))*.13;
            vec3 rgb=texture2D(frame,pt).rgb;
            luma+=log(clamp(dot(rgb,vec3(.2126,.7152,.0722)),.007,1.));
          }
        }
        float target=mix(.169,.086,param.y);
        float gain=clamp(pow(target/exp(luma/49.),.43),.76,1.92);
        float old=texture2D(previous,vec2(.5)).r;
        float result=mix(old,gain,param.x);
        if(param.z>.5) result=1.;
        gl_FragColor=vec4(result,0.,0.,1.);
      }`,
    }),
  );
  metering.frustumCulled = false;
  const u = mat.uniforms;
  const aux = new T.WebGLRenderTarget(2, 2, { type: T.HalfFloatType, depthBuffer: false });
  const pass = (fragmentShader, uniforms) => {
    const q = new T.Mesh(
      quad.geometry,
      new T.ShaderMaterial({
        vertexShader: mat.vertexShader,
        fragmentShader,
        depthTest: false,
        depthWrite: false,
        uniforms,
      }),
    );
    q.frustumCulled = false;
    return q;
  };
  const velo = pass(aria, u);
  const out = { immagine: { value: null }, vp: u.vp, finitura: { value: new T.Vector4() } };
  const finish = pass(composizione, out);
  let present = new T.WebGLRenderTarget(2, 2, { depthBuffer: false }),
    before = present.clone();
  let prevCam = null,
    prevFov = 0,
    index = 0;
  const last = new T.Matrix4(),
    pos = new T.Vector3(),
    rot = new T.Quaternion();
  const jitter = [
    0,
    -1 / 6,
    -0.25,
    1 / 6,
    0.25,
    -7 / 18,
    -0.375,
    -1 / 18,
    0.125,
    5 / 18,
    -0.125,
    -5 / 18,
    0.375,
    1 / 18,
    -0.4375,
    7 / 18,
  ];
  const opts = {};
  function render(scene, cam, evening, player, sun, cinematic) {
    const now = performance.now();
    const taa = opts.aa === 'taa',
      fxaa = opts.aa === 'fxaa';
    const ok =
      prevCam === cam &&
      now - prevTime < 130 &&
      Math.abs(prevFov - cam.fov) < 5 &&
      pos.distanceToSquared(cam.position) < 1.96 &&
      Math.abs(rot.dot(cam.quaternion)) > 0.989;
    renderer.getDrawingBufferSize(wh);
    if (rt.width !== wh.x || rt.height !== wh.y) {
      prevCam = null;
      rt.setSize(wh.x, wh.y);
      present.setSize(wh.x, wh.y);
      before.setSize(wh.x, wh.y);
      aux.setSize(Math.ceil(wh.x / 4), Math.ceil(wh.y / 4));
    }
    u.prima.value = before.texture;
    u.foschia.value = aux.texture;
    cam.updateMatrixWorld();
    u.sunNdc.value.z = 0;
    if (sun) {
      cam.updateMatrixWorld();
      worldSun.copy(sun).transformDirection(cam.matrixWorldInverse);
      if (worldSun.z < -0.3) {
        worldSun.applyMatrix4(cam.projectionMatrix);
        const fade = Math.max(
          0,
          Math.min(1, 5 * (1.2 - Math.max(Math.abs(worldSun.x), Math.abs(worldSun.y)))),
        );
        u.sunNdc.value.set(0.5 + 0.5 * worldSun.x, 0.5 + 0.5 * worldSun.y, fade);
      }
    }
    u.vp.value.copy(wh);
    u.nf.value.set(cam.near, cam.far);
    const state = scene.userData.atmosfera;
    u.perdita.value = scene.userData.perdita || 0;
    const hour = state?.night ?? +evening * 0.33;
    const dark = T.MathUtils.smoothstep(hour, 0.39, 0.88);
    u.sunNdc.value.z *= 1 - T.MathUtils.smoothstep(hour, 0.37, 0.69) * 0.91;
    u.enableAO.value = opts.ambient;
    u.alternanza.value = taa && opts.ambient > 1 ? (index >> 1) & 1 : -1;
    const volume = player.indoor || state?.inside ? 0 : opts.volume;
    aggiornaBruma(u, scene, cam, state, volume);
    u.lente.value.set(+(ok && !!prevCam), +opts.blur, +(cinematic && opts.dof), player.focusDistance || 8);
    u.effetti.value.set(volume, opts.riflessi, +taa, opts.bloom);
    u.weather.value.set(
      (scene.fog?.density || 0.0026) * (0.49 + 0.56 * (state?.storm || 0)),
      state?.storm || 0,
      (1 - dark) * (1 - (state?.wet || 0)) * +!!volume,
    );
    u.heightAxis.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse);
    out.finitura.value.set(
      +fxaa,
      opts.sharp + (1 - Math.min(1, wh.x / (renderer.domElement?.clientWidth || wh.x))) * 0.53,
      opts.grain ? 0.016 : 0,
      state?.time || 0,
    );
    u.sunTint.value.copy(ombre.sun.color).multiplyScalar(0.13 * ombre.sun.intensity);
    u.limiti.value.set(ombre.stats.split, ombre.stats.far);
    u.sera.value = T.MathUtils.smoothstep(hour, 0.07, 0.37);
    u.status.value.set(state?.time || 0, dark, state?.horror || 0, state?.degrado || 0);
    u.freddo.value = state?.inquietudine || 0;
    u.grade.value.set(1 + 0.057 * (state?.scarlet || 0), 1 - 0.039 * dark, 1 + 0.051 * dark);
    const dir = state?.direction || sun;
    if (dir) u.lightView.value.copy(dir).transformDirection(cam.matrixWorldInverse);
    else u.lightView.value.set(0.18, 0.68, 0.7);
    u.fv.value.set(cam.projectionMatrix.elements[0], cam.projectionMatrix.elements[5]);
    const proj = cam.projectionMatrix,
      pm = proj.elements;
    const x = pm[8],
      y = pm[9];
    if (taa) {
      pm[8] += (jitter[index] / wh.x) * 1.64;
      pm[9] += (jitter[index + 1] / wh.y) * 1.64;
      index = (index + 2) % jitter.length;
    }
    u.centre.value.set(pm[8], pm[9]);
    u.indietro.value.multiplyMatrices(last, cam.matrixWorld);
    last.multiplyMatrices(proj, cam.matrixWorldInverse);
    rot.copy(cam.quaternion);
    pos.copy(cam.position);
    prevFov = cam.fov;
    prevCam = cam;
    renderer.setRenderTarget(rt);
    try {
      renderer.render(scene, cam);
    } finally {
      pm[8] = x;
      pm[9] = y;
    }
    const shadow = ombre.sun.shadow;
    if (shadow.map && (opts.bloom || volume)) {
      u.atlas.value = shadow.map.depthTexture;
      u.firstZone.value.multiplyMatrices(shadow.getMatrix(0), cam.matrixWorld);
      u.secondZone.value.multiplyMatrices(shadow.getMatrix(1), cam.matrixWorld);
      renderer.setRenderTarget(aux);
      renderer.render(velo, ortho);
    }
    const meter = metering.material.uniforms;
    meter.previous.value = eyeA.texture;
    meter.param.value.set(1 - Math.exp(-Math.min(100, now - prevTime) * 0.0029), dark, +!prevTime);
    prevTime = now;
    renderer.setRenderTarget(eyeB);
    renderer.render(metering, ortho);
    u.exposure.value = eyeB.texture;
    [eyeA, eyeB] = [eyeB, eyeA];
    renderer.setRenderTarget(present);
    renderer.render(quad, ortho);
    out.immagine.value = present.texture;
    renderer.setRenderTarget(null);
    renderer.render(finish, ortho);
    const v = present;
    present = before;
    before = v;
  }
  render.tune = (o) => {
    const q = +o.quality;
    Object.assign(opts, {
      quality: q,
      ambient: o.ao ? (o.ambient ?? q) : 0,
      aa: o.aa ?? (q > 1 ? 'taa' : 'fxaa'),
      blur: +o.blur || 0,
      grain: !!o.grain,
      sharp: o.sharp ?? 0.48,
      dof: o.dof ?? q > 0,
      bloom: o.bloom ?? (q > 0 ? 0.83 : 0),
      volume: o.volumeLight ?? q,
      riflessi: o.reflections ?? q,
    });
    prevCam = null;
  };
  render.tune({ quality: 1, ao: true });
  render.stats = opts;
  render.invalidate = () => {
    prevCam = null;
  };
  return render;
}
