"""Forme della sagra. Blender 5, indipendenti dalla scena aperta anche via MCP.
Coordinate come in Impasto (Y verso l'alto), quantizzazione in unità di 1/1024.
Non usa operatori di scena, selezioni né datablock del documento aperto.
"""
from pathlib import Path
import json
from math import cos, sin, pi
import bpy
import bmesh

DEST = Path(__file__).resolve().parents[2]/'assets'/'sagra.json'
T = 2*pi


def acino(b, lod, goccia=False):
    if lod == 2:
        bmesh.ops.create_icosphere(b, subdivisions=1, radius=1)
    else:
        bmesh.ops.create_uvsphere(b, u_segments=(16, 9)[lod], v_segments=(10, 6)[lod], radius=1)
    for v in b.verts:
        x,y,z = v.co
        if goccia:
            t = 0.85-0.38*y
            v.co = (t*x+0.23*y*y, y+(max(y,0)**6)*0.34, t*z)
        else:
            t = 1 - 0.067*y + 0.032*sin(5*x + 3*z)*(1-y*y)
            v.co = (t*x, y - 0.124*max(y,0)**13 + 0.044*x, z*t+0.044*x*y)


def lamina(b, lod, tipo):
    # Centro compresso, bordo a festoni e piega che prosegue nel picciolo.
    n = ((60,30,15) if tipo == 'pampino' else (36,18,12))[lod]
    nt = (5,3,1)[lod]
    layers = []
    for sign in [-1,1]:
        rows = [[b.verts.new((0,0,sign*0.071))]]
        for i in range(1,nt+1):
            s = i/nt
            row=[]
            for j in range(n):
                a=T*j/n
                x,y=sin(a),cos(a)
                if tipo == 'pampino':
                    r = s*(0.86+0.137*cos(5*a)+0.062*cos(15*a)-0.14*max(0,-y)**7)
                    x,y = x*r, y*r
                    z = 0.47*y*y - 0.21*abs(x) + 0.15*x*x + 0.085*r*sin(5*a)
                elif tipo == 'pala':
                    x,y=s*x*(0.71+0.29*y),s*y
                    z=0.58*x*y+0.15*x*x-0.22*y*y
                elif tipo == 'fiocco':
                    x,y = s*x,s*y*(0.22+1.43*(s*x)**2)
                    z = 0.27*cos(7*y)*abs(x)+0.19*x*y
                elif tipo == 'cresta':
                    r = s*(0.87+0.14*cos(6*a)+0.04*cos(12*a))
                    x,y = x*r, y*r
                    z = 0.21*x*y + 0.08*s*sin(3*a)
                elif tipo == 'pinna':
                    x,y = x*s*(0.32+0.72*(1+y)), s*y
                    z=0.39*y*y+0.12*x
                    y-=0.13*max(0,y)**7
                row.append(b.verts.new((x,y,z+sign*(0.071-0.046*s*s))))
            old = rows[-1]
            for j in range(n):
                k=(j+1)%n
                face=[old[0],row[j],row[k]] if i==1 else [old[j],row[j],row[k],old[k]]
                b.faces.new(face[::(-sign)])
            rows.append(row)
        layers.append(rows[-1])
    lo,hi=layers
    for j in range(n):
        k=(j+1)%n
        b.faces.new([lo[k],lo[j],hi[j],hi[k]])


def forma(nome, lod):
    b=bmesh.new()
    try:
        if nome in ('acino','goccia'):
            acino(b,lod,nome=='goccia')
        else:
            lamina(b,lod,nome)
        bmesh.ops.triangulate(b,faces=list(b.faces),quad_method='BEAUTY')
        bmesh.ops.recalc_face_normals(b,faces=list(b.faces))
        b.verts.index_update()
        b.normal_update()
        assert all(e.is_manifold and e.is_contiguous for e in b.edges)
        assert all(f.calc_area()>0.000001 for f in b.faces)
        assert b.calc_volume(signed=True)>0.01
        v = [round(d*1024) for p in b.verts for d in p.co]
        tri = [p.index for f in b.faces for p in f.verts]
        return [v,tri]
    finally:
        b.free()


def stato():
    return [bpy.context.scene.name,len(bpy.data.objects),len(bpy.data.meshes),bpy.data.filepath,bpy.data.is_dirty]


def costruisci():
    prima=stato()
    out={n:[forma(n,i) for i in range(3)] for n in ('acino','pampino','pala','fiocco','cresta','pinna','goccia')}
    assert stato()==prima
    testo=json.dumps(out,separators=(',',':'))+'\n'
    DEST.write_text(testo,encoding='utf-8')
    return dict(scene=prima,triangoli={k:[len(t)//3 for _,t in a] for k,a in out.items()},bytes=len(testo))


if __name__=='__main__':
    result=costruisci()
    print(result)
