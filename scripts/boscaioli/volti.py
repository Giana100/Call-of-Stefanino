"""Scultura parametrica di guance, orbite, cartilagini e profilo. Niente fotografie applicate al viso."""
from maglia import *

class Volto:
 def __init__(self,g):
  self.g=g; self.c=c=g.c
  self.x=.108*c.width*(.95 if c.donna else 1)*{'italo':1.05,'lorenzo':.969,'leonardo':.96,'tiziano':1.042,'npc3':1.03,'elena':1.05,'npc4':.94}.get(c.id,1)
  self.y=(.143 if not c.donna else .14)*{'niccolo':1.043,'lorenzo':1.04,'npc2':1.05,'andrea':1.046,'francesco':.962,'elena':.966,'atleta':1.046,'pietro':.975}.get(c.id,1)
  self.z=.118 if not c.donna else .115
  self.asse=1.655
  self.orig=.014
  self.iris=.411*c.eyes**.26 + (.019*sin(c.index*2.45))
  self.naso=c.nose
  self.donna=c.donna
  self.j=c.jaw
  self.hair=c.hair; self.skin=c.skin
 def sezione(self,y):
  w=curve([(-1,.105),(-.965,.304),(-.9,.463),(-.78,.625),(-.61,.747),(-.4,.843),(-.16,.927),(.04,.92),(.28,.952),(.46,.939),(.66,.836),(.8,.685),(.9,.49),(.97,.286),(1,.035)],y)
  w*=1+(self.j-1)*(1-smooth(-.72,-.08,y))
  h=curve([(-1,.103),(-.95,.283),(-.85,.477),(-.62,.701),(-.43,.812),(-.21,.894),(0,.94),(.3,.975),(.49,.937),(.66,.843),(.8,.656),(.93,.416),(.987,.179),(1,.03)],y)
  z=curve([(-1,.536),(-.96,.398),(-.88,.27),(-.7,.121),(-.43,.019),(-.18,-.045),(.18,-.062),(.5,-.09),(1,-.11)],y)
  return w,h,z
 def bosse(self,x,y):
  u=abs(x)
  def k(p,q,w,h):return exp(-((u-p)/w)**2-((y-q)/h)**2)
  t=k(self.iris,.021,.242,.147)
  niez=self.naso*(.158*k(0,-.145,.162,.346)+.187*k(0,-.247,.172,.153)+.083*k(.142,-.276,.083,.079))
  bocca=.051*k(0,-.524,.376,.173)+.063*k(0,-.815,.31,.156)-.031*k(0,-.693,.255,.056)
  malare=.061*k(.49,-.227,.346,.184)+.044*k(.368,.207,.288,.081)
  return niez+bocca+malare-.103*t-.019*k(.072,-.327,.06,.041)-.025*k(.338,-.515,.089,.113)
 def p(self,x,y,t=0):
  return V((x*self.x,self.asse+y*self.y,self.orig+t*self.z))
 def pos(self,x,y,d=0):
  w,h,z=self.sezione(y)
  u=clamp(x/w,-1,1)
  return self.p(x,y,z+h*sqrt(1-u*u)+self.bosse(x,y)+d)
 def sfera(self,a,y,d=0):
  w,h,z=self.sezione(y)
  ca=cos(a);sa=sin(a);x=sa*w
  return self.p(x+sa*d,y,z+h*ca+clamp(ca*3)*self.bosse(x,y)+ca*d)
 def forma(self):
  g=self.g;c=g.c
  skin=self.skin;ur=self.iris
  g.lega('Testa')
  def sample(u,v):
   a=tau*u
   y=-cos(pi*(v*.945+.027))
   p=self.sfera(a,y)
   f=clamp(cos(a)*5)
   x=abs(p.x/self.x)
   co=scala(skin,.97+.044*cos(a)+.039*y)
   def macchia(cx,cy,w,h):
    return f*exp(-((x-cx)/w)**2-((y-cy)/h)**2)
   blush=macchia(.497,-.264,.31,.174)+.62*macchia(0,-.304,.166,.11)
   co=sfuma(co,'b0534c',(.26 if c.donna else .17)*blush)
   co=sfuma(co,'723b32',.34*macchia(ur,.046,.295,.182)+.44*macchia(0,-.36,.19,.051)+.31*macchia(.016,-.675,.338,.062))
   if c.beard:
    bottom=-.44-.22*exp(-(x/.41)**2)+.05*x
    mixb=clamp(smooth(bottom+.11,bottom-.05,y)*.96+.92*smooth(.68,.89,x)*smooth(.29,-.24,y)+.63*macchia(.14,-.472,.19,.095))
    co=sfuma(co,c.hair,c.beard*.78*mixb)
   co=scala(co,1+g.rng.uniform(-.018,.018))
   return p,co
  g.griglia(g.q(64,32,16),g.q(46,22,12),sample,True)
  g.ell(self.p(0,-.982,.495),(.023,.005,.019),scala(skin,.74),g.q(10,7,4))
  for s in (-1,1):
   ear=self.p(s*.91,-.126,-.12)
   g.ell(ear,(.023,.039,.017),skin,g.q(11,7,5),e=(0,0,-s*.21))
   if g.lod<2:
    g.ell(ear+V((s*.006,0,.011)),(.012,.024,.007),sfuma(skin,'9a4031',.52),g.q(9,6,4))
    g.tube([ear+V((s*(.004+.01*sin(j*.78)),.024*cos(j*.78),.018)) for j in range(6)],.0029,skin,g.q(5,4,3))
    if self.donna or c.id=='niccolo':g.ell(ear+V((0,-.031,.015)),(.006,.006,.005),'ebc287',8)
   self.occhio(s)
   if g.lod<2:
    g.ell(self.pos(s*.104,-.333,.003),(.0054,.0017,.0036),'774331',g.q(8,6,4),e=(-.31,.25*s,0))
    if c.id in ['atleta','anna','elena','matteo','stefano'] and not g.lod:
     for t in (0,.036):
      g.tube([self.pos(s*(.56+j*.035),-.084+t-j*.013,.011) for j in range(6)],.00052,scala(skin,.74),4)
  self.bocca()
  if c.beard>.3:self.barba()
  self.capelli()
  if c.glasses:self.occhiali()
 def occhio(self,s):
  c=self.c;g=self.g
  ux=self.iris; y=.034+(.008 if c.id in ['andrea','camilla','francesco','npc3'] else 0)
  w=.202*c.eyes;h=(.081 if self.donna else .069)*c.eyes
  if c.smile>.7:h*=.827
  if c.id in ['andrea','niccolo','matteo','atleta','stefano']:h*=.896
  if c.id=='francesco' and s>0:h*=.735
  bianco='f5ebdb'
  def iride(t,k,pad=.0):
   a=max(0,1-t*t)**.77
   ty=y+.007*t+a*k*h*(1 if k>0 else .76)
   return self.pos(s*(ux+w*t),ty,.013+.058*a*(1-.56*k*k)+pad)
  if g.lod<2:
   def oc(u,v):
    t=2*u-1;k=v*2-1
    return iride(t,k),scala(bianco,.78+.21*cos(t*1.9)-.08*k)
   g.griglia(g.q(14,9,4),g.q(6,3,2),oc,False,s<0)
   # Iride e pupilla seguono la curvatura della cornea.
   def circolo(r,col,delta):
    def q(u,v):
     t=(u*2-1)*r; k=(v*2-1)*sqrt(max(.00001,r*r-t*t))
     return iride(t-.047,k*2.18+.052,delta),scala(col,1-k*.2)
    g.griglia(10 if not g.lod else 6,5 if not g.lod else 3,q,False,s<0)
   circolo(.383,'281f1c',.007);circolo(.34,c.eye,.013);circolo(.198,'171519',.019)
   g.ell(iride(-.17*s,.26,.027),(.00183,.00177,.0015),'fffeeb',6,4)
   for top in (True,False):
    n=g.q(13,8,5)
    col=sfuma(c.skin,'772e21',.27 if top else .14)
    g.tube([iride(t,1.06 if top else -1.06,.002) for t in [-1+2*j/(n-1) for j in range(n)]],
     [.0009+(.00185 if top else .00121)*sin(j*pi/(n-1)) for j in range(n)],col,g.q(7,5,3))
    if top:
     g.tube([iride(-1+2*j/(n-1),.86,.013) for j in range(n)],[.00047+(.00143 if self.donna else .00081)*sin(j*pi/(n-1)) for j in range(n)],'44241d',5)
     if not g.lod:g.tube([self.pos(s*(ux+w*t),y+.143-.055*t*t+.012*t,.008) for t in [i/4 for i in range(-4,5)]],.00072,scala(c.skin,.72),4)
  else:g.ell(self.pos(ux*s,y,.04),(.012,.008,.007),'332326',6,3)
  n=g.q(13,8,4);points=[];radius=[]
  for i in range(n):
   t=i/(n-1);x=.193+.514*t
   b=y+.148+.036*sin(t*pi)-.009*t
   if c.id in ['francesco','matteo','andrea','niccolo','npc1','stefano']:b+=.034*t-.014+.018*s*t
   if self.donna:b+=.036
   points.append(self.pos(x*s,b,.018))
   radius.append((.001+.0051*(1-t**3)+.0014*sin(pi*t))*(.74 if self.donna else 1))
  base=sfuma(c.hair,'34211d',.45)
  g.tube(points,radius,base,g.q(8,5,4),flat=.75,axe=(0,1,0))
  if not g.lod:
   for i in range(n-2):
    g.linea(points[i]+V((0,-.003,.003)),points[i+1]+V((0,.003,.003)),.00087,scala(base,1+g.rng.uniform(-.18,.24)),4)
 def labbro(self,t):
  return -.532+.106*self.c.smile*abs(t)**1.78+.006*sin(t*4.7)+(.015 if self.c.id=='francesco' else 0)*t
 def bocca(self):
  g=self.g;c=self.c
  w=.296+.081*c.smile+.025*sin(c.index*2.73)
  largo=c.smile>.76;lab=sfuma(c.skin,'9e3132',.64 if self.donna else .43)
  def f(t,d=0,k=.018):return self.pos(w*t,self.labbro(t)+d,k)
  denti=.075 if largo else .137 if c.id=='npc2' else .032 if c.smile>.46 else 0
  n=g.q(21,11,6)
  T=[j/(n-1)*2-1 for j in range(n)]
  if g.lod<2:
   for up in [True,False]:
    def col(u,v):
     t=u*2-1;p=max(0,1-t*t)**.75
     y=v*(.056+.009*cos(12*t)-.018*exp(-t*t*45)) if up else -v*(.065 if c.donna else .052)
     return f(t,(y+(.5 if up else -.5)*denti)*p,.014+.044*p*sin(v*pi*.79+.61)),scala(lab,(.81 if up else 1.06)+.12*sin(v*3))
    g.griglia(n,4 if not g.lod else 2,col,False,not up)
   if denti:
    def sourire(u,v):
     t=u*2-1;p=1-t*t
     return f(t,(v-.5)*denti*p,.035*p+.026),scala('f9dfbc' if c.smile>.46 else '4a231d',.45+.46*(1-abs(t)**1.6)-.1*v)
    g.griglia(n,2,sourire)
  g.tube([f(t,denti*(1-t*t)*.48,.027+.032*(1-t*t)) for t in T],[.00066+.00083*(1-t*t) for t in T],'602e29',g.q(6,4,3))
  if not g.lod:
   for s in (-1,1):
    g.tube([f(s*(.98+.03*i),-.01*i,.023) for i in range(5)],[.0018,.0013,.001,.0008,.0001],scala(c.skin,.65),4)


 def barba(self):
  g=self.g;c=self.c;co=sfuma(c.hair,c.skin,(.113 if c.id=='niccolo' else .684)*(1-c.beard))
  folta=c.beard>.74
  n=g.q(12,7,4)
  for s in (-1,1):
   T=[i/(n-1) for i in range(n)]
   ps=[self.pos(s*(.007+.371*t),-.426-.092*t**2-.014*cos(t*4),.022+.022*sin(t*pi)) for t in T]
   r=[(.0015+.0032*sin(pi*t)**.63+.00148*(1-t))*(.75+c.beard*.63) for t in T]
   g.tube(ps,r,co,g.q(8,6,4),flat=.72,axe=(0,1,0),ombre=.33)
   if g.lod==0:
    for k in range(1,n):
     p=ps[k]+V((0,.0018,r[k]*.53))
     g.linea(p,p+V((s*.004,-r[k]*1.3,.0002)),.00116,scala(co,g.rng.uniform(.83,1.32)),4)
  if c.id=='niccolo':return
  depth=.167 if folta else .031*c.beard
  def campione(u,v):
   a=(u-.5)*3.22
   fine=-.998+.222*abs(a)**1.53
   cima=-.738+.294*smooth(.26,.98,abs(a))+.433*smooth(1.07,1.51,abs(a))+.016*sin(a*19)
   y=mix(fine,cima,v)
   p=self.sfera(a,y,.015+depth*(1-v**1.6))
   p.y-=self.y*(depth*1.57*(1-v)**1.3*max(0,cos(a))+.038*(1-v)*cos(a)**2)
   if v<.28:p.z-=.029*(1-v/.28)**2
   return p,scala(co,.93+.076*sin(a*37)+.055*cos(a*15)+.05*v)
  g.griglia(g.q(38,21,10),g.q(9,5,3),campione)
  if folta:
   g.ell(self.p(0,-.918,.406),(.071,.049,.061),co,g.q(19,9,5))
   if not g.lod:
    for k in range(23):
     a=(k-11)*.092
     p=self.sfera(a,-.84,.09);q=self.p(.562*sin(a),-1.233+abs(a)*.159,.59+.175*cos(a))
     g.tube([p,(p+q)*.5+V((0,0,.011)),q],[.008,.013,.001],scala(co,g.rng.uniform(.82,1.2)),6)
  if g.lod<2:
   for i in range(g.q(72,21,0)):
    u=g.rng.uniform(.019,.981);v=g.rng.uniform(.12,1)
    p,_=campione(u,v);q,_=campione(u+.008,max(0,v-.25))
    g.tube([p,q,q+V((0,-.013 if folta else -.004,.002))],[.0012,.0037 if folta else .00119,.0001],scala(co,g.rng.uniform(.76,1.35)),4)
 def capelli(self):
  c=self.c;g=self.g;tag=c.cut;forte=tag in ['riccio','ondina','alto','cresta']
  lang=self.donna or tag in ['casco','ciuffo']
  corto=tag in ['raso','corto','berretto','brizzolato']
  quiff=tag=='cresta';mosso=tag in ['mosso','ramato','riccia','nero']
  def riga(a):
   v=clamp(cos(a))
   piega=.04*cos(4*a+.06)+.029*sin(8*a+.5)+.015*cos(13*a)
   d=.52 if not lang else .43
   if tag=='brizzolato':d=.794
   if tag in ['frangia','casco','riccia']:d=.37
   if tag=='frangia':d=.456
   if tag=='ondina':d=.467
   if tag=='berretto':d=.292
   return mix(-.634 if not lang else -.868,-.044 if not lang else -.31,smooth(-1,-.172,cos(a)))+(.044 if not lang else .31)*smooth(.027,.35,v)+d*smooth(.018,.68,v)+piega
  pad=.023 if corto else .092 if lang or forte else .055
  def cp(a,b):
   y=1-(1-riga(a))*b**1.6
   p=self.sfera(a,y,pad*min(1,2.55*b)*(.55+.47*(1-b**7)))
   p.y+=self.y*pad*(1-b**2.31)*(.96 if not quiff else 1.47)
   return p
  def coupe(u,v):
   a=tau*u;t=1-v
   p=cp(a,t)
   if t==0:p.x=0;p.z=self.orig-.11*self.z
   return p,scala(c.hair,.87+.18*v+.067*cos(12*a+t)+.074*sin(19*a-t*1.33))
  g.griglia(g.q(43,22,12),g.q(14,7,4),coupe,True)
  if tag=='berretto':self.visiera();return
  if tag=='raso' or g.lod>1 and not lang:return
  def ciocca(A,B,C,D,w,riga=False):
   n=g.q(9,6,4);ps=arco(A,B,C,D,n)
   r=[(.19+.89*sin(pi*(.071+.929*i/(n-1)))**.7)*w for i in range(n)]
   r[-1]=.00054
   co=scala(c.hair,g.rng.uniform(.86,1.27))
   g.tube(ps,r,co,g.q(7,5,4),flat=.81,noise=.06,ombre=.34)
   if riga and not g.lod:
    d=V((.6,.1,.64))
    pp=[p+d*a for p,a in zip(ps,r)]
    g.tube(pp,[max(.0002,t*.145) for t in r],sfuma(co,'dbb587',.138),4)
  # Ciocche e ondulazioni sulla nuca, separazione delle masse lunghe.
  if lang:
   k=g.q(27,17,11) if self.donna else g.q(16,9,6)
   for i in range(k):
    a=.978+(tau-1.956)*i/(k-1)
    s=1 if a<pi else -1
    p=cp(a,.42)
    d={'mosso':-2.36,'ramato':-1.45,'riccia':-1.33,'nero':-2.05,'caschetto':-1.14,'casco':-.41}.get(tag,-.168)
    y=d+g.rng.uniform(-.22,.18);ox=.209 if mosso else .108
    t=self.p(sin(a)*(1.06+ox),.18,.04+(1.25+ox)*cos(a))
    b=self.p(sin(a)*(1.06+ox),-.71,-.11+1.21*cos(a))
    if i<3 or i>k-4:b.z+=.025
    if not self.donna:
     t=self.p(sin(a)*1.006,.16,1.081*cos(a))
     b=self.p(sin(a)*1.055,-.061,1.138*cos(a))
     y+=(.136 if tag!='casco' else -.014)*sin(a)**2
    fin=self.p(sin(a)*(.845+ox),y,-.172+1.07*cos(a))
    if abs(y)>1.47:
     fin.z+=.133 if i<3 or i>k-4 else -.039
     if abs(sin(a))>.87:fin.x+=.019*s
    w=g.rng.uniform(.017,.028) if self.donna else .014
    if mosso:
     t.x-=.038*s;b.x+=.042*s
     if i%2:fin.x+=.043*s
    ciocca(p,t,b,fin,w,True)
   if mosso and not g.lod:
    for s in (-1,1):
     for i in range(5):
      a=s*(.878+.207*i)
      cut=self.p(s*(1.12+.042*i),-.61,.31-.252*i)
      w=.012 if tag!='riccia' else .008
      ciocca(cp(a,.54),self.p(1.26*s,.56,.58),self.p(.76*s,-.23,.69-.15*i),cut,w,True)
      ciocca(cut,self.p(1.4*s,-.91,.13-.23*i),self.p(1.14*s,-1.44,.92-.35*i),self.p((1.04+.085*i)*s,-1.68+g.rng.random()*.34,.93-.293*i),w*.94,True)
  if g.lod==2:return
  count=g.q(24 if forte or lang else 13,11 if forte or lang else 6,0)
  for i in range(count):
   a=mix(-1.33,1.33,i/(count-1))+g.rng.uniform(-.074,.074)
   b=cp(a,.78);q=cp(a,.99)
   cpt=clamp(cos(a)*1.23)
   delta=.21 if tag in ['ciuffo','casco','frangia','ondina'] else .076
   if tag=='brizzolato':delta=.012
   if quiff or tag=='alto':
    h=(.556 if quiff else .205)*cpt
    p=cp(a,.92)
    x=V((.018,-.001,.017))
    ciocca(p,q+x,q+V((.002,h*.107,.019)),b+V((.028,h*.121+g.rng.uniform(-.008,.003),-.038)),.0147*(1 if quiff else .85),i%3==0)
   elif tag=='riccio' or tag=='riccia':
    for t in range(2 if not g.lod else 1):
     p=cp(a+g.rng.uniform(-.14,.14),.97-t*g.rng.uniform(.24,.47))+V((0,g.rng.uniform(-.012,.003),0))
     ciocca(p-V((.013,0,.009)),p+V((0,g.rng.uniform(.018,.044),.021)),p+V((.037,.024,.023)),p+V((.022,-.011,.008)),g.rng.uniform(.015,.019),True)
   elif lang and self.donna:
    side=1 if a>-0.33 else -1
    start=cp((a-.33)*.52,.79)
    fin=cp(a+side*.255,1)+V((0,-.061*cpt if abs(a)>.71 else -.004,.011))
    ciocca(start,b+V((0,.047,.024)),q+V((.034*side,.027,.016)),fin,.022,i%3==0)
   else:
    s=-1 if tag in ['ciuffo','casco','ondina'] else 1
    h=.023 if not corto else .009
    start=cp(a+.27*s,.41)
    z=delta*cpt*g.rng.uniform(.74,1.41)
    fin=cp(a-.17*s,1)+V((-.011*s,-.104*z,.004+z*.035))
    ciocca(start,b+V((0,h,h)),q+V((.011*s,h,h)),fin,.0113 if corto else .017,i%3==0)


 def visiera(self):
  g=self.g;c=self.c
  tinta='263945'
  g.haz([(1.69,.117,.133,.003),(1.706,.119,.136,.003),(1.76,.113,.131,0),(1.803,.076,.098,-.01),(1.819,.029,.038,-.013)],tinta)
  def f(u,v):
   t=u*2-1
   p=(.107*t*(1-.128*v**3),1.712-.021*t*t-.006*v,.072+.136*v-.059*v*t**4)
   return p,scala(tinta,1+.09*v)
  g.griglia(g.q(17,9,5),g.q(6,3,2),f)
  n=g.q(13,7,4)
  g.tube([f(i/(n-1),1)[0] for i in range(n)],.004,'6c776d',5)
  if g.lod==0:
   for i in range(7):
    a=i*tau/7
    g.tube([(x*sin(a),y,z*cos(a)+h) for x,y,z,h in [(.12,1.703,.138,.003),(.115,1.76,.133,0),(.079,1.805,.101,-.01),(.021,1.82,.027,-.013)]],.00103,'556266',4)
   g.ell((0,1.82,-.016),(.01,.005,.01),tinta,7)
   g.scatola((0,1.745,.137),(.074,.044,.006),'bd7642',(-.17,0,0))
   for s in (-1,1):
    g.linea((s*.021,1.733,.144),(s*-.002,1.76,.141),.003,tinta,6)
 def occhiali(self):
  g=self.g;c=self.c
  t=c.glasses
  dark='211f26' if t==1 else '301e1e'
  n=g.q(24,14,9);r=.00345 if t==1 else .00287 if t==2 else .00543
  h=[0,.138,.199,.208][t];w=[0,.325,.329,.378][t]
  d=.436 if t!=3 else .461
  for s in [-1,1]:
   def piano(x,y):
    return self.p(x*s,y,1.017-.292*(x-.173)**2-.043*y)
   def cor(a):
    def k(t):return (-1 if t<0 else 1)*abs(t)**(.51 if c.glasses==1 else .87)
    dx=k(sin(a));dy=k(cos(a))
    return piano(d+w*dx*(1+.102*dy),.026+h*dy+.016*dx)
   ring=[cor(tau*i/n) for i in range(n+1)]
   g.tube(ring,[r*(1+.32*cos(i*tau/n)) for i in range(n+1)],dark,g.q(7,5,4))
   if t==3:
    row=[g.v(cor(i*tau/n),'6c5048' if cos(i*tau/n)<-.4 else '292229') for i in range(n)]
    g.chiudi(row,piano(d,.02)+V((0,0,.003)),'38272e',s<0)
   p=cor(pi*.39);q=self.p(.991*s,.117,-.17)
   g.tube([p,p+V((s*.016,0,-.009)),self.p(s*.973,.097,.33),q,q+V((0,-.019,-.015))],[r,r*1.65,r*1.26,r,r*.76],dark,g.q(6,5,4))
   if g.lod==0:
    g.ell(p+V((.005*s,.001,.003)),(.003,.002,.002),'c6a380',6)
  g.tube([cor(1.62*pi),self.p(0,.105,1.052),V((-cor(1.62*pi).x,*cor(1.62*pi)[1:]))],r*.94,dark,g.q(7,5,4))

