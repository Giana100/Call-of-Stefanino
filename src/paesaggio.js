import { toni } from './render/stagioni.js';
// La normale delle chiome punta all'esterno dell'albero anche sul retro
// delle foglie. Il riflesso delle superfici opache non è adatto alle fronde.
export function foglie(T, m, brezza) {
  m.alphaTest = 0.35;
  m.shadowSide = T.DoubleSide;
  m.alphaToCoverage = false;
  m.roughness = 1;
  m.onBeforeCompile = (s) => {
    s.uniforms.brezza8 = brezza;
    s.uniforms.foglia13 = brezza.stagione;
    s.vertexShader =
      'uniform float brezza8;\nvarying vec2 ramo8;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
        ramo8 = vec2(.63,.5);
        #ifdef USE_INSTANCING
          vec3 albero = instanceMatrix[3].xyz;
          float tono = fract(dot(albero.xz,vec2(.16251,.07927)));
          float folta = smoothstep(.18,.97,transformed.y);
          ramo8 = vec2(folta,tono);
          float fase = brezza8*1.61 + dot(albero.xz,vec2(.32,.21)) + tono;
          transformed.xz+=vec2(.0031*sin(fase+transformed.y*3.18),.0016*sin(fase*1.2)) * folta;
        #endif
        #include <project_vertex>
        `,
      );
    s.fragmentShader =
      toni +
      'varying vec2 ramo8;\n' +
      s.fragmentShader
        .replace(
          '#include <normal_fragment_begin>',
          T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '') +
            '\nnormal=normalize(normal+viewMatrix[1].xyz*.35);\n',
        )
        .replace(
          '#include <opaque_fragment>',
          `
            vec3 tinta8 = mix(vec3(.926,.990,.949),vec3(1.057,1.02,.900),ramo8.y);
            float caduca8=1.;
            #ifdef USE_MAP
              float tipo8=floor(vMapUv.x*4.)+4.*floor(vMapUv.y*2.);
              if(tipo8==2. || tipo8==4. || tipo8==5.)caduca8=0.;
            #endif
            outgoingLight = (totalDiffuse * (.83+.24*ramo8.x)+ diffuseColor.rgb * .099)*tinta8 +
              totalEmissiveRadiance;
            outgoingLight=coloreFronde(outgoingLight,ramo8.y,caduca8);
            #include <opaque_fragment>
          `,
        );
  };
  m.customProgramCacheKey = () => 'luco.foglie.8';
}

// Riflessione semplificata sul reticolo dei torrenti. I triangoli più inclinati
// al margine rappresentano la riva umida. Nessun passaggio di rendering aggiuntivo.
export function torrente(m, cielo, tempo) {
  m.roughness = 0.78;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      cielo8: cielo.zenith,
      orizzonte8: cielo.horizon,
      sole8: cielo.lightdir,
      tempo8: tempo,
    });
    s.vertexShader =
      'varying vec3 argine8;\n' +
      s.vertexShader.replace('#include <project_vertex>', 'argine8 = position;\n#include <project_vertex>');
    s.fragmentShader =
      'varying vec3 argine8; uniform float tempo8; uniform vec3 cielo8,orizzonte8,sole8;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
          vec3 ng8 = normalize(cross(dFdx(argine8),dFdy(argine8)));
          float riva8 = 1.-smoothstep(.82,.991,abs(ng8.y));
          vec2 p8=argine8.xz;
          float d8=1.-smoothstep(37.,145.,length(vViewPosition));
          vec2 onda8=sin(p8*vec2(7.4,13.5)+p8.yx*vec2(4.5,-4.5)+tempo8*vec2(1.2,2.1));
          onda8+=sin(p8.yx*vec2(19.,6.2)+tempo8*.57+onda8)*.55;
          vec3 V8 = normalize(inverseTransformDirection(normalize(vViewPosition),viewMatrix));
          vec3 N8 = normalize(vec3(onda8.x*.031*d8,1.,onda8.y*.031*d8));
          vec3 R8 = reflect(-V8,N8);
          float f8=pow(1.-max(0.,dot(N8,V8)),3.);
          vec3 riflesso8=mix(vec3(.046,.075,.047),mix(orizzonte8,cielo8,smoothstep(.1,.8,R8.y)),smoothstep(.085,.5,R8.y));
          float luce8=pow(max(0.,dot(R8,sole8)),140.);
          vec3 acqua8=totalDiffuse*vec3(.68,.68,.61)+.012;
          acqua8=mix(acqua8,riflesso8,.047+.315*f8)+luce8*.41;
          vec3 fango8=(totalDiffuse+.025)*vec3(.85,.446,.286)*(.81+.15*sin(p8.x*7.+argine8.y*16.+onda8.x));
          outgoingLight=mix(acqua8,fango8,riva8);
          #include <opaque_fragment>
        `,
      );
  };
  m.customProgramCacheKey = () => 'luco.torrenti.8';
}

// Coordinate in metri per entrambe le superfici. Le frequenze oltre la
// risoluzione dello schermo svaniscono gradualmente anche in vista radente.
export function suolo(m, sfondo) {
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 suolo8;\n' +
      s.vertexShader.replace('#include <project_vertex>', 'suolo8=position;\n#include <project_vertex>');
    s.fragmentShader =
      `
      varying vec3 suolo8;
      float segno8(vec2 p) {
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float strato8(vec2 p, float filtro) {
        return (segno8(floor(p))-.5)*(1.-smoothstep(.28,1.37,filtro));
      }
    ` +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        `
        #include <map_fragment>
        vec2 terra8=suolo8.xz;
        float pixel8=length(fwidth(terra8));
        float vigore8=smoothstep(-.026,.05,diffuseColor.g-diffuseColor.r);
        vec2 direzione8=mat2(.823,.568,-.568,.823)*terra8;
        float alto8=strato8(direzione8*3.13,pixel8*3.13);
        float basso8=strato8(terra8*12.7+alto8*.22,pixel8*12.7);
        float stelo8=strato8(direzione8*vec2(69.,19.)+basso8,pixel8*38.);
        float grana8=strato8(terra8*95.+alto8,pixel8*95.);
        diffuseColor.rgb*=1.+.17*alto8+.29*basso8+(.32+vigore8*.31)*stelo8+.41*grana8;
        diffuseColor.rgb+=vigore8*vec3(.023,.016,.005)*(alto8+stelo8);
      `,
      );
    if (sfondo)
      s.fragmentShader = s.fragmentShader.replace(
        '#include <fog_fragment>',
        `
      #if defined(USE_FOG) && defined(FOG_EXP2)
        float distanza8=length(vViewPosition);
        float foschia8=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
        float aria8=(suolo8.y-cameraPosition.y)/max(.01,distanza8);
        float quota8=smoothstep(.013,.185,aria8);
        float oltre8=max(abs(suolo8.x)-1000.,abs(suolo8.z-50.)-900.);
        float rilievo8=smoothstep(26.,372.,oltre8)*quota8*(1.-smoothstep(.005,.009,fogDensity));
        vec3 velo8=fogColor*mix(vec3(1.),vec3(.786,.882,.986),rilievo8);
        gl_FragColor.rgb=mix(gl_FragColor.rgb,velo8,foschia8*(1.-.22*rilievo8));
      #else
        #include <fog_fragment>
      #endif
      `,
      );
  };
  m.customProgramCacheKey = () => (sfondo ? 'luco.collina.8' : 'luco.terreno.8');
}
