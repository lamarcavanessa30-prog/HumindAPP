# Sprint 2B.1 — Biblioteca e selezione delle prospettive · 30/12/2026

Incremento del motore narrativo locale, sul ramo Seta esistente. Nessun provider,
account, telemetria, fine-tuning, credenziale, pagamento o invio di dati. Non è un
modello generativo e non è validato per applicazioni cliniche.

## Corpus descrittivo

Preservate tutte le 11 voci originali. Aggiunte 12 voci: psicodinamica/psicoanalisi,
psicologia analitica junghiana, centrata sulla persona, Gestalt, esistenziale,
sistemico-relazionale/familiare, interpersonale, narrativa, mentalizzazione,
schema therapy, colloquio motivazionale, EMDR. Totale 23 aree, non 23 psicoterapie
equivalenti. Schema therapy ed EMDR solo informazione, nessun accesso a protocolli
o spunti esecutivi in chat. Le altre dieci nuove voci offrono esclusivamente una
domanda riflessiva facoltativa e una definizione descrittiva, senza recuperare
memoria. Le voci originali e i nuovi contenuti sono ancora da revisionare
clinicamente; non vengono assegnati livelli di efficacia né raccomandazioni.

Riferimenti descrittivi consultati il 30/12/2026: APA (Different approaches to
psychotherapy e voci APA Dictionary su analytic psychology, Gestalt, family
therapy), NHS (Talking therapies), Anna Freud (About MBT), Dulwich Centre
(What is Narrative Therapy?), ISST (Schema Therapy Central Concepts), MINT
(Understanding Motivational Interviewing). URL esatti, data consultazione,
famiglia e limiti sono nella scheda in codice. Non sono una revisione sistematica,
validazione della bibliografia storica o della sicurezza della nostra app.
Nessun autore inventato per le schede senza attribuzione verificata; campo
omesso dalla UI quando vuoto.

## Comportamento

- Biblioteca ricercabile per nome, famiglia e concetti; link alle fonti descrittive,
  limiti e marcatura «Solo biblioteca» per le schede non attivabili in chat.
- Selezione conservativa: una richiesta affermativa riconoscibile e una sola
  lente con alias nel testo immediatamente successivo. Negazioni, citazioni
  esplicite, combinazioni ambigue, richieste EMDR/schema e semplici menzioni
  non attivano una lente. Non è comprensione semantica generale; può astenersi
  anche davanti a una richiesta valida con negazione o formulazione atipica.
- Il gate H-02 e modalità segreta precedono qualunque lente. Rispetto della
  pausa domande, nessuna lettura del vault in risposta alla lente, riferimento
  alla scheda originale, definizione solo per le nuove voci con fonte consultata.
- Test di regressione per identificativi unici, provenienza, 10 nuove richieste
  esplicite, negazioni/ambiguità/solo biblioteca e precedenza privacy/safety.

## Gate residui

Collaudo browser della build dopo l'incremento; completare progressivamente
metacognitiva, compassione, logoterapia come voce distinta e altre aree previste
in 2B solo con fonti tracciabili, verifica indipendente e limiti espliciti.
Revisione qualificata sicurezza/privacy, modello vero (estrazione semantica
grounded con valutazioni), account e cancellazione lato server/provider sono
ancora bloccanti prima di dati reali. Nessun merge/deploy. Nessuna promessa
di terapia, diagnosi, screening o competenza professionale.

## Verifica tecnica locale

Check completo: TypeScript e fixture domain validi, lint 0 errori (8 avvisi preesistenti), 126 test passati, 0 falliti, 3 TODO strutturali, build e 15/15 smoke HTTP superati. Browser sulla nuova build e CI remota da verificare.
