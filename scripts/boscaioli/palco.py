"""Armature Blender, azioni e buffer interlacciati da comprimere con meshoptimizer."""
from maglia import *
from azioni import DURATE,CANE,posa
import bpy,struct,json,math

def influenza(j):
 if type(j)==str:return (j,j,0)
 return j
def scheletro(g,ob,col):
 scene=bpy.context.scene
 arm=bpy.data.armatures.new(g.c.titolo)
 rig=bpy.data.objects.new('Ossa · '+g.c.titolo,arm)
 col.objects.link(rig)
 rig.select_set(True)
 bpy.context.view_layer.objects.active=rig
 bpy.ops.object.mode_set(mode='EDIT')
 for k,v in g.pivot.items():
  p=arm.edit_bones.new(k)
  p.head=blender(v*g.size)
  p.tail=p.head+V((0,0,.045*g.size if k!='Base' else .115))
  p.align_roll(V((0,-1,0)))
  if g.parent[k]:p.parent=arm.edit_bones[g.parent[k]]
 bpy.ops.object.mode_set(mode='OBJECT')
 rig.select_set(False)
 rig.data.display_type='STICK'
 rig.hide_render=True
 for k in g.pivot:
  rig.pose.bones[k].rotation_mode='XYZ'
 associa(g,ob,rig)
 rig['titolo']=g.c.titolo
 rig['derivazione']='Ricostruzione stilizzata dai riferimenti fotografici, proporzioni approssimate.'
 rig['oggetto']=g.c.prop
 return rig
def associa(g,ob,rig):
 ob.parent=rig
 groups={k:ob.vertex_groups.new(name=k) for k in g.pivot}
 buckets={k:[] for k in groups}
 for i,j in enumerate(g.weights):
  a,b,w=influenza(j)
  if w<=.001:buckets[a].append(i)
  elif w>=.999:buckets[b].append(i)
  else:
   groups[a].add([i],1-w,'REPLACE')
   groups[b].add([i],w,'REPLACE')
 for k,v in buckets.items():
  if len(v):groups[k].add(v,1,'REPLACE')
 mod=ob.modifiers.new('Movimento','ARMATURE')
 mod.object=rig
def applica(rig,g,d):
 for b in rig.pose.bones:
  b.rotation_euler=tuple(x*pi/180 for x in d.get(b.name,[0,0,0]))
  if b.name=='Bacino':b.location=(0,d.get('dy',0)*g.size,0)

def azioni(g,rig,archivio=True):
 # L'unità web campiona le stesse chiavi locali usate per le azioni Blender.
 out={}
 if archivio:rig.animation_data_create()
 for nome in CANE if g.c.id=='cassano' else DURATE:
  dur=DURATE[nome]
  n=round(dur*24);nkey=max(10,min(26,n))
  if archivio:
   act=bpy.data.actions.new(g.c.titolo+' · '+nome)
   act.use_fake_user=True
   rig.animation_data.action=act
  car={}
  for i in range(nkey+1):
   f=1+i*n/nkey
   stato=posa(g.c,nome,i/nkey)
   if archivio:applica(rig,g,stato)
   for j,k in enumerate(g.pivot):
    if k=='Base':continue
    vals=stato.get(k,(0,0,0))
    if archivio:
     b=rig.pose.bones[k]
     b.keyframe_insert('rotation_euler',frame=f,group=k)
     if k=='Bacino':b.keyframe_insert('location',index=1,frame=f,group=k)
    car.setdefault(j,[]).extend(round(x*10) for x in vals)
   car.setdefault('y',[]).append(round(stato.get('dy',0)*g.size*1000))
  out[nome]=[dur,nkey,{key:v for key,v in car.items() if any(v)}]
 if archivio:
  rig.animation_data.action=bpy.data.actions[g.c.titolo+' · ritratto']
 return out
def rigdata(g):
 names=list(g.pivot)
 return [[k,names.index(g.parent[k]) if g.parent[k] else -1,*[round(x*g.size,5) for x in p]] for k,p in g.pivot.items()]
def esporta(g,ob,path):
 geo=ob.data
 geo.calc_loop_triangles()
 assert len(geo.vertices)<65536
 assert len(g.weights)==len(geo.vertices)
 names=list(g.pivot)
 def quant(x,s):return round(x*s)
 with path.open('wb') as out:
  out.write(struct.pack('<II',len(geo.vertices),len(geo.loop_triangles)*3))
  for i,v in enumerate(geo.vertices):
   a,b,w=influenza(g.weights[i]);r,gc,bb,m=g.col[i]
   out.write(struct.pack('<3h3b7B',*[quant(x,10000) for x in gl(v.co)],*[quant(clamp(x,-1,1),127) for x in gl(v.normal)],*[quant(t,255) for t in [r,gc,bb]],names.index(a),names.index(b),quant(w,255),m))
  for f in geo.loop_triangles:
   out.write(struct.pack('<3H',*f.vertices))
def trasferisci(ob,col):
 for src in list(ob.users_collection):
  src.objects.unlink(ob)
 col.objects.link(ob)

