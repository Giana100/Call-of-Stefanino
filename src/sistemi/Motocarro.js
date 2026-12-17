import {Model,lit,steel,group}from './Scena.js';
const {PI,sin,cos}=Math;
const rubber=0x21242a,seat=0x343137,metal=0x858c91,glass=0x293e46,cream=0xf9efd3;
export function pneumatico(m,x,z,r,w,axle=r,color=metal,segments=12){
 const a=[0,0,PI/2];
 m.drum([x,axle,z],r,w,rubber,a,segments);
 m.drum([x,axle,z],r*.625,w+.018,color,a,segments);
 m.drum([x,axle,z],r*.32,w+.039,seat,a,segments);
 return m
}
// Mezzi di gioco orientati lungo +Z. Il cassone può ospitare carico o un motore d'aereo.
export function motocarro(tint=0x297365,flying=false){
 const m=new Model(),yellow=0xfaaa39;
 m.box([0,.347,-.02],[.877,.15,2.021],rubber);
 m.box([0,.584,.71],[1.032,.394,.923],tint);
 m.box([0,1.107,.718],[.991,.706,.871],glass);
 m.box([0,1.463,.687],[1.091,.092,.97],tint);
 m.box([0,.822,.251],[1.056,1.241,.046],tint);
 m.box([0,.488,.52],[1.039,.028,.43],seat);
 for(const d of [-1,1]){
  m.box([d*.51,1.093,.344],[.059,.77,.193],tint);
  m.beam([d*.512,.755,1.189],[d*.511,1.453,1.141],.055,.055,tint);
  m.box([d*.515,.814,.746],[.028,.094,.863],tint);
  m.box([d*.517,1.137,.797],[.034,.595,.026],tint);
  m.box([d*.534,.713,.54],[.031,.027,.155],rubber);
  m.box([d*.507,.588,1.164],[.042,.217,.084],yellow);
  m.pipe([d*.479,1.028,1.143],[d*.681,1.04,1.066],.012,rubber);
  m.box([d*.69,1.108,1.062],[.065,.157,.081],rubber);
  m.box([d*.485,.476,-.709],[.251,.178,.666],tint);
  pneumatico(m,d*.495,-.717,.212,.151);
  m.box([d*.424,.446,-1.292],[.154,.084,.038],0xac2115);
  m.box([d*.443,1.156,1.17],[.033,.532,.023],rubber,[0,0,d*.03]);
 }
 m.box([.13,1.034,1.16],[.486,.021,.018],rubber,[0,0,.32]);
 m.box([0,.609,1.178],[.394,.134,.063],rubber);
 m.box([0,.607,1.214],[.274,.118,.038],cream);
 m.box([0,.455,1.076],[.299,.143,.51],tint);
 m.box([0,.39,1.225],[.33,.098,.267],tint,[.37,0,0]);
 pneumatico(m,0,1.084,.208,.157);
 m.box([0,.582,-.521],[1.199,.103,1.557],tint);
 m.box([0,.722,-1.279],[1.197,.283,.048],tint);
 m.box([0,.421,-1.304],[.311,.106,.028],cream);
 for(const d of [-1,1]){
  m.box([d*.575,.728,-.511],[.048,.28,1.544],tint);
  for(let j=0;j<6;j++)m.box([d*.601,.721,-1.182+j*.276],[.019,.227,.027],tint);
  m.box([d*.579,.866,-.504],[.059,.034,1.582],metal)
 }
 if(flying){
  m.box([0,.966,-.47],[.74,.671,.955],rubber);
  m.box([0,1.219,-.481],[.796,.423,.804],yellow);
  for(let i=0;i<5;i++)m.box([0,1.069+i*.065,-.892],[.601,.044,.041],0x494d47);
  m.pipe([.295,1.421,.5],[.441,2.832,.086],.016,seat);
  m.oval([.442,2.841,.078],[.066,.08,.071],0xfe4333);
  m.drum([0,1.55,.836],.126,.091,rubber);
  m.drum([0,1.674,.836],.104,.197,yellow);
  for(const d of [-1,1]){
   m.pipe([d*.335,1.12,-.45],[d*1.472,1.489,-.127],.069,metal);
   m.pipe([d*.435,.762,.836],[d*1.472,1.489,-.127],.039,tint);
   m.drum([d*1.472,1.508,-.127],.164,.29,seat);
   m.drum([d*1.472,1.584,-.127],.174,.072,yellow);
   m.pipe([d*.281,.851,-.759],[d*.441,1.118,-1.334],.071,rubber);
  }
 }
 return m
}
export function drone(parent){
 const body=group(parent,'Ape · Radio Luco');
 motocarro(0x228a89,true).mesh(body,steel,true);
 const rotors=[];
 for(const d of [-1,1]){
  const prop=new Model();
  for(let i=0;i<3;i++){
   const a=i*PI*2/3;
   prop.box([.649*sin(a),0,.649*cos(a)],[.151,.023,1.26],rubber,[0,a,.193]);
   prop.box([1.254*sin(a),0,1.254*cos(a)],[.156,.024,.116],0xffc338,[0,a,.193]);
  }
  prop.oval([0,.024,0],[.25,.239,.25],metal);
  const r=prop.mesh(body);
  r.position.set(d*1.472,1.687,-.127);rotors.push(r)
 }
 const lamps=new Model().oval([0,1.701,.836],[.25,.212,.25],0xffc631)
  .box([0,.607,1.239],[.247,.102,.037],0xfff2b3).mesh(body,lit);
 return {body,rotors,lamps}
}
