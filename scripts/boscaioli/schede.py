"""Direzione artistica. Tutti i colori sono sRGB, le misure del corpo sono in metri.
I parametri del viso derivano dall'osservazione dei riferimenti, non da una scansione.
"""
from types import SimpleNamespace
# chiave, nome, incarnato, capelli, occhi, giacca, pantaloni, accento, taglio, barba,
# occhiali, tipo di abito, oggetto, statura, corporatura, mascella, fronte, naso, occhi, sorriso
righe = [
('andrea','Andrea','c58c67','362621','71776b','807b52','595546','edac3a','alto',.25,0,'mimetica','cazzuola',1.81,1.09,1.12,1.02,1.08,.95,.19),
('camilla','Camilla','e4aa88','643d28','6c4227','ecd9b8','445469','bb5837','mosso',0,0,'salopette','miele',1.68,.94,.92,1.09,.94,1.08,-.08),
('francesco','Francesco','dc9c72','211b1f','4d3429','33363c','36465f','ffd055','cresta',.6,0,'maglione','metro',1.81,1,.96,1.05,.98,1.04,.48),
('italo','Italo','e3b491','38281f','424438','374055','3b4762','b95539','frangia',.14,1,'gilet','ruota',1.76,1.01,1.06,1.05,.98,.94,.38),
('leonardo','Leonardo','e9af85','a6763d','5f613a','b2b09d','526176','99633f','ciuffo',0,1,'righe','campana',1.77,.92,.91,.94,.93,1.06,.9),
('lorenzo','Lorenzo','d99d77','553728','654637','714595','453855','f1be49','raso',.66,1,'felpa','pizza',1.79,.99,1.02,.98,1.09,.98,.73),
('matteo','Matteo','cb8b61','231c1d','482e20','303646','252c37','ad4437','cresta',.72,0,'completo','orologio',1.87,.96,1.04,.99,1.16,1.0,.04),
('anna','Anna','d59977','814831','674832','243656','526686','dcb263','ramato',0,0,'collana','ago',1.69,.98,.94,1.03,.91,1.0,.36),
('cassano','Cassano','e0dcd0','2b2727','754626','99643a','49423d','d8ae61','cane',0,0,'collare','fiuto',.76,1,1,1,1,1,0),
('ilaria','Ilaria','c28965','483026','4c3827','2b232a','6a4638','e5975d','riccia',0,0,'attillato','pronto',1.64,.91,.84,.99,.91,1.12,.21),
('elena','Elena','e0a681','43302b','563227','d16c49','dbc8a3','447568','caschetto',0,3,'estate','ombrello',1.7,.98,1.02,1.01,1.06,.97,.42),
('atleta','Simone','d7a37f','837569','5b5247','284785','455466','ece6db','brizzolato',.11,0,'sport','fischio',1.81,1.09,.98,1.08,1.03,.95,.93),
('npc1','NPC 1','d59d82','302325','738692','243329','45526a','bd6749','alto',0,0,'giaccone','torcia',1.75,.94,.89,1.02,1.03,1.17,.43),
('npc2','NPC 2','d8a379','936432','7e6847','eeeadc','43536c','4c6493','casco',0,0,'sciarpa','tromba',1.77,.94,.95,.98,.98,.95,.01),
('npc3','NPC 3','b57c58','211d21','38241e','2c292d','292634','eedfc8','nero',0,0,'cappotto','chiave',1.71,.94,.88,.97,.91,1.13,.86),
('npc4','NPC 4','dfb199','947754','687561','283563','4b5671','e0c999','ciuffo',0,1,'felpa','radio',1.8,.95,.93,1.02,1.03,1.04,.13),
('niccolo','Niccolò','dca57c','2f1d1f','4c3228','f0e6d6','463635','af4238','ondina',.34,2,'fiori','birra',1.82,.99,.96,1.02,1.06,1.07,.1),
('pietro','Pietro','e0aa8a','261f20','687965','a4362b','354664','ddae64','riccio',.4,0,'quadri','martello',1.83,1.1,1.09,1.04,1.04,.93,.65),
('simone','Simone','dba984','36271e','64503d','394f38','9d8c66','d6a54c','corto',.07,0,'bosco','chiaveinglese',1.79,1.01,1.02,1.07,1.03,1,.28),
('stefano','Stefano','b9815c','27211f','4d382b','3e5147','77674a','ca6933','berretto',1,0,'pescatore','accetta',1.88,1.13,1.06,1.01,1.11,1,.16),
('tiziano','Tiziano','ce926a','2b1f21','49362a','a7a299','485569','41776a','ondina',.03,0,'maglia','bottiglia',1.76,1,1.04,.99,1.03,.96,.23)
]
def crea(i):
 c=SimpleNamespace(**dict(zip('id nome skin hair eye shirt pants accent cut beard glasses dress prop size build jaw width nose eyes smile'.split(),righe[i],strict=True)))
 c.index=i
 c.titolo=c.nome+{'atleta':' · Allenatore','simone':' · Meccanico'}.get(c.id,'')
 c.donna=c.id in ['camilla','anna','ilaria','elena','npc3']
 return c
SCHEDE=[crea(i) for i in range(len(righe))]

