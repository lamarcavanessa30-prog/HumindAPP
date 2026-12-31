# HuMind — coda PC e lavoro remoto
Aggiornata il 31/12/2026. Branch sprint2c/seta-2026-12-29, PR #15. Coda
persistente, non processi schedulati: riprenderla quando Vanessa confermerà
PC acceso e disponibilità del browser. Non monitorare il suo dispositivo
o avviare operazioni in autonomia in background. Solo fixture sintetiche,
una scheda di prova, niente dati personali, spese, merge, deploy o beta.

## Cambio strategia approvato
Vanessa riferisce blocchi Ollama su PC personale e aziendale; non
acquistare hardware. Inventario domestico dichiarato (i5-1155G7, 8 GB
RAM, grafica integrata), non verificato in modo indipendente. Nessun
identificativo dispositivo conservato. [SPRINT2B7.md](SPRINT2B7.md).

| ID | Stato | Azione |
| --- | --- | --- |
| CLOUD-01 | ADAPTER PRONTO; PILOT DA ESEGUIRE | Cinque fixture con GPT-OSS 20B :free, chiave dedicata locale, nessuna carta/ricarica, review cieca. |
| CLOUD-02 | IN ATTESA | Solo dopo esito pilot, confrontare candidati gratuiti e completare batch eleggibili (165); 35 safety locali. |
| CLOUD-03 | IN ATTESA | Verificare vincoli provider, contratto privacy, budget e sicurezza prima di un'integrazione runtime/utenti reali. |

## PC — ordine operativo storico e regressioni
| ID | Stato | Azione | Accettazione |
| --- | --- | --- | --- |
| PC-01 | SOSPESO | Inventario Windows in sola lettura (RAM, processore, GPU, spazio disponibile, Node e Ollama). Non cercare file personali, seriali, credenziali o account. | Scegliere modello e quantizzazione sostenibili per la macchina; non presumere risorse o installazioni. |
| PC-02 | SOSPESO | Solo dopo PC-01 e conferma del modello/risorse, installare eventuale runtime Ollama e pesi locali gratuiti, verificare offline, nessun servizio a pagamento. | Node compatibile, modello locale/digest verificati, prova di esecuzione senza accesso Internet; se impossibile, fermarsi. |
| PC-03 | SOSTITUITO DA CLOUD-01 | Pilot bilanciato: 5 fixture (una per ciascuna area generativa) identiche per ogni modello candidato, senza vault; prima scelta Qwen, alternative Gemma o GPT-OSS in base a PC-01. | Struttura, esiti (inclusi errori), tempo per richiesta, risposte da sottoporre a review; nessuna affermazione di qualità prima della review. |
| PC-04 | SOSTITUITO DA CLOUD-02 | Solo dopo pilot, eseguire sui candidati praticabili il campione completo di 165 fixture generative e 35 safety sul gate locale. | Valutazione cieca incrociata di contenuto; confrontare stessi ID, non eliminare errori; bloccare selezione se safety incerta o mancano review. |
| PC-05 | PARZIALE | Scaricare/estrarre un unico pacchetto aggiornato del prototipo, avviare anteprima locale; Edge, desktop e responsive mobile su una scheda con vault sintetico nuovo. | Ripetere flussi 2B e 2C previsti in docs/SPRINT2B.md e docs/SPRINT2C4.md. Verificare che su Mappa mobile Cattura sia in flusso e non copra nodi; su Diario il link focalizzi documento/scambio effettivo, conservi accessi e consensi; tastiera, contrasto, console. |
| PC-06 | PARZIALE | Regressioni note/vault, chat segreta, memoria, Dream Lab, report e download, cancellazione e H-02 per ultimo in sessione di test. | Verificare blocco, riapertura, revoche, eliminazione test secondo autorizzazione, niente contenuto personale, niente chiamate reali di emergenza. Registrare risultati e difetti; non autorizza beta. |

Il pilot Ollama sospeso si eseguirebbe dalla directory del repository con il comando documentato
in SPRINT2B5.md: sostituire TAG realmente installato e un nuovo prefisso.
Eseguire più modelli uno per volta, non fare download autonomi e non usare
--all prima di aver letto il pilot. Il flag --offline-confirmed è un'attestazione
manuale della verifica, non un meccanismo che disconnette il PC.
Tempo stimato dipende dall'hardware e dalle dimensioni dei pesi: nessuna
promessa di completamento in un'ora. Prima controllare risorse.

PC-05 e PC-06 sono indipendenti dalla presenza di Ollama: si possono anticipare
se il download/installazione non è praticabile. Collaudo Edge del 31/12 parziale: vedere verbale SPRINT2D5.md. Riprendere dopo conferma chiusura chat segreta; non toccare altri vault.
Il report di ogni singolo modello resta QA off-app, nessun risultato inserito
nell'archivio utente. Non collegare provider al runtime. Il pilot cloud separato può inviare solo fixture sintetiche esplicitamente autorizzate.

## Attività svolgibili ora anche da telefono
- Verificare CI, correggere codice, scrivere/estendere test e documentazione,
  migliorare la harness QA e l'accessibilità senza modificare il design Seta.
- Preparare modello dati, threat model e test di isolamento account
  (nessun account reale o persistenza remota attivata senza scelta provider
  e autorizzazione); specificare cancellazione, retention, separazione vault.
- Curare Knowledge: fonti verificabili, limiti, distinguere contenuti
  teorici/informativi da interventi clinici; review cieca su materiale
  sintetico, quando revisori disponibili; niente attestazioni di efficacia.
- Preparare onboarding, protocollo beta, metriche aggregate, checklist
  privacy, test di usabilità e piano di rollback. Nessun reclutamento o
  trattamento reale in questa fase.
- La review con altri modelli può essere eseguita da servizi disponibili
  solo su fixture sintetiche, nel budget approvato (attuale 0 €).

## Gate separati, non dipendono solo dal PC
Tre TODO rimangono: qualità semantica del modello reale, isolamento degli
account e persistenza remota, verifica di sicurezza oltre il gate lessicale.
Conformità privacy e destinazione d'uso, qualificazione safety minima
raccomandata prima di utenti reali, qualità UX, revisione del materiale
informativo, scelta/controlli provider. Il collaudo del gate tecnico non è
validazione clinica. Beta non autorizzata. La revisione clinica approfondita
resta post-lancio come da roadmap.

## Verifica della preparazione
CI 82cbd6b: push #59/PR #60 entrambe verdi. Check locale di questa revisione:
144 test eseguiti superati, 0 falliti, 3 TODO; lint 0 errori/8 avvisi
preesistenti; build e smoke worker locale 15/15. Modifiche UI compilate;
focus reale, contrasto e disposizione responsive non verificati a browser
in questa revisione. Pilot testato con adapter mock, non modello reale.
Nuova CI da verificare.

CI build 245bd83: push #71 / PR #72 verdi; 154 PASS, 0 FAIL, 3 TODO.
Verbale Edge in SPRINT2D5.md: tastiera, navigazione mobile, Mappa,
provenienza e revoca positivi; chat segreta parziale per dialogo nativo
che blocca il controllo remoto. Restano da verificare gli altri flussi.

Ripresa Edge (31/12, 245bd83): report/lettera/anno (anteprime),
Dream Lab/consenso/revoca, blocco e riapertura, frase errata e caso
esplicito H-02 superati. Chat segreta assente dall'archivio dopo
riapertura; conferma esplicita ancora non verificata. Console error/warn
vuota, vault QA lasciato bloccato. Limite qualitativo Dream Lab:
evidenza lessicale generica, non valida la semantica. Restano
cancellazione, download fisico e controlli accessibilità/regressioni
descritti in SPRINT2D5; PC-01/02/03/04 ancora in coda.

Pilot cloud R1: Nino riporta HTTP 404 e costo zero al 31/12. R2: modello
z-ai/glm-5.3:free verificato in catalogo pubblico, preflight senza chiave,
cinque fixture fisse e stessi blocchi. In coda la riesecuzione Nino e
review cieca delle risposte; H-02 e beta restano bloccanti.

R3-A: Nino ha riferito 1 risposta reale valida e 429 al secondo caso R2,
spesa dashboard zero. Nuova cadenza minima 60 s dopo ogni risposta,
audit intervalli, nessun retry. In coda un solo pilot controllato;
ricorrere a Groq solo se necessario dopo verifica contratto/quota.
