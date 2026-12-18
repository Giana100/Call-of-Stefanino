import { Vector4 } from 'three';
import { pubblici } from '../notte/Piante.js';

// I punti sono gli stessi in cui sono state montate le lanterne. Il numero
// di uniformi è fisso. Nessun'ombra dinamica o compilazione al cambio d'ora.
export function lanterne(fonti) {
  const vetri = Array.from({ length: 4 }, () => new Vector4());
  const soglia = new Vector4(),
    apertura = new Vector4(),
    accese = new Map();
  const uniformi = {
    lanterne16: { value: vetri },
    vetrina16: { value: soglia },
    apertura16: { value: apertura },
  };
  const porte = pubblici.map((b) => ({ b, p: b.porte.find((p) => p.kind === 'libera') }));
  const dist = (a, t) => (a.x - t.x) ** 2 + (a.z - t.z) ** 2;
  function aggiorna(cam) {
    for (const f of fonti) f.d = dist(cam, f);
    fonti.sort((a, b) => a.d - b.d);
    const quinto = fonti[4]?.d ?? Infinity;
    for (let j = 0; j < 4; j++) {
      const l = fonti[j];
      if (!l) continue;
      // La quarta sorgente cede gradualmente il posto a quella che le subentra.
      vetri[j].set(
        l.x,
        l.y,
        l.z,
        Math.min(1, Math.max(0, (quinto - l.d) / 18), Math.max(0, (48 * 48 - l.d) / 1060)),
      );
    }
    let d = Infinity;
    for (const { b, p } of porte) {
      const t = dist(cam, p);
      if (t >= d) continue;
      d = t;
      const intensita = Math.min(1, Math.max(0, (43 * 43 - d) / 782)) * (accese.get(b.name)?.value ?? 1);
      soglia.set(p.x, b.y, p.z, intensita);
      apertura.set(p.n, p.m, p.hw, b.porte.find((o) => o.kind === 'window').u - p.u);
    }
  }
  return { uniformi, aggiorna, accese };
}

export const lucePars = `
uniform vec4 lanterne16[4],vetrina16,apertura16;
`;
export const lucePorte = `
 if(l13Sole.w<.991&&(lanterne16[0].w+vetrina16.w)>.001){
   float notte16=1.-smoothstep(.53,.995,l13Sole.w);
   vec3 oro16=vec3(1.,.516,.203)*notte16;
   vec3 faccia16=inverseTransformDirection(normal,viewMatrix);
   float luce16=.0;
   for(int i=0;i<4;i++){
     vec4 f16=lanterne16[i];
     vec3 r16=f16.xyz-l13P;
     float q16=dot(r16,r16);
     if(q16<10.24){
       float illum16=max(.0,dot(r16,faccia16))*inversesqrt(.071+q16);
       float ombra16=(1.-smoothstep(.0,.91,-r16.y))*(1.-smoothstep(3.,10.24,q16));
       luce16+=f16.w*ombra16*(.066+.792*illum16)/(.45+q16);
       #ifdef L16_GHISA
          float vetro16=step(.65,vColor.r)*(1.-smoothstep(.023,.036,q16));
          outgoingLight+=oro16*vetro16*1.86*f16.w;
       #endif
     }
   }
   vec3 r16=l13P-vetrina16.xyz;
   if(dot(r16,r16)<46.&&vetrina16.w>.0){
     vec2 piano16=vec2(dot(r16.xz,apertura16.yx*vec2(1.,-1.)),dot(r16.xz,apertura16.xy));
     float t16=clamp(piano16.y,.0,3.8);
     float varco16=1.-smoothstep(apertura16.z-.19+t16*.064,apertura16.z+.07+t16*.47,abs(piano16.x));
     float finestra16=1.-smoothstep(.48+t16*.088,1.16+t16*.43,abs(piano16.x-apertura16.w));
     float pianoBasso16=max(.0,faccia16.y)*(1.-smoothstep(-.03,1.07,r16.y));
     float profondita16=smoothstep(-.13,.15,piano16.y)*(1.-smoothstep(.35,3.92,t16));
     float bordo16=1.-smoothstep(.15,.96,t16);
     float battuta16=1.-smoothstep(.0,.91,abs(abs(piano16.x)-apertura16.z));
     float stipiti16=bordo16*battuta16*(1.-smoothstep(1.67,2.78,r16.y));
     luce16+=(.21*stipiti16+profondita16*pianoBasso16*(varco16*.539+.174*finestra16))*vetrina16.w;
   }
   outgoingLight+=oro16*(.85*diffuseColor.rgb+vec3(.046))*luce16;
 }
`;
