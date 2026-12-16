// Ombreggiatura dei materiali, riflesso procedurale di cielo e orizzonte.
// Il colore riflesso è calcolato in lineare, prima della trasformazione di uscita.
export function superficie(T, m, uniforms) {
  const auto = m.name === 'Vernice auto',
    glass = ['Cristalli auto', 'Vetro botteghe'].includes(m.name),
    window = m.name === 'Serramenti',
    sign = m.name === 'Insegne locali',
    relief = [
      'Cotto',
      'Calce',
      'Marciapiedi',
      'Muratura',
      'Strade',
      'Laterizio',
      'Sasso',
      'Pietre',
      'Sentieri',
    ].includes(m.name);
  if (!auto && !glass && !relief && !window && !sign) return;
  if (m.userData.trattato) return;
  m.userData.trattato = true;
  if (relief && m.map) {
    m.bumpMap = m.map;
    m.bumpScale = {
      Cotto: 0.021,
      Muratura: 0.034,
      Laterizio: 0.017,
      Pietre: 0.026,
      Sasso: 0.026,
      Calce: 0.006,
      Strade: 0.005,
      Marciapiedi: 0.012,
      Sentieri: 0.009,
    }[m.name];
    m.roughness = m.name === 'Cotto' ? 0.73 : 0.89;
  }
  if (sign) {
    m.emissiveMap = m.map;
    m.emissive.set(0xffcf92);
    m.emissiveIntensity = 0;
    return;
  }
  if (!(glass || auto || window)) return;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = 'uniform vec3 lucoSky,lucoHorizon,lucoSun;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 V6=normalize(vViewPosition);
    vec3 dir6=normalize(inverseTransformDirection(reflect(-V6,normal),viewMatrix));
    float fr6=pow(1.-clamp(dot(normal,V6),.0,1.),3.7);
    float sun6=pow(max(0.,dot(dir6,lucoSun)),180.);
    float line6=.08+.034*sin(dir6.x*17.+dir6.z*7.)+.016*sin(dir6.x*25.);
    vec3 sky6=mix(lucoHorizon,lucoSky,smoothstep(.0,.82,dir6.y));
    vec3 land6=mix(vec3(.12,.109,.082),vec3(.047,.062,.04),smoothstep(-.62,.025,dir6.y));
    vec3 refl6=mix(land6,sky6,smoothstep(line6-.04,line6+.025,dir6.y))+sun6*vec3(2.5,2.23,1.67);
    float weight6=${glass ? '(.225+.52*fr6)' : auto ? '(.054+.261*fr6)' : '(.026+.095*fr6)*smoothstep(.001,.057,diffuseColor.b)*(1.-smoothstep(.12,.28,diffuseColor.r))'};
    outgoingLight=mix(outgoingLight,refl6,weight6);
    #include <opaque_fragment>
   `,
    );
  };
  m.customProgramCacheKey = () => 'luco6.' + m.name;
}
// Rendering lineare HDR, occlusione in spazio schermo a due scale e curva di spalla.
// Si legge la profondità dello stesso fotogramma, senza ridisegnare la città.
export function post6(T, renderer, coarse) {
  const gl = renderer.getContext();
  if (!gl.getExtension('EXT_color_buffer_float') || coarse) return null;
  const ms = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES);
  const samples = (ms && [2, 4].find((n) => ms.includes(n) && n <= renderer.capabilities.maxSamples)) || 0;
  const rt = new T.WebGLRenderTarget(2, 2, {
    samples,
    type: T.HalfFloatType,
    format: T.RGBAFormat,
    depthTexture: new T.DepthTexture(2, 2, T.UnsignedIntType),
    stencilBuffer: false,
  });
  const wh = new T.Vector2(),
    mat = new T.ShaderMaterial({
      uniforms: {
        rgba: { value: rt.texture },
        depth6: { value: rt.depthTexture },
        vp: { value: new T.Vector2() },
        fv: { value: new T.Vector2() },
        nf: { value: new T.Vector2() },
        sera: { value: 0 },
        deltaLook: { value: new T.Vector2() },
        sunNdc: { value: new T.Vector3() },
        exposure: { value: null },
        status: { value: new T.Vector4() },
        enableAO: { value: 1 },
        grade: { value: new T.Vector3() },
        lightView: { value: new T.Vector3() },
      },
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 t;void main(){t=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
  varying vec2 t;
  uniform vec2 vp,fv,nf,deltaLook;
  uniform vec3 sunNdc;
  uniform sampler2D rgba,depth6;
  uniform float sera, enableAO;
  uniform sampler2D exposure;
  uniform vec4 status;
  uniform vec3 grade,lightView;
  vec3 eye(vec2 q){
   float dz=texture2D(depth6,q).x;
   float z=nf.x*nf.y/(nf.y-dz*(nf.y-nf.x));
   return vec3((2.*q-1.)*z/fv,-z);
  }
  float obscurity(vec3 p){
   vec2 dp=1./vp;
   vec3 r=eye(t+vec2(dp.x,0.))-p,l=p-eye(t-vec2(dp.x,0.));
   vec3 a=eye(t+vec2(0.,dp.y))-p,b=p-eye(t-vec2(0.,dp.y));
   vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(a.z)<abs(b.z)?a:b));
   float z=-p.z;
   float radius=mix(.54,1.72,smoothstep(2.,28.,z));
   float siz=clamp(radius*vp.y*fv.y*.5/z,2.,68.);
   float u=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
   vec2 vec=vec2(cos(u*6.283),sin(u*6.283));
   float ao=0.;
   for(int i=0;i<12;i++){
    float k=(float(i)+.73)/12.;
    vec2 off=vec*max(1.5,siz*k*k);
    vec3 q=eye(t+floor(off+.5)*dp)-p;
    float d=length(q);
    float harm=max(0.,dot(q,N)-(.014+.00039*z))/(d+.001);
    ao+=harm*max(0.,1.-d/radius);
    vec=mat2(-.73737,.67549,-.67549,-.73737)*vec;
   }
   // Traccia cortissima verso la sorgente per saldare piedi e arredi al terreno.
   float contatto=0.;
   if(z<21.&&dot(N,lightView)>.03){
     for(int k=1;k<=6;k++){
       float lung=.013+(float(k)+u)*.058;
       vec3 tratto=p+N*.017+lightView*lung;
       vec2 screenP=vec2(.5)+.5*fv*tratto.xy/max(.01,-tratto.z);
       vec3 vero=eye(screenP);
       float distacco=vero.z-tratto.z;
       float occ=smoothstep(.002,.017,distacco)*(1.-smoothstep(.044,.186,distacco));
       contatto=max(contatto,occ);
     }
   }
   return min(.52,ao*.141+.169*contatto*(1.-smoothstep(13.,21.,z)))*(1.-smoothstep(45.,106.,z));
  }
  void main(){
   vec3 p=eye(t);
   vec2 tex=t;
   float ora=status.x, luci=status.y, terrore=status.z;
   if(terrore>.01) {
      float onda=smoothstep(.71,.996,sin(ora*1.79+status.w));
      tex+=terrore*onda*.006*vec2(sin(19.*t.y+ora*3.6),sin(14.*t.x-ora*4.23));
   }
   vec3 c=max(vec3(0.),texture2D(rgba,tex).rgb);
   vec3 gleam=vec3(0.);
   for(int j=0;j<4;j++){
    vec2 dir=vec2(j<2?1.:-1.,(j==0||j==2)?1.:-1.);
    gleam+=max(texture2D(rgba,t+dir*3.1/vp).rgb-1.1,vec3(0.));
   }
   c+=min(gleam*.031,vec3(.19));
   if(dot(deltaLook,deltaLook)>0.0000004)c=mix(c,.5*(texture2D(rgba,t-deltaLook).rgb+texture2D(rgba,t+deltaLook).rgb),.43);
   if(enableAO>.5&&-p.z<106.)c*=vec3(1.)-obscurity(p)*vec3(.99,.947,.863);
   float dist2=dot(t-.5,t-.5);
   float gain=texture2D(exposure,vec2(.5)).r;
   c*=clamp(gain,.72,1.94)*(1.086-(.22+.45*terrore+.23*luci)*dist2);
   float luma=dot(c,vec3(.2126,.7152,.0722));
   c=mix(vec3(luma),c,.931+.054*sera-.061*luci);
   vec3 bassi=mix(vec3(.84,.942,1.04),vec3(.817,.918,1.161),luci);
   c*=mix(bassi,vec3(1.061,1.012,.945),smoothstep(.025,.45,luma));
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
   vec3 bright=max(vec3(0.),c-.51);
   c=min(c,vec3(.51))+.49*bright/(bright+.49);
   c*=mix(vec3(1.014,1.,.989),vec3(1.03,1.,.978),sera);
   float gr=fract(52.982*fract(dot(gl_FragCoord.xy+floor(ora*25.),vec2(.06711,.005837))));
   c+=vec3(gr-.5)*(.0026+.0021*luci)*smoothstep(.01,.082,luma);
   gl_FragColor=vec4(max(c,vec3(0.)),1.);
   #include <colorspace_fragment>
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
  return function (scene, cam, evening, dx, dy, sun, ao = true) {
    renderer.getDrawingBufferSize(wh);
    if (rt.width !== wh.x || rt.height !== wh.y) rt.setSize(wh.x, wh.y);
    const u = mat.uniforms;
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
    u.deltaLook.value.set(
      Math.max(-0.008, Math.min(0.008, dx * 0.11)),
      Math.max(-0.008, Math.min(0.008, -dy * 0.11)),
    );
    u.vp.value.copy(wh);
    u.nf.value.set(cam.near, cam.far);
    const state = scene.userData.atmosfera;
    const hour = state?.night ?? +evening * 0.33;
    const dark = T.MathUtils.smoothstep(hour, 0.39, 0.88);
    u.sunNdc.value.z *= 1 - T.MathUtils.smoothstep(hour, 0.37, 0.69) * 0.91;
    u.enableAO.value = +ao;
    u.sera.value = T.MathUtils.smoothstep(hour, 0.07, 0.37);
    u.status.value.set(state?.time || 0, dark, state?.horror || 0, state?.wave || 0);
    u.grade.value.set(1 + 0.057 * (state?.scarlet || 0), 1 - 0.039 * dark, 1 + 0.051 * dark);
    const dir = state?.direction || sun;
    if (dir) u.lightView.value.copy(dir).transformDirection(cam.matrixWorldInverse);
    else u.lightView.value.set(0.18, 0.68, 0.7);
    u.fv.value.set(cam.projectionMatrix.elements[0], cam.projectionMatrix.elements[5]);
    renderer.setRenderTarget(rt);
    renderer.render(scene, cam);
    const now = performance.now();
    const meter = metering.material.uniforms;
    meter.previous.value = eyeA.texture;
    meter.param.value.set(1 - Math.exp(-Math.min(100, now - prevTime) * 0.0029), dark, +!prevTime);
    prevTime = now;
    renderer.setRenderTarget(eyeB);
    renderer.render(metering, ortho);
    u.exposure.value = eyeB.texture;
    [eyeA, eyeB] = [eyeB, eyeA];
    renderer.setRenderTarget(null);
    renderer.render(quad, ortho);
  };
}
