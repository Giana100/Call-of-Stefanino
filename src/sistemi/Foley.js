// Timbri sintetizzati localmente. Gli inviluppi di meccanica, aria e risonanza
// condividono panner, riverbero e compressore dell'audio principale.
const {sin,exp,PI,max,min,random}=Math;
const food=[
 [142,.31,.56],[762,.19,.14],[559,.16,.53],[97,.43,.78],[60,.71,.8],
 [540,.14,.91],[176,.36,.64],[209,.136,.25],[419,.23,.21],[115,.36,.74],
 [245,.22,.26],[323,.34,.32],[628,.42,.42],[128,.29,.56],[184,.22,.41],
 [281,.092,.11],[472,.17,.75],[948,.37,.26],[119,.37,.29],[321,.85,.14]
];
const palette={
 snap:[685,.088,.6],crit:[1034,.14,.26],shatter:[1183,.31,.5],boom:[67,.81,.61],
 impulse:[91,.56,.67],horn:[313,3.33,.05],blast:[49,2.17,.73],tone:[802,.18,.012],
 jet:[145,.34,.91],dodge:[421,.22,.7],shield:[96,.19,.18],stepiron:[353,.23,.32],
 hinge:[456,.54,.32],motor:[94,.62,.34],tractor:[59,.68,.4],motorino:[134,.52,.33],
 helicopter:[74,.86,.52],plane:[126,1.16,.73],flock:[834,.55,.13],drip:[815,.34,.09],
 dog:[243,.77,.43],alarm:[651,2.5,.08],switch:[351,.12,.65],glass:[1874,.55,.44],
 creak:[216,.62,.54],hum:[73,.45,.14],splash:[240,.64,.92],rat:[1674,.21,.08],
 howl:[228,1.23,.34],cloud:[68,.78,.86],leap:[157,.41,.48],echo:[598,.92,.05],
 sprint:[146,.46,.26],wake:[159,.61,.57],static:[1143,.23,.98],flap:[203,.22,.81],
};
export function synthEffect(ctx,key){
 const [freq,len,noise]=palette[key]||food[+key]||palette.tone;
 const rate=ctx.sampleRate;
 const buffer=ctx.createBuffer(1,Math.ceil(rate*len),rate),data=buffer.getChannelData(0);
 let phase=0,low=0,high=0;
 const steady=['motor','tractor','motorino','helicopter','plane','hum'].includes(key);
 for(let i=0;i<data.length;i++){
  const t=i/rate,u=t/len;
  const h=random()*2-1;
  low+=.12*(h-low);high+=.66*(h-high);
  let tone=.58+1.61*exp(-7*u),envelope=exp(-3.1*u),color=0;
  if(steady){
   tone=1+.043*sin(37*t)+.011*sin(214*t);
   envelope=.44+.15*sin(t*(key==='helicopter'?76:152));
  }else if(key==='alarm'||key==='horn'){
   tone=key==='alarm'?(sin(t*19)>0?1:1.45):1+.33*sin(8.6*t-1.1)+u*.44;
   envelope=(.64+.16*sin(t*17))*min(1,t*12)
  }else if(key==='dog'||key==='flock'){
   const v=(u*2.51)%1;
   envelope=v>.69?0:sin(v*4.55)**2;tone=1+.32*sin(v*6.29)
  }else if(key==='tone')tone=1;
  else if(key==='howl'||key==='echo'||key==='creak'){tone=.76+.5*sin(t*4.6)+.047*sin(t*72);envelope=sin(PI*u)**.67}
  else if(key==='drip'||key==='dodge')tone=.65+u*.93;
  phase+=2*PI*freq*tone/rate;
  color=sin(phase)+.4*sin(2.01*phase+sin(u*14))+.25*sin(phase*3.07);
  if(steady)color=Math.tanh(1.91*color)+.36*sin(phase*.5);
  if(key==='blast'||key==='boom')color+=.42*sin(phase*.5)+1.25*low;
  const mix=(1-noise)*color+noise*(freq<320?low*3.5:high*1.54);
  data[i]=Math.tanh(mix*1.21)*envelope*min(1,t*600,(len-t)*50)*.71;
 }
 return buffer
}
export class Foley{
 constructor(c){
  this.c=c;this.cache=new Map();this.lastHit=-1;this.hapticAt=0;
 }
 play(key,position,intensity=.7,rate=1,reference=5,delay=0){
  const {audio}=this.c;
  if(!audio.context)return;
  if(!this.cache.has(key))this.cache.set(key,synthEffect(audio.context,key));
  return audio.play('foley',{buffer:this.cache.get(key),position,intensity,rate,reference,delay})
 }
 chord(start=1,notes=[1,1.25,1.5],level=.48){
  for(const [i,r]of notes.entries())this.play('tone',null,level,r*start,1,.069*i)
 }
 feedback(value,time=65){
  const now=performance.now();
  if(!this.c.opt.haptic||now<this.hapticAt)return;
  this.hapticAt=now+64;
  try{
   for(const pad of navigator.getGamepads?.()||[]){
    const v=pad?.vibrationActuator;
    if(v?.playEffect){
     v.playEffect('dual-rumble',{duration:time,strongMagnitude:value*.7,weakMagnitude:value}).catch(()=>{});break
    }
   }
  }catch{}
 }
 emit(k,d){
  const c=this.c;
  switch(k){
   case 'fireFood':
    this.play(d.tool.index,null,.87,.96+.09*random());
    this.feedback(min(.78,.126+4*d.tool.force));break;
   case 'impact':
    if(c.run.time-this.lastHit>.033||d.critical||d.detached){
     this.lastHit=c.run.time;
     this.play(d.detached?'shatter':d.critical?'crit':'snap',null,.55,d.killed?.83:1.03);
    }
    break;
   case 'shield':case 'dodge':case 'impulse':this.play(k);this.feedback(.68);break;
   case 'xp':if(d.sound)this.play('tone',null,.35,.78+min(.74,c.run.combo*.045));break;
   case 'bounce':this.play('stepiron',d.pos,.66,1.84);break;
   case 'blast':this.play('boom',d.pos,.92,.91+random()*.19,10);this.feedback(.66);break;
   case 'mortadella':this.play('blast',null,1);this.feedback(1,340);break;
   case 'siren':c.sound.stopNotes();this.play('horn',null,1);break;
   case 'revive':case 'synergy':case 'challenge':this.chord(.71,[1,1.26,1.5,2,2.5],.65);break;
   case 'upgrade':this.chord(.82);break;
   case 'purchase':this.chord(({valeri:432,jimmy:585,edicola:737})[d.shop]/802);break;
   case 'dash':case 'slide':this.play('jet',null,.81,k==='dash'?1.43:.71);break;
   case 'fall':case 'damage':this.feedback(.82,129);break;
   case 'radio':case 'announce':
    if(c.sound.warning||c.combat.catastrophe>0)break;
    if(k==='radio')this.play('static',d.pos,.38);
    if(c.opt.voice)c.sound.say('radio',d.line,d.pos);
    break;
   case 'echo':case 'howl':case 'leap':case 'sprint':case 'cloud':case 'wake':
    this.play(k,d,.84,min(1.52,max(.63,(d.hz||130)/130)),9);break;
   case 'bell':c.audio.play('bell',{position:d,reference:37});break;
  }
 }
}
