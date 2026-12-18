"""Verifica il banco esportato in una nuova istanza in background, senza salvarlo."""
import json
import sys
from pathlib import Path

import bpy

if not bpy.app.background or not bpy.data.filepath:
    raise SystemExit('Aprire il banco salvato in una sessione Blender separata')
percorso = Path(sys.argv[sys.argv.index('--') + 1])
catalogo = json.loads((percorso / 'matrici.json').read_text())
ricette = {art['numero']: art for art in catalogo['modelli']}
scena = bpy.context.scene
radici = {int(o['Numero']): o for o in scena.objects if 'Numero' in o}
mesh = [o for o in scena.objects if o.type == 'MESH']
assert len(ricette) == len(catalogo['modelli']) == len(radici)
assert sorted(m.frame for m in scena.timeline_markers) == sorted(ricette)
assert (scena.frame_start, scena.frame_end) == (min(ricette), max(ricette))
assert len(mesh) == sum(len(art['parti']) for art in ricette.values())
assert sum(len(o.data.polygons) for o in mesh) == catalogo['total']
for img in bpy.data.images:
    if img.source=='FILE' and img.type=='IMAGE':assert img.packed_file and img.size[0]>0,img.name
for o in mesh:
    assert o.data.uv_layers.active and o.data.color_attributes.get('Pigmento')
    assert o.data.attributes.get('Occlusione') and o.data.has_custom_normals
    assert not o.data.validate(verbose=False, clean_customdata=False), o.name
for n, art in ricette.items():
    r = radici[n]
    assert r['ID'] == art['id'] and r['Famiglia'] == art['famiglia']
    assert all(o['Articolo'] == art['nome'] for o in r.children)
    assert sorted(o['Elemento'] for o in r.children) == sorted(p['i'] for p in art['parti'])
    scena.frame_set(n)
    bpy.context.view_layer.update()
    visibili = {o for o in mesh if not o.hide_render and any(not c.hide_render for c in o.users_collection)}
    assert visibili and visibili == {o for o in r.children if o['Elemento'] != 3}, (n, visibili)
print(json.dumps(dict(articoli=len(ricette), gruppi=len(mesh), fotogrammi=len(scena.timeline_markers),
                      triangoli=catalogo['total'], immagini=len(bpy.data.images),
                      versione=bpy.app.version_string)))
