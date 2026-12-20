"""Oggetti caratteristici nella presa della mano sinistra."""
from maglia import *
from corpo import LEGNO,CUOIO,FILO,OT,LATTE,COAL,NICKEL

def attrezzo(g):
 g.lega('Attrezzo')
 g.strato=2
 base=g.pivot['Attrezzo']+V((-.014,-.014,.006))
 c=g.c;p=c.prop;t=c.accent
 n=g.q(13,9,6)
 def P(x=0,y=0,z=0):return base+V((x,y,z))
 def box(x,y,z,w,h,d,col,e=None):g.scatola(P(x,y,z),(w,h,d),col,e,b=.16 if not g.lod else 0)
 def asta(u,v,r,col):g.linea(P(*u),P(*v),r,col,n-2)
 def bolla(x,y,z,w,h,d,col):g.ell(P(x,y,z),(w,h,d),col,n)
 def tondo(x,y,z,r,col,sp=.004):
  g.tube([P(x+r*sin(tau*i/n),y+r*cos(tau*i/n),z) for i in range(n+1)],sp,col,g.q(7,5,4))
 def tornio(rows,col):
  g.haz([(y+base.y,w,w,z+base.z,base.x) for y,w,z in rows],col,n)
 # Le impugnature allungate sono allineate all'asse di mira in posa di riposo.
 if p in ['accetta','martello','cazzuola','chiaveinglese']:
  L={'accetta':.364,'martello':.261,'cazzuola':.194,'chiaveinglese':.252}[p]
  asta((0,0,-.107),(0,0,L),.019,LEGNO if p!='chiaveinglese' else NICKEL)
  asta((0,0,-.085),(0,0,.086),.021,CUOIO)
  asta((0,0,-.115),(0,0,-.103),.023,OT)
  if not g.lod:
   for z in (.052,.07,-.058,-.077):asta((0,0,z),(0,0,z+.007),.022,FILO)
  if p=='cazzuola':
   asta((0,0,.128),(0,-.057,L),.01,NICKEL)
   for i in (-1,1):
    tri=[P(x,-.056+.004*i,z) for x,z in [(-.079,.144),(.079,.144),(0,.379)]]
    face=tuple(g.v(v,NICKEL) for v in tri)
    g.faces.append(face if i<0 else face[::-1])
   if not g.lod:
    asta((-.076,-.056,.144),(0,-.056,.379),.004,'d7daba')
    asta((.076,-.056,.144),(0,-.056,.379),.004,'d7daba')
  elif p=='accetta':
   box(0,.03,L,.07,.142,.084,COAL)
   box(0,.092,L,.071,.029,.083,NICKEL)
   # Tranchant évasé, trempe et rivets.
   g.haz([(base.y+y,w,d,L+base.z+z,base.x) for y,w,d,z in [(-.17,.003,.108,-.023),(-.148,.012,.094,-.019),(-.101,.021,.083,-.012),(-.016,.028,.039,0)]],['e4e1c5',NICKEL,'576165','393f42'],8)
   box(0,.0,L+.046,.041,.041,.014,LEGNO)
   if not g.lod:asta((-.039,0,L),(.039,0,L),.007,OT)
  elif p=='martello':
   asta((0,-.112,L),(0,.068,L),.032,'444a4f')
   asta((0,-.122,L),(0,-.086,L),.037,NICKEL)
   for s in [-1,1]:
    g.tube([P(.013*s,.038,L),P(.015*s,.091,L-.018),P(.018*s,.125,L-.064)],[.019,.013,.003],NICKEL,7)
  else:
   box(0,-.006,L,.054,.106,.066,'798483')
   for s in [-1,1]:box(0,.047*s,L+.038,.049,.024,.054,NICKEL)
   asta((-.029,.018,L-.022),(.029,.018,L-.022),.015,COAL)
 elif p in ['birra','miele','bottiglia']:
  z=.052
  if p=='birra':
   tornio([(-.055,.044,z),(-.038,.05,z),(.107,.054,z),(.146,.056,z)],['fcdda3','c97a1b','f7a615','f7e6b7'])
   bolla(0,.146,z,.056,.023,.056,LATTE)
   g.tube([P(.041,.098,z),P(.091,.088,z),P(.083,-.016,z),P(.039,-.028,z)],.012,'cfac73',7)
   if not g.lod:
    for i in range(12):bolla(sin(i*2.54)*.047,.147+.012*sin(i),z+cos(i*2.54)*.047,.014,.019,.015,LATTE)
    for a in [-1.41,-.39,.55,1.61]:asta((.051*sin(a),-.028,z+.051*cos(a)),(.055*sin(a),.119,z+.055*cos(a)),.0039,'ffd067')
  elif p=='miele':
   tornio([(-.044,.027,z),(-.028,.052,z),(.081,.056,z),(.105,.04,z),(.121,.039,z)],['d9a151','b66717','f4a720','9f5d1c','c57619'])
   tornio([(.106,.048,z),(.127,.051,z)],t)
   box(0,.044,.103,.076,.064,.007,LATTE)
   bolla(0,.046,.113,.023,.013,.009,OT)
   for x in [-.011,.006]:box(x,.046,.118,.006,.023,.006,COAL)
  else:
   tornio([(-.086,.042,z),(-.078,.045,z),(.107,.045,z),(.146,.021,z),(.221,.018,z)],'355341')
   tornio([(-.013,.046,z),(.085,.046,z)],LATTE)
   tornio([(.189,.02,z),(.23,.021,z)],'a33231')
   bolla(0,.03,.1,.022,.022,.005,t)
 elif p=='pizza':
  box(0,.026,.147,.327,.022,.361,'ba8959')
  box(0,.04,.147,.315,.012,.353,'ecd391')
  tornio([(.046,.135,.146),(.057,.153,.146),(.067,.132,.146)],['bd6724','e49932','c84c17'])
  if g.lod<2:
   for i in range(24):
    a=i*2.399;r=.116*sqrt(i/24)
    bolla(r*cos(a),.067,.146+r*sin(a),.021,.006,.016,[LATTE,'98291c','d73614','708439'][i%4])
   for s in (-1,1):box(.161*s,.056,.147,.011,.039,.357,'b99268')
 elif p=='ombrello':
  asta((0,0,-.107),(0,0,.687),.012,LEGNO)
  g.tube([P(0,0,-.096),P(0,.006,-.148),P(0,.048,-.167),P(0,.067,-.119)],.016,CUOIO,8)
  g.tube([P(0,0,.102),P(0,0,.178),P(0,0,.516),P(0,0,.624)],[.057,.081,.038,.024],t,n,noise=.17)
  asta((0,0,.329),(0,0,.359),.068,c.shirt)
 elif p=='campana':
  asta((0,-.058,0),(0,.121,0),.02,LEGNO)
  tornio([(-.174,.089,0),(-.152,.077,0),(-.063,.05,0),(-.043,.022,0)],['dec78d','b67e2d','d6a144','f8db95'])
  bolla(0,-.183,0,.021,.026,.021,COAL)
 elif p=='torcia':
  asta((0,0,-.118),(0,0,.153),.031,COAL)
  asta((0,0,.139),(0,0,.202),.053,t)
  asta((0,0,.203),(0,0,.217),.057,COAL)
  asta((0,0,.212),(0,0,.22),.044,'fff4bb')
  if not g.lod:
   for i in range(4):asta((0,0,.065+i*.016),(0,0,.071+i*.016),.036,'665448')
 elif p=='pronto':
  asta((-.072,0,0),(.072,0,0),.013,CUOIO)
  for s in [-1,1]:asta((.064*s,0,0),(.064*s,-.085,0),.015,CUOIO)
  box(0,-.136,0,.224,.149,.163,'d8b479')
  box(0,-.134,.085,.036,.099,.008,'447b60')
  box(0,-.134,.086,.106,.035,.008,'447b60')
 elif p=='metro':
  box(0,.042,.063,.107,.102,.063,COAL)
  box(0,.046,.094,.096,.082,.024,t)
  tondo(0,.046,.108,.028,COAL,.006)
  box(0,.018,.222,.029,.006,.29,t)
  box(0,.029,.365,.029,.021,.009,NICKEL)
  if not g.lod:
   for i in range(15):box(-.006,.022,.115+i*.016,.016 if i%2==0 else .01,.002,.002,COAL)
 elif p=='ruota':
  asta((0,-.112,.034),(0,.093,.034),.012,NICKEL)
  for z in [.051,.146]:tondo(0,.064,z,.086,t,.011)
  for k in range(n):
   a=tau*k/n
   asta((.086*sin(a),.064+.086*cos(a),.051),(.086*sin(a),.064+.086*cos(a),.146),.005,OT)
  criceto(g,P(0,.019,.104))


 elif p in ['fischio','tromba']:
  asta((0,0,-.031),(0,0,.178),.014,OT)
  g.tube([P(0,0,.15),P(0,0,.221),P(0,0,.293)],[.023,.036,.094],t if p=='tromba' else '3267ac',n)
  asta((0,0,.283),(0,0,.294),.074,COAL)
  if p=='tromba':
   g.tube([P(0,0,.154),P(0,-.054,.174),P(0,-.071,.039),P(0,.001,.042)],.014,OT,8)
   for k in range(3):asta((0,-.067,.066+k*.027),(0,.042,.066+k*.027),.009,'f7d590')
 elif p=='orologio':
  asta((0,0,.079),(0,0,.104),.071,OT)
  asta((0,0,.103),(0,0,.107),.064,'15202a')
  for k in range(12):
   a=tau*k/12
   asta((.05*sin(a),.05*cos(a),.111),(.059*sin(a),.059*cos(a),.111),.003,LATTE)
  for x,y in [(.039,.018),(-.027,.036)]:asta((0,0,.11),(x,y,.11),.005,OT)
  g.tube([P(0,.069,.094),P(.053,.139,.084),P(.089,.107,.011),P(.017,.023,0)],.006,OT,6)
 elif p=='ago':
  born='b08972'
  asta((0,-.046,.062),(0,.103,.062),.05,born)
  asta((0,-.049,.062),(0,-.038,.062),.063,CUOIO)
  asta((0,.103,.062),(0,.116,.062),.063,CUOIO)
  asta((-.026,.061,.087),(.036,.249,.021),.004,NICKEL)
  for i in range(g.q(8,4,2)):asta((0,-.028+i*.016,.062),(0,-.018+i*.016,.062),.053,t)
 elif p=='chiave':
  asta((0,0,.018),(0,0,.336),.016,OT)
  tondo(0,0,.019,.066,OT,.012)
  for k in range(3):box(0,-.032,.322-.025*k,.032,.061-.013*(k%2),.021,OT)
  box(0,0,.201,.045,.043,.024,CUOIO)
 elif p=='radio':
  box(0,.017,.04,.091,.183,.084,COAL)
  box(0,.071,.082,.078,.041,.009,'87a273')
  asta((.029,.089,.04),(.029,.299,.04),.008,COAL)
  asta((-.023,.087,.04),(-.023,.134,.04),.017,t)
  for i in range(g.q(6,4,2)):box(0,.023-.012*i,.087,.067,.005,.008,'756859')
 else:raise ValueError(p)
 g.strato=0
def criceto(g,p):
 f=g.q(9,6,4)
 def b(x,y,z,w,h,d,col):g.ell(p+V((x,y,z)),(w,h,d),col,f)
 b(0,0,0,.034,.037,.056,'ac6332')
 b(0,.016,.029,.038,.033,.032,'da9958')
 b(0,.005,.051,.028,.019,.02,LATTE)
 b(0,.011,.071,.006,.006,.004,'a45e56')
 for s in (-1,1):
  b(.026*s,.045,.039,.013,.012,.007,'ad674a')
  b(.018*s,.024,.057,.005,.006,.004,'291f1a')

