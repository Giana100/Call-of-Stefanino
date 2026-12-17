"""Mugello Warfare. Oggetti di scena originali per Call of Stefanino.
L'esecuzione crea una scena isolata con venti collezioni indipendenti.
Assi locali in millimetri, con X rivolto verso il giocatore e Z in alto.
Gruppi di animazione: 0 oggetto, 1 carica, 2 meccanismo, 3 accessorio.
"""
from pathlib import Path
from random import Random
from math import sqrt
STUDIO_NAME='Dispensa  •  Mugello Warfare'
base=Path(__file__).with_name('laboratorio.py')
exec(compile(base.read_text(),str(base),'exec'))

catalogue=[
 ('Pagnotta',-136,-82),('Schiacciatina',-105,-65),('Pizzetta',-129,-65),
 ('Lanciafiloncini',-455,-234),('Lanciamortadelle',-392,-204),('Bomboletta spray viola',-32,-90),
 ('Pala',-463,-190),('Mitragliatrice a uvetta',-428,-204),('Fionda',-79,-63),
 ('Sparacantucci',-324,-170),('Pecorino rotolante',-154,-64),('Balestra di grissini',-449,-171),
 ('Prosciutto boomerang',-354,-164),('Lancia-ribollita',-312,-196),('Salame tattico',-283,-119),
 ('Sparafagioli',-305,-167),('Macchina del caffè portatile',-259,-132),('Fiasco del Chianti',-191,-87),
 ('Forma di parmigiano',-188,-108),('Lampredotto proibito',-139,-89)]
# Superfici opache, porose e satinate. Le piccole imperfezioni seguono lo spazio dell'oggetto.
cream=mat('Smalto burro','f7e4ba',.12,.31)
blue=mat('Blu notte','253d4b',.27,.33)
green=mat('Verde bottiglia','214f41',.28,.34)
red=mat('Rosso del banco','b33126',.25,.31)
coral=mat('Pomodoro','ba3923',.02,.31,9)
sage=mat('Salvia','628771',.14,.39)
rose=mat('Antico rosa','d98883',.21,.29)
ruby=mat('Lacca amarena','7d1925',.18,.31)
violet=mat('Anodizzato prugna','703cab',.43,.31)
lilac=mat('Viola vivo','ce66fb',.18,.23)
peach=mat('Arancio cotto','e78335',.21,.31)
yellow=mat('Giallo uovo','f9bc42',.09,.41)
coal=mat('Grafite','272729',.51,.49,1)
black=mat('Nero gomma','1f211f',.015,.75,2)
brass=mat('Ottone','cc9144',.72,.31,1)
steel=mat('Acciaio','aaaa9e',.69,.28,1)
iron=mat('Ferro','51545b',.69,.4,1)
copper=mat('Rame','c16643',.66,.34,1)
walnut=mat('Noce','75402b',.015,.49,3)
ebony=mat('Ebano','4b3025',.02,.48,3)
elm=mat('Olmo','b67b47',.02,.54,3)
oak=mat('Rovere','d9a365',.018,.59,3)
leather=mat('Cuoio','81382a',.03,.69,3)
thread=mat('Spago','cfb481',.01,.89,4)
paper=mat('Carta paglia','e4c686',0,.89,4)
white=mat('Etichetta','fff5db',0,.72,5)
ink=mat('Inchiostro','341f22',.04,.62,5)
flour=mat('Farina','f5e3c1',0,.95,7)
bread=mat('Forno a legna','bf6e2b',.015,.71,7)
golden=mat('Crosta dorata','ea9d45',.01,.64,7)
baked=mat('Crosta tostata','80401a',.014,.68,7)
crumb=mat('Mollica','f4cd87',.01,.78,7)
cheese=mat('Pasta di latte','f3c576',.06,.46,8)
rind=mat('Forma stagionata','d78a31',.04,.63,8)
mozz=mat('Fior di latte','ffdda3',.015,.42,9)
basil=mat('Basilico','517f2b',.03,.5,8)
pesto=mat('Salsa verde','91a23b',.015,.33,9)
olive=mat('Oliva','81862f',.02,.49,8)
meat=mat('Mortadella','cd6e73',.04,.42,9)
ham=mat('Prosciutto','9d382a',0,.52,9)
fat=mat('Lardo','f4c6ac',0,.51,8)
skin=mat('Cotenna','913820',.02,.46,7)
grape=mat('Uvetta','4a202b',.02,.36,9)
coffee=mat('Caffè','472019',.03,.32,9)
fagiolo=mat('Fagiolo','b34d2d',.03,.36,9)
forest=mat('Vetro di Empoli','174738',.36,.17,1)
board=mat('Lavagna','1b2c2b',.035,.84,5)
# Volumi di rivoluzione. Le sezioni ellittiche permettono bucce, salumi, cerchi e pieghe irregolari.
def turn(label,m,x,y,z,shape,n=24,jitter=0,rot=(0,0,0),part=0,closed=False):
 key=('s',tuple(shape),n,jitter,closed)
 if key not in cache:
  ps=[];faces=[]
  for j,ring in enumerate(shape):
   h,r=ring[:2];s=ring[2]if len(ring)>2 else r;dx=ring[3] if len(ring)>3 else 0;dy=ring[4] if len(ring)>4 else 0
   for k in range(n):
    a=2*pi*k/n
    f=1+jitter*(.47*sin(3*a+j*.21)+.29*cos(7*a-j*.98)+.33*sin(11*a+j*.57))
    ps.append((dx+r*f*cos(a),dy+s*f*sin(a),h+jitter*min(r,s)*.275*sin(k*4.4+j*.726)))
  if not closed:faces.extend([tuple(range(n)),tuple(range(len(ps)-n,len(ps)))])
  for j in range(len(shape)-int(not closed)):
   for k in range(n):
    i=n*j+k;p=n*j+(k+1)%n
    faces.append((i,p,(p+n)%len(ps),(i+n)%len(ps)))
  mesh=geom(key,ps,faces)
  for face in mesh.polygons:face.use_smooth=len(face.vertices)==4
 return attach(cache[key],label,m,(x,y,z),rot,part)
def oval(label,m,x,y,z,a,b,c,part=0,rot=(0,0,0),n=10,t=6,jitter=0):
 shape=[]
 for j in range(t+1):
  u=-pi/2+pi*j/t
  shape.append((round(c*sin(u),3),round(a*max(.061,cos(u)),3),round(b*max(.061,cos(u)),3)))
 return turn(label,m,x,y,z,shape,n,jitter,rot,part)
def tor(label,m,x,y,z,r,d,axis=2,part=0,n=24,jitter=0,ratio=1):
 shape=[]
 for j in range(7):
  u=2*pi*j/7;shape.append((round(d*sin(u),3),round(r+d*cos(u),3),round((r+d*cos(u))*ratio,3)))
 return turn(label,m,x,y,z,shape,n,jitter,[(0,pi/2,0),(pi/2,0,0),(0,0,0)][axis],part,True)
def hoop(label,m,x,y,z,r,t,d,axis=0,part=0,n=24):
 shape=[(-d*.5,r-t),(-d*.5,r),(d*.5,r),(d*.5,r-t)]
 return turn(label,m,x,y,z,shape,n,0,[(0,pi/2,0),(pi/2,0,0),(0,0,0)][axis],part,True)
def pipe(label,m,path,r,part=0,n=10):
 for a,b in zip(path,path[1:]):trim(label,m,a,b,r,part,n)
 for a in path[1:-1]:oval(label,m,*a,r,r,r,part,n=8,t=4)
def letter(text,m,x,y,z,size,rot=(pi/2,0,0),part=0):
 # Stampa tridimensionale. I contorni sono convertiti in vertici prima dell'esportazione.
 key=('letter',text,size)
 if key not in cache:
  font=bpy.data.curves.new('Testo locale','FONT')
  font.font=strong;font.align_x='CENTER';font.align_y='CENTER';font.size=size*U
  font.resolution_u=3;font.body=text
  tmp=bpy.data.objects.new('Composizione',font)
  stage.objects.link(tmp)
  with bpy.context.temp_override(scene=scene,view_layer=scene.view_layers[0]):
   depsgraph=bpy.context.evaluated_depsgraph_get()
   me=bpy.data.meshes.new_from_object(tmp.evaluated_get(depsgraph))
  stage.objects.unlink(tmp)
  if not len(me.vertices):raise RuntimeError('Scritta vuota '+text)
  me.calc_loop_triangles();cache[key]=me
 return attach(cache[key],'Stampa  •  '+text,m,(x,y,z),rot,part)
def badge(txt,x,y,z,w,h,c=cream,m=ink,part=0):
 box('Etichetta',c,x,y,z,w,2.5,h,1.2,part=part)
 letter(txt,m,x,y-1.33,z,min(h*1.02,1.49*w/len(txt)),part=part)
def back(txt,m,x,y,z,s,part=0):letter(txt,m,x,y,z,s,(pi/2,0,pi/2),part)
def top(txt,m,x,y,z,s,part=0):letter(txt,m,x,y,z,s,(0,0,pi/2),part)
def screw(x,y,z,r=3,part=0):
 side=1 if y>0 else -1
 drum('Borchia',brass,x,y,z,r,2,1,10,.25,part)
 box('Intaglio',coal,x,y+side*1.04,z,.86,.4,r*1.38,rot=(0,.52,0),part=part)
def cork(x,y,z,r,part=0):
 for j in range(3):drum('Sughero',oak if j!=1 else walnut,x,y,z+j*6,r,6,2,16,1,part)
def wrap(x,y,z,r,d=9,axis=0,part=0,col=thread):
 for i in range(3):
  p=[x,y,z];p[axis]+=(i-1)*d/3
  tor('Legatura',col,*p,r,d*.19,axis,part,14,jitter=.04)
def handle(col,mid=-217,part=0):
 # Impugnatura da attrezzo da cucina, con poggiapolso.
 loft('Presa',col,[(-19,-84),(28,-87),(55,mid+6),(43,mid),(10,mid),(-8,-144)],38,r=7,part=part)
 for y in (-19,19):
  for x,z in [(12,-123),(28,mid+23)]:screw(x,y,z,3,part)
 for i in range(5):
  box('Cuoio goffrato',leather,14+3*i,0,-140-i*10,40,40,4,1.75,rot=(0,.12,0),part=part)
 pipe('Guardia',brass,[(-44,0,-85),(-54,0,-138),(-26,0,-155),(18,0,-149)],3.5,part)
 trim('Levetta',steel,(-23,0,-105),(-17,0,-134),4,2)
def dial(x,y,z,r,part=0):
 drum('Manometro',brass,x,y,z,r,12,0,22,1,part)
 drum('Quadrante',white,x+6.24,y,z,r*.89,.84,0,24,0,part)
 tor('Bordo',steel,x+6.56,y,z,r*.92,1.72,0,part,24)
 for j in range(11):
  a=pi*(j/8-.125);box('Tacca',red if j<3 else coal,x+6.9,y+r*.72*cos(a),z+r*.72*sin(a),.55,r*.2,1.13,rot=(a,0,0),part=part)
 trim('Ago',red,(x+7.28,y,z),(x+7.28,y+r*.43,z+r*.44),1,part)
 drum('Perno',steel,x+7.53,y,z,r*.125,1,0,10,.25,part)
def sprinkles(x,y,z,a,b,c,matls,n=46,part=0,base=1):
 for j in range(n):
  az=rng.uniform(-pi,pi);p=rng.uniform(.15,1.46)
  X=a*sin(p)*cos(az);Y=b*sin(p)*sin(az);Z=c*cos(p)
  h=rng.choice([1,1.5,2.15])*base
  oval('Grano',rng.choice(matls),x+X,y+Y,z+Z,h*1.22,h*.69,h*.66,part,(-Y/b,X/a,az),7,4)


def pagnotta():
 x,y,z=-45,0,-83
 turn('Pane sciocco',bread,x,y,z,[(-52,64,52),(-49,87,70),(-35,101,78),(-14,105,82),(6,103,81),(27,94,74),(42,75,63),(52,48,43),(57,21,31),(57.8,5,8)],44,.042,part=1)
 # Tagli nella crosta con orlo rialzato e mollica più chiara al centro.
 for j in range(-2,3):
  xx=j*32
  path=[]
  for n in range(-5,6):
   yy=n*(12-abs(j)*1.74);u=xx+yy*.24
   zz=57.9*sqrt(max(.01,1-(abs(u)/111)**2.35-(abs(yy)/88)**2.3))
   path.append((x+u,yy,z+zz))
  for h,c,r in [(-3.1,baked,7.9),(-1.2,golden,6.75),(.65,crumb,5.36),(1.74,flour,4.83)]:
   for n,(a,b)in enumerate(zip(path,path[1:])):
    tr=round(r*(.27+.73*sin(pi*(n+.5)/10)),2)
    trim('Taglio a mano',c,(a[0],a[1],a[2]+h),(b[0],b[1],b[2]+h),tr,1,7)
 sprinkles(x,y,z,103.5,82,58.5,[flour,baked,crumb,golden],148,1,1.32)
 for j in range(2):
  tor('Spago per il forno',thread,x,y,z-18-j*4,103,2.14,2,1,36,.005,.791)
 box('Sigillo',ruby,53,-13,-91,7,41,33,2,part=1)
 back('00',cream,56.8,-13,-91,21,1)
def pizza(small):
 x=-49;y=0;z=-93;r=89 if small else 103
 profiles=[(-15,r*.74),(-13,r*.94),(-7,r),(1,r),(9,r*.99),(14,r*.91),(14,r*.79),(9,r*.61),(11,20),(12,5)]
 turn('Impasto',golden,x,y,z,profiles,42,.038,part=1)
 tor('Cornicione',bread,x,y,z+9,r*.918,9.36,2,1,37,.09)
 if small:
  for j in range(35):
   a=rng.random()*6.28;rad=sqrt(rng.random())*r*.79
   xx=x+rad*cos(a);yy=rad*sin(a)
   oval('Fossetta',bread,xx,yy,z+11,6,5,2.6,1,n=9,t=5)
   oval('Sale grosso',flour,xx+1,yy+1,z+13,1.75,1.72,1.5,1,n=6,t=4)
  for dx,dy in [(-23,44),(28,-29),(-37,-30),(33,28)]:
   trim('Rosmarino',olive,(x+dx-16,dy-11,z+14),(x+dx+17,dy+12,z+15),1.15,1)
   for n in range(-2,3):
    for k in (-1,1):oval('Ago di rosmarino',basil,x+dx+5*n,dy+n*4+k*4,z+15.3,7.8,1,1.21,1,(0,0,.59+k*.73),6,4)
 else:
  turn('Pomodoro',coral,x,y,z+14,[(-6,80),(0,88),(2,83),(4,44),(4,1)],36,.081,part=1)
  for j in range(8):
   az=j*2.39996;rad=26*sqrt(j)
   X=x+rad*cos(az);Y=rad*sin(az)
   oval('Fior di latte',mozz,X,Y,z+18,21,16,3.5,1,(0,0,az),14,5,.19)
   for n in range(4):oval('Bolla caramellata',rng.choice([rind,bread]),X+rng.uniform(-12,12),Y+rng.uniform(-9,9),z+21,2.9,2.21,.9,1,n=7,t=4)
  for u,v in [(-32,-61),(2,32),(26,-52),(-33,48),(54,6)]:
   tor('Olive',ink,x+u,v,z+21,7.4,3.2,2,1,12,.03)
  for j in range(3):
   u=j*2*pi/3
   oval('Foglia',basil,x+13*cos(u),13*sin(u),z+23,18,8,1.8,1,(.19,-.15,u),12,5,.15)
   trim('Nervatura',olive,(x,0,z+23),(x+25*cos(u),25*sin(u),z+27),.91,1,6)
 for j in range(30):
  a=j*2*pi/30
  oval('Forno',baked,x+r*.918*cos(a),r*.918*sin(a),z+17,2.4,3.9,1.13,1,(0,0,a),7,4)
def filone(x,y,z,length,r,part=1):
 turn('Filoncino',bread,x,y,z,[(length*a,b*r)for a,b in [(-.5,.1),(-.48,.65),(-.44,.94),(-.36,1),(-.24,.98),(-.12,1.01),(.08,.99),(.36,.97),(.46,.81),(.5,.41)]],22,.043,(0,pi/2,0),part)
 for i in range(-3,4):
  u=x+i*length*.112
  oval('Incisione obliqua',golden,u,y,z+.85*r,.35*r,.74*r,.218*r,part,(.02,.04,.57),12,5,.11)
  oval('Mollica del filone',crumb,u,y,z+.96*r,.215*r,.62*r,.13*r,part,(.01,0,.57),10,4,.14)
def lanciafiloncini():
 handle(walnut)
 # Piccola bocca di forno, scaldapane, molle e pinza in ottone.
 for x,r,d,m in [(-117,61,355,red),(-287,64,33,brass),(-244,62,16,steel),(-49,67,22,cream),(28,64,14,cream),(67,56,34,blue)]:
  hoop('Forno portatile',m,x,0,-79,r,7,d,0,0,32)
 drum('Piastra posteriore',blue,65,0,-79,51,9,0,24,2)
 dial(75,0,-77,33)
 for k in range(9):
  x=-221+k*17
  tor('Serpentina',copper,x,0,-79,61.7,3.7,0,2)
 for side in(-1,1):
  y=side*59
  box('Insegna',cream,-133,y,-76,159,14,39,6)
  pipe('Pressione',steel,[(-271,y,-91),(-256,side*75,-118),(-71,side*75,-118),(-46,y,-101)],3.5)
  for x in (-202,-62):screw(x,side*66,-76,3.75)
  for i in range(4):box('Aspirazione',coal,-29+i*13,side*59,-80,5,8,32,2,rot=(0,.42,0))
 letter('FORNO  LUCO',red,-133,-66.15,-76,24)
 box('Culla',walnut,-223,0,-150,119,63,27,7,s=2)
 for j in range(5):box('Scanalatura',ebony,-251+17*j,0,-156,4,66,17,1.6)
 filone(-320,0,-79,281,45)
 trim('Arco',brass,(-157,0,-30),(-127,0,23),6,2)
 oval('Pomello',walnut,-127,0,23,17,14,13,2)
def insaccato(x,y,z,length,r,part=1):
 turn('Insaccato',rose,x,y,z,[(-length*.5,4),(-length*.47,r*.7),(-length*.42,r*.96),(-length*.33,r),(length*.366,r),(length*.465,r*.945),(length*.472,r*.83)],32,.029,(0,pi/2,0),part)
 flat=x+length*.474
 drum('Fetta',meat,flat,y,z,r*.911,3,0,32,.58,part)
 for n in range(71):
  b=n*2.4;t=sqrt((n+1)/75)*r*.84
  yy=y+t*cos(b);zz=z+t*sin(b)
  if n%6:box('Lardello',fat,flat+1.39,yy,zz,2.2,r*.097,r*.136,.59,(b,0,0),part)
  else:oval('Pistacchio',olive,flat+1.4,yy,zz,1.2,4,3,part,(b,0,0),7,4)
 for t in [-.38,.32]:wrap(x+length*t,y,z,r+1,10,part=part)
def mortadella():
 handle(ruby)
 insaccato(-132,0,-76,472,81)
 for x in (-303,-81,51):
  hoop('Anello di stagionatura',brass,x,0,-76,90,7,23,0,0,32)
  for j in (-1,1):tor('Guarnizione',ruby,x+9*j,0,-76,89,3,0)
 for s in (-1,1):
  box('Binario',ruby,-143,s*88,-73,380,16,39,7)
  for x in (-303,-82,48):screw(x,s*96,-76,6)
  trim('Maniglione',steel,(-273,55*s,-138),(-42,55*s,-138),9)
 box('Targa',cream,-187,-97,-75,171,4,45,2)
 letter('B O L O G N A',ruby,-186,-99.34,-72,21)
 letter('FUORI PROVINCIA',ink,-186,-99.34,-87,9.7)
 box('Fondello',iron,-135,0,-159,292,106,22,5)
 box('Appoggio',walnut,-202,0,-172,94,79,29,6)
 for y in (-42,42):
  trim('Molla di sicurezza',steel,(-70,y,-5),(-70,y,27),3)
 box('Maniglia di emergenza',red,-70,0,26,34,105,15,5,part=2)
 top('VIETATO',cream,-70,0,33.65,15,2)
 for x in(-294,47):drum('Segnalatore',red,x,0,16,11,24,2,14,2)
 wrap(-369,0,-76,17,15,part=1)
def spray():
 x=0;z=-94
 turn('Lattina',violet,x,0,z,[(-119,28),(-114,33),(-103,34),(62,34),(72,32),(82,24),(84,18)],32,part=1)
 for u in (-115,68,84):tor('Aggraffatura',steel,x,0,z+u,33 if u<80 else 18,2,2,1)
 drum('Valvola',white,0,0,-6,14,16,2,16,1,2)
 box('Cappuccio',lilac,-5,0,5,32,31,19,5,part=2,s=2)
 drum('Apertura',ink,-21.7,0,5,4.3,3,0,12,part=2)
 for j in (-1,1):drum('Fascia',cream,x,0,z+j*42,34.5,5,2,28,.6,1)
 for j in range(14):
  a=j*2*pi/14;h=rng.randrange(5,34)
  oval('Colata viola',lilac,33.78*cos(a),33.78*sin(a),z-h*.5+39,3.3,2.8,h*.65,1)
 box('Pannello',ruby,34,0,-94,1.3,45,47,.45,part=1)
 back('VIOLA',white,34.8,0,-85,15,1)
 back('400',lilac,34.8,0,-104,18,1)
 badge('LUCO',0,-33,-90,38,20,white,violet,1)
 wrap(0,0,-187,34,8,axis=2,part=1,col=black)
def pala():
 # Manico obliquo in legno con impugnatura a D e lama nervata.
 trim('Manico',elm,(-308,0,24),(105,0,-190),21,0,24)
 for u in [(-289,14),(-274,6),(-256,-3),(-101,-83),(-94,-87),(-89,-90),(81,-178)]:
  o=drum('Legatura',leather,u[0],0,u[1],22,5,0,16,.8);o.rotation_euler[1]=.478
 handleD=[(77,-5,-176),(118,-39,-199),(157,-38,-213),(157,38,-213),(118,39,-199),(77,5,-176)]
 pipe('Staffa',iron,handleD,7)
 drum('Presa in gomma',black,157,0,-213,13,67,1,16,1.8)
 # Lama a sezione curva su nove nervature.
 v=[];fs=[]
 for j in range(4):
  for n in range(11):
   k=n/5-1;dy=[76,94,95,53][j]
   v.append(([-308,-366,-463,-499][j]+(k*k*27 if j>=2 else 0),dy*k,[15,40,89,104][j]+21*k*k))
 for j in range(3):
  for i in range(10):
   q=j*11+i;fs.append((q,q+1,q+12,q+11))
 full=v+[(x,y,z-4)for x,y,z in v]
 fs.extend([tuple(u+44 for u in face)for face in list(fs)])
 loop=list(range(11))+[21,32]+list(range(43,32,-1))+[22,11]
 for a,b in zip(loop,loop[1:]+[0]):fs.append((a,b,b+44,a+44))
 attach(geom('pala',full,fs,1), 'Vanga',steel)
 for k in (-1,1):trim('Rinforzo',iron,(-310,25*k,23),(-431,33*k,81),6)
 trim('Innesto',sage,(-264,0,-2),(-386,0,56),24)
 for u in (-306,-340):screw(u,-23,18+(u+306)*(-.5),5)


def tramoggia(m,x,z,r,carico,part=1,y=0):
 turn('Tramoggia',m,x,y,z,[(0,r*.6),(12,r*.7),(36,r),(72,r),(74,r-.5),(74,r-4),(51,r-4)],24,part=part)
 for k in [34,72]:tor('Rinforzo',brass,x,y,z+k,r,2.7,2,part)
 drum('Raccolto',carico,x,y,z+57,r-4,14,2,20,1,part)
 for j in range(51):
  angle=j*2.3961;u=sqrt(j/51)
  yy=y+sin(angle)*u*(r-9);xx=x+cos(angle)*u*(r-9)
  oval('Chicco',carico if j%7 else (coffee if carico==grape else skin),xx,yy,z+76-8*u+rng.uniform(-.75,2),8,5.87,7,part,(angle*.2,.2,angle),9,5,.145)
def uvetta():
 handle(ebony)
 box('Raccoglitore',green,-91,0,-83,246,86,81,11,s=2)
 box('Castello',steel,-105,0,-51,217,91,24,6)
 box('Culla',elm,-239,0,-127,119,65,36,8,s=2)
 for x in (-201,-170,-37,20):
  box('Fascetta',brass,x,0,-82,9,90,88,4)
  for y in(-46,46):screw(x,y,-81,4)
 for x in (48,54,63):
  box('Alette',green,x,0,-83,5,74,71,2)
 dial(68,0,-84,30)
 for z in (-91,-61):
  for y in (-17,17):drum('Dosatore',iron,-297,y,z,14.7,204,0,16,1.7,2)
 for x in(-227,-286,-359,-395):
  hoop('Cerchio',copper,x,0,-76,43,8,10,0,2)
 for y in(-17,17):
  for z in(-91,-61):
   drum('Uvetta',grape,-399,y,z,10,9,0,14,1,2)
   oval('Chicco',grape,-405,y,z,12,9,9,2,n=8,t=5,jitter=.12)
 tramoggia(copper,-123,-49,57,grape)
 for s in [-1,1]:
  pipe('Manovella',steel,[(-148,s*41,-92),(-151,s*65,-94),(-225,s*68,-88),(-237,s*39,-81)],3.8)
  for j in range(7):
   drum('Dentatura',brass,-190+j*21,s*43,-111,6,11,1,8,1.1)
 badge('UVETTA',-99,-46,-75,108,26,cream,green)
 # Confezione che si alza e si rovescia durante la ricarica.
 box('Scatola',cream,-105,-126,-137,54,61,99,5,part=3)
 box('Carta stampata',grape,-105,-126,-118,56,62,41,2,part=3)
 back('UVETTA',white,-76.7,-126,-118,14,3)
 for s in [-1,1]:box('Lembo',paper,-105+21*s,-126,-79,23,59,3,1,(0,-s*.58,0),3)
 for j in range(11):oval('Chicco in caduta',grape,-108+rng.uniform(-9,9),-126+rng.uniform(-12,12),-83+j*6,5,4,6,3,n=8,t=4,jitter=.12)
def fionda():
 turn('Radice',elm,0,0,-228,[(0,17),(5,22),(18,23),(65,19,19,-8),(103,22,21,-13),(132,26,25,-15)],16,.06)
 for j in range(5):
  tor('Presa cuoio',leather,-5,0,-197+j*11,21,6,2,n=14,jitter=.073)
 for s in (-1,1):
  trim('Ramo',elm,(-18,0,-111),(-24,s*61,-24),19,0,14)
  trim('Forca',elm,(-24,s*61,-24),(-33,s*82,56),17,0,14)
  oval('Nodo',walnut,-20,65*s,-23,18,19,22)
  wrap(-33,s*82,48,18,20,axis=2,col=red)
  drum('Brunitura',brass,-33,s*82,58,19.5,7,2,14,1)
  for h in (0,9):
   trim('Elastico',yellow,(-29,s*82,42+h),(66,s*22,-24+h),4.7,2,10)
 box('Borsello',leather,67,0,-18,9,61,35,4,rot=(0,.01,0),part=1,s=2)
 for s in (-1,1):drum('Occhiello',brass,72,24*s,-17,4,1,0,10,part=1)
 back('LUCO',paper,72,0,-19,9,1)
 oval('Cece',crumb,49,0,-18,14.2,15,13,1,n=16,t=7,jitter=.11)
 oval('Germoglio',golden,45,4,-6,5,4,6,1)
def biscotto(x,y,z,part=1,rot=0):
 turn('Cantuccio',golden,x,y,z,[(-11,33,16),(-10,39,20),(2,42,21),(9,37,18),(13,23,13),(14,11,6)],14,.068,(0,rot,0),part)
 for a in [-21,8,22]:
  oval('Mandorla',crumb,x+a,y+rng.uniform(-5,5),z+9.65-a*rot,8,5,4,part,(0,rot,.53),9,4)
def cantucci():
 handle(walnut)
 box('Avancorpo',copper,-74,0,-80,213,105,71,9,s=2)
 for s in(-1,1):
  y=s*34
  drum('Cannolo',walnut,-203,y,-76,34,230,0,24,3)
  for x in(-95,-156,-254,-305):
   hoop('Anello',brass,x,y,-76,36,6,14)
  drum('Biscottiera',iron,-317,y,-76,27,7,0,20,1)
  for j in range(3):biscotto(-204+83*j,y,-36,1,(j-1)*.084)
  trim('Sponda',green,(-270,y+s*22,-25),(9,y+s*22,-27),5)
  for j in range(4):trim('Ringhiera',green,(-263+j*88,y+s*22,-27),(-263+j*88,y+s*22,-69),3)
 for x in (-72,-84,-96):
  box('Cerniera',leather,x,0,-126,6,105,9,3)
 box('Calcio',green,49,0,-82,49,106,79,9)
 box('Coperchio',cream,72,0,-82,9,91,68,4)
 back('CANTUCCI',red,76.65,0,-68,17)
 back('DAL  1923',green,76.65,0,-91,11)
 box('Pompa',elm,-197,0,-116,115,121,33,8,part=2)
 for j in range(7):box('Costa',walnut,-243+j*15,0,-124,6,123,22,3,part=2)
 for s in (-1,1):screw(-114,s*55,-78,5)
def ruota(x,y,z,r,h,c,m,part=1):
 turn('Forma',c,x,y,z,[(-h/2,r*.89),(-h/2+2,r*.975),(-h/2+11,r),(h/2-11,r),(h/2-2,r*.97),(h/2,r*.88)],42,.012,part=part)
 for j in [-1,1]:tor('Bordo',m,x,y,z+j*(h/2-6),r*.963,4.7,2,part,36,.022)
 for i in range(32):
  ang=i*pi/16
  box('Sigillo del caseificio',m,x+r*cos(ang),y+r*sin(ang),z,1.77,5,17,0,rot=(.21,0,ang),part=part)
def pecorino():
 x=-43;z=-84
 ruota(x,0,z,103,86,rind,baked)
 drum('Sigillo di carta',cream,x,0,z+43,74,1.4,2,44,.5,1)
 for r in (68,62):tor('Bordino',green,x,0,z+43.82,r,1.14,2,1,40)
 top('PECORINO',green,x+14,0,z+44.1,21,1);top('MUGELLO',ruby,x+32,0,z+44.15,12,1)
 for v in [-.45,0,.45]:
  oval('Vello',white,x-17,28*v,z+44.6,11,13,2.5,1,n=12,t=6)
 oval('Muso',ink,x-19,23,z+45,13,6,2.7,1)
 for y in(-16,11):box('Pecorella',ink,x-7,y,z+44.5,8,3,1.13,part=1)
 for i in range(7):
  a=i*pi*2/7;oval('Timbro',red,x+54*cos(a),54*sin(a),z+44,3,2.24,.6,1,n=7,t=4)
def balestra():
 handle(walnut)
 loft('Noce',elm,[(-351,-49),(-232,-61),(-85,-58),(-40,-64),(108,-67),(137,-82),(134,-134),(-98,-112),(-355,-92)],56,r=5)
 box('Canale',walnut,-149,0,-52,439,47,24,5)
 for s in (-1,1):
  nodes=[(-344,0,-72),(-344,s*72,-75),(-316,s*161,-81),(-267,s*239,-86),(-252,s*251,-79)]
  pipe('Flettente',walnut,nodes,12)
  for a,b in zip(nodes,nodes[1:]):trim('Lamella',brass,(a[0],a[1],a[2]+11),(b[0],b[1],b[2]+11),3.1)
  drum('Puleggia',iron,-252,s*251,-72,23,29,2,16,2,2)
  drum('Perno',brass,-252,s*251,-56,7,9,2,12,1,2)
  trim('Corda',thread,(-251,s*269,-56),(-26,0,-34),2.6,2)
  trim('Guida',steel,(-344,16*s,-38),(9,s*16,-38),4)
  for x in (-269,-121,-27,95):screw(x,s*29,-81,4.8)
  for j in range(2):filone(-161,s*(37+23*j),-94,307,9.7,0)
  for x in [-265,-113]:box('Faretra',leather,x,s*45,-95,11,58,31,3,part=0)
 filone(-247,0,-29,412,12,1)
 wrap(-358,0,-29,12,7,part=1)
 for s in(-1,1):box('Piuma tricolore',green if s==1 else red,-81,s*13,-26,63,15,3,1,rot=(s*.69,0,0),part=1)
 box('Piastra',brass,134,0,-99,9,51,58,4)
 back('G',ruby,139,0,-96,29)
 badge('GRISSINI',-51,-30,-80,76,18)


def prosciutto():
 # Pezzo ricurvo con coppa marmorizzata, cotenna, osso e laccio.
 trim('Gambo',crumb,(73,0,-166),(-145,0,-61),24,1,16)
 for s in (-1,1):oval('Osso',flour,67,13*s,-167,33,21,21,1,n=16,t=7,jitter=.055)
 turn('Cotenna',skin,-170,0,-83,[(-172,35,45,-29),(-151,77,81,-21),(-124,86,96,-9),(-70,96,109),(-16,95,97), (45,72,77,1),(89,57,51,12),(125,41,39,29),(162,29,33,43),(196,21,23,61)],26,.054,(0,pi/2,0),1)
 oval('Taglio',fat,-210,-69,-84,118,37,92,1,(0,-.08,-.07),24,11,.041)
 oval('Fetta',ham,-211,-78,-85,108,33,81,1,(0,-.06,-.07),24,9,.039)
 for i in range(19):
  u=i*2.3999;h=sqrt(i/19)*.83
  oval('Venatura',meat if i%3 else fat,-211+99*h*sin(u),-79-32*sqrt(1-h*h),-85+80*h*cos(u),13,2,3,1,(0,sin(u)*.6,0),9,4)
 for i in range(6):
  o=tor('Spago',thread,-46+i*8,0,-117-3*i,42-1.47*i,3.3,0,1,18,.15)
  o.rotation_euler[1]=1.18
 pipe('Laccio',thread,[(16,14,-163),(71,42,-189),(154,6,-165),(159,-13,-121),(125,-24,-109),(61,-20,-176)],3.28,1,8)
 box('Marchio',cream,-143,-104,-89,69,13,24,2,part=1)
 letter('STAGIONATO',ruby,-143,-110.7,-89,9.5,part=1)
def ribollita():
 handle(ebony)
 pot=turn('Casseruola',copper,-127,0,-167,[(0,77),(9,92),(22,101),(99,113),(112,114),(116,107),(94,104)],29,part=1)
 for u,r in [(-146,101),(-59,113),(-57,114)]:tor('Orlo',steel,-127,0,u,r,3.5,2,1)
 drum('Zuppa',olive,-127,0,-65,105,13,2,32,1,1)
 for i in range(42):
  a=i*2.3996;r=sqrt(i/42)*97
  x=-127+r*cos(a);y=r*sin(a)
  if i%2:
   box('Crostino',golden if i%3 else peach,x,y,-54,17,13,10,3,(a*.11,0,a),1)
  else:oval('Cavolo nero',sage if i%3 else fagiolo,x,y,-57,8,14,7,1,(.65,.51,a),9,4,.13)
 turn('Coperchio',sage,-127,0,-41,[(0,116),(6,116),(10,101),(17,66),(19,21)],26,part=2)
 oval('Pomello',black,-127,0,-13,23,22,14,2)
 for s in(-1,1):
  pipe('Presa',black,[(-174,s*90,-88),(-171,s*134,-75),(-87,s*135,-75),(-83,s*90,-88)],9,1)
 trim('Mestolo',walnut,(-277,0,-33),(-177,0,-147),12)
 oval('Coppa',elm,-276,0,-34,45,39,23,0,(0,.91,0))
 pipe('Conduzione',steel,[(-36,-48,-94),(28,-59,-80),(45,-21,-96),(19,-18,-120)],8)
 dial(39,0,-83,31)
 badge('RIBOLLITA',-135,-111,-103,89,28,cream,red,1)
def salame():
 turn('Salame',skin,-103,0,-75,[(-189,1),(-177,30),(-160,38),(-120,39),(-57,42),(23,41),(96,39),(163,37),(176,20),(181,6)],22,.082,(0,1.922,0))
 for j in range(14):
  a=-156+j*23
  o=tor('Retina',thread,-103+a*.94,0,-75-a*.344,40 if j not in (0,1,12,13)else 38,1.83,0,0,18,.103)
  o.rotation_euler[1]=1.922
 for j in range(7):
  a=j*2*pi/7
  trim('Rete',thread,(-247+13*cos(a),38*sin(a),-24+35*cos(a)),(45+13*cos(a),38*sin(a),-128+35*cos(a)),1.16)
 for s in(-1,1):
  trim('Fiocco',thread,(63,0,-135),(87,s*29,-147),1.95)
  oval('Estremità',ham,67,0,-137,16,21,18,2,n=12,t=6,jitter=.12)
 band=drum('Collare',cream,-172,0,-50,44,61,0,22,1)
 band.rotation_euler[1]=1.922
 letter('SALAME',ruby,-172,-44.3,-50,13,(pi/2,.35,0))
def fagioli():
 handle(green)
 box('Canna di bambù',sage,-76,0,-88,206,73,65,12,s=2)
 for k in (-135,-37,19):
  box('Anello',brass,k,0,-88,6,76,68,3)
 drum('Macinino',iron,-226,0,-87,25,161,0,18,3)
 for i in range(7):tor('Spira',copper,-181-i*16,0,-87,26,4,0,2,18)
 for s in[-1,1]:
  pipe('Staffa',cream,[(-26,32*s,-97),(-86,57*s,-102),(-198,37*s,-111),(-235,23*s,-94)],6.4)
  screw(-93,45*s,-73,4)
 for x in[-231,-261,-286]:hoop('Boccola',green,x,0,-87,36,6,12)
 box('Presa',walnut,-185,0,-128,89,58,33,9)
 tramoggia(red,-61,-64,45,fagiolo)
 drum('Barattolo',cream,-61,0,-21,46,35,2,20,2,1)
 box('Stampa',green,-12,0,-21,4,72,25,1.4,part=1)
 back('BORLOTTI',white,-9.8,0,-21,14,1)
 badge('B R  12',-75,-38,-84,71,24,cream,green)
 drum('Disco',black,25,0,-92,31,11,0,16,1.5)
 for j in range(6):
  a=j*pi/3;oval('Fagiolo',fagiolo,33,21*cos(a),-92+21*sin(a),5,5,8,2,(a,0,0),10,5,.12)
 back('B',cream,30.7,0,-92,12)
def caffe():
 # Moka ottagonale, leva, piano tazzina e gruppo espresso.
 x=-89
 turn('Caldaia',steel,x,0,-205,[(0,65),(11,70),(89,49),(100,46)],8)
 turn('Corpo',cream,x,0,-106,[(0,46),(16,59),(88,73),(94,71)],8,part=1)
 tor('Ghiera',black,x,0,-101,48,7,2,1,16)
 turn('Coperchio',red,x,0,-12,[(0,79),(4,78),(9,58),(14,18)],8,part=2)
 oval('Perno',black,x,0,9,16,16,13,2)
 pipe('Bachelite',black,[(-31,0,-36),(22,0,-26),(46,0,-48),(30,0,-160),(13,0,-167),(-37,0,-145)],14,0,12)
 trim('Beccuccio',copper,(-130,0,-74),(-246,0,-28),21)
 tor('Ghiera',brass,-230,0,-34,21,5,0)
 oval('Espresso',coffee,-247,0,-27,12,18,20)
 pipe('Tubo',brass,[(-87,-59,-30),(-97,-83,-46),(-179,-83,-99),(-164,-85,-124)],4)
 trim('Stelo',brass,(-93,51,-61),(-17,57,-32),5)
 dial(-11,54,-23,22)
 badge('CAFFÈ',x,-65,-42,66,27,ruby,cream,1)
 drum('Valvola',brass,-90,-56,-145,9,16,1,10,2)
 box('Marchio',ruby,-87,-64,-166,36,9,23,3)
 letter('S',white,-87,-69,-166,19)


def chianti():
 x=-77
 turn('Fiasco di vetro',forest,x,0,-227,[(0,50),(15,78),(38,97),(89,104),(125,96),(169,67),(201,25),(280,23),(283,26),(291,25)],28,part=1)
 turn('Paglia',oak,x,0,-225,[(0,72),(12,82),(43,104),(82,107),(113,104),(128,97)],26,.033,part=1)
 for j in range(38):
  u=j*2*pi/38
  path=[(x+r*cos(u),r*sin(u),-225+k)for r,k in [(70,0),(82,10),(105,44),(109,83),(97,130)]]
  for a,b in zip(path,path[1:]):trim('Filo di paglia',paper if j%3 else thread,a,b,3.96,1,6)
 for j in range(3):tor('Orlo di paglia',thread,x,0,-104+j*5,102-2*j,4.2,2,1,26,.03)
 drum('Capsula',ruby,x,0,47,26,52,2,23,1.2,2)
 cork(x,0,67,22,2)
 for h in [24,55]:tor('Bordo dorato',brass,x,0,h,26,1,2,2,21)
 box('Anello',paper,31.0,0,-102,13,88,60,2,part=1)
 box('Stampa',ruby,38.3,0,-104,2,79,28,.77,part=1)
 back('CHIANTI',white,39.42,0,-104,19,1)
 back('D.O.C.',red,37.64,0,-82,9,1)
 box('Carta stampata',ruby,x,-108,-129,74,9,51,2,part=1)
 letter('LUCO',cream,x,-112.8,-129,20,part=1)
def parmigiano():
 # Rotella da banco con maniglie in cuoio, crosta punzonata e timbro.
 x=-126;z=-80;r=164
 drum('Crosta',rind,x,0,z,r,103,0,54,8,1)
 for s in(-1,1):
  tor('Orlo',bread,x+s*47,0,z,r-6,6,0,1,48,.02)
  drum('Forma',cheese,x+53*s,0,z,146,4,0,48,1.6,1)
  y=s*68
  pipe('Presa',leather,[(-71,y,z+72),(-22,y,z+54),(-7,y,z+28),(-7,y,z-63),(-25,y,z-81),(-71,y,z-87)],14)
  for h in(-85,77):drum('Borchia',brass,-60,y,z+h,20,21,0,14,2)
 for j in range(48):
  k=j*2*pi/48
  for row in(-1,1):
   box('Puntinatura',baked,x+row*19,163.9*cos(k),z+163.9*sin(k),18,2,3.7,.4,(k,.48,0),1)
  oval('Poro',rind,-71,125*cos(k),z+125*sin(k),1.6,3.4,3.37,1,n=7,t=4)
 for radius in (104,111):tor('Timbro',skin,-70,0,z,radius,1.5,0,1,44)
 back('PARMIGIANO',skin,-70.23,0,-63,18,1)
 back('24',baked,-69,0,-107,42,1)
 back('MESI',skin,-69,0,-136,15,1)
def lampredotto():
 x=-54;z=-71
 turn('Rosetta inferiore',golden,x,0,z,[(-74,54,49),(-68,86,74),(-52,109,92),(-31,108,93),(-27,96,84)],32,.069,part=1)
 drum('Interno',crumb,x,0,z-24,97,11,2,26,2,1)
 for j in range(27):
  a=j*2.3999;rad=sqrt((j+1)/27)*95;X=x+cos(a)*rad;Y=sin(a)*rad
  oval('Lampredotto',rng.choice([ham,skin,baked,meat]),X,Y,z-7,28,17,17,1,(.1,sin(a),a),11,5,.19)
  oval('Salsa',pesto,X,Y,z+5.1,24,14,13,1,(0,.12,a+.5),10,5,.17)
  if j%2==0:
   dot=[(X+u*6,Y+sin(u*1.6)*6,z+sin(u*.84)*9)for u in range(-3,4)]
   for u,v in zip(dot,dot[1:]):trim('Nastro',fat,u,v,3.1,1,6)
 turn('Panino',bread,x,0,z,[(14,103,97),(22,108,101),(44,101,94),(57,83,81),(72,53,53),(73,13,13)],34,.035,part=1)
 for i in range(7):
  az=2*pi*i/7
  oval('Rosetta',golden,x+52*cos(az),52*sin(az),z+58,49,24,18,1,(0,.27,az),14,7,.09)
 oval('Corona',crumb,x,0,z+71,29,29,12,1,n=17,t=7,jitter=.108)
 sprinkles(x,0,z+32,94,92,51,[flour,crumb],46,1)
 tor('Aureola',brass,x,0,z+103,72,3.51,2,2,36)
 for j in range(9):
  a=j*2*pi/9
  oval('Stella',yellow,x+72*cos(a),72*sin(a),z+103,4.7,4.7,9.5,2,n=5,t=4)
 # Cartoccio, sigillo in ceralacca e tovagliolo.
 turn('Cartoccio',paper,x,0,z-92,[(0,55),(6,81),(31,116),(51,117),(53,116),(3,52)],12,.068,part=1,closed=True)
 box('Sigillo',ruby,59,0,z-61,7,72,35,3,part=1)
 back('PROIBITO',cream,62.78,0,z-60,14,1)
