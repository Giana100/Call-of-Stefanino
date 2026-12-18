import {
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector4,
} from 'three';

const { floor, sin, cos } = Math;
const n = 64;
// Sul telefono e con luce volumetrica disattivata si disegna una sola
// griglia di banchi sfumati, ancorata al terreno, con prova di profondità.
export function banchi(engine, layer) {
  const geo = new InstancedBufferGeometry();
  const plane = new PlaneGeometry(2, 2);
  geo.index = plane.index;
  geo.setAttribute('position', plane.attributes.position);
  const celle = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
  geo.setAttribute('cella', celle);
  geo.instanceCount = n;
  const u = {
    giorno: { value: new Vector4() },
    vento: { value: new Vector4() },
    cono: { value: new Vector4() },
    origine: { value: new Vector4() },
    fonti: { value: Array.from({ length: 4 }, () => new Vector4()) },
  };
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: u,
    vertexShader: `
      attribute vec4 cella;
      uniform vec4 giorno,vento,origine,cono,fonti[4];
      varying vec2 ala;
      varying vec4 tinta;
      varying float fase;
      void main(){
        vec3 p=cella.xyz;
        float a=cella.w;
        float tempo=giorno.x;
        float densita=giorno.y;
        float valle=1.-smoothstep(-12.,11.,p.y);
        vec2 moto=p.xz-vento.xy;
        float ondula=sin(.151*moto.x+.219*moto.y+a*1.5);
        p.xz+=vec2(2.9*ondula,1.38*cos(tempo*.123+a*2.));
        p.y+=.57+.33*ondula;
        float r=length(cameraPosition-p);
        float o=smoothstep(2.,9.,r)*(1.-smoothstep(26.,38.,r))*(.12+.08*ondula)*densita*(.54+.72*valle);
        float arancio=0.;
        for(int i=0;i<4;i++){
          vec3 s=fonti[i].xyz-p;
          arancio+=fonti[i].w/(12.+dot(s,s));
        }
        vec3 linea=p-origine.xyz;
        float z=dot(linea,cono.xyz);
        float forza=z>.21&&z<cono.w?origine.w*(1.-smoothstep(.006,.19,1.-z/max(.1,length(linea)))):0.;
        tinta=vec4(vec3(.123,.185,.252)+vec3(.31,.111,.028)*arancio+vec3(.21,.257,.3)*forza,o);
        fase=a+tempo*.11;
        ala=position.xy;
        vec4 v=viewMatrix*vec4(p,1.);
        v.xy+=ala*vec2(7.9+2.73*sin(a),2.1+valle+.57*cos(a));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying vec2 ala;
      varying vec4 tinta;
      varying float fase;
      void main(){
        vec2 p=ala;
        p.y+=.088*sin(p.x*6.1+fase)+.063*cos(fase+p.x*11.7);
        float d=max(0.,1.-dot(p,p));
        gl_FragColor=vec4(tinta.rgb,tinta.a*d*d);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const quad = new Mesh(geo, mat);
  quad.name = 'Banchi bassi';
  quad.frustumCulled = false;
  quad.visible = false;
  quad.renderOrder = 15;
  quad.raycast = () => {};
  layer.add(quad);
  let ix, iz;
  return (p) => {
    const film = engine.film;
    quad.visible = !!p.onda && !p.sotto && !p.riparo && (!film || !film.stats.volume);
    if (!quad.visible) return;
    const c = engine.cam.position;
    const x = floor(c.x / 10),
      z = floor(c.z / 10);
    if (ix !== x || iz !== z) {
      ix = x;
      iz = z;
      for (let j = 0; j < n; j++) {
        const a = x + (j % 8) - 4,
          b = z + floor(j / 8) - 4;
        const k = sin(24.113 * a + 41.717 * b) * 29;
        const px = (a + 0.5) * 10 + cos(k) * 2.2,
          pz = (b + 0.5) * 10 + sin(k) * 2.1;
        celle.setXYZW(j, px, engine.alt(px, pz), pz, k);
      }
      celle.needsUpdate = true;
    }
    u.giorno.value.set(p.time, Math.min(1.73, 46 / p.raggio) * (1 - 0.31 * p.mira), 0, 0);
    u.vento.value.set(p.ventoX, p.ventoZ, 0, 0);
    const map = engine.scene.userData;
    const f = map.lanterne;
    if (f && f.lunghezza > f.remote) {
      u.origine.value.copy(f.origini[f.remote]);
      u.cono.value.copy(f.assi[f.remote]);
    } else u.origine.value.w = 0;
    for (let i = 0; i < 4; i++) {
      const l = map.fanali?.[i]?.light;
      if (!l) u.fonti.value[i].w = 0;
      else u.fonti.value[i].copy(l.position).setW(l.intensity);
    }
  };
}
