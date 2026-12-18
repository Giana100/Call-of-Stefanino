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
