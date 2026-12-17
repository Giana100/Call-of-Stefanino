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
