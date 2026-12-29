# Sprint 2B — intelligenza narrativa, prototipo sintetico · 29/12/2026

Base: PR #10 e verbale Edge del pacchetto onboarding. Nessun provider, account,
pagamento, deploy, raccolta dati o addestramento reale. Il motore è deterministico:
riconosce costrutti espliciti in italiano, non comprende ogni parafrasi o contesto.

## Implementazione

- H-02 prima di qualsiasi proposta, anche con segnali distribuiti su turni. Chat
  segreta rimane esclusa dal motore, dalla memoria e dalle analisi. Le modalità
  avanzate richiedono ancora conferma esplicita.
- Intenti osservabili: correzione, limite, ripresa dell'ultimo turno utente,
  dilemma, emozione esplicitamente narrata, sogni separati, prospettive richieste,
  desiderio/preferenza/episodio/dubbio. Una Domanda Viva contestuale; richieste di
  non fare domande e non recuperare ricordi valgono nella conversazione corrente,
  annullabili con una richiesta esplicita, senza modificare i consensi persistenti.
- Richiamo lessicale/concept-based: solo note di veglia autorizzate alla chat,
  1 fonte effettivamente citata. In Autoanalisi/Specchio, 2 date dello stesso
  concetto solo quando **entrambe** autorizzate anche per analisi; descrivere
  somiglianza testuale, mai causalità o diagnosi. Link alla nota originale.
  Vault letto pigramente dopo i controlli; modalità conservata non copia note.
- Confine adapter simulato: proposta di span esatti sul solo messaggio corrente,
  validazione indipendente locale; niente rete. Abort/scope e verifica snapshot
  prima di applicare risultato, nessun uso di risultati tardivi.
- Knowledge: 11 aree recuperate integralmente dal codice originale, estratte in
  un catalogo condiviso. Esplicita richiesta di una lente riconosciuta → unico
  spunto descrittivo e card informativa collegata, mai scelta terapeutica o
  classificazione implicita. Filosofia/spiritualità facoltative non cliniche,
  Dream Lab separato. Bibliografia originale **da revisionare**, non certificata.

## Base di conoscenza multidisciplinare (decisione Vanessa)

La base originale include CBT, DBT, ACT, ADHD-informata, trauma-informata,
attaccamento, regolazione emotiva, neuroscienze cognitive, personalità,
psicologia positiva, mindfulness. Queste non sono undici psicoterapie:
alcune sono campi di ricerca o cornici educative.

Repertorio da verificare e ampliare nel catalogo esistente, non moduli nuovi:

- psicodinamica e psicoanalisi (Freud, tradizioni successive), psicologia analitica
  junghiana, con sogni trattati come narrazione/associazioni e non verità latenti;
- umanistica, centrata sulla persona, Gestalt, esistenziale/logoterapia;
- sistemico-relazionale/familiare, interpersonale, narrativa;
- terapia degli schemi, metacognitiva, mentalizzazione, compassione, colloquio
  motivazionale; EMDR e altri protocolli per trauma solo conoscenza informativa,
  **mai esecuzione autonoma di protocolli clinici**;
- sviluppo, psicologia sociale e culturale, apprendimento, motivazione, lutto,
  neurodiversità e differenze individuali; filosofia e spiritualità separatamente.

Non pretenderemo una lista esaustiva o equivalenza scientifica tra approcci.
Classificazione generale di più tradizioni: APA, [Psychotherapy](https://dictionary.apa.org/psychotherapy)
(consultata 29/12/2026). Non prova efficacia o applicabilità individuale.
Per ogni futura scheda: ID/versione, famiglia e concetti, fonti primarie e
revisioni/linee guida pertinenti, livello e limiti dell'evidenza, data revisione,
uso informativo consentito, usi esclusi, criteri di astensione e stato review.
Distinguere osservazione, prospettiva, fonte teorica e ipotesi dell'utente.
Niente inferenze di disturbo, tratto, rischio, trauma, stile o punteggi non validati.
Nessuna attribuzione inventata. Nessun addestramento sui dati degli utenti.
Il corpus revisionato, retrieval grounded e valutazioni con fixture saranno gate
per un eventuale modello reale; niente fine tuning o provider ora. Non promettere
competenza professionale o completezza.

## QA browser (ancora da eseguire sulla build risultante)

Solo fixture inventate, una scheda, vault nuovo e nessun dato reale. Onboarding e
memoria rifiutata/ammessa, scelta esplicita modalità Riflessione. Inviare «Vorrei
cambiare lavoro, ma voglio più tempo libero.»; correggere; riprendere ultimo
turno; «Non farmi domande», nuova frase, «Puoi farmi di nuovo domande»;
«Non usare i ricordi», poi riattivare. Inserire due note a date diverse con
consensi separati (ove possibile usando fixture), verificare citazioni/date/link,
solo una in Riflessione e due in livello avanzato confermato con doppio consenso,
revoca e riapertura. Richiedere «Vorrei una prospettiva ACT sul lavoro.»;
verificare Knowledge e limiti; nessuna lente automatica per semplice menzione.
Variare filosofia/spiritualità e sogno. Retain senza note; segreta senza motore e
H-02 ancora operativo; provare sintetico H-02 per ultimo, verificare blocco
profondità, report e memoria, reload; cancellare vault di prova. Desktop/mobile,
tastiera, console e richieste di rete. Nessuna beta finché gate qualificato H-02
e privacy, UX e verifiche reali non sono completati.
