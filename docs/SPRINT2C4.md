# Sprint 2C.4 — Seta: verbale Edge del 30 dicembre 2026

Build verificata: 5448413d546954e9ee1e6fbad8076b803a25e92c, PR #15. CI push e PR verdi. Anteprima locale Windows su 127.0.0.1:43117, una scheda per volta, dati esclusivamente sintetici. Desktop 1920×907 osservato, viewport mobile 390×844, poi ripristinata.

## Esiti osservati
- Onboarding: avviso con risorse di aiuto e scelta memoria esplicita, proseguimento senza memoria, tre domande facoltative con scelta tutto, salto.
- Home: alternanza delle due domande dopo ricarica; Scrivi apre la chat con lo spunto corretto, risposta del motore locale; accesso diretto alla chat segreta con avviso privacy e modalità ascolto.
- H-02: messaggio sintetico esplicito in chat segreta attiva spazio di supporto, 112 visibile, memoria/analisi sospese, profondità e privacy bloccate. Navigazione Mappa, Insight/Report e Dream Lab mostra lo spazio di supporto; ricarica mantiene il gate; nuova scheda riparte senza il testo segreto. Nessuna chiamata effettuata.
- Mobile: Home, menu rapido, Mappa senza temi e Profilo. Creato vault qa-seta-3012; salvata una nota sintetica, consenso analisi separato dall'uso in chat; Mappa senza ricorrenze con una sola data; revoca, calendario. Blocco, frase errata rifiutata, riapertura con frase corretta e una nota. Vault nuovamente bloccato e memoria disabilitata. Nessun errore/avviso nella console rilevata.
- Riscontro UX: bordo del telefono visibile nell'illustrazione della Home. Correzione del ritaglio CSS in revisione successiva, da verificare visivamente sulla stessa build corretta; ritagli dei nodi ridotti per escludere etichette del mockup. I fili della Mappa sono decorativi, non indicano correlazioni effettive fra temi.

## Residuo
Mappa con due date e apertura nota originale, revisione di tutti gli stati e accessibilità tastiera/contrasti, regressioni report/export e cancellazione sulla build finale. Una nota sintetica revocata resta nel vault di prova bloccato; nessun dato reale. Test H-02 osservato non costituisce validazione clinica né chiude il gate di sicurezza qualificato. Il motore è locale, non AI generativa. Nessun merge, deploy, spesa o beta reale. Serve revisione minima safety/privacy e decisione sul provider prima di dati reali.

## R2 — collaudo Edge del 30 dicembre 2026

Commit 6836f31fcf15e1e6d66cb343d94fc34597af9596, porta 43118. Entrambe le CI remote completate con successo. In browser osservata Home desktop e mobile 390×844: bordo del telefono rimosso; CTA e navigazione raggiungibili. Onboarding con memoria esplicitamente ammessa, salto delle domande. Vault sintetico qa-seta-r2-3012.

- Report, lettera e archivio annuale: selezione esplicita, anteprima prodotta dal testo di prova con data/ID; esclusione nel Diario rimuove la fonte dal report. Download fisico non ripetuto.
- Dream Lab: racconto e associazione distinti, associazione autorizzata, collegamento alla nota originale tramite parola comune, rifiuto della proposta, revoca e scomparsa del sogno dalla selezione.
- Conversazione conservata: opt-in manuale, uno scambio ritrovato nel Diario; due consensi distinti abilitati, revoca analisi disabilita e deseleziona consenso documenti. Revocate anche analisi delle due note.
- H-02: chat segreta con vault aperto e messaggio sintetico esplicito, risposta di supporto, 112, blocco delle analisi e nessuna nuova nota annunciata. Tentativo di chiudere la chat apre conferma; il browser remoto non riesce a completarla (timeout). Richiesto all'utente di chiudere il dialogo. Blocco del vault e controllo finale console della R2 non confermati. Nessun testo personale e nessuna chiamata effettuata.
- Mappa con due date: regressioni di dominio esistenti (es. test "longitudinal theme requires two distinct dates, meaningful evidence, and consent"); da verificare visivamente con fixture predisposta su due date. La UI normale registra la data corrente, non retrodatare note reali.
- Ancora aperti: collaudo del nodo e link, tastiera/focus/contrasti, chiusura del test e gate safety/privacy qualificato; collegamento AI reale non attivo. Nessuna beta, merge, deploy o spesa.

### Chiusura verifica R2
Ricollegamento a Edge: la chat segreta risultava chiusa e il testo di prova non era più visibile, H-02 ancora attivo. Profilo: conteggio invariato 2 note e 1 conversazione conservata volontariamente. Vault bloccato, memoria disabilitata, nessun errore/avviso osservato nella console. Il vault di prova resta chiuso; nessuna cancellazione irreversibile eseguita.

### Fixture locale per Mappa
La pagina `/__qa/fixture` è fornita solo dal server di anteprima con flag esplicito `--qa-fixtures`. Generare con `node scripts/build-qa-fixture.mjs`, poi avviare l'anteprima locale. L'operatore sceglie la creazione di un nuovo nome casuale, con tre note sintetiche (due date autorizzate, una esclusa). Usa la stessa API del vault cifrato, senza modifica di vault esistenti o delle preferenze privacy. Nessuna route equivalente nella build distribuita. Aprire il nuovo vault da Profilo in una scheda di prova e controllare Mappa, timeline, originale e revoca. Non usare dati reali.

### Collaudo Mappa multi-data — Edge, 30 dicembre 2026

Build 4a7dea4fef117862743db78c463c5c6c9f6dc65b (PR #15); CI push e pull_request entrambe concluse con successo. Suite: 122 pass, 0 fail, 3 TODO; 15/15 smoke. Fixture locale esplicita, tre note sintetiche (12, 27, 29 dicembre), due autorizzate alle analisi, terza esclusa dai documenti e non autorizzata. Vault aperto: 3 note, 0 conversazioni.

- Mappa e Insight mostrano tre temi ricorrenti (progetti e obiettivi, riposo e sonno, lavoro), tutti su due giorni distinti: 12 e 27 dicembre. Esclusa la nota del 29. Evidenze testuali: progetto/progetto, dormito/riposarmi, lavoro/ufficio.
- Apertura dei link dal dettaglio Mappa e da Insight naviga al Diario con hash della nota identificata; ID della seconda nota verificato nel DOM. Il focus non è stato verificato sull'originale e resta da migliorare/validare per la navigazione assistita.
- Revoca di una delle due autorizzazioni: Mappa vuota; Insight 3 fonti disponibili, 1 autorizzata, 0 temi; nel report rimane selezionabile solo la seconda fonte. Nuova autorizzazione ripristina i temi.
- Mobile 390×844: tre nodi in colonna, nessun overflow orizzontale osservato; filtro «sonno» restituisce soltanto il tema corrispondente; apertura con Invio e focus sul controllo di ritorno. Il pulsante flottante «Cattura un pensiero» si sovrappone parzialmente al terzo nodo nella posizione iniziale: rifinitura UX da effettuare. Viewport ripristinato. Non è stato svolto audit completo contrasto/WCAG o screen reader.
- Fine QA: consensi analisi delle due fonti revocati, vault bloccato, memoria locale disattivata, nessun errore/avviso osservato in console. Nessuna cancellazione irreversibile, nessun dato reale.

**Esito:** collaudo funzionale Mappa/Insight multi-data e revoca superato. Restano rifiniture UI/focus e regressioni finali secondo roadmap; i tre TODO riguardano estrazione semantica realmente basata su modello, isolamento account/persistenza remota e validazione sicurezza oltre il gate lessicale. Non rappresentano tre test falliti, né sono eliminabili sostituendoli con test fittizi. Nessun provider attivo, nessuna beta reale prima di sicurezza/privacy qualificate. Nessun merge, deploy o spesa.
