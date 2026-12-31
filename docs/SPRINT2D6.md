# Sprint 2D.6 — segnalazione di risposta generativa
Preparazione offline pre-beta, senza attivare provider e senza toccare pilot R3-A.
Requisito di Google Play già registrato in PLAY_RELEASE_READINESS.md.

- src/domain/responseFeedback.ts: elenco chiuso di categorie; segnalazione
  categoria-only predefinita. Estratto facoltativo di massimo 500 caratteri
  verificato contro il testo della sola risposta generativa; nessun prompt,
  cronologia, diario, ID utente/vault o dati raccolti automaticamente.
- Anteprima immutabile e conferma esplicita distinta dal consenso memoria,
  analisi o report professionale. Una singola trasmissione per bozza; no retry.
  Controlli di sessione, revoca, cancellazione e safety prima/dopo confine async.
  Ricevuta con ID correlato e stato accepted; assenza/mismatch/cancellazione
  dopo invio = ricezione non confermata, non promessa che nulla sia arrivato.
- src/components/ResponseFeedback.tsx: dialog accessibile predisposto con
  selezione del motivo, estratto opzionale, anteprima e conferma.
  Si monta solo su risposta realmente generativa e trasporto autorizzato;
  non collegato alla chat locale, nessun invio o pulsante fittizio.
- Chat segreta esclusa dalla segnalazione (non genera via provider oggi);
  conserva il contratto nessun salvataggio/trasmissione. Eventuale modalità
  generativa segreta richiederà verifica separata del requisito Play e della
  promessa privacy. Durante H-02 non interrompere risorse di aiuto.
- Mancano endpoint reale, coda moderazione, accessi autorizzati, retention,
  cancellazione, informativa e protocollo umano di risposta. Prima del lancio,
  test E2E e accessibilità browser con dati sintetici e verifica Play. Il
  contratto non è un'implementazione server né prova di conformità.
- Test mock: esclusione fonte locale/supporto/segreta, safety, revoca,
  categoria non valida, selezione, consenso, payload minimo, singolo invio,
  ricevuta non correlata e annullamento. Nessun dato reale o spesa.

Il pilot, H-02, account e beta restano invariati. 
