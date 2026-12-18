"""Una riga per articolo, per combinazione di gesto e articolo e per profilo.
Da eseguire nella radice del progetto. Le catture e i campioni completi sono input.
"""
from pathlib import Path
import json, csv, sys, shutil, collections, math
run, root = map(Path,sys.argv[1:3])
cart = root / 'Audit'
cart.mkdir(parents=True,exist_ok=True)
qui = Path(__file__).resolve().parent
def leggi(file):
    return json.loads(file.read_text(encoding='utf8'))
def scrivi(nome, dati):
    (cart/nome).write_text(json.dumps(dati,ensure_ascii=False,indent=1)+'\n',encoding='utf8')
def tabella(nome, righe):
    with (cart/nome).open('w',encoding='utf-8-sig',newline='') as f:
        t=csv.DictWriter(f,fieldnames=righe[0].keys(),delimiter=';')
        t.writeheader()
        t.writerows(righe)
def pernumero(dati):
    return {int(d['numero']):d for d in dati}
def prova(s):
    return leggi(run/(s+'.json'))
def somma(r,k):
    return sum(p[k] for p in r['parti'])
prima=pernumero(leggi(cart/'Prima.json'))
glb=pernumero(leggi(root/'GLB/indice.json'))
giudizi=pernumero(leggi(qui.parent/'giudizi.json'))
titoli=['Geometria','Compenetrazioni visibili assenti','Nessuna parte sospesa','Proporzioni','Materiali','Texture','Originalità','Riconoscibilità','Inquadratura FPS','Mani','Animazioni','Ottimizzazione']
codici=['fps','squadra','terra','studio','medio','lontano','icona']
bvh={c:pernumero(prova('Ultimo'+str(i)+'BVH')) for i,c in enumerate(codici)}
tutti=set(range(2,86))
assert all(set(v)==tutti for v in [prima,glb,giudizi,*bvh.values()])
assert all(v['chiave']!='pistacchio' for v in prima.values())
sat={(v['numero'],v['profilo']):v for v in prova('compFinale')}
prima_sat={(v['numero'],v['profilo']):len(v['complanari']) for v in prova('comp2')}
assert len(sat)==588
traslazioni=[leggi(Path('assets')/(s+'.json')) for s in ['appoggi','distanziali']]
banco={d['n']:d for d in prova('BancoH/studio')}
terza=prova('Terza/analisi')+prova('Alto/analisi')
foto=prova('FPS4/analisi')
ottiche=prova('Ottiche/misure')
valori=leggi(Path('assets/prese.json'))
registri=leggi(Path('assets/percorsi.json'))
assert len(terza)==924 and len(foto)==252 and len(ottiche)==105
proiezioni=prova('proiettaFinale')
colonne=proiezioni['campi'].split()
inquadrature=pernumero(proiezioni.pop('audit'))
mani=pernumero(prova('guantiFinale')['rapporto'])
for a,b,nome in [(inquadrature,'proietta','audit'),(mani,'guanti','rapporto')]:
    # Eventuali riprese circoscritte si sovrascrivono per numero, mai per indice inventario.
    for patch in sys.argv[3:]:
        a.update(pernumero(prova(b+patch)[nome]))
densi=pernumero(prova('guantiPolpastrelli')['rapporto'])
if (run/'guantiPane2.json').is_file():densi.update(pernumero(prova('guantiPane2')['rapporto']))
strumenti='degeneri normaliNulle versoOpposto facceRipetute verticiIdentici bordiMultipli'.split()
campi='triangoli vertici verticiInCucitura bordiAperti'.split()+strumenti
profili=[]
fasi=[]
voti=[]
dopo=[]
molti=[]
for n,p in prima.items():
    chiave=p['chiave']
    principale=bvh['fps'][n]
    hero=bvh['studio'][n]
    selezione=banco[n]
    assert selezione['titolo']==p['nome'] and len(selezione['fotogrammi'])==7
    assert glb[n]['tri']==somma(hero,'triangoli') and glb[n]['errori']==glb[n]['avvisi']==0
    righe=[]
    meta=dict(numero=n,nome=p['nome'],id=p['id'],chiave=chiave)
    for i,c in enumerate(codici):
        art=bvh[c][n]
        assert art['chiave']==chiave and art['id']==p['id']
        for k in strumenti:
            assert somma(art,k)==0,(n,c,k,somma(art,k))
        sup=sorted({m for parte in art['parti'] for m in parte['materiali']})
        tr=[v.get(str(8*p['id']+i),[]) for v in traslazioni]
        for movimenti in tr:
            for parte,nv,*d in movimenti:
                ar=next(j for j in art['parti'] if j['gruppo']==parte)
                assert nv==ar['vertici'] and max(d[3:])<=nv
        dist=[v['mm'] for v in art['distacchi']]
        q=sat[n,c]
        r=dict(**meta,profilo=c,gruppi=len(art['parti']),superfici=len(sup),
            **{k:somma(art,k)for k in campi},isole=len(art['componenti']),duplicati=art['duplicati'],
            volumeNegativo=sum(1 for v in art['componenti']if v['chiusa'] and v['volume']<0),
            BVH=len(art['incastri']),fraGruppi=len(art['traGruppi']),battute=art['adiacenti'],
            isoleConContattoSAT=q['contatti'],complPrima=prima_sat.get((n,c),''),complanari=len(q['complanari']),
            appoggi=len(tr[0]),distanziali=len(tr[1]),distanzaMax=max(dist+[0]),
            distacchiOltre3mm=sum(d>3 for d in dist),x=art['dimensioni'][0],y=art['dimensioni'][1],z=art['dimensioni'][2])
        profili.append(r)
        righe.append(r)
    arti=[a for d in terza if d['numero']==n for a in d['arti']]
    assert len(arti)==22
    compagno={'prove':len(arti)//2,'erroreMassimoMm':round(max(o['err']for o in arti),4),
        'angoloMassimo':round(max(o['theta']for o in arti),2)}
    obiettivi=[o for o in ottiche if o['numero']==n]
    casi=inquadrature[n]['casi']
    assert {v['movimento']for v in casi}==set(selezione['gesti'])
    artic=[]
    for caso in casi:
        modo=caso['movimento']
        frames=[f for f in caso['f'] if len(f)>2]
        gesti=mani[n]['casi'][modo]
        M=[(h[0],v[0],m,h[1],h[4])for v in gesti for m,h in enumerate(v[1:3]) if h[0]<39]
        M2=[h[4]for v in gesti for h in v[1:3]if h[4]<39]
        lontani=[v for v in gesti if v[3]]
        # "a distanza" include porzioni espulse volontariamente e il tappo durante lo stappo.
        libero=sorted(set(t for v in lontani for t in v[3][0]))
        centrale=[f for f in frames if .214<=f[1]<=.773]
        polpastrelli=densi.get(n,{}).get('casi',{}).get(modo,[])
        profondo=min(M)if M else (None,)*5
        maxiguanto=min([h[0] for x in polpastrelli for h in x[1:3]]or [None])
        q=dict(**meta,gesto=modo,secondi=caso['durata'],campioni=len(caso['f']),conModello=len(frames),
           mmCamera=min([f[2]for f in frames]or[None]),toccaNear=sum(f[2]<=proiezioni['near']for f in frames),
           centro=sum(f[4]>0 for f in frames),eccedeAlto=sum(f[8]>1 for f in frames),
           fianchiFuori=sum(f[13]>0 for f in frames),bassoCentrale=sum(f[7]<-1 for f in centrale),
           campioniGuanti=len(gesti),mmGuanto=profondo[0],mmPolpastrello=min(M2)if M2 else None,
           faseDelMinimo=profondo[1],mano=['D','S'][profondo[2]] if M else '',gruppo=profondo[3],
           campioniDensi=len(polpastrelli),mmGuantoDenso=maxiguanto,
           fasiLibere=len(lontani),gruppiLiberi=' '.join(map(str,libero)))
        fasi.append(q)
        artic.append(q)
    punteggi=giudizi[n]['voti']
    assert len(punteggi)==len(titoli)
    media=round(sum(punteggi)/len(punteggi),2)
    note=giudizi[n]['nota']
    agg=dict(**meta,**dict(zip(titoli,punteggi)),media=media,osservazione=note)
    voti.append(agg)
    for i in range(16):
        file=root/'Album'/f'{n:02d}'/(f'{i:02d}'+('.jpg' if i<8 else '.webp'))
        assert file.stat().st_size>3000
    for d in ['Tavole','Piccole','Confronti']:
        assert (root/d/f'{n:02d}.jpg').stat().st_size>10000
    assert (root/'Cycles'/f'{n}.webp').stat().st_size>1000
    refs={k:'../'+d for k,d in {
        'tavola':f'Tavole/{n:02d}.jpg','confronto':f'Confronti/{n:02d}.jpg','album':f'Album/{n:02d}/',
        'cycles':f'Cycles/{n}.webp','glb':'GLB/'+glb[n]['file']}.items()}
    sintesi=dict(gesti=len(artic),fotogrammi=sum(r['campioni']for r in artic),
        minCameraMm=min(r['mmCamera']for r in artic if r['mmCamera']is not None),
        centroRiposo=sum(r['centro'] for r in artic if r['gesto']in ('idle','zoom','passo','corsa','sprint','parete','raffica','scavalca','salto','terra')),
        usoCentro=sum(r['centro']for r in artic if r['gesto']=='uso'),
        guanti=sum(r['campioniGuanti']for r in artic),minGuantoMm=min(r['mmGuanto']for r in artic if r['mmGuanto']is not None),
        minPolpastrelloMm=min(r['mmPolpastrello']for r in artic if r['mmPolpastrello']is not None),
        dense=sum(r['campioniDensi']for r in artic),staccati=[r['gesto']for r in artic if r['fasiLibere']])
    correzioni=dict(appoggi=sum(r['appoggi'] for r in righe),distanziali=sum(r['distanziali'] for r in righe),
       complanari=sum(r['complanari']for r in righe),misureLuce=selezione['fotogrammi'],dimensioni=hero['dimensioni'],
       impugnatura=principale['impugnatura'],uscita=principale['uscita'],curve=list(registri[chiave]))
    dopo.append(dict(**meta,famiglia=p['famiglia'],classe=p['classe'],varianti=p['varianti'],usi=p['usi'],disponibilita=p['disponibilita'],
        prima=p['statistiche'],votiPrima=p['valutazionePrima'],riscontro=p['esame'],intervento=p['piano'],correzioni=correzioni,
        profili=righe,pivot=principale['parti'],mani=valori[chiave],fps=sintesi,compagno=compagno,ottiche=obiettivi,
        glb=glb[n],verifica=agg,immagini=refs))
    molti.append(dict(**meta,famiglia=p['famiglia'],classe=p['classe'],problema=p['esame'],lavorazione=p['piano'],nota=note,
        triangoliPrima=p['statistiche']['triangoli'],**{r['profilo']:r['triangoli'] for r in righe},
        doppiePrima=p['statistiche']['facceRipetute'],doppieFPS=righe[0]['facceRipetute'],appoggi=correzioni['appoggi'],
        distanziali=correzioni['distanziali'],compl=correzioni['complanari'],**sintesi,**compagno,media=media,**refs))


for nome,righe in [('Registro',molti),('Profili',profili),('Gesti',fasi),('Valutazioni',voti)]:
    tabella(nome+'.csv',righe)
scrivi('Dopo.json',dopo)
scrivi('Studio.json',list(banco.values()))
scrivi('Ottiche.json',ottiche)
scrivi('Corpo.json',terza)
scrivi('Scatti.json',foto)
for folder,ext in [('BancoH','jpg'),('Ottiche','jpg')]:
    for file in (run/folder).glob('*.'+ext):
        shutil.copyfile(file,root/'Studio'/file.name)
scrivi('Indicatori.json',dict(
    articoli=len(prima),profili=len(profili),gesti=len(fasi),
    fotogrammi=sum(v['campioni']for v in fasi),
    guanti=sum(v['campioniGuanti']for v in fasi),
    densi=sum(v['campioniDensi']for v in fasi),
    combinazioniLuminose=sum(len(k['fotogrammi'])for k in banco.values()),
    proveCompagno=len(terza),ottiche=len(ottiche),scartoCentro=max(r['delta']for r in ottiche),
    sommario=proiezioni,
    valutazioni=titoli, mediaMin=min(v['media']for v in voti),
    media=round(sum(v['media']for v in voti)/len(voti),2),
    triangoliPrima=sum(v['statistiche']['triangoli']for v in prima.values()),
    triangoli={c:sum(somma(a,'triangoli')for a in b.values())for c,b in bvh.items()},
    difetti={k:sum(v[k] for v in profili)for k in strumenti+['duplicati','complanari']},
    bvh={c:{k:sum(v[k]for v in profili if v['profilo']==c)for k in ['BVH','fraGruppi','bordiAperti','isole','battute','volumeNegativo']}for c in codici},
    scartiPrima=sum(v['statistiche']['oltre3mm']for v in prima.values()),
    scartiDopo=sum(v['distacchiOltre3mm']for v in profili if v['profilo']=='fps'),
    sovrapposizioniInLavorazione=sum(prima_sat.values()), appoggi=sum(r['appoggi']for r in profili),
    distanziali=sum(r['distanziali']for r in profili),
    mmCamera=min(v['minCameraMm']for v in molti),
    mmGuanto=min(v['minGuantoMm']for v in molti),
    mmDita=min(v['minPolpastrelloMm']for v in molti),
    affiancamenti=sum(v['toccaNear']for v in fasi),
    centroRiposo=sum(v['centroRiposo']for v in molti),
    colpiSulCentro=[v['numero']for v in molti if v['usoCentro']],
    angoloPolso=max(v['angoloMassimo']for v in molti), polsoMm=max(v['erroreMassimoMm']for v in molti)))
p=leggi(cart/'Indicatori.json')
print({k:v for k,v in p.items() if k not in ['bvh','sommario','valutazioni']})
print('Parti libere da classificare',[(r['numero'],r['gesto'],r['fasiLibere'],r['gruppiLiberi'])for r in fasi if r['fasiLibere']])
print('Profili distanti',[(r['numero'],r['profilo'],r['distanzaMax'])for r in profili if r['distanzaMax']>1 and r['numero']!=5])
