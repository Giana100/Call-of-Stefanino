"""Collezione originale Luco. Sculture digitali per la visualizzazione, senza interni.
Eseguire in una sessione Blender dedicata. La scena corrente non viene sovrascritta.
"""
import bpy, bmesh, struct, zlib, base64, json, math, time, os
from mathutils import Vector, Euler, Matrix
from pathlib import Path
from math import sin,cos,pi,atan2,hypot,radians

# Tutti i punti sono nello spazio del rig artistico del gioco. L'asse lungo è X.
# I fondi sono opachi e pieni. I modelli descrivono solo l'involucro di scena.
U=.001
S=Path(globals().get('DEST', bpy.path.abspath('//Officina')))
S.mkdir(exist_ok=True,parents=True)
scene=bpy.data.scenes.new('Officina  •  Luco')
scene.unit_settings.system='NONE'
scene.world=bpy.data.worlds.new('Banco  •  luce diffusa')
scene.world.use_nodes=True
wn=scene.world.node_tree.nodes.get('Background')
wn.inputs[0].default_value=(.51,.59,.68,1)
wn.inputs[1].default_value=.34
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.render.engine='CYCLES'
scene.cycles.samples=8
scene.cycles.use_denoising=True
scene.cycles.max_bounces=3
scene.cycles.diffuse_bounces=1
scene.cycles.glossy_bounces=2
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGB'
scene.render.film_transparent=False
group=bpy.data.collections.new('01  •  Collezione')
scene.collection.children.link(group)
studio=bpy.data.collections.new('02  •  Studio')
scene.collection.children.link(studio)
stats=[]
mats={}
palette=[]
def linear(h):
 return tuple(pow((int(h[j:j+2],16)/255+.055)/1.055,2.4) if int(h[j:j+2],16)>10 else int(h[j:j+2],16)/(255*12.92) for j in (0,2,4))
def mat(name,hex,metal,rough,style=0):
 idx=len(palette)
 palette.append([hex,round(metal*255),round(rough*255),style])
 ma=bpy.data.materials.new(name)
 ma.diffuse_color=(*linear(hex),1)
 ma.metallic=metal
 ma.roughness=rough
 ma.use_nodes=True
 nodes,link=ma.node_tree.nodes,ma.node_tree.links.new
 shader=nodes.get('Principled BSDF')
 shader.inputs['Base Color'].default_value=ma.diffuse_color
 shader.inputs['Metallic'].default_value=metal
 shader.inputs['Roughness'].default_value=rough
 if style==6:
  shader.inputs['Transmission Weight'].default_value=.90
  shader.inputs['IOR'].default_value=1.1
  shader.inputs['Alpha'].default_value=.26
  ma.diffuse_color=(*linear(hex),.23)
 else:
  def node(kind,x,y):
   o=nodes.new('ShaderNode'+kind);o.location=x,y;return o
  coord=node('TexCoord',-1370,70)
  mul=node('VectorMath',-1180,20);mul.operation='MULTIPLY'
  mul.inputs[1].default_value={1:(48,1300,850),2:(205,430,420),3:(6,194,109),4:(160,120,70),5:(12,12,12)}.get(style,(29,50,48))
  link(coord.outputs['Object'],mul.inputs[0])
  noise=node('TexNoise',-940,45);noise.inputs['Scale'].default_value=1.0
  noise.inputs['Roughness'].default_value=.68
  noise.inputs['Detail'].default_value=5.5
  noise.inputs['Distortion'].default_value=.69 if style==3 else .13
  link(mul.outputs[0],noise.inputs['Vector'])
  ramp=node('ValToRGB',-670,70)
  amp={1:.33,2:.18,3:.92,4:.5,5:.15}.get(style,.38)
  for t,v in enumerate([1-amp,1+amp]):
   e=ramp.color_ramp.elements[t]
   e.color=tuple(min(1.,c*v)for c in linear(hex))+(1.,);e.position=.27+.46*t
  link(noise.outputs['Fac'],ramp.inputs[0])
  edge=node('Attribute',-650,300);edge.attribute_name='Patina'
  mix=node('MixRGB',-270,130)
  link(edge.outputs['Fac'],mix.inputs[0])
  link(ramp.outputs[0],mix.inputs[1])
  mix.inputs[2].default_value=(*linear('a09782' if style in [3,4] else 'a8a69d'),1)
  # Una seconda frequenza spezza l'uniformità dei fianchi e sfuma l'usura.
  fine=node('TexNoise',-890,-450)
  fine.inputs['Scale'].default_value=1550 if style!=4 else 650
  fine.inputs['Roughness'].default_value=.77
  fine.inputs['Detail'].default_value=2
  link(coord.outputs['Object'],fine.inputs['Vector'])
  freq=node('ValToRGB',-625,-530)
  for j,shade in enumerate([.37,.89]):
   e=freq.color_ramp.elements[j];e.position=[.28,.68][j];e.color=(shade,shade,shade,1)
  link(fine.outputs['Fac'],freq.inputs[0])
  stipple=node('MixRGB',-46,-25);stipple.blend_type='MULTIPLY'
  stipple.inputs[0].default_value=.83 if style!=5 else .18
  link(mix.outputs[0],stipple.inputs[1]);link(freq.outputs[0],stipple.inputs[2])
  shader.location=(204,235);nodes.get('Material Output').location=(552,234)
  link(stipple.outputs[0],shader.inputs['Base Color'])
  variation=node('MapRange',-140,-350);variation.inputs[3].default_value=rough*.56;variation.inputs[4].default_value=min(1,rough*1.46)
  link(noise.outputs['Fac'],variation.inputs[0]);link(variation.outputs[0],shader.inputs['Roughness'])
  bump=node('Bump',-285,-235)
  bump.inputs['Strength'].default_value=.22 if style!=3 else .34
  bump.inputs['Distance'].default_value=.00008 if style!=5 else .000015
  link((noise if style in [1,3] else fine).outputs['Fac'],bump.inputs['Height'])
  link(bump.outputs['Normal'],shader.inputs['Normal'])
 mats[idx]=ma
 return idx

ink=mat('Nero profondo','141519',.20,.55)
rubber=mat('Gomma vulcanizzata','252626',.07,.79,2)
coal=mat('Composito bruno','363735',.12,.69,2)
iron=mat('Ghisa brunita','383c3e',.66,.48,1)
steel=mat('Acciaio satinato','606464',.69,.39,1)
nickel=mat('Bordo consumato','8c8d86',.74,.32,1)
blued=mat('Brunitura fredda','262b30',.79,.38,1)
brass=mat('Ottone ossidato','9b7945',.68,.53,1)
walnut=mat('Noce toscano','784631',.03,.52,3)
elm=mat('Olmo stagionato','946244',.03,.54,3)
ebony=mat('Noce scuro','4c3024',.04,.48,3)
oak=mat('Rovere','ad7551',.02,.44,3)
linen=mat('Fettuccia ruvida','817559',0,.89,4)
leather=mat('Cuoio','583d2f',.01,.72,3)
thread=mat('Filo cerato','b29e78',.02,.72,4)
stencil=mat('Tampografia avorio','cecaba',.11,.56,5)
paint=mat('Vernice rossa','9a4030',.1,.57)
glass=mat('Vetro neutro','7f9c9c',.08,.16,6)
olive=mat('Oliva','555441',.23,.64)
dust=mat('Pietra','a18e71',.16,.66)
slate=mat('Ardesia','4b5356',.35,.60)
moss=mat('Muschio','414c43',.24,.58)
ash=mat('Cenere','696861',.25,.67)
clay=mat('Terra','826746',.19,.65)
matte=mat('Vernice di grafite','303231',.19,.61)
tape=mat('Nastro in tela','48463c',.04,.77,4)
oxide=mat('Tracce di ossido','75442d',.35,.68,4)
board=mat('Fondale','202728',.0,.94,5)
# I modelli condividono un alfabeto formale. Tagli laterali, colori, rivestimenti,
# curve e profili variano per ciascuno, anche all'interno della stessa famiglia.
catalogue=[
 ('Argine',olive,coal,0,0,0),
 ('Vico',iron,matte,1,1,1),
 ('Rondine',moss,rubber,2,2,2),
 ('Saetta',iron,walnut,3,3,3),
 ('Falco',dust,coal,4,4,4),
 ('Grecale',slate,tape,5,5,1),
 ('Orma',ebony,iron,6,6,3),
 ('Astore',matte,iron,7,7,2),
 ('Selce',clay,dust,8,8,0),
 ('Nibbio',blued,ebony,9,9,5),
 ('Atlante',olive,moss,10,10,4),
 ('Caligo',dust,clay,11,11,5),
 ('Il Fornaio',walnut,ebony,12,12,1),
 ('Conto Aperto',matte,brass,13,13,0),
 ('Ultima Corsa',elm,blued,14,14,3)]
# Cache per forma e materiale. Le normali dei biselli restano separate sulla
# superficie piana, così le luci non incurvano i fianchi durante l'ispezione.
cache={}
def geom(key,vs,fs,bevel=0,segments=1):
 if key in cache:return cache[key]
 me=bpy.data.meshes.new('Superficie')
 bm=bmesh.new()
 verts=[bm.verts.new(Vector(v)*U) for v in vs]
 bm.verts.ensure_lookup_table()
 for face in fs:
  bm.faces.new(tuple(verts[i]for i in face))
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 layer=bm.faces.layers.float.new('Patina')
 if bevel:
  res=bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bevel*U,segments=segments,profile=.5,affect='EDGES',clamp_overlap=True)
  for f in res['faces']: f[layer]=.095
 bm.normal_update();bm.to_mesh(me);bm.free();me.update()
 me.calc_loop_triangles()
 cache[key]=me
 return me

def attach(me,label,m,pos=(0,0,0),rot=(0,0,0),part=0,scale=(1,1,1)):
 ob=bpy.data.objects.new(label,me)
 stage.objects.link(ob)
 ob.parent=root
 ob.location=Vector(pos)*U
 ob.rotation_euler=Euler(rot)
 ob.scale=scale
 if not me.materials: me.materials.append(mats[m])
 ob.material_slots[0].link='OBJECT'
 ob.material_slots[0].material=mats[m]
 ob['superficie']=m
 ob['gruppo']=part
 objs.append(ob)
 return ob

def box(label,m,x,y,z,a,b,c,r=0,rot=(0,0,0),part=0,s=1):
 key=('b',a,b,c,r,s)
 me=cache.get(key)
 if me is None:
  v=[(a*i/2,b*j/2,c*k/2)for i in (-1,1)for j in (-1,1)for k in (-1,1)]
  me=geom(key,v,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,3,7,5)],min(r,min(a,b,c)*.46),s)
 return attach(me,label,m,(x,y,z),rot,part)
def loft(label,m,profile,depth,y=0,r=1,part=0,tilt=0,center=(0,0,0)):
 # Profilo disegnato in XZ. Ogni campione può portare una profondità diversa.
 key=('p',tuple(profile),depth,r,tilt)
 me=cache.get(key)
 if me is None:
  n=len(profile)
  v=[(p[0],k*(p[2] if len(p)>2 else depth)/2+p[1]*tilt,p[1])for k in [-1,1]for p in profile]
  f=[tuple(range(n)),tuple(range(n,2*n))]
  f.extend((j,(j+1)%n,(j+1)%n+n,j+n)for j in range(n))
  me=geom(key,v,f,r)
 return attach(me,label,m,(center[0],center[1]+y,center[2]),part=part)

def drum(label,m,x,y,z,r,d,axis=0,n=16,bevel=0,part=0,ratio=1):
 key=('d',r,d,n,bevel,ratio)
 me=cache.get(key)
 if me is None:
  v=[(j*d/2,r*cos(2*pi*i/n),ratio*r*sin(2*pi*i/n))for j in [-1,1]for i in range(n)]
  f=[tuple(range(n)),tuple(range(n,n*2))]
  f.extend((i,n+i,n+(i+1)%n,(i+1)%n)for i in range(n))
  me=geom(key,v,f,bevel)
 rot=[(0,0,0),(0,0,pi/2),(0,pi/2,0)][axis]
 return attach(me,label,m,(x,y,z),rot,part)

def frame(label,m,x,y,z,w,h,d,border,form=0,part=0):
 key=('f',w,h,d,border,form)
 me=cache.get(key)
 if me is None:
  v=[]
  for t in [0,border]:
   a=w*.5-t;b=h*.5-t
   if form in [0,1,3]:
    r=min(a,b)*(.52 if form==0 else .26 if form==1 else .78)
    row=[(k*(a-r)+r*cos(i*pi/2+j*pi/8),l*(b-r)+r*sin(i*pi/2+j*pi/8))for i,(k,l)in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)])for j in range(5)]
   else:
    row=[(a*cos(i*pi/16),b*sin(i*pi/16))for i in range(32)]
   v.extend((xx,u,vv)for xx in [-d*.5,d*.5] for u,vv in row)
  n=len(row)
  f=[]
  for i in range(n):
   j=(i+1)%n
   for a,b in [(0,n),(n,3*n),(3*n,2*n),(2*n,0)]:
    f.append((a+i,a+j,b+j,b+i))
  me=geom(key,v,f)
 return attach(me,label,m,(x,y,z),part=part)

def trim(label,m,a,b,r,part=0,n=8):
 v=Vector(b)-Vector(a)
 p=(Vector(a)+Vector(b))*.5
 o=drum(label,m,*p,r,round(v.length,3),0,n,part=part)
 o.rotation_euler=v.to_track_quat('X','Z').to_euler()
 return o
def button(x,y,z,side=1,rr=3.45,axis=1,col=steel):
 v=Vector((x,y,z));offset=Vector((0,0,0));offset[axis]=side
 drum('Bottone  •  incavo',ink,*v,rr*1.35,1.5,axis,12)
 drum('Bottone',col,*(v+offset*.98),rr,1.25,axis,10,.3)
 drum('Sigillo',ink,*(v+offset*1.62),rr*.43,.23,axis,6)

def stitch(x,y,z,n,step=6,dir=0):
 for i in range(n):
  if dir==0: box('Cucitura cerata',thread,x+i*step,y,z,step*.55,.51,.74)
  elif dir==1: box('Cucitura cerata',thread,x,y,z-i*step,.7,.56,step*.57)
  else:box('Cucitura cerata',thread,x,y+i*step,z,step*.57,.53,.62,(0))

def seal(x,y,z,code):
 # Marcatura di inventario a pittogrammi, senza testo variabile né pannelli luminosi.
 sgn=1 if y>0 else -1
 box('Targa in metallo',iron,x,y,z,43,2,13,1)
 box('Serigrafia',ink,x,y+sgn*1.08,z,38,.26,10)
 for i in range(13):
  h=(code*37+91+i*13)%11
  box('Incisione',nickel if h%3 else stencil,x-15+i*1.4,y+sgn*1.27,z,.41+(h%3)*.24,.18,6 if h%4 else 4)
 for t in range(3):
  box('Contrassegno',stencil,x+5+4*t,y+sgn*1.29,z,1.7,.2,5-((code>>t)&1)*2,0,(0,.22,0))
def soft(label,m,x,y,z,length,width,height,r=3):
 return box(label,m,x,y,z,length,width,height,r,s=2)
def webbing(x,span,h,w,z,matr=linen,n=2):
 # Fascia in tela con orli e cuciture laterali.
 soft('Fascia in tela',matr,x,0,z,span,w,h,4)
 for d in [-1,1]:
  box('Orlo',tape,x+d*(span/2-3),0,z,2,w+1,h+1,.9)
  stitch(x-4,d*(w*.5+.08),z+.3*h,int(h/9),6,1)
def eye(style):
 # Finestre ottiche fittizie del modello di scena. La trasparenza è separata.
 a,b,length,t,form=[
  (63,60,39,6,0),(48,47,19,4,1),(54,51,26,4,3),(59,59,56,6,2),
  (52,46,23,4,0),(67,67,63,6,2),(50,50,34,5,2),(62,60,37,6,1),
  (55,53,27,5,0),(55,55,46,5,2),(63,62,43,6,3),(70,70,79,6,2),
  (47,47,22,4,3),(65,60,41,6,0),(68,68,71,6,2)][style]
 eyecol=blued if style in [3,6,9,11,12,14]else iron if style in [1,5,10]else matte
 w0=length+9
 # Base scura raccordata alla sagoma superiore.
 box('Base del telaio',ink,0,0,-36,w0+14,47,12,2)
 box('Collare',eyecol,0,0,-29,w0,42,16,2)
 for k in [-1,1]:
  box('Morsetto di scena',steel if k==-1 else iron,0,k*22,-35,w0-4,4,8,1)
  for dx in [-1,1]:
   button(dx*(w0*.36),k*24,-35,k,2.2)
 frame('Finestra  •  finitura satinata',eyecol,0,0,0,a,b,length,t,form)
 for k in [-1,1]:
  frame('Labbro in gomma',rubber,k*(length/2),0,0,a-2,b-2,3.7,t-1.6,form)
  frame('Bordo brunito',steel,k*(length/2+.55),0,0,a+.8,b+.8,1.55,1.35,form)
  frame('Risalto esterno',coal if style%2 else rubber,k*(length/2-3),0,0,a+2.2,b+2.2,4.5,2.1,form)
  if form!=2:
   box('Fianco del telaio',eyecol,0,k*(a/2-1),-5,length-3,5,b*.37,2)
   for dx in [-1,1]: button(dx*(length*.236),k*(a*.5+1.8),-6,k,2.2)
  else:
   for j in [0,1,2]:frame('Zigrinatura fine',iron,k*(length/2-7-j*2),0,0,a+1,b+1,1.25,1.5,2)
 if form==2:
  drum('Protezione superiore',iron,2,0,b/2+2.5,11.5,9,2,18,1)
  drum('Rilievo della protezione',rubber,2,0,b/2+7.5,11.6,3,2,16,.65)
  for j in range(12):
   ang=j*pi/6
   box('Bordo rigato',coal,2+11.3*cos(ang),11.3*sin(ang),b/2+7.4,1.4,2,2.7,0,(0,0,ang))
  drum('Cupola laterale',iron,0,-a/2-2,1,12,10,1,16,1)
  drum('Cupola laterale',rubber,0,-a/2-8,1,12,5,1,16,.85)
  box('Traccia di vernice',stencil,0,-a/2-10.37,1,9,.55,1.2,0,(0,.51,0))
 else:
  drum('Tappo di scena',rubber,-1,-a*.5-3,-7,8,7,1,12,.7)
  button(-1,-a*.5-6,-7,-1,4.7,col=iron)
 # Lo schermo fisico è vetro opaco a bassissima densità in gioco.
 drum('Vetro',glass,0,0,0,a*.5-t+1,.6,0,32,0,3,ratio=(b-2*t+2)/(a-2*t+2))
 for k in [-1,1]:
  box('Punto di vernice',stencil,length*.5+1.85,k*a*.22,(-.391*b if form==2 else -b*.5+4),1.25,3,1.45,.25)
def spine(i,p,q,length,tail,small):
 x0=-169 if small else -236
 z0=-41
 # Matrice centrale, suddivisa in zone di vernice con pieghe ben leggibili.
 high=i in [4,7,8,10,13]
 antique=i in [3,6,9,12,14]
 r1=[36,31,33,32,36,32,31,33,37,30,39,32,30,40,32][i]
 height=[-112,-101,-106,-104,-111,-106,-101,-110,-122,-102,-122,-108,-99,-119,-101][i]
 loft('Scocca centrale',iron if antique else p,[(x0,-61),(x0+13,z0-2),(40,z0-2),(67,-47),(78,-56),(78,-86),(54,height+8),(-25,height),(-88,height-3),(x0+7,-94)],r1*2,r=4)
 box('Nervatura superiore',blued if antique else iron,(x0+62)/2,0,-43,62-x0,46,10,2)
 # Bande spezzate e serigrafie di un vecchio equipaggiamento da campo.
 for j in range(0,8 if small else 13):
  xj=-47-j*12
  box('Dorso  •  nervatura',iron,xj,0,-37,7,46,4,.8)
 if not small:
  box('Dorso  •  raccordo',blued,64,0,-44,62,42,8,1.4)
  for j in range(6): box('Dorso  •  dentellatura',steel if j==1 else iron,41+j*10,0,-39,6,43,4,.7)
 box('Giunto posteriore',blued,67,0,-69,42,2*r1-3,51,6,part=2)
 for k in [-1,1]:
  if high:
   loft('Guancia incassata',rubber,[(-134,-54),(-35,-52),(-18,-67),(-25,-87),(-97,-87),(-125,-76)],3,k*r1,1)
   loft('Inserto laterale',iron,[(-127,-57),(-38,-56),(-30,-66),(-33,-78),(-118,-74)],4,k*(r1+1.3),.6)
   for j in range(4):
    box('Segno di fusione',ink,-111+j*14,k*(r1+3.5),-65,8,.9,5,.3)
  else:
   soft('Inserto scuro',ink,-75,k*(r1-.6),-63,105,3,17,1.2)
   box('Profilatura',steel if k<0 else blued,-69,k*(r1+1),-62.4,85,1.5,6,.6,part=2)
   for j in [-1,1]:box('Bordo laterale',iron,-73,k*r1,-63+j*10,113,4.2,3.4,1)
  # Impronte delle fusioni e minuscole scritte d'inventario.
  if not high:
   trim('Filo di giunzione',blued,(-123,k*(r1-.1),-82),(-78,k*(r1-.1),-82),1.15)
   for u in range(7):
    box('Riga di lettura',nickel,-118+4*u,k*(r1+.2),-85,1,.9,2+(u%3==0)*1.5)
  for dx in [0,1]:
   box('Cornicetta brunita',blued,7,k*(r1+.22),-68-dx*24,45,1.6,1.5,.4)
  button(-14,k*r1,-84,k,4.1,col=iron)
  button(45,k*r1,-62,k,3.7)
  button(-135,k*r1,-80,k,2.9)
  box('Protezione',rubber,7,k*r1,-56,32,5,8,1.7)
  for j in range(4):box('Scanalatura',iron,-2+j*5.6,k*(r1+2.4),-56,2,.95,6,.26)
  seal(22,k*(r1-.2),-82,i+1)
  # Dischetti dipinti, non emittenti.
  drum('Segno colorato',paint if k<0 else stencil,-18,k*(r1+.4),-70,1.8,1,1,10)
  box('Tratto avorio',stencil,30,k*(r1+.15),-75,6,1.5,1.15)
  if not small:
   loft('Rinforzo laterale',p if high else iron,[(-221,-56),(-165,-56),(-150,-85),(-204,-91),(-220,-82)],5,k*r1,.85)
   for j in range(3):
    box('Incavo',ink,-201+j*14,k*(r1+2.6),-71,6,.9,17,.35,(0,-.34,0))
  # Corpo del fermaglio da animare, senza schermo né LED.
 box('Sede della tessera',rubber,-45,-r1,-89,48,12,32,3)
 box('Piastrina mobile',iron,-45,-r1-8,-89,42,9,28,3,part=1)
 for k in [-1,1]:
  button(-5,k*r1,-95 if high else -90,k,2,col=steel)
 box('Inserto gommato',q if antique else coal,-45,-r1-13,-89,33,3,19,1.2,part=1)
 for j in range(4):
  box('Presa sulla tessera',rubber,-56+j*7,-r1-14.7,-89,2,1.6,15,.55,part=1)
 # Base della mano del personaggio e fascetta di comfort.
 gripcol=q if antique else coal if i%3 else rubber
 loft('Presa arrotondata',gripcol,[(-8,-99),(34,-94),(42,-114),(65,-190),(63,-204),(18,-205),(11,-185),(5,-134),(-10,-119)],43,r=5)
 for k in [-1,1]:
  loft('Guaina della presa',leather if antique else rubber,[(0,-126),(38,-121),(57,-188),(18,-191)],4,k*21,1.5)
  for j in range(6):
   box('Impronta trasversale',gripcol,21+j*2.65,k*23,-133-j*9,31,2.4,3,.55,(0,.09,0))
  button(31,23*k,-175,k,2.6,col=iron)
 box('Fondo antiscivolo',rubber,41,0,-202,53,46,10,3,(0,-.04,0))
 # Elemento grafico chiuso tra i due appoggi.
 loft('Ponte scuro',iron,[(-87,-100),(9,-97),(8,-121),(-5,-136),(-55,-135),(-82,-124)],26,r=3)
 for k in [-1,1]:
  loft('Fondo della cavità dipinto',ink,[(-57,-108),(-6,-108),(-4,-121),(-13,-129),(-49,-129)],1.4,k*13,.5)
 if i in [1,4,6,9,12]:
  # Variante corta: l'appoggio è un'unica sella.
  loft('Appoggio anteriore',q if antique else rubber,[(-161,-92),(-104,-94),(-114,-141),(-136,-164),(-158,-162)],45,y=-12,r=6)
  for j in range(4): box('Risalto basso',iron,-137,-34,-115-j*9,33,2.6,3,.7)
 else:
  gx=-134 if small else -227
  loft('Supporto anteriore',q if antique else coal,[(gx-37,-89),(gx+38,-91),(gx+27,-118),(gx+14,-128),(gx+19,-178),(gx+11,-191),(gx-23,-186),(gx-26,-153),(gx-35,-134)],44,-17,4)
  for j in range(5):box('Impronta',rubber,gx-5,-17,-136-j*10,47,47,5,2.25)
  box('Piede morbido',rubber,gx-3,-17,-188,51,48,10,3)

def nose(i,p,q,L,short):
 # Varianti della silhouette anteriore dei prop. Le estremità sono sempre piene.
 x=-L
 overlap=-142 if short else -209
 shell=iron if i in [3,9,12,14]else p
 st=[89,38,60,102,49,114,62,68,33,85,64,154,43,54,122][i]
 a=x+st
 size=[16,19,16,13,20,17,25,18,21,15,24,18,16,21,14][i]
 # Chiusura opaca con bassorilievi. Nessuna cavità interna.
 drum('Sagoma cilindrica',blued,x+st*.5+8,0,-83,size,st+16,0,20,1)
 c=[14,21,15,17,25,24,29,18,24,13,23,38,12,28,14][i]
 drum('Incastro posteriore',iron,a+3,0,-83,size+6,18,0,16,2)
 drum('Bordo del fondello',iron,x+c/2,0,-83,size+2.6,c,0,16,1.4)
 drum('Fondo piatto',ink,x-.2,0,-83,size-1.5,.95,0,16)
 drum('Timbro opaco',blued,x-.68,0,-83,size*.6,.66,0,14)
 for j in range(2+(i%3)):
  drum('Modanatura',iron,x+c+6+j*6,0,-83,size+1.3,2.7,0,14)
 if i in [0,3,5,9,11,14]:
  drum('Ghiera',steel,a-20,0,-83,size+2.4,5,0,16,.65)
  box('Spalla',blued,a-14,0,-65,15,28,24,2)
  loft('Cresta',iron,[(a-21,-59),(a-17,-43),(a-5,-42),(a+1,-59)],16,r=1.6)
 a=max(a,x+21)
 mid=(a+overlap)/2
 span=overlap-a
 if i in [0,1,5,7,10]:
  wide=31 if i!=10 else 39
  loft('Guscio sfaccettato',shell,[(a,-59),(a+11,-46),(overlap+22,-44),(overlap+27,-94),(overlap+4,-113),(a+20,-111),(a,-94)],wide*2,r=4)
  for k in [-1,1]:
   box('Copertura rigata',rubber,mid+4,k*wide,-78,span-8,5.6,32,2.3)
   count=max(3,int((span-12)/17))
   for t in range(count):
    u=a+11+(span-14)*(t+.5)/count
    box('Flangia',p if i!=5 else slate,u,k*(wide+2.5),-79,11,5,29,1.6,(0,-.15 if i in [0,7]else .08,0))
    box('Scanalatura lunga',ink,u,k*wide,-54,10,1.5,6,.7)
   if i==7:
    box('Parafianco',iron,mid+9,k*(wide+4.5),-83,span*.58,4,22,1.4)
    for n in range(5):box('Zigrino',coal,mid-15+n*12,k*(wide+6.7),-83,6,1.9,19,.5)
   for t in [a+19,overlap]:button(t,k*wide,-100,k,2.7)
  box('Dorso',iron,mid,0,-46,span+9,40,9,2)
  for t in range(int(span/14)):
   box('Risalto',blued,a+t*14+6,0,-40,8,40,4,1)
  if i in [0,5,10]:
   webbing(a+span*.35,23+6*(i==10),76,2*wide+12,-78,linen if i==0 else tape)
 elif i in [3,6,9,12,14]:
  color=q if i in [3,9,12]else p
  loft('Rivestimento in legno',color,[(a,-75),(a+6,-57),(overlap+10,-57),(overlap+21,-98),(overlap+8,-114),(a+13,-108),(a-1,-92)],60,r=6)
  drum('Cucitura superiore',iron,mid+8,0,-54,14,span+18,0,16,1.5)
  if i in [3,12]:
   soft('Pannello in radica',color,mid,0,-55,span-19,47,25,6)
  for k in [-1,1]:
   box('Filetto scuro',leather,mid,k*29.7,-79,span-19,2,3,.6)
   box('Filetto chiaro',oak if color==walnut else walnut,mid,k*29.95,-74,span-19,1.3,2,.4)
   for t in [a+16,overlap-9]:button(t,k*30,-92,k,2.7,col=brass)
  webbing(a+7,16,62,63,-82,blued)
  if i in [9,14]:webbing(mid+7,31,66,64,-82,leather)
  if i==6:
   for j in range(4):drum('Quadrante cieco',iron,mid-23+j*13,0,-81,36,6,0,16,.6)
 elif i in [2,4,8,13]:
  h=121 if i==8 else 109
  loft('Calotta',p,[(a,-83),(a+12,-57),(a+40,-41),(overlap+13,-41),(overlap+10,-h),(a+24,-h+4)],69,r=5)
  for k in [-1,1]:
   loft('Fregio',q,[(a+21,-78),(a+42,-56),(overlap-3,-56),(overlap-13,-92),(a+30,-94)],4,k*34,1.4)
   for j in range(4 if i!=13 else 9):
    box('Rilievo scuro',rubber,a+36+j*(span-50)/(4 if i!=13 else 9),k*36,-76,6,3,16,.9,(0,.31,0))
   for t in [a+28,overlap-8]:button(t,k*35,-98,k,3.1)
  soft('Profilo dorsale',iron,mid+12,0,-45,span-20,42,12,3)
  if i==8 or i==13:webbing(mid+6,27,84 if i==8 else 76,76,-79,tape if i==8 else linen)
 else:
  # Caligo. Sezione allungata in due tinte con smussi molto larghi.
  soft('Custodia satinata',p,mid,0,-79,span+13,63,65,9)
  box('Profilo inferiore',q,mid+7,0,-101,span,64,19,4)
  for k in [-1,1]:
   for j in range(8):box('Incavo rettangolare',ink,a+18+j*(span-24)/8,k*31.5,-73,12,2,17,.8,(0,.17,0))
   button(a+8,k*31,-86,k,3)
  webbing(a+24,28,70,71,-79,tape)

def lower(i,p,q,short):
 # Sacchetti e cassette da scena: tre sagome indipendenti, alcune rivestite in cuoio.
 x=-95 if short else -117
 col=iron if i not in [2,4,7,8,11,13]else (p if i in [4,8,11]else coal)
 if i in [1,4,6,9,12]:
  box('Riporto',blued,-72,0,-111,51,43,21,4)
  return
 if i in [10,13]:
  soft('Custodia da campo',tape if i==13 else moss,-127,0,-164,113,106,119,10)
  for k in [-1,1]:
   soft('Tasca di tela',linen if i==10 else tape,-126,k*51,-151,108,9,59,4)
   box('Passante',leather,-129,58*k,-158,24,6,68,2.3)
   button(-129,61*k,-173,k,4,col=brass)
   stitch(-168,k*55.6,-174,5)
   stitch(-107,k*55.6,-174,5)
   for j in range(3):box('Dorso del tessuto',coal,-124,k*52.5,-194-j*9,84,2,2,.4)
  box('Profilo della tasca',rubber,-125,0,-112,117,114,19,4)
  return
 if i in [2,8]:
  # Retro voluminoso: il blocco ha curve opposte sulle due versioni.
  x=84
  loft('Cassetta in coda',col,[(55,-84),(112,-84),(118,-144),(124,-184),(69,-181)],39,r=5)
  box('Fondo gommato',rubber,96,0,-181,62,43,11,3,(0,.06,0))
  for k in [-1,1]:
   for j in range(3):box('Cornice',ink,78+j*14,k*19.5,-136,5,2,53,.8,(0,-.10,0))
  return
 d=[100,0,0,117,0,86,0,118,0,0,0,65,0,0,77][i]
 curve=[18,0,0,54,0,20,0,11,0,0,0,7,0,0,33][i]
 profile=[(x-31,-96),(x+35,-95),(x+34,-129),(x+29-curve*.23,-136-d*.38),(x+32-curve,-102-d),(x-33-curve,-97-d),(x-32-curve*.29,-132-d*.35),(x-32,-129)]
 loft('Cassetta esterna',col,profile,41,r=2.5)
 box('Orlo gommato',rubber,x-curve,0,-99-d,72,46,10,2,(0,.06,0))
 box('Cornice in alto',iron,x,0,-113,81,60,28,3.8)
 for k in [-1,1]:
  for j in range(3):
   xx=x-18+j*18
   trim('Fascia in rilievo',coal,(xx,20*k,-125),(xx-curve*.28,20*k,-96-d*.64),2.4)
   trim('Fascia in rilievo',coal,(xx-curve*.28,20*k,-96-d*.64),(xx-curve,20*k,-94-d),2.4)
 if i in [0,5,7]:
  webbing(x-curve*.52,64,21,46,-107-d*.62,linen if i==5 else tape)

def tailpiece(i,p,q,b):
 # Il lato vicino alla camera mantiene i dettagli leggibili anche a bassa risoluzione.
 short=i in [1,2,4,6,8,9,12]
 a=63
 wood=i in [3,6,9,12,14]
 color= (q if i in [3,9] else walnut if i==12 else p) if wood else p
 wide=29 if not short else 25
 if i in [1,4,6,12]:
  w=52 if i in [1,6] else 59
  soft('Guscio posteriore',color,(b+56)/2,0,-79,b-56,w,56,8)
  for k in [-1,1]:
   button(b-13,k*w*.5,-74,k,3,col=brass if wood else steel)
  box('Tampone',rubber,b,0,-80,11,w-2,48,4)
  for j in range(4):box('Rigatura',coal,b+5.3,0,-66-j*9,1.6,w-12,3,.65)
  return
 if i in [0,5,7,11]:
  drum('Raccordo chiuso',blued,91,0,-70,22,54,0,18,1)
  for j in range(4):drum('Anello in rilievo',iron,74+j*6,0,-70,25,3.6,0,16,.65)
  if i==7:
   for k in [-1,1]:
    trim('Longherone',iron,(64,k*18,-67),(b-6,k*19,-70),8,n=12)
    trim('Longherone inferiore',iron,(72,k*18,-87),(b-8,k*20,-143),7,n=12)
   soft('Coprigiunto',rubber,b-68,0,-66,112,57,18,5)
  else:
   loft('Ponte di coda',color,[(94,-48),(b-20,-49),(b,-67),(b-3,-114),(b-32,-110),(b-55,-95),(96,-91)],60,r=4)
   loft('Bordo inferiore',rubber,[(130,-88),(b-16,-88),(b-9,-159),(b-32,-161),(b-58,-123)],37,r=3)
   for k in [-1,1]:
    loft('Rientranza',ink,[(123,-66),(b-36,-66),(b-21,-86),(143,-85)],3,k*29.9,1)
    loft('Pannello laterale',coal,[(130,-68),(b-39,-68),(b-26,-83),(142,-82)],2,k*31.7,.45)
    button(b-14,k*29,-89,k,3.8,col=steel)
    button(109,k*30,-73,k,3.6)
   soft('Guaina dorsale',rubber,b-67,0,-48,104,51,10,3)
   for k in [-1,1]:
    trim('Filo perimetrale',iron,(127,k*30,-60),(b-28,k*30,-60),1.05)
    for n in range(5):box('Punteggiatura',iron,b-65+n*7,k*30,-63,3,1.7,2,.5)
   for n in range(8):
    box('Goffratura',coal,b-100+n*10,0,-42.9,2.3,42,1.1,.4,(0,0,-.16))
   if i==5:webbing(b-55,26,62,69,-74,linen)
   if i==11:box('Bordo rivestito',leather,b-63,0,-46,107,54,18,6)
 elif wood:
  loft('Coda in legno',color,[(54,-53),(97,-55),(b-24,-65),(b,-63),(b,-166),(b-26,-161),(b-65,-137),(108,-119),(66,-105)],wide*2,r=7)
  for k in [-1,1]:
   loft('Riporto in radica',ebony if i!=9 else walnut,[(98,-71),(b-21,-83),(b-19,-140),(b-82,-120),(117,-105)],3,k*(wide-.4),1.2)
   for j in [119,b-26]:button(j,k*(wide+.9),-92,k,3,col=brass)
   trim('Filetto in legno',oak,(113,k*(wide+1),-104),(b-33,k*(wide+1),-132),1)
  if i==14:webbing(b-41,25,101,65,-113,leather)
  if i==3:webbing(b-28,24,101,65,-113,tape)
 else:
  loft('Scocca compatta',color,[(52,-48),(b-19,-48),(b,-62),(b,-161),(b-22,-160),(87,-103),(56,-102)],64,r=4)
  box('Pannello superiore',rubber,(66+b)/2,0,-50,b-63,56,18,6,s=2)
  for k in [-1,1]:
   loft('Rientranza laterale',coal,[(78,-72),(b-14,-73),(b-14,-124),(b-33,-117),(112,-94),(78,-91)],4,k*31,1)
   for j in [86,b-25]:button(j,k*33,-81,k,2.6)
   for j in range(4):box('Rilievo obliquo',ink,b-29-j*10,k*33,-94,4,1.5,18,.5,(0,.35,0))
  if i in [10,13]:webbing(b-59,29,67,69,-77,linen if i==13 else tape)
 box('Bordo di chiusura',iron,b-3,0,-110,21,60,113,6,(0,.036,0))
 soft('Fondello gommato',rubber,b+8,0,-110,19,59,116,5)
 for j in range(11):
  box('Tassello in gomma',coal,b+17.2,0,-64-j*9,2.6,47,4,1.15)
 for j in [-1,1]:
  button(b+18,0,-110+j*40,1,4,axis=0,col=iron)

# Le copie delle stesse superfici riusano un'unica geometria nel pacchetto web.
# In Blender ogni elemento resta selezionabile separatamente.
forms=[]; codes={}
def emit(records,idx):
 items=[];n=deg=0
 for ob in records:
  m=ob.data
  if m not in codes:
   pts=[round(c*32000)for v in m.vertices for c in v.co]
   if max(map(abs,pts))>=32768:raise ValueError(ob.name)
   faces=[]
   attr=m.attributes.get('Patina')
   for t in m.loop_triangles:
    a,b,c=t.vertices
    va,vb,vc=[Vector(pts[k*3:k*3+3])for k in (a,b,c)]
    if (vb-va).cross(vc-va).length_squared<1:
     deg+=1
     continue
    pat=int(attr is not None and attr.data[t.polygon_index].value>0)
    faces.extend([a,b,c,pat])
   codes[m]=len(forms);forms.append([pts,faces])
  code=codes[m]
  n+=len(forms[code][1])//4
  items.append([code,int(ob['superficie']),int(ob['gruppo']),*[round(q*32000) for q in ob.location],*[round(v*100000) for v in ob.rotation_euler]])
 stats.append(dict(slot=idx+1,modello=catalogue[idx][0],oggetti=len(records),triangoli=n,degeneri=deg))
 return items

def facefont(key):
 path=S.parent/(key+'.ttf')
 if path.exists():
  font=bpy.data.fonts.load(str(path));font.pack()
  return font
 return bpy.data.fonts[0]
strong=facefont('barlow-condensed')
mono=facefont('ibm-plex-mono')
def title(text,x,z,size,col,regular=False,align='CENTER',y=116):
 font=bpy.data.curves.new('Stampa','FONT')
 font.font=mono if regular else strong
 font.align_x=align
 font.size=size;font.space_character=1.08 if regular else 1.01;font.body=text
 label=bpy.data.objects.new('Stampa  •  '+text,font)
 studio.objects.link(label)
 label.rotation_euler[0]=pi/2
 label.location=(x,y*U,z)
 label.data.materials.append(mats[col])
title('OFFICINA   /   LUCO',-1.33,.975,.092,stencil,False,'LEFT')
title('CALL OF STEFANINO     |     EDIZIONE  08',1.33,1,.029,thread,True,'RIGHT')
packs=[];roots=[]
lengths=[456,249,301,504,263,487,291,421,329,347,468,557,256,443,515]
tails=  [241,100,195,256,115,228,112,231,212,197,242,264,113,243,259]
for i,(name,p,q,_,__,___) in enumerate(catalogue):
 stage=bpy.data.collections.new('%02d  •  %s'%(i+1,name))
 group.children.link(stage)
 root=bpy.data.objects.new('%02d  /  %s'%(i+1,name.upper()),None)
 stage.objects.link(root);roots.append(root)
 root.empty_display_type='PLAIN_AXES'
 root.empty_display_size=.03
 root['catalogo']=i;root['finitura']=mats[p].name.split('.')[0]
 small=i in (1,2,4,6,8,9,12)
 objs=[]
 L=lengths[i];b=tails[i]
 spine(i,p,q,L,b,small)
 nose(i,p,q,L,small)
 lower(i,p,q,small)
 tailpiece(i,p,q,b)
 eye(i)
 # Lo zero di ogni gruppo corrisponde al rig del giocatore.
 root.location=((i%3-1)*.91+(L-b)*.00049,0,(2-i//3)*.38+.099)
 root.rotation_euler[2]=radians(12 if i%2 else -12)
 grip=-134 if small else -227
 packs.append([name.upper(),-L,grip,emit(objs,i)])
 caption=(i%3-1)*.91
 cz=(2-i//3)*.38-.162
 title('%02d   /   '%(i+1)+name.upper(),caption,cz,.036,stencil,y=-52)
box_obj=stage,root,objs
stage=studio;root=None;objs=[]
box('Fondale',board,0,176,0,4600,25,2840)
for j in range(6):
 box('Filetto orizzontale',steel,0,155,928-j*380,2665,2,.95)
for col in [-455,455]:
 box('Filetto verticale',steel,col,155,-19,1,2,1900)
stage,root,objs=box_obj
def area(name,pos,watts,size,color):
 data=bpy.data.lights.new(name,'AREA')
 data.energy=watts;data.shape='DISK';data.size=size;data.color=color
 ob=bpy.data.objects.new(name,data);studio.objects.link(ob)
 ob.location=pos;ob.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
area('Finestra',(-1.6,-2.2,2.2),210,1.65,(1,.93,.8))
area('Luce riflessa',(2.2,-1.6,.1),115,1.9,(.77,.89,1))
area('Taglio caldo',(.4,-.15,2.5),96,1.8,(1,.83,.67))
area('Rimbalzo',(-.5,-1.6,-2),54,2.5,(.90,.95,1))
cam=bpy.data.objects.new('Camera  •  Collezione',bpy.data.cameras.new('Catalogo'))
studio.objects.link(cam);scene.camera=cam
cam.location=(0,-5,.60)
cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.type='ORTHO';cam.data.ortho_scale=2.84
cam.location.z+=.051
scene.render.resolution_x=2560;scene.render.resolution_y=1920
scene.render.filepath=str(S/'Collezione.png')
scene['uso']='Quindici modelli originali di scena per il gioco. Isolare la raccolta dal pannello Struttura.'
scene['versione']='Luco • Officina'
def encode(arr):
 return base64.b64encode(zlib.compress(json.dumps(arr,separators=(',',':')).encode(),9)).decode('ascii')
data={'version':2,'palette':palette,'forms':encode(forms),'catalogue':[[a,b,c,encode(d)]for a,b,c,d in packs]}
(S/'officina.js').write_text('// Geometrie originali esportate da Blender con scripts/officina/officina.py.\nexport default '+json.dumps(data,separators=(',',':'))+';\n')
(S/'controllo.json').write_text(json.dumps(stats,indent=2))
# Esporta solo la nuova scena. L'eventuale progetto aperto resta intatto.
bpy.data.libraries.write(str(S/'Officina.blend'),{scene},fake_user=True,compress=True)
result={'tri':sum(s['triangoli']for s in stats),'forme':len(cache),'n':len(stats),'objects':sum(s['oggetti']for s in stats),'size':(S/'officina.js').stat().st_size,'file':str(S/'Officina.blend')}
