// Patina procedurale in coordinate metriche. Nessuna macchia rappresenta un
// rilievo dello stato di conservazione. Le texture e i rilievi esistenti restano attivi.
const calce = new Set(['Calce', 'Intonaco', 'Annessi']);
const pietra = new Set(['Sasso', 'Pietre', 'Pietra a vista', 'Muratura', 'Laterizio']);
const asfalto = new Set(['Strade', 'Parcheggi']);
const selciato = new Set(['Marciapiedi', 'Piazze', 'Sentieri']);

// Un solo volume R8 condiviso. Il filtro mipmap elimina i dettagli sotto il pixel.
function campo(T) {
  const n = 64;
  const pixels = new Uint8Array(n ** 3);
  let seed = 741839;
  for (let i = 0; i < pixels.length; i++) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    pixels[i] = seed >>> 24;
  }
  const t = new T.Data3DTexture(pixels, n, n, n);
  t.name = 'Luco · grana volumetrica';
  t.format = T.RedFormat;
  t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping;
  t.generateMipmaps = true;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

// Le tre direzioni hanno periodi differenti. La scala fine segue il mondo,
// senza cuciture sulle giunzioni tra UV, materiali e settori.
const base = `
  vec3 lp = vLucoPatina.xyz;
  vec3 lucoOblique = mat3(0.80,0.00,0.60,  0.36,0.80,-0.48,  -0.48,0.60,0.64) * lp;
  float lucoLarge = texture(lucoGrana,lucoOblique * (0.364/64.)).r - 0.5;
  float lucoMedium = texture(lucoGrana,lp * (2.183/64.) + vec3(.37,.18,.73)).r - 0.5;
  float lucoSpots = texture(lucoGrana,lucoOblique.zxy * (13.72/64.) + .45).r - 0.5;
  float lucoGrain = texture(lucoGrana,lp.yzx * (96.44/64.) + .57).r - 0.5;
  float lucoWear = lucoMedium + .59*lucoSpots + .42*lucoGrain;
  float lucoNear = 1.0-smoothstep(19.,74.,length(vViewPosition));
`;

const parete = `
  // Umidità capillare ed efflorescenze. L'altezza viene interpolata tra i
  // punti di appoggio di ciascuna parete, anziché fissata a quota costante.
  float lucoRise = vLucoPatina.w;
  float lucoEdge = .34 + .44*lucoLarge + .33*lucoMedium + .17*lucoSpots + .08*lucoGrain;
  float lucoBase = (1.-smoothstep(.01,.28,lucoRise)) * lucoNear;
  float lucoDamp = (1.-smoothstep(lucoEdge-.20,lucoEdge+.12,lucoRise))*lucoNear;
  float lucoSalt = (1.-smoothstep(.0,.086,abs(lucoRise-lucoEdge))) * lucoNear;
  float lucoMoss = lucoDamp * smoothstep(.01,.37,lucoWear+.55*lucoLarge) * (.29+.71*lucoBase);
  float lucoFlake = smoothstep(.26,.56,lucoWear+.48*lucoLarge) * lucoNear;
  diffuseColor.rgb *= 1.+.19*lucoLarge + .105*lucoMedium + .081*lucoSpots + .105*lucoGrain;
  diffuseColor.rgb *= 1.-.24*lucoDamp-.19*lucoBase;
  diffuseColor.rgb *= mix(vec3(1.),vec3(.59,.74,.46),lucoMoss);
  diffuseColor.rgb *= 1.+.086*lucoSalt;
  #ifdef LUCO_INTONACO
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.29,.243,.183),lucoFlake*(.14+.33*lucoDamp));
  #else
    diffuseColor.rgb *= 1.-.18*lucoFlake;
  #endif
  roughnessFactor = clamp(roughnessFactor+.09*lucoWear-.14*lucoDamp+.047*lucoSalt,.58,.98);
`;

const piano = `
  float lucoPatch = smoothstep(.133,.37,lucoLarge+.48*lucoMedium+.22*lucoSpots);
  #ifdef LUCO_ASFALTO
    // Variazioni di aggregato e di usura, senza tracciare false linee stradali.
    diffuseColor.rgb *= 1.+.17*lucoLarge+.14*lucoMedium+.12*lucoSpots+.27*lucoGrain;
    diffuseColor.rgb *= mix(vec3(1.),vec3(.79,.817,.835),lucoPatch);
    roughnessFactor = clamp(roughnessFactor+.09*lucoWear-.13*lucoPatch,.61,.975);
  #else
    diffuseColor.rgb *= 1.+.179*lucoLarge+.109*lucoMedium+.096*lucoSpots+.14*lucoGrain;
    float lucoSeam = 1.-smoothstep(.042,.16,dot(diffuseColor.rgb,vec3(.213,.715,.072)));
    diffuseColor.rgb *= mix(vec3(1.),vec3(.67,.81,.53),lucoPatch*lucoSeam*lucoNear);
    roughnessFactor = clamp(roughnessFactor+.12*lucoWear-.048*lucoPatch,.66,.975);
  #endif
`;

// Un gradiente in spazio schermo è sufficiente per la grana ravvicinata.
// Non introduce altre letture di texture né modifica la normale di ombreggiatura da lontano.
const rilievo = `
  float lucoHeight = lucoGrain + .32*lucoSpots;
  vec2 lucoSlope = vec2(dFdx(lucoHeight),dFdy(lucoHeight));
  vec3 lucoFine = vec3(lucoSlope,0.);
  normal = normalize(normal - (lucoFine-normal*dot(lucoFine,normal))*(.109*lucoNear));
`;

export function patina(T, model, alt) {
  const map = campo(T);
  const seen = new Set();
  const pos = new T.Vector3();
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.material?.isMeshStandardMaterial) return;
    const m = o.material;
    const tipo = calce.has(m.name)
      ? 'INTONACO'
      : pietra.has(m.name)
        ? 'PIETRA'
        : asfalto.has(m.name)
          ? 'ASFALTO'
          : selciato.has(m.name)
            ? 'SELCE'
            : '';
    if (!tipo) return;
    const verticale = tipo === 'INTONACO' || tipo === 'PIETRA';
    if (verticale && !o.geometry.hasAttribute('lucoTerra')) {
      const g = o.geometry,
        p = g.attributes.position;
      const rise = new Float32Array(p.count);
      let px, pz, floor;
      for (let i = 0; i < p.count; i++) {
        pos.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        if (pos.x !== px || pos.z !== pz) {
          px = pos.x;
          pz = pos.z;
          floor = alt(px, pz);
        }
        rise[i] = pos.y - floor;
      }
      g.setAttribute('lucoTerra', new T.BufferAttribute(rise, 1));
    }
    if (seen.has(m) || m.userData.lucoPatina) return;
    seen.add(m);
    m.userData.lucoPatina = true;
    const original = m.onBeforeCompile;
    const key = m.customProgramCacheKey();
    m.onBeforeCompile = function (shader, renderer) {
      original.call(this, shader, renderer);
      shader.uniforms.lucoGrana = { value: map };
      shader.vertexShader =
        (verticale ? 'attribute float lucoTerra;\n' : '') +
        'varying vec4 vLucoPatina;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvLucoPatina=vec4((modelMatrix*vec4(transformed,1.)).xyz,' +
            (verticale ? 'lucoTerra' : '0.') +
            ');\n',
        );
      shader.fragmentShader =
        '#define LUCO_' +
        tipo +
        '\nuniform highp sampler3D lucoGrana;\nvarying vec4 vLucoPatina;\n' +
        shader.fragmentShader
          .replace(
            '#include <roughnessmap_fragment>',
            '#include <roughnessmap_fragment>\n' + base + (verticale ? parete : piano),
          )
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + rilievo);
    };
    m.customProgramCacheKey = () => key + '.patina.' + tipo;
    m.needsUpdate = true;
  });
}
