# Compone la tavola dei modelli indipendenti e il pacchetto compatto per WebGL.
from pathlib import Path
spec=Path(__file__).with_name('dispensa.py')
exec(compile(spec.read_text(),str(spec),'exec'))
makers=[pagnotta,lambda:pizza(True),lambda:pizza(False),lanciafiloncini,mortadella,spray,pala,
        uvetta,fionda,cantucci,pecorino,balestra,prosciutto,ribollita,salame,fagioli,caffe,chianti,parmigiano,lampredotto]
packs=[];roots=[]
for i,make in enumerate(makers):
 name,end,grip=catalogue[i]
 stage=bpy.data.collections.new('%02d  •  %s'%(i+1,name))
 group.children.link(stage)
 root=bpy.data.objects.new('%02d  /  %s'%(i+1,name.upper()),None)
 stage.objects.link(root);roots.append(root)
 root.empty_display_type='PLAIN_AXES';root.empty_display_size=.035
 root['catalogo']=i;root['gioco']='Mugello Warfare'
 objs=[];rng=Random(3101+i)
 make()
 x=(i%4-1.5)*.815;z=(2-i//4)*.474
 # bounding boxes are recomputed only after depsgraph evaluation. Use actual vertices for the studio.
 points=[ob.rotation_euler.to_matrix()@v.co+ob.location for ob in objs for v in ob.data.vertices]
 lo=Vector(tuple(min(p[a]for p in points)for a in range(3)));hi=Vector(tuple(max(p[a]for p in points)for a in range(3)))
 root.rotation_euler[2]=-1.17 if i in (8,18) else -.73 if i in (4,5) else .21 if i in (3,13,15) else .32
 root.rotation_euler[0]=.23 if i not in (1,2,6,10,11,18) else 1.08
 if i==14:root.rotation_euler[1]=-.19
 if i==6:root.rotation_euler[1]=-.245
 if i==17:root.rotation_euler[2]=-.7
 if i==12:root.rotation_euler[1]=.18
 if i==11:root.rotation_euler[0]=.63
 if i==0:root.rotation_euler[0]=.63
 extent=[root.rotation_euler.to_matrix()@v for v in points]
 low=Vector(tuple(min(p[a]for p in extent)for a in range(3)))
 high=Vector(tuple(max(p[a]for p in extent)for a in range(3)))
 zoom=min(.69/max(.01,high.x-low.x),.346/max(.01,high.z-low.z),2.21)
 root.scale=(zoom,zoom,zoom)
 root.location=Vector((x,0,z))-((low+high)*.5)*zoom
 title('%02d   /   '%(i+1)+name.upper(),x,z-.207,.036,white,y=-71)
 packs.append([name.upper(),end,grip,emit(objs,i)])
stage=studio;root=None;objs=[]
box('Fondale',board,0,345,0,4800,30,3520)
for j in range(6):box('Riga',ink,0,328,1.185-.474*j,3260,2,1)
for j in range(5):box('Colonna',ink,-1630+j*815,328,0,1,2,2370)
title('MUGELLO   WARFARE',-1.63,1.28,.1,white,False,'LEFT')
title('DISPENSA   /   LUCO      10',1.63,1.28,.047,cream,True,'RIGHT')
area('Banco',(-2.3,-2.4,2.2),273,2.85,(1,.9,.81))
area('Finestra',(2.4,-1.65,.85),174,2.1,(.82,.9,1))
area('Taglio',(.6,.01,2.2),130,1.42,(1,.87,.67))
area('Rimbalzo',(-.21,-1.39,-2.4),127,1.83,(1,.95,.85))
cam=bpy.data.objects.new('Camera • Dispensa',bpy.data.cameras.new('Tavola'))
studio.objects.link(cam);scene.camera=cam;cam.location=(0,-5,.57)
cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=3.62
cam.location.z+=.076
scene.view_settings.exposure=-.62
scene.render.resolution_x=2800;scene.render.resolution_y=2100
scene.render.filepath=str(S/'Dispensa.png')
scene['versione']='Luco 10 / Dispensa'
data={'version':2,'palette':palette,'forms':encode(forms),'catalogue':[[a,b,c,encode(d)]for a,b,c,d in packs]}
(S/'dispensa.js').write_text('// Modelli originali di Mugello Warfare. Sorgente in scripts/officina/dispensa.py.\nexport default '+json.dumps(data,separators=(',',':'))+';\n')
(S/'conteggi.json').write_text(json.dumps(stats,indent=2))
bpy.data.libraries.write(str(S/'Dispensa.blend'),{scene},fake_user=True,compress=True)
result={'tri':sum(s['triangoli']for s in stats),'forme':len(cache),'n':len(stats),'objects':sum(s['oggetti']for s in stats),'size':(S/'dispensa.js').stat().st_size,'file':str(S/'Dispensa.blend')}
