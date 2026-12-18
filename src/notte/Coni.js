import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  ShaderMaterial,
  AdditiveBlending,
  Vector4,
  Vector3,
  Ray,
  DoubleSide,
  MathUtils,
} from 'three';

const { sin, cos, max, min } = Math;
function piano(geo, i, x, y, w, h, indice, modo) {
  const a = i * 4;
  for (let j = 0; j < 4; j++) {
    geo.attributes.position.setXYZ(a + j, x + (j & 1) * w, y + (j >> 1) * h, 0);
    geo.attributes.rif.setXY(a + j, indice, modo);
  }
  geo.index.set([a, a + 1, a + 3, a, a + 3, a + 2], i * 6);
}
// Sotto i preset volumetrici basta un velo sfumato per compagno. Il disco
// sulla spalla resta visibile da vicino, anche quando si guarda la fonte.
function bagliori(assi, origini) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(16 * 4 * 3), 3));
  g.setAttribute('rif', new BufferAttribute(new Float32Array(16 * 4 * 2), 2));
  g.setIndex(new BufferAttribute(new Uint16Array(16 * 6), 1));
  for (let i = 0; i < 8; i++) {
    piano(g, i * 2, -1, -1, 2, 2, i, 0);
    piano(g, i * 2 + 1, -1, 0, 2, 1, i, 1);
  }
  const mat = new ShaderMaterial({
    uniforms: {
      assi: { value: assi },
      origini: { value: origini },
      velo: { value: 0 },
      fiato: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
    vertexShader: `
    attribute vec2 rif;
    uniform vec4 assi[8],origini[8];
    uniform float velo,fiato;
    varying vec4 peso;
    void main(){
       int i=int(rif.x);
       vec4 f=origini[i];
       vec3 a=assi[i].xyz;
       vec3 d=f.xyz-cameraPosition;
       float dist=length(d);
       vec3 n=d/max(.001,dist);
       float guarda=dot(n,-a);
       float flusso=f.w*(1.-smoothstep(.46,1.26,dist*fiato));
       peso=vec4(position.xy,rif.y,flusso);
       if(rif.y<.5){
          vec4 v=viewMatrix*vec4(f.xyz+.132*a,1.);
          peso.w*=.43+smoothstep(.37,.98,guarda);
          v.xy+=position.xy*(.114+.132*smoothstep(.5,.987,guarda));
          gl_Position=projectionMatrix*v;
       }else{
          float s=position.y*min(17.,assi[i].w);
          vec3 side=cross(a,n);
          peso.w*=velo*smoothstep(.07,.41,length(side));
          vec3 p=f.xyz+s*a+(s*.238+.02)*position.x*side/max(.001,length(side));
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
       }
    }`,
    fragmentShader: `
    varying vec4 peso;
    void main(){
      float r=dot(peso.xy,peso.xy);
      float a=peso.z<.5 ? exp(-6.8*r)*.31+2.6*exp(-177.*r)
        : (.083*exp(-5.1*peso.x*peso.x))*smoothstep(0.,.08,peso.y)*(1.-smoothstep(.08,1.,peso.y));
      gl_FragColor=vec4(.78,.88,1.,a*peso.w);
    }`,
  });
  mat.forceSinglePass = true;
  const o = new Mesh(g, mat);
  o.name = 'Torce · compagni';
  o.frustumCulled = false;
  o.renderOrder = 19;
  o.raycast = () => {};
  o.visible = false;
  return o;
}

export class Coni {
  constructor(c) {
    this.c = c;
    this.assi = Array.from({ length: 8 }, () => new Vector4());
    this.origini = Array.from({ length: 8 }, () => new Vector4());
    this.ray = new Ray();
    this.led = bagliori(this.assi, this.origini);
    c.engine.scene.add(this.led);
    c.engine.scene.userData.lanterne = this;
    this.reset();
  }
  reset() {
    this.led.visible = false;
    this.lunghezza = 0;
    this.remote = 0;
    this.memoria = new Map();
  }
  scrivi(o, d, potenza, portata) {
    const i = this.lunghezza++;
    this.origini[i].set(o.x, o.y, o.z, potenza);
    this.assi[i].set(d.x, d.y, d.z, portata);
  }
  aggiorna(lista, io, asse, distanza) {
    this.lunghezza = 0;
    const { engine, run, opt } = this.c;
    const t = run.time;
    for (let k = 0; k < lista.length && k < 7; k++) {
      const { x, y, z, yaw, pitch, eye, id } = lista[k];
      const ray = this.ray;
      ray.origin.set(x + 0.18 * cos(yaw), y + eye - 0.138, z + 0.18 * sin(yaw));
      ray.direction.set(sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch));
      const i = id ?? k;
      let rec = this.memoria.get(i);
      if (!rec) {
        rec = { origine: new Vector3(), direzione: new Vector3(), time: 0 };
        this.memoria.set(i, rec);
      }
      if (
        rec.time <= t ||
        rec.origine.distanceToSquared(ray.origin) > 0.24 ||
        rec.direzione.dot(ray.direction) < 0.981
      ) {
        rec.origine.copy(ray.origin);
        rec.direzione.copy(ray.direction);
        rec.limite = this.c.raycast(ray, 28)?.distance ?? 28;
        rec.time = t + 0.092 + 0.012 * k;
      }
      this.scrivi(ray.origin, ray.direction, 0.89, rec.limite);
    }
    this.remote = this.lunghezza;
    this.led.visible = !!this.remote;
    if (this.remote) {
      this.led.geometry.setDrawRange(0, 12 * this.remote);
      const u = this.led.material.uniforms;
      u.fiato.value = engine.scene.fog?.density || 0.01;
      u.velo.value = engine.hdr && opt.volumeLight > 0 ? 0.24 : 1;
    }
    if (io.intensity > 0.036) this.scrivi(io.position, asse, min(io.intensity / 32, 1.23), distanza);
  }
  echi(matrice) {
    const m = matrice.elements;
    let luce = 0;
    for (let i = 0; i < this.lunghezza; i++) {
      const a = this.assi[i],
        f = this.origini[i];
      const x = m[12] - f.x,
        y = m[13] - f.y,
        z = m[14] - f.z;
      const d = x * a.x + y * a.y + z * a.z;
      if (d <= 0.08 || d > a.w + 0.08) continue;
      const r = (x * x + y * y + z * z - d * d) / (d * d);
      const accesa = 1 - MathUtils.smoothstep(r, 0.016, 0.142);
      luce = max(luce, (f.w * accesa) / (1 + 0.0027 * d * d));
    }
    return luce;
  }
}
