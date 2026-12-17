"""Materiali e forme condivisi dalle due collezioni Blender del gioco."""
import bpy, bmesh, struct, zlib, base64, json, math, time, os
from mathutils import Vector, Euler, Matrix
from pathlib import Path
from math import sin,cos,pi,atan2,hypot,radians

# Tutti i punti sono nello spazio del rig artistico del gioco. L'asse lungo è X.
# I fondi sono opachi e pieni. I modelli descrivono solo l'involucro di scena.
U=.001
S=Path(globals().get('DEST', bpy.path.abspath('//Officina')))
S.mkdir(exist_ok=True,parents=True)
scene=bpy.data.scenes.new(globals().get('STUDIO_NAME','Officina  •  Luco'))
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

def area(name,pos,watts,size,color):
 data=bpy.data.lights.new(name,'AREA')
 data.energy=watts;data.shape='DISK';data.size=size;data.color=color
 ob=bpy.data.objects.new(name,data);studio.objects.link(ob)
 ob.location=pos;ob.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()

def encode(arr):
 return base64.b64encode(zlib.compress(json.dumps(arr,separators=(',',':')).encode(),9)).decode('ascii')
