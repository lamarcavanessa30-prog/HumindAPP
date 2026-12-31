# Sprint 2D.4 — Privacy, revoca e cancellazione lato server (31/12/2026)

## Perimetro e stato

Incremento del contratto remoto 2D.1, non attivazione del server. I test
locali 2A.3b (singola nota, vault, legacy, revoca dei documenti e race)
restano invariati. Nessun dato reale, provider, autenticazione, database,
backup, job reale o endpoint introdotto. Nessuna spesa.

Il nuovo `src/domain/privacyErasureContract.ts` è un riferimento di dominio
non collegato al runtime. Una richiesta di cancellazione non equivale a
una cancellazione eseguita: la macchina a stati richiede, per ogni
superficie obbligatoria dello scope, un esito verificato. Non è lecito
convertire un timeout, una risorsa trattenuta o un mancato riscontro in
successo. Un tentativo ha un numero monotono legato all'operazione e alla
superficie; risposte tardive, duplicate, non correlate o con stato
sconosciuto non completano la richiesta. L'esito "verified-removed"
per access-restore-fence/in-flight-work rappresenta la verifica positiva
del blocco e della fine del lavoro, non cancellazione del registro-fence.
Il riepilogo non contiene identità, ID operazione, note, prompt o errori
testuali. Non è una ricevuta pubblica firmata o autenticata.

## Scope e inventario delle superfici

| Richiesta | Dati interessati | Dati da preservare |
| --- | --- | --- |
| Singola nota/conversazione | aggiornare snapshot, rimuovere copie e derivati riconducibili all'elemento e richieste AI correlate | resto del vault, altri utenti |
| Vault | snapshot e derivati di quel vault, richieste correlate | altri vault, account |
| Revoca sync | copie e trattamenti associati alla sincronizzazione revocata | vault locale, account, altri trattamenti separatamente autorizzati |
| Revoca analisi | derivati e richieste di analisi revocate, non la nota sorgente | nota originale, account, consensi distinti |
| Account | identità, sessioni, contenuti, derivati, richieste e copie associate | altri account, export fuori dal controllo dell'app |

Per ogni scope le superfici obbligatorie non possono essere omesse:
barriera accesso/ripristino; conclusione/cancellazione dei job in volo;
snapshot quando pertinenti; derivati; file/cache; log/analytics; backup;
provider AI; identità e sessioni per account. "Assente verificato"
richiede inventario o evidenza di non attivazione, non un flag utente.
Non si elimina indiscriminatamente il contenuto di altri trattamenti:
il futuro adapter deve risolvere scope, proprietà e provenienza prima di
agire. Nel contratto 2D.1 gli snapshot non contengono derivati persistenti;
se questa ipotesi cambia, revoca analisi deve anche aggiornare snapshot
interessati senza eliminare le note. La scansione di testo in chiaro lato
server non è ammessa per gli snapshot cifrati.

## Ordine e blocco ripristini

1. Prima della cancellazione, autorizzazione server e conferma della
   persona, ri-autenticazione per account; identificare target e scope.
   In transazione bloccare nuovi accessi e scritture interessati; revocare
   sessioni account se pertinente; aggiornare generazione/revisione, creare
   job idempotente e tombstone minimo. Questo blocco deve sopravvivere a
   retry, crash, restore e revoche concorrenti. Nessuna dipendenza da
   uno stato locale del browser.
2. Annullare/attendere job in volo, impedire nuovi commit e nuove richieste
   AI per lo scope revocato. Non dichiarare concluso prima del riscontro.
3. Eliminare o sostituire le copie pertinenti, invalidare derivati,
   chiedere rimozione ai provider e verificare esiti e retention.
   Nessun testo nei log di cancellazione. Dati trattenuti per retention,
   eccezioni applicabili o errore sono separati da quelli eliminati,
   con termine, motivazione e procedura da definire prima del lancio.
4. Informare la persona sullo stato effettivo, riprovare fallimenti,
   non promettere la cancellazione di export o screenshot esterni.
   Per account cancellato definire un canale/ricevuta autenticabile
   separato dal login revocato, senza esporre altri account. Non ancora
   implementato.

`mayRestoreSnapshot` è una regola conservativa: il candidato deve
corrispondere esattamente a identità, vault, generazione, revisione e digest
dell'ancora corrente fidata, con account attivo e sync consentita.
Se l'ancora manca, il ripristino automatico non è ammesso. Un backup non
può essere fonte dell'ancora stessa. Dopo rimozione di una nota, uno
snapshot vecchio non può essere ripristinato; dopo revoca o eliminazione
anche il vecchio consenso non può essere ripristinato da un backup.
L'ancora futura è un registro monotono separato dalla copia ripristinata,
con integrità e accesso verificati. Il predicato non calcola digest, non
cancella realmente storage e non fa recovery di dati mancanti. Se si
perde anche il registro, il comportamento protettivo è bloccare restore,
non ricostruire permessi dai backup. Valutare disponibilità e disaster
recovery prima della beta.

## Privacy e requisiti prima di servizi reali

Fonte primaria consultata: [Regolamento UE 2016/679](https://eur-lex.europa.eu/legal-content/IT/TXT/?uri=CELEX%3A32016R0679),
art. 5 (minimizzazione/limitazione conservazione), 7 (revoca), 9 (categorie
particolari, ove applicabile), 12, 17 (cancellazione, con condizioni ed
eccezioni), 19 (comunicazione destinatari con eccezioni), 25, 28, 32.
Non è una valutazione giuridica o attestazione GDPR.

Prima del rilascio, definire titolare, basi giuridiche e finalità,
informativa, valutazione rischi/DPIA ove necessaria, fornitori, DPA,
trasferimenti, inventario dati, termini conservazione, backup e log,
procedure richieste e riscontro, eccezioni e registri minimizzati.
Verificare contrattualmente e tecnicamente il ciclo di vita del provider
AI (inclusi log, richiesta/risposta, cache, eventuali subfornitori).
Se cancellazione/retention o confini del provider non sono verificabili,
il trattamento non viene attivato. Non assumere che API di cancellazione
o zero-retention siano disponibili. Non disattivare H-02 o revoche
privacy per rendere possibile l'integrazione.

## Gate residui

IdP/DB e adapter reali; prove multi-account indipendenti e transazioni;
job durable/idempotenti; inventario e verifica effettiva di copie,
backup, restore e provider; revoca per scope; audit di log e cache;
gestione ricevute senza login; informativa e controllo privacy.
La macchina a stati non prova che il fornitore abbia cancellato dati.
I tre TODO preesistenti (account/persistenza, modello, safety qualificata)
rimangono aperti. Beta non autorizzata.

## Verifica tecnica

Check completo sulla versione definitiva: 154 PASS, 0 FAIL, 3 TODO;
typecheck e build riusciti, lint 0 errori e 8 avvisi preesistenti;
15/15 smoke della build in simulazione Node, non browser/cloud. Cinque
nuovi test di dominio (sequenza, retention, risposte stale, scope, restore).
Formattazione Prettier verificata. CI remota nuova da confermare.
