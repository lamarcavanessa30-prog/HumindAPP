# Sprint 2D.8 — collegamento autenticazione cloud isolato

## Decisione e stato
Supabase Auth + PostgreSQL è il candidato per un ambiente QA europeo separato.
Verificato il listino ufficiale: Free $0/mese, fino a due progetti attivi,
500 MB DB, 50.000 MAU; sospensione dopo una settimana di inattività.
Non è una garanzia di costo/adeguatezza per la produzione. I limiti
avanzati di sessione e i backup richiedono valutazione separata.
Il connettore mostra solo un'organizzazione aziendale (Sheng Hua) con
due progetti estranei a HuMind. Nessun progetto toccato o creato.
Occorre un'organizzazione personale/dedicata e preventivo effettivo $0
prima di creare un progetto QA; nessun piano, carta o spesa autorizzati.

## Implementazione
- `src/lib/accountSession.server.ts`: transport HTTP verso Supabase Auth
  `/auth/v1/user` e controllo indipendente live tramite RPC Data API.
  Nessuna decodifica JWT locale, né identità fornita dal client; solo
  chiave publishable, token bearer, destinazione HTTPS derivata da ref
  validato; rifiuto redirect, timeout condiviso, risposta limitata e
  non cacheabile. Due UUID QA configurati, esclusione anonimi. Nessuna
  registrazione, login UI, refresh, mutazione, memoria, upload o sync.
  L'esito pubblico non contiene ID, email, token o errori provider.
- Worker: POST /api/account/session-check restituisce 503 quando
  non configurato, senza connessione esterna. Non autorizza ulteriori
  operazioni. Solo server bindings espliciti:
  HUMIND_ACCOUNT_SESSION_CHECK=qa-only, HUMIND_QA_SUPABASE_REF,
  HUMIND_QA_SUPABASE_PUBLISHABLE_KEY, HUMIND_QA_ACCOUNT_IDS (2 UUID).
  Nessuna configurazione di produzione aggiunta.
- `docs/cloud/qa-session-identity.candidate.sql`: bozza SQL NON applicata,
  NON migrazione. Definer privato limitato alla sessione del chiamante;
  RPC invoker, grants espliciti, session_id e auth.uid verificati, limite
  12 ore, not_after, ban. Verificare schema/provider e privilegi reali,
  nessun schema privato esposto, advisors e test prima dell'applicazione.
  La sola presenza del record non prova scadenza per ogni policy Auth;
  testare revoca corrente, account sospesi/cancellati e refresh effettivi.
- Test HTTP mock: protocollo, configurazione off, identità non ammessa,
  RPC mancante, revoca, errori, mismatch, origin, richiesta body,
  limite risposta, abort. Worker compilato: configurazione off.
  Non è un test contro Auth o PostgreSQL reali.

## Prossimo gate (solo progetto QA dedicato)
Creare progetto europeo indipendente con costo verificato zero; due
account sintetici pre-provisionati, signup pubblico disabilitato,
verifica schema e grants; applicare migrazione dopo test, run advisors;
eseguire login reale, token errato/scaduto, revoca/logout, account
estraneo e replay. Nessun token nei log. Prima del passaggio a sync:
verifica per operazione e nella stessa transazione con revoca, RLS,
sessioni, rate limiting, cancellazione e retention/backup e ripristino.
L'isolamento remoto, la privacy, H-02 e il pilot R3-A sono ancora aperti;
nessuna beta, merge, deploy, dati personali reali o spesa.

Fonti ufficiali consultate: https://supabase.com/pricing ;
https://supabase.com/docs/guides/auth/sessions ;
https://supabase.com/docs/guides/auth/jwts ;
https://supabase.com/docs/guides/api/securing-your-api ;
https://supabase.com/changelog.md .
