"""Matrici di piccola scala della DISPENSA. Coordinate di banco, asse verticale Y.
Blender MCP e blender -b --factory-startup eseguono lo stesso generatore BMesh.
Nessuna operazione su oggetti, selezioni, cursore o mesh della scena corrente.
"""
from pathlib import Path
from math import sin,cos,pi,sqrt,copysign
import json
import bmesh
import bpy

T=2*pi
def punto(tipo,x,y,z,a,p):
    if tipo=='lardo':
        r=1+(.108*sin(3*a+1.1*z)+.066*cos(5*a-1.6*z))*(1-.7*z*z)
        return (x*r+.08*z*z,y*r+.047*x,z+.044*x*y)
    if tipo=='uva':
        f=1+.13*sin(a*6+z*1.91+p)*cos(z*2.1)+.086*sin(a*3+z*5.2)+.046*sin(9*a+z*3)+.08*x
        return (x*f+.14*z*z,y*f+.18*x*x,z*.96-.092*cos(3*a)*x*y-.11*z**11)
    if tipo=='mandorla':
        r=(1.02-.38*z)*(1+.018*sin(13*a-z*3))
        return (x*r,y*r+.22*x*x-.09*z*z,z+.074*x)
    if tipo=='cece':
        f=1+.12*cos(3*a+z)+.12*sin(z*4+x*3)
        return (x*f+.3*z**4,y*f-.2*x+.07,z+.18*max(z,0)**6)
    if tipo=='fagiolo':
        return (x*(.91+.15*cos(3*a))+z*z*.52-.23,y*(.95+.1*sin(a*3))+.06*x,z)
    if tipo=='basilico':
        f=(1+.21*z)*(1+.048*cos(9*z))
        return (x*f,.2*y+abs(x)*.49+.36*z*z+.09*x*sin(4*z),z)
    if tipo=='foglia':
        return (x*(1-.17*z),.22*y+.29*z*z-.16*abs(x)+.1*sin(3*z)*x,z)
    if tipo=='briciola':
        f=1+.17*cos(3*a+2*z)+.09*sin(5*a+z)+.067*cos(11*z-a)
        return (copysign(abs(x)**.76,x)*f,copysign(abs(y)**.8,y)*f,z+.15*x*y)
    if tipo=='caffe':
        return (x*(1-.1*z),y-.47*max(0,y)**3*max(0,1-abs(x+.08*sin(4*z))*6),z)
    if tipo=='pomodoro':
        f=1+.084*sin(6*a+z*2)+.08*cos(a*2-z)
        return (x*f,y*f,z*.89-.19*max(z,0)**8)
    if tipo=='fiordilatte':
        f=1+.12*cos(4*a+z)+.19*sin(3*a-.66*z)+.06*sin(7*a)
        return (x*f,y*f,z+.11*cos(4*x)*sin(5*y))
    if tipo=='oliva':
        return (x*(1+.042*cos(5*a+z*3)),y+.068*x*z,z-.18*max(z,0)**9)
    raise ValueError(tipo)
def seme(tipo,l):
    b=bmesh.new()
    try:
        n,m=[(26,16),(14,9),(9,5),(7,4),(5,3)][l]
        last=[b.verts.new(punto(tipo,0,0,-1,0,0))]
        for j in range(1,m+1):
            t=pi*j/m
            row=[]
            if j==m:row=[b.verts.new(punto(tipo,0,0,1,0,0))]
            else:
                for i in range(n):
                    a=T*(i+.15*sin(j*.71))/n
                    row.append(b.verts.new(punto(tipo,cos(a)*sin(t),sin(a)*sin(t),-cos(t),a,t)))
            for i in range(n):
                k=(i+1)%n
                if len(last)==1:b.faces.new([last[0],row[k],row[i]])
                elif len(row)==1:b.faces.new([last[i],last[k],row[0]])
                else:b.faces.new([last[i],last[k],row[k],row[i]])
            last=row
        bmesh.ops.triangulate(b,faces=list(b.faces),quad_method='BEAUTY')
        bmesh.ops.recalc_face_normals(b,faces=list(b.faces))
        b.normal_update()
        b.verts.index_update()
        assert all(e.is_manifold and e.is_contiguous for e in b.edges)
        assert all(f.calc_area()>1e-7 for f in b.faces)
        assert b.calc_volume(signed=True)>.1
        xyz=[round(x*4096) for v in b.verts for x in v.co]
        ind=[v.index for f in b.faces for v in f.verts]
        return [xyz,ind]
    finally:b.free()

def genera():
    signature=lambda:[bpy.context.scene.name,len(bpy.data.objects),len(bpy.data.meshes),bpy.data.is_dirty]
    prima=signature()
    pezzi=['lardo','uva','mandorla','cece','fagiolo','basilico','foglia','briciola','caffe','pomodoro','fiordilatte','oliva']
    data={k:[seme(k,i) for i in range(5)] for k in pezzi}
    assert signature()==prima
    target=Path(__file__).resolve().parents[2]/'assets'/'filiera.json'
    target.write_text(json.dumps(data,separators=(',',':')))
    return {'blender':bpy.app.version_string,'scenaInvariata':prima,'forme':pezzi,'livelli':[len(m[1])//3 for m in data['uva']],'byte':target.stat().st_size}
if __name__=='__main__': print(genera())
