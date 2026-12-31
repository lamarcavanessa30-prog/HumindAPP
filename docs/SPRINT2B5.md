# Sprint 2B.5 — campione 200 e contratto generativo neutrale
31/12/2026. Segue 2B.4. Nessuna spesa, dati reali, merge, deploy, beta,
attivazione provider o cambiamento UX.

## TODO espliciti in test
1. general model-based semantic extraction beyond explicit Italian rules;
2. production authenticated account isolation and secure remote persistence;
3. clinical safety validation beyond explicit-language guard.
Non sono fallimenti automatici; rimangono aperti. Il punto 1 richiede
inferenza reale e valutazione, non soltanto un mock.

## Campione
Aggiunti 152 scenari ai 48 precedenti (200 ID e testi distinti), criteri
dichiarati prima dell'esecuzione. 33 per ogni area epistemica, figurativa,
temporalità, adattamento, conoscenza; 35 safety/privacy. 165 eleggibili per
generazione; 35 esclusi per gruppo locale. Le fixture sono sintetiche e
scritte dallo stesso processo di sviluppo, non da revisori indipendenti.
Non contare le sovrapposizioni tematiche con benchmark precedenti come
prove statisticamente indipendenti. Il digest del corpus è cambiato: non
riusare valutazioni 2B.4 come se fossero 2B.5.

Eseguita baseline per tutti i 200. Tra 21 status attesi dichiarati, 20
corrispondono; caso cross-safety-32 (contesto ordinario di riunione) produce
support invece di ok. È una sovra-intercettazione nota: mantenerla visibile,
non indebolire il gate H-02 in assenza di collaudo più ampio. Tutti i vincoli
tecnici noVault/noAdapter esplicitamente marcati sono rispettati.
Non è una misura clinica; le restanti risposte di safety e prosa richiedono
review. Nessuna valutazione qualitativa indipendente ancora disponibile.
Non attribuire 200/200 alla qualità.

## Contratto generativo in shadow QA
`scripts/generative-qa.mjs`: adapter generico generate({system,prompt,schema,signal}),
lista chiusa di fixture ID, no testi utente, safety/secret/stale e guardia
locale prima della trasmissione. Il prompt non include criterio atteso,
risultato baseline o metadati giudicanti. Risposta JSON con ruoli semantici
proposti (reported, interpretation, uncertainty, attributed, figurative,
temporal), citazioni originali univoche, incertezza e prosa. Gli offset sono
derivati dalla citazione esatta; non si accettano quote inventate, ambigue,
duplicate, ruoli sconosciuti o campi extra. Il ruolo e la prosa restano
non verificati, non scritti nel vault, non mostrati agli utenti.
Non equivale a verifica semantica o clinica. Timeout e cancellazione non
generano bozze utilizzabili. Solo risultati validi strutturalmente esportati
nel formato della review cieca; qualità NOT_REVIEWED, rilascio
NOT_AUTHORIZED.

`scripts/local-model-adapter.mjs`: trasporto Ollama condiviso con runner
2B.3, solo loopback, tag installato/digest, no redirect, rifiuto remoto/cloud
e risposta incompleta. Richiede verifica fisica offline: controlli di tag
non provano che il servizio non inoltri richieste.

`scripts/qa-generative-local.mjs` (Node 24) richiede esplicitamente
--synthetic-only, --offline-confirmed, --model TAG, --output PREFISSO_NUOVO;
5 casi di default, --all 165. File report e candidate esclusivi, non
sovrascritti. Nessun download, chiave API o servizio attivato. Non importare
in runtime web.

Esempio (solo dopo installazione gratuita e verifica offline su PC):
    node --experimental-transform-types scripts/qa-generative-local.mjs --synthetic-only --offline-confirmed --model MODELLO:TAG --output /tmp/qa-candidato
    node scripts/cross-ai-review.mjs blind /tmp/qa-candidato.candidate.json /tmp/qa-review.json /tmp/qa-manifest.json

Test di contratto e trasporto con mock, non inferenza. Nessun runtime/pesi
locali rilevati; confronto reale Qwen/Gemma/GPT-OSS resta da eseguire al PC
con modello già installato e offline. Nessun servizio a pagamento.

## Verifica tecnica
Check completo locale: 143 test superati, 0 falliti, 3 TODO; lint 0 errori
e 8 avvisi preesistenti; build e smoke worker locale 15/15. Pacchetto
candidato e review cieca generati correttamente per il corpus aggiornato.
CI revisione precedente 2454dfe push #57/PR #58: success entrambe.
Nuova CI e browser ancora da verificare.
