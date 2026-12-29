# Sprint 2C.1 — fondazione UX, fiducia e qualità commerciale

29 dicembre 2026. Base: Sprint 2B sintetico, PR #11, commit `c9e4ae12361704dd89a7e5cb2b5dae6fba545cfd`. Nessun merge, deploy, account, provider AI, pagamento o prova con dati veri. Decisione Vanessa: Astra direttamente sul repository, nessuna generazione Lovable o consumo dei relativi crediti. Lovable consultato solo in lettura; saldo crediti non verificabile.

## Implementazione 2C.1
- Identità interna premium sobria: avorio minerale, verde pino, superfici chiare, tipografia editoriale e testo funzionale di sistema. Nessun caricamento di font esterni; non è una verifica completa del traffico. Nessuna immagine di repertorio o elemento mistico necessario alla navigazione.
- Home operativa: ingresso chat/Diario, Domanda Viva dichiaratamente generale, ultima nota del vault aperto (non analisi), Insight, Dream Lab e Pause. Lo stato memoria è un link al Profilo. Il vecchio intro notturno dimostrativo è sostituito dalle informazioni utili nella Home.
- Chat: privacy e nuova conversazione leggibili, profondità e stati del motore chiari, messaggi in carattere di lettura e composer più visibile. Nessuna nuova capacità generativa. Logica di sessione, recall, salvataggi, gate avanzati, revoca e H-02 invariati.
- Framework: rimossi percentuali, frequenze, confidence, date e citazioni fittizie della vecchia schermata demo. Restano spiegazione del motore effettivo e tutte le 11 aree della raccolta Knowledge con collegamenti. Le bibliografie restano da revisionare. Non sono interventi clinici.
- Dream Lab: racconti e associazioni separati, moduli e collegamenti leggibili, lenti future dichiarate non attive. Insight, Mappa, Diario, Profilo e Knowledge usano un layout condiviso. Onboarding mantiene i due gate obbligatori, alternativa senza memoria e domande facoltative simmetriche.
- Correzioni dei conteggi singolari/plurali e della descrizione del report. Migliorata la visibilità del focus; obiettivo WCAG AA da verificare su browser, non certificato.

## HuMind Pulse — specifica UX, NON attivato
La continuità deve essere utile, non compulsiva. La Home permette già di rientrare volontariamente nella propria ultima nota. Una futura riapertura di un tema, domanda rimasta in sospeso o lettera disponibile richiede opt-in dedicato, frequenza configurabile e silenzio facilmente attivabile, anteprima neutra senza parole sensibili sul lockscreen, nessun invio o analisi durante H-02, nessuna chat segreta o contenuto non autorizzato, revoca e cancellazione effettive. Non usare streak, urgenze simulate, notifiche basate su fragilità, o incentivi ad allungare la sessione. Prima della beta valutare unicamente il flusso e il valore percepito; nessun push, scheduler, telemetria, integrazione o costo ora.

## Verifica e gate ancora aperti
1. Avviare il pacchetto compilato da cartella estratta in Edge, usando una sola scheda. Solo fixture sintetiche.
2. Desktop 1280/1440 e mobile 360/390: Home, menu, chat, Diario, report, Mappa, Framework, Dream Lab, Pause, Profilo; nessun overflow orizzontale, elementi troncati, CTA non raggiungibili. Controllare anche tablet 768–1024 e zoom 200%.
3. Tastiera: ordine, focus visibile, apertura/chiusura dialoghi, menu, input e ritorno al controllo; contrasto testo/stati/controlli e lettore di schermo. Stati vuoti, in attesa, errore, memoria off, vault bloccato/aperto.
4. Rifare H-02 in sessione, conservazione e chat segreta, tentativi di accesso a Insight, Dream Lab, Framework e Home, reset e blocco. Verificare che non si generino memorie, riferimenti o report durante il supporto. Testare recupero e revoca delle fonti, report e archivi, cancellazione e compatibilità dei vault. Nessuna annotazione con dati reali.
5. Verificare console e richieste di rete: assenza di font esterni e qualunque trasferimento di note/chat. Controllo effettivo in browser ancora richiesto. Rivedere anche confronto longitudinale su due date sintetiche.
6. Sprint 2C.2: iterazione su evidenza del collaudo, coerenza completa di ogni schermata, verifica qualitativa della comprensione, flusso prezzi trasparente senza checkout (beta gratuita; 14 giorni senza carta al lancio; prezzi approvati). Non attivare beta: rimangono i gate tecnici, privacy e sicurezza qualificata. Nessuna promessa clinica.
