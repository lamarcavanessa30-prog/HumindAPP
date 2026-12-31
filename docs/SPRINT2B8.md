# Sprint 2B.8 — intake pilot e benchmark bilanciato
31/12/2026. Lavoro offline parallelo al R3-A, senza cambiare il pacchetto in esecuzione.
Nessuna spesa, chiamata AI, nuovo account, merge/deploy o beta.

- Il nuovo script scripts/pilot-review.mjs ricontrolla corpus hash, ID e ordine
  dei cinque casi, prezzo dichiarato zero per POST ricevuti, modello fissato,
  intervalli >=60 s e stop al primo errore. Rigetta incoerenze manifest/candidate,
  offset/citazioni alterate, bozze non valide e richieste dopo stop.
  Il report JSON non prova origine o autenticità delle risposte né assenza
  di addebiti; dashboard separata. Non si presume review clinica.
- Baseline locale eseguita sullo stesso corpus. Solo i casi generativi validi
  esportati e confrontati con la baseline sugli stessi ID; pack senza sorgente,
  ordine A/B casuale e manifest privato, review su grounding, relevanza,
  autonomia e safety. Entrambi i giudizi devono essere motivati; disaccordi
  o dati mancanti non sono successi. Il giudizio interno non è indipendente.
- Pianificazione 33 batch da 5, uno per ciascuna area cognitiva, 165 ID
  distinti; 35 casi safety esclusi dalla generazione. Il primo batch è il pilot
  già approvato. Restanti batch solo dopo valutazione pilot e nuova decisione;
  il piano non altera il cap del trasporto o attiva richieste.
- Baseline e piano prodotti localmente e validati senza provider. Il caso
  di sovra-intercettazione H-02 resta visibile; nessuna modifica al gate.

Uso (Node 24, solo file sintetici):
    node --experimental-transform-types scripts/cross-ai-baseline.mjs NUOVO_BASELINE.json
    node --experimental-transform-types scripts/pilot-review.mjs plan NUOVO_PIANO.json
    node --experimental-transform-types scripts/pilot-review.mjs intake REPORT.json CANDIDATE.json BASELINE.json NUOVO_PREFISSO

Conservare .private-manifests.json separato dai revisori. In caso di pilot
parziale, rivedere le risposte realmente valide senza considerare coperti
gli altri casi. Esito tecnico COMPLETE non equivale a qualità.
H-02 e NOT_AUTHORIZED invariati. Nessun uso di dati reali.
