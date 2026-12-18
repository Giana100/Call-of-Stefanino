# La sagra di Luco

Edizione locale derivata da 0.10.9, ramo `locale/sagra-e-cinque-zone`. Il nome nel gioco è **Mitragliatrice a Uvetta**, ID 22, numero di banco 20. Dal menu scegli la sopravvivenza. I tasti predefiniti sono I per ispezionare, B per lo zaino, X per posare e F per riprendere.

La Sparauvetta usa un grappolo con una buccia a riflessi morbidi, un imbuto, una manovella e una frusta a sei fili. Gli sportellini del dosatore seguono la finestra di travaso preesistente. Le grandi etichette commerciali sono rimaste nel catalogo cartaceo. In partita ci sono solo piccole incisioni, strumenti, tessuti, numeri del dado e schermi. I nomi rimangono nell'interfaccia.

## Geometria

`scripts/officina/sagra.py` genera sette matrici originali in Blender 5 per tre distanze. Usa BMesh senza toccare la scena attiva e valida chiusura, orientamento, aree e volume prima di scrivere `assets/sagra.json`. Per rigenerare dalla radice del progetto

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/officina/sagra.py
node scripts/officina/atlante.cjs dist/Sagra/Dati
blender --background --factory-startup --python-exit-code 1 --python scripts/officina/banco.py -- dist/Sagra/Dati dist/Sagra/La_Sagra.blend
```

Il banco richiede Playwright, Chrome e Blender. Per Playwright esterno si può impostare `LUCO_PLAYWRIGHT` al percorso del pacchetto. Il gioco usa solo le risorse già generate.

| Triangoli, compresi i ricambi | 0.10.9 | La sagra |
|---|---:|---:|
| 85 modelli in prima persona | 2.096.857 | 2.076.549 |
| 85 modelli cooperativi | 379.625 | 395.054 |
| 85 modelli a terra | 99.299 | 114.071 |
| Uvetta, prima persona | 25.025 | 24.142 |
| Uvetta, squadra | 4.133 | 6.042 |
| Uvetta, a terra | 991 | 2.238 |

I modelli della squadra e degli oggetti posati conservano più dettagli. Le tre somme rispettano i limiti esistenti. Per lo zaino il gioco proietta la geometria della squadra con un buffer di profondità sul processore e conserva al massimo dieci icone. Il costo è concentrato all'apertura. Lo scostamento ottico si applica solo alla camera delle mani. Restano i tempi di azione, le caratteristiche, gli ID e il protocollo 25.

## Controlli eseguiti

- Blender MCP 5.3.1 ha generato le forme e riletto le matrici di tutti gli articoli. Ha verificato i cinque gruppi dell'Uvetta in BMesh. Lo stato della scena attiva è rimasto invariato. Il file separato è stato riaperto in modalità background, con 250 mesh validate, una scultura visibile in render per numero di banco e una prova Cycles sul fotogramma 20.
- 374 test Node superati. `test/sagra.test.js` ripete le prove di chiusura delle matrici, verifica la diversità delle anteprime e usa un raggio al centro della camera per cinque pose per articolo.
- Prova supplementare in Chrome a 16∶9 con 17 posizioni della mira per ogni articolo. Su 1.445 pose, 28 nascondono intenzionalmente l'arma durante lo zoom. Nessun attraversamento della zona centrale nelle 1.417 pose visibili a riposo. A parte, controllati i vertici in ispezione e in ricarica. La zona centrale può essere coperta durante un gesto. Le prove campionano le pose, senza garantire tutte le combinazioni tra movimento, FOV, animazioni e schermi.
- In partita con controlli automatici al Valeri sono stati verificati equipaggiamento, mira, ispezione, raffica, ricarica, zaino, posa e raccolta. Il laboratorio imposta inquadratura e fase della partita. Superate le prove `inventario.mjs`, `festa.mjs` e `risposta.mjs`. Due browser WebGL e sei client WebSocket locali hanno completato la prova di squadra con 100 infetti.
- `npm run test:produzione` e `npm run test:browser` superati. Confronto aggiuntivo con F9 dagli HTML autonomi su Mac M3 Pro, 1920 × 1080, Chrome, seme 88, ID 22 e 108 NPC. Su 601 intervalli per versione, 60,0 FPS medi in entrambe, P95 da 18,2 a 18,6 ms. Una misura per build. Le prove non includono Safari, smartphone fisici o una rete di otto Mac distinti.

L'archivio di consegna include la galleria dei confronti, le misure, la libreria Blender e l'HTML giocabile. Nessuna pubblicazione di questa edizione.
