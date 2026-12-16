"""Riapre il file intermedio in un processo Blender in background e lo salva con layout e font."""
import bpy,sys,re
from pathlib import Path
scene=bpy.context.scene
dest=Path(sys.argv[sys.argv.index('--')+1]).resolve()
dest.mkdir(exist_ok=True,parents=True)
assert bpy.app.background and scene.name.startswith('Officina') and len(bpy.data.scenes)==1
assert len([o for o in scene.objects if 'catalogo' in o])==15
for r in [*bpy.data.collections,*bpy.data.scenes,*bpy.data.materials,*bpy.data.worlds,*bpy.data.cameras]:
 r.name=re.sub(r'\.\d{3}$','',r.name)
for ob in scene.objects:
 if ob.type=='EMPTY':
  ob.name=re.sub(r'\.\d{3}$','',ob.name)
 if ob.type=='MESH' and ob.active_material:
  ob.color=ob.active_material.diffuse_color
 if ob.type=='FONT':assert ob.data.font.packed_file or ob.data.font.name=='Bfont Regular'
for screen in bpy.data.screens:
 for a in screen.areas:
  if a.type=='VIEW_3D':
   space=a.spaces.active
   space.camera=scene.camera
   space.region_3d.view_perspective='CAMERA'
   space.region_3d.view_camera_zoom=6
   space.overlay.show_overlays=False
   space.shading.type='SOLID'
   space.shading.color_type='MATERIAL'
   space.shading.show_cavity=True
   space.shading.cavity_type='WORLD'
   space.shading.show_object_outline=False
   space.clip_start=.001
   space.clip_end=100
scene.render.resolution_x=3200
scene.render.resolution_y=2400
scene.cycles.samples=24
scene.render.filepath='//Officina.png'
doc=bpy.data.texts.new('Leggimi')
doc.write('CALL OF STEFANINO   /   OFFICINA\n\n15 oggetti scenici digitali originali.\nOgni raccolta contiene una scultura mobile dal proprio oggetto principale.\nSi apre sulla vista da catalogo. Premi 0 sul tastierino per uscire dalla camera.\nF12 rende il catalogo con i materiali procedurali.\nLa raccolta Studio comprende illuminazione, titoli, fondale e camera.\nI modelli per il browser si trovano anche nel pacchetto GLB a parte.\n')
assert bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Officina.blend'),compress=True)=={'FINISHED'}
scene.render.filepath=str(dest/'Officina.png')
bpy.ops.render.render(write_still=True)
