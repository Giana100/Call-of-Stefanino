import * as T from 'three';
import {V,Model,Batch,group,lit,matte} from './Scena.js';
import {zoneColors} from './CombatSystem.js';
import {LOOT}from './bilanciamento.js';

const {sin,cos,PI,max,min,atan2,hypot,random}=Math;
const rose=new T.Color(0xff7caa),sugar=new T.Color(0xffb0b3),tint=new T.Color();
const flat=[PI/2,0,0],across=[0,0,PI/2],tau=PI*2;
const mix=(a,b)=>a+(b-a)*random();
function wheel(m,x,y,z,r,h){
 m.drum([x,y,z],r,h,0xe89586,flat,24);
 for(const sign of [-1,1]){
  m.drum([x,y,z+sign*h*.51],r*.94,h*.025,0xfe9d97,flat,24);
  for(let i=0;i<12;i++){
   const d=r*(.26+(i%4)*.17);
   m.box([x+sin(i*2.39)*d,y+cos(i*2.39)*d,z+sign*h*.53],[r*.18,r*.106,.004],i%5?0xffe2ce:0x829240,[0,0,i]);
  }
 }
 return m
}
function rocket(){
 const m=new Model().drum([0,0,0],.195,1.26,0xe6b57c,across,24);
 m.drum([0,0,0],.203,1.17,0xa52538,across,32);
 for(let i=0;i<7;i++)m.drum([-.54+.177*i,0,0],.207,.011,0xf4dfa9,across,24);
 for(let j=0;j<8;j++){
  const a=j*PI*.25;
  m.pipe([-.61,.2*sin(a),.2*cos(a)],[.61,.2*sin(a),.2*cos(a)],.004,0xd6ae78);
 }
 for(const x of [-1,1]){
  m.drum([x*.643,0,0],.191,.09,0xbf4941,across,24);
  m.drum([x*.705,0,0],.106,.06,0xd19863,across,20);
  m.drum([x*.767,0,0],.06,.097,0xfbd28b,across,20,x>0?.16:.029);
 }
 // Un taglio a vista sotto la fascetta.
 m.drum([-.33,0,0],.213,.205,0xf29882,across,24);
 for(let i=0;i<26;i++){
  const a=i*2.4;
  m.oval([-.4+.036*(i%5),.213*sin(a),.213*cos(a)],[.035,.024,.026],i%5?0xffe4c1:0x95a453,null,5);
 }
 m.drum([.14,0,0],.212,.31,0xe5cb90,across,24);
 m.drum([.14,0,0],.215,.247,0x274c44,across,24);
 for(let i=0;i<7;i++){
  const a=i*tau/7;
  m.oval([.14,.216*sin(a),.216*cos(a)],[.186,.17,.01],0xe4b96e,[-a,0,0]);
  m.oval([.14,.222*sin(a),.222*cos(a)],[.145,.128,.01],0xb63736,[-a,0,0]);
 }
 return m
}
function flying(){
 const m={};
 m.pane=new Model().oval([0,0,0],[.37,.26,.35],0xb76d31);
 for(let i=-1;i<=1;i++)m.pane.oval([i*.08,.113,0],[.04,.027,.18],0xffcf87,[0,.46,0]);
 m.pizza=new Model().drum([0,0,0],.159,.032,0xe2a260,null,12).drum([0,.021,0],.136,.023,0xf04718,null,12);
 m.schiaccio=new Model().drum([0,0,0],.134,.037,0xf1bd66,null,8);
 for(let j=1;j<11;j++){
  const x=.034*Math.sqrt(j)*sin(j*2.4),z=.034*Math.sqrt(j)*cos(j*2.4);
  m.pizza.drum([x,.035,z],.022,.008,j%3?0xffdd94:0x578131,null,5);
  m.schiaccio.drum([x,.019,z],.013,.007,0xab6b32,null,5)
 }
 m.filone=new Model().oval([0,0,0],[.163,.163,.81],0xeeaf54);
 for(let j=-2;j<=2;j++)m.filone.box([0,.074,.108*j],[.072,.01,.02],0xffd78f,[0,.66,0]);
 m.pecorino=new Model().drum([0,0,0],.225,.16,0xedaf3f,across,18);
 for(const sign of [-1,1])m.pecorino.drum([sign*.081,0,0],.177,.01,0x975127,across,16);
 m.prosciutto=new Model().oval([0,0,0],[.38,.188,.48],0x953028).oval([0,.025,-.18],[.205,.187,.32],0xb25f38).pipe([0,0,-.28],[0,0,-.47],.042,0xfde4ae);
 m.chianti=new Model().oval([0,0,0],[.19,.204,.19],0xd9a962).oval([0,.067,0],[.17,.17,.17],0x39512f).drum([0,.18,0],.031,.18,0x304d2e);
 m.zuppa=new Model().oval([0,0,0],[.28,.253,.28],0xb07c2d).box([.084,.084,0],[.082,.059,.051],0x525921);
 return m
}
export class EffettiDispensa{
 constructor(c){
  this.c=c;this.root=group(c.root,'Dispensa · traiettorie');
  this.flying=Object.fromEntries(Object.entries(flying()).map(([k,m])=>[k,new Batch(this.root,m,LOOT.rollingLimit,matte)]));
  this.rings=new Batch(this.root,new T.RingGeometry(.89,1,44),32,new T.MeshBasicMaterial({transparent:true,opacity:.41,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}),true);
  this.stain=new Batch(this.root,new T.CylinderGeometry(1,1,.036,18),45,new T.MeshBasicMaterial({transparent:true,opacity:.49,depthWrite:false}),true);
  this.crumb=new Batch(this.root,new T.BoxGeometry(1,1,1),730,new T.MeshLambertMaterial({emissive:0x29211b}),true);
  this.light=new Batch(this.root,new T.OctahedronGeometry(1),730,lit,true);
  this.cuts=new Batch(this.root,wheel(new Model(),0,0,0,.21,.024),220,new T.MeshLambertMaterial({vertexColors:true,emissive:0x9c4742}));
  this.deli=rocket().mesh(this.root,new T.MeshLambertMaterial({vertexColors:true,emissive:0x6c271f,fog:false}));
  this.bits=Array.from({length:730},()=>({p:V(),v:V(),live:false}));
  this.arcs=Array.from({length:32},()=>({p:V(),live:false}));
  this.preview=V();this.vec=V();
  this.reset();
 }
 reset(){
  for(const v of [...this.bits,...this.arcs])v.live=false;
  this.deli.visible=false;this.drop=0;this.kick=0;this.time=0;this.cursor=0;
  for(const v of [...Object.values(this.flying),this.rings,this.stain,this.crumb,this.light,this.cuts])v.flush();
 }
 piece(pos,color,speed,size,t,kind='crumb',gravity=10){
  const a=this.bits[this.cursor++%this.bits.length];
  a.p.copy(pos);a.v.set(mix(-speed,speed),mix(.6,speed*1.72),mix(-speed,speed));
  Object.assign(a,{color,live:true,kind,size,t,life:t,seed:random()*tau,gravity});
  return a
 }
 ring(pos,r,color,life=.43){
  const a=this.arcs.find(a=>!a.live)||this.arcs[0];a.p.copy(pos);
  Object.assign(a,{live:true,life,t:life,r,color});
 }
 shock(k,d){
  if(k==='trace'){
   const v=this.vec.subVectors(d.end,d.start),dist=v.length();
   if(!dist)return;
   const key=d.key,jet=key==='caffe',speed=jet?58:key==='grissini'?64:108;
   v.normalize();
   for(let i=0;i<(jet?11:2);i++){
    const a=this.piece(d.start,i?d.tool.color:key==='caffe'?0x642917:0xffefc2,0,jet?.027:.014,dist/speed,'line',0);
    a.v.copy(v).multiplyScalar(speed);a.p.addScaledVector(v,min(i*.18,dist*.39));
    a.span=key==='grissini'?.6:key==='fionda'?.066:jet?.175:.087;
    if(jet)a.v.y+=mix(-.4,.36)
   }
  }
  if(k==='spray'){
   for(let i=0;i<22;i++)this.piece(d.pos,i%3?0xc563f8:0x843cd6,2.14,mix(.018,.063),.26,'glow',3).v.addScaledVector(d.dir,14)
  }
  if(k==='crumbs'||k==='blast'){
   const burst=k==='blast',n=burst?Math.floor(min(72,d.r*14)):d.n||6;
   const lod=this.c.low?.48:1;
   if(burst){
    this.ring(d.pos,d.r,d.color,.51);
    this.kick=max(this.kick,min(1,d.r*.23)/(1+.12*this.c.engine.cam.position.distanceTo(d.pos)))
   }
   for(let i=0;i<n*lod;i++){
    const powder=d.key==='filone'||d.key==='pane';
    const a=this.piece(d.pos,i%3?d.color||0xecc794:powder?0xffefcf:0xffd599,
     burst?5:powder?1.78:1.3,mix(.017,burst?.129:.057),mix(.21,burst?1.2:.67),i%4?'crumb':'glow',powder?6.9:14);
    if(d.normal)a.v.addScaledVector(d.normal,1.26)
   }
  }
  if(k==='siren'){
   const s=this.c.player.s;
   this.angle=s.yaw;this.kick=.45;
   this.anchor=V(s.x,s.feet,s.z);
  }
  if(k==='mortadella'){
   this.kick=2;
   this.ring(d.pos,34,0xff8dc2,1);
   this.shock('blast',{pos:V(d.pos.x,d.pos.y+.23,d.pos.z),color:0xff8698,key:'mortadella',r:18});
  }
 }
 film(s,t,dt){
  const c=this.c,cam=c.engine.cam;
  this.deli.visible=t>5.1;
  if(!t)return;
  const u=c.engine.skyMat.uniforms,q=min(1,(8.4-t)*1.75,t*.68),flash=max(0,1-Math.abs(5.1-t)*2.1);
  const sky=tint.copy(rose).lerp(sugar,flash);
  u.zenith.value.lerp(sky,.94*q);u.horizon.value.lerp(sky,.88*q);u.glow.value.lerp(sky,.71*q);
  c.engine.scene.fog?.color.lerp(sky,.72*q);
  c.engine.fill.color.lerp(sugar,.56*q);c.engine.fill.intensity+=q*.84+flash*3;
  const a=this.angle??s.yaw,r=8.4-t;
  if(this.deli.visible){
   const offset=(r-1.91)*68;
   this.deli.position.set(this.anchor.x+sin(a)*43+cos(a)*offset,this.anchor.y+67+sin(r*2.1)*2.2,this.anchor.z-cos(a)*43+sin(a)*offset);
   this.deli.rotation.set(r*1.14,-a+.3,.07+cos(r*6)*.042,'YZX');
   this.deli.scale.setScalar(37.5);
   if(!c.low&&Math.abs(offset)<60)this.piece(this.preview.copy(this.deli.position).addScaledVector(this.vec.set(cos(a),0,sin(a)),-26),0xffdfc6,1,1.2,.64,'glow',0)
  }else {
   this.drop-=dt;
   while(this.drop<=0){
    this.drop+=c.low?.028:.013;
    const p=this.preview.set(s.x+mix(-10,10)+sin(a)*8,s.feet+(s.layer<0?2.4:mix(8,13)),s.z+mix(-10,10)-cos(a)*8);
    const a1=this.piece(p,0xff96a2,.63,mix(.76,1.87),2.8,'cut',2.15);
    a1.v.y=-mix(3.7,6.86);
   }
  }
 }
 tick(dt,s){
  this.time+=dt;
  const battle=this.c.combat;
  this.film(s,battle.catastrophe,dt);
  for(const v of battle.shots)if(v.live){
   const {x,y,z}=v.pos;
   const yaw=atan2(v.velocity.x,v.velocity.z);
   if(v.key==='pecorino')this.flying[v.key].at(x,y,z,yaw,1,1,1,v.age*70);
   else if(v.key==='filone')this.flying[v.key].at(x,y,z,yaw,1,1,1,-Math.asin(v.dir.y),v.age*7);
   else this.flying[v.key].at(x,y,z,yaw+v.age*11,1,1,1,sin(v.age*12)*.34,v.age*(v.key==='schiaccio'||v.key==='pizza'?.2:7));
  }
  for(const b of Object.values(this.flying))b.flush();
  for(const a of this.arcs)if(a.live){
   if((a.t-=dt)<=0){a.live=false;continue}
   const r=a.r*(1-(a.t/a.life)**2);
   this.rings.at(a.p.x,a.p.y+.13,a.p.z,0,r,r,r,PI*.5,0,a.color)
  }
  for(const a of battle.zones)if(a.live){
   const r=a.r*min(1,a.left*2.2,.4+(a.life-a.left)*3);
   const color=zoneColors[a.kind];
   this.stain.at(a.pos.x,a.pos.y+.056,a.pos.z,this.time*.17,r,1,.92*r,0,0,color);
   if(random()<dt*(this.c.low?6:17)){
    const angle=random()*tau,d=Math.sqrt(random())*r;
    const v=this.piece(a.pos,color,.23,mix(.015,.09),.77,'glow',-.26);
    v.p.x+=sin(angle)*d;v.p.z+=cos(angle)*d;v.v.y+=a.kind==='fire'?.69:.023;
   }
  }
  for(const a of this.bits)if(a.live){
   if((a.t-=dt)<=0){a.live=false;continue}
   a.v.y-=dt*a.gravity;a.p.addScaledVector(a.v,dt);
   const {x,y,z}=a.p,w=a.size*min(1,a.t*5),u=a.t*4+a.seed;
   if(a.kind==='cut')this.cuts.at(x,y,z,u,w,w,w,a.t*3,u*.52);
   else if(a.kind==='line'){
    const v=a.v;
    this.light.at(x,y,z,atan2(v.x,v.z),a.size,a.size,a.span,-atan2(v.y,hypot(v.x,v.z)),0,a.color);
   }else if(a.kind==='glow')this.light.at(x,y,z,u,w,w*1.41,w,u,u,a.color);
   else this.crumb.at(x,y,z,u,w,w*.66,w*1.26,u*2,a.seed,a.color)
  }
  this.cuts.flush();this.light.flush();this.crumb.flush();this.stain.flush();this.rings.flush();
  if(this.kick>.004){
   const cam=this.c.engine.cam,amount=this.kick*this.c.opt.shake;
   cam.rotation.x+=sin(this.time*93)*.015*amount;
   cam.rotation.z+=cos(this.time*48)*.021*amount;
   this.kick*=Math.exp(-dt*6.7);
  }
 }
}
