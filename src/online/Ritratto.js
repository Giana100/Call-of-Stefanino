import {
  Scene,
  PerspectiveCamera,
  WebGLRenderTarget,
  SRGBColorSpace,
  DirectionalLight,
  HemisphereLight,
  Color,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  SkinnedMesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  GreaterDepth,
} from 'three';
const size = 76;
let scene, camera, frame, quad;
const pixels = new Uint8Array(size * size * 4);
const sky = new Color();
// Lo stesso programma serve nella sala e quando il compagno è in partita.
export function luceSquadra(mat, base = mat.onBeforeCompile) {
  const fill = { value: 0 };
  mat.customProgramCacheKey = () => 'luco_ritratto_squadra';
  mat.onBeforeCompile = (shader) => {
    base(shader);
    shader.uniforms.luceSala = fill;
    shader.fragmentShader =
      'uniform float luceSala;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
          float mainLight=max(0.,dot(normal,normalize(vec3(-.53,.62,.72))));
          float edgeLight=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.2);
          outgoingLight+=luceSala*(diffuseColor.rgb*(.26+.65*mainLight)*vec3(1.13,.97,.84)+vec3(.29,.16,.076)*edgeLight);
          #include <opaque_fragment>`,
      );
  };

  return fill;
}
// Usa il modello effettivo alla posa di riposo, una volta per cambio di divisa.
export function ritratto(engine, mesh, soloProgramma = false) {
  if (!scene) {
    scene = new Scene();
    camera = new PerspectiveCamera(31, 1, 0.02, 3);
    camera.position.set(0.14, 0.714, 0.738);
    camera.lookAt(0, 0.693, 0);
    frame = new WebGLRenderTarget(size, size);
    frame.texture.colorSpace = SRGBColorSpace;
    const key = new DirectionalLight(0xffe2c1, 2.74);
    key.position.set(-0.59, 0.47, 0.7);
    const rim = new DirectionalLight(0xb9e5ff, 3.12);
    rim.position.set(0.92, 0.47, -0.33);
    scene.add(key, rim, new HemisphereLight(0xeaf4ff, 0xd7a577, 1.9));
  }
  const r = engine.renderer,
    back = r.getRenderTarget(),
    a = r.getClearAlpha(),
    old = r.autoClear;
  r.getClearColor(sky);
  try {
    scene.add(mesh);
    r.setRenderTarget(frame);
    if (soloProgramma) {
      r.compile(scene, camera);
      return;
    }
    r.autoClear = true;
    r.setClearColor(0, 0);
    r.render(scene, camera);
    r.readRenderTargetPixels(frame, 0, 0, size, size, pixels);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d'),
      data = ctx.createImageData(size, size);
    for (let i = 0; i < size; i++)
      data.data.set(pixels.subarray(i * size * 4, (i + 1) * size * 4), (size - i - 1) * size * 4);
    ctx.putImageData(data, 0, 0);
    return canvas;
  } finally {
    mesh.removeFromParent();
    r.autoClear = old;
    r.setClearColor(sky, a);
    r.setRenderTarget(back);
  }
}
export function ombra() {
  const m = new ShaderMaterial({
    vertexShader:
      'varying vec2 d; void main(){d=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 d; void main(){float a=max(0.,1.-dot(d,d));gl_FragColor=vec4(.013,.015,.025,.57*a*a);}',
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const shadow = new Mesh((quad ??= new PlaneGeometry(1.44, 0.83)), m);
  shadow.rotation.x = -Math.PI / 2;
  shadow.visible = false;
  return shadow;
}
// Le copie di Specchio seguono le ossa già animate del compagno. La
// trasformazione nello spazio del mondo appartiene invece al miraggio.
export class Miraggio extends SkinnedMesh {
  constructor(origine) {
    super(
      origine.geometry,
      new MeshStandardMaterial({
        vertexColors: true,
        emissive: 0x644280,
        roughness: 0.82,
        transparent: true,
        opacity: 0.63,
        depthWrite: false,
      }),
    );
    this.name = 'Specchio · falso compagno';
    this.visible = false;
    this.segui(origine);
  }
  segui(origine, geometria = origine.geometry) {
    this.geometry = geometria;
    if (this.origine === origine) return;
    this.origine = origine;
    this.skeleton = origine.skeleton;
    this.bindMatrix.copy(origine.bindMatrix);
    this.boundingSphere = origine.boundingSphere;
  }
  onBeforeRender() {
    // A questo punto Three ha aggiornato entrambe le matrici. Eliminiamo
    // la posizione del giocatore prima di collocare la copia vicino al boss.
    this.bindMatrixInverse.copy(this.origine.bindMatrixInverse);
  }
  dispose() {
    this.removeFromParent();
    // Geometria e scheletro rimangono di proprietà del personaggio.
    this.material.dispose();
  }
}

export function sagoma(mesh, color) {
  const body = new SkinnedMesh(
    mesh.geometry,
    new MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.184,
      depthFunc: GreaterDepth,
      depthTest: true,
      depthWrite: false,
      fog: false,
    }),
  );
  body.boundingSphere = mesh.boundingSphere;
  body.bind(mesh.skeleton, mesh.bindMatrix);
  body.renderOrder = 4;
  body.visible = false;
  mesh.add(body);
  return body;
}
