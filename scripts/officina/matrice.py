"""Stabilimento di Luco. Matrici scolpite in Blender per i pezzi ricorrenti.

Coordinate di disegno in mm della vista operatore (+Y verso l'alto, +Z davanti).
La libreria si costruisce in una raccolta isolata, senza operatori dipendenti
dalla selezione. Non si sostituisce né si modifica la scena già aperta.
"""
import bpy
import bmesh
import json
import math
import struct
from collections import defaultdict
from mathutils import Vector, Matrix, Euler
from math import sin, cos, radians, pi, tau
from pathlib import Path

# Nome, colore sRGB, finitura del renderer, metallicità e rugosità per Blender.
PALETTE = {
    'oro': (0xe6ad5a,2,.86,.25),'ambra': (0xba692d,2,.7,.39),
    'rame': (0xb7623a,2,.78,.33),'ferro': (0x47413d,1,.78,.36),
    'inox': (0xc0b9ae,1,.88,.31),'stagno': (0x84786b,1,.84,.39),
    'fondo':(0x2c231e,3,.15,.69),'verde':(0x31594a,0,.19,.28),
    'rosso': (0xb02a1e,16,.18,.25),'avorio':(0xffe2a5,17,.06,.45),
    'smalto':(0xddd1b1,19,.2,.17),'rubino':(0xb13420,7,.12,.13),
    'lume':(0xffd363,14,.05,.15),'bruno':(0x663723,21,.06,.64),
    'cuoio':(0x914321,21,.03,.58),'legno':(0xb76a37,9,0,.6),
    'filo':(0xefd6aa,13,.03,.74),'cera':(0x921e19,16,.03,.44),
    'salvia':(0x5b862f,12,0,.54),'menta':(0x7caf39,12,0,.59),
    'nervo':(0xbec65b,12,0,.5),'buccia':(0x8c2e11,18,.04,.54),
    'chicco':(0xdec16f,20,0,.49),'crema':(0xffe8ba,11,0,.35),
    'miele':(0xe99620,8,.02,.22),'corteccia':(0x865342,9,.04,.61),
    'osso':(0xe7be86,22,.01,.63),'salsa':(0xb03112,8,0,.37),
    'semi':(0xecc780,22,.02,.56),'bacca':(0xc22420,18,.08,.21),
}
def linear(n):
    a=n/255
    return a/12.92 if a<.04045 else ((a+.055)/1.055)**2.4

class Banco:
    def __init__(self, raccolta, materiali):
        self.raccolta=raccolta
        self.materiali=materiali
        self.tavola={}


    def nuovo(self, nome):
        self.nome=nome
        self.matrice=Matrix.Identity(4)
        self.bm=bmesh.new()


    def trasforma(self,p=(0,0,0),ang=(0,0,0)):
        m=self.matrice
        self.matrice=m @ Matrix.Translation(p) @ Euler(ang,'XYZ').to_matrix().to_4x4()
        return m

    def aggiungi(self,geometry,mat,bev=0,seg=2,piatto=False):
        vs,fs=geometry
        m=bmesh.new()
        pt=[m.verts.new(self.matrice@Vector(v)) for v in vs]
        for f in fs:
            m.faces.new([pt[j] for j in f])
        if bev:
            m.normal_update()
            edges=[e for e in m.edges if e.is_manifold and e.calc_face_angle()>.42]
            if edges:
                bmesh.ops.bevel(m,geom=edges,offset=bev,segments=seg,affect='EDGES',profile=.59,clamp_overlap=True)
        m.normal_update()
        indice=list(PALETTE).index(mat)
        dd={v:self.bm.verts.new(v.co) for v in m.verts}
        for f in m.faces:
            face=self.bm.faces.new([dd[v] for v in f.verts])
            face.material_index=indice
            face.smooth=not piatto
        m.free()

    def lastra(self,xy,z,h,c,bevel=.3,seg=2):
        n=len(xy)
        if sum(xy[i][0]*xy[(i+1)%n][1]-xy[i][1]*xy[(i+1)%n][0] for i in range(n))<0:xy=xy[::-1]
        vs=[(x,y,z+q*h/2) for q in (-1,1) for x,y in xy]
        fs=[tuple(reversed(range(n))),tuple(range(n,2*n))]
        for i in range(n):
            j=(i+1)%n
            fs.append((i,j,n+j,n+i))
        self.aggiungi((vs,fs),c,bevel,seg,True)

    def piano(self,p,dim,c,b=.27,ang=0,seg=2):
        x,y,h=dim[0]/2,dim[1]/2,dim[2]
        old=self.trasforma(p,(0,0,ang))
        self.lastra([(-x,-y),(x,-y),(x,y),(-x,y)],0,h,c,b,seg)
        self.matrice=old

    def tornio(self,p,profile,c,n=24,forma=None):
        v=[];f=[];last=None
        for j,(z,r) in enumerate(profile):
            row=[]
            for i in range(n if r else 1):
                a=tau*i/n
                w=r*(forma(a,z,j) if forma else 1)
                row.append(len(v))
                v.append((p[0]+w*cos(a),p[1]+w*sin(a),p[2]+z))
            if last is not None:
                for i in range(n):
                    k=(i+1)%n
                    if len(last)==1:f.append((last[0],row[k],row[i]))
                    elif len(row)==1:f.append((last[i],last[k],row[0]))
                    else:f.append((last[i],last[k],row[k],row[i]))
            last=row
        self.aggiungi((v,f),c)

    def disco(self,p,r,h,c,n=18):
        d=h/2;b=min(d*.52,r*.16,.63)
        self.tornio(p,[(-d,0),(-d,r-b),(-d+b,r),(d-b,r),(d,r-b),(d,0)],c,n)

    def bordino(self,p,r,t,c,n=24,m=6):
        self.tornio(p,[(t*sin(tau*i/m),r+t*cos(tau*i/m)) for i in range(m+1)],c,n)

    def corda(self,path,r,c,n=7):
        desc=[Vector(pt[:3]) for pt in path]
        # Trasporto a rotazione minima. La sezione è sulla bisettrice
        # anche con segmenti di lunghezza molto diversa. Le due estremità
        # del moschettone e della fibbia condividono l'anello di chiusura.
        a=Vector((0,0,1));vs=[];fs=[]
        unito=len(desc)>3 and (desc[-1]-desc[0]).length<1.e-5
        direzioni=[(q-p).normalized() for p,q in zip(desc,desc[1:])]
        if unito:desc.pop()
        prima=direzioni[-1] if unito else direzioni[0]
        raggi=[];pendenze=[];assi=[]
        for i,p in enumerate(desc):
            dopo=direzioni[min(i,len(direzioni)-1)]
            assi.append((prima+dopo).normalized())
            raggi.append(path[i][3] if len(path[i])==4 else r)
            pendenze.append(.5*(prima-dopo).length)
            prima=dopo
        for i in range(len(direzioni)):
            j=(i+1)%len(desc)
            largo=raggi[i]*pendenze[i]+raggi[j]*pendenze[j]
            scala=min(1.,.94*(desc[j]-desc[i]).length/max(.001,largo))
            raggi[i]*=scala
            raggi[j]*=scala
        for i,(p,d,t) in enumerate(zip(desc,assi,raggi)):
            if i:a=assi[i-1].rotation_difference(d) @ a
            a=a-a.dot(d)*d
            if a.length<.001:a=d.orthogonal()
            a.normalize()
            b=d.cross(a)
            start=len(vs)
            for j in range(n):
                q=tau*j/n
                vs.append(tuple(p+t*(a*cos(q)+b*sin(q))))
                if i:
                    u=start+j;v=start+(j+1)%n
                    fs.append((u-n,v-n,v,u))
        if unito:
            shift=min(range(n),key=lambda k:sum((Vector(vs[start+i])-Vector(vs[(i+k)%n])).length_squared for i in range(n)))
            for j in range(n):
                k=(j+1)%n
                fs.append((start+j,start+k,(k+shift)%n,(j+shift)%n))
        else:
            fs.append(tuple(reversed(range(n))))
            fs.append(tuple(range(len(vs)-n,len(vs))))
        self.aggiungi((vs,fs),c)

    def arco(self,f,r,c,n=15,v=6):
        self.corda([f(i/n) for i in range(n+1)],r,c,v)

    def seme(self,p,dim,c,rot=(0,0,0),n=10,taglio=0):
        old=self.trasforma(p,rot)
        self.matrice=self.matrice@Matrix.Diagonal(Vector((*dim,1)))
        m=max(4,n//2)
        self.tornio((0,0,0),[(-cos(pi*i/m),sin(pi*i/m) if i and i<m else 0) for i in range(m+1)],c,n,lambda a,z,j:1+taglio*sin(3*a+z))
        self.matrice=old

    def chiudi(self):
        bm=self.bm
        bm.normal_update()
        for edge in bm.edges:
            edge.smooth=edge.is_manifold and edge.calc_face_angle(0)<.96
        bmesh.ops.triangulate(bm,faces=list(bm.faces),quad_method='BEAUTY',ngon_method='BEAUTY')
        bm.normal_update()
        mesh=bpy.data.meshes.new('D74 | '+self.nome)
        for m in self.materiali:mesh.materials.append(m)
        bm.to_mesh(mesh)
        bm.free()
        mesh.update()
        obj=bpy.data.objects.new('D74 | '+self.nome,mesh)
        self.raccolta.objects.link(obj)
        i=len(self.tavola)
        obj.location=((i%6-2.5)*.12, -(i//6)*.113,0)
        obj.rotation_euler.x=pi/2
        obj.scale=(.001,)*3
        obj['pezzo']=self.nome
        # Separa i normali discontinui sul perimetro delle incisioni.
        points=[];polys=[];table={}
        for f in mesh.polygons:
            for index in f.loop_indices:
                v=mesh.loops[index].vertex_index
                xyz=mesh.vertices[v].co
                normal=mesh.corner_normals[index].vector
                key=(v,f.material_index,*[round(n*1000) for n in normal])
                if key not in table:
                    table[key]=len(points)
                    points.append([*[round(q*128) for q in xyz],f.material_index])
                polys.append(table[key])
        self.tavola[self.nome]=[points,polys]
        obj['triangoli']=len(polys)//3
        return obj


def metalli(b):
    b.nuovo('vite')
    b.disco((0,0,-.41),5.05,1.06,'ferro',13)
    b.disco((0,0,.26),4.31,1.38,'stagno',6)
    b.disco((0,0,.91),3.28,1.43,'oro',14)
    b.piano((0,0,1.64),(4.72,.85,.28),'fondo',.09,.59,1)
    b.chiudi()

    b.nuovo('rivetto')
    b.disco((0,0,0),3.29,1.11,'ambra',14)
    b.seme((0,0,.64),(2.5,2.5,1.07),'oro',n=10)
    b.chiudi()

    b.nuovo('fiore')
    b.disco((0,0,-1),16,3.2,'ferro',20)
    b.bordino((0,0,1),14.6,1.45,'oro',32)
    b.disco((0,0,1),12.75,1.65,'verde',23)
    for i in range(9):
        old=b.trasforma(ang=(0,0,i*tau/9))
        b.lastra([(0,2),(2.01,7),(.69,10.7),(0,11.7),(-1.84,8)],2.06,1.27,'oro',.12,1)
        b.matrice=old
    b.disco((0,0,2.3),4.32,2.27,'ambra',12)
    b.seme((0,0,3.23),(3.03,3.03,1.87),'rubino',n=12)
    b.chiudi()

    b.nuovo('ingranaggio')
    b.disco((0,0,0),14.4,5,'ambra',27)
    b.bordino((0,0,2.45),11.61,.98,'oro',24)
    for i in range(15):
        old=b.trasforma(ang=(0,0,i*tau/15))
        b.lastra([(-2.34,13.31),(2.34,13.31),(1.59,17.54),(-1.54,17.54)],0,4.49,'oro',.31,1)
        if i%3==0:b.disco((0,8.64,2.421),2.17,.45,'fondo',9)
        b.matrice=old
    b.disco((0,0,3.21),5.57,3.6,'ferro',6)
    b.disco((0,0,5),3.14,1.46,'inox',11)
    b.piano((0,0,5.78),(4.32,.8,.11),'fondo',.02,.31,1)
    b.chiudi()

    b.nuovo('sfiato')
    b.lastra([(-25,-8),(-20,-12),(21,-12),(25,-8),(25,8),(20,12),(-20,12),(-25,8)],-1,3.67,'ferro',.93,2)
    for k in range(-2,3):
        b.piano((k*6,0,.84),(3.83,14,.71),'fondo',.29,-.33,1)
        b.piano((k*6+1.5,1,1.45),(1.97,13.58,2.16),'rame',.56,-.33,2)
    for s in (-1,1):b.disco((s*20.4,0,1.4),2.32,2.42,'oro',7)
    b.chiudi()

    b.nuovo('quadrante')
    b.tornio((0,0,0),[(-14,0),(-14,13),(-13,18),(-10,23),(-6,24),(2,24),(4,23),(5,20),(5,18),(1,18),(1,0)],'ferro',32)
    b.bordino((0,0,3.72),21.15,2.87,'oro',33,7)
    b.bordino((0,0,2.52),18.8,1.07,'fondo',27)
    b.disco((0,0,2.21),19.5,1.84,'smalto',36)
    b.arco(lambda t:(-16.81*sin(2.26-3.37*t),16.81*cos(2.26-3.37*t),3.22),.87,'verde',19,4)
    b.arco(lambda t:(16.81*sin(1.23+1.03*t),16.81*cos(1.23+1.03*t),3.22),.87,'rosso',9,4)
    for i in range(25):
        old=b.trasforma(ang=(0,0,-2.3+i*4.6/24))
        b.piano((0,13.98,3.21),(.74 if i%4 else 1.42,2.51 if i%4 else 4.36,.29),'fondo',0,0,1)
        b.matrice=old
    b.lastra([(-2,-1),(13,10),(1.4,-2),(0,-5),(-4,-3)],3.61,.63,'rosso',.12,1)
    b.disco((0,0,4.21),2.63,1.84,'oro',11)
    for i in range(3):b.piano((0,-7.1-1.34*i,3.21),(8-i*1.62,.45,.2),'ferro',0)
    b.chiudi()

    b.nuovo('farfalla')
    b.disco((0,0,-4),11,11,'ambra',8)
    b.disco((0,0,3),5,16,'ferro',15)
    b.bordino((0,0,11),18,3.56,'rosso',32,8)
    for i in range(5):
        old=b.trasforma(ang=(0,0,i*tau/5))
        b.lastra([(-3,2),(-1,16),(.4,18),(3.1,9),(2.6,3)],11,4.32,'rosso',.47)
        b.matrice=old
    b.disco((0,0,13),6.25,5.27,'oro',6)
    b.disco((0,0,15.29),3.62,1.86,'stagno',10)
    b.chiudi()

    b.nuovo('manovella')
    b.disco((0,0,0),12,8,'ambra',20)
    b.lastra([(-7,0),(-6,-7),(8,-8),(32,-4),(40,-6),(49,-4),(50,3),(45,7),(23,5),(4,8),(-6,7)],4.5,5.7,'oro',.8)
    b.disco((0,0,8),6,4,'ferro',6)
    b.disco((0,0,10.4),3.7,2.4,'inox',10)
    b.tornio((41,0,7),[(-7,0),(-7,4),(1,4),(4,6),(9,7),(21,6.4),(29,8.11),(34,7),(37,5),(38,0)],'legno',17)
    for z in (11,38):b.bordino((41,0,z),6.71,1.46,'ambra',16)
    b.chiudi()

    b.nuovo('gancio')
    b.piano((0,0,-2),(19,34,5),'ferro',1.7)
    b.piano((0,8.9,.5),(15,13,3.61),'oro',.89)
    for s in (-1,1):
        b.disco((s*4.51,11,2.72),1.66,1.43,'ferro',8)
        b.corda([(s*4.9,7,2),(s*5.4,7,9),(s*5.7,-4,11),(s*6,-10,6)],1.38,'inox',8)
    b.lastra([(-6,-14),(6,-14),(6,-2),(0,1),(-6,-2)],5.18,4,'ambra',.78)
    b.piano((0,-14,6.72),(10.53,12,2.71),'rosso',.96)
    b.piano((0,-7,7.8),(16,3,3.37),'oro',.72)
    b.chiudi()

    b.nuovo('cerniera')
    for sign in (-1,1):
        b.piano((0,sign*7.37,-1),(29,9,2.7),'ambra',.73)
        for k in (-1,1):b.disco((k*10,sign*7.37,.29),1.9,1.73,'ferro',7)
    old=b.trasforma(ang=(0,pi/2,0))
    b.disco((0,0,0),2.3,33,'ferro',11)
    for z in (-11,-3.66,3.66,11):b.disco((0,0,z),3.76,6.93,'oro',12)
    b.matrice=old
    b.chiudi()

    b.nuovo('dente')
    b.lastra([(-18,0),(-16,4),(-9,6),(-6,12),(6,12),(9,6),(16,4),(18,0),(17,-3),(-17,-3)],0,13,'ferro',1)
    b.disco((0,18,0),11.2,12,'ambra',20)
    b.disco((0,18,6.12),8.8,1.41,'verde',20)
    b.lastra([(-4,12),(0,20),(4,12)],7.1,1.25,'avorio',.23)
    b.seme((0,20,7.75),(1.84,1.84,1.63),'lume',n=8)
    for s in (-1,1):b.disco((s*10,2,6.63),1.72,1.82,'oro',9)
    b.chiudi()

    b.nuovo('mirino')
    b.piano((0,2,0),(38,9,16),'ferro',1.51)
    for i in (-1,1):
        b.corda([(i*12,2,0),(i*15,13,0),(i*14,21,0),(i*9,26,0),(i*5,26,0)],2.33,'oro',9)
        b.disco((i*11,2.36,8),2.54,1.91,'stagno',7)
    b.lastra([(-3.8,4),(-1.27,17),(1.27,17),(3.81,4)],0,4.1,'ambra',.33)
    b.seme((0,17,2),(2.39,2.33,2.26),'lume',n=10)
    b.chiudi()

    b.nuovo('leva')
    b.lastra([(-21,0),(-2,2),(16,0),(23,-3),(23,-9),(13,-14),(7,-19),(2,-32),(-1,-35),(-6,-34),(-10,-29),(-8,-25),(-3,-14),(-7,-9),(-17,-6)],0,9,'ambra',1.14,2)
    b.disco((3,-6,0),6.29,13,'ferro',12)
    for z in (-7,7):b.disco((3,-6,z),3.37,1.47,'inox',8)
    b.chiudi()

# I personaggi tascabili e le insegne del gruppo condividono lo stesso atlante.
allegato=Path(__file__).with_name('compagnia.py')
exec(compile(allegato.read_text(),str(allegato),'exec'))
def costruisci(out):
    out.mkdir(parents=True,exist_ok=True)
    col=bpy.data.collections.new('DISPENSA | Atelier 1974')
    col.use_fake_user=True
    mats=[]
    for name,(rgb,style,mt,rg) in PALETTE.items():
        m=bpy.data.materials.new('D74 | '+name)
        m.diffuse_color=tuple(linear(rgb>>n&255) for n in (16,8,0))+(1.0,)
        m.metallic=mt
        m.roughness=rg
        m['finitura']=style
        mats.append(m)
    b=Banco(col,mats)
    metalli(b)
    if 'ingredienti' in globals():ingredienti(b)
    if 'stemmi' in globals():stemmi(b)
    if 'attacchi' in globals():attacchi(b)
    compagnia(b)
    (out/'matrici.json').write_text(json.dumps({'pezzi':b.tavola,'colori':[(rgb,st) for rgb,st,m,r in PALETTE.values()]},separators=(',',':')))
    destinazione=out/'Matrici.blend'
    bpy.data.libraries.write(str(destinazione),{col},fake_user=True,compress=True)
    return {'libreria':col.name,'matrici':len(col.objects),'triangoli':sum(len(f)//3 for p,f in b.tavola.values()),'file':str(destinazione),'bytes':destinazione.stat().st_size}

def ingredienti(b):
    b.nuovo('basilico')
    v=[];f=[]
    for i in range(15):
        t=(i+.1)/14.2
        w=sin(pi*t)**.71*(10.5+1.3*sin(tau*t)+.64*sin(39*t))
        for j in range(7):
            a=(j-3)/3
            v.append((a*w-1.6*sin(pi*t),34*t+.69*a*a,-2+4.6*sin(pi*t)+1.61*sin(8*t)-a*a*3.2+.33*sin(39*t)*a))
            if i and j:
                k=i*7+j
                f.append((k-8,k-7,k,k-1))
    n=len(v)
    v += [(x,y,z-.53) for x,y,z in v]
    f += [tuple(i+n for i in reversed(poly)) for poly in f]
    edge=[*range(7),*range(13,105,7),*range(103,97,-1),*range(91,0,-7)]
    for i,a in enumerate(edge):
        d=edge[(i+1)%len(edge)]
        f.append((d,a,a+n,d+n))
    b.aggiungi((v,f),'salvia')
    b.arco(lambda t:(-1.6*sin(t*pi),34*t,-1.55+4.6*sin(pi*t)+1.61*sin(8*t),.61-.48*t),.45,'nervo',18,5)
    for k in range(1,6):
        for q in (-1,1):
            def curva(u):
                t=k/7+u*.123
                return (-1.56*sin(pi*t)+q*u*sin(pi*t)**.71*9.48,34*t,-1.63+4.6*sin(pi*t)+1.61*sin(8*t)-2.5*u**2,.26-.17*u)
            b.arco(curva,.3,'menta',7,4)
    b.chiudi()

    b.nuovo('spiga')
    b.corda([(0,-8,0,.94),(-1,2,.1,.84),(.56,25,.46,.71),(.35,37,.1,.43)],.6,'ambra',5)
    for i in range(6):
        for q in (-1,1):
            y=5.4*i+(q+1)*.95
            b.seme((3.34*q,y+4,.78),(2.08,5,1.87),'oro' if i%3!=1 else 'chicco',(0,0,-q*.67),8,.06)
            b.corda([(5.74*q,y+6,.72,.49),(8.37*q,y+11,1,.12)],.37,'oro',4)
    b.seme((0,36,0),(2.33,5,2.12),'oro',n=8)
    b.chiudi()

    b.nuovo('ulivo')
    b.arco(lambda t:(5*t*t-1,t*42,sin(6*t),1.15-.91*t),1,'corteccia',9)
    for i in range(6):
        s=(-1)**i
        b.seme((s*6+i*.43,i*5.51+10,1.65),(3.62,10.66,1.26),'salvia' if s>0 else 'menta',(.12,s*.4,-s*.682),10,.06)
    for i in range(3):b.seme(((-1)**i*3.7,6.32+i*7,4.4),(4.64,6.12,4.16),'verde' if i!=1 else 'fondo',(.16,.36,i),10,.012)
    b.chiudi()

    b.nuovo('rametto')
    b.corda([(0,-3,0,.89),(.6,28,0,.72),(-2,60,2,.21)],1,'corteccia',6)
    for i in range(17):
        a=1.74*i
        b.corda([(cos(a)*.48,3*i,.6*sin(a),.94),(5*cos(a),3*i+7,2.31*sin(a),1.29),(9*cos(a),3*i+15,3.51*sin(a),.11)],1,'menta' if i%4==0 else 'salvia',5)
    b.chiudi()

    b.nuovo('peperone')
    def peperoncino(t):
        return (18*t**2-4*t,52*t,7*sin(t*4.29),7.65*max(.021,(1.0-t**1.52))*(.6+.4*min(1,t*12)))
    b.arco(peperoncino,7,'bacca',26,13)
    b.corda([(-5,-14,4,1.21),(-2,-11,2,2.12),(-1,-3,1,2.4),(0,0,0,5.7),(0,4,2,5)],2.3,'salvia')
    for i in range(6):
        a=tau*i/6
        b.corda([(0,-1,0,3.21),(5*cos(a),1,6*sin(a),2.52),(8*cos(a),9,8*sin(a)+3,.14)],2,'menta',5)
    b.chiudi()

    b.nuovo('ciliegie')
    for q in (-1,1):
        b.arco(lambda t:(q*9.51*(1-t)**1.38,29*t+q*3.96*(1-t),q*4.55*cos(t*1.6)),.76,'salvia',14,5)
        b.seme((q*9.32,3.27*q,q*4.63),(10.41,9.33,10),'bacca',(.16*q,.34,.34),14,.042)
        b.seme((q*9.32-3,3.27*q+4.51,q*4.63+8),(1.37,2.33,.84),'crema',(.24,0,-.7),7)
    b.seme((6,26,0),(4.81,10.2,1.69),'menta',(.14,.2,1.09),10,.055)
    b.chiudi()

    b.nuovo('panna')
    b.arco(lambda t:(13.36*(1-t)*cos(12.62*t)+5.28*t**7,13.36*(1-t)*sin(12.62*t),t*24+8*t**8,5.83*(1-t**3)+.21),6.1,'crema',46,11)
    b.chiudi()

    b.nuovo('agrumi')
    b.disco((0,0,0),26,6.3,'miele',26)
    b.disco((0,0,2),23.81,3.24,'crema',25)
    for i in range(10):
        old=b.trasforma(ang=(0,0,i*tau/10))
        b.lastra([(.71,2.41),(5.93,19.96),(4.14,21.62),(0,22),(-4.14,21.62),(-5.93,19.96),(-.71,2.41)],3.65,1.47,'miele',.26,1)
        if i%2:b.seme((1.67,13,4.44),(1.24,2.87,.41),'crema',(0,0,.289),8)
        b.matrice=old
    b.chiudi()

    b.nuovo('anice')
    for i in range(8):
        old=b.trasforma(ang=(0,0,i*tau/8))
        b.arco(lambda t:(2.63*sin(t*tau),1.3+7.11*(1-cos(t*tau)),1.72*t),1.12,'buccia',14,5)
        b.seme((0,7,.87),(1.83,4.23,1.57),'ambra',(.103,-.22,.12),9,.08)
        b.matrice=old
    b.seme((0,0,.84),(2.92,2.74,3.45),'corteccia',n=9)
    b.chiudi()

    b.nuovo('caffe')
    b.seme((0,0,-1.18),(7.1,9.63,4.11),'fondo',n=12,taglio=.061)
    for s in (-1,1):
        b.seme((s*3.07,0,1),(3.93,8.87,3.31),'bruno',(.21*s,.29*s,.05),11,.055)
    b.arco(lambda t:(sin(t*6)*.71,14*(t-.5),3.87-8*(t-.5)**2),.51,'fondo',11,5)
    b.chiudi()

    b.nuovo('fragola')
    b.tornio((0,0,0),[(-14,0),(-13,3),(-7,8),(3,13),(8,12),(11,9),(12,0)],'bacca',18,lambda a,z,j:1+.042*cos(6*a+.33*z))
    for i in range(20):
        a=i*2.39996
        z=-10+i
        r=12.97-.042*(z-4)**2
        b.seme((r*cos(a),r*sin(a),z),(.76,.67,1.28),'semi',n=6)
    for i in range(5):
        a=i*tau/5
        b.seme((5*sin(a),5*cos(a),11.6),(3.24,6.92,1.48),'menta',(-.21,0,-a),8)
    b.chiudi()

    b.nuovo('candito')
    b.lastra([(-8,-5),(-3,-8),(6,-6),(8,4),(1,8),(-7,5)],0,11,'miele',2.1)
    for i in range(9):
        a=2.4*i
        b.seme((cos(a)*4.63,sin(a)*4.55,5.67),(.64,.69,.69),'semi',n=6)
    b.chiudi()

def stemmi(b):
    b.nuovo('sigillo')
    def colata(a,z,j):
        return 1+(sin(7*a)+.72*sin(12*a+1.45)+.18*cos(17*a))*(.067 if j<5 else .007)
    b.tornio((0,0,0),[(-2,0),(-1.8,14),(-1,17),(1.2,18.2),(2,16.84),(2.4,13.3),(1.8,12),(1.2,11.1),(1.1,0)],'cera',46,colata)
    b.bordino((0,0,1.83),11.56,1.1,'rosso',28)
    b.lastra([(-6,-7),(-6,7),(-1,7),(-1,-7)],1.66,1.22,'oro',.18,1)
    b.arco(lambda t:(-2.4+9*sin(pi*t),6.08*cos(pi*t),2.16),1.37,'oro',16)
    b.chiudi()

    b.nuovo('medaglia')
    b.tornio((0,0,0),[(-2,0),(-2,18),(-1,21),(2,21),(3,20),(3,17),(2,16),(2,0)],'oro',56,lambda a,z,j:1+.026*cos(14*a) if 1<=j<=4 else 1)
    b.disco((0,0,2.1),16.84,1.2,'rosso',27)
    b.bordino((0,0,2.6),15.3,.64,'oro',24,5)
    b.lastra([(-10,7.5),(-1,7.5),(-1,5),(-6,-7),(-9,-7),(-4,5),(-10,5)],3.1,1.37,'avorio',.16,1)
    b.lastra([(4,8),(7,8),(1,-.45),(10,-.45),(10,-3.1),(-1.71,-3.1),(-1.71,-.81)],3.1,1.37,'avorio',.16,1)
    b.piano((6,-2.81,3.2),(2.96,9.46,1.48),'avorio',.17)
    b.chiudi()

    b.nuovo('fiocco')
    for s in (-1,1):
        b.lastra([(s*5,0),(s*9,-1),(s*13,-13),(s*19,-38),(s*11,-33),(s*6,-39),(s*5,-25),(s*1,-11)],.4,2.3,'rosso',.52,1)
        b.arco(lambda t:(s*23*sin(pi*t),10*sin(tau*t)+4.6*t+2.2,3.9+sin(t*3)*2.3+7.7*t,1.49+2.7*sin(t*pi)),3.6,'rosso',22,7)
        b.arco(lambda t:(s*23*sin(pi*t),10*sin(tau*t)+4.6*t+2.2,5.71+sin(t*3)*4.62+7.7*t),.49,'oro',22,4)
    b.piano((0,0,7),(11.6,13.6,8.3),'cera',1.74,.19)
    b.disco((0,0,11.37),3.37,2.21,'oro',9)
    b.chiudi()

    b.nuovo('nodo')
    for s in (-1,1):
        b.arco(lambda t:(s*18*sin(pi*t),7*sin(tau*t)+5*sin(pi*t),.4+4.2*t+.58*sin(4*t)),1.43,'filo',21)
        b.corda([(s*2,0,0),(s*7,-7,2),(s*9,-16,3),(s*11,-19,2),(s*10,-24,3)],1.44,'filo')
        b.seme((s*10,-19,2.5),(2.42,3,2.31),'filo',n=8)
    b.arco(lambda t:(3*cos(14*t),-3.4+7.72*t,3*sin(14*t)+3),1.51,'filo',29)
    b.chiudi()

    b.nuovo('moschettone')
    b.arco(lambda t:(12*cos(tau*t),19*sin(tau*t),0),2.4,'oro',25,7)
    b.disco((0,-18,0),4,6,'ambra',9)
    b.corda([(9,10,0),(10,8,0),(12,-3,0),(9,-11,0)],3.6,'ferro',9)
    b.chiudi()

    b.nuovo('fibbia')
    b.piano((0,0,-2),(29,38,4),'cuoio',1.5,.06)
    b.piano((0,-10,2),(21,25,3),'bruno',1.17)
    b.corda([(-14,-8,4),(-16,-6,4),(-16,12,4),(-14,14,4),(14,14,4),(16,12,4),(16,-6,4),(14,-8,4),(-14,-8,4)],2.2,'oro',8)
    b.corda([(0,14,5),(0,0,7),(0,-10,5)],1.78,'ambra',7)
    for i in range(3):b.disco((0,-14-i*3.45,3.6),1.34,.71,'fondo',7)
    for s in (-1,1):
        for i in range(6):b.piano((s*12.55,15-i*6,.14),(1.1,3.46,.64),'filo',0)
    b.chiudi()

def attacchi(b):
    b.nuovo('molla')
    b.arco(lambda t:(6.32*sin(t*tau*7),6.32*cos(t*tau*7),40*t-20),1.5,'inox',79,5)
    b.disco((0,0,0),3.86,44,'ferro',12)
    for i in (-1,1):b.disco((0,0,20*i),8.5,4.11,'ambra',11)
    b.chiudi()

    b.nuovo('sportello')
    b.lastra([(-24,-20),(24,-20),(26,-15),(25,12),(18,20),(-19,20),(-26,11),(-26,-14)],.4,4.48,'ambra',1.21)
    b.piano((0,0,2.61),(44,33,2.13),'fondo',.86)
    b.piano((0,0,3.2),(39,28,1.59),'verde',.71)
    for i in range(3):b.piano((-8+8*i,0,4.51),(3.11,19-i*4,1.11),'oro',.45,.29)
    for s in (-1,1):b.disco((s*22,-15.4,2.45),1.86,2.68,'inox',8)
    b.chiudi()

    b.nuovo('campanello')
    b.tornio((0,0,0),[(-18,0),(-18,7),(-15,9),(-12,7),(3,9),(11,12),(14,15),(15,15),(15,12),(11,10),(4,7),(-9,5),(-12,0)],'oro',21)
    b.bordino((0,0,14),14.71,1.43,'ambra',18,6)
    b.corda([(0,0,-13),(0,0,14)],1.3,'ferro')
    b.seme((0,0,14),(4,4,5),'rame',n=10)
    b.chiudi()

    b.nuovo('rubinetto')
    b.disco((0,0,0),11.92,8.1,'ambra',10)
    b.tornio((0,0,0),[(0,0),(0,9),(9,8),(11,10),(24,9),(26,7),(26,0)],'oro',16)
    b.corda([(0,-4,17),(0,-11,17),(0,-14,16),(0,-17,20),(0,-20,25)],5,'ambra',11)
    b.corda([(0,9,13),(0,16,13)],3.11,'ferro',9)
    b.piano((0,18,13),(28,6,8),'rosso',1.57,.016,2)
    b.disco((0,18,17),2.33,2.14,'inox',7)
    b.chiudi()

    b.nuovo('scala')
    b.lastra([(-35,0),(-31,10),(31,10),(35,0),(30,-10),(-31,-10)],0,2.72,'oro',.45,1)
    b.piano((0,0,1.31),(54,16,.51),'fondo',0)
    for i in range(15):
        b.piano((3.31*(i-7),3.71 if i%3 else 2.11,1.73),(.95,5.11 if i%3 else 8.5,.44),'avorio' if i<11 else 'rosso',0)
    b.lastra([(-10,-5),(-4,-5),(-7,1)],1.86,.61,'rosso',0)
    for s in (-1,1):b.disco((s*30,0,1.5),2.1,1.52,'ferro',7)
    b.chiudi()

if __name__=='__main__':
    import sys
    print(costruisci(Path(sys.argv[sys.argv.index('--')+1])))

