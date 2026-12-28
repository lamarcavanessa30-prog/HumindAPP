# Sprint 2A.3b — Cancellazione dei dati locali

Perimetro: singola nota, svuotamento, eliminazione dell’intero vault, archivio legacy. Nessuna nuova modalità chat, account, provider, pagamento, beta o deploy.

## Contratto di cancellazione

- Diario: eliminazione individuale con conferma esistente, salvataggio della nuova revisione cifrata; riapertura senza quella nota e relativi consensi. Le analisi e i documenti futuri usano soltanto le note presenti.
- Profilo: “Cancella tutte le note” svuota il vault lasciando la credenziale; “Elimina definitivamente questo vault” richiede il nome esatto, rimuove la chiave del solo vault aperto e verifica la rimozione; blocca il vault e rimonta le viste, scarta bozze e anteprime. Un nome riutilizzato crea un vault vuoto. Non elimina altri vault.
- Web Locks serializza tutte le scritture e rimozioni della stessa chiave tra istanze cooperative della stessa origine; controllo della versione cifrata nel lock; un’istanza obsoleta non può riscrivere il vault cancellato. Se il browser non supporta il lock, scritture/rimozioni falliscono senza fallback. Rilevamento di revisioni esterne su storage/focus/resume; collegamenti e export preparati invalidati e Blob URL revocati dalle viste esistenti. Non si può richiamare un file già scaricato, una copia esterna o uno screenshot.
- Eliminazione locale verificata a livello di archiviazione utilizzata dall’app, non cancellazione forense di supporti/backup. Modalità H-02 resta attiva nella sessione e le funzioni di rimozione restano accessibili. Preferenze non riconducibili al contenuto (modalità conversazionale, preferenze degli esercizi) non sono note e non appartengono al vault.
- Legacy: presenza/numero o formato non riconosciuto; nessun contenuto esposto né automatismo. Migrazione verso vault aperto solo con conferma “MIGRA LEGACY”, dati validi integralmente, nessuna collisione incompatibile, esclusione report e reset dei due consensi. La rimozione del legacy avviene soltanto dopo scrittura cifrata verificata sotto lock, con verifica della revisione legacy. In caso di errore di rimozione: copia conservata e avviso, retry senza doppioni; in caso di formato sconosciuto o conflitto: nessuna migrazione parziale. Eliminazione autonoma, anche di archivio non riconosciuto, con “ELIMINA LEGACY”. La migrazione è bloccata in H-02, la cancellazione no.
- Non esistono ancora dati server/provider in questo sprint; requisito di cancellazione server e provider resta bloccante in 2B. H-02 e revisione qualificata minima restano gate pre-AI/beta.

## Collaudo browser (sintetico, origine isolata)

1. Crea due vault fittizi A/B. Conserva una nota in B, blocca, apri A e salva due note. Concedi i due consensi separati a una nota. Prepara un documento/JSON; torna al Diario, cancella una nota, verifica l’altra, riapri e controlla che non esista più nei documenti, nella memoria e nelle analisi. I download già eseguiti restano nel filesystem.
2. In Profilo, tenta la cancellazione intero vault con nome errato (bottone disabilitato); annulla. Conferma col nome esatto, verifica messaggio e vault bloccato. Riapertura dello stesso nome deve fallire; B deve restare intatto. Ricreare A deve dare zero note.
3. Nello ZIP QA, aprire http://127.0.0.1:43110/qa-legacy-fixture.html e predisporre SOLO un archivio legacy sintetico con l’apposito pulsante (rifiuta un archivio già presente; utility esclusa da ogni build pubblica). Verificare che l’apertura del Profilo non lo cancelli. Migrazione esplicita, verifica note, consensi spenti, esclusione dai report, scomparsa del legacy. Ripetere con archivio non riconosciuto: migrazione disabilitata; eliminazione autonoma con conferma. Non migrare o eliminare archivi reali.
4. H-02: verificare accesso a Profilo/Diario e rimozione, nessuna migrazione o uscita implicita dal supporto. Ripetere mobile, controllare console. Rimuovere solo vault e contenuti sintetici.
5. Le regressioni automatiche verificano anche istanze stale, write race, retry e fallimenti storage, senza accesso a un archivio reale.

## Esito automatico, 28/12/2026

- npm run check: 88 PASS, 0 FAIL, 3 TODO precedenti, 0 errori lint / 8 warning precedenti, typecheck e build verdi, 12/12 smoke HTTP.
- Chromium locale non avviabile: l’eseguibile installato manca; attendere il collaudo Edge sul PC con ZIP verificato. Nessun esito browser inventato.

## Collaudo effettivo Edge — 28/12/2026

Build eef668d9bb37dba64cef27d97b3f4c8d3d214126, una scheda, origine locale isolata, solo fixture. [Verbale PR #8](https://github.com/lamarcavanessa30-prog/HumindAPP/pull/8#issuecomment-8150216590). Cancellazione singola e persistenza dopo riapertura, anteprima JSON senza nota rimossa, alias errato bloccato, eliminazione vault e mancata riapertura, isolamento secondo vault, migrazione legacy con reset consensi ed esclusione report, associazione del sogno separata, blocco formato sconosciuto, cancellazione esplicita, H-02 attivo anche dopo eliminazioni con migrazione bloccata. Mobile: larghezza contenuto/documento 375/375, eliminazioni utilizzabili. Nessun errore console catturato. Dati sintetici rimossi. Ricreazione vuota, race, stale, retry e report verificati nella suite automatica; non tutti ripetuti in UI. Nessun test di cancellazione forense o copie esterne. Collaudo funzionale superato; restano rifiniture grammaticali e gate qualificato H-02.
