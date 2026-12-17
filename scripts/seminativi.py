"""Regione Toscana, Uso e copertura del suolo 2019, stessa origine di Luco.
Uso: python scripts/seminativi.py cartella-con-ucs.gml-e-areas.json
Richiede rasterio, numpy e shapely. La griglia è esclusivamente visiva.
"""
import json
import math
from pathlib import Path
import sys
import xml.etree.ElementTree as ET

import numpy as np
import shapely as sh
from rasterio.features import rasterize
from rasterio.transform import from_bounds


base = Path(__file__).resolve().parents[1] / "src"
dati = Path(sys.argv[1])
origine = np.array([1692132.6055256147, 4874694.635620228])
inquadratura = sh.box(-1000, -950, 1000, 850)
terreni = []
for record in ET.parse(dati / "ucs.gml").getroot().findall(".//{*}featureMember"):
    if record.find(".//{*}ucs2019").text != "210":
        continue
    for el in record.findall(".//{*}Polygon"):
        rings = [np.fromstring(l.text, sep=" ").reshape(-1, 2) - origine
                 for l in el.findall(".//{*}posList")]
        zona = sh.Polygon(rings[0], rings[1:]).buffer(0).intersection(inquadratura)
        for appezzamento in sh.get_parts(zona):
            if appezzamento.area < 130:
                continue
            lati = np.diff(appezzamento.minimum_rotated_rectangle.exterior.coords, axis=0)
            x, y = max(lati, key=np.linalg.norm)
            # Seme orientato lungo l'asse maggiore. 1..32 codificano 180°.
            angolo = round(math.atan2(-y, x) * 32 / math.pi) % 32
            terreni.append((appezzamento.buffer(-2), angolo + 1))

aree = [sh.from_geojson(strato) for strato in json.loads((dati / "areas.json").read_text())]
# Margine dai fabbricati, dai sentieri, dai corsi d'acqua e dagli spazi pavimentati.
for oggetto in json.loads((base / "geo.json").read_text())["buildings"]:
    sagoma = sh.Polygon([[x, -z] for x, z in oggetto["p"]])
    terreni.append((sagoma.buffer(6), 0))
for area in aree:
    terreni.append((area.buffer(2), 0))
terreni.append((aree[5].buffer(3), 255))
griglia = rasterize(terreni, out_shape=(450, 500), transform=from_bounds(*inquadratura.bounds, 500, 450),
                   dtype="uint8")
def intervalli(row):
    bordi = np.flatnonzero(np.diff(row, prepend=-1, append=-1))
    return [int(c) for l, r in zip(bordi[:-1], bordi[1:]) if row[l] for c in (l,r,row[l])]
out = [intervalli(r) for r in griglia]
(base / "render" / "seminativi.json").write_text(json.dumps(out, separators=(",", ":"))+"\n")
print(len(terreni), int(((griglia>0)&(griglia<255)).sum())*16, "m² di campi")

