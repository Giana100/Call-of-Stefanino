import { Vector4, MathUtils } from 'three';

// Il cielo resta libero di cambiare. La sonda HDR serve all'illuminazione
// diffusa e alle riflessioni filtrate secondo la rugosità del materiale.
export function sonde(scene, renderer, pbr, fill) {
  const reflection = pbr.panorama;
  renderer.initTexture(reflection);
  scene.environment = reflection;
  scene.environmentRotation.y = 2.04;
  const u = {
    l13Orario: { value: 0 },
    l13Probe: { value: pbr.volume },
    l13Sole: { value: new Vector4(1, 0, 1, 1) },
  };
  renderer.initTexture(pbr.volume);
  const night = MathUtils.smoothstep;
  function update(state, weather, q = 1) {
    const f = night(state?.night ?? 0, 0.12, 0.86);
    const cloud = state?.clouded || 0;
    const strength = (1 - 0.88 * f) * (1 - 0.42 * cloud) * (1 - 0.75 * (state?.blackout || 0));
    if (reflection) {
      scene.environmentIntensity = 0.295 * strength;
      if (weather) fill.intensity *= 0.78 + 0.12 * f;
    }
    u.l13Orario.value = state?.power || 0;
    u.l13Sole.value.set(strength, state?.wet || 0, q, 1 - 0.48 * f);
  }
  update(null, true);
  return { reflection, update, u };
}

// Ricostruzione della visibilità del cielo alle quote intermedie.
// Le due metà della texture hanno la stessa griglia orizzontale da 2 metri.
export const sondaPars = `
uniform sampler2D l13Probe;
uniform vec4 l13Sole;
vec2 l13coord(vec2 p) {
 return clamp((p+vec2(1024.,974.))*vec2(.00048828125,.000244140625),vec2(.0006),vec2(.9994,.4994));
}
vec4 l13irr(vec3 p,vec3 worldN) {
 vec2 uv=l13coord(p.xz+1.39*worldN.xz);
 vec4 lo=texture2D(l13Probe,uv), hi=texture2D(l13Probe,uv+vec2(0.,.5));
 float elev=p.y-(hi.r*159.375-55.);
 float occlusion=mix(lo.a,hi.b,smoothstep(.9,5.5,elev));
 occlusion=mix(occlusion,hi.a,smoothstep(5.5,10.,elev))*(1.-smoothstep(10.,16.,elev));
 vec3 bounce=lo.rgb*(occlusion/max(.001,lo.a));
 return vec4(bounce,occlusion);
}
// Campionamento dell'orizzonte locale intorno al punto di riflessione.
float l13wall(vec3 point,vec3 dir,float r){
 vec4 a=texture2D(l13Probe,l13coord(point.xz+dir.xz*r)+vec2(0.,.5));
 float roof=a.r*159.375-55.+a.g*31.875;
 return smoothstep(-.9,.8,roof-point.y-dir.y*r);
}
`;
export const sondaGI = `
  vec3 l13N=inverseTransformDirection(geometryNormal,viewMatrix);
  vec4 l13gi=l13irr(l13P,l13N);
  reflectedLight.indirectDiffuse *= 1.-.73*l13gi.a;
  reflectedLight.indirectDiffuse += diffuseColor.rgb*l13gi.rgb*(.24*l13Sole.x);
  reflectedLight.indirectSpecular *= 1.-.54*l13gi.a;
`;
