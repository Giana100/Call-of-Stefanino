"""Campiona i giunti in coordinate di scena. Avviare in un Blender dedicato."""
from pathlib import Path
import json
import math
import sys
import bpy
from mathutils import Vector

# Ordine stabile di 18 punti. Spazio di gioco Y in alto, Z in avanti, X a sinistra.
def slots(mode):
    if mode == 'kay':
        terms = ('upperarm', 'lowerarm', 'wrist', 'upperleg', 'lowerleg', 'foot', 'toes')
        return ['hips','chest','head','head']+[k+'.'+s for k in terms for s in ('r','l')]
    terms = ('Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase' if mode=='qua' else 'Toes')
    return ['Hips','Neck','Head','Head']+[s+k for k in terms for s in ('Right','Left')]

def extract(file):
    # Non carica file di progetto di terzi né script inclusi nelle risorse.
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.render.fps=30
    if file.suffix=='.glb':
        bpy.ops.import_scene.gltf(filepath=str(file))
        mode='kay'
    else:
        bpy.ops.import_scene.fbx(filepath=str(file), use_anim=True, automatic_bone_orientation=False)
        mode='qua' if file.name.startswith('Quat') else 'ken'
    arm=next(o for o in bpy.data.objects if o.type=='ARMATURE')
    names=slots(mode)
    pb=arm.pose.bones
    rest=arm.data.bones
    fwd=(rest[names[-1]].head_local-rest[names[-3]].head_local)
    inverse=rest[names[2]].matrix_local.to_3x3().inverted()
    flat=arm.matrix_world.to_3x3()@fwd
    flat.z=0
    look=inverse@(arm.matrix_world.to_3x3().inverted()@flat.normalized())
    a=arm.animation_data_create()
    # glTF utilizza tracce NLA silenziate per conservare più azioni.
    a.use_nla=False
    clips={}
    for act in sorted(bpy.data.actions, key=lambda a:a.name):
        name=act.name.split('|')[-1]
        if 'Pose' in name or 'EXPERIMENTAL' in name:continue
        a.action=act
        if len(act.slots):
            a.action_slot=act.slots[0]
        begin,end=act.frame_range
        duration=(end-begin)/scene.render.fps
        if duration<0.1: continue
        frames=[]
        count=round(duration*30)
        joints=[pb[n] for n in names]
        for i in range(count+1):
            time=begin+(end-begin)*i/count
            scene.frame_set(math.floor(time),subframe=time%1)
            matrix=arm.matrix_world.copy()
            xyz=[matrix@b.head for b in joints]
            face=(matrix.to_3x3()@pb[names[2]].matrix.to_3x3()@look).normalized()
            xyz[1]=(xyz[4]+xyz[5])*.5
            xyz[2]=(xyz[2]+(matrix@pb[names[2]].tail))*.5
            xyz[3]=xyz[2]+face*(xyz[10]-xyz[12]).length*.36
            frames.append([[round(v.x,6),round(v.z,6),round(-v.y,6)]for v in xyz])
        if frames[0]==frames[len(frames)//2] and all(line==frames[0] for line in frames):continue
        clips[name]={'fps':30,'frames':frames,'source':file.name,'mode':mode,'duration':round(duration,5)}
    return clips

if __name__=='__main__':
    src,dst=[Path(f).resolve()for f in sys.argv[sys.argv.index('--')+1:][:2]]
    dst.mkdir(exist_ok=True,parents=True)
    for f in sorted([*src.glob('Rig_Medium_*.glb'),*src.glob('*.fbx')]):
        data=extract(f)
        print(f.name, len(data), 'azioni', flush=True)
        (dst/(f.stem+'.json')).write_text(json.dumps(data,separators=(',',':')))
