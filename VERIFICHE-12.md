# Cooperativa online · verifiche di Luco 12

17 dicembre 2026 · [Apri il gioco](https://callofstefanino.online/) · [Guida alla cooperativa e alla distribuzione](COOPERATIVA.md)

## Cosa è stato provato

Le prove usano un Mac con Apple M3 Pro, 18 GiB di memoria e Node 24.16.0. I browser sono eseguiti in contesti separati con comandi automatizzati. Le sessioni indicate come pubbliche hanno attraversato Internet fino ad Heroku EU. Tutti i client sono partiti dallo stesso computer. I test non includono una squadra fisicamente distribuita tra Bangkok e Luco. Le misure riguardano questa macchina, questa rete e le versioni indicate.

| Prova | Ambiente | Risultato osservato |
|---|---|---|
| Prima interazione tra due giocatori | Due Chrome locali | Entrambi vedono i due corpi e il movimento con lo stesso seed. Sullo stesso infetto n. 3 i due registri riportano i colpi da 29 e 16, una sola eliminazione e i relativi premi. |
| Sala privata, avvio e selfie | Otto contesti Chrome locali, 12F | Otto posti e otto personaggi al Valeri. Sette accettazioni, stesso gruppo per tutti, JPEG salvato. Con 200 infetti lo stesso boss ha 4.802 PV sui client osservati al passo 478. Tutti ricevono la fine al passo 480. |
| Invito e sincronizzazione | Tre Chrome su Internet, 12D | Codice e link copiati, ingresso dal link e da codice minuscolo. Primo caricamento 19,148 s. Creazione 1,399 s, ingresso dal link già aperto 0,395 s, ricerca più ingresso 1,940 s. Prima ondata comune da 18, differenza di 45 ms nell’attivazione dell’interfaccia. Chat, voce di prova, TAB, uscita, F9 di rete assente. |
| Browser diversi | Chrome 159, WebKit 27.2 e Firefox 162 locali, 12F | Identica posizione dopo il movimento al passo 192. Al passo 246 tutti mostrano 100 infetti, lo stesso boss da 2.095 PV e il radar attivo. WebKit è il motore di prova, non l’applicazione Safari. |
| Concorrenza sul mondo | Due Chrome locali | La cassa 450 cambia stato su entrambi. L’oggetto 20 va a un solo partecipante. Porta e tombino aperti da uno risultano aperti per l’altro. Verificata anche la discesa. |
| Danni ed effetti | Fino a tre Chrome locali | Traiettorie e zone condivise. L’arrivo di un terzo partecipante conserva lo stesso meteo, fulmine e rifornimento aereo. |
| Negozio e carte | Due Chrome locali | Un addebito per l’Ape, 60 s di radar per tutti. Due mani da cinque carte distinte. Scelte diverse in contemporanea e seconda scelta rimasta in coda. |
| Scambi e comunicazione | Due e tre Chrome locali | 50 Stefanini trasferiti, oggetto accettato una volta, ping e chat condivisi. Gesti singoli e di coppia. Microfono virtuale con consenso, trasmissione, ricezione, disattivazione, silenziamento e volume. |
| Soccorso | Tre Chrome locali | Un tentativo interrotto, trasporto, rilascio e rianimazione. Recupero a 42 PV con circa due secondi di protezione, +90 Stefanini al soccorritore. Alla seconda caduta, spettatore dopo 30 s, cambio di compagno e rientro all’ondata 7 con 4.000 su 5.000 Stefanini. |
| Ingresso avanzato e isolamento | Quattro Chrome nella partita e un quinto in un’altra sala locale | Rinforzo all’ondata 7 con Infermeria, livello 3, equipaggiamento 33 e protezione. L’altra sala rimane in attesa con una persona. |
| Pagina ricaricata, perdita della rete e recupero | Stessa prova locale | La ricarica conserva lo stato a terra. Dopo aver tolto la rete al caposquadra il comando passa al secondo. Recupero automatico a 31,177 s, con 932 passi trascorsi e stessi salute, saldo, dotazione, livello e carte. Gli errori di trasporto durante la perdita simulata sono attesi. |
| Latenza | Prova di movimento con ritardo sintetico | Rilevati 202 ms di andata e ritorno e uno scarto massimo di 0,044 m nella manovra campionata. Non è una garanzia per ogni traiettoria. |
| Boss e votazione | Due Chrome locali | Ondata 10 con lo stesso avversario da 1.528 PV, maggioranza per le votazioni e preavviso condiviso 832 ms prima dell’abilità osservata. |
| Classifica e rivincita | Quattro Chrome locali | Stessa classifica, cambio del personaggio, stesso codice e gruppo, nuovo seed e ripartenza all’ondata 1 con saldo di partita azzerato. |

Gli identificatori di oggetti e i valori di bilanciamento riportati sono quelli dei checkpoint di Luco 12. I codici delle prove sono stati chiusi o lasciati scadere.

## Partite pubbliche da uno, quattro e otto

Sul checkpoint [12F](https://github.com/Giana100/Call-of-Stefanino/commit/98f0cb0) sono state create tre stanze successive. I client WebSocket usano il protocollo normale, inviano movimento e ricevono il mondo per 39 secondi in prima ondata. Il tempo di ingresso esclude il download. La voce è spenta. L’unità kB/s usa 1.000 byte. Il traffico riguarda i messaggi delle partite, prima di intestazioni e cifratura.

| Persone | Ingresso in s | RTT in ms | Invio server in kB/s | Ricezione server in kB/s | Uscita verso un client in kB/s | GB in uscita per ora | GB totali in 30 giorni a 1 h/giorno |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | 1,312 | 217 | 12,87 | 2,82 | 12,87 | 0,046 | 1,70 |
| 4 | 1,263–1,307 | 198–207 | 89,30 | 11,31 | 22,32 | 0,321 | 10,87 |
| 8 | 1,320–1,446 | 203–220 | 234,70 | 23,00 | 29,34 | 0,845 | 27,83 |

A otto partecipanti la frequenza misurata sulle connessioni è stata di 14,95–14,97 aggiornamenti e 29,90–29,95 passi al secondo. In una prova pubblica separata otto connessioni sono entrate in 1,243–1,799 s e hanno ricevuto lo stesso passo 34. Un campione di RTT è salito a 470 ms. Su una rete instabile la latenza può superare il ritardo simulato.

I seguenti sono singoli campioni del processo Node dai log della piattaforma durante il gioco. I valori di memoria sono residenti e la CPU è espressa come percentuale di un core. Non rappresentano massimi o medie dell’intera sessione.

| Giocatori | Infetti in quel momento | Frequenza in Hz | CPU | Memoria in MiB | Tempo P95 del passo in ms |
|---:|---:|---:|---:|---:|---:|
| 1 | 6 | 30 | 9,6% | 213 | 4,59 |
| 4 | 18 | 30,5 | 12% | 241 | 5,13 |
| 8 | 27 | 30 | 20% | 303 | 8,41 |


## Partita continuativa da 30 minuti e 20 secondi

Sul laboratorio 12F sono stati raccolti 182 campioni in 1.820,099 secondi. La stanza ha usato due contesti Chrome con WebGL a 1120 × 648 e sei client WebSocket, tutti con audio sintetico. Le latenze impostate erano 0, 200, 75, 24, 140, 176, 110 e 53 ms. Ogni terzo della partita ha avuto un boss di ondata 10, radar, temporale, particelle e un diverso obiettivo di infetti attivi. Il test tiene vivo il boss e riporta l’orda al carico richiesto.

| Obiettivo | Tempo osservato in s | FPS A | FPS B | RTT mediano B | CPU media | Uscita media in kB/s |
|---|---:|---:|---:|---:|---:|---:|
| 100 infetti | 600,87 | 59,98 | 59,94 | 202,5 ms | 12,58% | 577,85 |
| 150 infetti | 611,00 | 60,00 | 60,00 | 202 ms | 17,29% | 676,11 |
| 200 infetti | 608,23 | 60,00 | 60,00 | 204 ms | 19,86% | 692,43 |

Media complessiva di 60,00 e 59,98 FPS, 15 aggiornamenti al secondo per browser, 29,99 Hz di simulazione nelle finestre campionate. Tutte le sei disconnessioni indotte, una per client di rete, sono state recuperate. Il server ha raggiunto un massimo residente campionato di 407 MiB nella prima fase e 299 MiB al termine. Nessun salto di simulazione oltre la soglia, nessun errore di sincronizzazione o decodifica audio rilevato. I due browser hanno trasmesso 45.503 pacchetti vocali ciascuno e ne hanno ricevuti 105.397 e 105.395.

Questa prova precede le riduzioni di memoria della versione 0.5.0. Le misure seguenti riguardano il nuovo processo. La prova di durata non misura otto GPU né copre ogni combinazione di reti e microfoni.

## Capacità locale della versione 0.5.0

Nove avvii isolati, ciascuno con almeno 30 secondi utili dopo riscaldamento. I client sono connessioni WebSocket automatizzate. Non ci sono sedici rendering della mappa. Gli scenari a carico prefissato mantengono attivi boss, temporale e UAV e sostituiscono gli infetti mancanti. La voce, dove indicata, è sintetica. La CPU è la media delle finestre, la RAM è il massimo residente osservato nei campioni e il tempo P95 è la media dei percentili delle finestre. La banda in uscita somma tutte le stanze di quel processo.

| Stanze × persone | Scenario per stanza | Voce | Infetti medi per stanza | Hz server | CPU | RAM in MiB | P95 in ms | Uscita in kB/s |
|---|---|---|---:|---:|---:|---:|---:|---:|
| 1 × 1 | Prima ondata | No | 7,9 | 30 | 4,6% | 188 | 1,41 | 16,56 |
| 1 × 4 | Prima ondata | No | 17,3 | 30 | 7,7% | 192 | 2,62 | 99,10 |
| 1 × 8 | Prima ondata | No | 25,9 | 30,07 | 11,0% | 198 | 3,77 | 273,01 |
| 1 × 8 | 100 | No | 100,9 | 30 | 16,0% | 202 | 5,13 | 525,14 |
| 1 × 8 | 100 | Sì | 101,6 | 30 | 14,4% | 206 | 5,49 | 586,08 |
| 1 × 8 | 150 | Sì | 151,6 | 30 | 19,0% | 203 | 6,54 | 736,26 |
| 1 × 8 | 200 | Sì | 200,8 | 30 | 23,7% | 205 | 8,51 | 948,56 |
| 2 × 8 | 100 | No | 100,6 | 30 | 30,2% | 214 | 11,28 | 1.049,99 |
| 2 × 8 | 200 | Sì | 200,7 | 30 | 46,7% | 230 | 18,40 | 1.914,11 |

Tutte e nove le prove hanno fornito 15 aggiornamenti al secondo, senza errori segnalati né superamenti della coda di recupero. I picchi restano importanti. Nel caso più pesante il massimo dei P99 per finestra è stato di 78,21 ms, il massimo ritardo del timer 129 ms. In un’ulteriore prova di 110 s, in parte contemporanea alla suite automatica, il server ha registrato 29,8 Hz, 14,9 aggiornamenti al secondo e 8 superamenti della coda. Non è dimostrato che il piano condiviso sostenga regolarmente due partite estreme alla volta.

Prima della regolazione della memoria un processo locale sotto due carichi da 200 infetti ha raggiunto 545 MiB in 90 s. Con i limiti V8 scelti è arrivato a 310 MiB in 90 s. Dopo il riordino del terreno e la lettura a blocchi degli asset grandi è arrivato a 233 MiB nella prova di 110 s. I carichi e le durate non sono identici. Il confronto della geometria ha trovato zero differenze in quota e materiale su 4.036.472 campioni, inclusi 3.600.000 centri di celle da un metro, vertici e confini di griglia.

## Costi e limiti di capacità

Il servizio verificato occupa un processo web Basic in regione EU. Le cifre sono stime in USD al mese a tempo pieno secondo il [listino Heroku per dimensione](https://devcenter.heroku.com/articles/dyno-sizes). Non includono tasse, dominio, servizi esterni o eventuali condizioni contrattuali del titolare.

| Utilizzo | Infrastruttura | Costo stimato mensile |
|---|---|---:|
| Una partita con 1, 4 oppure 8 persone | 1 Basic già presente, 0,5 GB | 7 USD totali, nessun nuovo servizio |
| Due partite fino a 16 persone | Stesso Basic, limite configurato di 2 simulazioni | 7 USD totali se il carico lo consente |
| Due partite isolate su origini diverse | Due app con un Basic ciascuna, solo ipotesi | 14 USD |
| Un processo con maggiore margine di RAM | 1 Standard-2X da 1 GB, solo ipotesi | 50 USD |

Per stimare i GB del mese, somma i kB/s nelle direzioni considerate e moltiplica per 0,0036 e per le ore di gioco. A otto con voce e 200 infetti, 948,56 kB/s in uscita nel laboratorio equivalgono a 3,41 GB per ora, circa 102 GB in 30 ore. Due carichi massimi simultanei equivalgono a 6,89 GB in uscita per ora. Vanno aggiunti contenuti scaricati, traffico entrante e intestazioni. La [soglia indicativa Heroku](https://devcenter.heroku.com/articles/limits) è 2 TB per app al mese. Le proiezioni non sono una fattura. Non sono stati attivati servizi aggiuntivi.

L’impostazione di due simulazioni consente partite indipendenti. Se si organizzano prove pesanti sull’istanza Basic è preferibile riservarla a una sola squadra per volta. Un’interruzione o il [riavvio periodico del processo](https://devcenter.heroku.com/articles/dyno-restarts) richiedono una nuova stanza. Non esiste una copia persistente della partita su un altro nodo.

## Verifica della versione 0.5.0

Sulla versione finale sono passati tutti i 193 test automatici. Il percorso con quattro browser ha confermato anche l’accesso a due stanze distinte, il cambio di caposquadra e il ritorno dopo 30,764 secondi e 920 passi di simulazione. La prova individuale nella build scaricabile ha registrato 60,0 FPS a 1.920 × 1.080 con 108 avversari, con il 95° percentile degli intervalli a 19,5 ms.

## Ripetere le verifiche

Con Node 24, dipendenze installate tramite `npm ci` e Google Chrome disponibile, si possono ripetere le prove seguenti. Se Chrome non è nella posizione predefinita imposta `CHROME_BIN`. Le prove del multiplayer in locale aprono solo server temporanei su loopback. Le immagini e i campioni vanno nelle sottocartelle di `dist/`.

| Comando | Contenuto |
|---|---|
| `npm test` | Regole, collisioni, mappa, economia, stanze, otto connessioni reali su loopback, autorizzazioni e recupero. |
| `npm run test:produzione` | Compilazione, proxy simulato, verifica delle origini, file e impronte, laboratorio disattivato, subentro del caposquadra. |
| `npm run test:browser` | HTML individuale generato dalla compilazione, esplorazione e sopravvivenza. |
| `npm run test:scenari` | Percorso cooperativo con quattro contesti grafici indipendenti. |
| `npm run test:online` | Prova rapida con due browser e sei client WebSocket, microfoni di prova, tre carichi e rientri. |
| `npm run test:durata` | Lo stesso banco di prova per almeno 1.820 secondi. |
| `npm run test:capacita` | Matrice dei nove carichi sul server locale. `LUCO_SECONDS` modifica la durata di ciascuna misurazione. |

Il Dockerfile è stato controllato ricreando le due directory di compilazione ed esecuzione con un’installazione pulita. Gioco e download sono risultati identici byte per byte. Il test di produzione è passato anche dalla directory ridotta. Docker non era installato sulla macchina, quindi non è stato avviato un container.

