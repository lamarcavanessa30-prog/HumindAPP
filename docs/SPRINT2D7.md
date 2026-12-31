# Sprint 2D.7 — persistenza account/vault cifrati (prova offline)

- Il contratto account/sync esistente rimane invariato. Nessun account reale,
  servizio di autenticazione, endpoint, sincronizzazione UI o provider attivati.
- `src/domain/remoteVaultCrypto.ts`: primitiva Web Crypto non collegata alla UI.
  AES-256-GCM, derivazione PBKDF2-SHA256 (600.000 iterazioni), salt e nonce nuovi
  per snapshot, autenticazione del contesto account/vault/generazione/revisione.
  Il chiamante dovrà selezionare esplicitamente solo dati autorizzati; la
  primitiva non accede da sola a memoria, chat o rete. Non promette cancellazione
  fisica di chiavi e buffer dal runtime.
- `tests/support/durableAccountBoundary.mjs`: database SQLite temporaneo,
  transazioni reali, isolamento per account, sessioni sintetiche, scadenza,
  logout, riautenticazione recente, consenso off per default, revisioni,
  tombstone, revoca e cancellazione account. Solo fixture; non è un IdP e
  non è un adapter di produzione. Non va esposto su HTTP.
- Test con due connessioni intercalate e riapertura del database: isolamento
  di vault omonimi, negazione accesso incrociato, rifiuto contesto/password
  errati e manomissione, conflitti, revoca, cancellazione e sopravvivenza dei
  dati dell'altro account. Nessuna prova di concorrenza realmente simultanea.
  Controllo byte del file SQLite con valori sintetici: non è audit forense,
  prova di assenza assoluta di perdite o di cancellazione da backup.
- Prossimo gate: scelta autorizzata del provider e del piano, autenticazione
  reale, policy per accessi e dati, integrazione client/server, protezioni
  sessione e antiabuso, cancellazione e retention incluse copie/backup e
  provider AI, collaudo E2E e revisione. Nessun dato personale reale.
  H-02 e pilot R3-A restano invariati; nessuna beta, spesa, merge o deploy.
