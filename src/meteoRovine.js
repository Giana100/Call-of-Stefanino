import * as T from 'three';
import geo from './geo.json' with { type: 'json' };

// Ricaviamo le rovine dai vertici delle case già presenti. Il piccolo registro
// delle quote iniziali permette di tornare al giorno senza ricaricare il GLB.
class Cedimenti {
  constructor(engine) {
    this.engine = engine;
    this.batches = null;
    this.k = 0;
  }
  indicizza() {
    const { model, alt } = this.engine;
    const zone = new Map(),
      key = (x, z) => Math.floor(x / 9) * 1000 + Math.floor(z / 9);
    const areas = [];
    for (const b of geo.buildings) {
      if (b.h < 5 || b.h > 14) continue;
      const scelta = b.id === '103761' || b.id === '104405';
      if (!scelta && Math.abs(+b.id) % 9 !== 3) continue;
      const [x, z] = b.p[scelta ? 3 : 1];
      const top = alt(x, z) + b.h;
      const patch = { x, z, top, r: scelta ? 6.94 : 4.67, bend: scelta ? 1.74 : 1.85 };
      if (!Number.isFinite(top) || areas.some((p) => Math.hypot(p.x - x, p.z - z) < 12)) continue;
      areas.push(patch);
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const id = key(x + i * 9, z + j * 9);
          if (!zone.has(id)) zone.set(id, []);
          zone.get(id).push(patch);
        }
    }
    const batches = [],
      seen = new Set();
    model.traverse((o) => {
      if (
        !o.isMesh ||
        o.isInstancedMesh ||
        seen.has(o.geometry) ||
        !/^Borgo|^Finiture|^Centro.storico/.test(o.name)
      )
        return;
      // I tetti calpestabili fanno parte della simulazione. In partita possono
      // cedere insegne e persiane. Le falde e gli appoggi restano alle quote del server.
      if (this.engine.roofs && !/Persiane|Insegne/.test(o.name)) return;
      seen.add(o.geometry);
      const a = o.geometry.attributes.position,
        original = [],
        ids = [],
        delta = [];
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i),
          y = a.getY(i),
          z = a.getZ(i),
          near = zone.get(key(x, z));
        if (!near) continue;
        for (const patch of near) {
          const h = y - patch.top;
          if (h < -2.1 || h > 4.8) continue;
          const d = Math.hypot(x - patch.x, z - patch.z);
          if (d >= patch.r) continue;
          const n = T.MathUtils.smoothstep(h, -2.1, -0.41) * Math.max(0, 1 - d / patch.r);
          original.push(y);
          ids.push(i);
          delta.push(n * patch.bend * (0.97 + 0.033 * Math.sin(x * 4.57 + z * 3.115)));
          break;
        }
      }
      if (ids.length) batches.push({ a, original, ids, delta });
    });
    this.batches = batches;
  }
  set(degrado) {
    const k = degrado < 16 ? 0 : Math.min(1, 0.43 + (degrado - 16) * 0.057);
    if (k === this.k) return;
    if (!this.batches) this.indicizza();
    for (const { a, original, ids, delta } of this.batches) {
      for (let i = 0; i < ids.length; i++) a.setY(ids[i], original[i] - delta[i] * k);
      a.needsUpdate = true;
    }
    this.k = k;
    this.engine.touchShadow?.();
  }
}

// Un solo draw per i pennacchi vicini, con sei campioni di densità lungo il raggio.
// I ciottoli e le travi alla base condividono le istanze del resto delle rovine.
function focolaio() {
  const geo = new T.PlaneGeometry(1, 1);
  const mat = new T.ShaderMaterial({
    uniforms: { clockFire: { value: 0 }, calore: { value: 0 } },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
    vertexShader: `
     varying vec2 texF;
     varying float seedF;
     void main(){
       texF=uv;
       vec4 origine=instanceMatrix[3];
       seedF=fract(origine.x*.6797+origine.z*.374);
       vec4 p=modelViewMatrix*origine;
       vec2 ingombro=vec2(2.6,4.8)*instanceMatrix[0].x;
       p.xy+=vec2(position.x,position.y+.5)*ingombro;
       gl_Position=projectionMatrix*p;
     }
   `,
    fragmentShader: `
    varying vec2 texF;
    varying float seedF;
    uniform float clockFire,calore;
    float fr3(vec3 p){
      vec3 r=fract(p*vec3(.1031,.1030,.0973));r+=dot(r,r.yzx+33.33);
      return fract((r.x+r.y)*r.z);
    }
    float gas(vec3 p){
      vec3 a=floor(p),q=fract(p);q=q*q*(3.-2.*q);
      vec3 x=vec3(1.,0.,0.),y=x.zxy,z=x.yzx;
      return mix(mix(mix(fr3(a),fr3(a+x),q.x),mix(fr3(a+y),fr3(a+x+y),q.x),q.y),
        mix(mix(fr3(a+z),fr3(a+x+z),q.x),mix(fr3(a+y+z),fr3(a+1.),q.x),q.y),q.z);
    }
    void main(){
      float h=texF.y,t=clockFire+seedF*14.2;
      float x=texF.x-.5-.147*h-.05*sin(8.3*h-t*.84);
      float ds=0.,f=0.;
      for(int j=0;j<6;j++){
        float z=(float(j)-2.5)*.122;
        float d=length(vec2(x,z));
        vec3 campo=vec3(x*5.,h*8.-t*1.63,z*6.);
        float n=.71*gas(campo)+.29*gas(2.7*campo+t*.87);
        float radio=.072+.137*h+.34*n;
        ds+=max(0.,radio-d)*n;
        f+=max(0.,.115+.325*n-d-h*.74)*n;
      }
      float a=clamp(ds*1.47,0.,.81)*(1.-smoothstep(.38,.99,h))*(1.-smoothstep(.403,.499,abs(texF.x-.5)));
      float focus=clamp(f*3.1,0.,1.);
      vec3 ash=mix(vec3(.022,.023,.031),vec3(.135,.111,.104),clamp(ds*.58,0.,1.));
      vec3 fire=mix(vec3(3.46,.27,.026),vec3(4.61,1.52,.107),focus*focus);
      vec3 c=mix(ash,fire,smoothstep(.022,.78,focus));
      c+=vec3(.68,.126,.019)*exp(-dot(vec2(x,h*1.87),vec2(x,h*1.87))*17.);
      gl_FragColor=vec4(c,max(a,focus*.95)*calore*smoothstep(.0,.008,h));
      #include <colorspace_fragment>
    }`,
  });
  const o = new T.InstancedMesh(geo, mat, 14);
  o.name = 'Fumo e tizzoni';
  o.frustumCulled = false;
  o.renderOrder = 13;
  o.raycast = () => {};
  return o;
}

function rumore(seed = 71) {
  let x = seed;
  return () => (x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function tipo(geo, name, max, receive = true) {
  const mat = new T.MeshStandardMaterial({ roughness: 0.87, metalness: 0.03, flatShading: true });
  const obj = new T.InstancedMesh(geo, mat, max);
  obj.setColorAt(0, new T.Color(0xffffff));
  obj.count = 0;
  obj.name = name;
  obj.frustumCulled = false;
  obj.receiveShadow = receive;
  obj.castShadow = receive;
  obj.instanceMatrix.setUsage(T.DynamicDrawUsage);
  obj.raycast = () => {};
  return obj;
}

export class Rovine {
  constructor(engine, root) {
    this.engine = engine;
    this.cedimenti = new Cedimenti(engine);
    this.group = new T.Group();
    this.group.name = 'Luco dopo il tramonto';
    this.group.visible = false;
    root.add(this.group);
    this.cocci = tipo(new T.DodecahedronGeometry(0.5, 0), 'Calcinacci, ciottoli e mattoni', 1150);
    this.assi = tipo(new T.BoxGeometry(1, 1, 1), 'Attrezzi, assi e carta', 550);
    this.erba = tipo(new T.ConeGeometry(0.5, 1, 4), 'Erbacce', 870, false);
    this.botti = tipo(new T.CylinderGeometry(0.47, 0.49, 1, 10), 'Bidoni rovesciati', 66);
    this.sagome = tipo(new T.SphereGeometry(0.5, 6, 5), 'Apparizioni', 150, false);
    this.sagome.material.transparent = true;
    this.sagome.material.opacity = 0.76;
    this.sagome.material.depthWrite = false;
    this.blocchi = [this.cocci, this.assi, this.erba, this.botti];
    this.fiamme = focolaio();
    this.fiamme.count = 0;
    this.lume = new T.PointLight(0xff762d, 0, 7.5, 1.47);
    this.lume.name = 'Riflessi delle braci';
    // La luce rimane nello stesso gruppo delle luci stradali. Variarne
    // l’intensità non cambia la variante di shader all’inizio di una fase.
    (engine.scene.getObjectByName('Luci del borgo') || this.group).add(this.lume);
    this.group.add(...this.blocchi, this.fiamme, this.sagome);
    this.origini = [];
    this.fuochi = [];
    this.ombre = [];
    this.pos = new T.Vector3(1e5, 1e5, 1e5);
    this.degrado = -1;
    this.menu = false;
    this.m = new T.Object3D();
    this.col = new T.Color();
    // Coordinate locali della terrazza del Valeri. Il passaggio centrale rimane libero.
    const locale = (u, v) => [
      61.41447 + 0.55179772 * u + 0.83397799 * v,
      -141.14438 - 0.83397799 * u + 0.55179772 * v,
    ];
    this.origini.push(
      [...locale(-0.92, 4.11), 0, 1],
      [...locale(4.97, 3.17), 1, 1],
      [...locale(-4.34, 3.52), 2, 1],
      [...locale(0.1, 1.17), 3, 1],
      [...locale(3.93, 0.67), 4, 1],
      [...locale(5.54, 5.3), 5, 1],
      [...locale(-0.53, 5.97), 6, 1],
      [...locale(7.23, 5.83), 7, 1],
      [...locale(2.27, 4.97), 8, 1],
    );
    for (const p of geo.props) {
      if (p.type === 'Luce stradale' || p.type === 'Dissuasori' || p.type === 'Cestini')
        this.origini.push([p.x, p.z, this.origini.length, 0]);
    }
    for (const b of geo.buildings) {
      if (b.p.length < 4 || b.h < 4) continue;
      const [[x, z], [x2, z2]] = b.p;
      const len = Math.hypot(x2 - x, z2 - z);
      if (len < 3) continue;
      for (const lato of [1, -1]) {
        const a = (x + x2) * 0.5 + (z - z2) * lato * 0.94,
          c = (z + z2) * 0.5 + (x2 - x) * lato * 0.94;
        if (!engine.blocked(a, c)) {
          this.origini.push([a, c, this.origini.length, 0]);
          break;
        }
      }
    }
  }
  piece(obj, x, y, z, w, h, d, rx, ry, rz, c) {
    if (obj.count >= obj.instanceMatrix.count) return;
    this.m.position.set(x, y, z);
    this.m.scale.set(w, h, d);
    this.m.rotation.set(rx, ry, rz);
    this.m.updateMatrix();
    obj.setMatrixAt(obj.count, this.m.matrix);
    obj.setColorAt(obj.count++, this.col.set(c));
  }
  build(degrado, quality, menu) {
    const { alt, cam } = this.engine;
    const { x: cx, z: cz } = cam.position;
    const range = [45, 72, 96][quality];
    const pos = this.origini
      .filter(([x, z]) => Math.hypot(x - cx, z - cz) < range)
      .sort((a, b) => (a[0] - cx) ** 2 + (a[1] - cz) ** 2 - ((b[0] - cx) ** 2 + (b[1] - cz) ** 2));
    this.pos.copy(cam.position);
    this.degrado = degrado;
    this.menu = menu;
    this.quality = quality;
    for (const obj of this.blocchi) obj.count = 0;
    this.fuochi.length = this.ombre.length = this.fiamme.count = 0;
    for (const [x, z, i, isBar] of pos) {
      const y = alt(x, z) + (isBar && i < 5 ? 0.061 : 0);
      const rng = rumore(381 * i + 917);
      const debris = Math.min(17, Math.max(0, Math.floor(degrado * 0.72) - 2)) + (degrado > 3 ? 3 : 0);
      const a = rng() * Math.PI * 2;
      // Ogni strato ha una sequenza indipendente: aggiungere detriti non
      // sposta le piante o il materiale già presente.
      if (degrado > 3) {
        const n = 2 + Math.floor(rng() * 3);
        for (let j = 0; j < n; j++) {
          const u = x + 2 * rng() - 1,
            v = z + 2 * rng() - 1;
          this.piece(
            this.assi,
            u,
            alt(u, v) + 0.046 + (isBar && i < 5 ? 0.069 : 0),
            v,
            0.135 + rng() * 0.17,
            0.014,
            0.185 + rng() * 0.16,
            0.039,
            rng() * 5,
            0.025,
            [0x948a75, 0xb3ae95, 0xddcdb4, 0x514b3e][j],
          );
        }
      }
      if (degrado >= 7 && (i === 1 || i % 9 === 0)) {
        this.piece(this.botti, x, y + 0.219, z, 0.46, 0.88, 0.455, 1.52, a, 0.33, 0x465855);
        this.piece(this.botti, x + 0.55, y + 0.04, z + 0.27, 0.48, 0.085, 0.48, 0.02, a, 0, 0x71796e);
      }
      if (degrado >= 7 && (i === 0 || i % 8 === 5) && this.fiamme.count < 14) {
        const p = new T.Vector3(x, y + 0.03, z);
        this.fuochi.push(p);
        const s = 0.63 + 0.32 * rng() + Math.min(0.62, 0.04 * (degrado - 7));
        this.m.matrix.makeScale(s, s, s).setPosition(p);
        this.fiamme.setMatrixAt(this.fiamme.count++, this.m.matrix);
      }
      if (degrado >= 7) {
        const rng = rumore(1031 * i + 1285);
        for (let j = 0; j < debris; j++) {
          const u = x + (rng() - 0.5) * 1.55,
            v = z + (rng() - 0.5) * 1.25;
          const h = 0.073 + 0.173 * rng() + (j >= 12 ? 0.17 * rng() : 0);
          this.piece(
            this.cocci,
            u,
            alt(u, v) + h * 0.34 + (isBar && i < 5 ? 0.059 : 0),
            v,
            h * (1 + rng()),
            h,
            h * 0.97,
            rng(),
            rng() * 6,
            rng(),
            [0x975039, 0x786c60, 0xb29f85, 0x5e5651][j % 4],
          );
        }
        if (degrado >= 16 && i % 3 !== 2) {
          this.piece(this.assi, x, y + 0.201, z, 0.21, 0.17, 1.29, 0.28, a, 0.27, 0x543721);
          this.piece(
            this.assi,
            x + 0.12,
            y + 0.19,
            z - 0.065,
            0.47,
            0.11,
            0.84,
            -0.136,
            a + 0.67,
            0.2,
            0x998978,
          );
        }
      }
      if (degrado >= 11) {
        const rng = rumore(67 * i + 31);
        const n = Math.min(27, degrado);
        for (let j = 0; j < n; j++) {
          const u = x + (rng() - 0.5) * 1.9,
            v = z + (rng() - 0.5) * 1.81;
          const h = 0.13 + rng() * (degrado >= 21 ? 0.85 : 0.54);
          this.piece(
            this.erba,
            u,
            alt(u, v) + h * 0.35,
            v,
            0.053,
            h,
            0.139,
            rng() - 0.5,
            a + rng() * 6,
            rng() - 0.5,
            degrado >= 21 ? [0x461635, 0x8c385d, 0x424424][j % 3] : [0x556134, 0x686633, 0x374125][j % 3],
          );
        }
      }
      if (
        degrado >= 16 &&
        Math.hypot(x - cx, z - cz) > 13 &&
        this.ombre.length < (menu ? 6 : 9) &&
        i % 3 === 0
      )
        this.ombre.push([x, y, z, a]);
    }
    for (const o of [...this.blocchi, this.fiamme]) {
      o.visible = o.count > 0;
      o.instanceMatrix.needsUpdate = true;
      if (o.instanceColor) o.instanceColor.needsUpdate = true;
    }
  }
  update(p) {
    // Il menu può anticipare i danni, senza deformare i tetti della partita.
    const { mode, quality, inside, time, night } = p;
    const menu = mode === 'menu',
      degrado = menu ? (night > 0.4 ? Math.floor(4 + night * 16) : 0) : p.degrado;
    this.cedimenti.set(menu ? 0 : degrado);
    if (inside || degrado < 4) {
      this.lume.intensity = 0;
      this.group.visible = false;
      return;
    }
    this.group.visible = true;
    const cam = this.engine.cam;
    if (
      degrado !== this.degrado ||
      menu !== this.menu ||
      quality !== this.quality ||
      this.pos.distanceToSquared(cam.position) > 90
    )
      this.build(degrado, quality, menu);
    const light = this.lume;
    const u = this.fiamme.material.uniforms;
    u.clockFire.value = time;
    u.calore.value = menu ? T.MathUtils.smoothstep(night, 0.44, 0.91) : 1;
    if (this.fuochi.length) {
      light.position.copy(this.fuochi[0]);
      light.position.y += 0.64;
      light.intensity = (12 + Math.sin(time * 8) * 2.2 + Math.cos(time * 13) * 1.6) * u.calore.value;
    } else light.intensity = 0;
    const s = this.sagome;
    s.count = 0;
    for (const [x, y, z, k] of this.ombre) {
      const u = x + Math.sin(k + time * 0.65) * 1.06,
        v = z + Math.cos(k + time * 0.64) * 0.9;
      const base = this.engine.alt(u, v) + 0.11 * Math.sin(k + time * 2.2);
      const a = Math.sin(k + time * 1.54) * 0.141;
      this.piece(s, u, base + 1.73, v, 0.245, 0.326, 0.265, 0, k, 0.15, 0x151522);
      this.piece(s, u, base + 1.16, v, 0.462, 0.94, 0.31, 0.17, k, a, 0x171622);
      for (const d of [-1, 1]) {
        this.piece(
          s,
          u + Math.cos(k) * d * 0.113,
          base + 0.428,
          v - Math.sin(k) * d * 0.113,
          0.194,
          0.927,
          0.241,
          d * a,
          k,
          0,
          0x13131b,
        );
        this.piece(
          s,
          u + Math.cos(k) * d * 0.269,
          base + 1.21,
          v - Math.sin(k) * d * 0.269,
          0.153,
          0.791,
          0.17,
          -0.39,
          k,
          d * 0.22,
          0x101018,
        );
      }
    }
    s.visible = s.count > 0;
    s.instanceMatrix.needsUpdate = true;
    if (s.instanceColor) s.instanceColor.needsUpdate = true;
    s.material.opacity = 0.47 + 0.37 * Math.pow(Math.sin(time * 0.738), 2);
  }
  reset() {
    this.degrado = -1;
    this.lume.intensity = 0;
    this.cedimenti.set(0);
    this.group.visible = false;
  }
}
