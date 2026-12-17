"""Rig umano di Luco e nuovi movimenti originali. Richiede un Blender separato senza altri progetti."""
import bpy
import math
import sys
import json
from pathlib import Path
from mathutils import Vector as V, Matrix, Quaternion
from math import sin, cos, pi, sqrt, radians

up=V((0,1,0))
forward=V((0,0,1))
def B(p):
    return V((p[0],-p[2],p[1]))

def Y(p):
    return [round(p.x,6),round(p.z,6),round(-p.y,6)]

def solve(a,b,pole,hi,lo):
    d=b-a
    r=min(max(abs(hi-lo)+.005,d.length),hi+lo-.0002)
    d=d.normalized() if d.length>.000001 else -up
    q=pole-d*pole.dot(d)
    if q.length<.001:q=d.orthogonal()
    t=(r*r+hi*hi-lo*lo)/(2*r)
    return a+d*t+q.normalized()*sqrt(max(0,hi*hi-t*t)),a+d*r

def smooth(x):
    x=min(1,max(0,x))
    return x*x*(3-2*x)

def ease(t,a,b):
    return smooth((t-a)/(b-a))

def bell(t,a,b,c,d):
    return ease(t,a,b)*(1-ease(t,c,d))

def human(y=.89,z=0,pitch=.05,yaw=0,roll=0,ankles=None,hands=None,spread=.12,x=0,look=0,shake=0,reach=0):
    """Bersagli in metri. Gomiti e ginocchia conservano il proprio piano di flessione."""
    r=Matrix.Rotation(yaw,3,'Y')@Matrix.Rotation(roll,3,'Z')@Matrix.Rotation(pitch,3,'X')
    root=V((x,y,z))
    neck=r@up*.458
    head=neck+(r@up+up*.85).normalized()*.216
    face=Matrix.Rotation(look,3,'Y')@(r@forward+V((0,shake,.6))).normalized()
    p=[root,neck,head,head+face*.147]+[V((0,0,0))for j in range(14)]
    for i,side in enumerate((-1,1)):
        shoulder=p[4+i]=neck+r@V((side*.191,0,0))
        pelvis=p[10+i]=V((side*.095,0,0))
        foot=V(ankles[i] if ankles else (side*spread,.088,-.04*side))-root
        hand=V(hands[i] if hands else (side*.236,-.065,.14))
        elbow,palm=solve(shoulder,hand,V((side*(.68+reach),-.92,-.84)),.299,.266)
        knee,ankle=solve(pelvis,foot,V((side*.165,0,1)),.417,.418)
        p[6+i],p[8+i]=elbow,palm
        p[12+i],p[14+i]=knee,ankle
        p[16+i]=ankle+V((side*.014,-.054,.172))
    return p

def blend(a,b,t):
    return [x.lerp(y,t) for x,y in zip(a,b)]

def action(name,t):
    w=sin(t*pi)
    contact=bell(t,.06,.31,.65,.99)
    press=bell(t,.13,.45,.52,.84)
    a=human()
    if name in ('basso','appoggio_doppio','recinzione','davanzale','balcone','cornice','tetto','discesa'):
        rail=name=='recinzione'
        one=name in ('basso','recinzione')
        step=name in ('balcone','cornice','tetto')
        reverse=name=='discesa'
        if reverse:t=1-t
        brace=bell(t,.015,.24,.62,.96)
        curl=bell(t,.18,.47,.62,.89)
        advance=ease(t,.25,.83)
        lead=1 if name in ('davanzale','cornice') else -1
        shoulder_y=(.45 if step else .28)-advance*.57
        offsets=[V((-.283,shoulder_y,.495-advance*.38)),V((.281,shoulder_y+.031,.54-advance*.4))]
        if one:offsets[1]=V((.425,.23+curl*.28,-.18))
        palms=[a[8+i].lerp(point,brace)for i,point in enumerate(offsets)]
        feet=[(-.175,.09+.39*curl,.34*curl*lead-.28*brace),(.19,.1+.45*curl,-.35*curl*lead+.21*curl)]
        if step:feet[1]=(.23,.1+.58*curl,.29*curl)
        if name=='tetto':
            feet[0]=(-.32,.08+.46*curl,.41*curl)
            palms[0].x-=.19*curl
            lead=-1
        return human(.89-.128*curl,0,.089+brace*(.89 if not step else .46),
                   -.34*curl*lead+(.36*curl if rail else 0),-curl*(.48 if one else .126),
                   feet,palms,shake=.38*brace,reach=.83)
    if name in ('tirata','scaletta','scivolo_pioli','presa','uscita','sgancio'):
        p=2*pi*t
        x=.04*sin(p) if name=='scaletta' else 0
        sway=sin(p) if name=='scaletta' else 0
        palms=[(-.235,.56+.23*sway,.364),(.238,.57-.23*sway,.36)]
        ankles=[(-.117,.181-.095*sway,.233),(.11,.19+.095*sway,.23)]
        if name=='scivolo_pioli':
            palms=[(-.28,.35+.38*t,.28),(.28,.46+.26*t,.32)]
            ankles=[(-.22,.126+.11*t,.24),(.21,.27-.12*t,.24)]
            sway=.55*sin(pi*t)
        if name=='uscita':
            palms=[(-.32,.19,.276),(.31,.23,.34)]
            ankles=[(-.16,.14,.08),(.16,.554,.35)]
        if name=='sgancio':palms[0]=(-.53,.18,-.07)
        if name=='tirata':palms=[(-.24,.79-.61*t,.38),(.24,.85-.56*t,.36)]
        target=human(.855,.015,.135,.11*sway,-.058*sway,ankles,palms,x=x,shake=.38)
        return blend(a,target,ease(t,0,.66)if name=='presa' else 1-ease(t,.1,.97) if name in ('sgancio','uscita') else 1)
    if name in ('copertura','leva','pesa','trascina','spinta','porta','chiave','aprire','raccogli','resto','consegna','abbassa'):
        step=ease(t,.19,.72)
        force=sin(pi*step)
        z=.504
        y=.26
        x=-.18
        if name in ('copertura','pesa','raccogli'):
            y= -.23 + step*(.51 if name=='pesa' else .23)
        if name=='leva':y=.45-.36*step
        if name=='trascina':z=.592-.39*step
        if name=='spinta':z=.17+.51*step
        if name=='porta':x+=.42*step;z=.56-.17*step
        if name=='chiave':x-=.055*sin(t*2*pi);y+=.054*force
        if name=='abbassa':y=.77-.65*step
        if name=='consegna':y=.16+.11*w;z=.25+.41*step
        if name=='resto':x+=.27*force;y=.105+.123*sin(t*8*pi);z=.282
        if name=='aprire':x=-.07+.29*step;y=.246-.071*step;z=.58-.242*step
        second=name in ('copertura','pesa','spinta','abbassa','trascina')
        hands=[(x,y,z),(.182,y-.01,z) if second else (.14,.093,.278)]
        low=name in ('copertura','pesa','raccogli')
        target=human(.49+.108*step if low else .86-.03*force,-.13 if low else 0,.86 if low else .19+force*.14,
                     .14*step,.029+(.153*force if not second else 0),hands=hands,shake=-.46 if low else -.17)
        return blend(a,target,contact)

    if name in ('spallata','sbilanciato','ripresa','scivolata','impatto','copriti','svolta'):
        sway=sin(2*pi*t)
        weight=smooth(t) if name=='ripresa' else w
        target=human(.56 if name=='scivolata' else .72,0,-.51 if name=='scivolata' else .474,
             -.7*sway if name=='svolta' else .23*sway,-.26,spread=.25,
             hands=[(-.55,.46,.23),(.34,.59,.31)] if name in ('sbilanciato','ripresa') else [(-.056,.62,.29),(.24,.23,.44)],
             ankles=[(-.146,.127,.62),(.13,.134,.39)] if name=='scivolata' else None)
        if name=='copriti':target=human(.612,-.08,.664,-.18,.13,hands=[(-.048,.66,.193),(.027,.71,.171)])
        if name=='impatto':target=human(.654,-.08,-.244,.347,.054,hands=[(-.396,.192,.186),(.471,.066,.171)])
        if name=='spallata':target=human(.76,.078,.51,.62,-.25,hands=[(.123,.39,.29),(.29,.28,-.21)])
        return blend(a,target,1-weight if name=='ripresa' else weight)
    if name in ('cellulare','occhiali','espresso','giornale','va_via','ma_come','pizzico','accordo','qui','amico','starnuto','mani_fianchi'):
        n=sin(4*pi*t)
        hands={
          'cellulare':[(-.074,.312,.362),(.067,.278+.02*n,.379)],
          'occhiali':[(-.087,.661,.138),(.23,.044,.26)],
          'espresso':[(-.032,.61,.175),(.27,.01,.12)],
          'giornale':[(-.198,.238,.317),(.215,.267,.327)],
          'va_via':[(-.49,.415+.15*n,.268),(.18,.106,.32)],
          'ma_come':[(-.424,.32+.1*n,.32),(.474,.302+.143*n,.326)],
          'pizzico':[(-.123,.5+.14*n,.324),(.14,.36+.09*n,.32)],
          'accordo':[(-.085,.098,.31),(.29,.064,.08)],
          'qui':[(-.514,.466,.438),(.17,.04,.112)],
          'amico':[(-.413,.438,.396),(.43,.46,.324)],
          'starnuto':[(-.02,.575,.21),(.122,.361,.311)],
          'mani_fianchi':[(-.17,.015,.061),(.17,.045,.062)]}[name]
        target=human(.89,0,.074+.42*press*(name=='starnuto'),.117*n,.067*n,hands=hands,shake=-.464 if name in ('cellulare','giornale')else -.012)
        return blend(a,target,contact)
    if name in ('doppio','campana','morso','titoli','foschia','feroce','scossa','artiglio'):
        # Anticipazione, accento e coda distinti per ciascun antagonista.
        v=sin(pi*t*4)
        d=sin(pi*ease(t,.15,.77))
        poses={
          'doppio':[(-.079,.375,.265),(.12,.44,.256)],
          'campana':[(-.23,.764-.65*d,.297),(.17,.82-.5*d,.267)],
          'morso':[(-.144,.624,.262),(.16,.57,.21)],
          'titoli':[(-.546,.53,.43),(.58,.392,.35)],
          'foschia':[(-.433,.49+.255*v,.164),(.425,.53-.18*v,.016)],
          'feroce':[(-.4,.725,.28),(.28,.841,.23)],
          'scossa':[(-.39,.574,.09),(.48,.32,.363)],
          'artiglio':[(-.48+.524*d,.482,.132+.521*d),(.22,.13,-.154)]}
        target=human(.746+.084*d,.023,.26+.315*d if name!='foschia'else -.071,
             v*(.46 if name=='scossa' else .15),.112*v,spread=.222,hands=poses[name],shake=.13+.14*v,look=.13*v)
        return blend(a,target,w)
    raise KeyError(name)

durations={
  'basso':.55,'appoggio_doppio':.67,'recinzione':.72,'davanzale':.71,'balcone':.92,'cornice':.82,'tetto':.75,'discesa':.8,
  'tirata':.68,'scaletta':.87,'scivolo_pioli':.67,'presa':.47,'uscita':.67,'sgancio':.44,
  'copertura':1.33,'leva':.66,'pesa':1.12,'trascina':.87,'spinta':.89,'porta':.81,'chiave':.63,'aprire':.57,'raccogli':.77,'resto':.92,'consegna':1.21,'abbassa':1.1,
  'spallata':.53,'sbilanciato':.55,'ripresa':.66,'scivolata':.73,'impatto':.41,'copriti':.66,'svolta':.71,
  'cellulare':2.9,'occhiali':1.59,'espresso':2.53,'giornale':3.68,'va_via':1.83,'ma_come':2.25,'pizzico':1.66,'accordo':1.54,'qui':2.15,'amico':1.72,'starnuto':1.28,'mani_fianchi':2.65,
  'doppio':1.36,'campana':1.66,'morso':1.31,'titoli':1.56,'foschia':2.04,'feroce':1.79,'scossa':.73,'artiglio':.78}

def make_rig():
    rig=bpy.data.armatures.new('Luco · ossatura in metri')
    obj=bpy.data.objects.new('Stefanino · interprete',rig)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    obj.show_in_front=True
    rig.display_type='OCTAHEDRAL'
    bpy.ops.object.mode_set(mode='EDIT')
    p=human()
    bones=[]
    def add(name,parent,start,end):
        b=rig.edit_bones.new(name)
        b.head=B(p[0]+p[start] if start else p[0])
        b.tail=B(p[0]+p[end])
        if parent:b.parent=rig.edit_bones[parent]
        bones.append((name,start,end))
    add('bacino',None,0,1)
    add('collo','bacino',1,2)
    add('sguardo','collo',2,3)
    for j,s in enumerate(('.R','.L')):
        add('clavicola'+s,'bacino',1,4+j)
        add('braccio'+s,'clavicola'+s,4+j,6+j)
        add('avambraccio'+s,'braccio'+s,6+j,8+j)
        add('anca'+s,'bacino',0,10+j)
        add('coscia'+s,'anca'+s,10+j,12+j)
        add('gamba'+s,'coscia'+s,12+j,14+j)
        add('piede'+s,'gamba'+s,14+j,16+j)
    bpy.ops.object.mode_set(mode='OBJECT')
    return obj,bones

def record(obj,bones,seq,title):
    anim=obj.animation_data_create()
    act=bpy.data.actions.new(title)
    act.use_fake_user=True
    anim.action=act
    joints=[obj.pose.bones[name]for name,a,b in bones]
    rest={b.name:b.bone.matrix_local.copy()for b in joints}
    before={}
    for frame,p in enumerate(seq):
        world={}
        for (name,a,b),joint in zip(bones,joints):
            u,v=(p[0]+p[a] if a else p[0]),p[0]+p[b]
            mat=rest[name]
            loc=B(u);dir=B(v)-loc
            rot=mat.col[1].xyz.rotation_difference(dir.normalized())
            # Posizione e rotazione globali vengono ricondotte allo spazio dell'osso padre.
            goal=(rot.to_matrix()@mat.to_3x3()).to_4x4()
            goal.translation=loc
            world[name]=goal
            if joint.parent:
                par=joint.parent.name
                tr=mat.inverted()@rest[par]@world[par].inverted()@goal
            else: tr=mat.inverted()@goal
            q=tr.to_quaternion()
            if name in before and before[name].dot(q)<0:q.negate()
            before[name]=q
            joint.rotation_mode='QUATERNION'
            joint.rotation_quaternion=q
            joint.location=tr.translation
            joint.keyframe_insert('location',frame=frame,group=name)
            joint.keyframe_insert('rotation_quaternion',frame=frame,group=name)
    return act

def export(src,out):
    # L'esportazione rilegge il risultato del valutatore di Blender.
    scene=bpy.context.scene
    scene.render.fps=30
    scene.frame_start=0
    obj,bones=make_rig()
    table={}
    for name,dur in durations.items():
        n=round(dur*30)
        seq=[action(name,k/n)for k in range(n+1)]
        act=record(obj,bones,seq,'Luco · '+name)
        loop=name=='scaletta'
        samples=[]
        for i in range(n+1):
            scene.frame_set(i)
            points=[None]*18
            root=obj.pose.bones['bacino'].head.copy()
            points[0]=Y(root)
            for bone,a,b in bones:
                points[b]=Y(obj.pose.bones[bone].tail-root)
            samples.append(points)
        table[name]=dict(points=samples,loop=loop)
    src.write_text(json.dumps(table,separators=(',',':')))
    selected=bpy.data.actions.get('Luco · scaletta')
    obj.animation_data.action=selected
    scene.frame_end=int(selected.frame_range[1])
    scene.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True)
    return {'azioni':len(table),'fotogrammi':sum(len(v['points'])for v in table.values())}

if __name__=='__main__':
    locations=sys.argv[sys.argv.index('--')+1:]
    if bpy.data.filepath:raise RuntimeError("Aprire Blender con impostazioni di fabbrica")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    print(export(*(Path(n).resolve()for n in locations[:2])))
