// Sedi in metri Blender [est, nord, quota, altezza del diffusore sul terreno].
// Il ritorno di aggiorna è true solo finché la dissolvenza richiede altri frame.
export function luciSerali(T, scene, lamps = [], shops = []) {
  const layer = new T.Group();
  layer.name = 'Luci del borgo';
  layer.visible = false;
  const sources = [],
    pos = [],
    extent = [],
    uv = [],
    indices = [];
  function add([east, north, z, h], shop) {
    if (![east, north, z].every(Number.isFinite)) return;
    const p = new T.Vector3(east, z - (shop ? 0.024 : 0.047), -north);
    const height = Number.isFinite(h) ? Math.max(3, Math.min(h, 9)) : 6;
    sources.push({
      p,
      shop,
      id: sources.length,
      power: shop ? 3.15 : 1.23 * height * height,
      radius: shop ? 5.6 : 2.12 * height,
      held: false,
      goal: 0,
      score: 0,
    });
    const i = pos.length / 3;
    for (let k = 0; k < 4; k++) {
      pos.push(p.x, p.y, p.z);
      extent.push(shop ? 0.46 : 0.89, shop ? 1 : 0);
    }
    uv.push(-1, -1, 1, -1, 1, 1, -1, 1);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  for (const row of lamps) add(row, false);
  for (const row of shops) add(row, true);
  if (!sources.length) return () => false;
  scene.add(layer);

  // Un solo disegno per le aureole. Ogni frammento viene confrontato con la
  // profondità del mondo, alla quota del diffusore. Nessuna texture aggiuntiva.
  const geo = new T.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('extent', new T.Float32BufferAttribute(extent, 2));
  const fade = { value: 0 };
  const shader = new T.ShaderMaterial({
    name: 'Luce diffusa dai vetri',
    uniforms: { fade },
    transparent: true,
    blending: T.AdditiveBlending,
    depthTest: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      attribute vec2 extent;
      varying vec2 localUV;
      varying float visibleLight;
      varying float shop;
      #include <logdepthbuf_pars_vertex>
      void main(){
        localUV=uv;
        shop=extent.y;
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        vec3 eye=cameraPosition-position;
        float d=max(.001,length(eye));
        // Il cappello del lampione oscura il vetro nella vista dall'alto.
        float below=1.-smoothstep(-.035,.185,eye.y/d);
        visibleLight=step(.001,extent.x)*mix(below,1.,shop)*smoothstep(.3,1.4,d)*
          (1.-smoothstep(56.,mix(206.,116.,shop),d));
        float r=min(extent.x+.0027*d,.145*d);
        mvPosition.xy+=uv*r;
        gl_Position=projectionMatrix*mvPosition;
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader: `
      uniform float fade;
      varying vec2 localUV;
      varying float visibleLight;
      varying float shop;
      #include <logdepthbuf_pars_fragment>
      void main(){
        #include <logdepthbuf_fragment>
        float rr=dot(localUV,localUV);
        if(rr>1.||visibleLight<.001)discard;
        vec2 v=localUV*vec2(1.,mix(2.4,1.05,shop));
        float core=exp(-64.*dot(v,v));
        float spread=.24*exp(-15.*rr)+.092*exp(-5.5*rr);
        float k=min(.99,.92*core+spread)*fade*visibleLight;
        vec3 light=mix(vec3(1.,.308,.074),vec3(1.,.79,.49),core);
        gl_FragColor=vec4(light,k);
        #include <colorspace_fragment>
      }`,
  });
  const glow = new T.Mesh(geo, shader);
  glow.name = 'Aloni dei lampioni e delle vetrine';
  glow.frustumCulled = false;
  glow.renderOrder = 20;
  glow.raycast = () => {};
  layer.add(glow);

  // Quattro luci riutilizzabili. La loro posizione cambia solo a intensità
  // nulla, così il passaggio fra due punti vicini non trascina la luce.
  const slots = [];
  scene.userData.fanali = slots;
  scene.userData.lampade = sources;
  for (let i = 0; i < Math.min(4, sources.length); i++) {
    const light = new T.PointLight(0xffc786, 0, 12, 2);
    light.name = 'Riflesso locale ' + (i + 1);
    light.castShadow = false;
    layer.add(light);
    slots.push({ light, src: null, f: 0 });
  }
  const nearest = [];
  let limite = slots.length;
  function select(camera) {
    nearest.length = 0;
    for (const a of sources) {
      a.goal = 0;
      if (
        !a.shop &&
        (scene.userData.buio?.has(a.id) ||
          scene.userData.spentoLocale === a.id ||
          scene.userData.rintocchi?.has(a.id))
      )
        continue;
      const d = camera.distanceTo(a.p);
      const outer = a.shop ? 36 : 55;
      if (d >= outer) continue;
      // Tre metri di isteresi per i punti già accesi, anche a pari distanza.
      a.score = d - (a.held ? 3 : 0);
      nearest.push(a);
    }
    nearest.sort((a, b) => a.score - b.score);
    nearest.length = Math.min(nearest.length, limite);
    for (const a of nearest) {
      const end = a.shop ? 36 : 55;
      a.goal = 1 - T.MathUtils.smoothstep(camera.distanceTo(a.p), end * 0.54, end);
    }
  }
  let last = 0;
  const here = new T.Vector3(1e5, 1e5, 1e5);
  let off = 0,
    spentoLocale,
    rintocchi;
  return function aggiorna(camera, evening) {
    const taglio = scene.userData.limiteFanali ?? slots.length;
    if (taglio !== limite) {
      limite = taglio;
      here.x = 1e5;
      for (let i = taglio; i < slots.length; i++) {
        const slot = slots[i];
        if (slot.src) slot.src.held = false;
        slot.src = null;
        slot.f = slot.light.intensity = 0;
      }
    }
    const spenti = scene.userData.buio;
    if (
      rintocchi !== scene.userData.rintocchi ||
      off !== (spenti?.size || 0) ||
      spentoLocale !== scene.userData.spentoLocale
    ) {
      spentoLocale = scene.userData.spentoLocale;
      rintocchi = scene.userData.rintocchi;
      off = spenti?.size || 0;
      const sizes = geo.getAttribute('extent');
      for (let i = 0; i < lamps.length; i++)
        for (let j = 0; j < 4; j++)
          sizes.setX(i * 4 + j, spenti?.has(i) || spentoLocale === i || rintocchi?.has(i) ? 0 : 0.89);
      sizes.needsUpdate = true;
      here.x = 1e5;
    }
    const meteo = scene.userData.atmosfera;
    const intensita = meteo?.power ?? (evening ? 1 : 0);
    // Conserviamo la configurazione di luci durante le intermittenze. Il cambio
    // del numero di sorgenti farebbe ricompilare tutti gli shader dei materiali.
    if (!meteo?.cinema && intensita <= 0) {
      if (layer.visible) {
        layer.visible = false;
        for (const slot of slots) {
          if (slot.src) slot.src.held = false;
          slot.src = null;
          slot.light.intensity = slot.f = 0;
        }
        fade.value = 0;
      }
      return false;
    }
    const now = performance.now(),
      fresh = !layer.visible;
    const dt = fresh ? 1 / 60 : Math.min(0.067, Math.max(0.002, (now - last) * 0.001));
    last = now;
    layer.visible = true;
    fade.value = meteo ? intensita : Math.min(1, fade.value + dt * 3.8);
    if (fresh || here.distanceToSquared(camera) > 0.01) {
      select(camera);
      here.copy(camera);
    }
    let active = fade.value < 1;
    for (let i = 0; i < limite; i++) {
      const slot = slots[i];
      const { src, light } = slot;
      // Per pochi istanti l'ultimo fanale illumina il volto di taglio.
      // Riusa il punto luce esistente per non cambiare gli shader compilati.
      const figura = scene.userData.ribalta;
      if (figura && i === limite - 1) {
        if (src) src.held = false;
        slot.src = null;
        slot.f = 0;
        slot.ribalta = true;
        const angolo = figura.yaw - 0.72;
        light.position.set(
          figura.x + 1.28 * Math.sin(angolo),
          figura.y + 1.36 * figura.scale,
          figura.z + 1.28 * Math.cos(angolo),
        );
        light.distance = 3.92;
        light.decay = 2;
        light.color.set(figura.id === 'nebbia' ? 0x8eefff : figura.id === 'specchio' ? 0xffc4a4 : 0xffd8ac);
        light.intensity = (1 - figura.velo) * 5.8;
        active = true;
        continue;
      }
      if (slot.ribalta) {
        slot.ribalta = false;
        light.intensity = 0;
        here.x = 1e5;
      }
      const target = src ? src.goal : 0;
      const step = dt * (target < slot.f ? 5.5 : 3.8);
      slot.f += T.MathUtils.clamp(target - slot.f, -step, step);
      if (Math.abs(slot.f - target) < 1e-5) slot.f = target;
      if (src) {
        const tremolio = meteo
          ? 1 - meteo.flick * 0.57 * Math.pow(0.5 + 0.5 * Math.sin(meteo.time * 14.68 + src.p.x * 1.6), 3)
          : 1;
        light.intensity = src.power * slot.f * intensita * tremolio;
        if (slot.f !== target) active = true;
        if (slot.f === 0) {
          src.held = false;
          slot.src = null;
        }
      }
      if (!slot.src) {
        const next = nearest.find((a) => !a.held && a.goal > 0);
        if (!next) continue;
        slot.src = next;
        next.held = true;
        light.position.copy(next.p);
        light.position.y -= next.shop ? 0.055 : 0.134;
        light.color.set(next.shop ? 0xffb46e : 0xffc786);
        light.distance = next.radius;
        light.decay = next.shop ? 1.38 : 2;
        active = true;
      }
    }
    return active;
  };
}
