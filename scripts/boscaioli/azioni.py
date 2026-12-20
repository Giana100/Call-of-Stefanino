"""Azioni in spazio locale. Canali XYZ in gradi e scarto del bacino in metri.
Ogni curva è trasferita sullo scheletro di ciascun personaggio, anche per la versione web.
"""
from maglia import *
from corpo import sx

DURATE={'attesa':3.2,'passo':1.03,'corsa':.624,'salto':.72,'scala':1.16,'aiuto':1.6,
 'saluto':1.6,'congedo':1.95,'colpo':.66,'dono':1.31,'sorso':4.32,'seduto':3.12,
 'guardia':2.43,'paura':1.61,'infetto':.92,'caduta':1.1,'morso':.77,'fiuto':2.05,
 'risata':1.27,'ritratto':3.93}
CANE=['attesa','passo','corsa','salto','scala','aiuto','saluto','congedo','colpo','dono','seduto','guardia','paura','infetto','caduta','morso','fiuto','ritratto']
def quad(a,u,c):
 d={};w=tau*u;sn=sin(w);cs=cos(w)
 def add(k,x=0,y=0,z=0):d[k]=(x,y,z)
 S=a in ['corsa','salto','scala','colpo','infetto','morso']
 if a in ['corsa','passo','infetto','scala']:
  add('Bacino',6*sn if S else 1.5*sn,3*sn)
  d['dy']=.022*sin(w*2) if S else -.008*(1+sn*sn)
  add('Petto',-7*sn if S else 2*cs,4*cs)
  for s in [-1,1]:
   t=sx(s)
   for j in range(2):
    x,y,z=['Braccio','Gomito','Mano'] if j==0 else ['Coscia','Polpaccio','Piede']
    k=s*sn*(1 if j else -1);l=s*cs*(1 if j else -1)
    add(x+t,(37 if S else 24)*k,0,-s*3)
    add(y+t,(42 if S else 19)*max(0,-l)*(1 if j==0 else -1))
    add(z+t,-31*k+32*max(0,-l))
 elif a in ['saluto','dono','salto','congedo']:
  r=sin(pi*u)**2
  add('Bacino',-21*r)
  d['dy']=.124*r if a!='salto' else 0
  add('Braccio.R',-49*r-29*sn*r,0,-14*r)
  add('Braccio.L',-39*r,0,14*r)
  add('Gomito.L',54*r)
  add('Gomito.R',45*r)
  add('Testa',13*r,36*sn,13*cs)
 elif a in ['morso','colpo']:
  r=sin(pi*u)**4
  add('Bacino',-14*r)
  add('Collo',24*r,-16*cs)
  add('Testa',-12*r)
  add('Muso',31*(1-r))
  d['dy']=.047*r
 elif a in ['seduto','caduta','paura']:
  r=1 if a!='caduta' else smooth(0,.88,u)
  add('Bacino',-34*r,0,75*r if a=='caduta' else 0)
  add('Petto',5*r)
  d['dy']=-.205*r
  add('Collo',1+9*sn)
  for s in [-1,1]:
   t=sx(s);add('Coscia'+t,-48*r);add('Polpaccio'+t,71*r);add('Piede'+t,-57*r)
   add('Braccio'+t,29*r)
 elif a in ['fiuto','guardia','aiuto']:
  add('Bacino',5)
  add('Collo',36+5*sn,21*sn)
  add('Testa',21+4*sin(w*3))
  d['dy']=-.045
  for s in [-1,1]:
   t=sx(s);add('Braccio'+t,-15);add('Gomito'+t,31)
 else:
  d['dy']=.004*sn
  add('Petto',2*cs)
  add('Collo',5*sn,9*sn)
  add('Testa',-3*sn-4,7*cs,10*sn)
 if a!='caduta':
  add('Coda',-19 if not S else -31,28*sin(w*(2 if S else 3)))
  add('Punta',6*sn,23*cos(w*(2 if S else 3)))
  if 'Muso' not in d:add('Muso',5+sin(w*4)*4)
 return d

def corpo(a,u,c):
 d={};w=tau*u;sn=sin(w);cs=cos(w)
 def add(k,x=0,y=0,z=0):d[k]=(x,y,z)
 def br(s,x,z,y=0,ex=0,ez=0,ey=0):
  t=sx(s)
  add('Braccio'+t,x,y,z*s)
  add('Gomito'+t,ex,ey,ez*s)
 def ga(s,x,r,q=0,z=0,y=0):
  t=sx(s)
  add('Coscia'+t,x,y,z*s)
  add('Polpaccio'+t,r)
  add('Piede'+t,q)
 def wave(s,v):
  br(s,-36,56+41*v,0,-31,72+14*sin(3*w)*v,-6*s)
  add('Mano'+sx(s),12*sn,0,s*14*cos(w*3)*v)
 d['dy']=-.011+.004*sn
 add('Dorso',1.4*sn+2,3*cs,-1)
 add('Petto',-2-1.14*sn,4.2*cs)
 add('Collo',2+1.7*sn)
 add('Testa',-2*sn-1,7*sn,1-2*cs)
 ga(-1,1,7,-6,3,-5);ga(1,-7,7,1,1,7)
 br(-1,3,-4-sn,4,-14,-4)
 br(1,-4,-3+sn,-12,-32,-5)
 if a in ['passo','corsa','scala','infetto']:
  V=a in ['corsa','infetto'];scala=a=='scala';inf=a=='infetto'
  swing=35 if V else 25
  d['dy']=(-.116 if scala else -.061 if V else -.049)-(.028 if V else .019)*cos(2*w)
  add('Bacino',0,5*sn,-3*sn)
  add('Dorso',13 if V else 7 if scala else 4,-12*sn,2*cs)
  add('Petto',5 if V else 0,-11*sn)
  add('Collo',6 if inf else -4)
  add('Testa',-8+(6 if inf else 2)*cos(w*2),17*sn,14*sn if inf else 1)
  for s in [-1,1]:
   v=sn*s;t=cs*s
   b=max(0,t);k=max(0,-t)
   upper=-v*swing-(17+23*b if V else 9+11*b)
   knee=(14+73*b) if V else (11+43*b)
   ankle=-(upper+knee)*(.59 if b>.01 else .96)+b*23
   ga(s,upper,knee,ankle,-1)
   br(s,swing*v+(17 if V else 5),.6+2*t,8*s,-64 if V else -24-6*k,-4)
   if inf:br(s,-55+22*v,11*sn,-14*s,-26-5*v,5)
   if scala:
    ga(s,-44-27*v,69+21*v,-25)
    br(s,-98+42*v,8,0,-44,-7)
  if inf:add('Muso',12+8*sn)
 elif a=='salto':
  h=sin(pi*u)
  add('Dorso',12*h,11*h)
  add('Testa',-19*h)
  ga(-1,16*h,54*h,-17*h);ga(1,-63*h,47*h,9*h)
  br(1,14*h,49*h,0,-7);br(-1,-71*h,32*h,0,-34)
 elif a in ['seduto','guardia','aiuto','paura']:
  sed=a=='seduto';b=a=='aiuto'
  d['dy']=(-.452 if sed else -.417 if b else -.296)+.01*cs
  ga(1,-87 if sed or b else -67,92 if sed else 79 if b else 96,-15,4,12)
  ga(-1,-85 if sed else 4 if b else -51,86 if sed else 122 if b else 92,-6 if sed else -31,4,-17)
  add('Dorso',11 if sed else 25+6*sn,7*cs)
  add('Petto',6*sn,-8 if b else 5*sn)
  add('Testa',17 if b else -26,13*sn)
  for s in [-1,1]:
   br(s,-19+7*sn if b else -16,-6,-21*s,-49+9*sn if b else -38,-11)
   if a=='paura':br(s,-51,22,0,-94,-22)
 elif a in ['saluto','congedo','risata']:
  r=sin(pi*clamp(u*1.25))**.6
  add('Testa',8*sn,-23*r,4*cs)
  add('Petto',-6*r,-13*r,4*sn)
  wave(-1,r);br(1,-7,-1,-7,-36,-7)
  if a=='congedo':add('Bacino',1,28*smooth(.41,.93,u))
  if a=='risata':
   br(1,-31,-9,-13,-21,-6)
   br(-1,-28,2,27,-66,-17)
   add('Testa',-8+7*cos(3*w),-5)
  add('Muso',6+5*sin(w*4))
 elif a in ['colpo','morso','dono']:
  down=a=='dono';r=smooth(.0,.29,u)-smooth(.32,.52,u);v=smooth(.274,.57,u)-smooth(.617,.96,u)
  if down:r=sin(u*pi)**1.3;v=r*.29
  add('Petto',-5*r+17*v,33*r-34*v,-8*r+4*v)
  add('Testa',-4*r-5*v,-26*r+16*v)
  br(1,(-63 if down else -92)*r-39*v,21*r,-19*v,-34-42*r+25*v,-7)
  br(-1,-37*r+21*v,26*v,-12,-42)
  add('Mano.L',-24*r+12*v,0,2)
  d['dy']=-.069*v
  ga(-1,-15*v,25*v,-10*v,-1)
  ga(1,-28*v,18*v,12*v,7)
 elif a=='sorso':
  k=smooth(.121,.38,u)-smooth(.702,.91,u)
  br(1,-15-49*k,-8,-21,-38-53*k,-8-3*k)
  add('Testa',-17*k+4*cs,11*k)
  add('Mano.L',8,0,-16*k)
  add('Attrezzo',45+73*k,-7)
 elif a=='caduta':
  r=smooth(.0,.68,u)
  add('Bacino',-79*r,11,16*r)
  ga(1,-39*r,65*r,0,4);ga(-1,-9*r,17*r)
  d['dy']=-.777*r
  br(1,-69*sn,41*r,0,-16);br(-1,21*sn,27*r,0,-36)
  add('Testa',32*r,-24*r)
 elif a=='ritratto':
  add('Petto',0,1+cs*2)
  br(1,-18,0,-13,-34,-11)
  br(-1,14,3,13,-41,-14)
  add('Testa',.3+sn,.12*sin(c.index)*47,4*sin(c.index*4.13))
 return d

def posa(c,a,u):
 if c.id=='cassano':return quad(a,u,c)
 d=corpo(a,u,c)
 if a in ['attesa','ritratto','saluto','sorso','seduto','guardia','corsa','passo','congedo','paura']:
  if c.prop in ['birra','miele','pizza','bottiglia','ruota','radio','pronto']:
   # Compensa la torsione del polso per tenere il contenuto del bicchiere in piano.
   x=sum(d.get(k,(0,0,0))[0] for k in ['Bacino','Dorso','Petto','Braccio.L','Gomito.L','Mano.L'])
   d['Attrezzo']=(-x+(-33 if a=='sorso' else 0),0,2)
  elif c.prop in ['accetta','martello','ombrello','cazzuola'] and a=='ritratto':
   d['Attrezzo']=(-17,0,0)
 return d

