# Call of Stefanino

FPS originale per browser ambientato a Luco di Mugello. Gioca da telefono, tablet o computer con WebGL 2. Le stanze accolgono fino a otto persone.

[Gioca ora](https://callofstefanino.online/) · [Scarica il gioco in solitaria](https://callofstefanino.online/download) · [Cooperativa](COOPERATIVA.md) · [Verifiche e limiti](VERIFICHE-19.md)

## Luco 19 · Fino all’alba

**Versione 0.14.0 · protocollo 28.** Se una vecchia scheda chiede di aggiornare, ricarica prima di entrare in stanza.

1. Apri il sito e scegli **Gioca subito**. Il gioco prepara la mappa e scarica gli altri dettagli in seguito. Con **Scarica gioco completo** precarichi i contenuti del profilo scelto. L’aggiunta alla schermata Home è facoltativa.
2. Per giocare con gli amici vai su **Cooperativa → Crea stanza → Condividi** e scegli WhatsApp. Puoi anche copiare l’invito. I compagni aprono il link, entrano e selezionano **Pronto**. Chi ha creato la stanza preme **Avvia partita**.
3. Per una partita singola scegli **Fino all’alba**. **Gioca** apre invece l’esplorazione libera. **A digiuno** è la sfida con quattro colpi nella nebbia.

### Una notte al Valeri

Parti al tramonto con l’Uvetta e una pagnotta. Muoviti per raccogliere i cristalli, apri i contenitori e ascolta le voci nelle vicinanze. A ogni livello scegli una carta fra cinque. Le carte rimandate restano in coda. La scelta completa ferma il tempo in solitaria. In squadra il tempo continua a scorrere. Puoi usare anche la selezione rapida.

Al quarto e al decimo minuto arrivano i miniboss. Al minuto 15 un Boscaiolo zombificato sbarra la strada alla corriera. Sconfiggilo e scegli **Estrazione**, **Infinita** o **Inferno**. Per estrarre raggiungi davvero la corriera. Con **Riprova** riparti senza ricaricare la mappa.

**I Boscaioli** conserva la collezione su questo browser. Cerca 21 alleati, ciascuno con abilità, condizioni d’ingaggio e durata proprie. Il limite iniziale è due in solitaria e quattro per squadra. La sfida è farli durare fino alla prossima emergenza. Il saluto arriva dieci secondi prima che se ne vadano.

### Comandi su telefono

- Tieni il telefono in orizzontale. Muoviti a sinistra, trascina la visuale a destra. Spingi a fondo lo stick per correre. Vicino a una persona, una porta o un oggetto appare l’azione disponibile.
- Scegli tra **Classic FPS**, **Assisted** e **Roguelike Auto**. Puoi sempre intervenire manualmente. Le armi mitologiche e il lancio delle granate richiedono un comando esplicito.
- Adatta lo schema a due, tre o quattro dita, inverti il lato di gioco o regola i tasti nell’editor. Puoi collegare un controller. Il giroscopio richiede hardware e permessi compatibili.
- Il profilo grafico adatta il disegno alla velocità del dispositivo. Il numero di infetti, le collisioni e le ricompense sono gli stessi per tutta la stanza.

### Per chi sviluppa

Con Node 24 e Chrome esegui `npm ci`, `npm test` e `npm run dev`. Apri [Luco in locale](http://127.0.0.1:8798/). `npm run build` genera il sito e l’HTML autonomo. Per il catalogo offline di personaggi, carte, sinergie, oggetti e incarichi esegui `npm run guida -- dist/taccuino`. [Prove ripetibili](test/misure/README.md) · [Sviluppo e struttura](#sviluppo).

---

Le sezioni successive conservano la storia delle versioni e i riferimenti agli strumenti. I rapporti numerati descrivono la versione in cui sono state fatte le misure.

## Luco 18 · Officina DISPENSA™

La versione **0.13.0** usa il protocollo 27. Apri il [gioco](https://callofstefanino.online/), aspetta il menu principale, premi **F9** e seleziona **Studio DISPENSA™ 3D**. Su alcune tastiere Mac usa **Fn + F9**.

- Scegli uno degli 84 articoli dal numero 02 al numero 85. Per vedere la rete e la targhetta della mortadella parti dal 75. Prova il 20 per il consumo dell’uvetta e il 31 per la bottiglia e la lente.
- Usa il mouse per ruotare e spostare la camera. Ingrandisci con la rotella. Puoi esaminare la stampa, isolare i componenti, confrontare i profili e riprodurre i gesti a un quarto della velocità.
- Le modifiche alle geometrie, alle mani e alle ottiche conservano gli ID delle ricette e le regole di gioco della versione 17. [Costruzione e controlli](VERIFICHE-18.md).

## Luco 17 · Le botteghe e gli incontri

L’HTML scaricabile funziona in solitaria. Per le stanze usa la versione online o esegui `npm ci` e `npm run dev` con Node.js 24. Apri [il gioco in locale](http://127.0.0.1:8798/). Client e server devono usare lo stesso protocollo.

- **Gioca** apre l’esplorazione. Con **M → Botteghe** puoi raggiungere **Carte di Luco**. Entra con **W**, avvicinati al cofanetto a sinistra del torchio e premi **F**. La dote di 120 fiorini si ritira una volta per profilo.
- Scegli **Il Cambio** sulla mappa. Premi **F** alla cassa accanto alla bici. Puoi scegliere e confermare una ricetta. Le ricette già trovate restano gratuite. Ogni nuovo cimelio vale 30 fiorini. Guadagni un altro fiorino ogni 50 Stefanini ottenuti.
- In **Armeria** seleziona un’arma per la prossima esplorazione. Gli acquisti sono locali allo stesso profilo del browser e allo stesso sito o file. Il giocatore conserva lo zaino attuale e la dotazione notturna. **G** al menu apre la guida con i comandi personalizzati.
- Il Pistacchio è uscito dal catalogo. Le 84 armi rimaste conservano numerazione, materiali e animazioni. [Banco e catalogo Blender](scripts/officina/README.md) · [Incontri, salvataggi e verifiche](VERIFICHE-17.md) · [Cinque contrade](VERIFICHE-16.md)

## Luco 13 · DISPENSA e grafica

- Scegli fra 84 articoli nell’arsenale. Le schede riportano ingredienti, attacchi ed effetti. Pecorino rotolante, schiacciatina e pizzetta restano disponibili insieme alle 20 invenzioni della Compagnia. Le istruzioni per rigenerare il catalogo interattivo e i modelli sono nell’[officina](scripts/officina/README.md).
- In **Impostazioni → Video**, scegli PC DEL COMUNE, Basso, Medio, Alto, CERN DI GINEVRA o Personalizzato. La **Prova automatica** del menu iniziale percorre il Valeri con 50 infetti animati e i tetti nel temporale. Mostra gli FPS medi e il 95° percentile del tempo di fotogramma. Per adottare il suggerimento premi **Applica il consiglio**.
- Imposta il limite a 30, 60, 90, 120 FPS o Illimitati. Con la risoluzione dinamica puoi scegliere se ridurre prima la scala di rendering, gli effetti o la distanza con la vegetazione. Il limite effettivo dipende anche dallo schermo e dal browser. L’interfaccia conserva la risoluzione della pagina.
- **F10** apre e chiude la diagnostica. In partita usa **Pag Su** e **Pag Giù** per scorrere fra la vista normale e sette viste di analisi. **Maiusc + F10** avanza di una vista. Su alcune tastiere occorre anche **Fn**. I dati CPU e GPU si riferiscono al tempo di lavoro del client. **n.d.** indica una misura che il browser non espone.
- Con Node 24 e Chrome puoi ripetere il collaudo del menu e delle viste con `npm run test:video`.
- `npm run test:festa` ricrea l’assalto avanzato in cooperativa con due browser e sei partecipanti WebSocket. Per provare otto browser separati sullo stesso computer usa `npm run test:festa -- 8`. È un test pesante. Usa il server di sviluppo locale, mette il caposquadra ai piedi della scala davanti al Valeri e ripete salita, mira attraverso il Vinsanto, temporale e lancio di un compagno. Salva immagini e dati in `dist/festa-*/`.
- `npm run test:campi` controlla il ritaglio delle geometrie visibili nelle viste di gioco e nelle ombre. Per misurare FPS, memoria e rete usa `npm run benchmark` o `npm run benchmark -- --durata` per aggiungere mezz’ora di cooperativa. [Istruzioni e definizioni delle misure](test/misure/README.md).

## Luco 14 · Sopravvivenza e combattimento

Lo zaino ha due posti per le armi e due per i lanciabili. La notte inizi con Mitragliatrice a Uvetta e una Pagnotta. Premi **F** per aprire una confezione e poi per prendere il contenuto. Con lo zaino pieno, l'arma in mano resta sul posto con il proprio caricatore, la scorta e il grado. Un compagno può raccoglierla.

Cammina sui pacchi contrassegnati dalla croce per fare scorta di prodotti compatibili. Scegli **F** al frigorifero, sulle cassette o al ripiano della rimessa. Per fare il pieno compra la Spesa della settimana al Valeri. **B** mostra famiglie, quantità e posti liberi. Vedi le [prove e i limiti di ciascun aggiornamento](VERIFICHE-14.md).

## Luco 13 · Avvio e archivio locale

Il panorama di avvio è un’inquadratura del paese renderizzato dal gioco. La schermata segue le undici operazioni reali. Riporta i MB mancanti, il traffico, la stima del tempo per ricevere i dati e le persone nelle stanze del server selezionato.

- Ogni blocco della mappa ha un indirizzo derivato da SHA-256. Al riavvio la pagina viene convalidata e i dati locali vengono verificati prima dell’uso. Se un blocco è mancante o danneggiato, il server del gioco permette di richiedere solo quel blocco.
- Cache Storage, con IndexedDB come alternativa, conserva i dati compressi. Se non c’è spazio, la partita può proseguire in memoria. Un Worker prepara il GLB e la navigazione. Tutti i settori sono già disponibili quando si apre il menu. Il motore gestisce separatamente le geometrie in vista e le risorse GPU.
- Per giocare senza rete scarica la [pagina autonoma](https://callofstefanino.online/download). La copia su disco comprende i dati e il decoder. Il multiplayer richiede il sito e il server.
- Il processo di build controlla che i flussi Meshopt restituiscano esattamente i dati del modello originale. Il server offre Brotli o gzip per la pagina e blocchi compressi immutabili per le risorse. Il server statico generico usa i file sorgente.
- [Metodologia e risultati delle verifiche](VERIFICHE-13.md)

## Luco 12 · Cooperativa online per 1–8 persone

[Come giocare, rientrare e configurare il server](COOPERATIVA.md) · [Prove locali, Internet e costi](VERIFICHE-12.md)

Nel [gioco online](https://callofstefanino.online/) scegli **Cooperativa**, crea una stanza e condividi il link oppure i sei caratteri. Chi riceve il messaggio può anche incollarlo nel campo della stanza e premere **Cerca**. Ognuno conferma **Pronto**. Il caposquadra avvia quando tutti hanno caricato Luco. In una partita già avviata puoi entrare dal link e scegliere una delle tre dotazioni di rinforzo se la squadra è avanzata.

- **U** vota per saltare la presentazione. Serve la maggioranza dei giocatori connessi e pronti.
- **T** apre o rinvia la scelta delle carte individuali. L’esperienza è comune. La simulazione continua anche con i menu aperti.
- **F** chiama aiuto da terra. Tienilo premuto per tre secondi accanto a un compagno abbattuto. **X** lo carica in spalla o lo posa a terra.
- Dopo 30 secondi a terra, **←** e **→** cambiano il compagno da osservare. Si rientra dopo altri 45 secondi se un compagno è ancora in piedi. La penalità iniziale è il 20% del saldo.
- **TAB** mostra la squadra e permette di trasferire crediti, offrire oggetti, votare, regolare la voce e gestire la stanza. **B** apre il diario.
- Il **tasto centrale** segnala un punto. Tienilo premuto per scegliere un messaggio. **Invio** apre la chat della stanza. **J** apre i gesti, **Q** cambia pagina e **F** cambia il compagno. **Y** accetta un invito o uno scambio, **N** lo rifiuta.
- Per il selfie di gruppo in partita, scegli il gesto con **J**. I compagni vicini accettano con **Y**. Da **TAB → Salva selfie** ognuno può scaricare l’ultimo scatto come JPEG. La foto rimane nel browser fino all’uscita dalla stanza o al prossimo scatto.
- Il microfono è spento all’ingresso. In lobby usa **Voce** oppure in partita **TAB → Audio → Attiva microfono**. Tieni premuto **K** per parlare oppure scegli il rilevamento vocale. L’ascolto di squadra è predefinito e può essere disattivato o limitato alla prossimità. Il server inoltra audio mono tramite WSS ai soli ascoltatori della stanza senza salvarlo. La disconnessione arresta il microfono.
- In caso di perdita della connessione il posto è riservato per 120 secondi. Se tutti perdono la connessione, la simulazione si ferma e la stanza resta recuperabile per 240 secondi. Riapri dallo stesso profilo del browser con **Rientra in partita**. Uscire dalla stanza rinuncia al posto per quella partita.
- Le stanze sono in memoria su un processo Node. Al riavvio del server o dopo un nuovo deploy occorre ricrearle. La versione scaricabile conserva le modalità individuali.

Per provare in locale, esegui `npm ci`, `npm run build` e `npm start`. Apri l'indirizzo locale indicato dal server in due profili browser indipendenti. Per le prove di sviluppo esegui `npm run laboratorio` e apri [la versione locale](http://127.0.0.1:8798/). In lobby o in partita **F9** mostra prestazioni, latenza e comandi di collaudo. Il pannello e i suoi comandi sono esclusi dalla versione pubblica. Il laboratorio non offre il download offline. Il processo serve sia la mappa sia le connessioni WebSocket su `/partita`. Per la verifica usa `npm test` per le regole, `npm run test:browser` per l’HTML offline e `npm run test:online` per due contesti Chrome e altri sei client WebSocket locali. La prova rapida dura circa un minuto, escluso il caricamento. `npm run test:durata` ripete lo scenario per 30 minuti e 20 secondi. Imposta `CHROME_BIN` per un percorso diverso. Entrambe le prove cooperative usano microfoni virtuali, porte locali temporanee e scrivono immagini e campioni in `dist/partita-*/`. Per il confronto di carico a 1, 4, 8 e 16 client usa `npm run test:capacita`. Gli ultimi 16 sono suddivisi in due partite indipendenti.

## Luco 11 · checkpoint 0.4.0-alpha.1

**F8** apre lo studio dal menu o durante una partita. Scegli il personaggio e il movimento, confronta due clip, verifica ossa e contatti oppure scarica l’inventario. Con le frecce passi da un fotogramma al successivo. Trascina per ruotare e usa la rotella per lo zoom.

Nel gioco il corpo del personaggio segue la divisa e i movimenti della visuale. Prova le scalette, l’apertura di un tombino tenendo premuto F e le ispezioni con I. Le azioni della Dispensa, gli infetti e i boss usano nuovi gesti, contatti e reazioni. La mappa e i salvataggi restano compatibili. Per le fonti della banca di movimento vedi i [crediti](assets/crediti.txt) e le [tracce di conversione](assets/moto/tracce.json).

Il checkpoint è intermedio. Le successive revisioni riguardano interazioni, abitanti, negozi, traffico, paesaggio, potenziamenti e misure di prestazione.

## Mugello Warfare · 0.3

[Novità, bilanciamento e limiti della versione](MUGELLO-WARFARE.md) · [Prestazioni misurate e verifiche](VERIFICHE-10.md)

**Entra a Luco** per esplorare la mappa di giorno. Con **Fino all’alba** inizia una partita di sopravvivenza dal Valeri. Parti con la Mitragliatrice a uvetta e una Pagnotta. Raccogli i cristalli lasciati dagli infetti e scegli una carta tra cinque. Le casse, i tetti e le cantine contengono gli altri oggetti della Dispensa. I miniboss entrano ai minuti 4 e 10.

## Prima partita

Da **Personaggio** personalizza l’operatore, trascina il personaggio per ruotarlo e usa la rotella per avvicinare il volto. Premi **Entra a Luco**. Avvicinati alla porta centrale del bar e premi **F** per entrare. La mappa **M** collega Valeri, Bar Jimmy e bersagli. Il menu **Esc** permette di modificare il profilo senza perdere la sessione. Premi di nuovo **Esc** per tornare alla partita. Se il browser rifiuta una cattura troppo vicina allo sblocco nativo, il gioco attende brevemente e riprova una sola volta. Un altro **Esc** annulla la ripresa. Se il browser richiede un nuovo gesto per bloccare il puntatore, la simulazione resta ferma fino a un clic o a un comando di movimento. Il clic di recupero viene riservato alla cattura del mouse. Le frecce permettono di ruotare la visuale anche se il browser impedisce la cattura.

| Comandi iniziali | Funzione |
|---|---|
| WASD e mouse | Movimento e visuale |
| Maiusc sinistro | Sprint in avanti |
| Spazio | Salto o scavalcamento se il passaggio è libero |
| C, Ctrl sinistro | Accovacciato, prono |
| Mouse sinistro, destro | Tiro, mira |
| R, 1, 2 | Ricarica, arma principale, arma secondaria |
| B, E | Zaino e diario, scatto con il potere Dash |
| Maiusc + W, poi C | Scivolata |
| F, poi W o S | Afferra la scala, sali o scendi. Maiusc accelera la discesa |
| 1–5 o clic sulle carte, R | Scegli un potere o cambia la mano spendendo Stefanini |
| F, M, Esc | Interazione o raccolta, mappa, pausa |
| Q o rotella, I | Alterna armi, ispeziona il modello. In mira con ottica variabile la rotella regola lo zoom |
| X | Posa l'arma se ne hai un'altra da equipaggiare. Vicino a un ferito ha precedenza il trasporto |
| G, H | Lancia il prodotto selezionato, alterna i lanciabili |
| V, L | Attacco ravvicinato, torcia |
| F4 | Mostra gli ingombri vicino al giocatore |
| F6 | Nascondi o mostra l’interfaccia |
| F7 | Telecamera libera, inseguimento, ritorno alla prima persona |
| F8, Maiusc + F8, F9 | Studio animazioni, rilievo geografico, prove di sopravvivenza |
| F10, Pag Su / Pag Giù | Diagnostica e selezione della vista tecnica |

**Opera e Opera GX**. Se il clic sinistro con il destro premuto torna alla pagina precedente, disattiva [Enable rocker gestures](https://help.opera.com/en/latest/shortcuts/#go-backward-and-forward-through-a-tabs-history-with-rocker-gestures) nelle impostazioni di Opera. In alternativa attiva **Mira con un clic** nelle opzioni del gioco e rilascia il destro prima del tiro. Con la combinazione predefinita, solo mentre tieni premuto il destro in partita, il gioco chiede al browser di confermare l’uscita. Il browser decide se mostrare la conferma, anche in caso di chiusura o ricarica della scheda.

Quando il blocco del puntatore non è disponibile, le frecce consentono una rotazione continua. In Impostazioni si possono rimappare tasti e pulsanti, attivare la mira a interruttore, regolare visuale, suoni, oscillazione e qualità video. Le preferenze e l’operatore si salvano in locale per origine. L’HTML offline non richiede un server. Il browser deve supportare WebGL 2 e DecompressionStream.

Sul server di gioco il modello di Luco pesa 30,8 MB. Il primo accesso mostra la percentuale ricevuta. Il browser scarica i 30 blocchi in gruppi di massimo quattro, riutilizza i blocchi già in cache e ritenta i singoli trasferimenti interrotti. È possibile personalizzare il personaggio durante il caricamento. L’HTML offline contiene già tutta la scena.

## Luco · checkpoint 09

Le modifiche riguardano 428 volumi e le loro pertinenze in 213 settori, conteggiati in base al settore di ciascun edificio. La revisione comprende 156 prospetti, 366 soglie su 284 volumi, 27 ingressi stimati dai punti di accesso regionali e 69 correzioni della pendenza dei tetti. A Luco Campagna le schede comunali A_0271 e A_0272 hanno guidato la ricostruzione della scala, del resede con ringhiera e delle tende.

Sono stati eliminati 34 tratti di recinzione stimati, aperti cinque varchi e aggiornati i relativi ostacoli nella mappa di movimento. La suite di test controlla i cinque passaggi, il marciapiede davanti al villino e la continuità del terreno.

Le fonti fotografiche comunali, l’ortofoto e i dati regionali integrano i riscontri stradali precedenti. Le quote e le finiture restano in parte stimate. La verifica casa per casa su Street View è ancora parziale. I livelli di verifica in Maiusc + F8 sono invariati. I riferimenti sono nei [crediti](assets/crediti.txt).

## Officina e territorio · revisione 08

I 15 modelli dell’Officina sono originali e realizzati in Blender. Le finiture simulano metallo brunito, tessuto, legno e polimero con ombre precalcolate. Il gioco carica un archivio di 276 KiB con forme condivise e ricostruisce soltanto i modelli necessari. I nomi, le meccaniche e gli identificativi dei salvataggi rimangono compatibili. Per generare i file di scena vedi [Officina](scripts/officina/README.md).

Il paese comprende 988 volumi, di cui 19 aggiunti in questa revisione. Sono stati rivisti il colore di 325 coperture, sei tratti stradali, quattro ponti, i due passaggi di piazza Bati e San Pietro e la loggia sul sagrato. Fra i nuovi dettagli figurano 10 fermate, 630 alberi, 717 m di siepi e i raccordi dei parcheggi. A est di San Pietro il prato sportivo di circa 2.953 m² ha un padiglione con fronte rosso e 158 m di rete bassa. La scheda comunale S5 e gli assi del DBT regionale ne hanno guidato la ricostruzione. Il controllo dei 988 profili ha portato a raccordi del terreno presso 14 edifici e all’estensione di sette basamenti. La casa 104174 di via Traversi usa il modello dedicato, alleggerito in Blender, con ombre di contatto precalcolate. Il centroide del fabbricato è in T17. L’origine locale sullo stesso edificio è in U18.

I percorsi e le quote sono destinati alla simulazione. Le collocazioni puntuali sul bordo strada, i dettagli delle facciate e le altezze rimangono in parte stimati.

## Personaggio e modalità

Il menu inquadra il Valeri in tempo reale. Passa su **Fino all’alba** per vedere il paese cambiare, anche usando il tasto Tab. Il pulsante in alto a destra abilita la musica del menu. Il browser richiede un primo gesto per l’audio. Nel guardaroba trovi nove divise con colori, accessori e corpetti configurabili. Ogni divisa ricorda le sue ultime scelte.

**Entra a Luco** conserva l'esplorazione diurna, l'interno ricostruito del bar, i bersagli e la mappa con gli spostamenti rapidi. L'arsenale raccoglie quindici dispositivi originali divisi in cinque famiglie (Impulso, Compatte, Flusso, Prisma, Eco). Seleziona una famiglia o **Disponibili** per filtrare la collezione. Trascina l’anteprima 3D o usa le frecce per ruotarla. Gli sblocchi, la scelta attiva e i record delle versioni precedenti restano validi. Due sono già disponibili e tredici si trovano nei depositi luminosi. Nella scheda di ciascun oggetto c'è un indizio. Scoperte e record si salvano nel browser su questa origine, separatamente dall'operatore. Il file offline e il sito hanno archivi diversi.

**A digiuno** parte davanti al Valeri con trenta metri di visibilità, quattro cantucci, una pagnotta e uno slot libero. Con L accendi la torcia. I tetti e la mira aiutano a distinguere i profili nella nebbia. Cerca una cassa prima di scendere nelle fogne.

**Fino all’alba** apre con una sequenza nel paese, saltabile con Invio, Spazio o Esc. Si parte nello stesso punto al Valeri e si prosegue a piedi all'aperto. I capi seguono il tempo della partita. I cedimenti modificano tetti e cornicioni selezionati sulla stessa mappa. Riflessi e luce volumetrica sono simulati a basso costo. I rottami piccoli sono decorativi. Nelle strettoie gli NPC possono fare coda.

**F9** apre i controlli di verifica. Le prove in locale consentono di anticipare un evento, esaminare un oggetto, cambiare il meteo e ripetere una scena di carico. Per le regole consulta [Tempo](src/alba/Tempo.js) e [bilanciamento](src/sistemi/bilanciamento.js).

In via Raffaello Farnocchia la strettoia segue due tratti cartografici e la segnalazione sul posto. Rimossi scala, pianerottolo e giardino visibile. Il confine e le collisioni seguono la sezione di circa 2,8 m. Altezza e finiture della delimitazione sono stimate.

## Funzioni della versione 0.1

- Due dispositivi sportivi di fantasia, mani scheletriche animate, celle espulse, particelle e impatti per materiale.
- Collisioni su griglia da 50 cm integrate da ostacoli locali e verifiche sul percorso di scavalcamento. Intersezioni dei colpi sulle superfici principali del modello. Foglie e decorazioni minute sono semplificate.
- Modello HD del territorio con istanze, dettagli regolati per distanza, ombre del sole, riflessi procedurali, illuminazione serale e suoni sintetizzati in Web Audio. Occlusione, bloom e sfocatura richiedono il profilo Bilanciata o Alta su hardware compatibile. Il profilo Alta aggiunge diffusione della luce a schermo.
- L’interno giocabile del Valeri, gli arredi mobili e l’area dei bersagli sono interpretazioni originali per il gioco. L’ingresso avviene con una breve dissolvenza. Il resto del paese è rappresentato dall’esterno. Le facciate combinano riferimenti visivi, cartografia e stime.
- Versione per singolo giocatore, senza combattimento obbligatorio. Nessun dato del personaggio è inviato al server.

## Verifica geografica

Parti dal Valeri e premi **Maiusc + F8**, oppure apri la verifica dal menu di pausa. La simulazione si ferma. Il ritorno ripristina anche l’eventuale interno. Usa **WASD** per muoverti, **Q/E** per la quota, trascina per guardarti intorno e usa la rotella per lo zoom. **V** alterna volo e vista ortografica. **G** mostra la griglia, **F** il reticolo dei triangoli, **C** le collisioni e **M** misura fra due punti. Con **H** riduci i comandi. Puoi cercare un settore come V15, un ID o le coordinate WGS84 di un punto, ad esempio **44.000130, 11.396039**. Per queste coordinate il gioco centra il punto in vista aerea e mostra il settore U18 e la quota del suolo simulato. Puoi salvare viste in questo browser ed esportare immagini.

Ogni unità è un metro. L’area di 3,60 km² è divisa in 1.440 settori da 50 × 50 m. L’origine locale in EPSG 3003 è E 1.692.132,60553 m, N 4.874.694,63562 m, quota 304 m. X cresce verso est, Z verso sud e Y verso l’alto. Il registro distingue il riscontro visivo mirato su un fronte dal controllo parziale e dalle zone ancora da verificare. Un riscontro mirato riguarda solo il soggetto visibile dalla postazione.

Le classi indicano l’affidabilità dell’elemento selezionato. A riguarda la geometria metrica della sagoma, B la presenza confermata da più viste, C una stima parziale e D una ricostruzione provvisoria. La vernice, l’usura e gli interni sono interpretazioni grafiche. Le misure non hanno valore catastale.

Le correzioni di 178 coperture, i pluviali, le delimitazioni e i dettagli vengono applicati al caricamento. Le superfici e le piante aggiunte in 488 celle sono organizzate in 68 gruppi precaricati, presenti anche nell’HTML autonomo. Solo le celle nell’area visibile vengono istanziate in scena. In F8 ogni settore mostra anche le modifiche locali di suolo, tetti, volumi e vegetazione. Il riscontro visivo mirato riguarda singoli soggetti in 13 settori. Altre 683 celle sono parziali e 744 restano da verificare visivamente. Il controllo cartografico e di continuità del suolo si estende a tutte le celle.

## Sviluppo

Usare Node.js 24 e npm. Dalla cartella del repository eseguire i comandi seguenti.

```sh
npm ci
npm test
npm run dev
```

Aprire http://127.0.0.1:8798. Il comando `npm run build` genera la pagina web `index.html` e la versione autonoma `dist/Call_of_Stefanino.html`. Su Heroku il Procfile avvia il server Node e la compilazione avviene con lo script heroku-postbuild. Il file compresso `assets/luco.bin` include GLB, griglia di navigazione e mappa. Può essere sostituito usando `node scripts/pack.mjs CARTELLA` con Luco_HD.glb, nav.bin e mappa.png nello stesso formato e sistema di riferimento della scena originale.

| Moduli | Responsabilità |
|---|---|
| main, menu, avatar | Sessione, input, profilo e interfaccia |
| player, viewmodel | Movimento, tiro, transizioni e animazione in prima persona |
| world, cells, res6, luce6 | Caricamento, partizione, materiali, postproduzione e luci |
| geodebug, territorio | Viste di verifica, filtri, misure, caricamento dei settori e visibilità |
| edifici, muri, patina, botteghe, valeri | Correzioni ambientali in scala metrica |
| level, effetti, audio | Oggetti interattivi, ambiente, bersagli, effetti e audio |
| alba, boscaioli | Orologio, incarichi, compagni, tesori e uscita |
| tocco, avvio, video | Input, interfaccia adattiva, cache, materiali e qualità |
| modalita, incubo, infettiNav, infettiRig | Regia, modalità, pressione, boss, percorso e animazioni |
| sistemi/Sessione, sistemi/Interfaccia | Coordinamento della partita, zaino, diario, carte, negozi e HUD |
| sistemi/PlayerTraversalSystem, sistemi/PercorsiOrda | Collegamenti tra strade, tetti e rete sotterranea |
| sistemi/TrafficManager, sistemi/EnvironmentalEventManager | Simulazione dei mezzi, dei sorvoli e degli eventi del paese |
| sistemi/CombatSystem, sistemi/AnimationController | Comportamento della Dispensa, proiettili, impatti e gesti |
| puntatore | Blocco del mouse, pausa nativa, conferma della cattura e recupero dopo Esc |
| catalogo, arsenale, officina | Inventario, salvataggio, depositi e anteprima 3D |
| atmosfera, meteoCielo, meteoMateriali, meteoRovine, suono | Ciclo di luce, danni, meteo e audio dinamico |
| vicolo, androni, fermate, case8, paesaggio | Strettoie, portici, arredi, prospetti, vegetazione e suoli |

## Verifiche

La suite Node verifica il controller a 30, 60 e 120 Hz, il modello glTF, la carta e le collisioni, la gestione dei download, la persistenza, le geometrie dei 15 oggetti dell’Officina e dei 20 della Dispensa, le nove divise, i timbri sintetici, il meteo e la rotazione dei boss. Un test in arena simulata esaurisce le ondate 1, 5, 10, 15, 20 e 30 fino alla tregua e al passaggio successivo. La simulazione sulla griglia del borgo controlla gli ingorghi e il numero di NPC ad alto dettaglio. Le prestazioni effettive dipendono dalla macchina e dalla zona del paese.

### Prova in Chrome

Dopo `npm run build`, usa `npm run test:browser` per avviare il file autonomo in un profilo temporaneo. Per controllare la versione pubblicata usa `npm run test:browser -- https://callofstefanino.online/`. Imposta `CHROME_BIN` con il percorso di Chrome o Chromium se l’eseguibile si trova altrove. L’uso di WebGL richiede un ambiente grafico compatibile.

La prova attraversa i menu di gioco, apre la carta del sottosuolo e lo zaino, seleziona il Lanciamortadelle da F9 e misura dieci secondi con 200 avversari. Al termine controlla la prima scelta di carte da tastiera. Il test riporta gli FPS e il 95° percentile degli intervalli tra fotogrammi, senza imporre una soglia legata alla macchina. Il profilo temporaneo viene eliminato al termine.

## Crediti

Vedi [fonti e attribuzioni del modello](assets/crediti.txt) e le licenze [Three.js](THREE-LICENSE.txt) e [fflate](FFLATE-LICENSE.txt). Dati derivati © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), inclusi in [assets/dati](assets/dati). Font Barlow, Barlow Condensed e IBM Plex Mono sotto licenza OFL inclusa nell’HTML. Il codice e i modelli del gioco sono originali. Le fotografie di Maps, Earth e Street View non sono incorporate.
