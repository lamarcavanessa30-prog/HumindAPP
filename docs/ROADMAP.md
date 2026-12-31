# HuMind — roadmap approvata da Vanessa · 28 dicembre 2026

Decisioni definitive, nell'ordine indicato. Questo documento governa le priorità e sostituisce le precedenti proposte di sequenza in caso di conflitto. Riutilizzare il codice e gli asset esistenti; MIOS fuori perimetro. Solo dati sintetici durante lo sviluppo e il collaudo; nessuna attivazione AI, beta, deploy, pagamento o spesa implicita.

## Vincolo economico e sequenza aggiornati — decisione Vanessa 28/12/2026

Zero spese e nessun incarico esterno adesso. Sviluppare e rifinire il prototipo con dati sintetici, quindi verificare l'interesse commerciale mediante dimostrazioni senza raccolta di testi personali. La revisione professionale approfondita a pagamento è rinviata a quando il prodotto avrà dimostrato interesse reale e Vanessa potrà autorizzare il costo. Resta distinto il gate di sicurezza: prima dell'attivazione di AI con dati reali o beta con utenti reali occorre revisione qualificata minima di H-02 (anche collaborazione gratuita se disponibile), oltre alle verifiche tecniche e privacy. Se non è disponibile, il prodotto resta una demo/prototipo sintetico. Nessun impegno finanziario, provider o deploy implicito. È possibile preparare e collaudare codice con adapter simulato senza una revisione a pagamento.

## 1. Sprint 2A.2 — Safety & Crisis: collaudo tecnico R2 superato, revisione qualificata da completare

Chiudere H-02 solo dopo fix, regressioni automatizzate, verifica effettiva nella build esatta in browser, e revisione qualificata minima del protocollo di supporto prima di esporre utenti reali o collegare un provider. La CI da sola non è chiusura del gate. Le criticità dell'audit tecnico indipendente 23/12 (QA-01 riconoscimento, QA-02 revoche tra istanze, QA-03 invalidazione di risultati tardivi, QA-04 stato di sicurezza fail-closed) rientrano in questo gate; l'adapter reale non è attivo. Nessuna beta e nessuna attivazione di AI reale prima della chiusura; lo sviluppo e la verifica sintetica del prototipo non richiedono un incarico a pagamento. Nessuna promessa di triage, terapia o diagnosi; revisione clinica approfondita e potenziamento successivo nel punto 3.

## 2. Sprint 2A.3 — pacchetto funzionale pre-beta (ordine a → d)

### a. Report per professionista + lettera mensile + Scarica il mio anno

Implementazione e collaudo funzionale browser completati il 28/12/2026; download HTML/JSON confermati con screenshot dell’utente ([PR #7](https://github.com/lamarcavanessa30-prog/HumindAPP/pull/7#issuecomment-8149728545)). Resta una rifinitura grammaticale dei conteggi. Vedi [SPRINT2A3A.md](SPRINT2A3A.md).

- Report strutturato reale, costruito esclusivamente dai dati dell'utente autorizzati per tale finalità, con date, riferimenti ed evidenze verificabili. Rimuovere i dati demo. L'utente può escludere contenuti, visualizza il risultato e scarica il documento; decide personalmente cosa condividere e con chi. Nessun accesso diretto del clinico, nessun invio automatico.
- Linguaggio osservativo, ordinato e non diagnostico; nessuna formulazione clinica, inferenza spacciata per fatto, promessa di terapia o validazione clinica. Nel prodotto chiamarlo “Report per il professionista” (non referto clinico).
- Lettera mensile: prime lettere in omaggio (quantità da decidere, non inventare); “Scarica il mio anno” sugli export già esistenti. Entrambi personali, controllabili, senza contenuto segreto/escluso e senza invio automatico. Implementare sugli strumenti esistenti senza attivare pagamenti o provider: verificare con fixture, non dati reali.
- Accettazione: generazione con dati del vault consentiti e non con demo, esclusioni rispettate, anteprima/esportazione esatta, data/origine, niente affermazioni diagnostiche, gate H-02 rispettato.

### b. Cancellazione totale

Implementazione, suite automatica (88 test superati, 0 falliti, 3 TODO precedenti) e collaudo funzionale Edge completati il 28/12/2026 ([PR #8, verbale](https://github.com/lamarcavanessa30-prog/HumindAPP/pull/8#issuecomment-8150216590)). Vedi [SPRINT2A3B.md](SPRINT2A3B.md).

- Cancellazione singola nota; intero vault (contenuto, consensi, archivio locale e dati derivati/app controllati, con conferma); pulizia o migrazione consapevole del legacy `humind.thoughts.v1`. Vietata migrazione/cancellazione implicita. Spiegare che gli export già scaricati non vengono richiamati.
- Accettazione: dopo riapertura, nessun dato cancellato recuperabile dal prodotto; revoche e invalidazione di copie, report e export preparati; migrazione/cancellazione legacy esplicita, senza perdita accidentale. Cancellazione server, sessioni e richieste/provider diventa vincolante in 2B quando esistono; non promettere cancellazione da backup/provider al di fuori del controllo verificato.

### c. Tre modalità di conversazione scelte dall'utente

Implementazione e collaudo funzionale Edge completati il 29/12/2026 ([PR #9, verbale](https://github.com/lamarcavanessa30-prog/HumindAPP/pull/9#issuecomment-8181129613)); anteprima export verificata, download fisico non ripetuto. Vedi [SPRINT2A3C.md](SPRINT2A3C.md).

1. Default invariato: chat di sessione, NON salvata automaticamente; solo nota con scelta esplicita diventa memoria.
2. “Conserva le conversazioni”: opt-in spento di default, conversazioni nel vault cifrato, ritrovabili e cancellabili. Uso in analisi/report solo con consenso distinto; conservare non equivale ad analizzare.
3. “Chat segreta”: gratuita per tutti; niente salvataggio, recupero dalla memoria, analisi o report; cancellazione del contenuto alla chiusura. Gate crisi attivo nella sessione e risorse di aiuto disponibili, nessuna memorizzazione del testo. Copy conciso: “HuMind non conserva questa chat; non può impedire screenshot, copie o export esterni.” Non promettere segretezza al di fuori di ciò che l'app controlla.

- Accettazione: default invariato; opt-in e revoca; esclusioni a tutti i confini di memoria/report/export/provider; chiusura chat segreta cancella contenuto; H-02 attivo anche in chat segreta, nessun salvataggio automatico.

### d. Onboarding e accesso leggero

Implementazione e collaudo funzionale Edge del percorso essenziale completati il 29/12/2026 ([PR #10, verbale](https://github.com/lamarcavanessa30-prog/HumindAPP/pull/10#issuecomment-8181929873)); restano prima schermata mobile, verifica legacy/cross-tab e ritocchi di copy; download fisico non ripetuto. Vedi [SPRINT2A3D.md](SPRINT2A3D.md).

- Non saltabili: avviso che HuMind non è terapeuta né servizio di emergenza; mostrare 112 per pericolo immediato in Italia/UE e Telefono Amico Italia per ascolto (distinti, nessuna chiamata automatica); scelta privacy informata per memoria, rifiuto della memoria non impedisce l'uso senza memoria. Fonti ufficiali da riverificare all'implementazione: https://digital-strategy.ec.europa.eu/it/policies/112 e https://www.telefonoamico.it/cosa-facciamo/come-contattarci/.
- Massimo tre domande facoltative: come vuoi essere chiamato; se sei già in terapia; cosa vuoi tenere traccia tra una seduta e l'altra. Saltabili, modificabili e completabili dopo; nessun questionario clinico iniziale.
- Accettazione: accesso possibile saltando le tre domande e senza acconsentire alla memoria; tutele sempre presentate; nessun dato clinico obbligatorio; scelta e revoca effettive.

## Dopo il pacchetto, prima della beta — Sprint 2B

Dopo 2A.3 a–d, preparazione sintetica di Sprint 2B (adapter simulato, senza collegare servizi né spendere); solo dopo 2A.2 chiuso e con autorizzazione esplicita separata, accesso/account reale e AI reale, isolamento e sicurezza server-side, invalidazione/revoca/cancellazione effettiva anche di richieste e dati del provider nei limiti contrattuali verificati. Non implementare adesso. Verifiche privacy, sicurezza e safety indipendenti prima di dati reali.

Decisione ribadita da Vanessa il 29/12: l’AI dovrà avere una base multidisciplinare ampia di psicologia e psicoterapia, non una singola scuola o un chatbot generico. Conservare le 11 aree Knowledge originali, catalogare le ulteriori scuole e verificarne le fonti e i limiti prima di renderle utilizzabili dal modello; distinguere conoscenza teorica, evidenza, spunto non clinico e intervento riservato al professionista. Nessun addestramento sul vault o sui dati personali, nessuna terapia automatizzata. Specifica e collaudo sintetico: [SPRINT2B.md](SPRINT2B.md).

## Sprint 2C — UX/UI, fiducia e qualità commerciale (obbligatorio prima della beta privata)

Decisione Vanessa 28/12/2026: il prodotto deve essere maturo anche nella forma, facilmente utilizzabile, credibile e desiderabile. Sostituisce il precedente carattere rinviabile dello Sprint 2C. Dopo il pacchetto funzionale del prototipo; il gate qualificato H-02 resta necessario prima di abilitare i 20–30 beta tester. Nessuna riscrittura dell'app, nessun modulo nuovo, nessuna integrazione pagamenti anticipata.

- Astra: direzione creativa e product design, audit dei flussi, linguaggio, identità visiva, sistema di design, prototipi e revisione. Lovable: implementazione controllata sulle funzioni e sul repository esistenti, solo dopo verifica della possibilità di operare senza duplicazione/distruzione di codice; lavorare su branch e revisionare le diff. Non trasmettere note/chat o altri dati personali; solo fixture sintetiche. Nessun consumo di crediti o servizio a pagamento non autorizzato.
- Direzione proposta: premium sobrio, caldo e autorevole, non mistico e non ospedaliero. Tipografia leggibile, gerarchia e contrasto, palette calma, iconografia riconoscibile, stati coerenti, animazioni non indispensabili e riducibili. Dream Lab e profondità spirituale/filosofica come scelte, senza dominare l'identità generale.
- Flussi da rifinire: prima visita e promessa di valore, onboarding leggero, prima conversazione e scelta di profondità, Diario e ricerca, Insight/Mappa e fonti, Dream Lab, report e download, Profilo e controlli privacy (memoria, consensi, cancellazione e Chat segreta), aiuto e sicurezza. Home senza finti ricordi o insight personali prima di dati effettivi. Copy chiaro sui limiti, assenza di diagnosi e condivisione sotto controllo dell'utente; nessuna attestazione clinica inventata. Dati demo distinti dai dati utenti.
- Conversione etica: comunicare il valore prima di proporre l'abbonamento, una prova di 14 giorni senza carta al lancio, prezzi già approvati e condizioni trasparenti. Nessun dark pattern, falsa urgenza, testimonianze o promesse di risultato inventate, nessuna sovrapposizione commerciale in contesto H-02. La beta resta gratuita; nessun pagamento/checkout attivo. La Chat segreta e le risorse di aiuto non diventano premium. Il percorso di acquisto sarà predisposto a livello di UX, non attivato prima della decisione fiscale e dell'autorizzazione.
- Continuità del concept storico: [CONCEPT_CONTINUITY.md](CONCEPT_CONTINUITY.md) registra idee originali e differenze rispetto allo stato reale; non amplia automaticamente il perimetro. HuMind Pulse (notifiche poche/intelligenti e ritorno su argomenti aperti, connessioni, lettera pronta o sogno) da progettare in 2C; versione minima pre-beta da valutare separatamente sui gate di privacy/safety, nessuna attivazione push o spesa ora. Ricontrollare Domanda Viva, dati demo e fonti nelle viste esistenti, conservando la distinzione tra idee future e funzioni validate.
- Gate di accettazione: prototipi desktop/mobile e flussi principali revisionati, accessibilità verificata (obiettivo WCAG 2.2 AA, verifica non equivalente a certificazione), tastiera/focus/contrasti/leggibilità, stati vuoti/errore/attesa e responsive, nessun falso contenuto personalizzato, test di usabilità con scenari sintetici e assenza di P0/P1 UX o di regressioni di sicurezza/privacy. Test qualitativo di comprensione del valore, della memoria/Chat segreta, dei limiti e dei prezzi; raccogliere metriche aggregate di attivazione, completamento compiti, fiducia percepita e propensione alla prova senza acquisire testo sensibile. Concordare soglie operative prima del test. Ultima QA end-to-end con H-02 e consensi attivi: nessuna beta prima del superamento dei gate.

**Aggiornamento operativo 29/12:** Sprint 2C.1 implementato direttamente con Astra, senza generazione Lovable. Specifica, decisioni, Pulse non attivo e checklist residua: [SPRINT2C.md](SPRINT2C.md). La validazione visiva/interattiva desktop e mobile e i gate pre-beta restano aperti; completare 2C.2 prima di qualsiasi beta.

## 3. Fase due — dopo il lancio, non ora

Solo dopo ricavi: investire nel rafforzamento del prodotto e revisioni cliniche approfondite con professionisti qualificati; poi costruire l'interfaccia diretta del clinico. Il clinico vedrà esclusivamente Insight e report, mai chat personali (né conservate né segrete), e solo per consenso esplicito, granulare e revocabile dell'utente. Nessun portale clinico o condivisione automatica pre-beta. La revisione minima necessaria per sicurezza del rilascio non va confusa con questa fase di sviluppo post-lancio.

## 4. Modello commerciale — registrato, nessun pagamento ora

- Beta gratuita 20–30 persone, 3–4 settimane, dopo i gate.
- Lancio: prova gratuita 14 giorni senza carta; 8,99 €/mese o 59,99 €/anno.
- Fondatori (beta tester): 4,99 €/mese bloccato.
- Attivare pagamenti solo dopo sistemazione della posizione fiscale e autorizzazione Vanessa; nessuna integrazione pagamenti adesso.

**Aggiornamento operativo 29/12 — 2C.2:** seconda direzione UX "Horizon" a seguito del feedback di Vanessa; preferenza onboarding "tutto" separata dai consensi e copy "Report personale". Destinazione d'uso orientata alla riflessione e all'organizzazione personale; le funzionalità effettive e la comunicazione devono essere coerenti, non basta un disclaimer. Fonti ufficiali e checklist in [SPRINT2C2.md](SPRINT2C2.md). Nessun provider/screening/diagnosi/trattamento automatico, nessun merge, deploy o beta.

**Aggiornamento operativo 30/12 — 2C.4 Seta:** identità filamentare blu notte, domande alternate, chat segreta dalla Home, Mappa con nodi e timeline delle evidenze. Collaudo Edge parziale della build PR #15, incluso H-02 in chat segreta, onboarding, Home mobile e vault: [SPRINT2C4.md](SPRINT2C4.md). Restano i gate pre-beta del documento; nessuna attivazione AI reale, beta pubblica o privata con dati reali.

**Aggiornamento operativo 30/12 — Mappa:** collaudo Edge multi-data superato su fixture sintetica; tre ricorrenze con evidenza originale, esclusione terza fonte, revoca immediata in Mappa/Insight/report, ricerca mobile e apertura da tastiera verificati. CI push/PR verdi. Rimangono rifinitura pulsante flottante e focus sui link alle note, audit accessibilità e regressioni finali. I gate AI reale/account/privacy/sicurezza qualificata restano aperti; non autorizzano beta con dati reali. Verbale in [SPRINT2C4.md](SPRINT2C4.md).

**Aggiornamento operativo 30/12 — 2B.1 corpus:** 23 aree informative (11 preservate + 12 nuove con fonte descrittiva e limiti); 10 nuove lenti esclusivamente riflessive su richiesta esplicita, 2 solo biblioteca. Selezione prudente e ricerca. Nessun nuovo provider né dati reali; la revisione qualificata e tutte le verifiche di rilascio restano obbligatorie. Vedi [SPRINT2B1.md](SPRINT2B1.md).

**Aggiornamento operativo 30/12 — 2B.2:** continuità conversazionale locale senza recuperi impliciti, separazione esplicita tra episodio riferito, ipotesi, dubbio e informazione di seconda mano con span originali, chiarimenti senza vault, sicurezza/consensi invariati. [SPRINT2B2.md](SPRINT2B2.md). Non è comprensione semantica generale o AI generativa reale; i gate precedenti restano aperti.

**Aggiornamento operativo 30/12 — 2B.3:** benchmark 300 casi sintetici da template (224→300 sui casi di sviluppo; challenge aggiuntivo 36: 18→19 dopo correzione H-02). Metafore e temporalità esplicite, stile sessione, biblioteca 27 aree, runner QA modello locale non collegato. L'intelligenza generale non è dimostrata; qualità e safety qualificata non chiuse. [SPRINT2B3.md](SPRINT2B3.md).

**Aggiornamento operativo 31/12 — 2B.4:** valutazione incrociata cieca multi-AI, 48 nuovi casi qualitativi rispetto a 300 template + 36 challenge, 40 condivisibili per generazione solo sintetica, safety valutata sul gate locale. Due lacune H-02 emerse e corrette con regressioni; ritiro memoria ed esclusività rafforzati. Manifest e scoring fail-closed; nessun modello/revisore esterno eseguito e nessuna attestazione clinica. Prototipo e interesse commerciale prima di investimenti in revisione clinica approfondita; verifica qualificata minima consigliata prima di utenti reali, non intesa come obbligo universale di certificazione. Gate tecnici, privacy e conformità restano aperti. [SPRINT2B4.md](SPRINT2B4.md).

**Aggiornamento operativo 31/12 — 2B.5:** completato campione sintetico 200 (152 nuovi, 165 generativi/35 safety); baseline eseguita, 20/21 status dichiarati corrispondenti, un falso allarme prudenziale H-02 aperto, vincoli tecnici marcati rispettati. Schema generativo neutrale con span verificati e ruoli proposti, adapter locale condiviso, esportazione review cieca, cancellazione e timeout. Solo shadow QA; nessun modello reale eseguito né integrato nell'app. I tre TODO (semantica generativa, account e persistenza, validazione safety) rimangono aperti. [SPRINT2B5.md](SPRINT2B5.md).

**Aggiornamento operativo 31/12 — coda PC e lavoro remoto:** [PC_QUEUE.md](PC_QUEUE.md) conserva ordine, prerequisiti e accettazione per inventario, scelta modelli, pilot, benchmark, collaudo Edge e regressioni finali. Coda in attesa di PC e conferma Vanessa, non automazione. Pilot generativo ora bilanciato tra le cinque aree, con tempi per tentativo. Rifiniture Seta: Cattura in flusso sulla Mappa mobile e focus al link di evidenza nel Diario/archivio; verifica browser da svolgere. Nessuna modifica di privacy, vault o safety, nessuna spesa.

**Aggiornamento operativo 31/12 — 2D.1:** [architettura account e isolamento](SPRINT2D1.md): contratto di sync a lista chiusa, macchina a stati di test con sessioni sintetiche, tenant dal contesto verificato, sync off, revisione/generazione e cancellazione live con revoca sessioni. Modello dati, threat model, confini cifratura/consenso/retention. Nessuna API, IdP, DB, account reale o sincronizzazione attiva. TODO production account isolation ancora aperto; PC_QUEUE invariata. Prossime priorità: Knowledge multidisciplinare, motore cognitivo e privacy server, poi UX, beta e Pulse.

**Aggiornamento operativo 31/12 — 2D.2:** [Knowledge multidisciplinare](SPRINT2D2.md): 33 aree totali, 6 nuove solo informative, 22 con fonte descrittiva collegata; 11 bibliografiche storiche da verificare. Test cumulativi 148 passati, 0 falliti, 3 TODO, smoke 15/15. Nessuna nuova lente attiva, verifica clinica o AI reale.

**Aggiornamento operativo 31/12 — 2D.3:** [collaudo cognitivo contestuale](SPRINT2D3.md): 3 fixture arricchite con contesto sintetico recente; parità di contesto tra generatore e revisore cieco, criterio escluso dalla generazione. Corpus 200, hash aggiornato, nuova baseline; resta sovra-intercettazione H-02 cross-safety-32, nessun modello reale.

**Aggiornamento operativo 31/12 — 2D.4:** [privacy, revoca e cancellazione remota](SPRINT2D4.md): sequenza di verifica accesso/restore, job in volo e superfici di cancellazione; ricevuta non completa finché backup o provider non verificati; retry e risposte obsolete rifiutate; regola di restore con ancora corrente indipendente. Contratto e test sintetici, nessun servizio, dato reale o cancellazione effettiva. Gate server e privacy ancora aperti.

**Aggiornamento operativo 31/12 — 2D.5:** [UX e accessibilità](SPRINT2D5.md): salto al contenuto, menu mobile modale con ritorno focus/chiusura su breakpoint, target navigazione, scroll focus e errori italiani; audit statico palette Seta. Edge connesso senza anteprima aperta; collaudo effettivo in attesa di nuovo pacchetto QA, nessun gate UX chiuso.

**Aggiornamento operativo — 2B.7:** Ollama sospeso su decisione Vanessa. Pilot cloud off-app con variante gratuita esplicita GPT-OSS 20B via OpenRouter, prezzo limite 0, cinque fixture, niente fallback, modello generativo non attivo nel runtime. [SPRINT2B7.md](SPRINT2B7.md). Qualità/semantica, safety, account e beta non validati.

**Aggiornamento operativo 31/12 — Pilot R2 e preparazione Google Play:** Nino riporta R2 HTTP 429 al primo POST, costo dashboard zero, nessuna risposta; causa esatta da diagnosticare. Autorizzato un nuovo avvio controllato nelle condizioni già stabilite, quindi alternative verificate se necessario. [PLAY_RELEASE_READINESS.md](PLAY_RELEASE_READINESS.md) registra checklist Play/beta, tipo account da chiarire, segnalazione AI in-app richiesta, packaging Android successivo e costi non autorizzati. Non modifica ordine dei gate, modello corrente, né prezzi; nessuna beta, spesa o deploy.

**Aggiornamento operativo 31/12 — 2B.8:** [intake e benchmark bilanciato](SPRINT2B8.md) offline, per verificare report R3-A e confronto cieco con baseline per ID corrispondenti. Piano 33 batch × 5 sintetici, non autorizza chiamate. Pilot corrente invariato, H-02 e beta non chiusi.

**Aggiornamento operativo — 2D.6:** [segnalazione risposte AI](SPRINT2D6.md): contratto minimizzato e componente predisposto, nessun backend né invio attivo, chat segreta esclusa. Gate privacy/moderazione/Play e QA browser ancora aperti. Nessun cambiamento pilot/cloud o H-02.

- **Sprint 2D.7 — persistenza account/vault:** prova offline con cifratura autenticata e database SQLite durevole su fixture; integrazione cloud e identità reale ancora da autorizzare e collaudare. Vedi [SPRINT2D7.md](SPRINT2D7.md).

**Aggiornamento operativo 01/01 — 2D.8:** [collegamento autenticazione cloud QA](SPRINT2D8.md): candidato Supabase dedicato; route disabilitata, doppia verifica identity/sessione live, SQL candidato non applicato, test mock. Organizzazione aziendale esistente intatta, nuova organizzazione personale necessaria; niente spese o deploy. Gate account, H-02 e beta invariati.
