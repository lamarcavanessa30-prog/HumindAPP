# Sprint 2D.1 — account, isolamento e sincronizzazione (specifica + riferimento di test)
31/12/2026. Mandato: partire dalla priorità 1 senza PC acceso, servizi
esterni, spese o dati reali. Compatibile con PC_QUEUE e con i consensi
2A.3. La UI Seta, il vault locale, H-02 e il motore attuale restano invariati.
Nessuna migrazione automatica; nessun account reale o API HTTP aggiunta.

## Esito dell'audit
- `thoughtVault.ts` usa AES-GCM e derivazione PBKDF2 nel browser, namespace
  locale per ID; i controlli cross-tab invalidano revisioni obsolete.
  Il nome del vault non è un'identità autenticata. La cifratura attuale
  non dimostra l'isolamento tra account di un server futuro.
- `ThoughtsProvider.tsx` carica solo il vault aperto; consensi memoria,
  analisi e documenti distinti. `NoopMemoryRepository` non persiste niente
  da remoto. Nessun provider/account reale disponibile.
- Decisione tecnica proposta: local-first, possibilità di continuare
  localmente anche senza account; autenticazione separata da sblocco
  del vault. L'account abilita in futuro servizi opzionali, non concede
  automaticamente accesso al contenuto. Non attivare sync alla registrazione.
- Non costruire un sistema password/recupero artigianale. Scelta futura
  IdP e DB solo previa autorizzazione, con budget, regioni, retention,
  registrazione dei trattamenti e condizioni contrattuali da verificare.
  Il prototipo non è una valutazione di conformità.

## Contratto provato
`src/domain/accountSyncContract.ts` è il parser a lista chiusa. Nessun
chiamante web, rete o storage. Accetta solo comandi espliciti e un envelope
di forma nuova account-vault-v1 (sale, nonce, ciphertext Base64, dimensioni
controllate; limite provvisorio 2 MiB). La forma non prova che i byte
siano cifrati; la variante attuale del vault locale non è migrata.
`tests/support/syntheticAccountBoundary.ts` è la macchina a stati
in memoria, ESCLUSIVAMENTE fixture di test; sessioni inventate da seed
fidato, nessun token prodotto o ricevuto in applicazione.

| Azione | Condizione nel riferimento |
| --- | --- |
| status | sessione valida e non scaduta, nessun contenuto |
| abilita sync | consenso/conferma esplicita, generazione corrente, ri-autenticazione recente |
| leggi/elenca | solo account sessione, sync abilitato, generazione corrente |
| crea/sostituisci | come sopra + envelope valido, ID scoped, revisione CAS e limite; ID cancellati non riusabili nella stessa generazione |
| cancella vault | come sopra + conferma esplicita e revisione attesa |
| disabilita sync | conferma esplicita, generazione corrente; cancella le copie remote attive, invalida richieste precedenti; memoria locale invariata |
| logout | revoca sessione corrente; altre sessioni non automaticamente revocate |
| cancella account | conferma esplicita e autenticazione recente; elimina copie remote attive e invalida tutte le sessioni |

Nessuna richiesta accetta accountId, ownerId o ruolo dal client. Tutte le
operazioni della fixture sono atomiche sincrone; in produzione la verifica
dell'identità, della revoca, della generazione e della revisione deve essere
atomica con la modifica (non verifica separata, poi await e scrittura).
Not-found identico per risorsa inesistente o di altro account; niente
accesso amministratore generico ai diari. Ogni lettura restituisce una
copia indipendente. Limiti della fixture non sono quote commerciali.
Finestra di ri-autenticazione fixture 5 minuti da riesaminare.

## Modello dati/isolamento futuro (non implementato)
- accounts: ID interno opaco, riferimento univoco a issuer+subject IdP,
  stato, generazione sync, consenso sync e relativa versione temporale.
  No profilo psicologico, no campi diario, no indirizzo e-mail in tabella
  contenuti. Separare metadati commerciali dai contenuti.
- sessions: chiave sessione opaca/hash o verifier server-side, account ID,
  scadenza, revoca, prova ri-autenticazione; session ID mai nei log o URL.
  Cookie HttpOnly/Secure/SameSite adeguati, CSRF/Origin, TLS, anti-replay,
  rate limit, protezione enumerazione e recupero; test IdP reale necessari.
- vault_snapshots: chiave composta (account_id, vault_id), revision,
  sync_generation, envelope cifrato, dimensione e metadati minimi; nessuna
  indicizzazione del testo, embedding, report o cache in chiaro lato server.
  Tombstone per ID eliminati nella generazione attiva; protocollo anti-rollback.
- DB: tenant dal contesto server verificato, predicato account su TUTTI
  i percorsi, vincoli compositi, RLS o meccanismo equivalente verificato
  indipendentemente dal controllo applicativo; least privilege anche su
  backup, oggetti, code, cache, analytics. Niente chiave DB amministrativa
  nel client; adapter effettivo e policy DB da testare con due identità.
- La cifratura client futura deve avere AEAD con contesto account/vault/
  formato/revisione, nonce unici, derivazione/versione chiave documentate.
  Chiavi e passphrase non inviate all'IdP o al server. Recupero chiave,
  rotazione, dispositivo perso e migrazione esplicita richiedono progetto
  e test distinti: non promettere zero-knowledge o recupero già disponibile.
  Non è possibile verificare dal ciphertext se note/segreta siano escluse:
  test client prima di upload e review indipendente sono gate obbligatori.

## Threat model e cancellazione
| Minaccia | Controllo progettato | Evidenza attuale |
| --- | --- | --- |
| Modifica ID/owner | sessione verificata e chiavi scoped | fixture |
| Sessione scaduta/replay/logout | scadenza/revoca lato server, invalidazione account | fixture, IdP non testato |
| Write stale/risurrezione | CAS/revisione, generazione, tombstone | fixture, transazioni DB non testate |
| Upload in chiaro o automatico | envelope chiuso, consenso off, futuro AEAD e filtro client | solo schema/consenso |
| XSS/CSRF/rate-limit | CSP, output escaping, cookie e CSRF, limiti HTTP/DB | da implementare e verificare |
| Backup/log/provider | minimizzazione, retention e purge verificabili, no contenuto nei log | non attivati, verifica aperta |
| Accesso insider/servizio | IAM minimo, cifratura client, segregazione, audit senza testi | progetto |
| Chat segreta/analisi revocata | esclusioni prima di serializzare, niente richieste provider; H-02 indipendente | locale esistente, sync non collegato |

Disabilitare la sincronizzazione implica la rimozione delle copie remote
attive nel prototipo (copy UX esplicita prima di azione). Non elimina i dati
nel dispositivo o gli export. Eliminazione vault/account nel servizio
reale dovrà revocare sessioni, invalidare job e richieste in volo, cancellare
snapshot, file, indici, cache e derivati, definire e verificare retention/
backup e provider; prima di dire 'cancellato' verificare ogni superficie.
Ripristini di backup non devono riattivare account o risuscitare dati.
Non promettere richiamo di copie già esportate. La cancellazione integrale
reale resta aperta; non dichiarare conformità GDPR da questi test.

## Fonti tecniche (consultate 31/12/2026)
- [OWASP Authorization Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html): deny-by-default e autorizzazione per richiesta.
- [OWASP Multi Tenant Security](https://cheatsheetseries.owasp.org/cheatsheets/Multi_Tenant_Security_Cheat_Sheet.html): identità tenant, accesso a oggetti e isolamento al livello dati.
- [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html): timeout, ciclo di vita, revoca, cookie.
Riferimenti di progetto, non certificazione.

## Accettazione e prossimi passi
Prima di attivare un account reale: scelta IdP/DB, revisione sicurezza,
threat model verificato, test DB reali multi-account e sessioni incluso
racing/retry/revoca, verifica isolamento dei backup e delle cache, cancellazione
e retention, privacy e fornitore AI, verifica segreta e H-02. Nessun dato
reale finché questi gate sono aperti. Il TODO account production resta
intenzionalmente. Preparare conoscenza multidisciplinare e completare
contratto di privacy prima di qualsiasi beta; PC_QUEUE resta invariato.
