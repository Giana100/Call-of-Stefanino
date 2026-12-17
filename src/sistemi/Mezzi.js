import * as T from 'three';
import {Model,group,place,V,Batch,lit,steel}from './Scena.js';
import {VEHICLES}from './bilanciamento.js';
import {motocarro,pneumatico}from './Motocarro.js';
const {PI,cos,sin}=Math;
const rubber=0x1b2023,frame=0x383f40,chrome=0xadbbb9,glass=0x263942,sky=0x4f6875,shadow=0x151c21,red=0xbc3125,cream=0xffeabc,amber=0xf68726,white=0xe9e6d9;
const dx=[0,0,PI/2],dz=[PI/2,0,0];
const paints=[0xa2382c,0x506e61,0xe5dcc6,0x426075,0xafafa5,0xc49c51,0x454445,0x6a8696,0x716957];
function number(m,x,y,z,sign=1){
 m.box([x,y,z],[.347,.094,.021],white);
 for(const d of [-1,1])m.box([x+.153*d,y,z+.013*sign],[.028,.094,.01],0x375593);
 m.box([x,y,z+.013*sign],[.201,.019,.006],frame);
}
function wheels(m,z,w,r=.283){
 for(const side of [-1,1]){
  const x=(w*.5-.071)*side;
  pneumatico(m,x,z,r,r*.637,r,chrome,16);
  for(let j=0;j<6;j++){
   const a=j*PI/3;
   m.box([x+side*r*.368,r+r*.442*cos(a),z+r*.442*sin(a)],[.022,r*.204,r*.137],frame,[a,0,0])
  }
  m.drum([x+side*r*.419,r,z],.037,.021,chrome,dx,8)
 }
}
function stripe(m,lo,hi,tint){
 // Profilo trasversale con normali verso l’esterno.
 const [a,b,w]=lo,[x,y,v]=hi;
 m.quad([-w,b,a],[-v,y,x],[v,y,x],[w,b,a],tint)
}
function car(type,paint){
 const [length,width]=VEHICLES[type],w=width/2,L=length/2;
 const old=type==='panda',long=type==='berlina',high=type==='panda2';
 const roof=old?1.419:high?1.537:1.382,lower=high?.918:.872,back=-L+.138,front=L-.848;
 const rearTop=back+(long?.514:old?.147:.327),tip=front-(long?.65:old?.311:.441);
 const rearAxle=back+.496,frontAxle=L-.619;
 const m=new Model(),lid=new Model();
 // Scocca, sottoporta e vani ruota separati dal portellone.
 m.box([0,.434,0],[width-.395,.427,length-.24],rubber);
 m.box([0,(.581+lower)/2,.024],[width,lower-.581,length-.229],paint);
 m.box([0,.737,back+.158],[width-.143,.258,.145],shadow);
 m.box([0,.417,.01],[width-.281,.264,length-.194],paint);
 m.box([0,.421,(frontAxle+rearAxle)*.5],[width-.027,.315,frontAxle-rearAxle-.634],paint);
 m.box([0,.417,-L+.239],[width-.08,.332,.262],paint);
 m.box([0,.417,L-.232],[width-.08,.332,.271],paint);
 for(const q of [frontAxle,rearAxle]){
  wheels(m,q,width,high?.303:.281);
  for(let j=0;j<7;j++)for(const s of [-1,1]){
   const x=s*(w-.024),a=.16+j*.42;
   m.box([x,.294+.328*sin(a),q+.336*cos(a)],[.098,.055,.155],old||high?frame:paint,[a-PI/2,0,0])
  }
 }
 m.box([0,lower+.147,(back+front)/2+.369],[width-.28,.38,front-back-.738],shadow);
 const cab=[ [back,lower,w-.018],[rearTop,roof,w-.107],[tip,roof,w-.107],[front,lower,w-.017],[L-.127,lower-.035,w-.072] ];
 for(let j=1;j<4;j++)stripe(m,cab[j],cab[j+1],j===2?sky:paint);
 for(const s of [-1,1]){
  const pt=(z,y,b)=>[b*s,y,z];
  const bottom=w-.013,top=w-.106;
  const side=[pt(back,lower,bottom),pt(rearTop,roof,top),pt(tip,roof,top),pt(front,lower,bottom)];
  m.quad(...(s===1?side:side.reverse()),glass);
  for(const [base,end,tint,breadth]of [[back,rearTop,paint,.119],[(back+front)/2,(tip+rearTop)/2,frame,.082],[front,tip,paint,.089]]){
   m.beam(pt(base,lower,bottom),pt(end,roof,top),.048,breadth,tint)
  }
  m.box(pt((back+front)*.5,lower,bottom),[.057,.053,front-back],rubber);
  m.box(pt((rearTop+tip)*.5,roof-.04,top),[.047,.081,tip-rearTop+.062],paint);
  m.box(pt((back+front)*.5,.604,w),[.024,.051,front-back-.088],old?rubber:frame);
  m.box(pt((rearAxle+frontAxle)*.5,.28,w-.015),[.045,.082,frontAxle-rearAxle-.652],rubber);
  for(const q of [front-.11,(back+front)*.5,back+.296])m.box(pt(q,.753,w),[.014,.232,.009],frame);
  for(const q of old?[(back+front)*.5+.179]:[back+.466,(back+front)*.5+.18])m.box(pt(q,.783,w+.017),[.032,.037,.163],frame);
  m.pipe(pt(front-.146,.991,w-.077),pt(front-.188,1.018,w+.066),.021,frame);
  m.box(pt(front-.174,1.045,w+.097),[.153,.092,.129],paint);
  m.box(pt(front-.24,1.045,w+.098),[.133,.073,.013],sky);
  m.box(pt(L-.074,.731,w-.192),[.298,.136,.095],cream);
  m.box(pt(L-.067,.724,w-.039),[.056,.114,.068],amber);
  m.box(pt(-L+.094,.745,w-.081),[.166,.387,.116],red);
  m.box(pt(-L+.031,.806,w-.081),[.144,.062,.018],high?cream:amber);
  m.box(pt(-L+.097,.482,w-.085),[.134,.226,.116],paint);
  if(high)m.pipe(pt(rearTop+.16,roof+.046,w-.168),pt(tip-.09,roof+.046,w-.168),.023,rubber);
 }
 m.box([0,roof-.012,(rearTop+tip)/2],[width-.173,.074,tip-rearTop+.032],paint);
 m.box([0,.699,L-.086],[.827,.207,.088],rubber);
 for(let j=0;j<4;j++)m.box([0,.632+j*.043,L-.039],[.813,.017,.017],old?chrome:frame);
 m.box([0,.725,L-.015],[.084,.081,.036],0x95705b);
 for(const s of [-1,1])m.box([0,.421,s*(L-.077)],[width-.032,.193,.122],old?frame:paint);
 m.box([0,.333,L-.022],[1.052,.114,.051],rubber);
 number(m,0,.463,L-.005);
 m.pipe([-w+.161,.236,-L+.189],[-w+.172,.229,-L+.009],.043,frame);
 m.box([0,.609,-L+.211],[width-.327,.389,.059],rubber);
 // Battuta, tasca e ammortizzatori sul portellone.
 const reach=rearTop+L-.048;
 const tilt=Math.atan2(reach,roof-lower);
 lid.box([0,(lower-roof)*.5,-reach*.5],[width-.304,Math.hypot(reach,roof-lower),.059],glass,[tilt,0,0]);
 lid.box([0,.008,-.027],[width-.218,.07,.149],paint);
 lid.box([0,lower-roof-.179,-reach],[width-.309,.342,.089],paint);
 lid.box([0,lower-roof-.029,-reach-.044],[.351,.064,.029],frame);
 number(lid,0,lower-roof-.182,-reach-.054,-1);
 lid.box([-.052,(lower-roof)*.727,-reach*.727-.042],[.537,.019,.025],rubber,[0,tilt*.061,-.08]);
 for(const sign of [-1,1])lid.beam([sign*(w-.118),0,0],[sign*(w-.141),lower-roof,-reach],.076,.066,paint);
 return {m,lid,hinge:[0,roof,rearTop]}
}

function commercial(type,paint){
 const [l,w]=VEHICLES[type],L=l/2,W=w/2;
 const bus=type==='bus',truck=type==='camion';
 const h=bus?2.787:truck?2.74:2.26;
 const m=new Model(),panel=bus?0xe6debc:truck?0xd2d0b9:paint;
 const nose=bus?L-.12:truck?L-.144:L-.72;
 const back=bus?-L+.094:truck?L-1.89:L-1.78;
 const topFront=nose-(bus?.163:truck?.193:.499);
 const waist=bus?1.147:truck?1.47:1.161;
 const r=bus?.426:truck?.41:.32;
 const a=L-l*.203,b=-L+l*.223;
 for(const z of [a,b])wheels(m,z,w,r);
 m.box([0,.56,0],[w-.441,.382,l-.22],rubber);
 m.box([0,.592,(a+b)/2],[w-.052,.47,a-b-r*2.2],panel);
 m.box([0,.646,-L+(b+L-r)/2],[w-.041,.534,b+L-r*1.1],panel);
 m.box([0,.634,L-(L-a-r)/2],[w-.036,.449,L-a-r*1.03],paint);
 m.box([0,(waist+r*2)*.5,0],[w-.04,waist-r*2,l-.16],paint);
 m.box([0,h-.194,(back+topFront)/2],[w-.103,.394,topFront-back+.146],paint);
 m.box([0,(waist+h-.16)*.5,(back+topFront)/2],[w-.12,h-.16-waist,topFront-back+.12],glass);
 const h2=h-.269;
 stripe(m,[topFront,h2,W-.056],[nose,waist,W-.026],sky);
 m.box([0,.895,L-.093],[w-.066,.573,.147],paint);
 m.box([0,.737,L-.014],[w*.584,.391,.05],rubber);
 m.box([0,.388,L-.075],[w-.073,.201,.125],frame);
 m.box([0,.399,-L+.076],[w-.091,.192,.117],frame);
 for(let j=0;j<5;j++)m.box([0,.56+.069*j,L+.02],[w*.504,.017,.019],chrome);
 number(m,0,.391,L-.003);number(m,0,.487,-L+.008,-1);
 for(const s of [-1,1]){
  const x=s*(W-.037);
  m.beam([x,waist,nose],[x,h2,topFront],.049,.123,paint);
  m.box([x,(waist+h2)*.5,(nose+topFront)/2-.115],[.041,h2-waist,.347],glass);
  m.box([x,(waist+h2)*.5,back],[.117,h2-waist,.12],paint);
  m.box([s*(W-.198),.8,L-.003],[.313,.132,.071],cream);
  m.box([s*(W-.122),.816,-L+.046],[.217,.28,.102],red);
  m.box([s*(W-.122),.733,-L-.01],[.203,.072,.025],cream);
  m.pipe([x,waist+.582,nose-.381],[x+s*.235,waist+.477,nose-.47],.021,rubber);
  m.box([x+s*.221,waist+.391,nose-.501],[.146,.27,.085],rubber);
  m.box([x+s*.221,waist+.391,nose-.549],[.12,.226,.015],sky);
  for(const z of [a,b])m.box([x,.534,z-r-.066],[.065,.557,.082],rubber);
 }
 if(bus){
  for(let i=0;i<8;i++){
   const u=-L+.814*i+.232;
   for(const s of [-1,1]){
    m.box([s*(W-.041),1.748,u],[.037,1.28,.081],frame);
    m.box([s*(W-.061),2.117,u+.312],[.028,.044,.55],0x658187)
   }
  }
  for(const d of [-2.277,2.7]){
   m.box([-W,.977,d],[.058,1.45,.799],frame);
   for(const s of [-1,1])m.box([-W-.017,1.339,d+.181*s],[.044,1.93,.321],glass);
  }
  m.box([0,h+.067,-.52],[1.58,.136,2.378],chrome);
  for(const side of [-1,1])m.box([W*side,1.053,0],[.026,.142,l-.19],0xeba431);
  m.box([0,2.345,L-.046],[1.33,.274,.059],rubber);
  for(let j=0;j<14;j++)m.box([-.52+.077*j,2.342,L-.012],[.051,j%4===2?.102:.062,.029],amber);
 }else{
  const top=truck?3.076:h;
  const len=back+L-.174;
  m.box([0,(top+.89)/2,-L+len/2+.069],[w-.022,top-.89,len],panel);
  for(const s of [-1,1]){
   m.box([s*W,1.16,-L+len/2+.071],[.025,.123,len],truck?0xca781e:frame);
   if(truck)for(let i=0;i<18;i++)m.box([s*W,2.158,-L+.181+i*len/18],[.038,1.488,.047],0xb3b4ac);
   else{
    m.box([s*W,1.816,-L+len/2+.069],[.041,.337,len*.61],0x286353);
    m.box([s*(W+.018),1.821,-L+len/2+.075],[.022,.066,len*.51],cream)
   }
   m.box([s*W*.444,1.54,-L+.011],[.041,1.158,.04],chrome)
  }
  if(!truck){
   m.box([0,1.112,L-.421],[w-.118,.145,.602],paint);
   m.box([0,2.23,-.05],[w-.115,.123,l-.886],panel)
  }
 }
 return {m}
}
function tractor(){
 const m=new Model();
 m.box([0,.69,0],[1.138,.558,2.535],frame);
 m.box([0,.683,1.481],[1.35,.422,.491],rubber);
 m.box([0,1.219,.758],[1.212,.773,1.494],0x826324);
 m.box([0,1.356,.779],[1.23,.644,1.468],0xcb4326);
 m.box([0,1.303,1.52],[.96,.603,.043],frame);
 for(let j=0;j<6;j++)m.box([0,1.124+.076*j,1.553],[.776,.022,.027],chrome);
 m.box([0,1.839,-.595],[1.361,1.435,1.245],glass);
 m.box([0,2.583,-.588],[1.731,.128,1.661],cream);
 m.pipe([.46,1.55,.423],[.46,2.674,.423],.059,frame);
 m.pipe([.46,2.674,.423],[.46,2.761,.58],.054,frame);
 for(const s of [-1,1]){
  for(const z of [-1.274,.051])m.box([s*.708,1.787,z],[.074,1.579,.082],frame);
  m.box([s*.837,1.421,-.94],[.376,.116,1.364],0xc7472c);
  m.drum([s*.403,1.443,1.571],.092,.061,cream,dz,9);
  m.box([s*.644,.651,.143],[.363,.062,.449],frame);
 }
 for(const [z,r] of [[-.933,.641],[1.059,.408]]){
  wheels(m,z,1.667,r);
  for(const s of [-1,1]){
   m.drum([s*(.76+.365*r),r,z],r*.496,.065,0xefc34f,dx,12);
   for(let j=0;j<16;j++){
    const a=PI*j/8;
    m.box([s*.759,r+r*cos(a),z+r*sin(a)],[.591*r,.057,r*.236],rubber,[a,s*.22,0])
   }
  }
 }
 m.drum([-.531,2.718,-1.128],.094,.152,amber);
 return {m}
}
function twoWheels(type,paint){
 const m=new Model(),bike=type==='bici';
 const r=bike?.326:.236,L=bike?.561:.636;
 for(const s of [-1,1]){
  if(bike){
   for(let j=0;j<14;j++){
    const p=i=>[0,r+r*cos(i*PI/7),s*L+r*sin(i*PI/7)];
    m.pipe(p(j),p(j+1),.022,rubber,5);
    m.pipe([0,r,s*L],p(j),.005,chrome,3)
   }
   m.pipe([0,r,s*L],[0,r+.064,s*.043],.019,paint)
  }else pneumatico(m,0,s*L,r,.115)
 }
 if(bike){
  for(const s of [-1,1]){
   m.pipe([0,.314,-.555],[s*.063,.83,-.176],.017,paint);
   m.pipe([s*.051,.391,.007],[s*.049,.88,.422],.021,paint)
  }
  m.pipe([0,.306,0],[0,.971,-.147],.023,frame);
  m.pipe([0,.778,-.152],[0,.852,.437],.026,paint);
  m.pipe([0,r,L],[0,1.062,.384],.027,chrome);
  m.oval([0,.947,-.156],[.233,.079,.278],rubber);
 }else{
  m.box([0,.333,-.041],[.374,.119,1.112],frame);
  m.oval([0,.533,-.437],[.512,.473,.883],paint);
  m.oval([0,.751,-.323],[.468,.16,.841],rubber);
  m.oval([0,.711,.451],[.503,.852,.301],paint,[-.19,0,0]);
  m.drum([0,.972,.59],.109,.071,cream,dz);
  m.box([0,.663,-.826],[.184,.083,.058],red);
  for(const s of [-1,1]){
   m.pipe([s*.138,1.032,.431],[s*.261,1.222,.44],.011,chrome);
   m.oval([s*.247,1.246,.446],[.141,.072,.061],frame)
  }
 }
 m.pipe([-.278,1.041,.382],[.278,1.041,.382],.021,frame);
 // Conducente generico con casco e mani sul manubrio.
 const y=bike?.961:.823,coat=bike?0x9e963f:0x425869;
 m.oval([0,y+.283,-.028],[.46,.686,.331],coat,[bike?.54:.21,0,0],10);
 m.oval([0,y+.663,.059],[.273,.294,.271],0xbc8464);
 m.oval([0,y+.728,.023],[.342,.257,.377],bike?white:rubber);
 m.oval([0,y+.678,.143],[.29,.116,.116],glass);
 for(const s of [-1,1]){
  m.pipe([s*.165,y+.416,.04],[s*.239,y+.178,.148],.089,coat,7,.064);
  m.pipe([s*.239,y+.178,.148],[s*.237,1.048,.392],.064,coat,7,.04);
  m.oval([s*.228,1.046,.382],[.094,.094,.103],0x302c27);
  if(!bike){
   m.pipe([s*.129,y,-.14],[s*.127,.651,.205],.098,shadow);
   m.pipe([s*.127,.651,.205],[s*.149,.414,.059],.076,shadow);
   m.oval([s*.149,.397,.131],[.123,.09,.222],rubber)
  }
 }
 return {m,bike}
}
export function vehicle(type,index=1){
 const paint=paints[index%paints.length];
 if(type==='ape')return {m:motocarro(paint)};
 if(type==='bici'||type==='motorino')return twoWheels(type,paint);
 if(type==='trattore')return tractor();
 if(['furgone','camion','bus'].includes(type))return commercial(type,type==='bus'?0xb96827:paint);
 return car(type,paint)
}
export function bicyclePedals(parent){
 const legs=[];
 const unit=new Model().drum([0,0,0],.068,1,0x324053,null,7,.079).geo();
 for(const side of [-1,1]){
  const upper=new T.Mesh(unit,steel),lower=new T.Mesh(unit,steel),foot=new Model().oval([0,0,.059],[.128,.109,.239],rubber).mesh(parent);
  parent.add(upper,lower);legs.push({side,upper,lower,foot})
 }
 const a=V(),b=V(),k=V(),axis=V(0,1,0),vec=V();
 function bone(mesh,i,j){
  vec.subVectors(j,i);mesh.scale.y=vec.length();mesh.quaternion.setFromUnitVectors(axis,vec.normalize());
  mesh.position.lerpVectors(i,j,.5)
 }
 return (t)=>{
  for(const {side,upper,lower,foot}of legs){
   a.set(.129*side,.924,-.142);
   b.set(.12*side,.383+.181*sin(t)*side,.143*cos(t)*side);
   const u=b.y-a.y,v=b.z-a.z,d=Math.sqrt(u*u+v*v);
   const cross=Math.sqrt(Math.max(0,.422**2-d*d*.25));
   k.lerpVectors(a,b,.5);k.y+=v*cross/d;k.z-=u*cross/d;
   bone(upper,a,k);bone(lower,k,b);foot.position.copy(b)
  }
 }
}
