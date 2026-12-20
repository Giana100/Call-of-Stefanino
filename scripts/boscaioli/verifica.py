"""Verifica il file salvato, inclusa la corrispondenza tra rig e azioni."""
import bpy
from math import isfinite
from collections import Counter
scene=bpy.context.scene
assert len(bpy.data.armatures)==21
assert len(bpy.data.meshes)==63
assert len(bpy.data.actions)>=370
for arm in [a for a in bpy.data.objects if a.type=='ARMATURE']:
 assert len(arm.children)==3
 assert len(arm.pose.bones)>=17
 for mesh in arm.children:
  assert mesh.data.color_attributes.active_color is not None
  assert mesh.modifiers[0].object==arm
  assert all(abs(sum(g.weight for g in v.groups)-1)<.002 for v in mesh.data.vertices)
 for az in ['ritratto','corsa','aiuto','saluto','colpo','congedo','caduta']:
  act=bpy.data.actions[arm['titolo']+' · '+az]
  arm.animation_data.action=act
  for fram in [1,8,14]:
   scene.frame_set(fram)
   assert all(isfinite(x) for b in arm.pose.bones for row in b.matrix for x in row)
  if az=='corsa':
   scene.frame_set(5)
   x=arm.pose.bones['Coscia.L'].rotation_euler.x
   print(arm.name, x,arm.animation_data.action_slot)
   assert (x>.11 if 'Cassano' in arm.name else x<-.11)
print(len(bpy.data.armatures),'scheletri',len(bpy.data.meshes),'mesh',len(bpy.data.actions),'azioni verificate')
