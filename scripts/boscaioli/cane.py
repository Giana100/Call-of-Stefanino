"""Cassano. Corpo quadrupede, mascherina asimmetrica e petto bianco."""
from maglia import *
from corpo import sx
def pastore(g):
 c=g.c;co=c.hair;bl='212024';bi='e3ded1';gr='b9b4ad';n=g.q(21,13,8)
 g.osso('Bacino',(0,.414,-.238),'Base')
 g.osso('Petto',(0,.438,.112),'Bacino')
 g.osso('Collo',(0,.493,.241),'Petto')
 g.osso('Testa',(0,.578,.309),'Collo')
 g.osso('Coda',(0,.465,-.341),'Bacino')
 g.osso('Punta',(0,.339,-.592),'Coda')
 g.osso('Muso',(0,.574,.366),'Testa')
 for s in (-1,1):
  t=sx(s)
  g.osso('Braccio'+t,(s*.107,.417,.162),'Petto')
  g.osso('Gomito'+t,(s*.101,.228,.137),'Braccio'+t)
  g.osso('Mano'+t,(s*.111,.076,.192),'Gomito'+t)
  g.osso('Coscia'+t,(s*.102,.42,-.237),'Bacino')
  g.osso('Polpaccio'+t,(s*.113,.257,-.151),'Coscia'+t)
  g.osso('Piede'+t,(s*.111,.123,-.286),'Polpaccio'+t)
 g.lega('Bacino')
 g.tube([(0,.429,-.362),(0,.43,-.31),(0,.418,-.223),(0,.424,-.052),(0,.412,.076),(0,.394,.174),(0,.406,.254),(0,.455,.301)],[.054,.125,.147,.124,.143,.158,.117,.044],[co,co,co,bl,bl,bi,bi,gr],n,j=['Bacino']*3+[('Bacino','Petto',.5)]+['Petto']*4,flat=1.07)
 g.lega('Collo')
 g.tube([(0,.391,.154),(0,.449,.203),(0,.547,.277),(0,.613,.338)],[.142,.139,.094,.078],[gr,bi,bi,gr],n,j=['Petto',('Petto','Collo',.66),'Collo',('Collo','Testa',.44)])
 for v in [-1,1]:
  g.ell((.088*v,.481,.156),(.051,.069,.098),co,n,e=(.13,.15*v,.1*v),j='Petto')
  if g.lod<2:
   for k in range(6):
    x=.047+.013*sin(k*4.61);y=.412+k*.02;r=.004+.005*g.rng.random()
    g.ell((v*x,y,.303+.018*k/6),(r,r*1.16,.006),scala(co,1.37),6)
 g.strato=1
 g.tube([(0,.492,.238),(0,.527,.266)],[.123,.117],c.shirt,n)
 g.strato=0
 g.ell((0,.433,.354),(.028,.033,.012),c.accent,n)
 if not g.lod:
  for i in range(8):
   a=i*tau/8
   g.ell((.121*cos(a),.506+.074*sin(a),.25-.095*sin(a)),(.009,.009,.009),'ddbb84',8)
  g.scatola((0,.436,.366),(.008,.041,.003),co)
  g.scatola((0,.447,.366),(.021,.007,.003),co)


 g.lega('Testa')
 g.ell((0,.636,.358),(.124,.106,.119),bi,n)
 g.ell((-.051,.658,.334),(.086,.081,.105),co,n)
 g.tube([(0,.609,.389),(0,.596,.475),(0,.587,.538)],[.086,.071,.062],[bi,bi,gr],n,flat=.81)
 for s in [-1,1]:
  # Cartilagine morbida e padiglioni ricadenti.
  g.tube([(.086*s,.69,.342),(.124*s,.661,.328),(.145*s,.607,.293),(.129*s,.539,.283),(.113*s,.517,.297)],[.036,.057,.055,.042,.013],bl,g.q(13,8,5),flat=.45,axe=(0,0,1))
  g.ell((.066*s,.653,.444),(.033,.029,.022),'5f5245' if s>0 else co,n//2+3)
  g.ell((.066*s,.656,.457),(.017,.017,.016),c.eye,11)
  if g.lod<2:
   g.ell((.065*s,.656,.467),(.012,.012,.01),bl,8)
   g.ell((.061*s,.662,.478),(.004,.004,.004),'ffffff',7)
  g.ell((.039*s,.57,.498),(.047,.042,.067),bi,n//2+3)
  if not g.lod:
   for i in range(5):
    g.ell((s*(.038+.017*sin(i)),.565+.01*cos(i*3.4),.566-.014*(1+sin(i))),(.002,.003,.002),co,6)
 g.ell((0,.593,.548),(.047,.031,.031),bl,n)
 for s in [-1,1]:g.ell((s*.02,.596,.574),(.009,.008,.006),'0c0b0e',8)
 g.lega('Muso')
 g.ell((0,.521,.46),(.06,.033,.088),co,n)
 g.ell((0,.506,.45),(.059,.024,.083),gr,n)
 g.tube([(0,.535,.478),(0,.522,.559),(0,.492,.583),(0,.476,.582)],[.032,.033,.026,.014],['9d493e','c76463','e57772','dc6561'],g.q(11,8,5),flat=.43)
 g.tube([(0,.447,-.316),(0,.459,-.413),(0,.391,-.536),(0,.337,-.588),(0,.293,-.728),(0,.317,-.815)],[.054,.049,.041,.033,.027,.009],[co,co,co,'897f74',bi,bi],g.q(14,9,5),j=['Coda']*3+['Punta']*3)
 for s in [-1,1]:
  t=sx(s)
  for front in [True,False]:
   alto,med,foot=[n+t for n in (['Braccio','Gomito','Mano'] if front else ['Coscia','Polpaccio','Piede'])]
   a,b,r=[g.pivot[k] for k in [alto,med,foot]]
   z=.231 if front else -.236
   p=V((s*.11,.033,z))
   g.tube([a+V((0,.067,0)),a,a.lerp(b,.52),b,b.lerp(r,.45),r,p],[.065,.076,.058,.038,.027,.026,.031] if front else [.065,.087,.082,.057,.039,.031,.026],[co,co,co,bi,bi,bi,bi] if not front else [bi]*7,g.q(13,8,6),j=[alto,alto,alto,(alto,med,.51),med,(med,foot,.5),foot])
   g.ell(p,(.047,.034,.066),bi,9,j=foot)
   if g.lod<2:
    for u in [-1,0,1]:
     q=p+V((.023*u,-.008,.046))
     g.ell(q,(.019,.024,.029),bi,7,j=foot)
     g.ell(q+V((0,-.007,.026)),(.007,.006,.009),co,5,j=foot)

