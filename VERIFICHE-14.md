# Luco · sopravvivenza e combattimento

## 14A · Suono · 0.10.0

La banca raccoglie 239 campioni in 65 gruppi. Nel gioco si sentono le registrazioni di Nox Sound Design per terreno e voci, di Kenney per oggetti e meccanica, e di CaptSubtle per gli impatti sulla polpa. Le 85 ricette conservano i timbri originali. Ogni articolo aggiunge due materiali e un'intonazione specifica per uso, estrazione, esaurimento, rifornimento, ispezione e caduta. Un gesto può attivare più strati.

Le voci vicine hanno la precedenza sulle code lontane. Per contenere il costo del panning binaurale si usano fino a 13 emettitori HRTF simultanei, 6 in qualità bassa. Gli altri canali posizionali passano al panning a potenza costante. Due riflessioni smorzate e una risposta stereo cambiano con la zona. L'occlusione campiona raggi fra camera e sorgente. Il Doppler deriva dalla velocità relativa. Sono approssimazioni in tempo reale, con un budget di raggi. Il modello acustico della chiesa entra in funzione anche nel sagrato.

### Fonti

* [Nox Sound, Essentials Series](https://nox-sound-design.itch.io/essentials-series-sfx-nox-sound), [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds), [Kenney RPG Audio](https://kenney.nl/assets/rpg-audio), [CaptSubtle Melon](https://cc0-sounds.exi.software/collection/micro%20pack%20-%20captsubtle%20-%20melon/). I file provengono dalla [raccolta CC0](https://cc0-sounds.exi.software/) e sono distribuiti sotto [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
* Per mantenere disponibile il progetto su GitHub ho preferito registrazioni con permesso esplicito di ridistribuzione dei campioni. Ho valutato anche [Freesound](https://freesound.org/help/faq/), [Pixabay](https://pixabay.com/service/license-summary/), [Sonniss](https://sonniss.com/gdc-bundle-license/), [ZapSplat](https://www.zapsplat.com/license-type/standard-license/). Non ho incorporato materiale da questi portali. Non ho potuto verificare direttamente OpenGameArt.
* Il file [inventario.json](assets/suono/inventario.json) conserva i percorsi e l'impronta SHA-256 di ogni sorgente. La build usa il binario già pronto. Per rigenerarlo, disporre gli originali secondo i percorsi dell'inventario e lanciare `python3 scripts/campioni.py CARTELLA` con NumPy e FFmpeg. Il binario include i campioni mono a 24 kHz in blocchi IMA e il loro indice. Non richiede rete o codec esterni durante la partita.

### Misure di questo checkpoint

Chrome su Mac, origine locale, campione di rumore ripetibile. La prova `npm run test:spazio` misura i due canali all'uscita della sorgente in gioco. Nella prima esecuzione la differenza sinistra meno destra è passata da +4,08 dB a −12,62 dB scambiando i lati. A 10 metri dal Valeri due direzioni, una sgombra e una attraverso la calce, hanno dato rispettivamente −46,95 e −65,15 dB RMS. La seconda aveva un taglio a 790 Hz. Le due direzioni differiscono anche per la risposta della testa virtuale. Questi valori misurano il segnale, non la percezione degli utenti.

Il checkpoint ha superato 296 test, il controllo del server di produzione e la prova dell'HTML autonomo. La vecchia scena F9 ha dato 60,0 FPS e P95 di 18,0 ms in 10 secondi a 1920 × 1080 con 108 NPC. Questo dato serve per confrontare le versioni. La prova con otto partecipanti richiede una sessione distinta.
## 14B · Movimento e ingombri · 0.10.1

- Le velocità di camminata (Z), corsa (W), scatto (Maiusc) e accovacciamento sono 3,5 / 5,5 / 7,2 / 2 m/s su piano. Il salto base raggiunge 90 cm, con 90 ms di tolleranza alla perdita d'appoggio e 120 ms di anticipo. I parametri sono in `src/fisica/Capsula.js`. L'influenza dei tasti in aria è regolabile e il server ne limita il valore.
- La capsula usa sottopassi di massimo 10,5 cm e proietta la velocità sulla tangente dei volumi orientati. La mappa ora distingue portici, finestre, davanzali, soglie, piani di carico e tetti delle vetture. Il bordo è segnato da una rete. Al centro di un chiusino aperto si afferrano i pioli. Il movimento resta comune a giocatore e server.
- Spazio analizza gli ingombri con un raggio e verifica l'intera curva prima di muovere il corpo. I gradini fino a 30 cm sono automatici, poi vengono stacco, appoggio, salita e presa fino a 2,30 m prima degli aumenti di salto. La presa usa i punti di contatto del sistema di animazione esistente. Il danno da caduta resta attivo.
- F4 durante una partita visualizza i contorni della zona, i piani delle falde, i volumi mobili, le gallerie e la curva di scavalcamento. In rilievo geografico (Maiusc + F8) usare C per ispezionare i contorni statici muovendo la camera.
- `npm run test:contorni` estrae da GLB 57 auto e 1.460 segmenti di infissi. La verifica sonda i volumi contro la mesh della simulazione a intervalli di massimo 56 cm. Dei 103.211 punti verificati tutti hanno almeno un riscontro nell'ingombro con margine trasversale di 26,6 cm. Sono esclusi 23 campioni di varchi intenzionali. La prova misura la presenza di superfici, non garantisce che ogni singolo triangolo sia percorribile o che le altezze stimate coincidano con la realtà. I riscontri mancanti in prima analisi hanno portato ad allineare i materiali sul server, distinguere i correnti delle ringhiere delle Poste e incidere i portici dell'edificio 104174 sul profilo catastale.
- Le prove di traiettoria coprono i quattro lati delle 57 auto (210 avvicinamenti liberi su 228), le finestre delle rimesse in entrambi i sensi, la loggia di via Traversi, il tombino e il salto davanti alla vetrina del Valeri. In Chrome sono stati verificati il passaggio dal davanzale, la discesa dalla botola e il perimetro est. La build passa 316 test, i controlli di produzione e l'avvio da file a 1920 × 1080. La scena F9 ha registrato 60,0 FPS, P95 17,8 ms e 108 NPC.

La prova server su loopback con otto client WebSocket, 100 zombie e canale voce simulato ha mantenuto 30 Hz, 15 aggiornamenti di rete al secondo, 10,79 ms P95, 276 MiB RSS e zero errori in 13 s. La sessione distinta a quattro browser (`test/scenari.mjs`) ha verificato anche il rientro a 30,8 s, il trasporto, le interazioni contese e la rivincita.

## 14C · Due armi, due lanciabili e scorte · 0.10.2

Le 85 ricette restano nel catalogo. In partita si portano due armi e fino a due lanciabili, uguali o diversi. Lo zaino mostra la famiglia, il caricatore e la riserva di ogni arma. La scheda sul terreno confronta danno, portata e ritmo. Una copia già in dotazione sostituisce quella della stessa ricetta per lasciare visibili i residui di entrambe. Il Prosciutto torna in mano. I dieci lanciabili ordinari si consumano al distacco dalla mano.

- **1 / 2**, **Q** o rotella per alternare. In mira un'ottica a ingrandimento variabile conserva la rotella. **F** raccoglie, **X** posa, **R** ricarica, **G** lancia, **H** seleziona, **V** colpisce, **I** ispeziona. **B** apre lo zaino in entrambe le modalità. Tutti questi comandi e i tasti di squadra si possono cambiare. I profili precedenti mantengono le assegnazioni personalizzate.
- La mappa distribuisce 1.080 armi, 360 lanciabili e 720 rifornimenti separati nelle 360 celle da 100 × 100 m. Le gallerie hanno provviste ulteriori. Le confezioni vicine si raccolgono passando. Casse, scaffali, bagagliai, distributori, frigoriferi e negozi richiedono un'interazione. Al Valeri si può riempire lo zaino con la Spesa della settimana.
- Contenuto, riserve e scambi sono calcolati dal server. Sale la probabilità di recupero quando la squadra esaurisce le scorte. La quantità varia con l'ondata e i partecipanti. Restano a terra al massimo 48 premi alimentari temporanei degli infetti. Le armi posate restano recuperabili per la partita. Il browser libera i modelli lontani. Il server comunica l'ingresso degli oggetti entro 87 m.
- **L** accende il fascio a spalla. Il proiettore personale calcola le ombre con una mappa da 256, 512 o 768 px e aggiorna la direzione separatamente dal sole. In questa versione la luce del compagno più vicino è riprodotta da un secondo proiettore. Il volume nella nebbia e i fasci multipli appartengono alla revisione notturna.

### Prove su Chrome e Node

- 327 test superati. Fra le verifiche ci sono la distribuzione su quattro semi, le quantità parziali, la contesa dello stesso oggetto, otto partecipanti al frigo, 112 armi lasciate in una partita e l'interruzione del lancio quando si viene abbattuti.
- `npm run test:inventario` ha giocato in prima persona la sequenza di raccolta, sostituzione e recupero. Il Vinsanto aveva 5 colpi nel caricatore e 13 in riserva sia prima dello scambio con la Lasagna sia dopo il recupero. Verificati anche Q, rotella, H, G, V, L, prelievo al frigo e raccolta automatica camminando. Le posizioni iniziali della prova sono predisposte dal laboratorio.
- `npm run test:scenari` con quattro browser ha verificato anche il lancio visto da un compagno, la luce sul secondo client, la rianimazione e la riconnessione dopo 30,8 secondi. La prova di carico durante lo sviluppo con due browser WebGL e sei client WebSocket ha superato l'ondata 20 con temporale, 100 infetti e boss. La successiva prova di durata è arrivata a 200 infetti senza errori di rete segnalati. Queste misure precedono la nuova nebbia e le luci definitive.
- L'HTML autonomo a 1920 × 1080 ha dato 60,0 FPS e P95 di 18,2 ms nella prova F9 con 108 NPC.

## 0.10.3 · Ferite, impatti e paese evacuato

- Al centro compaiono la croce bianca dei colpi normali, l'accento arancio dei critici, le staffe azzurre della corazza o la conferma rossa di eliminazione. La sequenza sale di tono se un'altra eliminazione arriva entro 1,78 secondi. Una rosata sullo stesso arto somma i danni ai lati del mirino.
- L'impatto combina un accento ravvicinato e un suono che parte dal bersaglio. Metallo, ghiaccio, crosta, spore, ossa e tessuti cambiano il campione e i detriti. Il fermo di 21–59 ms agisce sull'animazione in mano. Il gioco continua a ricevere input, simulare la partita e scambiare dati di rete.
- Quattro archi seguono la direzione da cui è arrivato il danno durante gli spostamenti. Corazza e Parmigiano assorbono prima di intaccare la salute. La rottura e la ferita si possono sentire nello stesso colpo. Bordo, battito, respiro e saturazione seguono la salute e rientrano gradualmente dopo una cura. Nelle impostazioni si possono attenuare scosse e lampi, ridurre i contraccolpi e disattivare direzioni e vibrazione. La vibrazione richiede un controller e un browser con supporto dual-rumble. Il riscontro fisico sul pad resta da provare.
- Dalla prima ondata il paese è evacuato. Le botteghe usano la cassa automatica. Le auto con bagagliaio hanno sette varianti danneggiate o aperte. Le cinque portiere sporgenti impiegano la stessa cerniera nella scena e nella fisica. La luce dei fari sul terreno è una proiezione semplificata, tagliata al primo ostacolo statico. Non usa un proiettore dinamico per ogni faro. L'antifurto attira l'orda. Il modificatore Triangolo d'emergenza lo attiva a turno sulle auto vicine.
- Nessun motore civile o aeromobile in transito nella simulazione zombie. Rimangono gli stormi, le casse nella nebbia e l'Ape richiesta dal giocatore. Client e server usano il protocollo 23.

### Prove del checkpoint

- 334 test Node superati, compresi origine e assorbimento in cooperativa, geometria delle portiere, 24 ondate senza traffico e ritorno diurno. Verifica HTTP della build di produzione superata.
- `npm run test:risposta` usa il mouse per sparare a un infetto, poi forza gli impatti sul sistema degli arti per verificare tutti gli esiti. A 1440 × 810 lo scarto misurato tra mirino e croce è di 0 px. Due archi a ±1,57 radianti, dopo aver ruotato di un quarto di giro, risultano a −0,0008 e −3,1408 radianti. La sequenza comprende salute al 100, 61, 41, 21, 8 e 2%, riduzione degli effetti e cura completa.
- `npm run test:evacuazione` ha verificato nello stesso browser l'assenza di traffico e negozianti attivi, le portiere e il ripristino dei 22 veicoli nel gioco diurno. Fotogrammi disponibili dopo le prove in `dist/colpi` e `dist/evacuazione`.
- La build autonoma ha misurato 60 FPS e 18,0 ms P95 in 600 intervalli a 1920 × 1080 in F9 con 108 NPC.

## 14E · Percezione e contatto · 0.10.4

Gli infetti alternano dieci stati. Un osservatore si ferma, il curioso segue più facilmente i rumori e il rabbioso riparte dopo uno stordimento. Il campo visivo, la perseveranza e il ritardo dipendono dal singolo infetto. La torcia può tradire la posizione del giocatore. Muoversi piano con Z, accovacciarsi e spegnere la torcia riduce le possibilità di essere scoperti.

La vista interseca il segmento fra gli occhi e il bersaglio con le pareti inclinate e i volumi mobili, all'altezza effettiva. I suoni hanno portata diversa secondo il materiale. Nel sottosuolo si può sentire il giocatore vicino a una botola aperta. L'infetto che perde il contatto usa la copia delle coordinate dell'ultimo stimolo. La ricerca locale ha un limite di costo e controlla le svolte. Il richiamo di un altro infetto attira verso il punto del grido. La regia può recuperare i dispersi fuori vista.

Le pose comprendono appoggio alla parete, seduta, ginocchio a terra, capo chino, osservazione, finto morto, risveglio e inciampo. Si combinano la banca scheletrica presente nel progetto, il movimento misurato e la cinematica inversa. Il Muratore indossa da una a tre piastre che assorbono parte dei colpi al busto e si staccano.

Preparazione, anticipo, movimento, contatto, recupero e rientro condividono l'orologio del danno. L'assalto si impegna al 30,9% del gesto. Al 53,1% si verificano di nuovo distanza, lato, quota, ostacoli ed effettiva presenza del bersaglio. La reazione a vuoto è distinta. Il protocollo 24 usa 32 byte per stato dell'infetto. Sul client colpito l'istante di contatto segue l'evento di salute o scudo. Sulle altre macchine rimane l'interpolazione ordinaria.

### Prove del checkpoint

- 349 test Node superati. La prova di contatto copre 405 combinazioni fra tipi, pose e traiettorie, inclusi i cinque boss, con controllo del polso o della testa. Si aggiungono i test di schivata, colpo alla porta, scala, cambio bersaglio e stordimento a gesto iniziato.
- `npm run test:percezione` dispone un infetto e sposta il giocatore fra due punti ai lati di un vero angolo della mappa. Alla casa 103572 l'ultimo punto osservato rimane 4,67 m dal giocatore nascosto. Dopo un richiamo di prova l'infetto svolta, acquisisce di nuovo la visuale e insegue. Fotogrammi in `dist/percezione`.
- `npm run test:assalto` attende due gesti consecutivi nel gioco. Il primo toglie 15 punti sulla battuta, il secondo manca il bersaglio dopo il passo laterale con D. Fotogrammi in `dist/assalto`.
- Prove di cooperativa superate con quattro browser, trasporto, rianimazione, rientro a 30,8 secondi e rivincita. Lo scenario a otto partecipanti usa due sessioni WebGL e sei connessioni simulate, 100 infetti, boss, temporale, salita sul tetto, mira e Lanciamortadelle.
- Build autonoma verificata in Chrome con F9 a 1920 × 1080. Misurati 60,0 FPS su 600 intervalli e P95 di 18,3 ms, 108 NPC. Questo valore si riferisce alla prova locale F9.

## 0.10.5 · Luco dopo l'evacuazione

La variante notturna condivide il rilievo e le quote del paese. Gli interni e i percorsi di fuga sono ambientazioni di fantasia. Le tre botteghe dispongono di una cassa interna oltre al banco esterno. Al Valeri e all'Edicola si può aprire la porta con F, da Jimmy si alza la serranda. La vetrina si apre o si rompe e si oltrepassa con Spazio. Se si conduce l'orda all'interno conviene lasciare libera anche la seconda uscita.

Si aggiungono 21 collegamenti fra corti, con dispense rifornibili. Sette sono subito accessibili. Le saracinesche degli altri indicano l'ondata di apertura. Le 37 nuove scale e impalcature e le 18 passerelle si aggiungono ai percorsi esistenti. Si aprono progressivamente 35 brecce. Gli spezzoni rimangono a terra e 11 lampioni vicini si spengono. Tre paratie delle cantine si sollevano per effetto della pressione alle ondate 4, 8 e 12, con la possibilità di intervenire prima a mano.

Le porte, il passaggio nel vetro, la discesa dalla gronda, le cadute e l'atterraggio hanno contatti e pose specifici. Il protocollo 25 conserva i 32 byte per infetto. La simulazione usa la stessa pianta sul server e nel browser. Le modifiche alla geometria sono locali alla partita. Il renderer conserva le facciate originali e gli indici per la mappa diurna. La preparazione interessa 204 celle e 10.096 vertici aggiuntivi, con attributi interpolati. I cedimenti visivi rispettano i tetti percorribili.

### Come verificare il checkpoint

- `npm run test:botteghe` usa Chrome, F, W e Spazio in ciascuno dei tre locali. Il test posiziona la camera all'esterno e controlla l'ingresso dopo le due azioni. Fotogrammi in `dist/botteghe`.
- `npm run test:scale` guida un infetto fino all'altro lato di ciascuno dei 174 collegamenti fra i livelli. 348 percorsi completati in entrambi i sensi con avvicinamento da 4,01 m. Zero contatti rilevati con le pareti durante la salita e la discesa delle scale di superficie.
- `npm run test:vie` verifica i cambi strutturali su 19 ondate campione. 399 sorteggi di comparsa con catena di celle libere fino al bersaglio su 21 posizioni. La componente raggiungibile dallo spawn comprende 3.958.160 celle da mezzo metro alla prima ondata, 3.959.323 alla decima e 3.959.741 alla ventunesima. La misura copre il rettangolo di test di 1.024 × 1.050 m, con infissi forzabili.
- `test/fondi.test.js` percorre gli assi dei nuovi ingressi nei due sensi ogni 4 cm, verifica il passaggio dei colpi, l'indipendenza di due partite e il ritorno al giorno. Le prove geometriche deterministiche integrano le sessioni nel browser. Restano possibili contatti fuori asse fra personaggi simultanei, arredi mobili e spigoli.
- 356 test Node superati, controlli di produzione, Chrome da file e prova in squadra con due browser e sei partecipanti simulati. La prova cooperativa comprende lancio, salita, mira, boss e temporale alla ventesima ondata. La prova F9 separata a 1920 × 1080 ha registrato 60,0 FPS e P95 di 18,4 ms su 600 intervalli.

## 0.10.6 · Ore piccole

La partenza alternativa **03:00 · Ore piccole** porta direttamente davanti al Valeri, con quattro colpi nello Sparacantucci, nessuna riserva e una Pagnotta esplosiva. Il secondo slot è libero. L'orda lascia quindici secondi per orientarsi. Il pulsante Zombie e il multiplayer conservano la dotazione iniziale completa.

La distanza con il 9% di contrasto residuo nella foschia uniforme scende a 120, 90, 70, 50, 35 e 25 metri alle ondate 1, 3, 5, 8, 11 e 16. Dalla 21 è variabile. La quota, il vento, i banchi locali, gli eventi e il mirino la modificano. Le ore piccole impongono un riferimento iniziale di 30 metri. Sono stime visive. Non impongono una distanza massima ai colpi.

- Con luce volumetrica attiva si integra un campo tridimensionale in 5, 9 o 14 passi per raggio, a un quarto della larghezza e dell'altezza, con profondità bilaterale. Le quote sono campionate ogni quattro metri. Lampioni e fino a otto torce colorano il volume. Il percorso leggero usa 64 banchi sfumati in un disegno.
- L accende la luce a spalla. Si usano un'ombra dinamica personale e un secondo proiettore per il compagno più vicino. Le altre torce sono rappresentate da sorgenti e fasci. L'occlusione di questi fasci e il riflesso negli occhi usano il raggio centrale, con approssimazioni agli spigoli.
- 359 test Node superati, comprese le distanze, il kit di partenza e l'occlusione dei coni. Prova in Chrome con quindici inquadrature, dal crepuscolo all'ondata 25. Avvio da menu, torcia e zaino controllati su Alto e PC del Comune. Prova F9 a 1920 × 1080 con 108 infetti, 60,0 FPS e P95 di 18,6 ms su 601 intervalli.

## 0.10.7 · Regia e presenze

Il server o la partita in solitaria misura circa sette volte al secondo salute, autonomia delle armi, superstiti, assenti, distanza media fra le coppie, infetti, minacce vicine e danni recenti. Tiene conto della durata, del tempo senza combattimenti, del livello e dell'ondata. Alterna riposo, avvicinamento, pressione, apice, evento culminante e recupero. Dopo un colpo duro può sospendere i rinforzi per alcuni secondi. Nemici presenti e numero da eliminare rimangono gli stessi. Si mantengono il boss ogni cinque ondate e il voto per accorciare la tregua. In modalità fissa si conserva la cadenza precedente. Il server comunica fase e intensità per la musica.

Il calendario dei presagi gira solo nel browser. Ha un generatore indipendente, una pausa fra gli eventi, tempi minimi di ripetizione da 66 a 170 secondi e precedenza per la chat vocale e il combattimento. In **Ore piccole** si sentono passi alle spalle prima della prima orda. Le altre apparizioni dipendono da luogo e tensione. Il movimento inatteso di un battente lontano è un'illusione che si esaurisce prima di raggiungere la porta. Non apre un passaggio per la simulazione. Gli infetti immaginati hanno un corpo animato esclusivamente visivo.

- Le undici frasi sono state sintetizzate fuori dal gioco e trattate con variazioni di altezza, sdoppiamento, riflessioni e filtro radio. La [scheda di Paola](https://huggingface.co/rhasspy/piper-voices/blob/main/it/it_IT/paola/medium/MODEL_CARD) indica CC0 per il dataset. Il [repository dei modelli Piper](https://huggingface.co/rhasspy/piper-voices/tree/main/it/it_IT/paola/medium) indica MIT. I file distribuiti sono il solo parlato elaborato e il relativo [inventario](assets/suono/battute.json). Lo script facoltativo è [battute.py](scripts/battute.py). Il binario occupa 490.300 byte.
- `npm run test:presagi` apre il menu e sceglie 03:00. Attende i primi passi e forza singolarmente gli altri quindici eventi in luoghi compatibili, compresi il frigo del Valeri, l'anta della bottega e il lampione 13. Fotogrammi in `dist/presagi`. I test Node controllano otto calendari indipendenti e la corrispondenza del ritmo per otto destinatari.
- 364 test Node passati, build e controllo di produzione superati. F9 in Chrome locale a 1920 × 1080 con 108 infetti, 60,0 FPS e P95 di 18,7 ms su 600 intervalli.

## 14I · Il corteo · 0.10.8

- I cinque boss hanno un preavviso di 4,2 secondi. Si spengono fino a cinque lampioni a partire dal luogo di apparizione. Cala la musica, cambia la densità della nebbia, si sentono i talloni sulla pavimentazione e il rumore caratteristico del personaggio. In solitaria si cerca una piazzola libera e visibile sul campo di cammino. In una stanza chiusa o in galleria la figura può restare fuori vista. Se ci si avvicina troppo, il boss entra da una posizione libera.
- In cooperativa il primo piano al Valeri segue l'orologio comune e si può saltare a maggioranza. La direzione di ascolto segue la ripresa. La figura usa un posto separato dalle entità di gioco. Per rivelarne il volto si usa l'ultimo dei quattro fanali esistenti.
- Il Doppio accelera dopo lo scambio, il Campanaro segue il rintocco, il Re della Merenda carica a media distanza, la Prima Pagina rallenta per la lettura e la Nebbia insegue durante la sparizione. Queste differenze diventano più marcate sotto il 75, 50, 25 e 10 per cento della salute. La finestra di contatto degli attacchi resta invariata.
- Durante la caduta si vedono schegge, due cerchi di bronzo, piatti in frantumi, fogli in volo o filamenti di foschia. Un'unica mesh istanziata per 18 o 42 elementi. La carta speciale in solitaria aspetta 2,04 secondi e il giocatore resta protetto durante il congedo.
- `npm run test:incontro` parte da Ore piccole, forza in successione i cinque incontri, verifica il passaggio dalla figura al nemico, infligge danni a due soglie e sceglie la carta dopo ogni caduta. `npm run test:scenari` controlla il filmato condiviso, la luce e l'ascolto in quattro finestre WebGL dopo la riconnessione.

## 14J · Giro di Luco e prova della tempesta · 0.10.9

- La variante notturna aggiunge tre panchine, tre cassonetti e quattro piani di carico con parapetti. La mano può poggiare sulla seduta mentre la traiettoria dei piedi tiene conto dello schienale. Le dieci sedi hanno una rincorsa e un arrivo validi. Tornando al giorno scompaiono anche gli ingombri.
- Se l’infetto vede la preda, cerca una presa davanti a sé prima che il percorso di terra lo porti a fare il giro di un cortile. Quando arriva sul posto verifica nuovamente l’arco e la disponibilità dell’atterraggio. Sui pioli chi segue tiene conto della distanza verticale da chi lo precede. Da sotto può afferrare una scarpa se il bersaglio si ferma.
- Il legno di una porta chiusa filtra i suoni. Al cambio di stato il calcolo segue il varco effettivo e invalida l’occlusione precedente. In galleria il mattone, i tubi e l’acqua ricevono la luce della torcia e le ombre. Il ripristino delle pompe aumenta l’illuminazione delle plafoniere. Corretto l’avvio di un evento locale quando la torcia è già accesa.

### Sessioni di prova

Le prove con Chrome usano comandi automatizzati e renderizzazione WebGL reale su un Mac M3 Pro con 18 GB. Il laboratorio permette di scegliere un punto di partenza, produrre un gruppo di prova e fermare le ondate per isolare una meccanica. Le opzioni di regia del laboratorio sono escluse dalla build pubblica.

1. `npm run test:cammino` ha percorso 3.917,5 m in 622 s di cammino, 624,1 s di orologio. Su 37.310 fotogrammi, 36 settori e 21 scavalcamenti sono stati osservati 3 stacchi rapidi, 13 appoggi, 3 salite e 2 prese. Tre tentativi di approccio sono stati interrotti e ripresi autonomamente. Nessun blocco permanente, contatto illegittimo o salto di posa rilevato dal controllo. Traccia in `dist/cammino-622`. È un percorso continuo senza teletrasporto, distinto dalla scansione statica degli ingombri. Restano aree fuori dal tracciato.
2. `npm run test:inventario` ha raccolto due armi e due granate, scambiato il Vinsanto con la Lasagna Multistrato e recuperato il Vinsanto con 5 colpi e 13 di riserva. Verificati anche qualità, frigo e confezione automatica da 6.
3. `npm run test:spazio` ha attraversato la foschia a 30 m. Il livello sinistro meno il destro passa da +4,47 a −12,64 dB. Al Valeri, con sorgente a 2,64 m, chiudere la porta ha portato il guadagno da 1 a 0,47 e la frequenza di taglio da 19.700 a 1.430 Hz. La prova misura il segnale del gioco. La localizzazione in cuffia varia da persona a persona.
4. `npm run test:inseguimento` ha provato la finestra di una rimessa, il muro del cortile, la salita sul tetto e la discesa dal tombino. Per ciascuna situazione sono comparsi sette inseguitori. Almeno uno ha completato il passaggio prima di terminare il caso. Distanze minime verticali osservate fra giocatore e inseguitori sui pioli di 1,80 e 1,72 m. `npm run test:scale` ha verificato 348 percorsi, `npm run test:vie` 21 luoghi e 399 punti di comparsa.
5. `npm run test:presagi` ha ricevuto i primi passi alle 03:00 davanti al Valeri con torcia accesa, poi ha provato gli altri eventi. Il controllo visivo ha confrontato la stessa parete della galleria al buio e con fascio diretto. La luminosità media su una porzione di 501 × 406 pixel è passata da 75 a 99 su 255.
6. `npm run test:tempesta` ha verificato in otto viste la rianimazione, la raccolta contesa, la sincronizzazione del frigo, la porta e la botola. Spari e ricarica simultanei, otto torce, ondata 20, 100 infetti, il Doppio e tre copie, visibilità 25 metri, undici lampade spente e 35 recinzioni cedute. Nessun errore di rete o perdita del contesto grafico.
7. Su 15,5 s con una vista 1920 × 1080 a qualità alta e sette client di protocollo, 59,9 FPS, P95 16,7 ms, server 29,9 Hz. Le condizioni sono risultate simultanee in 929 controlli su 929, con picchi di 42 canali, 13 binaurali e voce di prova. Con otto viste sullo stesso Mac, 18,8–21,0 FPS per vista, P95 66,7–99,9 ms. I file `dist/tempesta-*/risultati.json` contengono i tempi per singolo client. Le viste non hanno tutte la stessa risoluzione. La prova con otto viste misura anche la contesa sulla stessa GPU.

Superati 370 test Node, la prova del server di produzione e quella dell’HTML autonomo. La scena F9 ha registrato 60,0 FPS, P95 18,4 ms su 600 intervalli. Restano da provare otto postazioni fisiche su reti diverse, Safari, dispositivi mobili, controller con vibrazione e ascolto in cuffia con persone diverse.
