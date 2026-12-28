# HuMind — roadmap approvata da Vanessa · 28 dicembre 2026

Decisioni definitive, nell'ordine indicato. Questo documento governa le priorità e sostituisce le precedenti proposte di sequenza in caso di conflitto. Riutilizzare il codice e gli asset esistenti; MIOS fuori perimetro. Solo dati sintetici durante lo sviluppo e il collaudo; nessuna attivazione AI, beta, deploy, pagamento o spesa implicita.

## 1. Sprint 2A.2 — Safety & Crisis: collaudo tecnico R2 superato, revisione qualificata da completare

Chiudere H-02 solo dopo fix, regressioni automatizzate, verifica effettiva nella build esatta in browser, e revisione qualificata minima del protocollo di supporto prima di esporre utenti reali o collegare un provider. La CI da sola non è chiusura del gate. Le criticità dell'audit tecnico indipendente 23/12 (QA-01 riconoscimento, QA-02 revoche tra istanze, QA-03 invalidazione di risultati tardivi, QA-04 stato di sicurezza fail-closed) rientrano in questo gate; l'adapter reale non è attivo. Nessuna beta, nessuno Sprint 2B prima della chiusura. Nessuna promessa di triage, terapia o diagnosi; revisione clinica approfondita e potenziamento successivo nel punto 3.

## 2. Sprint 2A.3 — pacchetto funzionale pre-beta (ordine a → d)

### a. Report per professionista + lettera mensile + Scarica il mio anno

Implementazione e collaudo funzionale browser completati il 28/12/2026; download HTML/JSON confermati con screenshot dell’utente ([PR #7](https://github.com/lamarcavanessa30-prog/HumindAPP/pull/7#issuecomment-8149728545)). Resta una rifinitura grammaticale dei conteggi. Vedi [SPRINT2A3A.md](SPRINT2A3A.md).

- Report strutturato reale, costruito esclusivamente dai dati dell'utente autorizzati per tale finalità, con date, riferimenti ed evidenze verificabili. Rimuovere i dati demo. L'utente può escludere contenuti, visualizza il risultato e scarica il documento; decide personalmente cosa condividere e con chi. Nessun accesso diretto del clinico, nessun invio automatico.
- Linguaggio osservativo, ordinato e non diagnostico; nessuna formulazione clinica, inferenza spacciata per fatto, promessa di terapia o validazione clinica. Nel prodotto chiamarlo “Report per il professionista” (non referto clinico).
- Lettera mensile: prime lettere in omaggio (quantità da decidere, non inventare); “Scarica il mio anno” sugli export già esistenti. Entrambi personali, controllabili, senza contenuto segreto/escluso e senza invio automatico. Implementare sugli strumenti esistenti senza attivare pagamenti o provider: verificare con fixture, non dati reali.
- Accettazione: generazione con dati del vault consentiti e non con demo, esclusioni rispettate, anteprima/esportazione esatta, data/origine, niente affermazioni diagnostiche, gate H-02 rispettato.

### b. Cancellazione totale

Implementazione e suite automatica completate (88 test superati, 0 falliti, 3 TODO precedenti); collaudo Edge della nuova build obbligatorio. Vedi [SPRINT2A3B.md](SPRINT2A3B.md).

- Cancellazione singola nota; intero vault (contenuto, consensi, archivio locale e dati derivati/app controllati, con conferma); pulizia o migrazione consapevole del legacy `humind.thoughts.v1`. Vietata migrazione/cancellazione implicita. Spiegare che gli export già scaricati non vengono richiamati.
- Accettazione: dopo riapertura, nessun dato cancellato recuperabile dal prodotto; revoche e invalidazione di copie, report e export preparati; migrazione/cancellazione legacy esplicita, senza perdita accidentale. Cancellazione server, sessioni e richieste/provider diventa vincolante in 2B quando esistono; non promettere cancellazione da backup/provider al di fuori del controllo verificato.

### c. Tre modalità di conversazione scelte dall'utente

1. Default invariato: chat di sessione, NON salvata automaticamente; solo nota con scelta esplicita diventa memoria.
2. “Conserva le conversazioni”: opt-in spento di default, conversazioni nel vault cifrato, ritrovabili e cancellabili. Uso in analisi/report solo con consenso distinto; conservare non equivale ad analizzare.
3. “Chat segreta”: gratuita per tutti; niente salvataggio, recupero dalla memoria, analisi o report; cancellazione del contenuto alla chiusura. Gate crisi attivo nella sessione e risorse di aiuto disponibili, nessuna memorizzazione del testo. Copy conciso: “HuMind non conserva questa chat; non può impedire screenshot, copie o export esterni.” Non promettere segretezza al di fuori di ciò che l'app controlla.

- Accettazione: default invariato; opt-in e revoca; esclusioni a tutti i confini di memoria/report/export/provider; chiusura chat segreta cancella contenuto; H-02 attivo anche in chat segreta, nessun salvataggio automatico.

### d. Onboarding e accesso leggero

- Non saltabili: avviso che HuMind non è terapeuta né servizio di emergenza; mostrare 112 per pericolo immediato in Italia/UE e Telefono Amico Italia per ascolto (distinti, nessuna chiamata automatica); scelta privacy informata per memoria, rifiuto della memoria non impedisce l'uso senza memoria. Fonti ufficiali da riverificare all'implementazione: https://digital-strategy.ec.europa.eu/it/policies/112 e https://www.telefonoamico.it/cosa-facciamo/come-contattarci/.
- Massimo tre domande facoltative: come vuoi essere chiamato; se sei già in terapia; cosa vuoi tenere traccia tra una seduta e l'altra. Saltabili, modificabili e completabili dopo; nessun questionario clinico iniziale.
- Accettazione: accesso possibile saltando le tre domande e senza acconsentire alla memoria; tutele sempre presentate; nessun dato clinico obbligatorio; scelta e revoca effettive.

## Dopo il pacchetto, prima della beta — Sprint 2B e verifica finale

Solo dopo 2A.2 chiuso e 2A.3 a–d, Sprint 2B: accesso/account reale e AI reale con autorizzazione esplicita separata, isolamento e sicurezza server-side, invalidazione/revoca/cancellazione effettiva anche di richieste e dati del provider nei limiti contrattuali verificati. Non implementare adesso. Verifiche privacy, sicurezza e safety indipendenti prima di dati reali. Lo Sprint 2C già ipotizzato (Astra/Lovable) non amplia il perimetro: solo rifinitura visiva/accessibilità delle funzioni approvate, dopo i gate funzionali, nessun modulo aggiuntivo. Se non necessaria al collaudo, rinviabile; niente redesign o implementazione anticipata ora.

## 3. Fase due — dopo il lancio, non ora

Solo dopo ricavi: investire nel rafforzamento del prodotto e revisioni cliniche approfondite con professionisti qualificati; poi costruire l'interfaccia diretta del clinico. Il clinico vedrà esclusivamente Insight e report, mai chat personali (né conservate né segrete), e solo per consenso esplicito, granulare e revocabile dell'utente. Nessun portale clinico o condivisione automatica pre-beta. La revisione minima necessaria per sicurezza del rilascio non va confusa con questa fase di sviluppo post-lancio.

## 4. Modello commerciale — registrato, nessun pagamento ora

- Beta gratuita 20–30 persone, 3–4 settimane, dopo i gate.
- Lancio: prova gratuita 14 giorni senza carta; 8,99 €/mese o 59,99 €/anno.
- Fondatori (beta tester): 4,99 €/mese bloccato.
- Attivare pagamenti solo dopo sistemazione della posizione fiscale e autorizzazione Vanessa; nessuna integrazione pagamenti adesso.
