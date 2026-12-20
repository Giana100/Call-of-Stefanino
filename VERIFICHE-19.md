# Luco 19 · Fino all’alba

Versione 0.14.0, protocollo 28. [Gioca](https://callofstefanino.online/) · [Crea una stanza](COOPERATIVA.md) · [Ripeti le misure](test/misure/README.md).

## Dalla prima carta alla seconda alba

Due partite in tempo reale hanno superato mezz’ora. Un pilota di prova spostava il personaggio, cercava i bottini, attivava l’attacco automatico e sceglieva le carte. Danno, salute, esperienza e incontri seguivano le regole della partita singola. Le misure sono campioni vicini all’orario indicato. I percorsi e i semi sono diversi.

| Minuti | Livello di riferimento | Chrome sul Mac | Safari nel simulatore iPhone |
| --- | ---: | ---: | ---: |
| 00:30 | 2–3 | 4 | 4 |
| 01:00 | 4–5 | 5 | 6 |
| 03:00 | 8–12 | 11 | 11 |
| 05:00 | 15–20 | 18 | 19 |
| 10:00 | 30–40 | 37 | 37 |
| 15:00 | 45–60 | 55 | 56 |
| 30:00 | 80+ | 109 | 109 |

L’esplorazione e più tesori aperti nel primo minuto hanno anticipato una scelta. La prova a piedi con raccolta del 78% dei cristalli rientra in tutte le fasce. Il guadagno sugli infetti comuni si riduce gradualmente per chi supera la curva. Missioni, boss e scoperte continuano a rendere il premio intero.

- **Chrome**, seme 3639935000. In 30 min 30 s ha raggiunto il livello 110 con 10.443 eliminazioni, 16 tesori e nove reclutamenti. Tutte le 123 scelte risultano registrate.
- **Safari**, seme 3146938490. In 30 min 43 s ha raggiunto il livello 112 con 12.013 eliminazioni, 14 tesori e 13 reclutamenti. Restava una scelta in coda. La prova ha superato entrambi i miniboss e il Boscaiolo del minuto 15 ed è passata alla modalità infinita.
- **Prova dei salti**, seme 2325812167. Con i proventi della partita il pilota ha pagato 49 cambi di carte per 3.750 Stefanini. Al livello 19 aveva quattro salti con Aviazione rurale. Al 21 ha attivato Fonduta del Mugello e al 22 ha raggiunto cinque salti. Al minuto 10 era al livello 36 con l’Uvetta e Gorgonzola tossico al grado 7. Il seme da solo non garantisce le stesse carte.
- **Atterraggi**. Il primo stacco volontario fissa la quota di riferimento. Restano il danno per la caduta su un piano molto più basso e la forza reale dell’onda d’urto. Verificati dislivelli di 0, 1,5 e 8 metri a 30, 60 e 120 Hz. Nella prova dei salti, 159 atterraggi e zero danni da caduta.
- **Filmati**. La registrazione completa di 16 min 27 s segue un’altra partita. La ripresa al Valeri documenta l’incontro con Camilla, l’aiuto per 90 secondi e la partenza. La prova di mobilità mostra gli ultimi 2 min 28 s della partita dedicata ai salti.

## Personaggi e incontri

La cartella di riferimento conteneva 29 immagini e una scheda testuale. I formati sono stati rilevati dal contenuto, anche per i file con estensione fuorviante o assente. Mancavano modelli 3D, rig, registrazioni e animazioni pronti da importare. Gli originali rimangono fuori dal repository. Le risorse distribuite sono ricostruzioni stilizzate e battute di fantasia. Si usano soltanto i nomi. I due Simone si distinguono per ruolo.

- Blender 5.3.1 ha riaperto il file di lavoro con 21 scheletri, 63 mesh e 418 azioni. La [guida di Blender](scripts/boscaioli/README.md) spiega come rigenerare la scena. Il controllo in [verifica.py](scripts/boscaioli/verifica.py) esamina pesi, collegamenti, pose e movimento. Ogni soggetto ha tre livelli di dettaglio, compreso il cane con uno scheletro proprio. Il gioco usa le derivazioni compresse in [assets/boscaioli](assets/boscaioli/).
- 84 clip di voce sono generate con Piper. La voce è sintetica. Il gioco usa anche sottotitoli e indicatori di prossimità.
- Verificati incontro, condizioni di ingaggio, due alleati simultanei, assistenza e ostacoli, avviso a dieci secondi e uscita a tempo. Un ingresso tardivo riceve salute, durata e stato delle abilità.
- `npm run guida -- dist/taccuino` crea una guida offline e due CSV dai dati effettivi. Comprende 21 ritratti, capacità, condizioni, 80 carte tra nuove ed esistenti, 28 sinergie, cimeli, tesori e incarichi. I file multimediali locali sono collegati se presenti accanto alla guida.

## Quanto costa la notte

Apple M3 Pro a 12 core, 18 GiB, macOS ARM64, Chrome 159.0.8154.113. Per ciascuna scena 4,1 s di assestamento e 26 s di misurazione, per un totale di 10.077 disegni. La partenza usa il movimento al Valeri. La seconda scena mantiene 200 infetti al minuto 14, ruota la camera e disattiva il tiro. Il p95 è il 95° percentile degli intervalli fra disegni. Un valore basso indica maggiore regolarità.

| Profilo | Pixel renderizzati | Obiettivo | Valeri, fps / p95 in ms | 200 infetti, fps / p95 in ms |
| --- | --- | ---: | ---: | ---: |
| Alto desktop | 1440 × 810 | 60 | 59,0 / 19,8 | 60,0 / 18,9 |
| Mobile Low | 759 × 350 | 30 | 29,9 / 36,5 | 30,0 / 37,8 |
| Mobile Medium | 1266 × 585 | 45 | 45,0 / 34,7 | 45,0 / 35,1 |
| Mobile High | 1872 × 865 | 60 | 59,1 / 19,8 | 60,0 / 18,8 |

**Le misure mobili sono simulate.** Chrome emula Android a 844 × 390 punti CSS e densità 2,5× sul Mac. La GPU resta quella del computer. A 45 fps su un display a 60 Hz si alternano intervalli brevi e lunghi. Nella partita da mezz’ora con Safari nel simulatore iPhone 17e, iOS 26.5, la mediana delle frequenze medie per intervallo è stata 41,4 fps, il 10° percentile 32,9. Questa prova usa una scena variabile, le barre di Safari e la risoluzione adattiva.

Nel test separato sul file HTML autonomo a 1920 × 1080 il banco F9 ha creato 200 infetti. Il generatore in partita li ha portati a 209. In dieci secondi sono stati misurati 60,0 fps sul ciclo di animazione di Chrome, p95 di 19,3 ms. È stato poi usato il Lanciamortadelle e scelta una carta fra cinque diverse.

## Telefono e cooperativa

| Prova | Risultato e perimetro |
| --- | --- |
| Comandi | Quattro dita simultanee per movimento, rotazione, salto e fuoco. Verificati annullamento, rotazione dello schermo, pausa, cambio di scheda, caricatore, carte consecutive e scelta rapida. Controller e giroscopio simulati. |
| Spazio | 36 configurazioni fra orientamenti, mani e disposizioni. In orizzontale verificati avvisi, due alleati, incarico e barra del boss. Provato il ripristino WebGL. Altre 30 configurazioni controllano ingresso, rientro, invito, squadra al completo e rinforzi, anche a 568 × 254 e con entrambe le barre di Safari simulate. La lista degli otto nomi scorre separatamente dai comandi. |
| Aggiornamento | Avvio rapido e completo, cache, nuova versione della PWA, riapertura e uso offline. Acquisto conservato alla chiusura completa di Chrome e alla riapertura dello stesso profilo senza rete. |
| Invito | Un PC genera e copia l’URL privato. Un secondo browser in emulazione Android entra con il link, entrambi danno il pronto, appaiono al Valeri e tornano al menu. |
| Dominio pubblico | La release 49 ha superato due partite di controllo con Chrome, una con un secondo Chrome in emulazione Android e una con Safari nel simulatore iPhone. Verificati il link di stanza, la rotazione durante il caricamento, l’avvio al Valeri e il ritorno al menu. La seconda prova ha messo in evidenza la necessità di compattare gli inviti in orizzontale. |
| Chrome e Safari | Nella stanza locale Safari del simulatore apre il link, torna dalla schermata Home e recluta Leonardo via touch. Il PC vede l’alleato e la partenza al termine dei 45 s. Il laboratorio predispone posizione e protezione per isolare l’interazione. |
| Otto posti | Tre browser WebGL di cui due con input mobile, più cinque client WebSocket. Ingresso in corsa, tesoro condiviso, crescita, scelte personali, rientro dopo 45 s, riconnessione, Ilaria al minuto 15, estrazione e classifica coerente. Il laboratorio porta avanti l’orologio per la prova del boss. |
| Otto schermi | Otto client WebGL sulla stessa macchina. Temporale, boss, tetto, mira e attacco da due finestre contro 100 infetti. Il server ha tenuto 30 aggiornamenti al secondo. Le otto finestre hanno misurato fra 19,39 e 20,16 fps ciascuna, senza errori di rete, JavaScript o WebGL. |
| Carico di rete | Due browser e sei client WebSocket, voce sintetica di prova, 100, 150 e 200 infetti e sei riconnessioni. Nella prova di 120 s il server conclude a 29,9 Hz, con 811 ms di ritardo totale scartato. |

Nella prova prolungata sullo stesso Mac sono stati eseguiti anche altri test WebGL e Safari nel simulatore. Con 200 infetti un campione al minuto 20:53 è sceso a 7,3 Hz. Al minuto 21:54 si sono misurati di nuovo 30 Hz, dopo aver chiuso il simulatore. Un server in ritardo limita il recupero dei passi, per cui il tempo di simulazione può avanzare meno del tempo reale. Le frequenze tipiche non escludono questi rallentamenti. Le misure locali non stimano la capacità del servizio pubblico.

## Come ripetere i controlli

Con Node 24, Chrome e le dipendenze installate con `npm ci`, partire dalla radice del repository. I banchi automatici aprono un server su loopback e usano profili isolati. La suite Node della versione consegnata ha superato 449 test, senza esclusioni.

```sh
npm test
npm run test:mobile
npm run test:grafica-mobile
npm run test:pwa
npm run test:crossplay
npm run test:scenari
npm run test:festa -- 8
node test/durata.mjs 120
npm run benchmark:mobile -- dist/campioni 26
npm run test:produzione
npm run test:riapertura
npm run test:browser
```

L’ordine lascia la build di produzione per ultima. `npm run test:durata` ripete il carico di rete per 1.820 secondi. I comandi della versione di sviluppo per spostare la squadra, modificare l’orologio o isolare gli eventi sono disattivati in produzione. Per le prove manuali, `F8` apre le animazioni e `F9` apre il banco, anche nel file autonomo.

## Limiti da considerare

- Nessun telefono o tablet fisico era collegato. Restano da misurare temperatura, consumo, precisione dei sensori, controller reali, chiamate in arrivo, rete cellulare e interazione con WhatsApp. Il test legge il link d’invito senza scrivere a contatti esterni.
- La qualità si adatta agli intervalli fra i fotogrammi e alla pressione sulle risorse. Il browser non fornisce una temperatura di sistema affidabile. WebKit mobile usa al massimo texture principali da 1K per contenere la memoria. Sugli altri dispositivi compatibili Mobile High arriva a 2K.
- La sospensione breve è recuperabile. In una prova precedente il simulatore ha ricaricato una scheda lasciata in background sotto pressione. Se il sistema elimina la pagina, la partita singola in corso si perde. Profilo e collezione dipendono dai dati locali dello stesso browser.
- Il multiplayer richiede una connessione. Una stanza attiva riserva il posto per 120 s. Se tutti si scollegano la stanza attende 240 s. I processi conservano le stanze in memoria. Un riavvio o un aggiornamento del servizio chiude le partite. Il carico multiplo è stato verificato sulla rete locale.
