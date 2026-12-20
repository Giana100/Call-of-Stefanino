"""Officina di Luco. Coordinate di lavoro X destra, Y alto, Z fronte.
Costruzione di una superficie colorata per personaggio con al massimo due pesi per vertice.
"""
from math import sin,cos,sqrt,exp,pi,atan2,tau
from mathutils import Vector,Euler
import random
from functools import lru_cache

V=Vector
def clamp(t,a=0,b=1):return max(a,min(b,t))
def mix(a,b,t):return a+(b-a)*t
def smooth(a,b,x):
 t=clamp((x-a)/(b-a))
 return t*t*(3-2*t)
def curve(r,t):
 for j in range(1,len(r)):
  if t<=r[j][0]:
   a,b=r[j-1:j+1]
   return mix(a[1],b[1],clamp((t-a[0])/(b[0]-a[0])))
 return r[-1][1]
@lru_cache(None)
def rgb(c):
 if type(c) is str:return tuple(int(c[i:i+2],16)/255 for i in (0,2,4))
 return c
def scala(c,s):return tuple(clamp(k*s) for k in rgb(c))
def sfuma(a,b,t):return tuple(mix(x,y,t) for x,y in zip(rgb(a),rgb(b)))
def blender(v):return (v[0],-v[2],v[1])
def gl(v):return (v[0],v[2],-v[1])
def arco(a,b,c,d,n=7):
 return [V(a)*(1-t)**3+V(b)*3*t*(1-t)**2+V(c)*3*t*t*(1-t)+V(d)*t**3 for t in [j/(n-1) for j in range(n)]]
def rot(e):return Euler(e,'XYZ').to_matrix()
class Maglia:
 def __init__(self,c,lod):
  self.c=c
  self.rng=random.Random(80439+c.index*325)
  self.lod=lod
  self.vert=[]; self.col=[]; self.weights=[]; self.faces=[]
  self.pivot={};self.parent={}
  self.j='Base'
  self.osso('Base',(0,0,0))
  self.size=c.size/(.76 if c.id=='cassano' else 1.805)
  self.strato=0
 def q(self,fine,medio,basso):return (fine,medio,basso)[self.lod]
 def osso(self,id,p,parent=None):
  self.j=id;self.pivot[id]=V(p);self.parent[id]=parent
 def lega(self,j):self.j=j
 def v(self,p,col,b=None):
  self.vert.append(V(p));self.col.append((*rgb(col)[:3],self.strato))
  self.weights.append(b or self.j)
  return len(self.vert)-1
 def riga(self,prec,row,wrap=True,flip=False):
  for i in range(len(row) if wrap else len(row)-1):
   k=(i+1)%len(row)
   f=(prec[i],prec[k],row[k],row[i])
   self.faces.append(f[::-1] if flip else f)
 def griglia(self,n,m,fn,wrap=False,flip=False):
  prec=None
  for j in range(m+1):
   row=[self.v(*fn(i/n,j/m)) for i in range(n if wrap else n+1)]
   if prec:self.riga(prec,row,wrap,flip)
   prec=row
 def chiudi(self,row,p,c,alto,j=None):
  k=self.v(p,c,j); n=len(row)
  for i,v in enumerate(row):
   t=(k,v,row[(i+1)%n])
   self.faces.append(t if alto else t[::-1])
 def ell(self,p,r,c,n=None,m=None,e=None,shade=.12,j=None):
  n=n or self.q(11,8,6);m=m or max(4,n//2+1)
  mat=rot(e) if e else None
  pk=V(p)
  def pos(a,b):
   d=V((r[0]*sin(a)*cos(b),r[1]*sin(b),r[2]*cos(a)*cos(b)))
   return pk+(mat@d if mat else d)
  for k in range(1,m):
   b=pi*(k/m-.5)
   row=[self.v(pos(tau*i/n,b),scala(c,1+shade*.66*sin(b)-.018),j) for i in range(n)]
   if k==1:self.chiudi(row,pos(0,-pi/2),scala(c,1-shade),False,j)
   else:self.riga(prec,row)
   prec=row
  self.chiudi(prec,pos(0,pi/2),c,True,j)
 def tube(self,points,r,c,n=None,j=None,flat=1,noise=0,axe=None,ombre=.12):
  n=n or self.q(7,5,4)
  ps=[V(t) for t in points];last=None
  for k,p in enumerate(ps):
   d=(ps[min(k+1,len(ps)-1)]-ps[max(0,k-1)]).normalized()
   if last is None:
    last=V(axe) if axe else V((1,0,0)) if abs(d.x)<.88 else V((0,0,1))
   if abs(d.dot(last))>.999:last=d.orthogonal()
   bx=last=(last-d*last.dot(d)).normalized()
   bz=bx.cross(d).normalized()
   u=k/(len(ps)-1)
   rad=r[k] if isinstance(r,list) else r
   rad=max(.00008,rad)
   joint=j[k] if isinstance(j,list) else j
   row=[]
   for i in range(n):
    a=tau*i/n
    v=p+(bx*sin(a)+bz*flat*cos(a))*(rad*(1+noise*sin(3*a+k*1.9)))
    col=c[k] if isinstance(c,list) else c
    co=scala(col,1+ombre*(.44*sin(a*3+.7)+.36*cos(a)+.42*u-.36))
    row.append(self.v(v,co,joint))
   if k==0:self.chiudi(row,p,col,False,joint)
   else:self.riga(prec,row)
   prec=row
  self.chiudi(prec,p,col,True,joint)
 def haz(self,rows,c,n=None,j=None,fn=None,tapas=True):
  # Altezza, raggi X e Z, spostamento in Z e in X.
  n=n or self.q(22,14,9)
  for k,r in enumerate(rows):
   y,w,h,z,x=(*r,*[0]*(5-len(r)))
   p=V((x,y,z))
   col=c[k] if isinstance(c,list) else c
   joint=j[k] if isinstance(j,list) else j
   row=[]
   for i in range(n):
    a=tau*i/n
    v=V((x+w*sin(a),y,z+h*cos(a)))
    if fn:v,co=fn(v,a,k,col)
    else:co=scala(col,.962+.035*cos(2*a)+.02*sin(6*a+k))
    row.append(self.v(v,co,joint))
   if k>0:self.riga(prec,row)
   elif tapas:self.chiudi(row,p,col,False,joint)
   prec=row
  if tapas:self.chiudi(prec,p,col,True,joint)
 def scatola(self,p,d,c,e=None,b=.12,j=None):
  # Bordi smussati. Normali distinte sulle facce maggiori.
  x,y,z=V(d)*.5
  pk=V(p);mat=rot(e) if e else None
  def punto(x,y,z):
   t=V((x,y,z))
   return pk+(mat@t if mat else t)
  taglio=min(x,y,z)*b
  seq=[(-x+taglio,z),(x-taglio,z),(x,z-taglio),(x,-z+taglio),(x-taglio,-z),(-x+taglio,-z),(-x,-z+taglio),(-x,z-taglio)] if taglio>1e-5 else [(-x,z),(x,z),(x,-z),(-x,-z)]
  for i,(a,u) in enumerate(seq):
   r,v=seq[(i+1)%len(seq)];col=scala(c,1.08 if i%2 and taglio else 1)
   self.faces.append(tuple(self.v(punto(*q),col,j) for q in [(a,-y,u),(r,-y,v),(r,y,v),(a,y,u)]))
  for s in (-1,1):
   row=[self.v(punto(a,y*s,u),scala(c,1+.07*s),j) for a,u in seq]
   self.chiudi(row,punto(0,y*s,0),c,s>0,j)
 def linea(self,a,b,r,c,n=None):self.tube([a,b],r,c,n)
 def bilancia(self,a,b,t):return (a,b,clamp(t))

