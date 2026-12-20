"""Creazione ripetibile nel processo Blender in background con --factory-startup."""
import os,sys,math,json,struct,argparse,gzip
from pathlib import Path
from time import monotonic
import bpy
import mathutils
here=Path(__file__).resolve().parent
sys.path.insert(0,str(here))
from schede import SCHEDE
from maglia import *
from volti import Volto
from palco import *

def inizializza():
 bpy.ops.wm.read_factory_settings(use_empty=True)
 scene=bpy.context.scene
 scene.world=bpy.data.worlds.new('Cielo di Luco')
 scene.world.use_nodes=True
 scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.18,.206,.255,1)
 scene.render.engine='CYCLES';scene.cycles.samples=args.campioni
 scene.cycles.use_denoising=True
 scene.render.film_transparent=True
 scene.render.image_settings.file_format='WEBP'
 scene.render.image_settings.color_mode='RGBA'
 scene.render.image_settings.quality=90
 scene.render.resolution_x=args.lato
 scene.render.resolution_y=args.lato
 scene.render.resolution_percentage=100
 scene.render.use_file_extension=True
 scene.view_settings.view_transform='AgX'
 scene.view_settings.look='AgX - Medium High Contrast'
 scene.view_settings.exposure=.24
 camera=bpy.data.cameras.new('85 mm')
 scene.camera=ob=bpy.data.objects.new('Ritratti',camera)
 scene.collection.objects.link(ob)
 camera.type='ORTHO'
 return scene

def luce(p,fuoco,energia,taglia,tinta,nome):
 luce=bpy.data.lights.new(nome,'AREA')
 luce.energy=energia;luce.shape='DISK';luce.size=taglia
 luce.color=tinta
 ob=bpy.data.objects.new(nome,luce)
 bpy.context.scene.collection.objects.link(ob)
 ob.location=blender(p)
 ob.rotation_euler=(V(blender(fuoco))-ob.location).to_track_quat('-Z','Y').to_euler()
 return ob
def studio():
 luce((-1.51,2.56,1.71),(0,1.4,0),92,1.44,(1,.84,.68),'Sole basso')
 luce((1.76,1.95,1.04),(0,1.36,0),42,2.1,(.59,.77,1),'Cielo')
 luce((.85,2.35,-.81),(0,1.51,0),149,1.0,(1,.74,.48),'Bordo caldo')
 luce((-.76,1.5,-.93),(0,1.47,0),65,.96,(.53,.79,1),'Bordo freddo')
def camera(scene,g,angolo,modo):
 dog=g.c.id=='cassano'
 alto=modo=='busto'
 h=.631 if dog else 1.586 if alto else .913
 punto=V((0,h,.326 if dog else 0)) if alto else V((0,.38 if dog else h,0))
 if modo=='volto':punto=V((0,1.656,0))
 ob=scene.camera
 ob.data.ortho_scale=(.413 if modo=='volto' else .537 if alto else 1.998)*g.size
 ob.location=blender(punto*g.size+V((3.5*sin(angolo),.23 if alto else .26,3.5*cos(angolo))))
 ob.rotation_euler=(V(blender(punto*g.size))-ob.location).to_track_quat('-Z','Y').to_euler()
def stoffa():
 mat=bpy.data.materials.new('Luco · Tinte al vertice')
 mat.use_nodes=True
 nt=mat.node_tree
 bs=nt.nodes.get('Principled BSDF')
 bs.inputs['Roughness'].default_value=.64
 bs.inputs['Specular IOR Level'].default_value=.213
 att=nt.nodes.new('ShaderNodeVertexColor');att.layer_name='Tinta'
 att.location=(-258,246)
 nt.links.new(att.outputs[0],bs.inputs['Base Color'])
 return mat
def mesh(g,mat):
 c=g.c
 geo=bpy.data.meshes.new(c.nome+' · LOD '+str(g.lod))
 geo.from_pydata([blender(t*g.size) for t in g.vert],[],g.faces)
 geo.update()
 geo.polygons.foreach_set("use_smooth",[True]*len(geo.polygons))
 att=geo.color_attributes.new(name='Tinta',type='BYTE_COLOR',domain='POINT')
 att.data.foreach_set('color_srgb',[v for r,gc,b,_ in g.col for v in (r,gc,b,1)])
 geo.materials.append(mat)
 ob=bpy.data.objects.new(geo.name,geo)
 bpy.context.scene.collection.objects.link(ob)
 geo.calc_loop_triangles()
 print(c.id,g.lod,len(g.vert),'vertici',len(geo.loop_triangles),'triangoli',flush=True)
 return ob
def salva(scene,p):
 scene.render.filepath=str(p)
 bpy.ops.render.render(write_still=True)
def run():
 scene=inizializza()
 studio()
 mat=stoffa()
 dest=Path(args.dest).resolve();dest.mkdir(exist_ok=True,parents=True)
 cartella=None
 if args.archivio:
  cartella=dest/'grezzo'
  cartella.mkdir(exist_ok=True)
  registro=[]
 for c in SCHEDE:
  if args.solo and c.id not in args.solo.split(','):continue
  if (args.foto=='volto' and not args.archivio) and c.id=='cassano':continue
  g=Maglia(c,args.lod)
  if args.foto=='volto' and not args.archivio:
   g.osso('Testa',(0,1.5,0),'Base')
   Volto(g).forma()
   g.haz([(1.32,.114,.131),(1.572,.068,.073)],c.skin)
  else:
   from corpo import genera
   genera(g)
  ob=mesh(g,mat)
  col=bpy.data.collections.new(c.titolo)
  scene.collection.children.link(col)
  trasferisci(ob,col)
  rig=scheletro(g,ob,col)
  if args.archivio:
   atti=azioni(g,rig)
   r={'id':c.id,'nome':c.nome,'size':c.size,'ossa':rigdata(g),'azioni':atti,'oggetto':c.prop}
   registro.append(r)
   esporta(g,ob,cartella/(c.id+'.0.bin'))
   for lod in (1,2):
    lo=Maglia(c,lod)
    genera(lo)
    low=mesh(lo,mat)
    trasferisci(low,col)
    associa(lo,low,rig)
    low.hide_render=True
    low.hide_set(True)
    assert rigdata(lo)==rigdata(g)
    esporta(lo,low,cartella/(c.id+'.'+str(lod)+'.bin'))
   rig.location.x=((c.index%7)-3)*1.45
   rig.location.y=(c.index//7)*1.71
  else:
   applica(rig,g,posa(c,args.azione,args.fase))
   bpy.context.view_layer.update()
   camera(scene,g,(args.gradi if not args.foto=='busto' else args.gradi*(-1 if c.index%3==2 else 1))*pi/180,args.foto)
   salva(scene,dest/(c.id+'.webp'))
   bpy.data.objects.remove(ob,do_unlink=True)
   bpy.data.objects.remove(rig,do_unlink=True)
 if args.archivio:
  (cartella/'anagrafe.json').write_text(json.dumps(registro,ensure_ascii=False,separators=(',',':')))
  scene.frame_set(1)
  scene.render.resolution_x=2160;scene.render.resolution_y=1280
  scene.frame_end=95;scene.render.fps=24
  cam=scene.camera;cam.data.ortho_scale=11.12;cam.location=(2,-12,8.8)
  cam.rotation_euler=(V((0,1.7,.83))-cam.location).to_track_quat('-Z','Y').to_euler()
  bpy.ops.wm.save_as_mainfile(filepath=str(dest/'I_Boscaioli.blend'),compress=True)

if __name__=='__main__':
 a=argparse.ArgumentParser()
 a.add_argument('--azione',default='ritratto',choices=list(DURATE))
 a.add_argument('--fase',type=float,default=.23)
 a.add_argument('--archivio',action='store_true')
 a.add_argument('--dest',default='../work/v19/officina')
 a.add_argument('--solo',default='')
 a.add_argument('--lod',type=int,default=0)
 a.add_argument('--campioni',type=int,default=7)
 a.add_argument('--lato',type=int,default=384)
 a.add_argument('--foto',default='volto')
 a.add_argument('--gradi',type=int,default=13)
 args=a.parse_args(sys.argv[sys.argv.index('--')+1:])
 assert bpy.app.background,'Lanciare in un nuovo processo Blender in background'
 run()

