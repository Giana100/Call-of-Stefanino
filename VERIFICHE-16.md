# Luco di Mugello · Cinque contrade

Edizione locale **0.11.0**, ramo `locale/sagra-e-cinque-zone`, base `c1a346e`. Comprende l'arsenale della Sagra. La revisione degli ambienti cambia la lista degli oggetti interattivi. Il protocollo 26 impedisce di confonderne gli indici con quelli del server pubblico 0.10.9, protocollo 25. Gioco individuale e galleria sono utilizzabili offline. Per giocare in cooperativa serve il server della stessa versione.

## Come visitare i cinque ambienti

Nella cartella di consegna apri `Indice.html`. I tasti da 1 a 5 cambiano zona. Le frecce cambiano vista e, quando il cursore di confronto ha il fuoco, regolano la divisione tra le immagini. Il pulsante **Gioca** apre `Gioca.html`. Puoi aprire anche direttamente questo file in Chrome. Nel repository, `npm run dev` compila e serve il gioco.

Avvia l'esplorazione diurna. Il comando predefinito **M → Botteghe** porta davanti alla porta selezionata. Cammina con W, torna sulla strada con S. In sopravvivenza il pulsante centra la mappa sulla bottega e il giocatore resta al suo posto.

| Zona | Edifici interessati | Bottega inventata | Interventi visibili |
| --- | ---: | --- | --- |
| 1 · Via Campagna | 11 | La Macina | Corte a L, capanna, portone verde ad arco, doppi balconi, filari e accessi in pendenza |
| 2 · Via G. Traversi | 6 | Il Cambio | Nodo della fermata, sporti, cornici, davanzali, serramenti, officina e arredo da strada |
| 3 · Verso Bosso di Sotto | 13 | Il Rocchetto | Fronti bassi, laboratori, finestre a nastro, tettoia, tende, siepi e muretto |
| 4 · Via Piave e Via Torelli | 11 | Carte di Luco | Isolato delle Poste, ringhiere, fioriere, corpi laterali e corti |
| 5 · San Pietro | 13 | Il Tornio | Sagrato, oculo, campanile, ritmo del portico, corpo lungo e abitati vicini |

Il conteggio riguarda **54 sagome distinte**, con 94 interventi sui fronti. Gli interventi vanno dal rifacimento del piano terra e delle aperture alla sola sistemazione di gronda e verde. La legatoria è separata dalle Poste e la ceramica dal complesso storico. I cinque laboratori sono creazioni narrative, come le rispettive denominazioni, vetrine, accessi e distribuzioni interne. Non rappresentano attività reali. Gli androni e gli archi esistenti restano liberi.

## Dati e grado di fiducia

La foto annotata nella libreria privata non era accessibile. Ho interpretato i cinque riferimenti descritti nel messaggio in base alla rete e alle sagome già presenti, associando il quinto al complesso di San Pietro e agli edifici vicini. L'allineamento resta interpretativo. Non ho ottenuto panoramiche Street View utilizzabili. Nessuna misura nuova è stata ricavata tracciando immagini o modelli Google. Le fotografie e le schede di terzi non sono incluse. Le immagini *prima* e *dopo* sono riprese WebGL dello stesso gioco.

- Fonte dei dati: Regione Toscana – DBT2K 048004 Borgo San Lorenzo 2009–2013. Banca dati topografica, CC BY 4.0, selezione e adattamento alla griglia in metri del gioco. Le sagome usano anche il registro esistente della [Banca dati edifici](https://www.regione.toscana.it/-/banca-dati-edifici).
- [CARTA TECNICA DELLA REGIONE TOSCANA](https://www502.regione.toscana.it/geonetwork/regione-toscana/api/records/r_toscan%3Ae2b206f6-c3cb-4942-9dd6-c62893ce6198), 1:2.000, foglio 20401, volo 1998. La licenza allegata al foglio indica [CC BY 3.0 Unported](https://creativecommons.org/licenses/by/3.0/deed.it). Riscontro di sagome, delimitazioni e quote.
- [Ortofotocarta regionale 1:2.000](https://geoblog.regione.toscana.it/-/disponibile-come-open-geodata-la-ortofotocarta-regionale-in-scala-1-2-000) di Regione Toscana, CC BY. Ho controllato il quadro di unione del livello 2013 `rt_ofc.2k13.32bit.qu`. La tessera `21L11_2013_I4` del 24 aprile riguarda la porzione di Via Campagna e il solo margine occidentale del pilota. La tessera `21L19_2013_I4` dell'8 giugno interessa parte della zona delle Poste. Nessuna estrapolazione della copertura OFC sulle altre aree. Fasce vegetali e corti sono riscontri storici. Le 49 nuove piante sono una composizione di gioco.
- [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0. Viabilità, percorsi e passaggi della base. Per materiali, terreno e altre fonti vedere `assets/crediti.txt`, fornito anche come `Attribuzioni.txt` nella consegna. Riscontri descrittivi esterni delle [schede comunali](https://cloud.ldpgis.it/borgosanlorenzo/sites/borgosanlorenzo/files/po/ALL_14_QC_04_Schedatura_Casaglia_Razzuolo_Grezzano_Luco_Ronta_fino_78.pdf#page=177), senza ripubblicarne immagini o pagine. Ho seguito le [indicazioni Google per i prodotti geografici](https://about.google/brand-resource-center/products-and-services/geo-guidelines/).
- Le altezze di dettaglio, le inclinazioni ricostruite, la forma del colmo, gli sporti, la tavolozza, la disposizione dei vasi, le lampade e gli infissi sono stime grafiche. La capanna segue il volume 104131 e la sua rientranza. Gli interni ed effetti di luce sono originali. La scena non costituisce un rilievo metrico o una verifica dello stato attuale di ciascun edificio.

## Produzione dei modelli

Ho usato Blender MCP per realizzare e controllare 20 stampi originali a due risoluzioni, dal coppo alla mensola, dalla ruota ai componenti del tornio e agli accessori da banco. Lo script `scripts/officina/contrade.py` crea i BMesh in memoria, ne verifica l'orientamento e il volume e produce `assets/contrade.json`. Non salva la sessione in uso. Il gioco combina i pezzi con la geometria procedurale di `src/quartieri/`. Ho creato e riaperto la copia `Cinque_contrade.blend` in Blender 5.3.1 in background, in una sessione separata.

Nella copia Blender i fotogrammi 1–5 mostrano gli esterni, 6–10 gli interni e 11 il campionario. Ho verificato le 468 mesh, le 19 immagini originali incorporate e le 11 camere con un rendering per ciascuna. I modelli includono estratti dei volumi e superfici di appoggio per facilitare le modifiche. I ritagli hanno bordi visibili fuori dall'area d'interesse. Cieli, vento, alberi istanziati, suoni e shader PBR completi restano nel gioco. Le forme del campionario sono ingrandite mediante la scala dell'oggetto, mantenendo i vertici in metri.

Le nuove facciate condividono pannelli per materiale, zona e distanza. Ho tolto 45.424 triangoli di finiture sostituite al dettaglio massimo e 167 istanze sovrapposte. I pannelli contengono 853.551 triangoli distribuiti nei cinque settori, in tre fasce di dettaglio. Le posizioni sono su una griglia comune da 1/640 di metro. Il limite teorico dell'errore di arrotondamento per asse è inferiore a 0,8 mm. Il dato descrive la compressione, indipendentemente dall'incertezza geografica. Gli attributi e gli indici dei pannelli occupano 27.146.058 byte, esclusi ambienti interni, texture, oggetti preesistenti e altre risorse. Le lanterne condividono quattro sorgenti di prossimità. La luce esterna di ogni bottega segue la lampada della stanza.

## Misure locali

Le prove usano comandi automatizzati, Chrome su Mac con M3 Pro e 18 GB, WebGL a 1920 × 1080 per le misure grafiche. Il pilota è stato misurato prima delle altre quattro zone, con due inquadrature replicate di giorno e di sera, 112 intervalli ciascuna e passeggiata nell'officina. I file `Pilota.jpg`, `Officina.mp4`, `prove/Calibrazione.json` e `prove/Passi.json` documentano questa fase.

Nel confronto finale le 36 camere sono identiche fra le due versioni. Stesso browser, scheda, sessione, luce, orario e campo visivo, con 24 fotogrammi iniziali esclusi e 88 intervalli misurati per vista. Il confronto precede la sola aggiunta delle scorciatoie M → Botteghe. Nel primo tentativo Chrome ha perso il contesto WebGL alla transizione serale di Via Campagna. Ho scartato il tentativo incompleto. La seconda esecuzione ha completato le 72 catture, poi ho alternato 50 scene con luce e meteo diversi senza nuove perdite. La causa del primo episodio non è stata isolata.

| Misura | Sagra | Cinque contrade |
| --- | ---: | ---: |
| Intervalli misurati | 3.168 | 3.168 |
| Media, fps | 60,0 | 60,0 |
| P95, ms | 16,8 | 16,8 |
| Triangoli medi nell'ultimo fotogramma di ogni vista | 298.408 | 386.584 |
| Massimo fra quei campioni | 534.458 | 667.241 |
| Chiamate di disegno medie negli stessi campioni | 149,6 | 177,0 |

Gli intervalli di presentazione sono limitati dalla cadenza di aggiornamento a circa 60 Hz. Il risultato non quantifica il margine GPU residuo, il caricamento o il costo di un cambio di scena. Nella distinta prova di gioco dell'HTML autonomo con F9 e 108 NPC, il contatore interno ha mostrato 59,9 fps, P95 di 16,7 ms su 764 fotogrammi. La rilevazione esterna di 600 intervalli ha dato 60,0 fps e P95 di 18,9 ms.

Le cinque riprese finali partono dall'esplorazione diurna, aprono M, selezionano una bottega e usano W e S. La rotazione della visuale è guidata dal laboratorio. Ogni filmato dura 13 secondi in 1280 × 720 con audio stereo e circa 14–15 acquisizioni al secondo, ricampionate a 30 fps. Le tracce comprendono 1.821 posizioni complessive. Nella prova aggiuntiva senza rete ho aperto direttamente `Gioca.html`, raggiunto e visitato le cinque mete e controllato che in sopravvivenza si possa solo centrare la mappa. Nessuna richiesta HTTP e nessuna eccezione di pagina in questa prova.

## Ripetere i controlli

- `npm test` ha superato 382 test. Le prove delle contrade verificano sagome, androni, raggi, terreno, soglie, rientro dal muretto, vetrine, 49 tronchi, stampi chiusi, compressione e percorsi delle cinque destinazioni. Dieci inseguimenti simulati controllano ingresso e uscita dell'infetto in partita.
- `npm run test:produzione` e `npm run test:browser` verificano il server di produzione su loopback e l'HTML autonomo.
- `npm run test:contrade` usa il menu della mappa e la tastiera nelle due modalità. Salva le schermate locali sotto `dist/contrade/`.
- `npm run test:botteghe`, `npm run test:scale` e `npm run test:vie` verificano anche Valeri, Jimmy, edicola, 348 percorsi sulle scale e 399 punti di comparsa nell'area di gioco.
- `npm run test:scenari` ha completato due stanze, quattro browser locali, danni, rianimazione, inventario, contesa degli oggetti, riconnessione, boss, classifica e rivincita. Restano fuori dalla prova dispositivi distinti, Safari su hardware reale, smartphone e connessioni geografiche.
- Per variare il tetto o la base rigenerare `npm run livelli`, quindi `npm run build`. Le prove e l'esportazione sono locali. Non è stata avviata una pubblicazione delle due revisioni private.
