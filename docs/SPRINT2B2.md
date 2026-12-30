# Sprint 2B.2 — Continuità e ancoraggio del racconto · 30/12/2026

Incremento della conversazione locale sullo stesso ramo Seta, dopo il corpus 2B.1.
Entrambe le CI (push/PR) di b20fbb0, la build precedente, risultano verdi.

## Comportamento

- Cue espliciti in italiano per episodio riferito, impressione/ipotesi, dubbio,
  informazione attribuita ad altri. Evidenze come intervalli esatti del messaggio
  attuale; nessuna affermazione che un evento sia accaduto o che un'altra persona
  pensi qualcosa. La risposta distingue i ruoli, chiarisce il limite e propone,
  se consentito, una sola domanda. Conserva al massimo una evidenza per ruolo
  nel testo mostrato; nessun punteggio o inferenza psicologica.
- Supporta frasi distinte e un contrasto esplicito dopo un episodio (es. «Ieri
  ho parlato con un collega, ma credo che sia contrariato.»). Regole volutamente
  conservative: non comprendono tutte le parafrasi, citazioni non delimitate,
  ironia o sintassi; non sono classificazione semantica da modello.
- Una risposta breve ambigua («sì», «proprio quello») chiede un riferimento,
  senza cercare nel vault o interpretare il consenso. Ripresa esplicita solo
  del turno utente immediatamente precedente se leggibile, non di argomenti
  più vecchi; astensione dopo limiti, correzioni, sogni, domande, riferimenti
  ambigui o richieste di diagnosi/prospettive. Non è memoria persistente.
- I nuovi percorsi non chiamano nemmeno l'adapter simulato e non leggono note.
  Non propongono escalation di profondità. Rispettano pausa domande, ascolto,
  H-02, segretezza e scope corrente. Non cambiano autorizzazioni, persistenza,
  consensi, report, sogni, gate di crisi né i vincoli pre-beta.

## QA

Nuove regressioni: span identici a testi originali, distinzione fra ruoli,
informazione di seconda mano, astensione su citazioni/domande/ipotesi
condizionali, chiarimento senza recupero, continuità limitata all'ultimo turno,
precedenza listening/secret/H-02/scope, contrasto nella stessa frase.
Collaudo Edge da eseguire sulla build consolidata 2B.1+2B.2: usare solo fixture,
un vault di prova; provare tutti questi casi, controllare che le fonti della
biblioteca funzionino, e verificare regressioni di consensi/secret/H-02.
Nessun servizio esterno, invio dei dati, modello vero o addestramento.
La validazione clinica e privacy qualificata, l'AI reale con valutazioni e
l'isolamento account/server/cancellazione provider restano gate pre-beta.

## Verifica tecnica locale

Check completo: TypeScript e fixture domain validi, lint 0 errori (8 avvisi preesistenti), 133 passati, 0 falliti, 3 TODO strutturali; build e 15/15 smoke HTTP superati. CI di questa nuova revisione e QA browser non ancora verificati.
