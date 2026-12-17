import * as T from 'three';
import posti from './posti.json' with {type:'json'};
import {LOOT,RARITIES,stream,weighted}from './bilanciamento.js';
import {FOOD}from './Dispensa.js';
import {Batch,group,Model,V,lit,distance2,matte}from './Scena.js';

const {abs,cos,sin,floor,min,max}=Math;
export const cellId=(x,z)=>floor((x+1000)/LOOT.cell)+20*floor((z+850)/LOOT.cell);
export function candidates(index){
 const a=posti[index],x=(index%20)*LOOT.cell-1000,z=floor(index/20)*LOOT.cell-850;
 const arr=[];
 for(let j=0;j<a.length;j+=2)arr.push({x:x+a[j]/4,z:z+a[j+1]/4,layer:0,cell:index});
 return arr
}
const take=(a,rng)=>a.splice(Math.min(a.length-1,Math.floor(a.length*rng())),1)[0];
export function selectSites(seed,extra=[],valid=()=>true){
 const rng=stream(seed^1039),list=[],e=new Map();
 for(const p of extra){
  const k=cellId(p.x,p.z);
  if(!e.has(k))e.set(k,[]);
  if(valid(p))e.get(k).push({...p,cell:k});
 }
 for(let k=0;k<posti.length;k++){
  const road=candidates(k).filter(valid);
  if(road.length<LOOT.perCell)throw Error('Insufficienti siti della cella '+k);
  const bonus=e.get(k)||[];
  const recovery=bonus.filter(a=>a.layer>0),lower=bonus.filter(a=>a.layer<0);
  // Il deposito iniziale si sposta nel vicinato tra partite.
  if(k===150)road.splice(0,2,...road.slice(0,2).sort((a,b)=>distance2(a,{x:68,z:-138})-distance2(b,{x:68,z:-138})));
  const initial=k===150?road.splice(rng()<.78?0:1,1)[0]:take(road,rng);
  list.push(initial);
  const reserved=[];
  if(recovery.length&&(rng()<.74||k===150))reserved.push(take(recovery,rng));
  if(lower.length&&(rng()<.85||k===150))reserved.push(take(lower,rng));
  while(reserved.length<LOOT.perCell-1){
   const advanced=lower.length||recovery.length;
   const pool=advanced&&rng()<.21?(lower.length?lower:recovery):road;
   reserved.push(take(pool,rng))
  }
  list.push(...reserved)
 }
 return list
}
export function drawRarity(rng,bonus=1,minimum=0){
 return weighted(RARITIES,t=>t.id<minimum?0:t.weight*(t.id>=2?bonus:1),rng).id
}
export function drawFood(rank,rng,exclude){
 if(rank===5&&rng()<LOOT.mythicMortadellaChance)return FOOD[4];
 const pool=FOOD.filter(v=>!v.oneUse&&v.rarity<=rank&&!exclude?.has(v.id));
 return weighted(pool,v=>(v.rarity===rank?4:v.rarity===rank-1?2:1)*(v.key==='uvetta'||v.key==='salame'?.4:1),rng)??FOOD[0]
}
function box(){
 const oak=0x926033,ochre=0xbb854b,edge=0x484439;
 const m=new Model();
 m.box([0,.046,0],[.54,.093,.42],oak);
 m.box([0,.195,0],[.495,.194,.388],0x55392c);
 for(const s of [-1,1]){
  for(let j=0;j<3;j++){
   m.box([0,.105+.084*j,.21*s],[.54,.079,.031],j%2?oak:ochre);
   m.box([s*.268,.105+.084*j,0],[.032,.076,.42],j%2?ochre:oak);
  }
  for(const i of [-1,1]){
   m.box([s*.266,.164,i*.217],[.048,.324,.035],edge);
   m.box([s*.256,.27,i*.239],[.014,.016,.015],0xc7c2aa)
  }
  m.box([0,.202,.23*s],[.217,.124,.012],0xffe3a9);
  m.box([0,.219,.24*s],[.154,.023,.013],0x922f2a);
  m.box([0,.18,.24*s],[.122,.013,.013],0x273f38);
 }
 for(let i=0;i<4;i++){
  const x=-.17+.113*i;
  m.oval([x,.308,.05],[.11,.083,.194],i%2?0xe9ba6d:0xb65034,[.04,.1,0],7);
  m.oval([x,.308,-.095],[.094,.086,.115],0x74844b,null,6)
 }
 return m
}
function lid(){
 const m=new Model();
 m.box([0,0,.212],[.586,.044,.47],0x996b3c);
 for(let j=0;j<4;j++)m.box([0,.023,.046+.112*j],[.574,.014,.104],j%2?0xcf9c68:0xb88653);
 m.box([0,.032,.211],[.13,.016,.461],0xf0cf89);
 m.box([0,.041,.211],[.07,.016,.454],0x815134);
 return m
}
const tint=RARITIES.map(r=>new T.Color(r.color));
export class LootDistributionManager{
 constructor(c){
  this.c=c;
  const parent=this.root=group(c.root,'Provviste · depositi');
  this.boxes=new Batch(parent,box(),96);
  this.lids=new Batch(parent,lid(),96);
  this.strips=new Batch(parent,new T.BoxGeometry(.419,.018,.421),96,lit,true);
  this.spark=new Batch(parent,new T.OctahedronGeometry(.026),192,lit,true);
  this.ray=new T.Ray(V(),V(0,-1,0));
  this.p=V();this.quat=new T.Quaternion();this.o=new T.Object3D();this.mat=new T.Matrix4();
  this.extra=[];
  this.reset()
 }
 reset(){
  this.near=null;this.inView=[];this.items=[];this.all=[];this.extra=[];
  this.time=0;this.innate=0;this.next=0;this.whistle=.7;
 }
 elevated(){
  const c=this.c,a=[];
  for(const l of c.ladders.outdoor){
   for(const apart of [2.87,2.32,2.09]){
    const x=l.hi.x-l.n*apart,z=l.hi.z-l.m*apart;
    const y=c.engine.roofs.tile(x,z);
    if(!Number.isFinite(y)||abs(y-l.cap)>1.43)continue;
    if([[-.34,.27],[.34,.27],[-.34,-.27],[.34,-.27]].some(([u,v])=>abs(c.engine.roofs.tile(x+u,z+v)-y)>.28))continue;
    a.push({x,z,y,layer:1,access:l.id});break
   }
  }
  for(const r of c.under.rooms)if(r.kind!=='segreto')
   a.push({x:r.x-2.22,z:r.z+1.99,y:r.y+(r.kind==='allagata'?.173:0),layer:-1,access:r.id});
  return a
 }
 start(){
  this.reset();
  const c=this.c;
  this.extra=this.elevated();
  const sites=selectSites(c.seed,this.extra,p=>!c.level.blocked(p.x,p.z)||p.layer!==0);
  this.rng=stream(c.seed^913);let ids=new Set();
  for(const a of sites){
   if(this.items.length%3===0)ids=new Set();
   this.make(a,0,ids);this.items.push(a);ids.add(a.id)
  }
 }
 make(a,floorTier=0,ids=null){
  const rng=this.rng;
  const roll=rng(),n=a.layer===0?1:LOOT.rareZoneBoost;
  const r=drawRarity(()=>roll,n,floorTier);
  const food=drawFood(r,rng,ids);
  Object.assign(a,{id:food.id,name:food.name,rank:r,roll,min:floorTier,boost:n,angle:rng()*6.28,
    code:this.all.length,open:false,taken:false,lift:0,die:0});
  this.all.push(a);return a
 }
 prize(p,rank=2){
  const c=this.c;
  const s=c.player.s;
  const dest={x:p.x,z:p.z,y:p.y,layer:p.layer??s.layer};
  if(!dest.layer&&c.level.blocked(dest.x,dest.z)){
   dest.x=s.x;dest.z=s.z;dest.layer=s.layer;dest.y=s.feet
  }
  if(dest.layer>0&&!Number.isFinite(c.engine.roofs.roof(dest.x,dest.z)))dest.layer=0;
  if(!dest.layer)dest.y=undefined;
  this.next=0;
  return this.make(dest,rank)
 }
 take(a,s){
  const c=this.c;
  if(a.taken)return;
  const v=V(a.x,a.y+.38,a.z);
  c.interactions.animate(s,'pickup',v,()=>{
   if(!a.open){
    a.open=true;
    a.rank=drawRarity(()=>a.roll,a.boost*c.run.powers.luck,a.min);
    c.foley.play('creak',v,.76,1.24);
    c.emit('subtitle',{line:RARITIES[a.rank].name+'   /   '+a.name});
    c.game.zombies.director.signal(v,5,'dispensa')
   }else if(c.loadout.pickup(a,c.player,c.run)){
    a.taken=true;a.die=32;
    c.foley.chord(.69,[1,1.26,1.49]);
    if(!c.run.night)c.run.reward('secret');
    c.emit('pickup',a);this.near=null;
   }
   c.interactions.delay=0
  },a.open?.57:.62);
  c.audio.play('interact')
 }
 support(a){
  const c=this.c;
  const alt=a.layer? a.y:c.traversal.ground(a.x,a.z);
  this.ray.origin.set(a.x,alt+.62,a.z);
  let surface;
  if(a.layer>=0)surface=c.level.hit(this.ray,1.01);
  const support=!a.layer?c.interactions?.floor(a.x,a.z)??-Infinity:-Infinity;
  if(support>=(surface?.point.y??alt))surface=null;
  a.y=surface&&surface.normal.y>.62?surface.point.y:alt;
  if(!Number.isFinite(a.y))a.y=alt;
  const root=this.o;root.position.set(a.x,a.y+.011,a.z);root.rotation.set(0,a.angle,0);
  if(surface&&surface.normal.y>.62){
   const up=V(0,1,0);
   root.quaternion.premultiply(this.quat.setFromUnitVectors(up,surface.normal))
  }
  root.updateMatrix();a.mat=root.matrix.clone()
 }
 tick(dt,s){
  this.time+=dt;const c=this.c;
  if((this.next-=dt)<=0||!this.last||distance2(this.last,s)>100){
   this.last={x:s.x,z:s.z};
   const range=c.low?42:LOOT.renderDistance;
   this.next=.44;
   this.inView=this.all.filter(a=>distance2(s,a)<range**2&&(!a.taken||a.die>0));
  }
  this.near=null;
  this.whistle-=dt;
  if(s.indoor){this.root.visible=false;return}
  this.root.visible=true;
  let best=LOOT.reach**2;
  for(const a of this.inView){
   if((a.layer<0)!==(s.layer<0))continue;
   if(a.taken&&(a.die-=dt)<=0)continue;
   if(!a.mat)this.support(a);
   const d=distance2(s,a);
   const dy=abs(s.feet-a.y);
   if(!a.taken&&s.layer===a.layer&&dy<1.14&&d<best&&!s.climbing){best=d;this.near=a}
   if(!a.taken&&d<38&&dy<2&&this.whistle<=0&&s.layer===a.layer){
    this.whistle=5;
    c.foley.play('tone',a,.16,1.36,1.64);c.foley.play('tone',a,.13,1.78,1.64,.134)
   }
   this.boxes.place(a.mat);
   a.lift=min(1,a.lift+(a.open?dt*3.92:0));
   this.o.position.set(0,.36,-.212);this.o.rotation.set(-a.lift*1.98,0,0);this.o.updateMatrix();
   this.lids.place(this.mat.multiplyMatrices(a.mat,this.o.matrix));
   if(a.taken)continue;
   const t=tint[a.rank];
   this.strips.place(this.mat.multiplyMatrices(a.mat,this.o.matrix.makeTranslation(0,.324,0)),t);
   if(d<20**2)for(let j=0;j<2;j++){
    const u=(this.time*.57+a.angle+j*.52)%1;
    this.spark.at(a.x+cos(u*5)*.11,a.y+.48+u*.36,a.z+sin(u*5)*.11,a.angle+u*7,.71,1.1*sin(Math.PI*u),.71,0,0,t)
   }
  }
  this.boxes.flush();this.lids.flush();this.strips.flush();this.spark.flush()
 }
}
