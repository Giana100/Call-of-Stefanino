"""Abiti, stivali, mani e rig. Le misure sono riferite all'altezza di posa di 180,5 cm."""
import math
from maglia import *
from volti import Volto

LEGNO='804421'
CUOIO='553628'
FILO='ba8b5c'
OT='d99e4e'
LATTE='f4e3c1'
COAL='28282a'
JEANS='35445b'
NICKEL='a4aba4'
def sx(s):return '.L' if s>0 else '.R'
def ossa(g):
 c=g.c;f=c.build
 g.osso('Bacino',(0,.933,-.017),'Base')
 g.osso('Dorso',(0,1.052,-.015),'Bacino')
 g.osso('Petto',(0,1.248,-.011),'Dorso')
 g.osso('Collo',(0,1.468,-.012),'Petto')
 g.osso('Testa',(0,1.541,0),'Collo')
 g.osso('Muso',(0,1.596,.016),'Testa')
 for s in (-1,1):
  t=sx(s);x=f*s
  g.osso('Coscia'+t,(s*.094,.903,-.021),'Bacino')
  g.osso('Polpaccio'+t,(s*.122,.487,.022),'Coscia'+t)
  g.osso('Piede'+t,(s*.131,.105,-.016),'Polpaccio'+t)
  g.osso('Braccio'+t,(x*.204,1.382,-.003),'Petto')
  g.osso('Gomito'+t,(x*.31,1.079,-.038),'Braccio'+t)
  g.osso('Mano'+t,(x*.354,.827,.075),'Gomito'+t)
 g.osso('Attrezzo',(f*.361,.772,.101),'Mano.L')
def gambe(g):
 c=g.c;co=c.pants;f=c.build
 slim=.917 if c.donna else 1
 stivali=c.dress in ['mimetica','bosco','pescatore','quadri','giaccone','salopette']
 elegante=c.dress in ['completo','cappotto','estate','attillato']
 col=CUOIO if stivali else '2c2524' if elegante else '323637'
 for s in (-1,1):
  t=sx(s);alto='Coscia'+t;basso='Polpaccio'+t;piede='Piede'+t
  g.lega(alto)
  def px(y):return s*(.129-.037*smooth(.447,.93,y))
  def sp(y):return -.023+.045*exp(-((y-.487)/.21)**2)
  def p(y):return V((px(y),y,sp(y)))
  r=[(.127,.064),(.172,.07),(.218,.064),(.325,.077),(.408,.066),(.46,.072),(.504,.076),(.564,.078),(.711,.095),(.801,.106),(.896,.109),(.962,.089)]
  if g.lod==2:r=r[::2]
  def costura(p,a,k,col):
   w=.027*sin(a*4+k*.89)+.016*cos(7*a-k*.3)
   v=p.x-px(p.y);z=p.z-sp(p.y)
   p.x+=w*v
   p.z+=w*z+(.006 if k in [1,5,6] else .001)*cos(a*5+.1*k)
   return p,scala(col,.947+.053*cos(a*2)+w*1.54+.046*sin(k*2.3))
  rows=[(y,b*(1+.48*(f-1))*slim,b*1.13*slim,sp(y),px(y)) for y,b in r]
  def joint(y):
   if y>.811:return (alto,'Bacino',smooth(.811,.99,y))
   return (alto,basso,1-smooth(.421,.559,y))
  g.haz(rows,co,g.q(14,10,6),[joint(y) for y,b in r],costura)
  if not g.lod:
   for u in range(3):
    q=r[4+u]
    ps=[V((px(q[0])+q[1]*sin(a),q[0]+.012*cos(a*2+u*2),sp(q[0])+q[1]*1.108*cos(a))) for a in [j*.274 for j in range(-5,6)]]
    g.tube(ps,[.004+.005*sin(j*.31) for j in range(11)],scala(co,.942),5,j=joint(q[0]))
   g.tube([p(y)+V((s*b*slim,.0,0)) for y,b in r],.0027,scala(co,.794),4,j=[joint(y) for y,b in r])
   if stivali:
    a=p(.685)+V((.086*s,0,.018))
    g.scatola(a,(.035,.127,.125),scala(co,.933),(.02,0,.09*s))
    g.scatola(a+V((.016*s,.04,0)),(.022,.039,.134),scala(co,1.15),(.01,0,-.014*s))
    g.ell(a+V((.024*s,.025,.02)),(.006,.009,.009),OT,7)
  g.lega(piede)
  sup=.202 if stivali else .145
  if stivali and g.lod<2:
   for y in (.177,.204):
    g.haz([(u,.079,.08,-.014,s*.129) for u in [y,y+.021]],LEGNO,g.q(13,9,6),j=basso)
  # Tomaia, tacco, suola e cuciture
  z=.042
  u=s*.131
  def scarpa(p,a,k,col):
   w=cos(a)
   if k<2:p.x+=.007*sin(a)-s*.009*max(0,w)
   p.x+=s*.101*(p.z-z)
   return p,scala(col,.914+.08*w+.061*(k>1))
  p0=[(.009,.071,.148,z,u),(.041,.074,.153,z,u),(.083,.072,.141,z,u),(.106,.062,.086,.005,u),(sup,.065,.074,-.016,u)]
  if g.lod<2:
   g.haz(p0[:2],'242225' if stivali or elegante else 'cec4ae',g.q(15,10,7),fn=scarpa)
   g.haz(p0[1:],col,g.q(15,10,7),fn=scarpa)
   if not g.lod:
    filo='ada081' if stivali or elegante else LATTE
    for k in range(4):
     y=.093+.009*k;w=.107-.014*k
     g.linea((u-.038,y,w),(u+.038,y+.001,w+.009),.0035,filo,5)
    if stivali:
     g.ell((u+s*.018,.05,.146),(.067,.043,.059),'452f27',12,5)
    else:
     g.scatola((u+.063*s,.064,.04),(.012,.025,.082),c.accent,(-.25,.16*s,0))
  else:g.haz(p0[::2],col,7,fn=scarpa)
 g.lega('Bacino')
 wide=(1.073 if c.donna else .991)*(.6+.4*f)
 g.haz([(.812,.148*wide,.097,-.02),(.884,.193*wide,.139,-.022),(.99,.17*wide,.124,-.018)],co)
def cintura(g):
 c=g.c
 g.lega('Bacino')
 w=.187*(.31+.69*c.build);h=.147*(.47+.53*c.build)
 g.haz([(.945,w,h,-.008),(.991,w*.99,h*.99,-.008)],CUOIO)
 g.scatola((0,.967,h-.003),(.077,.048,.018),OT if c.prop in ['martello','cazzuola','accetta'] else NICKEL)
 if g.lod==0:
  g.scatola((.002,.967,h+.007),(.053,.028,.013),CUOIO)
  g.linea((-.018,.967,h+.016),(.03,.967,h+.016),.004,OT,6)
  for a in (-.84,.84,2.37,-2.37):
   g.scatola((sin(a)*w,.963,h*cos(a)-.008),(.023,.066,.017),c.pants,(0,a,0))
   if c.prop in ['martello','cazzuola','accetta','chiaveinglese','pronto','torcia','metro','campana']:
    t=V((sin(a)*(w+.024),.919,(h+.021)*cos(a)-.008))
    g.scatola(t,(.099,.134,.069),CUOIO,(0,a,0),b=.3)
    g.scatola(t+V((sin(a)*.029,.024,.028*cos(a))),(.105,.044,.025),LEGNO,(0,a,0),b=.25)
    g.ell(t+V((sin(a)*.042,.016,.042*cos(a))),(.009,.009,.009),OT,6)
def braccia(g):
 c=g.c;f=c.build;co=c.shirt
 d=c.dress
 work=d in ['mimetica','pescatore','bosco','quadri','giaccone','salopette']
 corta=d in ['fiori','sport','maglia','estate','mimetica','bosco','collana','pescatore']
 rimbocco=d in ['quadri','salopette','gilet']
 if d in ['gilet','pescatore']:co='e7e2d6'
 pelle=c.skin
 for s in (-1,1):
  t=sx(s);al='Braccio'+t;go='Gomito'+t;ma='Mano'+t
  g.lega(al)
  a,b,h=[g.pivot[k] for k in [al,go,ma]]
  def p(u):
   if u<1:return a+(b-a)*u
   return b+(h-b)*(u-1)
  def j(u):
   if u<.182:return (al,'Petto',1-smooth(-.16,.168,u))
   if u>1.8:return (go,ma,smooth(1.87,2.101,u))
   return (al,go,smooth(.771,1.242,u))
  rayon=(.86 if c.donna else 1)*f**.81
  n=g.q(13,9,6)
  part=[(-.221,.019),(-.15,.063),(.057,.081),(.17,.082),(.35,.079),(.495,.076),(.62,.078),(.807,.067),(.98,.068),(1.087,.064),(1.147,.069),(1.251,.07),(1.52,.061),(1.697,.054),(1.875,.051),(1.913,.054)]
  m=7 if corta else 11 if rimbocco else len(part)
  group=part[:m]
  if g.lod==2:group=group[:1]+group[2:-1:3]+group[-1:]
  U=[u for u,_ in group]
  g.strato=1
  g.tube([p(u) for u in U],[r*rayon for u,r in group],[scala(co,1+.05*sin(u*23)) for u in U],n,j=[j(u) for u in U],flat=1.077,noise=.038)
  if m<len(part):
   U=[u for u,r in part[m-2:]]+[2.024]
   g.strato=0
   g.tube([p(u) for u in U],[rayon*k*.786 for u,k in part[m-2:]]+[.034*rayon],pelle,n,j=[j(u) for u in U],flat=1.096)
  end,r=part[m-1];r*=rayon
  if g.lod<2:
   g.tube([p(end-.116),p(end-.095),p(end+.009)],[r*1.011,r*1.148,r*1.107],sfuma(co,LATTE,.199) if rimbocco else scala(co,.862),n,j=j(end))
   if work or d in ['sport','felpa','giaccone']:
    g.scatola(p(.344)+V((.074*rayon*s,.002,.003)),(.016,.078,.061),scala(c.shirt,.76),(.1,.06,s*.323))
    g.scatola(p(.344)+V((.083*rayon*s,.013,.005)),(.011,.018,.043),c.accent,(0,0,s*.317))
  g.strato=0
  if not g.lod:
   if s==-1:
    g.tube([p(1.816),p(1.919)],.052*rayon,COAL,12,j=go)
    g.ell(p(1.871)+V((-.05*rayon,0,0)),(.014,.029,.029),OT if d=='completo' else NICKEL,12,j=go)
    g.ell(p(1.871)+V((-.059*rayon,0,0)),(.01,.023,.024),'283237',11,j=go)
   if c.id=='pietro':
    pos=p(.318)+V((s*.079*rayon,.005,-.002))
    for i in range(7):
     y=.024-.008*i
     g.scatola(pos+V((s*(.009-y*.317),y,0)),(.007,.008,.057),'962a21' if i%2==0 else 'efdcbd',(0,0,s*.32),0)
    g.scatola(pos+V((s*.01,.014,.012)),(.008,.029,.029),'334573',(0,0,s*.32),0)
  # Palmo, pollice opponibile e presa delle dita.
  g.lega(ma)
  main='82563a' if work and c.id!='pietro' else pelle
  P=h+V((s*.007,-.047,.021))
  g.ell(P,(.035*rayon,.061,.045),main,g.q(10,7,5),e=(-.404,0,s*.048))
  if g.lod==0:
   for i in range(4):
    z=.03-i*.018
    r=V((s*.013,-.043+.018*i*.333,z))
    if s==1:
     ps=[r,r+V((-.026,-.014,.008)),r+V((-.048,.009,.011)),r+V((-.044,.029,.006))]
    else:ps=[r,r+V((.003,-.027,.006)),r+V((.021,-.043,.012)),r+V((.034,-.037,.016))]
    g.tube([P+w for w in ps],[.014,.013,.011,.009],main,7)
   g.tube([P+V((s*x,y,z)) for x,y,z in [(-.009,.029,.026),(-.031,.009,.047),(-.041,-.021,.045),(-.033,-.032,.031)]],[.019,.017,.014,.011],main,7)
  else:g.ell(P+V((-s*.01,-.041,.007)),(.031,.035,.041),main,6,4)


def torso(g):
 c=g.c; f=c.build; d=c.dress
 co=c.shirt; t=c.accent
 capo=d in ['mimetica','quadri','completo','gilet','righe','fiori','cappotto','pescatore','giaccone']
 gonfio=d in ['felpa','maglione','giaccone','pescatore','cappotto']
 g.lega('Collo')
 h=.058 if c.donna else .067
 g.haz([(1.396,.081,.064,-.011),(1.465,h*1.13,.073,-.004),(1.537,h,.069,-.011),(1.602,h*1.05,.079,0)],c.skin,g.q(19,10,7),['Petto',('Petto','Collo',.55),('Collo','Testa',.53),'Testa'])
 g.lega('Petto')
 punto=[(.969,.177,.133,-.014),(1.006,.187,.141,-.01),(1.031,.182,.136,-.008),(1.072,.176,.133,-.009),(1.17,.178,.132,-.012),(1.256,.198,.134,-.01),(1.323,.211,.143,-.011),(1.384,.22,.131,-.011),(1.407,.215,.119,-.02),(1.434,.182,.102,-.018),(1.461,.098,.086,-.014),(1.474,.078,.08,-.01)]
 if gonfio:punto=[(.908,.209,.15,-.013),(.934,.211,.154,-.013)]+punto
 def mesures(y,r,h,z):
  a=smooth(1.13,1.34,y)
  if c.donna:
   r*=1-.144*exp(-((y-1.153)/.134)**2)+.077*(1-a)
   h*=1-.135*exp(-((y-1.141)/.132)**2)+.103*exp(-((y-1.327)/.075)**2)
   z+=.013*exp(-((y-1.321)/.076)**2)
  return y,(r+(.013 if gonfio else 0))*f,(h+(.014 if gonfio else 0))*(.18+.82*f),z
 rows=[mesures(*q) for q in punto]
 def junta(y):
  if y<=1.161:return ('Bacino','Dorso',smooth(.987,1.138,y))
  return ('Dorso','Petto',smooth(1.184,1.324,y))
 def fr(y,a=0,pad=.005):
  wr=curve([(u,w) for u,w,h,z in rows],y)
  hr=curve([(u,h) for u,w,h,z in rows],y)
  zr=curve([(u,z) for u,w,h,z in rows],y)
  return V(((wr+pad)*sin(a),y,(hr+pad)*cos(a)+zr))
 def punto(x,y,pad=.005):
  wr=curve([(u,w) for u,w,h,z in rows],y)
  return fr(y,math.asin(clamp(x/(wr+pad),-.999,.999)),pad)
 def volume(p,a,k,col):
  piega=.0055*cos(k*2.1+sin(a*7)+.26*k)*clamp(1.38-p.y,0,.4)*2+.0017*sin(a*13+k*.37)
  p.x+=piega*sin(a)
  p.z+=piega*cos(a)
  v=.966+.065*cos(a*2)+piega*11.3
  if d=='mimetica':col=sfuma(col,'3a4630' if cos(k*1.6+a*7)>.048 else 'cfb88a',(.5+.41*cos(a*11.9+k)))
  if d=='attillato':v*=.87+.105*cos(a*16)
  return p,scala(col,v)
 rr=rows if g.lod<2 else rows[:-1:2]+rows[-1:]
 g.strato=1
 g.haz(rr,co,g.q(30,15,9),[junta(y) for y,*_ in rr],volume)
 g.strato=0
 if g.lod==2:return
 def cinta(x0,y0,x1,y1,wd,col,pad=.012,n=10):
  def f(u,v):
   y=mix(y0,y1,v)
   return punto(mix(x0,x1,v)+(u-.5)*wd,y,pad+.003*sin(pi*u)),scala(col,.932+.081*sin(pi*u)),junta(y)
  g.griglia(3,n,f,False,y1<y0)
 def raya(y,wi,col):
  g.griglia(g.q(28,15,9),1,lambda u,v:(fr(y+v*wi,tau*u,.006),col,junta(y)),True)
 def linea(x1,y1,x2,y2,w,col,pad=.014):
  u=[i/7 for i in range(8)]
  g.tube([punto(mix(x1,x2,k),mix(y1,y2,k),pad) for k in u],w,col,5,j=[junta(mix(y1,y2,k)) for k in u])
 if d in ['righe','maglia','sciarpa','estate','sport']:
  for i in range(12 if d=='righe' else 6):
   y=1.018+i*.034 if d=='righe' else 1.213+i*.028
   raya(y,.014 if d in ['righe','estate'] else .006,sfuma(co,LATTE,.61 if d=='righe' else .27))
 if d=='quadri':
  for i in range(8):
   y=1.018+i*.054
   raya(y,.019,'552824')
   if not g.lod:raya(y+.031,.004,'d79259')
  for i in range(19):
   a=pi*i/9.5
   g.griglia(1,9,lambda u,v:(fr(.989+.439*v,a+(u-.5)*.104,.008), '66312a',junta(.989+.439*v)))
 if d=='fiori':
  # Rametti e boccioli della camicia.
  for i in range(g.q(39,12,0)):
   y=g.rng.uniform(1.035,1.419);a=g.rng.uniform(-2.1,2.1)
   if abs(a)<.19:continue
   p=fr(y,a,.007)
   g.ell(p,(.014,.017,.008),g.rng.choice(['87301f','74201e','b44325']),7,4,(0,a,a*.33),j=junta(y))
   if not g.lod:
    g.linea(p,fr(y-.045,a+.065,.007),.0019,'343128',4)
    for s in (-1,1):g.ell(fr(y-.019,a+.079*s,.009),(.006,.015,.005),'453f2a',6,4,(0,a,-.787*s),j=junta(y))
    g.ell(fr(y,a,.019),(.006,.006,.006),'c99145',6,3,j=junta(y))
 if capo:
  cr=sfuma(co,'100f0d',.28)
  lav=d in ['completo','gilet','cappotto','pescatore','giaccone']
  tint='efe3cd' if lav else scala(co,.85)
  g.haz([(1.431,.112,.096,-.009),(1.481,.086,.082,-.008)],tint,18)
  cinta(0,.991,0,1.418,.027,cr,.015)
  if lav:
   g.griglia(8,7,lambda u,v:(punto((u-.5)*(.017+.168*v),1.197+.255*v,.013),tint))
   if d=='completo':
    cinta(0,1.232,0,1.406,.034,t,.019)
    g.ell(punto(0,1.399,.016),(.024,.025,.021),t,8)
  for s in (-1,1):
   if lav:
    cinta(0,1.208,.125*s,1.41,.067,scala(co,1.178),.021)
    cinta(.111*s,1.414,.064*s,1.452,.062,scala(co,1.391),.023)
   # Risvolti piegati.
   g.griglia(3,5,lambda u,v:(punto(s*(.035+.049*u+.041*v),1.469-.077*v+.02*u*v,.015),scala(tint,1-.13*v)),False,s==1)
  if d not in ['gilet','completo'] and not g.lod:
   for i in range(7 if not lav else 3):
    y=1.05+i*.056
    g.ell(punto(.001,y,.023),(.006,.006,.004),LATTE if not lav else OT,8,4,j=junta(y))
 elif d in ['collana','estate','attillato','salopette']:
  g.griglia(6,6,lambda u,v:(punto((u-.5)*.16*v**.56,1.361+.112*v,.008),c.skin))
  if d in ['collana','attillato']:
   for s in (-1,1):linea(0,1.332,s*.077,1.459,.0026,OT,.018)
   g.ell(punto(0,1.322,.015),(.014,.02,.008),t,9)
 else:
  g.haz([(1.425,.103,.099,-.006),(1.459,.114,.107,-.006),(1.486,.089,.086,-.005)],scala(co,.83),18)
 if d in ['felpa','giaccone','maglione','sciarpa']:
  foulard=d=='sciarpa';tinta=t if foulard else scala(co,1.21)
  # Cappuccio foderato e occhielli.
  for s in (-1,1):
   g.tube([(0,1.421,-.155),(.125*s,1.44,-.122),(.143*s,1.472,-.014),(.081*s,1.452,.091),(.013*s,1.414,.119)],[.077,.075,.051,.04,.025],tinta,10)
   if not foulard:
    ps=[punto(s*(.056+.01*sin(k*.78)),1.426-k*.021,.026) for k in range(9)]
    ps[0].z=.143
    g.tube(ps,.0036,LATTE,6)
    g.ell(ps[-1],(.006,.011,.005),OT,6)
   else:cinta(.052*s,1.427,.109*s,1.157,.072,t,.031)
 if d in ['salopette','pescatore','bosco','mimetica']:
  for s in (-1,1):
   cinta(.093*s,1.038,.138*s,1.443,.04,JEANS if d=='salopette' else CUOIO,.016)
   g.scatola(punto(.121*s,1.307,.024),(.046,.036,.012),OT,(0,.532*s,0))
   if s==-1 or d=='pescatore':
    g.scatola(punto(.108*s,1.186,.026),(.119,.118,.063),scala(co,.679),(0,.459*s,0))
    g.scatola(punto(.108*s,1.211,.048),(.128,.042,.032),CUOIO if d=='bosco' else scala(co,.943),(0,.459*s,0))
  if d=='salopette':cinta(0,.992,0,1.306,.225,JEANS,.013)
 if d in ['felpa','maglione','sport','maglia']:
  col=t if d!='felpa' else LATTE
  if c.id=='francesco':
   pts=[punto(.058*cos(i*.56),1.375-.011*i,.019) for i in range(22)]
   g.tube(pts,[.014 if i<17 else .002*(22-i) for i in range(22)],t,8,j=[junta(p.y) for p in pts])
   g.ell(pts[0],(.022,.026,.012),t,9)
   g.ell(pts[0]+V((.008,.009,.011)),(.005,.004,.002),COAL,7)
  elif c.id=='lorenzo':
   for x in [-.041,.041]:
    g.ell(punto(x,1.265,.023),(.051,.055,.019),LATTE,11)
    for s in [-1,1]:
     g.ell(punto(x+.02*s,1.29,.038),(.009,.011,.007),COAL,7)
     g.ell(punto(x+.028*s,1.314,.018),(.018,.019,.015),COAL,8)
  else:
   for s in (-1,1):linea(s*.071,1.352,0,1.279,.012,col)
def genera(g):
 if g.c.id=='cassano':
  from cane import pastore
  return pastore(g)
 ossa(g);gambe(g)
 if g.c.dress not in ["felpa","maglione","giaccone","cappotto"]:cintura(g)
 torso(g);braccia(g)
 n=len(g.vert)
 Volto(g).forma()
 for k in range(n,len(g.vert)):
  p=g.vert[k]
  amount=smooth(1.59,1.557,p.y)*smooth(.02,.082,p.z)
  if amount>.003:g.weights[k]=('Testa','Muso',amount)
 from arnesi import attrezzo
 attrezzo(g)

