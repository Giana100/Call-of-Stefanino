import * as T from 'three';
import {Model,place,V,lit,distance2,group}from './Scena.js';
import {fixtures}from './Serramenti.js';
import {local,placeNear}from './InteractionManager.js';
import {signboard}from './Botteghe.js';
const {PI,abs,sin,cos,max,min,hypot,atan2}=Math;
const down=[PI/2,0,0],across=[0,0,PI/2],wood=0x905938,iron=0x454a47,brass=0xbc8246,cream=0xefe4c2;
const ink=0x212326,aluminum=0xbdc3bd;
export function vending(c,b,i){
 const {box}=fixtures(c,b),body=new Model(),accent=[0xba382f,0x238579,0xa96528][i%3];
 body.box([0,.961,0],[.958,1.94,.664],accent);
 body.box([0,.026,0],[1.19,.247,1.01],0x91918b);
 body.box([0,.169,0],[.971,.084,.684],ink);
 body.box([-.107,1.136,.33],[.64,1.171,.072],ink);
 body.box([.333,1.046,.341],[.17,1.236,.084],0x7b3430);
 body.box([.33,1.398,.396],[.129,.103,.046],ink);
 body.box([-.081,.412,.347],[.621,.224,.072],aluminum);
 body.box([-.081,.421,.389],[.595,.166,.017],ink);
 for(let j=0;j<5;j++){
  const y=.638+j*.223;
  body.box([-.102,y-.02,.392],[.633,.029,.093],aluminum);
  for(let k=0;k<5;k++){
   const x=-.346+k*.12;
   body.drum([x,y+.086,.38],.049,.176,[0xe7a542,0x4c914c,0xdf5540,0xd6d0b8,0x5f91b0][(j+(i%2?k:0))%5]);
   body.drum([x,y+.088,.382],.05,.042,cream);
   body.drum([x,y+.176,.38],.046,.014,aluminum)
  }
  for(const k of [-1,1])body.box([.332+.034*k,.968+.067*j,.393],[.043,.041,.022],cream)
 }
 body.box([.334,.733,.396],[.103,.043,.016],ink);
 body.mesh(b.node,undefined,true);
 const plate=place(b.node,signboard('GASSOSA','#daeaba','#2a4335',.887,.186),0,1.817,.344);
 const signal=new Model().box([.33,1.398,.421],[.096,.043,.009],0x94ee8c).mesh(b.node,lit);
 const can=new Model().drum([0,.08,0],.052,.164,0xafda5e).drum([0,.12,0],.055,.048,cream).mesh(b.node);
 const point=placeNear(b,.332,.435,1.11);
 const cost=45;
 const dispenser=box(0,0,.98,.841,1.95,0,{
  kind:'drink',material:'Metallo',aim:1.22,
  label:()=>b.busy?'Rifornimento in corso':'Gassosa · +30 PV e corsa illimitata per 25 s   /   '+cost+' S',
  use(s){
   if(b.busy)return;
   c.interactions.animate(s,'lever',point,()=>{
    const r=c.run;
    if(!r.economy.pay(cost)){
     c.foley.play('switch',point,.7,.43);c.emit('subtitle',{line:'Servono '+cost+' Stefanini.'});return
    }
    b.busy=2.34;
    c.foley.play('tone',point,.42,1.31);c.foley.play('stepiron',b,.54,1.013,5,.336);
    c.foley.play('splash',b,.72,1.3,5,.578);
    r.heal(30);r.timers.marathon=(r.timers.marathon||0)+25;
    r.discover('Gassosa · '+(i+1));c.emit('subtitle',{line:'Gassosa   /   '+cost+' S spesi'})
   },.6)
  },
  strike(){c.foley.play('stepiron',b,.58,.68)},
  reset(){can.visible=false;b.busy=0;signal.visible=true},
  update(dt){
   if(!b.busy)return;
   b.busy=max(0,b.busy-dt);
   const t=2.34-b.busy;
   signal.visible=t>.96;can.visible=t<1.228&&t>.202;
   can.position.set(-.079,.349+max(0,.34-2.8*t*t)+max(0,sin(t*23))*.074*max(0,1-t*1.6),.415+.192*min(t*1.71,1));
   can.rotation.z=1.42*(1-min(1,t*1.58));
   plate.material.color.setScalar(.86+.14*cos(t*13))
  }
 });
 dispenser.reset()
}
export function bell(c,b){
 const {box}=fixtures(c,b);
 const m=new Model();
 for(const u of [-.456,.456]){
  m.box([u,1.134,0],[.118,2.256,.137],wood);
  m.box([u,.128,0],[.228,.412,.284],iron);
  m.box([u,2.15,0],[.145,.201,.189],iron);
  m.box([u,.326,0],[.111,.112,1.07],wood);
  for(const v of [-1,1])m.beam([u,.348,.455*v],[u,1.237,.021*v],.064,.071,wood)
 }
 m.box([0,2.24,0],[1.129,.173,.21],0x734a37);
 m.box([0,.027,0],[1.28,.174,1.238],0x858073);
 m.drum([0,1.981,0],.039,1.221,iron,across);
 m.mesh(b.node,undefined,true);
 const swing=new Model();
 swing.box([0,-.043,0],[.53,.145,.165],wood);
 swing.drum([0,-.169,0],.101,.131,brass);
 swing.drum([0,-.326,0],.223,.319,brass,null,18,.147);
 swing.drum([0,-.517,0],.291,.135,0xc58d54,null,18,.201);
 swing.drum([0,-.581,0],.309,.069,brass,null,20);
 swing.drum([0,-.617,0],.285,.008,ink,null,20);
 for(const r of [.351,.385,.555])swing.drum([0,-r,0],r<.5?.228:.292,.017,0xe4b46d,null,18);
 swing.oval([0,-.626,0],[.117,.151,.127],0x695043);
 swing.pipe([.257,-.056,0],[.279,-1.063,.161],.017,cream);
 swing.drum([.279,-1.079,.161],.032,.217,0x734a37);
 b.bell=swing.mesh(b.node);b.bell.position.y=1.981;
 const pull=placeNear(b,.279,.17,1.16);
 b.sound=(count=3)=>{
  if(b.time>0)return;
  b.time=1.18*count;b.next=0;
  c.game.zombies.director.signal(b,123,'campane',min(7,count*1.28))
 };
 const lever=box(0,0,1.06,.622,2.311,0,{
  kind:'bell',aim:1.219,
  label:()=>b.time?'Le campane richiamano l’orda':'Suona la campana',
  use:s=>c.interactions.animate(s,'lever',pull,()=>{b.sound();c.run.discover('Campanile di San Pietro')},.71),
  strike:()=>b.sound(1),
  reset(){b.time=0;b.bell.rotation.x=0},
  update(dt){
   if(b.time<=0)return;
   b.time=max(0,b.time-dt);
   if((b.next-=dt)<=0&&b.time>.07){c.audio.play('bell',{position:pull,reference:46});b.next=1.18}
   b.bell.rotation.x=.626*sin(b.time*PI*2/1.18)*min(1,b.time*4)
  }
 });
 lever.reset()
}
function pallet(m,x,y,z,w,h,d){
 m.box([x,y+h/2,z],[w-.042,h-.032,d-.041],0x73523a);
 const r=0xc09158;
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
   const v=y+(i+.5)*h/4;
   m.box([x,v,z+s*d/2],[w,.24*h,.041],i%2?0xad7441:0xa46c3b);
   m.box([x+s*w/2,v,z],[.039,.239*h,d],i%2?0x9b6436:0x925a36)
  }
  for(const t of [-1,1]){
   m.box([x+s*(w/2-.069),y+h/2,z+t*(d/2+.014)],[.091,h,.077],r);
   m.box([x+s*(w/2+.014),y+h/2,z+t*(d/2-.067)],[.061,h,.094],r)
  }
  m.beam([x-.424*w,y+.071,z+s*(.5*d+.041)],[x+.426*w,y+h-.063,z+s*(d/2+.041)],.091,.039,r);
  m.box([x+.172*w,y+h*.291,z+s*(d*.5+.028)],[w*.347,h*.179,.021],cream)
 }
 for(let i=0;i<5;i++)m.box([x,y+h,z+(i-2)*d/5],[w,.045,d*.19],r);
}
export function supplies(c,b,i){
 const {box}=fixtures(c,b);
 const m=new Model();
 pallet(m,-.386,-.091,-.236,1.28,1.139,1.04);
 pallet(m,.656,-.11,-.39,.606,.801,.695);
 box(-.386,-.236,1.38,1.173,1.141,-.065,{climb:true,kind:'crate',material:'Legno'});
 box(.656,-.39,.692,.789,.755,-.041,{climb:true,kind:'crate',material:'Legno'});
 m.mesh(b.node,undefined,true);
 const small=new Model();
 small.drum([0,.162,0],.141,.316,0xae5435,null,12,.199);
 small.drum([0,.304,0],.214,.082,0xc5784f,null,12);
 small.drum([0,.351,0],.173,.021,0x493834);
 for(let j=0;j<9;j++){
  const a=j*2.424,r=.196+.064*cos(j*4.7);
  const p=[r*cos(a),.515+.097*sin(3.15*a),r*sin(a)];
  small.pipe([0,.345,0],p,.024,j%2?0x537038:0x6d873e);
  small.oval(p,[.137,.082,.124],j%3?0xc44436:0xe3b147)
 }
 const pot=small.mesh(b.node);pot.position.set(-.564,1.076,-.24);
 const obj=box(-.564,-.24,.439,.443,.567,1.063,{
  kind:'pot',material:'Ceramica',hit:true,solid:false,
  label:'Rompi il vaso',aim:.273,reach:1.96,
  use:s=>c.interactions.animate(s,'lever',placeNear(b,-.56,-.151,1.364),()=>obj.strike(55),.42),
  reset(){obj.disabled=false;pot.visible=true},
  strike(power){
   if(power<5||obj.disabled)return;
   pot.visible=false;obj.disabled=true;c.foley.play('glass',obj,.68,.64);
   c.game.zombies.director.signal(obj,12,'vaso');
   for(let j=0;j<19;j++)c.fx.piece(placeNear(obj,.02,.071,.233),j%2?0xbc7147:0xb54d39,1.91,.064,.69);
   c.run.economy.earn('common');c.emit('subtitle',{line:'Nel coccio   /   +10 Stefanini'})
  }
 });
 const barrel=new Model();
 barrel.drum([0,0,0],.253,.686,i%2?0x346875:0x9f3a31,null,12);
 for(let k of [-.331,-.171,.172,.332])barrel.drum([0,k,0],.266,.033,iron,null,12);
 barrel.box([0,0,.251],[.145,.178,.018],0xf4c249);
 barrel.drum([.146,.348,-.029],.042,.046,iron);
 const barrelNode=barrel.mesh(c.props?.root||b.node.parent);
 const original=placeNear(b,.652,.813);
 const a=box(.652,.813,.482,.492,.722,0,{
  kind:'barrel',material:'Metallo',aim:.439,label:'Spingi il bidone',reach:1.87,
  use(s){
   c.interactions.animate(s,'lever',placeNear(a,0,0,.482),()=>a.strike(46,V(sin(s.yaw),.17,-cos(s.yaw))),.43)
  },
  strike(power,d){
   const f=min(9,1.51+power*.092);
   a.vx+=d.x*f;a.vz+=d.z*f;a.vy=min(4,.91+abs(d.y)*f);
   a.awake=true;c.foley.play('stepiron',a,.57,.68);
   c.game.zombies.director.signal(a,17,'bidone')
  },
  reset(){
   a.x=original.x;a.z=original.z;
   a.y=c.level.alt(a.x,a.z);a.awake=false;a.vx=a.vz=a.vy=a.roll=0;
   barrelNode.visible=false;barrelNode.rotation.set(0,atan2(b.n,b.m),0)
  },
  update(dt,s){
   barrelNode.visible=!s.indoor&&s.layer>=0&&distance2(a,s)<3025;
   if(a.awake){
    const tx=a.x+a.vx*dt,tz=a.z+a.vz*dt;
    a.ghost=true;
    const blocked=(x,z)=>c.level.blocked(x,z)||c.interactions.blocked(x,z,0,a.y);
    if(!blocked(tx,a.z))a.x=tx;else a.vx*=-.48;
    if(!blocked(a.x,tz))a.z=tz;else a.vz*=-.48;
    a.ghost=false;
    a.vy-=dt*(c.events?.has('gravity')?5.42:11.2);a.y+=a.vy*dt;
    const ground=c.level.alt(a.x,a.z),speed=hypot(a.vx,a.vz);
    if(a.y<ground){
     if(a.vy<-1.35)c.foley.play('stepiron',a,.37,.515);
     a.vy*=-.33;a.y=ground;
     const drag=Math.exp(-3.4*dt);
     a.vx*=drag;a.vz*=drag;
     if(speed<.12&&a.vy<.25){a.awake=false;a.vx=a.vz=a.vy=0}
    }
    a.roll+=dt*speed*2.2;
    barrelNode.rotation.x=.277*sin(a.roll)*min(1,speed);
    barrelNode.rotation.z=.177*cos(a.roll)*min(1,speed)
   }
   if(barrelNode.visible)barrelNode.position.set(a.x,a.y+.333,a.z)
  }
 });
 a.reset()
}

export function stall(c,b,i){
 const m=new Model(),paint=[0x52765b,0xad4237,0x447b80][i%3];
 m.box([0,.894,0],[2.886,.105,1.039],wood);
 for(const d of [-1,1]){
  for(const s of [-1,1]){
   m.box([1.283*d,.993,.468*s],[.063,2.36,.063],iron);
   m.pipe([1.28*d,1.861,.477*s],[1.265*d,2.354,.032],.029,aluminum)
  }
  m.box([1.291*d,.47,0],[.09,.883,1],wood)
 }
 for(let j=0;j<13;j++){
  const x=(j-6)*.236,col=j%2?paint:cream;
  m.box([x,.48,.522],[.237,.857,.026],col);
  for(const d of [-1,1]){
   m.box([x,2.261,.467*d],[.236,.057,1.012],col,[d*.264,0,0]);
   m.box([x,2.031,.942*d],[.235,.215,.023],col);
  }
 }
 for(let k=0;k<5;k++){
  const x=(k-2)*.521;
  m.box([x,1.004,.067],[.502,.135,.741],0xca985a);
  for(let j=0;j<9;j++)m.oval([x+(j%3-1)*.139,1.1+.016*sin(k+j),.294-.21*Math.floor(j/3)],[.141,.144,.189],[0xbb4938,0xe19a28,0x77ac47,0xe7be58,0x8f473a][k])
 }
 m.mesh(b.node,undefined,true);
 place(b.node,signboard('DAL PODERE','#f7e7c5','#294337',1.543,.372,'M E R C A T O   D I   L U C O'),0,.533,.548);
 const a=fixtures(c,b).box(0,0,2.89,1.074,1.126,0,{
  kind:'market',aim:1.137,reach:2.65,disabled:true,
  label:()=>b.picked?'':'Ritira la borsa del mercato',
  use(s){
   c.interactions.animate(s,'pickup',placeNear(b,0,.385,1.163),()=>{
    b.picked=true;
    const item=c.loot.prize(placeNear(b,0,1.226),2);
    item.open=true;c.foley.chord(.79,[1,1.25,1.5]);
    c.run.discover('Bancarella 0'+(i+1));
   })
  },
  reset(){b.disabled=a.disabled=true;b.picked=false}
 });
 b.active=on=>{b.disabled=a.disabled=!on;if(on)b.picked=false};
 b.active(false)
}
export function skylights(c,parent){
 const sites=[],slope={x:0,z:0};
 const fixed=new Model();
 fixed.box([0,.088,0],[1.164,.156,.931],0x493829);
 fixed.box([0,.172,0],[1.082,.019,.847],0x201e1c);
 fixed.box([0,.188,0],[.996,.019,.777],0x35281d);
 for(const d of [-1,1]){
  fixed.box([d*.533,.213,0],[.076,.154,.944],wood);
  fixed.box([0,.209,d*.434],[1.12,.161,.078],wood);
  fixed.box([d*.578,.113,0],[.088,.061,.963],iron);
 }
 const upper=new Model();
 for(const sign of [-1,1]){
  upper.box([.54*sign,0,.448],[.055,.069,.942],iron);
  upper.box([0,0,.448+sign*.438],[1.041,.069,.057],iron);
  upper.box([sign*.267,0,.455],[.482,.045,.836],0x527582);
  upper.box([sign*.267,.025,.416],[.066,.006,.634],0x728c99,[0,.387,0])
 }
 upper.box([0,0,.444],[.06,.073,.918],iron);
 upper.box([0,.055,.851],[.283,.047,.071],brass);
 const a=fixed.geo(),h=upper.geo(),material=new T.MeshLambertMaterial({vertexColors:true});
 const occupied=c.loot.elevated();
 for(const l of c.ladders.outdoor){
  if(sites.length>=38)break;
  for(const dir of [1,-1]){
   const x=l.hi.x-1.856*l.n+dir*1.921*l.m,z=l.hi.z-1.856*l.m-dir*1.921*l.n;
   const y=c.engine.roofs.tile(x,z,slope);
   if(!Number.isFinite(y)||abs(y-l.hi.y)>1.134||hypot(slope.x,slope.z)>.57)continue;
   if(occupied.some(p=>distance2({x,z},p)<1.86)||sites.some(b=>distance2({x,z},b)<7**2))continue;
   const supports=[[-.84,-.632],[.84,-.632],[-.84,.632],[.84,.632]];
   if(supports.some(([u,v])=>abs(c.engine.roofs.tile(x+u,z+v)-(y+u*slope.x+v*slope.z))>.071))continue;
   const node=group(parent,'Lucernario');
   node.position.set(x,y-.017,z);
   const up=V(-slope.x,1,-slope.z).normalize();
   node.quaternion.setFromUnitVectors(V(0,1,0),up);
   const b={x,y,z,n:0,m:1,node,layer:1,name:'Lucernario',id:'roof-'+l.id,radius2:55**2};
   node.add(new T.Mesh(a,material));node.visible=false;
   const lift=place(node,new T.Mesh(h,material),0,.295,-.46);
   const kit=place(node,new Model().box([0,0,0],[.446,.11,.264],0xc8974e).box([0,0,0],[.064,.126,.27],cream).mesh(),0,.227,-.026);
   const position=node.localToWorld(V(0,.377,.448));
   const o=c.interactions.add({x,z,y,layer:1,w:1.14,d:.872,h:.34,aim:.32,kind:'skylight',hit:true,
    label:()=>o.open?b.found?'Chiudi il lucernario':'Recupera la scorta':'Apri il lucernario',
    use(s){
     c.interactions.animate(s,'lever',position,()=>{
      if(o.open&&!b.found){
       b.found=true;kit.visible=false;
       const pct=c.run.economy.earn('special');c.run.heal(16);
       c.run.discover('Soffitta '+l.id);
       c.foley.chord(.86,[1,1.5,2]);c.emit('subtitle',{line:'Scorta   /   +'+pct+' Stefanini   /   +16 PV'})
      }else{o.open=!o.open;c.foley.play('hinge',b,.625,.73)}
     },.62)
    },
    reset(){o.open=b.found=false;kit.visible=true;b.angle=lift.rotation.x=0}
   });
   b.animate=dt=>{b.angle=max(0,min(1,b.angle+dt*(o.open?2.94:-2.94)));lift.rotation.x=-1.34*b.angle};
   o.reset();sites.push(b);break
  }
 }
 return sites
}
