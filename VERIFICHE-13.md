# Luco 13 · Verifiche ripetibili

## Versione conservata

Baseline 0.5.0 · `44c81b110c3bd81e48a218d0cbcbc84ab9d4785b` · protocollo 18. È possibile ripartire dall’archivio del sorgente con Node 24, `npm ci`, `npm run build` e `npm start`. L’HTML autonomo corrispondente conserva le modalità locali. Il server e il client della cooperativa devono parlare la stessa versione del protocollo.

L’analisi si riferisce alla copia pulita di questo commit. Il lavoro sospeso sulle animazioni rimane separato. Le misure iniziali precedono le modifiche al gioco e al server.

## Strumentazione

Le due serie usano lo stesso Apple M3 Pro con CPU a 12 core, GPU a 18 core, 18 GiB di memoria unificata, macOS 27.0.1, Chrome 159.0.8154.108 con WebGL 2 su Metal tramite ANGLE e Node 24.16.0. RTX 3060 è un obiettivo di progetto, senza una prova diretta su quel dispositivo.

- Browser isolato, server in locale, 1.920 × 1.080 reali, qualità Alta, scala fissa, occlusione attiva. La prima serie libera la frequenza dei fotogrammi. La seconda usa la sincronizzazione a 60 Hz. Il profilo include gli strumenti di misura in entrambi i casi.
- Dieci scenari, 2,3 secondi di assestamento seguiti da 11 secondi di misura per ciascuno. Il primo uso del Lanciamortadelle occupa 5,5 secondi. Tutti gli intervalli tranne il primo incompleto concorrono ai risultati. Il dato 1% low è l’inverso della durata media dell’1% dei fotogrammi più lenti, con conteggio arrotondato per eccesso.
- La visuale segue gli stessi percorsi e angoli di camera in funzione del tempo. Il passaggio dal Valeri alla scala 104405 del Jimmy permette di misurare le richieste per un cambio di settore. In singolo il seme controlla la partenza, gli infetti restano in movimento e la protezione impedisce che il test finisca prematuramente.
- Le metriche WebGL intercettano anche le chiamate con istanze, le ombre e il secondo canvas. Le durate CPU comprendono l’invio dei comandi, i timer GPU campionano il contesto principale con `EXT_disjoint_timer_query_webgl2`. Le misure CPU e GPU possono sovrapporsi. La stima della memoria grafica comprende texture e buffer, esclude le allocazioni private del driver. I picchi RSS e heap sono campionati e non vanno sommati.
- In cooperativa locale un client WebGL a schermo intero gioca con altri sette client WebSocket automatizzati che inviano movimento e fuoco con ritardi differenti. L’host di prova forza l’ondata 20, il boss Specchio e il temporale. La misura breve è indipendente dalla prova prolungata. Il numero di infetti è mantenuto intorno al bersaglio durante il test. Il traffico applicativo esclude intestazioni, TLS e voce.
- Il server viene anche provato separatamente a passi fissi, 90 di assestamento e 600 misurati, calcolando input, simulazione e preparazione delle risposte.

## Risultati iniziali

| Scenario | FPS liberi | 1% low libero | FPS a 60 Hz | 1% low a 60 Hz | Draw a 60 Hz | Triangoli a 60 Hz |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Menu | 184,8 | 97,0 | 60,0 | 52,1 | 309 | 898.960 |
| Esplorazione | 255,2 | 64,7 | 60,0 | 48,2 | 243 | 854.420 |
| Valeri | 240,0 | 30,4 | 60,0 | 45,7 | 253 | 823.496 |
| Tetto del Jimmy | 227,5 | 74,8 | 60,0 | 48,5 | 290 | 1.182.633 |
| 50 infetti | 197,1 | 48,2 | 60,0 | 36,0 | 318 | 953.278 |
| 100 infetti | 134,6 | 66,8 | 60,0 | 37,2 | 324 | 1.005.772 |
| 150 infetti | 89,9 | 41,1 | 58,8 | 24,6 | 328 | 1.054.637 |
| 200 infetti | 51,5 | 15,9 | 49,8 | 16,7 | 336 | 1.111.925 |
| 8 partecipanti e boss | 183,5 | 40,7 | 59,5 | 25,9 | 343 | 1.191.889 |
| Lanciamortadelle | 160,7 | 48,0 | 59,7 | 24,1 | 268 | 922.965 |

Ogni scenario giocato pesa quanto gli altri, con il menu separato. In modalità libera si misurano 171,1 FPS medi, 47,8 di 1% low, 278 draw e 941.668 triangoli. A 60 Hz si misurano 58,7 FPS, 34,1 di 1% low, 300 draw e 1.011.224 triangoli. Gli intervalli sopra 33 e 50 ms sono rispettivamente 58 e 28 nella serie libera, 48 e 11 nella serie sincronizzata. La cadenza diversa incide sulla frequenza di ridisegno delle ombre.

### Colli di bottiglia

1. **Linee di vista e scelte degli infetti**. A 200 infetti il client libero spende 19,15 ms sulla CPU per fotogramma, inclusi 11,82 ms per le decisioni. Il 58,5% dei campioni V8 attribuiti direttamente alle funzioni cade in `near` o `clearLine`. Nella serie sincronizzata il 48,3% dei campioni cade nelle stesse due funzioni. Il client ripete il campionamento del percorso e dei limiti attraversabili. Il server ha già un indice spaziale più adatto. Le animazioni dell’orda richiedono 0,97 ms sulla CPU a 60 Hz con 200 agenti, il movimento del giocatore 0,076 ms. I tempi dei sottosistemi sono inclusi in quelli dei rispettivi chiamanti.
2. **Compilazione in partita**. A 60 Hz il renderer collega 32 programmi durante le nove finestre di gioco oltre a quelli dell’avvio e delle transizioni. Otto dei nove programmi dell’evento alimentare vengono collegati entro due fotogrammi dal picco di 71 ms. Lo scatto da 124 ms nella partita online non coincide con un collegamento nella stessa finestra. Il numero dei programmi iniziali varia leggermente con l’arrivo dei settori.
3. **Geometria visibile**. La scena sorgente ricostruita contiene 481 nodi, 42 materiali, 28 immagini e 2.449.170 triangoli, 24.199.887 includendo le istanze. L’alberatura compone la parte principale delle istanze. Il terreno e molte facciate hanno già una griglia. Finiture, chiome e ripetizioni minute sfuggono ad alcune esclusioni. Nella prova sul tetto, 290 chiamate e oltre 1,18 milioni di triangoli a 60 Hz. Vanno conservati i dati ad alta precisione per i raggi e per i tetti.
4. **Caricamento**. In locale a 60 Hz l’avvio richiede 2,162 s a freddo e 1,865 s a caldo. Il contatore HTTP registra 33.499.200 byte al primo avvio e 900 byte al secondo. Vengono comunque richieste altre sette risorse entrando nei vari settori. L’archivio da 30.773.971 byte si espande a 84.776.571 byte. La ricomposizione manuale dei vertici in un processo Node separato richiede 367 ms. La prova con Meshopt restituisce gli stessi attributi e indici in 55 ms, con 26,86 MB di flussi concatenati compressi in gzip prima delle intestazioni. L’HTML autonomo iniziale occupa 46.429.042 byte.
5. **Memoria**. Nella serie breve sincronizzata si osservano fino a 1.044 MiB di heap JS, 2.036 MiB RSS del processo grafico di Chrome e 343 MiB stimati per buffer e texture. Durante una traccia separata sul tetto di 6,3 s, cinque GC minori comprendono complessivamente 3 ms, con picco di 0,8 ms. Nessuna GC maggiore in questa finestra. Questo campione non basta a escludere una perdita di memoria a lungo termine.
6. **Server**. Nella prova a otto con 100 infetti il server impiega 2,70 ms per passo e 4,81 ms al 95° percentile. Con 200 infetti impiega 4,72 e 6,83 ms. Tutti i passi misurati restano nel budget di 33,3 ms. Durante la partita breve a 60 Hz un client riceve 65,08 kB/s e invia 3,48 kB/s. La capacità di una macchina locale non descrive da sola le prestazioni di un dyno.

### Durata · 0.5.0

Sul server locale tutti gli 182 campioni mostrano 8 partecipanti, ondata 20, temporale e boss. I sette partecipanti WebSocket hanno ricevuto complessivamente 193.343 aggiornamenti senza errori. In 30 minuti e 27 secondi la frequenza del server è stata in media 30,02 Hz. La visuale del browser ha registrato 52,5 FPS medi e 44,4 di 1% low medio fra le finestre di dieci secondi. In 46 finestre la media è scesa sotto 45 FPS. Intorno al minuto 22 compaiono periodi con un limite osservato di 30 FPS. Il Mac segnalava alimentazione di rete con batteria in scarica intorno al 20%. La coincidenza non dimostra un rapporto causale.

Memoria del processo Chrome nelle finestre iniziale e finale di 18 campioni, escludendo il primo minuto, rispettivamente 1591 e 793 MiB. Buffer e texture stimati fra 339 e 358 MiB. Heap JS fra 388 e 1019 MiB. Il contatore registra 4 richieste di risorse nelle finestre misurate in partita.

## 13A · Archivio di avvio e precaricamento

`npm run build` converte il GLB sorgente e verifica la ricostruzione completa prima di pubblicare i blocchi. Con 1.932 flussi Meshopt e gzip la mappa passa da 30.773.971 a 26.875.156 byte (−12,67%). Il blocco con i 68 gruppi di celle aggiunge 71.850 byte. L’HTML autonomo della versione 0.5.1 occupa 40.699.987 byte. La build include anche i font, il panorama WebP generato dalla mappa e il codice di sintesi musicale e sonora.

- `npm test` passa 198 controlli. Le nuove prove coprono integrità, aggiornamento parziale, profili con spazio insufficiente, archivio autonomo e hosting statico.
- `npm run test:produzione` controlla, fra l’altro, hash di tutti i blocchi, Brotli, etichetta ETag, stato della rete e protezione dell’endpoint di sviluppo.
- `npm run test:browser` prova il file autonomo in Chrome, esplorazione, F8, sottosuolo, zaino, ritorno al menu e ondata 25 con il Lanciamortadelle.
- Prova separata di Chrome su loopback con cache HTTP disabilitata e un blocco corrotto in transito. Il riavvio riusa 27 blocchi su 27 dal deposito locale. Dopo la cancellazione di un blocco e l’alterazione di un altro, vengono effettuati esattamente due GET. Il percorso in sei zone e il passaggio alla notte non richiedono asset. La prova riesce anche con il disco pieno, senza l’accesso agli archivi locali, con il Worker disabilitato e con il dispositivo senza rete sul file autonomo.
- La traccia di compilazione WebGL separata ha registrato 231 programmi preparati entro l’apertura del menu. Non ci sono state altre chiamate a `linkProgram` nel percorso che comprende Valeri, strada, tetto del Jimmy, valle, cantina, ondata 25, primo Lanciamortadelle e rientro. Le combinazioni di livelli grafici e driver possono generare altre varianti.

La cache riguarda il contenuto già scaricato. Il sito verifica comunque la pagina e le presenze all’avvio. Le scelte sulla conservazione dei dati dipendono dal browser. Il fallback statico recupera il file intero in caso di blocco mancante. L’HTML autonomo funziona senza server e non offre la cooperativa online.
La prova `npm run test:scenari` completa quattro client WebGL, due stanze, soccorso, contesa di oggetti, accessi, radar, carte, rientro dopo 30,77 s offline, boss, classifica e rivincita.

## 13B · Geometria, risorse e simulazione

Versione di controllo 0.5.2, protocollo 18. Le fonti delle superfici sono elencate in [crediti](assets/crediti.txt). Il server usa il contenuto degli archivi locali e consegna il client e gli stili con impronta SHA-256, verifica di integrità e compressione Brotli o gzip. Il file autonomo è indipendente da servizi esterni. Le musiche e gli effetti sintetizzati sul dispositivo non richiedono un download.

### Riproduzione degli asset

Per la build ordinaria bastano Node 24, `npm ci` e `npm run build`. I passaggi seguenti servono a rigenerare gli asset derivati.

- `npm run livelli` ricostruisce gli indici Meshopt dal GLB dopo le correzioni della geometria. Su 6.479 gruppi di 156 mesh il livello di partenza conta 2.013.439 triangoli. I quattro successivi ne conservano 1.269.250, 705.499, 354.300 e 186.700. Sono totali dei gruppi semplificabili, distinti dai triangoli effettivamente disegnati per fotogramma. Il client controlla l’impronta degli indici originali.
- `npm run sonde` proietta tetti, impronte degli edifici, muri e alberi sul modello altimetrico. Calcola 1.048.576 sonde, una ogni due metri. Per ciascuna stima la visibilità del cielo in 24 direzioni a tre quote e un rimbalzo di luce diffusa. L’albedo di rimbalzo è una stima. Le impronte non descrivono gli interni. Il risultato è una griglia di irradianza compressa da 1.140.439 byte.
- `npm run materiali -- /percorso/fonti` converte i sorgenti CC0 a 2K usando sharp e Basis Universal. Le cartelle e i suffissi sono dichiarati in [materiali.mjs](scripts/materiali.mjs). Il panorama richiesto è `rural_landscape_1k.hdr`. La procedura genera la sonda cubica HDR filtrata per rugosità, le tre catene di mip per ciascuno dei 15 materiali e la copia del decoder distribuito con Three.js. Passare un nome di superficie limita la rigenerazione a quel materiale e alle risorse condivise. Gli originali non vengono richiesti dal browser.
- La compilazione della banca di animazioni riconosce le sequenze ricostruibili con interpolazione intera esatta. Su 289 clip, 280 si riducono. Si passa da 636.310 a 518.343 byte prima della compressione HTTP. Il test confronta ogni componente con il valore originale.

### Scena e simulazione

La rete di gioco e il giocatore usano la stessa topografia ad alta risoluzione. Le griglie visive, gli isolati aggregati e le distanze in funzione dello zoom agiscono sui soli indici di rendering. I tetti calpestabili, il percorso dei raggi e gli elementi interattivi conservano i propri test geometrici. I lotti della vegetazione vicina sfumano verso piani incrociati e sagome orientate alla camera. I volumi sotterranei chiusi escludono gli esterni. I portelli aperti riattivano la vista verso il paese.

L’indice di celle libere, prima riservato al server, è condiviso con la partita locale. Il test confronta 84.000 punti di Luco, 16.000 prove su arredi in movimento e 2.000 segmenti di vista con il percorso di riferimento. L’aggiornamento delle maschere per le distanze di flusso è verificato dopo 45 spostamenti e teletrasporti. Le decisioni lontane hanno una scadenza massima. La cadenza grafica non decide l’esito degli attacchi. Se un raggio può raggiungere un personaggio disegnato con la sagoma ridotta si ricostruiscono le 11 capsule del corpo.

### Controlli intermedi

Una prova di diagnosi su M3 Pro a 1080p con 200 infetti, prima di aggiungere le nuove superfici, ha rilevato 4,77 ms di CPU medi contro 19,15 ms iniziali. Serve a isolare il costo dei percorsi. Le prestazioni complessive vanno confrontate alla fine dell’aggiornamento. La traccia WebGL ha evidenziato uno scatto in corrispondenza di due programmi di profondità. Il riscaldamento ora considera anche geometrie prive di normali, materiali con trasparenza ritagliata, entrambi i lati e colori per istanza. Ripetendo la rotazione fra 50 e 100 infetti il massimo è stato 12 ms, con zero nuovi collegamenti durante le due finestre di misura.

Il collaudo 13B comprende 213 test superati, controllo della build di produzione, partita con quattro browser, rientro dopo 30,8 secondi, boss, classifica e rivincita. Al secondo avvio 52 blocchi su 52 sono stati letti dalla cache. Il banco texture ha caricato 45 mappe BC1 e BC3 senza errori WebGL su Chromium 159, Firefox 162 e WebKit 27.2. Firefox ha segnalato un avviso sul filtraggio PCF. Il test F9 dell’HTML autonomo ha mantenuto 60 FPS a 1920 × 1080 con 108 infetti sul computer di prova.

## 13C · Luce, strade e campagna

La versione 0.5.3 conserva il protocollo 18. Il panorama di avvio mostra la vista verso il crinale sopra Valeri, generata dal gioco. In WebKit la prova di navigazione dopo il primo caricamento ha evidenziato la perdita della Cache Storage in una sessione temporanea. Il client preferisce IndexedDB su quei browser, con verifica dei digest e recupero delle risorse precedenti.

La pipeline lineare usa un atlante di profondità a due cascate con raccordo graduale, più denso vicino alla camera. Sui dispositivi con buffer FP16 il gioco misura l’esposizione su due buffer alternati. Un passaggio a un quarto di lato calcola il velo di luce, le zone in ombra lungo il raggio e gli aloni luminosi. Il filtro bilaterale usa la profondità dei pixel vicini. Le superfici bagnate registrano la propria copertura nel canale alfa per il riflesso in spazio schermo. Le superfici lontane o nascoste usano una stima del cielo e dell’intorno. I riflessi fuori campo non hanno la precisione di un tracciamento di raggi completo.

Il TAA riproietta la vista precedente e limita la storia con profondità e colori vicini. Un salto, una rotazione marcata o un cambio di camera scartano la storia. Il metodo non ricostruisce la velocità di ogni vertice animato. Sono disponibili anche FXAA, correzione della nitidezza, LUT 33³ e trattamento separato delle riprese cinematografiche. Le condizioni meteo usano rumore periodico, tre strati di nuvole, stelle, un disco lunare con rilievo apparente e fulmini orientati secondo l’evento condiviso. La foschia sulle colline è distinta dal velo atmosferico vicino.

### Superfici e collocazione

La modifica di Valeri aggiorna la geometria di palme e fioriere, per cui è stato rigenerato `assets/livelli.bin`. Il nuovo insieme di istanze decorative comprende 25.688 elementi. Fra questi ci sono 17.520 segmenti di colmo, 2.286 persiane a doghe, 784 pulsanti, 182 caditoie, 71 chiusini e 92 rampicanti. Il campionamento delle terrazze esclude i portici bassi prima di collocare agrumi, panni e climatizzatori. I tavoli di Valeri e del Bar Jimmy hanno oggetti disposti sui piani esistenti. Le vetrine usano interni prospettici a profondità simulata.

Le nuove minuterie e la vegetazione sono interpretazioni visive. La posizione di un davanzale o di un muretto deriva dalla geometria della mappa. La presenza di un singolo vaso, di un’insegna secondaria o di una pianta non è certificata da una ricognizione sul posto. Nessun cambiamento alle collisioni di Luco. Un indice separato considera gli strati di finitura di marciapiedi, aie, sentieri e piazzali che coprono il terreno originario. La selezione esclude anche 10.864 vecchie istanze di prato su superfici coperte e il campo sportivo. Le impronte usano un anello di 44 istanze e la fase dei passi.

Per rigenerare la griglia visiva dei seminativi occorrono NumPy, Shapely e Rasterio. Eseguire `python3 scripts/seminativi.py cartella_rilievo` con il ritaglio `ucs.gml` della Regione Toscana, uso e copertura del suolo 2019, e gli strati di base `areas.json` della ricostruzione originale. La griglia pronta all'uso è inclusa. Le celle di 4 metri coprono 1.358.256 m² di seminativi dopo i margini. La specie, la stagione e la direzione dei filari sono indicative. I cespi e le spighe vengono rigenerati vicino alla camera con una cache circolare. Il vento, le tinte stagionali e il degrado delle ondate agiscono negli shader.

### Esito del controllo intermedio

Sul Mac M3 Pro 219 test superati. In nove scene di ispezione a 1080p il tracciato ha rilevato 303 programmi collegati all’avvio e nessun nuovo collegamento durante il percorso. Sono stati collaudati il file HTML autonomo, quattro browser in cooperativa, il rientro dopo 30,8 secondi e l’incontro col boss. Le 45 mappe delle superfici sono passate da 2K a 1K e 512, poi di nuovo a 2K, su Chrome 159, Firefox 162 e WebKit 27.2, senza errori. Rimane l’avviso di Firefox sul filtraggio delle ombre. La seconda navigazione locale in Chrome ha riutilizzato tutti i 52 blocchi, con recupero selettivo dei due blocchi rimossi o alterati nella prova di ripristino. La misura controllata delle prestazioni sull’intero aggiornamento segue al completamento del catalogo.

## 13D · Personaggi e botteghe

Versione 0.5.4, protocollo 18. Ogni mano in prima persona ha 15 ossa, con falangi, unghie, cuciture, polsino sagomato e pieghe nella manica. Due divise mostrano guanti senza dita. Il rilievo minuto dipende dalla superficie, mentre sudore e sporco variano durante la partita. L’ombreggiatura di contatto delle dita usa una stima locale. La nuova geometria riusa i gesti e le prese del sistema di animazione esistente.

I volti in primo piano comprendono palpebre, iridi, sopracciglia e capelli. Per i corpi umani sono disponibili cinque livelli di dettaglio con soglie corrette dallo zoom e isteresi. Le varianti degli infetti derivano dall’identità dell’entità e dalle condizioni di salute, con pigmentazione, denti, mimica e abiti differenziati. Ada, Lapo e Nello usano lo scheletro dei personaggi alleati con sguardo, saluto e luce locale al banco. Il server continua a simulare soltanto le interazioni.

Il controllo degli ingressi ha eliminato 327 campanelli duplicati del modello originale e ridotto da 784 a 102 i pulsanti supplementari. L’insieme decorativo di 13C scende così a 25.006 istanze. Al banco le confezioni condividono un atlante di etichette.

Sul Mac M3 Pro sono passati 225 test, la build di produzione, il file autonomo, quattro browser in cooperativa con rientro dopo 30,8 secondi, il controllo della cache e il banco delle 45 texture su Chrome, Firefox e WebKit. Rimane l’avviso sul filtraggio PCF di Firefox. In nove scene a 1080p su Chrome il tracciato ha contato 311 programmi WebGL collegati durante la preparazione e nessun nuovo collegamento durante il percorso.
## 13E · 0.6.0 · DISPENSA™

Checkpoint giocabile della fase 11. La partita e il catalogo passano a 80 prodotti alimentari originali su 11 famiglie. I salvataggi precedenti mantengono i ritrovamenti tramite gli ID e la conversione delle tre vecchie chiavi del diario. Il protocollo 19 richiede di ricaricare il client dopo il cambio di versione. Restano attivi i servizi e le interazioni con Luco.

Le 240 geometrie del catalogo derivano dai profili dello stabilimento in `src/dispensa`. La costruzione avviene prima della partita. Il totale, sommando tutti gli articoli, è di 1.711.921 triangoli per l'ispezione, 344.822 per i compagni e 93.800 per il loot. Le tre raccolte occupano circa 37,9 MiB in array tipizzati. La GPU riceve gli articoli visibili e conserva fino a cinque kit in prima persona. Le dieci confezioni cambiano le finiture a parità di caratteristiche. Per esportare le forme statiche con i colori di base eseguire `node scripts/officina/esporta.mjs`. Il materiale procedurale e le etichette complete sono nella versione WebGL.

Sul Mac M3 Pro sono passati 231 test, il controllo di produzione, l'avvio da HTML autonomo e la partita a quattro browser con stanze separate, oggetto conteso, rientro dopo 30,8 secondi, boss, classifica e rivincita. Verificate in Chrome tutte le schede 3D e gli 80 cambi di modello, inclusa una prova del Vinsanto a 6×. Verificati con il validatore glTF anche gli 80 GLB.

Restano da rifinire i gesti individuali, l'allineamento delle ottiche, il suono e gli effetti visivi in partita, in particolare le evocazioni. Il collaudo finale a otto con l'ondata 20 e la comparazione con la versione 12 sono fasi successive.
## 13F · 0.6.1 · Lanci

La revisione successiva al checkpoint ha individuato quattordici traiettorie nuove senza un modello in volo. Il disegno di una di queste traiettorie poteva interrompere il fotogramma. La geometria dei lanciabili adesso deriva dal prodotto semplificato e le altre porzioni hanno sagome proprie. Durante l'ingrandimento pieno il mirino nasconde le mani. Protocollo 19 invariato.

Passati 232 test, build di produzione e prova in Chrome a 1440 × 900. Il test di regressione percorre i 21 tipi di traiettoria in locale e attraverso il ramo di disegno cooperativo. La prova in browser ha attivato in sequenza gli 80 prodotti, verificando anche la presenza dei lanci in scena.

## 13G · 0.7.0 · La Compagnia

Protocollo 20. Aggiornare tutti i client prima di rientrare in squadra. Il banco espone 85 articoli, inclusi i cinque recuperi storici, le tredici proposte firmate e le sette leggende. Il diario conserva la posizione dei venti articoli sostituiti e riconosce i nomi precedenti negli sblocchi. I classici comprendono il Pecorino rotolante, la Schiacciatina e la Pizzetta. Le singole armi si scoprono in partita. Si possono ruotare, ispezionare e confrontare tutte nel menu anche prima dello sblocco.

- Il tasto destro comanda il gesto secondario quando previsto. Con la Polaroid, P sfoglia fino a sedici foto della partita, il secondario strappa una figura e P con il secondario ricompone. I fotogrammi restano nel browser del fotografo. La simulazione conserva le identità e gli stati per le ricomparse. Una riconnessione può perdere le immagini locali.
- Il Sondaggio accetta i numeri da 1 a 5. Il server registra un voto per partecipante e scheda, e apre un altro turno in caso di parità. Gli eventi di gioco condividono la stessa logica in singolo e sul server. Le trasformazioni, i recinti aperti e i lampioni spenti durano per la partita.
- La Retroattiva mette in scena il passato di 1.164 giorni come un'eco della vittima. Il Comune protocolla la richiesta nell'universo del gioco. Lo script di Giana e le notifiche sono animazioni e suoni locali.
- I 44 stampi costruiti in Blender sono riproducibili con `scripts/officina/matrice.py`, `compagnia.py` e `pressa.mjs`. Insieme ai dettagli procedurali producono 255 modelli, per un totale di 2.096.857, 379.625 e 99.299 triangoli nei tre livelli. Le tre raccolte complete occupano 49,5 MiB di array tipizzati. Ogni arma dichiara 20 movimenti, fra cui due ispezioni. I compagni usano un modello semplificato e ricevono lo stato degli elementi mobili.

269 test passati sul Mac M3 Pro, inclusi i casi di otto partecipanti e le regressioni su parata, boss rinviati, ricomparsa, bersagli sospesi e pulizia della partita. Controllate tutte le schede, le 85 transizioni alle armi, gli effetti di attacco, il mirino a 6×, le schede di voto e la stampa su Chrome. Verificati gli 85 GLB statici con glTF Validator senza errori o avvisi. Il test di carico a otto giocatori su tetto, boss e temporale è separato da questi controlli funzionali.

Verificati inoltre la build di produzione, il file HTML autonomo e il collaudo con quattro browser. Funzionano ingresso in stanze separate, rianimazione, oggetto conteso, rientro dopo 30,8 s, boss comune, classifica e rivincita.
Il collaudo della cache ha verificato recupero dei due blocchi alterati, memoria ridotta, navigazione privata, avvio senza worker e avvio offline. Durante il percorso di prova il browser ha effettuato zero richieste aggiuntive di asset.

## 13H · Profili e diagnostica

Versione 0.8.0, protocollo 20. Le fotografie di rete comunicano anche quanti infetti sono nei tre livelli di simulazione più lenti. Il contatore continua a funzionare se la proprietà è assente.

| Profilo | Texture massime | Ombre per cascata | Vegetazione | Particelle | Scala iniziale |
| --- | ---: | ---: | ---: | ---: | ---: |
| PC DEL COMUNE | 512 | 448 | 10% | 15% | 75% |
| Basso | 1K | 768 | 30% | 35% | 85% |
| Medio | 2K | 1024 | 60% | 60% | 100% |
| Alto | 2K | 1536 | 85% | 85% | 100% |
| CERN DI GINEVRA | 4K | 2048 | 100% | 100% | 100% |

Il menu indica la risoluzione effettiva. Il livello da 4K riguarda le etichette in prima persona. I materiali KTX2 del paese arrivano a 2K. Si applicano i limiti del dispositivo e, sui profili a memoria ridotta, un tetto di 1K. La scala di rendering si applica al mondo dopo i limiti del profilo, separatamente dall’interfaccia. Il profilo personalizzato conserva la scelta precedente passando fra preset.

La prova automatica alterna due inquadrature ripetibili con 50 comparse animate al Valeri e una panoramica sotto il temporale. Per ogni tratto scarta l’avvio. Raccomanda il profilo più ricco che raggiunge almeno il 92,2% del minore fra limite e frequenza rilevata e mantiene il 95° percentile sotto 1,43 volte il budget. In assenza di un profilo stabile privilegia la media più alta e a parità di media il P95 minore. Le comparse non hanno IA, danni o progressione. Le misure complete di partita sono separate.

- F10 esamina fino a 360 fotogrammi recenti. Il tempo CPU è l’intervallo di lavoro del client sul thread principale. La GPU usa query WebGL asincrone ogni cinque frame solo se disponibili. Per il server si misura il progresso del contatore dei tick sul suo orologio. In locale i campi di rete restano vuoti.
- La memoria 3D è una stima dei buffer, delle texture individuabili e delle superfici di render. Il browser e il driver gestiscono internamente altre allocazioni. La memoria JavaScript viene letta solo se esposta. Le mesh si riferiscono alla scena principale, le celle alla griglia del paese, mentre le chiamate di disegno comprendono anche ombre, postproduzione e arma.
- Pag Su e Pag Giù cambiano la vista. Il colore segue il livello scelto dalla griglia, il costo stimato dei materiali o la densità stimata sui volumi proiettati. Le cascate seguono le soglie metriche del sole. Il filo delle collisioni usa i triangoli originali delle celle nel raggio di 12 m, e i riquadri rossi campionano i blocchi del movimento ogni 50 cm per 9 m. Il rendering di ispezione sostituisce la pipeline normale e va disattivato per il benchmark.
- `npm test` ha superato 279 controlli. `npm run test:video` verifica profili, opzioni, cancellazione della prova, proposta e rientro dalla settima vista. Controllate anche su WebKit la calibrazione e le sette viste a livello strada e sul tetto del Jimmy. Sul Mac di prova il limite a 30 ha dato 30,0 FPS sia in Chromium sia in WebKit.
- La prova di produzione, il file autonomo e i quattro browser hanno superato i controlli. Un rientro dopo 30.766 ms ha attraversato 920 passi di simulazione. La classifica è sopravvissuta al ricaricamento della pagina e la rivincita è partita regolarmente.

## 13I · Vinsanto e Lanciamortadelle in cooperativa

Versione 0.8.1, protocollo 20. Durante la sirena cadono due gruppi di fette sopra gli infetti visibili all’aperto. La seconda caduta raggiunge l’orda al momento del danno. Il comando di eliminazione riporta l’articolo che ha causato il colpo anche dopo il consumo di un monouso. I messaggi delle abilità lasciano libero il centro della lente.

Per ripetere la prova eseguire `npm run test:festa` oppure `npm run test:festa -- 8`. I client sono automatizzati e collegati tramite WebSocket al server in locale. La preparazione di laboratorio è esclusa dalla distribuzione Heroku. La prova usa la scala 103761, salita con interazione e avanzamento e alcuni passi sul tetto. L'ottica del Vinsanto scende da 8× a 1,8× con cinque scatti della rotella. Il secondo giocatore attiva il Lanciamortadelle. Il client in mira vede l’evento senza cedere la telecamera al filmato del lanciatore.

Il server prepara direttamente l’ondata 20 con temporale, cento infetti ordinari e il boss Specchio. L’abilità iniziale del boss richiama le copie. La protezione dei giocatori e il ripristino dell’orda mantengono il carico. La prova copre l’evento simultaneo, senza simulare la progressione dall’ondata 1.

| Sullo stesso Apple M3 Pro, 18 GiB | Primo client 1080p Alto | Secondo client | Altri sei | Fotogrammi con mira, fette e 101 avversari o più |
| --- | ---: | ---: | --- | ---: |
| Due browser e sei client di rete | 60,0 FPS | 29,9 FPS | Solo rete | 190 |
| Otto browser WebGL | 35,3 FPS | 29,4 FPS | 28,7–29,1 FPS | 108 |

Il secondo browser usa Medio a 1.120 × 630. Gli altri sei nella seconda prova usano PC DEL COMUNE in finestre da 844 × 475 con scala 75%. Il limite è 60 FPS sul primo client e 30 sugli altri. I valori includono le catture dello schermo. Il server ha segnalato rispettivamente 29,9 e 30,4 Hz nell’ultimo intervallo. Tutti i browser hanno ricevuto le cento eliminazioni attribuite al Lanciamortadelle, senza errori di connessione, di decodifica o download tardivi. Solo il tiratore ha visto il filmato personale.

In una terza misura isolata senza catture, un browser 1080p Alto e sette client di rete sull’M3 Pro hanno dato 59,99 FPS, 44,67 FPS di 1% low e 18,9 ms di P95 in 10,3 s. Il fotogramma più lungo è durato 28,6 ms. Nessuna richiesta di asset o nuovo collegamento di programmi WebGL. I tre carichi hanno obiettivi diversi e non rappresentano otto PC separati via Internet.

Superati 282 test automatici incluso il controllo di tutte le notifiche di eliminazione nella partita a otto. La prova di 57 s con voce sintetica, due client WebGL, sei client di rete, tre livelli di carico e riconnessioni ha completato 100, 150 e 200 infetti senza errori di rete.

## 13J · 0.9.0 · Secondo ciclo di ottimizzazione

Il primo confronto con 0.8.1 indicava un guadagno sui fotogrammi lenti ma anche una regressione nella media a frequenza libera. In cooperativa un fotogramma è durato 185,6 ms. Una seconda prova ha permesso di riprodurre il collegamento tardivo dei programmi grafici per i compagni anche dopo aver scaricato tutti i dati.

- Il menu ora prepara anche il ritratto e la sagoma dei compagni visibili attraverso gli ostacoli. Nella ripetizione mirata con Specchio a otto si sono mantenuti gli stessi 315 programmi dalla stanza alla partita. Il lavoro CPU per costruire i modelli della DISPENSA si sovrappone alla compilazione.
- La visuale soggettiva disegna 11.296 triangoli del corpo invece di 52.492, conservando il modello completo per le ombre. Il motore disegna prima le sagome opache vicine, così può scartare parti di strade e facciate già coperte. Per l’occlusione ambientale alterna due metà del campione con storia temporale valida e movimento ridotto.
- Il motore prepara in anticipo 46 effetti audio. Quando molti infetti cadono insieme limita a sei le voci ordinarie per intervallo di 55 ms. Restano indipendenti la voce del boss, le ricompense e tutte le notifiche di eliminazione.
- In 31 inquadrature a 1080p, il ritaglio specifico dei gruppi di oggetti per camera e ombre ha portato le chiamate di disegno da 12.936 a 11.646 e i triangoli da 32.376.826 a 30.025.490. In ciascuna coppia il test forza il ricalcolo delle ombre e confronta i canali HDR prima dell’accumulo temporale. Nessuna differenza oltre 0,0001. Questi valori isolano il ritaglio a parità di tutti gli altri interventi.
- Verificati produzione, impostazioni video e i due punti di vista della prova combinata. Con due browser e altri sei partecipanti di rete l’osservatore ha ottenuto 60 FPS e il lanciatore 30 FPS ai rispettivi limiti. Il primo ha visto insieme 189 fotogrammi di mirino, fette e almeno 101 avversari. La prova di rete da 57 s con voce sintetica, ritardi e rientri ha attraversato tre carichi fino a 200 infetti senza errori di comunicazione.

[Procedura per ripetere il confronto, esportare CSV e misurare la stabilità](test/misure/README.md). I client sono automatizzati e i risultati descrivono l’Apple M3 Pro indicato sopra.

Il controllo finale comprende 287 test automatici e una partita con quattro browser. Sono passati anche lo scambio di oggetti, il soccorso, l’ingresso di rinforzi, il rientro dopo oltre 30 secondi, il boss condiviso, la classifica e la rivincita.

La distribuzione completa per il browser usa 52 blocchi verificati con SHA-256 per 42.482.006 byte. Includendo pagina, stili e applicazione si arriva a 44.539.890 byte con Brotli, prima delle intestazioni HTTP e senza server regionali aggiuntivi. L’HTML autonomo pesa 61.681.890 byte. La versione 0.5.0 aveva un pacchetto di gioco da 33.514.198 byte e un HTML da 46.429.042.

## 13K · 0.9.1 · HTML autonomo su WebKit

Il test senza connessione della 0.9.0 ha evidenziato un errore in WebKit 27.2 alla fase 4. Aprendo l’HTML dal disco, il Worker non riusciva a leggere i tre Blob della cartografia. La versione web su HTTPS funzionava. Nella 0.9.1 il decoder riceve direttamente porzioni di 256 KiB degli archivi in memoria e continua a lavorare in parallelo. I controlli SHA-256 sui blocchi e quelli di integrità gzip restano attivi.

Con la rete disattivata, la 0.9.1 ha completato l’avvio, il movimento e l’apertura e chiusura di F10 in WebKit 27.2, Chromium 159 e Firefox 162. Nessuna richiesta HTTP o WebSocket. Per ripetere il controllo salva la [pagina del gioco](https://callofstefanino.online/download), disattiva la rete e aprila dal disco. Dalla modalità Esplorazione muoviti con W e premi F10 due volte.

I due test in `test/gzip13.test.js` verificano la lettura concorrente di viste con offset senza `Blob.stream()` e il rifiuto degli archivi troncati o corrotti. In totale sono passati 289 test. La pagina autonoma aggiornata pesa 61.682.113 byte. Le risorse rimangono 52 blocchi per 42.482.006 byte.

## 13L · 0.9.2 · Prima vista degli alberi di piazza

In una prova a freddo con i profili più leggeri, la prima rotazione al Valeri aveva individuato due programmi tardivi per le foglie e il legno del settore 541. I settori generati in gioco mantengono i materiali originali degli alberi. Le piante della griglia permanente usano varianti diverse per il passaggio fra livelli di dettaglio. Il caricamento ora prepara anche un solo campione per materiale dei settori, compreso il colore per istanza dei cespugli. I campioni vengono liberati prima della partita senza attivare settori aggiuntivi.

| Profilo | Prima, picco in ms | Dopo, picco in ms | Programmi collegati durante il movimento |
| --- | ---: | ---: | ---: |
| PC DEL COMUNE | 89,1 | 5,5 | 2 → 0 |
| Basso | 116,2 | 8,0 | 2 → 0 |
| Medio | 170,7 | 14,0 | 2 → 0 |
| Alto | 13,8 | 12,6 | 0 → 0 |

Confronto mirato su Apple M3 Pro con tracciamento dei materiali, visuale a 1080p, scala interna del profilo e frequenza libera. Le prove durano 3,6 s dopo un assestamento di 2,3 s. Il picco riguarda questo movimento specifico. Un test unitario verifica che la preparazione riusi le geometrie originali e lasci vuota la collezione dei settori attivi. `npm run test:video` ripete la rotazione a freddo su Medio e controlla che non avvengano nuovi collegamenti o richieste.

La verifica su questa versione comprende 290 test automatici, la build di produzione, le 31 viste HDR e l’HTML autonomo. Il collaudo a quattro browser ha completato soccorso, rientro dopo 30,8 secondi, boss condiviso, classifica e rivincita. Nella scena combinata a due browser con altri sei client di rete, il giocatore in mira ha osservato le fette e almeno 101 avversari insieme per 189 fotogrammi. Lo stress test separato con voce sintetica e carico fino a 200 infetti si è chiuso senza errori di rete.

## 13M · 0.9.3 · Cambio degli 85 articoli

In soggettiva la cache conserva al massimo cinque modelli. Quando si cambiava arma, l’uscita dalla cache dell’ultimo modello che utilizzava un certo materiale poteva liberare il relativo programma WebGL. Dopo alcune selezioni il browser doveva collegarlo di nuovo. Il caricamento prepara ora anche cinque campioni fuori scena. Riutilizzano i dati geometrici già in memoria e tengono pronti i programmi anche quando cambia la qualità delle etichette.

Confronto diretto su Apple M3 Pro, Chrome 159, Alto a 1080p e 60 Hz, server locale, profilo del browser nuovo per ogni prova.

| Prova | Chiamate a `linkProgram` nella 0.9.2 | Nella 0.9.3 |
| --- | ---: | ---: |
| Due giri in soggettiva, 170 selezioni con tracciamento dei materiali | 8 | 0 |
| Cinque giri in vetrina, 425 selezioni | 0 | 0 |
| Cinque giri in soggettiva, 425 selezioni | 20 | 0 |

I quattro casi si vedevano al passaggio sul Quattordicesimo Tortello, sul Lambrusco Elettrico, sulla Pizzetta incendiaria e sul Tornio del Poiana. Il massimo tra gli intervalli campionati dopo la selezione nella prima prova era 16,8 ms in entrambe le versioni. Il beneficio misurato riguarda il lavoro evitato dal browser. Il test non misura il costo interno del driver.

Nella 0.9.3 i 308 programmi residenti nel renderer principale e le 55 richieste iniziali restano invariati dal primo ingresso in vetrina fino al ritorno al menu. Dopo la raccolta della memoria, lo heap JavaScript passa da 93,84 MiB alla fine del primo giro in soggettiva a 94,23 MiB alla fine del quinto. Le texture e i buffer stimati passano da 492,92 a 493,21 MiB e restano stabili negli ultimi tre giri.

`npm test` ha completato 291 test. Il controllo del catalogo verifica le varianti di materiale di tutti gli 85 articoli e l’indipendenza dei campioni dalla cache. `npm run test:video` attraversa due volte l’intero catalogo nel profilo Medio e controlla il modello visibile, la capienza della cache, le richieste e i collegamenti WebGL.

Nella prova di cooperativa locale sul tetto il mirino, le fette del Lanciamortadelle e almeno 101 avversari sono comparsi insieme per 190 fotogrammi con due browser e sei client di rete, per 150 fotogrammi con otto browser grafici sullo stesso Mac. Gli otto partecipanti automatizzati hanno ricevuto le cento eliminazioni. La prova prepara direttamente l’ondata 20 con temporale e boss Specchio. I browser secondari hanno un limite di 30 FPS. Il cambio di stanza, il rientro dopo 30,8 secondi e la rivincita sono stati verificati nella sessione distinta con quattro browser.

## 13N · 0.9.4 · Falsi compagni di Specchio

Un picco di 141,9 ms nella prova online della 0.9.3 ha portato a isolare l’attivazione del miraggio. L’abilità ricostruiva fino a otto personaggi completi in un fotogramma e le loro mesh rimanevano fuori dalla scena. La 0.9.4 prepara una copia trasparente per partecipante all’ingresso in squadra e ne condivide la geometria semplificata e le ossa animate. Ogni miraggio conserva la sua posizione vicino al boss. La copia locale riprende la posa dell’operatore. La variante trasparente è preparata al caricamento.

Prova ripetuta su Apple M3 Pro con Chrome 159 a 1080p in Alto. Un browser grafico, sette client di rete, temporale, ondata 20, Specchio e cento avversari. Il server locale seleziona come primo potere Falsi compagni. Ogni prova parte in una nuova sessione. Il timer include la strumentazione e l’intero primo aggiornamento JavaScript del gruppo che esegue il sortilegio. Il tempo della GPU è escluso.

| Versione | Prima prova | Seconda prova | Terza prova | Mediana | Copie in scena | Corpi costruiti durante il potere |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 0.9.3 | 141,8 ms | 134,4 ms | 132,5 ms | 134,4 ms | 0 | 8 |
| 0.9.4 | 0,5 ms | 0,5 ms | 0,4 ms | 0,5 ms | 8 | 0 |

`npm run test:miraggi` controlla l’ingresso delle copie in scena, la condivisione delle ossa, il disegno e la scomparsa al cambio del potere. Nelle tre partite della 0.9.4 non sono emersi nuovi collegamenti WebGL o richieste tardive. Il test in `test/ritratto13.test.js` controlla la posizione dei vertici, la sostituzione dell’operatore e il rilascio delle sole risorse di proprietà della copia. La prova libera originale non registrava il nome dell’incantesimo insieme al picco del fotogramma, quindi rimane distinta dalla misura mirata.

Anche nella 0.9.4 le 850 selezioni dei prodotti e i due giri di controllo dei singoli materiali si sono conclusi senza nuove richieste o collegamenti di programmi. Nei cinque giri in soggettiva sono rimasti costanti i 310 programmi, le 225 geometrie e le 108 texture del renderer principale, con 493,5 MiB stimati per texture e buffer.

Verifiche completate con 292 test automatici, le 31 viste HDR, la build di produzione, il file autonomo, i cinque profili e la cooperativa. Dopo una disconnessione simulata con otto miraggi attivi, al rientro e alla scadenza dell’effetto restavano otto copie nascoste. Uscendo dal gruppo sono state rimosse tutte. Nella nuova stanza era presente una sola copia nascosta per l’unico partecipante.

Con Vinsanto sul tetto e Lanciamortadelle nella piazza, i fotogrammi con almeno 101 avversari, mirino e fette contemporaneamente sono stati 189 con due browser e sei client WebSocket, 153 con otto browser grafici sullo stesso Mac. La sessione distinta a quattro browser ha confermato il rientro dopo 30,8 secondi, la classifica e la rivincita.
