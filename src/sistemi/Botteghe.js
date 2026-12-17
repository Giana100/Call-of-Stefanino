import * as T from 'three';
import {Model,group,place,lit,steel,V,distance2}from './Scena.js';
import {SHOPS}from './ShopManager.js';
import {placeNear} from './InteractionManager.js';
import access from './accessi.json' with {type:'json'};

const {PI,cos,sin,atan2,hypot,min,max}=Math;
const cap=[PI/2,0,0];
const tar=0x202828,cream=0xffedcb,brass=0xd2a257,wood=0x7f5137;
export function signboard(text,ink,bg,width,height,small=''){
 const canvas=document.createElement('canvas');
 canvas.width=768;canvas.height=Math.ceil(height/width*768);
 const w=canvas.width,h=canvas.height;
 const a=canvas.getContext('2d');
 a.fillStyle=bg;a.fillRect(0,0,w,h);
 a.lineWidth=4;a.strokeStyle=ink;a.strokeRect(9,9,w-18,h-18);
 a.fillStyle=ink;a.textAlign='center';a.textBaseline='middle';
 a.font='800 '+Math.round(h*(small?.63:.83))+'px barlow-condensed, sans-serif';
 a.fillText(text,w/2,h*(small?.37:.47),w-74);
 if(small){
  a.font='500 '+Math.round(h*.163)+'px ibm-plex-mono,monospace';
  a.fillText(small,w/2,h*.788,w-57)
 }
 const tex=new T.CanvasTexture(canvas);
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const mat=new T.MeshBasicMaterial({map:tex,toneMapped:false});
 return new T.Mesh(new T.PlaneGeometry(width,height),mat)
}
function counter(store,i){
 const m=new Model(),accent=store.color;
 const base=[0x234b3f,0x81342a,0x315061][i];
 m.box([0,.38,.36],[1.935,1.006,.619],wood);
 for(let j=0;j<14;j++)m.box([(j-6.5)*.135,.425,.674],[.13,.917,.039],j%3?base:tar);
 m.box([0,.838,.36],[1.991,.059,.681],brass);
 m.box([0,.904,.36],[2.107,.093,.712],0xb69a6d);
 for(const sign of [-1,1]){
  m.box([sign*.935,1.091,.257],[.063,2.345,.063],tar);
  m.box([sign*.93,.772,.704],[.064,1.1,.054],0x765236);
  m.pipe([sign*.934,1.461,.261],[sign*.935,2.12,.858],.02,brass);
  m.drum([sign*.932,1.864,.295],.082,.157,cream);
  m.drum([sign*.932,1.998,.295],.096,.124,brass,null,10,.039);
  m.drum([sign*.932,1.758,.295],.089,.056,tar);
 }
 m.box([0,2.228,.175],[2.197,.092,1.525],base);
 for(let j=0;j<15;j++){
  m.box([(j-7)*.148,2.317,.305],[.146,.057,1.515],j%2?base:cream,[.12,0,0]);
  m.box([(j-7)*.148,2.147,1.053],[.149,.166,.055],j%2?base:cream)
 }
 m.box([0,2.479,.989],[1.797,.465,.108],tar);
 m.box([0,.431,.72],[1.59,.414,.036],accent);
 if(i===0){
  for(const s of [-1,1]){
   for(let j=0;j<4;j++){
    const x=s*(.457+j*.105);
    m.oval([x,1.024,.46],[.099,.128,.27],j%2?0xc4792a:0xecaa57,[.09,.08,0]);
    m.box([x,1.073,.46],[.019,.025,.112],0xfbc289,[0,-.03,0]);
   }
   m.box([s*.65,.991,.596],[.526,.074,.049],wood)
  }
 }else if(i===1){
  for(let j=0;j<6;j++){
   const x=j<3?-.825+j*.133:.438+(j-3)*.13;
   m.drum([x,1.08,.448],.052,.278,0x244235);
   m.drum([x,1.246,.448],.053,.064,0x224337,null,8,.025);
   m.drum([x,1.328,.448],.025,.105,0x224337);
   m.drum([x,1.389,.448],.027,.018,brass);
   m.drum([x,1.084,.448],.054,.124,j%3?cream:0xc1302d);
  }
 }else{
  for(let j=0;j<6;j++)for(const side of [-1,1]){
   const col=[cream,0x9cbeca,0xec9376,0xbbb999,cream,0x83a9bf][j];
   m.box([side*.6,.981+j*.026,.411],[.39,.024,.412],col,[0,sin(j)*.073,0]);
   m.box([side*.59,1.127,.423],[.33,.004,.101],tar)
  }
  m.pipe([.93,2.345,-.051],[.93,3.38,-.051],.016,tar);
  for(let j=0;j<3;j++)m.box([.93,3.31-.117*j,-.051],[.51-j*.1,.013,.023],0x9ea5a3)
 }
 return m
}
function person(parent,v,i){
 const ada=i===0,nello=i===2;
 const skin=[0xda9771,0xbc7654,0xd89d7b][i],shade=[0xaf6c55,0x884b32,0xb56848][i];
 const hair=[0xaf9a84,0x37251a,0xccc4ae][i],coat=[0xe6d3a9,0x364043,0x676858][i],apron=[0x457664,0x9a4127,0x3e566a][i];
 const body=group(parent,v.clerk);
 const b=new Model();
 b.oval([0,1.206,0],[.464,.61,.313],coat,null,12);
 b.oval([0,1.041,.052],[.496,.488,.321],apron,null,12);
 b.box([0,1.24,.155],[.294,.243,.029],apron);
 b.box([-.064,1.269,.171],[.091,.043,.013],cream);
 b.drum([0,1.484,0],.092,.172,skin);
 for(const side of [-1,1]){
  b.pipe([side*.121,1.353,.155],[side*.141,1.466,.037],.021,apron);
  b.oval([side*.194,1.338,0],[.181,.189,.229],coat);
  b.pipe([side*.179,1.453,.03],[side*.061,1.419,.108],.042,coat);
  b.pipe([side*.226,1.367,0],[side*.274,1.124,.126],.078,coat,9,.062);
  b.pipe([side*.263,1.179,.098],[side*.285,1.122,.143],.072,cream,9);
 }
 b.mesh(body);
 const face=new Model();
 face.oval([0,.058,0],[.289,.329,.279],skin,null,14);
 face.oval([0,-.019,.02],[.255,.242,.261],skin,null,13);
 face.oval([0,-.081,.043],[.162,.146,.174],skin);
 face.oval([0,.003,.151],[.05,.076,.057],skin);
 face.oval([0,-.018,.151],[.052,.023,.054],shade);
 face.oval([0,-.069,.139],[.083,.015,.012],0x773f37);
 face.oval([0,.138,-.056],[.322,.232,.272],hair,null,12);
 for(const ss of [-1,1]){
  face.oval([ss*.143,.016,-.001],[.041,.093,.061],skin);
  face.oval([ss*.057,.045,.13],[.054,.02,.017],0xe0d0ae);
  face.oval([ss*.057,.046,.139],[.018,.021,.013],0x392f1e);
  face.box([ss*.058,.078,.126],[.074,.013,.023],nello?hair:0x4e3021,[0,.28*ss,-.104*ss]);
  face.oval([ss*.131,.105,-.014],[.056,.167,.111],hair,[.12,0,0]);
  if(ada||nello){
   for(let j=0;j<12;j++){
    const a=j*PI/6,k=j*(PI/6)+PI/6;
    face.pipe([ss*.061+.05*cos(a),.046+.037*sin(a),.149],[ss*.061+.05*cos(k),.046+.037*sin(k),.149],.0047,tar,5)
   }
   face.box([0,.051,.148],[.028,.01,.008],tar);
   face.pipe([ss*.111,.052,.145],[ss*.142,.065,.014],.0046,tar)
  }
  if(ada){
   face.drum([ss*.143,-.025,.019],.014,.018,brass);
   face.oval([ss*.069,.174,.049],[.191,.128,.186],hair,[0,0,ss*.26])
  }else{
   face.oval([ss*.029,-.048,.143],[.071,.032,.023],hair,[0,.13*ss,-.26*ss]);
   if(!nello)face.oval([ss*.084,-.068,.064],[.092,.174,.121],hair,[0,.17,ss*-.41])
  }
 }
 if(ada){
  face.oval([0,.213,-.103],[.203,.186,.172],hair);
  face.drum([0,.186,-.05],.106,.056,apron);
 }else{
  if(!nello)face.oval([0,-.119,.075],[.177,.089,.135],hair);
  face.oval([0,.194,0],[.362,.139,.329],apron,[0,0,nello?.19:.06],12);
  face.oval([0,.134,.099],[.343,.039,.234],nello?tar:apron,[.07,0,0]);
  face.box([0,.192,.162],[.07,.043,.013],cream)
 }
 const head=face.mesh(body);head.position.y=1.63;
 const arms=[];
 for(const side of [-1,1]){
  const arm=new Model();
  arm.pipe([0,0,0],[-side*.066,-.076,.23],.059,skin,10,.041);
  arm.oval([-side*.068,-.085,.26],[.093,.069,.124],skin);
  for(let j=0;j<4;j++)arm.pipe([-.101*side+.019*j*side,-.091,.265],[-.103*side+.019*j*side,-.113,.336],.011,skin);
  const mesh=arm.mesh(body);mesh.position.set(side*.27,1.123,.131);
  arms.push(mesh)
 }
 body.position.z=-.04;
 return {head,body,arms}
}
export class Botteghe{
 constructor(c){
  this.c=c;this.stores=[];
  const root=this.root=group(c.root,'Botteghe del paese');
  access.negozi.forEach(([x,z,n,m],i)=>{
   const spec=SHOPS[i],h=c.level.alt(x,z);
   const face=new T.Ray(V(x,h+.56,z),V(0,-1,0));
   const y=c.level.hit(face,.9)?.point.y??h;
   const node=group(root,spec.name);
   node.position.set(x,y,z);node.rotation.y=atan2(n,m);
   const base=counter(spec,i).mesh(node,undefined,true);
   const personaggio=person(node,spec,i);
   place(node,signboard(spec.name.toUpperCase(),spec.color,'#142022',1.74,.426),0,2.478,1.046);
   place(node,signboard(['PROVVISTE','GASTRONOMIA','RADIO LUCO'][i],'#142022',spec.color,1.51,.357,'S T E F A N I N I'),0,.43,.742);
   const lights=new Model();
   for(let j=0;j<8;j++)lights.oval([j*.263-.919,2.024,1.05],[.046,.075,.046],0xffe296);
   lights.mesh(node,lit);
   const store=c.interactions.add({id:spec.id,name:spec.name,x,z,y,n,m,w:2.05,d:1.54,h:1.61,solid:true,label:'Parla con '+spec.clerk+' · '+spec.name,
    reach:3.28,aim:1.34,kind:'store',spec,base,...personaggio,node,
    use:()=>{store.wave=1.35;c.run.discover(spec.name);c.gui.buyAt(spec.id)}
   });
   this.stores.push(store)
  })
 }
 tick(dt,s){
  const t=this.c.run.time;
  for(const a of this.stores){
   const dist=distance2(s,a);
   a.node.visible=dist<(this.c.low?57:104)**2&&!s.indoor&&s.layer>=0;
   if(!a.node.visible)continue;
   const close=dist<19**2;
   a.body.visible=close;
   if(!close)continue;
   const dx=s.x-a.x,dz=s.z-a.z;
   a.wave=max(0,(a.wave||0)-dt);
   a.head.rotation.y=.046*sin(t*1.33)+max(-.82,min(.82,atan2(dx*a.m-dz*a.n,dx*a.n+dz*a.m)));
   a.head.rotation.x=.027*cos(t*3.72)+.15*a.wave*sin(t*4);
   a.body.position.y=.005*sin(t*3.5);
   a.arms[0].rotation.x=sin(t*2.38)*.051;
   a.arms[1].rotation.x=-.091-.054*cos(t*2.1)-max(0,a.wave)*.633;
   a.arms[1].rotation.y=sin(t*7)*a.wave*.33
  }
 }
}
