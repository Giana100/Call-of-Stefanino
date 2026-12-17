import * as T from 'three';
import {Model,lit,group,place,V}from './Scena.js';
import {fixtures}from './Serramenti.js';
import {signboard}from './Botteghe.js';
import {local,placeNear}from './InteractionManager.js';
const {PI,cos,sin,max,min}=Math;
const ink=0x222e30,bronze=0xc9944e,cream=0xe4d6b3,oak=0x85563a,iron=0x4c5654;
const around=[0,0,PI/2],down=[PI/2,0,0];
const palettes=[
 [0x456e6b,0xcac29e,'OFFICINA'],[0x8b5035,0xe9ce9d,'CONSORZIO'],[0x455363,0xd1c5aa,'DISPENSA'],[0xb58d59,0xffe2b5,'CANTINA']
];
function wallLight(){
 // Illuminazione per vertice limitata alla rimessa. Non aggiunge luci alla scena generale.
 const mat=new T.MeshLambertMaterial({vertexColors:true});
 const level={value:0};
 mat.onBeforeCompile=shader=>{
  shader.uniforms.relayLamp=level;
  shader.vertexShader='varying float atticLight;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 fromLight=position-vec3(.05,2.47,0.);
    atticLight=smoothstep(-1.76,-1.17,-abs(position.z))*smoothstep(-2.49,-2.15,-abs(position.x))*min(1.0,3.25/(.4+dot(fromLight,fromLight)));
  `);
  shader.fragmentShader='uniform float relayLamp; varying float atticLight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*vec3(1.,.75,.44)*atticLight*relayLamp;
   #include <opaque_fragment>`)
 };
 return {mat,level}
}
function pump(build){
 build.box([0,.226,0],[.9,.502,.535],0xa64227);
 build.box([0,.541,.028],[.844,.137,.531],0xcc6326);
 build.box([0,.415,.277],[.596,.27,.073],ink);
 for(let k=0;k<4;k++){
  build.drum([-.176+k*.118,.411,.328],.043,.047,k<2?cream:0x8a3c29,down,10);
  build.box([-.37,.233+k*.042,.271],[.065,.02,.03],iron)
 }
 build.drum([0,.61,.031],.086,.094,ink);
 for(const u of [-.5,.5]){
  build.pipe([u,.064,-.31],[u,.064,.31],.033,ink);
  build.pipe([u,.666,-.31],[u,.666,.31],.028,ink);
  build.pipe([u,.34,0],[u,.39,.336],.122,iron,14);
  for(const v of [-.312,.312])build.pipe([u,.027,v],[u,.68,v],.029,ink)
 }
 for(const v of [-.309,.309])build.pipe([-.5,.064,v],[.5,.064,v],.033,ink)
 return build
}
export function workShed(c,b,i){
 const {node,x,z,n,m,y}=b;
 const [paint,stucco,title]=palettes[i%4];
 const {box,point,hinge}=fixtures(c,b);
 const model=new Model(),light=wallLight();
 const wall=(u,v,w,d,h,base=0,color=stucco)=>{
  model.box([u,base+h*.5,v],[w,h,d],color);
  return box(u,v,w,d,h,base)
 };
 // L'architrave è separata dalle ante. Passaggio ancora libero con il serramento alzato.
 model.box([0,-.146,0],[4.98,.292,3.38],0x92907f);
 box(0,0,4.96,3.38,.22,-.22,{step:true,pad:0,solid:false,hit:true});
 model.box([0,2.788,0],[5.28,.17,3.94],iron);
 c.engine.roofs.deck(x,z,y+2.897,n,m,5.28,3.94);
 box(0,0,5.28,3.94,.172,2.7);
 for(let j=0;j<22;j++){
  const u=-2.535+.241*j;
  model.box([u,2.89,0],[.048,.048,3.89],j%2?iron:0x6f7773)
 }
 model.box([0,2.821,1.957],[5.29,.158,.082],paint);
 model.pipe([-2.62,2.772,-1.931],[2.62,2.772,-1.931],.058,iron);
 model.pipe([-2.415,2.771,-1.931],[-2.415,2.26,-1.696],.052,iron);
 model.pipe([-2.415,2.277,-1.696],[-2.415,.011,-1.696],.052,iron);
 for(const s of [-1,1]){
  wall(2.393*s,0,.158,3.252,2.708);
  wall(1.628*s,-1.577,1.51,.145,2.708);
  model.box([2.476*s,.25,0],[.032,.5,3.31],paint);
  model.box([1.657*s,.25,-1.657],[1.585,.5,.031],paint);
  for(let j=0;j<12;j++)model.box([2.48*s,1.57,-1.548+j*.281],[.04,2.148,.03],paint);
  for(const v of [-1.598,1.598]){
   model.box([2.432*s,1.364,v],[.191,2.733,.209],paint);
   model.box([2.432*s,.081,v],[.213,.187,.228],iron)
  }
  model.box([s*1.977,2.558,1.726],[.682,.139,.153],0xa89166)
 }
 wall(0,1.587,4.79,.161,.356,2.349,paint);
 wall(-2.236,1.587,.247,.161,2.36);
 wall(-.431,1.587,.989,.163,2.36);
 wall(2.233,1.587,.275,.168,2.36);
 wall(-1.522,1.587,1.201,.16,.19,2.174);
 for(const u of [-2.136,-.9,.046,2.112])model.box([u,1.17,1.665],[.082,2.346,.145],paint);
 wall(0,-1.576,1.759,.141,.84);
 wall(0,-1.576,1.759,.141,.344,2.36);
 model.box([0,.865,-1.59],[1.97,.06,.338],0xb4ac9b);
 const door=b.door=hinge('door',-1.517,1.588,1.184,2.175);
 const shutter=b.shutter=hinge('shutter',1.078,1.586,2.017,2.33);
 b.window=hinge('window',0,-1.58,1.74,1.46,.899);
 for(const side of [-1,1]){
  wall(3.851,side*1.092,.14,.14,1.776,0,ink);
  model.drum([3.851,1.83,side*1.092],.105,.105,bronze)
 }
 wall(3.851,0,.073,2.16,1.384,0,paint);
 wall(3.171,-1.105,1.429,.081,1.381,0,paint);
 for(let j=0;j<11;j++)model.box([3.892,.709,j*.203-1],[.027,1.358,.066],iron);
 b.gate=hinge('gate',3.139,1.093,1.29,1.552);
 model.box([3.15,-.157,0],[1.498,.313,2.31],0x999181);
 box(3.16,0,1.48,2.31,.21,-.21,{step:true,pad:0,solid:false,hit:true});
 model.box([.03,2.655,.12],[1.25,.108,.265],iron);
 model.box([-.392,1.282,1.695],[.213,.294,.125],iron);
 model.box([-1.121,1.177,-1.49],[.244,.376,.058],ink);
 model.pipe([-1.12,1.15,-1.49],[-1.674,.19,-1.25],.022,ink);
 const g=pump(new Model()).mesh(node);
 g.position.set(-1.648,.021,-1.083);
 place(node,signboard(title+'   /   0'+(i+1),'#ffe5ad','#243436',2.641,.31),.06,2.516,1.676);
 // Tavolo e scaffale solidi. I ripiani trattengono le scorte.
 model.box([1.876,.847,-.936],[.639,.095,1.245],oak);
 for(const u of [1.628,2.131])for(const v of [-1.39,-.426])model.box([u,.435,v],[.062,.868,.061],ink);
 box(1.879,-.936,.633,1.213,.896,0,{climb:true});
 for(let j=0;j<5;j++){
  model.drum([1.94,1.003,-1.331+j*.191],.075,.231,j%2?paint:0xb2452f);
  model.drum([1.94,1.059,-1.331+j*.191],.076,.065,cream)
 }
 model.mesh(node,light.mat,true);
 const bulb=new Model().box([0,2.574,.12],[1.196,.071,.21],0xffedc0).mesh(node,lit);
 const lever=new Model().box([0,0,0],[.112,.136,.059],0xffe9c1).mesh(node);lever.position.set(-.397,1.269,1.774);
 const lamp=new Model().oval([0,0,0],[.039,.039,.038],0x92ff79).mesh(node,lit);
 lamp.position.set(-1.53,.521,-.781);
 const usePoint=placeNear(b,-.397,1.721,1.24);
 const sw=box(-.397,1.766,.2,.143,.29,1.11,{
  kind:'switch',solid:false,aim:.11,reach:1.49,priority:-.18,
  label:()=>b.on?'Spegni la luce':'Accendi la luce',
  use(s){
   c.interactions.animate(s,'lever',usePoint,()=>{
    b.on=!b.on;c.foley.play('switch',sw,.68);
    if(b.on&&!powered())c.emit('subtitle',{line:'Manca corrente. Avvia il generatore.'})
   },.33)
  }
 });
 const powered=()=>b.motor||!c.events?.blackout;
 const engine=b.pump=box(-1.648,-1.083,1.029,.654,.711,0,{
  kind:'generator',aim:.47,priority:-.05,reach:1.94,
  label:()=>b.motor?'Ferma il generatore':'Avvia il generatore',
  use(s){
   c.interactions.animate(s,'lever',placeNear(b,-1.741,-.747,.458),()=>{
    b.motor=!b.motor;c.foley.play('hinge',engine,.8,.55);
    if(b.motor){
     b.on=true;c.run.discover('Generatore 0'+(i+1));c.game.zombies.director.signal(engine,36,'motore',5);
     c.emit('subtitle',{line:'Generatore in moto. La luce richiama anche gli infetti.'})
    }
   },.78)
  },
  reset(){b.sound=0;b.on=true;b.motor=false;b.stock=true},
  update(dt,s){
   if(!b.node.visible)return;
   if(b.motor){
    if((b.sound-=dt)<=0){
     b.sound=.61;c.foley.play('tractor',engine,.38,.986,4);
     if(c.run.night)c.game.zombies.director.signal(engine,19,'motore',1.5)
    }
   }
   if(b.stock&&b.gate.open){
    b.stock=false;c.loot.prize(placeNear(b,3.13,-.38),1)
   }
   lever.rotation.x=b.on?.38:-.33;lamp.visible=b.motor;
   g.position.y=.015+(b.motor?.009*sin(c.run.time*118):0);
   bulb.visible=b.on&&powered();
   light.level.value=bulb.visible?1.54+.04*sin(c.run.time*51):0;
  }
 });
 engine.reset()
}
