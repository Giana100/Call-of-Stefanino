"""Ombre di contatto del modello digitale, calcolate in Blender senza UV."""
from base64 import b64decode, b64encode
from math import cos, pi, sin, sqrt
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
import json
import sys
import zlib

def leggi(dati):
    return json.loads(zlib.decompress(b64decode(dati)))

def campioni(n):
    # Distribuzione di Fibonacci sul disco. Il coseno è incluso nella densità.
    for i in range(n):
        u = (i + .5) / n
        phi = i * pi * (3 - sqrt(5))
        yield sqrt(u) * cos(phi), sqrt(u) * sin(phi), sqrt(1 - u)

def cuoci(pezzi, forme):
    points, faces, esclusi = [], [], set()
    for key, _, gruppo, *pose in pezzi:
        xyz, idx = forme[key]
        start = len(points)
        sposta = Vector(pose[:3]) / 32
        gira = Euler(tuple(v * .00001 for v in pose[3:]), 'XYZ').to_matrix()
        points.extend(gira @ (Vector(xyz[i:i+3]) / 32) + sposta for i in range(0, len(xyz), 3))
        if gruppo == 3:
            esclusi.update(range(start, len(points)))
        else:
            faces.extend(tuple(start + n for n in idx[i:i+3]) for i in range(0, len(idx), 4))
    normali = [Vector() for _ in points]
    for a, b, c in faces:
        n = (points[b]-points[a]).cross(points[c]-points[a]).normalized()
        for t in (a,b,c):
            normali[t] += n
    scena = BVHTree.FromPolygons(points, faces, all_triangles=True)
    rays = list(campioni(48))
    valori = bytearray()
    for j, (p, n) in enumerate(zip(points, normali)):
        if j in esclusi or n.length_squared < .00000001:
            valori.append(0)
            continue
        n.normalize()
        u = n.orthogonal().normalized()
        v = n.cross(u)
        o = p + n * .156
        buio = 0
        for x, y, z in rays:
            ray = u * x + v * y + n * z
            dist = scena.ray_cast(o, ray, 51)[3]
            if dist is not None:
                buio += (1 - dist / 51) ** 1.77
        valori.append(round(15 * min(1, buio / len(rays))))
    return valori

def salva(src, dst):
    commento, testo = Path(src).read_text().split('export default ',1)
    data = json.loads(testo.strip().rstrip(';'))
    forme = leggi(data['forms'])
    for modello in data['catalogue']:
        toni = cuoci(leggi(modello[3]), forme)
        modello[4:] = [b64encode(zlib.compress(toni,9)).decode('ascii')]
        print(modello[0], len(toni), len(modello[4]), flush=True)
    data['version'] = 3
    Path(dst).write_text(commento+'export default '+json.dumps(data,separators=(',',':'))+';\n')

if __name__ == '__main__':
    salva(*sys.argv[sys.argv.index('--')+1:])
