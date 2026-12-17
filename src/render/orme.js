import * as T from 'three';

// La posa dipende dalla fase dei passi, anche quando il numero dei
// fotogrammi cambia. Un solo buffer circolare per il battistrada umido.
export function orme(model, alt, quota = alt) {
  const capacity = 44;
  const geo = new T.PlaneGeometry(0.154, 0.337);
  const tempo = { value: 0 },
    dati = new T.InstancedBufferAttribute(new Float32Array(capacity * 3), 3);
  dati.setUsage(T.DynamicDrawUsage);
  geo.setAttribute('passo', dati);
  const mat = new T.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    uniforms: { ora: tempo },
    vertexShader: `
   attribute vec3 passo;
   varying vec2 st;
   varying float peso;
   uniform float ora;
   void main(){
     st=vec2((uv.x-.5)*passo.y,uv.y);
     peso=passo.z*(1.-smoothstep(2.9,13.,ora-passo.x));
     gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
    fragmentShader: `
   varying vec2 st;
   varying float peso;
   void main(){
     float x=st.x+.047*sin(st.y*4.7);
     vec2 punta=vec2(x*.926,(st.y-.69)*1.308);
     vec2 tallone=vec2(x,(st.y-.191)*1.733);
     float d=min(length(punta)-.32,length(tallone)-.27);
     float aa=clamp(fwidth(d),.009,.078);
     float suola=1.-smoothstep(-aa,aa,d);
     float riga=abs(fract(st.y*12.+abs(x)*1.37)-.5);
     suola*=.17+.83*smoothstep(.072,.126,riga)*smoothstep(.022,.046,abs(abs(x)-.148));
     gl_FragColor=vec4(.046,.031,.019,peso*suola);
     #include <colorspace_fragment>
   }`,
  });
  const marks = new T.InstancedMesh(geo, mat, capacity);
  marks.name = 'Impronte';
  marks.frustumCulled = false;
  marks.count = 0;
  marks.visible = false;
  marks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  model.add(marks);
  const m = new T.Matrix4();
  let next = 0,
    previousStep = -1,
    last = -40,
    umidita = 0;

  function update(dt, s, env) {
    const now = (tempo.value += dt);
    if (!Number.isFinite(s.phase) || env?.mode === 'menu') {
      previousStep = -1;
      marks.visible = false;
      marks.count = next = 0;
      umidita = 0;
      return;
    }
    marks.visible = marks.count > 0 && now - last < 13;
    const step = Math.floor(s.phase / Math.PI);
    if (step === previousStep) return;
    previousStep = step;
    if (!s.onGround || s.indoor || s.layer || s.speed < 0.158 || s.prone > 0.54) return;
    const lato = step % 2 === 0 ? 1 : -1,
      ux = Math.cos(s.yaw),
      uz = Math.sin(s.yaw);
    const x = s.x + 0.104 * lato * ux,
      z = s.z + 0.104 * lato * uz;
    const suolo = alt(x, z, true);
    const terra = suolo === 'Sentieri' || suolo === 'Campo';
    umidita = Math.max(0, umidita - 0.129, env?.wet || 0, terra ? 0.83 : 0);
    if (umidita < 0.1 || (!terra && !['Strade', 'Parcheggi', 'Piazze'].includes(suolo))) return;
    const y = alt(x, z);
    if (Math.abs(quota(x, z) - s.feet) > 0.088 || Math.abs(y - s.feet) > 0.33) return;
    const gx = (alt(x + 0.12, z) - alt(x - 0.12, z)) / 0.24,
      gz = (alt(x, z + 0.12) - alt(x, z - 0.12)) / 0.24;
    if (Math.hypot(gx, gz) > 0.35) return;
    // L'asse y del rettangolo punta nella stessa direzione del piede.
    m.set(ux, uz, 0, x, gx * ux + gz * uz, gx * uz - gz * ux, 1, y + 0.004, uz, -ux, 0, z, 0, 0, 0, 1);
    marks.setMatrixAt(next, m);
    dati.setXYZ(next, now, lato, umidita * (terra ? 0.63 : 0.44));
    dati.needsUpdate = marks.instanceMatrix.needsUpdate = true;
    last = now;
    next = (next + 1) % capacity;
    marks.count = Math.min(capacity, marks.count + 1);
    marks.visible = true;
  }
  return { update, marks };
}
