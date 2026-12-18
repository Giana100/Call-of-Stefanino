"""Genera l'officina DISPENSA partendo dalle geometrie del gioco.
Richiede Blender 5 in una sessione separata avviata con --background --factory-startup.
"""
import math,sys,json
import numpy as np
import bpy, mathutils
from mathutils import Vector,Quaternion
from pathlib import Path
if not bpy.app.background or bpy.data.filepath or '--factory-startup' not in sys.argv:
    raise SystemExit("Aprire con Blender in background, in una sessione nuova")
args=sys.argv[sys.argv.index('--')+1:]
src=Path(args[0]).resolve()
out=Path(args[1]).resolve()
out.parent.mkdir(parents=True,exist_ok=True)
limit=int(args[2]) if len(args)>2 else None
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name="DISPENSA™  •  Stabilimento di Luco"
scene.unit_settings.system='METRIC'
scene.unit_settings.length_unit='MILLIMETERS'
catal=json.loads((src/'matrici.json').read_text())
pezzi=catal['modelli'][:limit]
numeri=[art['numero'] for art in pezzi]
assert numeri and numeri==sorted(set(numeri)), 'Numeri di banco mancanti, duplicati o fuori ordine'
forniture=(src/'geometrie.bin').read_bytes()
finiture={v:k for k,v in catal['M'].items()}
def colore(n):
    return tuple(((c/255.+.055)/1.055)**2.4 for c in ((n>>16)&255,(n>>8)&255,n&255))+(1.,)
def cassetto(nome,parent=None):
    c=bpy.data.collections.new(nome)
    (parent or scene.collection).children.link(c)
    return c
prod=cassetto("01   /   DISPENSA   ·   Articoli")
kit=cassetto("02   /   Ricambi   ·   Ricariche ed evoluzioni")
kit.hide_render=True
kit.hide_viewport=True
foto=cassetto("03   /   Studio   ·   Camera e luci")
families={}
finitura={}
def pbr(tipo,art):
    k=(tipo,art['numero'] if tipo==15 else 0)
    if k in finitura:return finitura[k]
    mat=bpy.data.materials.new(finiture[tipo].capitalize()+('   /   '+art['nome'] if tipo==15 else ''))
    finitura[k]=mat
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    shader=nodes.get('Principled BSDF')
    shader.location=(180,120)
    nodes.get('Material Output').location=(530,120)
    def block(ty,x,y):
        n=nodes.new('ShaderNode'+ty)
        n.location=(x,y)
        return n
    metal={0:.29,1:.76,2:.74,7:.22,8:.05,24:.05}.get(tipo,0)
    rough=[.29,.32,.31,.77,.85,.4,.52,.16,.25,.47,.74,.32,.39,.75,.25,.56,.34,.34,.39,.27,.65,.61,.86,.4,.25,.21][tipo]
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=rough
    if tipo in [16,17]:shader.inputs['Base Color'].default_value=colore(catal['lacca'][tipo-16])
    elif tipo==15:
        image=bpy.data.images.load(str(src/'etichette'/f"{art['numero']}.png"))
        image.name=f"{art['numero']:02d}   /   {art['nome']}"
        image.pack()
        image.filepath_raw="//etichette/"+str(art['numero'])+".png"
        node=block('TexImage',-300,460)
        node.image=image
        node.extension='EXTEND'
        link(node.outputs['Color'],shader.inputs['Base Color'])
    else:
        vertex=block("VertexColor",-700,410)
        vertex.layer_name="Pigmento"
        link(vertex.outputs['Color'],shader.inputs['Base Color'])
        if tipo==14:
            link(vertex.outputs['Color'],shader.inputs['Emission Color'])
            shader.inputs['Emission Strength'].default_value=1.28

    if tipo not in (14,15,7,8):
        tc=block('TexCoord',-1150,-140)
        tex=block('TexNoise',-717,-140)
        link(tc.outputs['Object'],tex.inputs['Vector'])
        tex.inputs['Scale'].default_value={4:142,22:200,5:125,6:104,11:120,9:86,1:910,2:830,13:1050}.get(tipo,420)
        tex.inputs['Detail'].default_value=2.6
        strength={4:.30,22:.26,3:.18,13:.19,5:.13,23:.18,25:.024,6:.13,9:.16,1:.056,2:.06}.get(tipo,.072)
        bump=block('Bump',-93,-120)
        bump.inputs['Strength'].default_value=strength
        bump.inputs['Distance'].default_value=.0003 if strength<.15 else .0014
        link(tex.outputs['Fac'],bump.inputs['Height'])
        link(bump.outputs['Normal'],shader.inputs['Normal'])
        if tipo==9:
            ratio=block('VectorMath',-938,-138);ratio.operation='MULTIPLY'
            ratio.inputs[1].default_value=(1,.149,4.31)
            link(tc.outputs['Object'],ratio.inputs[0])
            link(ratio.outputs[0],tex.inputs['Vector'])
        if tipo in (4,5,6,9,11,12,20,22,23):
            mul=block('MixRGB',-175,375)
            mul.blend_type='MULTIPLY'
            mul.inputs[0].default_value=.43
            ramp=block('ValToRGB',-465,126)
            ramp.color_ramp.elements[0].position=.273
            ramp.color_ramp.elements[0].color=(.26,.17,.12,1)
            ramp.color_ramp.elements[1].position=.623
            link(tex.outputs['Fac'],ramp.inputs[0]);link(ramp.outputs[0],mul.inputs[2])
            link(vertex.outputs['Color'],mul.inputs[1]);link(mul.outputs[0],shader.inputs['Base Color'])
            if tipo==5:
                fat=block("MixRGB",1,496);fat.blend_type='MIX'
                cutoff=block('Math',-358,566);cutoff.operation='GREATER_THAN'
                cutoff.inputs[1].default_value=.64
                fat.inputs[2].default_value=(.92,.754,.608,1)
                link(tex.outputs['Fac'],cutoff.inputs[0])
                link(cutoff.outputs[0],fat.inputs[0]);link(mul.outputs[0],fat.inputs[1])
                link(fat.outputs[0],shader.inputs['Base Color'])
    return mat

# Il gioco usa vettori (X,Y,Z), con l'asse Y verticale e misure in mm.
def da_luco(v):return (v[0]*.001,-v[2]*.001,v[1]*.001)
def vettori(v):
    a=v[:,(0,2,1)].astype('f4')
    a[:,1]*=-1
    return np.ascontiguousarray(a)
def dati(part,k,fmt):
    p,n,size=part[k]
    return np.frombuffer(forniture,dtype=fmt,count=n,offset=p)

def corpo(art,part,coll,parent):
    labels=['Corpo','Porzione','Azione','Ricambio','Snodo','Cannocchiale']
    i=part['i']
    nome=f"{art['numero']:02d}  /  {labels[i]}  /  {art['nome']}"
    me=bpy.data.meshes.new(nome)
    v=vettori(dati(part,'pos','<f4').reshape(-1,3))
    v*=.001
    normals=vettori(dati(part,'n','i1').reshape(-1,3))
    normals[np.linalg.norm(normals,axis=1)==0,2]=1
    normals/=np.linalg.norm(normals,axis=1).reshape(-1,1)
    c=dati(part,'col','u1').reshape(-1,4).copy()
    uv=dati(part,'uv','<u2').reshape(-1,2)
    idx=dati(part,'idx','<u%d'%part['idx'][2]).astype('i4')
    vc,fc=len(v),len(idx)//3
    me.vertices.add(vc)
    me.vertices.foreach_set("co",v.ravel())
    me.loops.add(len(idx))
    me.loops.foreach_set('vertex_index',idx)
    me.polygons.add(fc)
    me.polygons.foreach_set('loop_start',np.arange(0,len(idx),3,dtype='i4'))
    me.update(calc_edges=True)
    types,inds=np.unique(c[idx[::3],3],return_inverse=True)
    for t in types:me.materials.append(pbr(int(t),art))
    me.polygons.foreach_set('material_index',inds.astype('i4'))
    me.polygons.foreach_set("use_smooth",np.ones(fc,dtype=np.bool_))
    c[:,3]=255
    hero=me.color_attributes.new(name='Pigmento',domain='POINT',type='BYTE_COLOR')
    hero.data.foreach_set("color_srgb",(c.ravel().astype('f4')/255))
    if 15 in types:
        atlas=me.uv_layers.new(name='Etichetta')
        atlas.uv.foreach_set('vector',uv[idx].ravel().astype('f4')/65535)
    me.normals_split_custom_set_from_vertices(normals)
    obj=bpy.data.objects.new(nome,me)
    (kit if i==3 else coll).objects.link(obj)
    obj.parent=parent
    obj.location=da_luco(part['pivot'])
    obj['Elemento']=i
    obj['Articolo']=art['nome']
    return obj,v+np.array(obj.location)
forme=[]
layout=[]
tot=0
for art in pezzi:
    num=art['numero']
    nome=f"{num:02d}   /   {art['nome']}"
    fam=art['famiglia']
    if fam not in families:families[fam]=cassetto(f"{len(families)+1:02d}   {fam}",prod)
    col=cassetto(nome,families[fam])
    root=bpy.data.objects.new(nome,None)
    col.objects.link(root)
    root.empty_display_type='CUBE'
    root.empty_display_size=.024
    root['ID']=art['id'];root['Numero']=num;root['Famiglia']=fam
    root['Descrizione']=art['descrizione']
    if art.get('autore'):root['Autore']=art['autore']
    geo=[]
    for part in art['parti']:
        obj,v=corpo(art,part,col,root)
        if part['i']!=3:geo.append(v)
        tot+=len(obj.data.polygons)
    data=np.concatenate(geo)
    forme.append(data)
    low,high=data.min(axis=0), data.max(axis=0)
    layout.append((root,(high-low),(low+high)*.5))
    if not num%10:print("Articoli",num,tot,flush=True)

# Dieci file di rastrelliere, larghezza reale. I perni rimangono nelle coordinate originali.
import math
cols=min(9,len(layout));rows=math.ceil(len(layout)/cols)
cell_x=max(1.25,max(item[1][1] for item in layout)+.20)
cell_z=max(.68,max(item[1][2] for item in layout)+.105)
print("Passo in metri",cell_x,cell_z)
for j,(root,dim,center) in enumerate(layout):
    row,col=divmod(j,cols)
    root.rotation_euler.z=math.pi/2
    # Tutti i prodotti hanno l'asse lungo orizzontale.
    root.location=(cell_x*(col-(cols-1)/2)+center[1],-center[0],cell_z*((rows-1)/2-row)-center[2])
    root['Ingombro_mm']=list(map(float,dim*1000))
    root['Nella_collezione_02']='Attiva i ricambi per accedere alle parti di ricarica e alle trasformazioni.'
if len(pezzi)==len(catal['modelli']):assert tot==catal['total'],(tot,catal['total'])
bpy.context.view_layer.update()
print('Verifica',len(layout),tot,'triangoli')

# Ogni fotogramma mantiene il numero di banco della ricetta nel gioco.
# Si usa la scena della rastrelliera anche per gli scatti individuali.
scene.render.engine='CYCLES'
scene.cycles.samples=32
try:scene.view_settings.look='AgX - Medium High Contrast'
except TypeError:pass
scene.view_settings.exposure=-.20
scene.cycles.use_denoising=True
scene.render.resolution_x=1600
scene.render.resolution_y=1000
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.render.film_transparent=True
world=bpy.data.worlds.new("Lucernario")
world.use_nodes=True
scene.world=world
bs=world.node_tree.nodes.get('Background')
bs.inputs['Color'].default_value=(.78,.845,.96,1)
bs.inputs['Strength'].default_value=.49
camera=bpy.data.cameras.new("Banco • 80 mm")
cam=bpy.data.objects.new('Banco   /   Camera',camera);foto.objects.link(cam)
camera.lens=80
camera.clip_start=.01
scene.camera=cam
def bank(name,col,en,dim,x,y,z):
    lamp=bpy.data.lights.new(name,'AREA')
    lamp.energy=en
    lamp.color=col
    lamp.shape='RECTANGLE'
    lamp.size,lamp.size_y=dim
    obj=bpy.data.objects.new(name,lamp);foto.objects.link(obj)
    obj.parent=cam
    obj.location=(x,y,z)
    obj.rotation_euler=(Vector((0,0,-1.85))-obj.location).to_track_quat('-Z','Y').to_euler()
    return obj
bank('Imposta • Sole',(1,.814,.63),62,(1.48,1.2),-1,-.3,-.78)
bank('Imposta • Luce di banco',(1,.96,.87),78,(2.07,.49),.16,1.29,-1.66)
bank('Imposta • Blu',(.58,.78,1),110,(1.75,.59),1.07,.92,-2.88)
scene.frame_start=numeri[0];scene.frame_end=numeri[-1]
# Marcatori a fotogramma singolo. Nessun taglio o morph sui modelli.
for j,(root,dim,center) in enumerate(layout):
    i=root['Numero']
    # Rotazione inversa per ricostruire il centro del profilo.
    at=root.location+Vector((-center[1],center[0],center[2]))
    camdata=Vector((.47,-1.0,.335)).normalized()
    diag=float(np.linalg.norm(dim))
    rot=(-camdata).to_track_quat('-Z','Y')
    cam.rotation_euler=rot.to_euler()
    # Mantiene la distanza del banco illuminato. Per ogni inquadratura la focale
    # è calcolata sull'effettivo ingombro proiettato e non sulla sola diagonale.
    d=1.87
    cam.location=at+camdata*d
    vv=(forme[j]-center)@np.array(root.rotation_euler.to_matrix()).T@np.array(rot.to_matrix())
    for _ in range(4):
        p=vv[:,:2]/(d-vv[:,2:])
        mn,mx=p.min(axis=0),p.max(axis=0)
        shift=(mn+mx)*.5*d
        cam.location += rot@Vector((*shift,0))
        vv[:,:2]-=shift
    camera.lens=.816*camera.sensor_width / max(mx[0]-mn[0],(mx[1]-mn[1])*1.6)
    camera.keyframe_insert(data_path="lens",frame=i)
    cam.keyframe_insert(data_path='location',frame=i)
    cam.keyframe_insert(data_path='rotation_euler',frame=i)
    scene.timeline_markers.new(root.name,frame=i)
    # In viewport tutti, in render soltanto l'articolo corrispondente.
    for o in root.children:
        if o.get('Elemento')==3:continue
        driver=o.driver_add("hide_render").driver
        driver.type='SCRIPTED'
        driver.expression=f"frame != {i}"
scene.frame_set(20 if 20 in numeri else numeri[0])
# Vista ortografica della rastrelliera, colori originali anche in modalità solida.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type!='VIEW_3D':continue
        space=area.spaces.active
        space.overlay.show_overlays=False
        space.shading.color_type='VERTEX'
        space.shading.light='STUDIO'
        space.shading.show_cavity=True
        space.shading.cavity_type='WORLD'
        space.clip_start=.001
        r=space.region_3d
        r.view_location=(0,0,0)
        r.view_rotation=Quaternion((1,0,0),math.pi*.5)
        r.view_distance=max(cols*cell_x*.589,rows*cell_z*1.11)
        r.view_perspective='ORTHO'
testo=bpy.data.texts.new("00   •   Come usare il banco")
testo.write("""DISPENSA™   /   Stabilimento di Luco   /   Edizione 17 • Le botteghe

In modalità solida il banco mostra tutti gli articoli a grandezza naturale con i colori dei vertici.
Attiva Anteprima materiali per vedere la stampa, la carta e le finiture.
Le schede commerciali si leggono nel catalogo. Sulla scultura restano solo strumenti e motivi decorativi.

Il fotogramma 20 mostra la Sparauvetta, ID 22 nel gioco.
La linea temporale indicizza le armi. Scegli il numero di scaffale come fotogramma
e premi F12 per renderizzare quel prodotto su fondo trasparente. Gli altri rimangono disponibili in viewport.
In Raccolte trovi le famiglie e i singoli articoli. I componenti seguono i perni del gioco.
La raccolta 02 contiene gli accessori di trasformazione o ricarica, nascosti in posizione di riposo.
Il file conserva i materiali, le etichette originali incorporate e la geometria di ispezione.
L'animazione in prima persona, gli effetti, le risposte ai comandi e i materiali WebGL
vengono applicati a runtime nel gioco.
""")
bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True,check_existing=False)
print("Raccolta completata",len(pezzi),tot,len(finitura),len(bpy.data.images))

