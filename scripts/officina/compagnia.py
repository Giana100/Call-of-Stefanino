"""Figure della compagnia. +Z è il muso e +Y è l'alto, appoggio a Y=0.
Gli arti degli animali camminanti sono riuniti a coppie diagonali dal motore.
"""
PALETTE.update({
 'carbone':(0x222430,3,.03,.69),'corvino':(0x17202a,3,.04,.57),
 'cobalto':(0x274756,21,0,.57),'candido':(0xfff3dc,24,.04,.55),
 'rosa':(0xe29087,11,0,.44),'iris':(0x111012,7,.02,.1),
 'arancio':(0xf59923,18,0,.38),'salvia2':(0x23705c,12,0,.42),
 'lime':(0xaecc43,12,.03,.48),'lilla':(0x724780,0,.08,.35),
 'manto':(0x4c3126,12,.03,.83),'ciuffo':(0x291b18,12,0,.77),
 'pelo':(0x8c5840,12,.04,.6),'ghiaccio':(0xb4dbe2,7,.2,.21),
 'smeraldo':(0x127257,0,.05,.27),'fumo':(0x787973,1,.6,.5),
})

def occhio(b,pos,r=3,esterno='ambra'):
 x,y,z=pos
 b.seme(pos,(r*1.25,r*1.15,r),esterno,n=9)
 b.seme((x,y,z+r*.53),(r*.83,r*.95,r*.83),'iris',n=10)
 b.seme((x-r*.31,y+r*.43,z+r*1.18),(r*.22,)*3,'candido',n=7)

def antartico(b):
 b.nuovo('pinguino')
 b.seme((0,49,-2),(33,48,33),'carbone',(.05,0,-.12),18)
 b.seme((0,45,10),(29,39,28),'candido',(.12,0,-.12),18)
 b.seme((0,91,5),(33,29,31),'corvino',(.31,0,0),19)
 for s in [-1,1]:
  b.seme((s*13,89,21),(16.7,19.2,15.7),'candido',(0,0,.21*s),14)
  occhio(b,(s*15,95,35),4.8,'ambra')
  b.seme((s*29,49,-4),(7,32,15),'corvino',(.19,-.17*s,.37*s),13)
  b.seme((s*30,49,4),(3,28,12),'cobalto',(.28,-.3*s,.35*s),10)
 b.seme((0,84,37),(10,6,13),'arancio',(-.18,0,0),12)
 b.seme((0,79.3,38),(8,2.7,9.3),'buccia',n=10)
 # Fazzolettone rosso a pois, vento verso la coda.
 b.seme((0,69,2),(32,8,32),'rosso',(.16,0,0),17)
 b.seme((-21,68,24),(12,9,11),'cera',n=9)
 b.seme((-22,68,28),(8,7,9),'rosso',n=9)
 for i in range(7):
  a=(i-3)*.39
  b.seme((32*sin(a),69-4.14*cos(a),2+32*cos(a)),(1.7,)*3,'candido',n=6)
 b.corda([(-24,69,26,6),(-34,62,21,8),(-41,59,11,7),(-48,64,-7,5),(-54,63,-24,1)],6,'rosso',6)
 for i in [-1,0,1]:b.seme((i*4,116,-2),(2.5,10,4.5),'carbone',(-.84,0,.59*i),8)
 b.chiudi()
 b.nuovo('zampa_arancio')
 b.seme((0,9,0),(6,10,6),'arancio',n=10)
 for i in [-1,0,1]:b.seme((i*5,5,9),(6.6,4.5,13),'arancio',(0,i*.35,0),9)
 b.chiudi()

def rettile(b):
 b.nuovo('camaleonte')
 b.seme((0,17,-8),(12,18,35),'menta',(-.06,0,0),17)
 b.seme((0,11,-8),(10,10,29),'lime',n=13)
 b.seme((0,22,21),(18,17,22),'menta',(-.37,0,0),16)
 b.seme((0,14,26),(17,6,15),'salvia2',(.19,0,0),13)
 b.seme((0,14.42,29),(14,4,13),'lime',(.12,0,0),11)
 for i in range(12):
  u=i/11
  b.seme((0,29+6*sin(pi*u)+3*u,-31+49*u),(2.6,4+i*.33,3.5),'salvia2' if i%2 else 'lime',(-.46,0,0),7)
 for s in (-1,1):
  b.seme((s*14,26,27),(9.2,9.5,10.3),'salvia2',n=12)
  b.seme((s*16,26,29),(8,8.4,9),'lime',n=11)
  occhio(b,(s*18,26,35),5.6,'oro')
  for i in range(7):
   t=i/6
   b.seme((s*(8.5+3.5*sin(pi*t)),19+2*sin(i*2),-31+i*7),(1.5,6.25,2.4),'salvia2' if i%2 else 'lime',(.42,0,0),8)
  for u in (-1,1):
   z=12 if u>0 else -24
   b.corda([(s*9,16,z,4.5),(s*18,14,z-u*7,4.53),(s*24,5,z+u*6,3)],4,'menta',8)
   for i in range(3):b.corda([(s*23,5,z+u*6,2.1),(s*(25+i*2),1,z+u*(13-i*3),1.3)],2,'lime',6)
 b.corda([(0,13,-28,9),(0,7,-44,6),(0,7,-53,5)],6,'menta',9)
 b.arco(lambda t:(1.8*sin(tau*t),23-16*cos(t*9.41)*(1-.79*t),-53-18*sin(9.41*t)*(1-.79*t),5.1-4.02*t),4.8,'menta',39,8)
 b.chiudi()


def stalla(b):
 for nome in ['cinghiale','cinta','mucca','capra']:
  cing=nome=='cinghiale';maiale=nome=='cinta';mucca=nome=='mucca';capra=nome=='capra'
  b.nuovo(nome)
  m='manto' if cing else 'carbone' if maiale else 'candido' if mucca else 'osso'
  s='ciuffo' if cing else 'rosa' if maiale or mucca else 'bruno'
  z=57 if maiale else 64
  b.seme((0,65,0),(36,35,65),m,n=18)
  b.seme((0,61,-39),(30,33,31),m,n=14)
  for j in (-1,1):
   for u in [-1,1]:
    b.seme((22*j,54,35*u),(14,24,19),m,n=12)
  if cing:
   for i in range(11):
    b.seme((0,95+5*sin(pi*i/10),-25+i*7),(5,12,8),'ciuffo',(-.71,0,0),7)
   b.seme((0,71,39),(34,33,38),'manto',n=14)
  if maiale:
   b.seme((0,66,18),(37,35,21),'candido',(.21,0,0),18)
  if mucca:
   for j in [-1,1]:
    for i,(x,y,z0,r) in enumerate([(25,73,-36,15),(31,56,-23,12),(34,63,2,15),(28,78,31,14)]):
      b.seme((j*x,y,z0),(6,r+2,r*1.3),'carbone',(.27*i,.18*j,.21*j),12,.11)
   b.seme((0,37,-23),(23,13,21),'rosa',n=11)
   for u in [-1,1]:
    for v in [-1,1]:b.seme((u*12,27,-23+v*9),(3.2,8,3.2),'rosa',n=8)
  if maiale:b.arco(lambda t:(9*sin(t*tau*1.7),76+14*t,-61-18*t+5*cos(t*tau*1.7)),2.4,'rosa')
  else:
   b.corda([(0,75,-54,4),(4,67,-72,3),(8,34,-79,2)],3,m)
   b.seme((9,32,-79),(4.5,12,5.3),'ciuffo',(.34,0,-.2),8)
  h=94 if capra or mucca else 67
  b.seme((0,h-11,z-19),(24,33,25),m,(.47,0,0),14)
  b.seme((0,h,z),(23 if not maiale else 27,26,26),m,(.28,0,0),15)
  b.seme((0,h-12,z+17),(18,17,26),m,(.2,0,0),13)
  b.seme((0,h-16,z+37),(19 if mucca else 13,11,10),s,(.34,0,0),13)
  for j in [-1,1]:
   b.seme((j*6,h-15,z+45),(2.46,4.2,2.41),'iris',(.28,0,0),9)
   b.seme((24*j,h+16,z-5),(9,18,5),m,(.14,0,j*(-1.18 if mucca else -.59)),13)
   b.seme((j*25,h+17,z-1),(5.4,13,3),s,(.18,0,j*(-1.18 if mucca else -.59)),10)
   occhio(b,(j*16,h+4,z+16),3.63,'ambra' if not mucca else 'ciuffo')
   if cing:b.corda([(j*12,h-21,z+22,5.8),(j*21,h-21,z+29,4.65),(j*27,h-14,z+31,3.27),(j*29,h-2,z+30,.4)],3,'avorio',9)
   if capra or mucca:
    b.corda([(j*11,h+20,z-3,6.2),(j*18,h+28,z-7,4),(j*24,h+36,z-(21 if capra else 6),.51)],5,'ambra' if capra else 'osso',9)
   if mucca:
    b.seme((j*10,h+21,z+6),(10,6,15),'carbone',(0,j*.42,0),10)
  if capra:b.corda([(0,h-21,z+28,8),(0,h-30,z+26,6),(-2,h-42,z+17,.7)],7,'cuoio',8)
  if mucca or capra:
   b.seme((0,h-16,z-14),(25.43,8.4,27),'rosso',(.26,0,0),15)
   b.piano((0,h-35,z+12),(16,16,14),'oro',2.14)
   b.seme((0,h-43,z+13),(4,5,4),'ferro',n=10)
  b.chiudi()
 b.nuovo('zoccolo')
 b.corda([(0,0,0,11),(0,-12,-5,9),(0,-30,1,6),(0,-43,2,5.4)],8,'corteccia',11)
 b.seme((0,-41,3),(7.1,7.6,9),'ciuffo',n=12)
 b.chiudi()

def compagnia(b):
 antartico(b)
 rettile(b)
 stalla(b)

