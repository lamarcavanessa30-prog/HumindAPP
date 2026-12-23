# HuMind — Sprint 2A: motore cognitivo indipendente

Base: Sprint 1 remoto `3fa38a2122fda4f23d880abf96f495773672d2c7`. Branch `sprint2a/motore-cognitivo-2026-12-23`, dipendente dalle PR degli Sprint 0 e 1. Nessun deploy, merge, spesa, credenziale, nuovo provider attivato o nuova dipendenza. Il vault dello Sprint 1 resta temporaneo; Sprint 2B sostituirà la persistenza locale con un backend autenticato senza riscrivere il motore. MIOS escluso.

## Funzionalità implementate

- **Estrazione dichiarativa:** frasi italiane esplicite su obiettivi, preferenze, eventi riferiti e relazioni nominate, oltre ai marker di incertezza originari. Regole conservative sulla frase; citazioni, domande, negazioni e alcuni contesti ipotetici/onirici fanno astenere il motore. Ogni estratto conserva la stringa originale, offset UTF-16 e ID dell'evento, verificati prima di formare candidati. Il significato rimane una categoria indicativa, non un fatto accertato. Il repository cognitivo precedente resta no-op: nessuna inferenza viene salvata automaticamente.
- **Recupero contestuale:** 14 famiglie di concetti dichiarate e vocabolario italiano curato, normalizzazione di accenti/case, filtro di termini vuoti, ranking spiegabile e massimo tre note. Esempi: dormito/riposarmi, alloggio/appartamento, impiego/lavoro. Non sono embedding, comprensione semantica generale o classificazione clinica. I riferimenti portano nota, origine, data, porzione originale e posizione. La chat usa risposte locali composte da evidenza e domande, non risposte generate da LLM.
- **Longitudinale:** le ricorrenze richiedono almeno due date UTC differenti, su note non oniriche con autorizzazione esplicita per le analisi. Sono mostrati giorni distinti e prima/ultima evidenza, non frequenza psicologica, causalità, gravità o tratto personale. Insight e Mappa mostrano dati effettivi; rimossi i grafici, punteggi, affermazioni personali e nodi demo precedenti. Il vecchio design è recuperabile in Git.
- **Dream Lab:** nuovi sogni con testo e associazioni separati strutturalmente. I collegamenti con la vita da svegli partono solo da associazioni scritte dalla persona, con note e sogno entrambi autorizzati alle analisi. Le proposte sono rivedibili (utile/non pertinente, solo sessione); non sono interpretazioni, non generano una nuova memoria. I sogni precedenti col testo concatenato restano intatti: nessuna migrazione automatica e nessuna associazione ricostruita per supposizione.
- **Consenso per finalità:** introdotto `analysisAllowed` separato da `memoryAllowed` della chat; entrambi false per nuove note, e assenza del nuovo campo equivale a nessun consenso. L'autorizzazione concessa prima alla chat non abilita automaticamente Insight/Mappa/Dream Lab; e viceversa. Revoca dalla scheda Diario o Profilo. Recupero e analisi escludono note con segnali urgenti riconosciuti, gate preliminare già presente. La cancellazione/revoca si riflettono sulle nuove elaborazioni senza indice derivato persistente.
- **Porta per provider:** interfaccia `NarrativeProvider` indipendente dallo storage, con richiesta esplicitamente autorizzata, blocco urgente, limite input/output, timeout e risultato di errore esplicito; verifica struttura, categoria, quote esatte e offset, deduplica e rifiuta significati liberi. Le proposte restano non verificate semanticamente: nemmeno una citazione corretta prova che la categoria sia giusta. Nessun adapter di rete/configurazione/LLM abilitato. Contratto testato con adapter sintetico; non è una validazione di un modello reale.

## Gate e limiti

`npm run check` comprende typecheck, fixture, lint, test, build e smoke worker. Verifiche solo con dati sintetici. Il nuovo benchmark interno include 8 coppie positive e 4 negative per il vocabolario selezionato, non rappresentativo di accuratezza generale. Test aggiuntivi su negazioni, citazioni, sogni, source offset, duplicati, recupero, separazione del consenso, revoca dopo riapertura, adapter non autorizzato/urgente, output inventato e errore provider.

- **Non è ancora un sistema generativo vero:** vocabolario circoscritto, regole conservative; sinonimi fuori copertura, contesti complessi, ambiguità, falsi positivi e negativi restano possibili. Nessun dato va inviato a un provider prima di selezione, costi, policy, minimizzazione, sicurezza e consenso verificato. Il futuro modello deve essere valutato su fixture più ampie e indipendenti.
- Gate esplicito per urgenze non clinicamente validato. Non è un servizio di emergenza o uno strumento diagnostico. Non utilizzare dati personali reali.
- La persistenza cifrata locale non è autenticazione di produzione, le limitazioni dello Sprint 1 sono immutate. Backend, accessi isolati, migrazioni esplicite, backup e dati longitudinali reali restano Sprint 2B e successivi. La revisione dei collegamenti in Dream Lab è per-sessione, non persistente.
- Test browser e runtime reale Cloudflare restano aperti, come richiesto. Non equivale a readiness per beta.

## Checklist browser (23 dicembre, dopo Sprint 0 e 1)

1. Aprire il vault sintetico; due note di date differenti possono essere create con fixture di test, non modificando dati veri. Verificare che un solo giorno non appaia come ricorrenza.
2. Chat: in Riflessione, salvare una nota sintetica, autorizzare **solo chat**, inviare parafrasi compatibile, aprire riferimento al Diario. Verificare che Insight/Mappa non la usino. Revocare e verificarne l'assenza in nuovi recuperi.
3. Diario: autorizzare **solo analisi** per due note con date diverse. Verificare Insight/Mappa, che mostrino termini originali e date, e che la chat non recuperi le note. Revocare una note e verificare sparizione del tema.
4. Dream Lab: sogno + associazione, salvare e autorizzare analisi; verificare link da associazione verso nota non onirica autorizzata, non da simboli del sogno. Contrassegnare utile/non pertinente, poi revocare il consenso. Verificare vecchi sogni intatti.
5. Urgenza sintetica e profondità: nessuna estrazione/recupero in gate, nessun accesso implicito alle modalità avanzate.
6. Desktop e mobile: focus, scroll, link alle note, modali, errori, console, UI leggibile. Nessun deploy senza autorizzazione.

**Prossimo:** confrontare provider e costi per modello/embedding reali, progettare Sprint 2B (interfaccia backend, identità e isolamento) mantenendo il motore indipendente. Non usare dati reali.
