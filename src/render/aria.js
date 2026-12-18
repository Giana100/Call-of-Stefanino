import { brumaGLSL } from './Bruma.js';
// Luce diffusa calcolata a 1/4 di lato. Il raggio in spazio vista
// attraversa le due mappe d'ombra del sole allineate in un unico atlante.
// L'alfa conserva la profondità per il successivo filtro bilaterale.
export const aria = `
 varying vec2 t;
 uniform sampler2D depth6,rgba;
 uniform highp sampler2DShadow atlas;
 uniform mat4 firstZone,secondZone;
 uniform vec4 status,effetti;
 uniform vec3 heightAxis,weather,sunTint,lightView;
 uniform vec2 vp,nf,fv,limiti;
 uniform vec2 centre;
 ${brumaGLSL}
 float zcam(vec2 q){
   float d=texture2D(depth6,q).x;
   return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));
 }
 float libero(vec3 q,float left){
   vec3 test=vec3(q.xy,q.z-.00032);
   if(q.x<left||q.x>left+.5||q.y<0.||q.y>1.)return 1.;
   return texture(atlas,test);
 }
 vec3 bagliore(vec2 p){
   vec3 s=max(vec3(0.),texture2D(rgba,p).rgb);
   float peak=max(s.x,max(s.y,s.z));
   return min(s,vec3(3.8))*smoothstep(.69,1.46,peak);
 }
 void main(){
   vec2 offset=vec2(1.27)/vp;
   vec3 bloom=bagliore(t-offset)+bagliore(t+offset);
   bloom+=bagliore(t+vec2(-offset.x,offset.y))+bagliore(t+vec2(offset.x,-offset.y));
   float depth=zcam(t);
   vec3 air=vec3(0.);
   if(effetti.x>.5 && depth>1.){
     vec3 ray=vec3((2.*t-1.+centre)/fv,-1.);
     float scattering=.19+.81*pow(max(0.,dot(normalize(ray),lightView)),6.);
     float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
     float endPoint=min(depth,limiti.y);
     bool bruma=bruma14.w>0.;
     if(bruma) endPoint=min(endPoint,mix(62.,30.,.77*bruma14.z));
     vec3 locali14=vec3(0.);
     vec3 D=mat3(mondo14)*ray;
     float steps=effetti.x>2.5?14.:(effetti.x>1.5?9.:5.);
     float opticalDepth=0., illuminated=0.;
     vec3 start0=firstZone[3].xyz;
     vec3 start1=secondZone[3].xyz;
     vec3 step0=mat3(firstZone)*ray;
     vec3 step1=mat3(secondZone)*ray;
     float rise=dot(heightAxis,ray);
     for(int i=0;i<14;i++){
       if(float(i)>=steps)break;
       float dist=(float(i)+jitter)*endPoint/steps;
       float light=dist<limiti.x?libero(start0+dist*step0,0.):libero(start1+dist*step1,.5);
       float density=exp(-max(-.48,rise*dist*.032+dist*.006));
       illuminated+=density*light;
       opticalDepth+=density;
       if(bruma){
          vec3 w=mondo14[3].xyz+D*dist;
          float q=banco14(w);
          locali14+=fiato14(w,dist,q)*exp(-.046*dist);
       }
     }
     float tau=1.-exp(-weather.x*endPoint*length(ray)*opticalDepth/steps);
     air=tau*sunTint*(.064+scattering*illuminated/max(opticalDepth,.01));
     if(bruma)air+=locali14*(endPoint*length(ray)/steps)*(.023+.032*bruma14.z);
   }
   gl_FragColor=vec4(air+bloom*.027*effetti.w,log2(1.+depth));
 }`;

// Se il raggio esce dallo schermo rimane la sonda della superficie.
// La maschera è scritta nei canali alfa oltre 1 del colore lineare HDR.
export const umido = `
vec3 riflessi(vec3 p, vec3 N, vec3 base, float weight){
 vec3 I=normalize(p);
 float fres=.12+.47*pow(1.-clamp(dot(N,-I),0.,1.),3.);
 vec3 ray=reflect(I,N);
 float stride=.118+.012*abs(p.z);
 float travel=.08;
 float prev=0.;
 vec3 outColor=base;
 float steps=effetti.y>2.5?22.:(effetti.y>1.5?15.:(effetti.y>1.?9.:6.));
 for(int j=0;j<22;j++){
   if(float(j)>=steps) break;
   travel+=stride;stride*=1.255;
   vec3 pt=p+ray*travel;
   if(pt.z>-.18)break;
   vec2 uv=.5+.5*(fv*pt.xy/(-pt.z)-centre);
   vec2 edge=min(uv,1.-uv);
   float fade=min(edge.x,edge.y);
   if(fade<.001) break;
   float d=eye(uv).z-pt.z;
   if(d>0.&&prev<=0.&&d<.22+stride){
     float delta=stride/1.255;
     float a=travel-delta,b=travel;
     for(int k=0;k<4;k++){
       float m=(a+b)*.5;
       vec3 q=p+m*ray;
       vec2 r=.5+.5*(fv*q.xy/(-q.z)-centre);
       if(eye(r).z>q.z){b=m;uv=r;}else a=m;
     }
     float valid=1.-smoothstep(.3,1.2,abs(eye(uv).z-p.z-b*ray.z));
     float ripples=.00056*weather.y*sin(173.*t.x+94.*t.y+status.x*4.5);
     vec3 lit=texture2D(rgba,uv+vec2(ripples,-ripples)).rgb;
     float amount=valid*smoothstep(.0,.065,fade)*(1.-smoothstep(21.,40.,travel));
     outColor=mix(base,min(vec3(1.85),lit),clamp(weight*fres*amount,0.,.61));
     break;
   }
   prev=d;
 }
 return outColor;
}
vec4 ariaFiltro(vec2 st,float z){
 vec4 x=texture2D(foschia,st);
 float w=.06+.94*exp(-3.*abs(x.a-z));
 return vec4(x.rgb*w,w);
}
vec3 atmosferaSchermo(float depth){
 float z=log2(1.+depth);
 vec2 r=vec2(3.78)/vp;
 vec4 sum=ariaFiltro(t,z)*2.;
 sum+=ariaFiltro(t+r,z)+ariaFiltro(t-r,z);
 r.y=-r.y;
 sum+=ariaFiltro(t+r,z)+ariaFiltro(t-r,z);
 return sum.rgb/sum.a;
}`;
