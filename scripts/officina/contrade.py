"""Stampi originali per le contrade. Blender 5 e MCP, nessuna modifica alla scena.
Quote in metri, asse Y verticale per il runtime. Profili chiusi con due LOD.
Il file di gioco contiene soltanto gli stampi e i relativi indici triangolari.
"""
import json
from pathlib import Path
from math import sin, cos, pi
import bmesh
import bpy

DEST = Path(__file__).resolve().parents[2] / 'assets' / 'contrade.json'


def fasce(b, righe, chiudi=False):
    rings = [[b.verts.new(p) for p in row] for row in righe]
    if not chiudi:
        for row in [rings[0], rings[-1][::-1]]:
            b.faces.new(row)
    for a, c in zip(rings, rings[1:] + (rings[:1] if chiudi else [])):
        for j in range(len(a)):
            b.faces.new([a[j-1], a[j], c[j], c[j-1]])


def sezione(b, profilo, n, asse='Y', apertura=2*pi, offset=0):
    chiudi = apertura == 2*pi
    def punto(r, v, a):
        x, z = r*cos(a), r*sin(a)
        return (x, v, z) if asse == 'Y' else (v, z, x) if asse == 'X' else (x, z, v)
    fasce(b, [[punto(r, h, offset+i*apertura/n) for r,h in profilo]
              for i in range(n+int(not chiudi))], chiudi)


def stampo(b, nome, fine):
    if nome == 'ghiera':
        # Singolo concio strombato, 13 elementi per volta.
        p=[(.70,.019),(.70,.101),(.726,.134),(.758,.134),(.782,.116),(.9,.119),(.93,.153),(.957,.146),(.957,.017)]
        sezione(b, p if fine else [p[i] for i in (0,2,7,8)], 3 if fine else 1, 'Z', pi/13-.005,.0025)
    elif nome == 'coppo':
        # Testa del canale e risvolto interno. Bocca più larga verso valle.
        n=8 if fine else 4
        righe=[]
        for z,r,y in [(-.441,.087,.117),(-.021,.102,.004),(.0,.101,.0)] if fine else [(-.441,.087,.117),(0,.102,0)]:
            righe.append([(cos(t*pi/n)*d,y+sin(t*pi/n)*d*.75,z)
                          for d,seq in [(r,range(n+1)),(r-.017,reversed(range(n+1)))] for t in seq])
        fasce(b,righe)
    elif nome == 'mensola':
        # Mensola in pietra con gola, toro e becco d'appoggio.
        p=[(0,0),(.85,0),(.85,-.07),(.828,-.092),(.755,-.102),(.73,-.156),(.56,-.181),
           (.44,-.23),(.37,-.289),(.34,-.345),(.32,-.41),(.177,-.444),(.171,-.544),(0,-.544)]
        if not fine:p=[p[i] for i in [0,1,2,6,9,11,13]]
        fasce(b,[[(x,y,z)for z,y in p]for x in (-.106,.106)])
    elif nome == 'pancia':
        p=[(.0,.0),(.027,.09),(.082,.19),(.099,.296),(.08,.382),(.016,.508),(-.036,.63),(-.013,.723),(0,.838)]
        if not fine:p=p[::2]
        fasce(b,[[(x,y,z+d) for x,d in [(-.012,-.012),(.012,-.012),(.012,.012),(-.012,.012)]] for z,y in p])
    elif nome == 'voluta':
        n=31 if fine else 13
        righe=[]
        for i in range(n+1):
            t=i/n
            a=pi*(1.497+t*2.32)
            r=.153-.135*t
            righe.append([((r+d)*cos(a),(r+d)*sin(a),z)for d,z in [(-.009,-.011),(.009,-.011),(.009,.011),(-.009,.011)]])
        fasce(b,righe)
    elif nome == 'orcio':
        p=[(.098,0),(.112,.021),(.112,.05),(.171,.142),(.181,.238),(.17,.314),(.139,.37),(.075,.416),(.058,.452),
           (.061,.491),(.079,.495),(.078,.524),(.048,.523),(.042,.464),(.033,.422),(.026,.04)]
        if not fine:p=[p[i]for i in (0,3,4,6,8,10,11,12,14,15)]
        sezione(b,p,14 if fine else 8)
    elif nome == 'vaso':
        p=[(.122,0),(.125,.04),(.162,.205),(.17,.225),(.185,.233),(.188,.269),(.182,.285),(.158,.285),(.153,.266),(.125,.095)]
        sezione(b,p if fine else [p[i]for i in [0,3,4,6,7,9]],14 if fine else 7)
    elif nome == 'ruota':
        n=12 if fine else 6
        sezione(b,[(.327+.019*cos(2*pi*j/n),.021*sin(2*pi*j/n))for j in range(n)],32 if fine else 16,'Z')
    elif nome == 'ventola':
        p=[(.035,0),(.049,.032),(.067,.042),(.09,.063),(.163,.091),(.217,.099),(.227,.113),(.222,.125),(.19,.113),(.04,.058),(.022,0)]
        sezione(b,p if fine else [p[i]for i in [0,3,5,7,9,10]],16 if fine else 8)
    elif nome == 'campana':
        p=[(.031,.0),(.031,.063),(.052,.081),(.082,.087),(.093,.162),(.084,.231),(.069,.259),(.032,.268),(.009,.266),(.017,.0)]
        sezione(b,p if fine else [p[i]for i in [0,1,3,4,6,8,9]],12 if fine else 7)
    elif nome == 'olio':
        p=[(.037,.001),(.042,.006),(.043,.021),(.043,.182),(.041,.193),(.035,.204),
           (.016,.222),(.014,.229),(.014,.294),(.017,.296),(.017,.303),(.007,.302),(.007,.005)]
        sezione(b,p if fine else [p[i]for i in (0,1,3,6,8,10,11,12)],11 if fine else 6)
    elif nome == 'manico':
        n=11 if fine else 5
        fasce(b, [[(.121*cos(a)+.017*cos(a)*k,.143*sin(a)+.017*sin(a)*k,.016*q)
                   for k,q in ((1,-1),(1,1),(-1,1),(-1,-1))]
                  for a in [pi*(-.467+.934*j/n) for j in range(n+1)]])
    elif nome == 'bobina':
        p=[(.066,0),(.066,.01),(.055,.012),(.056,.141),(.066,.143),(.066,.155),(.021,.155),(.021,0)]
        sezione(b,p if fine else [p[i]for i in (0,1,2,3,5,6,7)],13 if fine else 7)
    elif nome == 'busto':
        # Forma da sartoria, sezioni toraciche ellittiche con lieve inclinazione.
        n=16 if fine else 8
        sp=[(.163,.109,0,.003),(.182,.121,.035,.003),(.198,.132,.132,-.014),(.192,.126,.189,-.013),
            (.144,.095,.299,.003),(.151,.108,.388,.009),(.174,.126,.476,.015),(.176,.126,.511,.011),
            (.181,.095,.579,-.002),(.206,.078,.627,-.003),(.182,.073,.648,-.004),
            (.079,.062,.694,-.003),(.062,.061,.712,-.001),(.061,.058,.774,0)]
        if not fine: sp=[sp[i] for i in (0,2,4,6,9,11,13)]
        fasce(b,[[(w*cos(2*pi*i/n),y,d*sin(2*pi*i/n)+z) for i in range(n)] for w,d,y,z in sp])
    elif nome == 'piatto':
        p=[(.065,0),(.086,0),(.086,.009),(.13,.033),(.166,.054),(.173,.061),(.168,.068),(.141,.059),
           (.114,.032),(.094,.023),(.024,.017),(.024,.007),(.065,.006)]
        sezione(b,p if fine else [p[i]for i in (0,1,4,6,9,10,11)],18 if fine else 9)
    elif nome == 'fuso':
        p=[(.079,.0),(.078,.043),(.061,.054),(.049,.109),(.057,.15),(.044,.159),
           (.072,.255),(.078,.336),(.063,.414),(.041,.46),(.056,.467),(.053,.482),
           (.039,.5),(.033,.592),(.044,.677),(.079,.689),(.079,.731),(.014,.731),(.014,.0)]
        sezione(b,p if fine else [p[i]for i in (0,1,3,5,7,9,13,15,16,17,18)],11 if fine else 6)
    elif nome == 'capitello':
        p=[(.198,0),(.199,.04),(.211,.047),(.216,.065),(.211,.078),(.198,.083),(.205,.131),
           (.228,.182),(.261,.223),(.272,.226),(.272,.248),(.285,.25),(.286,.299),(.087,.298),(.087,.0)]
        sezione(b,p if fine else [p[i]for i in (0,5,8,11,12,13,14)],18 if fine else 8)
    elif nome == 'tegola':
        p=[(-.076,.0),(-.082,.012),(-.08,.022),(.042,.022),(.047,.041),(.055,.049),
           (.074,.049),(.08,.041),(.083,.013),(.073,.01),(.068,.032),(.061,.032),(.056,.0)]
        if not fine:p=[p[i]for i in (0,2,3,4,6,8,12)]
        fasce(b,[[(x,y+(-z*.218),z) for x,y in p]for z in (-.352,0)])
    elif nome == 'cimasa':
        p=[(0,.0),(.024,.033),(.08,.037),(.083,.056),(.126,.069),(.139,.104),(.138,.138),(.157,.15),(.154,.18),(.0,.18)]
        fasce(b,[[(x,y,z)for z,y in (p if fine else [p[i]for i in [0,4,8,9]])]for x in (-.5,.5)])
    elif nome == 'goccia':
        sezione(b,[(.025,0),(.033,.024),(.03,.067),(.054,.08),(.064,.102),(.054,.139),(.033,.165),(.014,.216),(.004,.221),(.011,0)],9 if fine else 5)
    else:
        raise ValueError(nome)


def forma(nome, fine):
    b=bmesh.new()
    try:
        stampo(b,nome,fine)
        bmesh.ops.triangulate(b,faces=list(b.faces),quad_method='BEAUTY')
        bmesh.ops.recalc_face_normals(b,faces=list(b.faces))
        b.verts.index_update()
        b.normal_update()
        assert all(e.is_manifold and e.is_contiguous for e in b.edges), nome
        assert all(f.calc_area()>1e-8 for f in b.faces), nome
        assert b.calc_volume(signed=True)>1e-6, nome
        v=[round(d*10000)for p in b.verts for d in p.co]
        tri=[p.index for f in b.faces for p in f.verts]
        return [v,tri]
    finally:
        b.free()


def stato():
    return [bpy.context.scene.name,len(bpy.data.objects),len(bpy.data.meshes),bpy.data.filepath,bpy.data.is_dirty]


def costruisci():
    prima=stato()
    nomi='ghiera coppo mensola pancia voluta orcio vaso ruota ventola campana cimasa goccia olio manico bobina busto piatto fuso capitello tegola'.split()
    out={n:[forma(n,i)for i in [True,False]]for n in nomi}
    assert stato()==prima
    testo=json.dumps(out,separators=(',',':'))+'\n'
    DEST.write_text(testo,encoding='utf-8')
    return dict(scene=prima,triangoli={k:[len(t)//3 for _,t in a]for k,a in out.items()},bytes=len(testo))


if __name__=='__main__':
    result=costruisci()
    print(result)
