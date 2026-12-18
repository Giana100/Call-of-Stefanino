// Finiture di prodotto, nel riferimento del gruppo mobile corrispondente.
// Nessun elemento decorativo richiede un draw separato.
import {M,TAU,CREMA,ACCIAIO,ROSSO,ORO,LEGNO} from './Impasto.js';
import {seme,alea,mescola,bollino,bullone,nastro,adesivo,avvolgi,tessera,sigillo,strumento,chicchi} from './Filiera.js';
const {cos,sin,PI,sqrt,abs,hypot,min,max}=Math;
const sx=[0,-PI/2,0],dx=[0,PI/2,0],su=[-PI/2,0,0],giu=[PI/2,0,0],avanti=[0,PI,0];
const bronzo=0xad7c42, grafite=0x343637, noce=0x6b3b21;
function vite(g,x,y,z,r=3){bullone(g,[x,y,z],r,x<0?sx:dx)}
function morsetto(g,p,w,larg,asse='z'){
 g.cilindro(p,w,larg,grafite,M.inox,asse,22,1.4);
 if(g.mid)for(const d of [-1,1]){
   const q=[...p];q['xyz'.indexOf(asse)]+=d*(larg*.5-1.5);
   g.anello(q,w,.97,ORO,M.ottone,asse,23,5);
 }
}
export const serie={
 meganavi(g){
  bollino(g,[58,-61,-77],dx,87,'metallo');
  // Passacavo della campana e ferri navali sulle due testate del rotore.
  g.corda([[-43,-27,-133],[-60,-4,-141],[-39,7,-161],[-21,-15,-149]],4.1,bronzo,M.ottone,8);
  for(const s of [-1,1])for(const z of [-147,-22]){
    g.scatola([s*47,-13,z],[19,16,21],grafite,M.inox,4);
    bullone(g,[s*47,-4.93,z],4.75,su,ORO);
  }
  g.gruppo(2,()=>{
   for(const z of [-451,-276]){
     g.anello([0,-60,z],60.7,2.64,bronzo,M.ottone,'z',42,7);
     if(g.mid)for(let i=0;i<6;i++){
       const a=TAU*(i+.5)/6;
       bullone(g,[cos(a)*43.5,-60+sin(a)*43.5,z],4,z===-451?[]:avanti);
     }
   }
  });
 },
 popcorn(g){
  g.anello([0,63,-87],87.22,3.03,0xca9c69,M.carta,'y',45,7);
  // I due cartigli seguono la conicità del bicchiere.
  for(const s of [-1,1])avvolgi(g,s<0?'marca':'ingredienti',[0,-28,-87],y=>78.71+y*.1318,81,83,s*PI/2);
  g.scatola([0,-55,-176],[47,35,41],bronzo,M.ottone,6);
  g.gruppo(1,()=>{
    const rd=alea(13719);
    for(let i=0;i<(g.hi?47:g.mid?21:6);i++){
      const a=i*2.4,r=sqrt(rd())*66,x=r*cos(a),z=-86+r*sin(a),y=69+(75-r)*.45;
      g.locale([x,y,z],[.35,a,.12],()=>{
        seme(g,'cece',[0,0,0],[11,11.35,9.9],0xffe6b1,M.mollica,[],2,i);
        if(g.mid){
          seme(g,'briciola',[0,8,-2],[4.1,3.32,4.5],i%3?0xb35b16:0x87451a,M.crosta,[0,a,.24],3);
          for(const s of [-1,1])seme(g,'cece',[s*6,6,2],[4.91,5.96,7.26],0xffedc9,M.mollica,[s,.32,a],3,i);
        }
      });
    }
  });
 },
 rigatoni(g){
  // Profilo a quattro lobi che abbraccia il mazzo di rigatoni.
  const profil=a=>30.5*(abs(cos(a))+abs(sin(a)))+35.9;
  nastro(g,[0,-31,-96],77,116,{raggio:profil,filo:0x7a4622});
  g.gruppo(1,()=>{
    for(const s of [-1,1])for(const y of [-61,1]){
     g.tubo([32*s,y,11.9],29.91,20.1,4.8,0xd28b3b,M.pasta,'z',32);
     if(g.mid)g.tubo([32*s,y,-433],25.71,19.68,11,0xc17d34,M.pasta,'z',34);
    }
  });
  for(const z of [-374,-349])g.arco(t=>{
     const a=t*TAU,r=profil(a);return [cos(a)*r,sin(a)*r-31,z];
  },2.43,CREMA,M.tessuto,60,7);
  g.scatola([0,-88,-160],[67,15,22],bronzo,M.ottone,3);
 },
 proloco(g){
   // Cartellino del catering cucito sul lembo ricadente.
   bollino(g,[0,-88,37.5],[],57,'carta',17);
   for(const s of [-1,1]){
    g.corda([[s*125,-75,-265],[s*128,-75,-120],[s*124,-75,27]],2.1,0xdeae76,M.tessuto,8);
    for(const z of [-230,-32]){
     g.scatola([s*85,-100,z],[23,15,22],grafite,M.inox,4);
     bullone(g,[s*85,-108,z],5.1,giu);
    }
   }
   if(g.mid)for(let j=-6;j<=6;j++)g.cilindro([j*18,-75,36.5],.97,7,0xede1ad,M.tessuto,'x',6);
 },
 nonci(g){
  // Cerniera con ghiera satinata, vela dei due cardini e riscontro in feltro.
  bollino(g,[-35,-67,-100],sx,52,'metallo',25);
  for(const s of [-1,1]){
    g.tubo([s*44,-33,0],16,8,4,bronzo,M.ottone,'x',25);
    g.cilindro([s*44,-33,0],7.96,6,grafite,M.inox,'x',20,1.1);
    vite(g,s*47,-33,0,4.76);
    if(g.mid)for(let j=0;j<13;j++){
      const a=j*TAU/13;
      g.cilindro([s*45.14,-33+15.9*cos(a),15.9*sin(a)],1.42,2,0x694423,M.inox,'x',6);
    }
  }
  g.scatola([0,-79,-178],[53,12,41],grafite,M.gomma,5);
  g.gruppo(1,()=>adesivo(g,'logo',[31,-34.93,-83],32,6.41,[-PI/2,0,.052]));
 },
 tortello(g){
  bollino(g,[-75,-60,-123],sx,68,'carta',32);
  for(const s of [-1,1]){
    g.scatola([s*56,-54,-166],[7,32,375],0xd99952,M.carta,3.31);
    for(const z of [-307,-184,-51])g.arco(t=>[s*(54+3*t),-43+2.51*cos(PI*t),z+49*t],1.44,CREMA,M.carta,13,5);
    g.scatola([s*42,-66,-167],[34,5,391],0xe2bb89,M.carta,1.71);
  }
  if(g.hi)chicchi(g,[0,-68.25,-106],[70,0,6],16,'briciola',0xf3d598,M.farina,1.67);
 },
 fune(g){
  // Un fermo per cavo. I tre traversi centrali sono condivisi dalle due fiancate.
  bollino(g,[74,-57,-8],dx,66,'metallo',38);
  for(const s of [-1,1]){
    morsetto(g,[33*s,-56,-348],18.73,17);
    g.cilindro([s*36,-34,-297],8,16,bronzo,M.ottone,'x',21,2);
    g.tubo([33*s,-56,-100],19.1,16,9,0x5a3e29,M.pelle,'z',26);
    if(g.mid)g.arco(t=>{
      const a=TAU*6*t;
      return [s*(29+36*t),-57+48.14*cos(a),-8+48.14*sin(a)];
    },1.85,0xedc994,M.tessuto,125,5);
  }
 },
 cavatappi(g){
  nastro(g,[0,-50,-51],45.55,62,{filo:0x613527,ang:-.246});
  morsetto(g,[0,-50,-254],48.8,15.41);
  for(const s of [-1,1]){
    g.gruppo(1,()=>{
      g.cilindro([s*76,-42,-134],10.1,4,0x62544a,M.inox,'x',28,1.12);
      vite(g,78*s,-42,-134,6);
    });
  }
  if(g.mid)g.gruppo(2,()=>chicchi(g,[0,-6,-412],[20,0,52],15,'briciola',0xb97838,M.sughero,2.56));
 },
 teseo(g){
  bollino(g,[29.34,-56,-73],dx,85,'metallo');
  for(const s of [-1,1]){
   g.corda([[s*24,-35,-152],[s*40,-39,-154],[s*40,-68,-154],[s*29,-76,-150]],4.23,0xb4844f,M.tessuto,8);
   g.cilindro([s*39,-57,-153],7.9,33,0xe4ddc7,M.gomma,'y',17,3.23);
   for(let j=0;j<3;j++){
     g.scatola([s*31.5,-36.5-14*j,-222],[2.8,12.63,98],j===1?0xab693b:noce,M.legno,1.23);
   }
   for(const z of [-263,-181])vite(g,s*33,-51,z,3.27);
  }
 },

  comune(g){
    bollino(g,[51,-79,-33],dx,74,'metallo');
    // Leva di timbratura con fulcro, riscontro e coda dentellata.
    g.scatola([0,3,-27],[51,10,42],grafite,M.inox,3);
    g.cilindro([0,11,-33],9,59,bronzo,M.ottone,'x',20,1);
    for(const s of [-1,1])vite(g,s*29.5,11,-33,5);
    g.corda([[0,11,-33],[0,32,-8],[0,33,9]],6,ACCIAIO,M.inox,9);
    g.cilindro([0,33,12],8.4,54,noce,M.legno,'x',19,2);
    g.scatola([34,2,-44],[7,9,61],grafite,M.gomma,2);
    g.scatola([34,15,-44],[1.15,24,49],CREMA,M.carta,.51);
    adesivo(g,'logo',[33.29,18,-44],45,11,sx);
    if(g.hi)for(let j=0;j<8;j++)g.cilindro([34,26,-66+6*j],.89,1.52,0x805b38,M.carta,'x',6);
  },
  pastina(g){
   nastro(g,[0,-71,-213],50.39,68,{ang:.17});
   // Guide del dosatore e scala del brodo. I fermi rossi chiudono la forcella.
   g.locale([0,-30,-83],[0,-.41,-.03],()=>{
    for(const s of [-1,1]){
      g.corda([[s*59,-104,-31],[s*57,-78,-39],[s*35,-57,-44],[s*13,-52,-55]],7.61,ACCIAIO,M.inox,10);
      for(const z of [-29,29])vite(g,66*s,-129,z,4);
      if(g.mid)for(let i=0;i<8;i++)g.scatola([s*66,-119+i*5.2,9],[1.47,1.22,i%3?10:18],CREMA,M.ceramica,.25);
    }
   });
   g.scatola([0,-24,-240],[47,8,189],bronzo,M.ottone,3.32);
   g.gruppo(1,()=>{
     g.locale([0,-30,-83],[0,-.41,-.03],()=>g.locale([0,0,0],[0,.41,.03],()=>{
       for(let s=0;s<5;s++){
        const a=PI/10+TAU*s/5;
        g.arco(t=>[(74+2.4*sin(PI*t))*cos(a),(74+2.4*sin(PI*t))*sin(a),-44+88*t],1.61,0xd77e15,M.pasta,9,6);
       }
       if(g.mid)for(const j of [-1,1])g.arco(t=>{
         const a=TAU*t,r=75*(.81+.21*sin(5*a));
         return [r*cos(a),r*sin(a),j*39];
       },1.84,0xe5991b,M.pasta,62,6);
     }));
   });
  },
  spuma(g){
    g.gruppo(1,()=>{
      nastro(g,[0,-48,-77],66.58,86,{ang:-.1,filo:0xae672d,base:0xd7ba78});
      g.tubo([0,-48,43.7],68,62,10,0xa37032,M.ottone,'z',48);
      if(g.mid){
       // Doppia parete trasparente sul mantello della spuma e bolla di vetro.
       g.gruppo(6,()=>{
         g.parts[6].trasparente=true;
         g.parts[6].padre=1;
         g.tubo([0,-48,-54],68.73,67.4,198,0xe8bc74,M.cristallo,'z',58);
       });
      }
    });
    for(const z of [-220,-75]){
      g.cilindro([-54,-52,z],13,z===-220?57:22,bronzo,M.ottone,'x',21,2);
      vite(g,z===-220?-82.5:-65,-52,z,6.18);
    }
    g.gruppo(2,()=>{
       g.tubo([0,-48,-320],23,18.3,13,0x9c2621,M.rosso,'z',20);
       g.tubo([0,-31,-382],16.4,11.3,11,0xc2bca3,M.inox,'z',23);
    });
  },
  dado(g){
   nastro(g,[0,-44,-207],24.7,47,{ang:.28,base:0x916646,filo:0xd3a04b});
   // Ghiera dentata e microsfere di pirite, senza toccare le 20 facce numerate.
   g.tubo([0,-44,-178],28.36,23.62,9.76,bronzo,M.ottone,'z',36);
   if(g.mid)for(let i=0;i<24;i++){
     const a=TAU*i/24;
     g.cilindro([cos(a)*28.5,-44+sin(a)*28.5,-178],1.27,8,0x684524,M.inox,'z',6);
   }
   g.scatola([0,-57,-127],[55,13,21],bronzo,M.ottone,4);
   for(const s of [-1,1])vite(g,s*27.52,-57,-127,4.24);
  },
  mimetico(g){
   nastro(g,[0,-67,-193],32.6,62,{raggio:(a,z)=>(31.69+.0239*z)*(1+.023*sin(8*a+(z-193)*.018))+.39,filo:0x445525});
   // Nodi del bambù, ritegno della lingua e squame minute sulla schiena.
   g.tubo([0,-67,-354],27,13,8.36,0x715924,M.ottone,'z',27);
   g.gruppo(1,()=>{
    if(!g.mid)return;
    g.locale([0,-29,-66],[.02,-2.3,0],()=>{
      for(let j=0;j<5;j++){
        const z=-46+j*10.55, h=41.38-.0122*(z+24)**2;
        seme(g,'briciola',[0,h,z],[3.25,4.91,4.3],j%2?0x94ac32:0x689733,M.foglia,[.33,.07,.05],2);
      }
    });
   });
  },
};
