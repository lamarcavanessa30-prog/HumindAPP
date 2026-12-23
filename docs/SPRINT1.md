# HuMind — Sprint 1: fondazioni del core

Base: commit Sprint 0 remoto `0ea68aacfb10ac85223c33697130bb50bfd4eb41`. Branch separata `sprint1/core-memoria-2026-12-23`, da integrare solo dopo i gate. Nessun merge, deploy, servizio esterno, nuova dipendenza o scelta definitiva del backend. MIOS escluso; Dream Lab integrato nel modello comune.

## Percorso di prova

- Profilo: crea o riapri un vault con alias fittizio e frase segreta di prova, bloccalo per rimuovere le note dallo stato applicativo.
- Cattura/Diario: conserva esplicitamente le note. Visualizza/rimuovi singole note, autorizza o revoca l'uso in conversazione; il calendario usa le date del mese corrente.
- Chat: messaggi in sessione, mai salvati automaticamente. Ogni messaggio non segnalato può diventare una nota solo tramite un'azione esplicita, con ID del messaggio originale. Risposte locali dimostrative, senza affermazioni su eventi o pattern personali inventati. La ricerca lessicale nel contesto è limitata a tre note autorizzate con provenienza; come riscontro mostra riferimenti alle note individuate, non una risposta generata da esse.
- Dream Lab: registra un sogno e le associazioni dell'autore; insieme diventano una nota con origine dream. Nessuna interpretazione automatica; l'uso in chat richiede autorizzazione dal Diario.
- Profilo: esportazione JSON in chiaro su azione esplicita; rimozione di tutte le note e autorizzazioni del vault previa conferma.

## Confini e decisioni

- Il vault di prova usa Web Crypto (AES-GCM, IV casuale per scrittura, chiave non esportabile derivata da frase segreta via PBKDF2 SHA-256, salt casuale separato per vault; alias associato alla cifratura). Il contenuto si salva nel localStorage cifrato, password e chiave non vengono persistite. Nessun fallback in chiaro. Errori di lettura, credenziali errate, integrità e scrittura non sovrascrivono un vault esistente. Una revisione di sicurezza indipendente rimane necessaria.
- Questo **non è autenticazione né isolamento account di produzione**, non protegge da script malevoli nell'origine o dispositivo compromesso, non offre recupero password, sincronizzazione, backup o garanzia di cancellazione da backup/esportazioni. Alias e presenza dell'archivio sono visibili. Usare una sola scheda: confronto contro modifiche del vault non equivale a transazione atomica multi-tab. Non utilizzare dati personali reali.
- Non è stata migrata o cancellata la chiave legacy `humind.thoughts.v1`: può contenere testo in chiaro, e l'app non la apre più automaticamente. La migrazione/eliminazione consapevole è da progettare prima della beta; non usare un'origine di produzione con dati reali.
- Gate per frasi esplicite urgenti prima dell'estrazione, retrieval e adattamento: forza Ascolto, interrompe suggerimenti/riflessione avanzata e memorizzazione della conversazione per quella vista. Risposta di supporto generica, senza punteggio o diagnosi. **Non è un triage clinico**; falsi positivi e negativi possibili e serve validazione competente. Il gate non deve essere inteso come rilevazione di tutti i rischi.
- Il vecchio scaffolding cognitivo mantiene il repository no-op e i candidati non sono salvati come inferenze. Le note originali autorizzate sono la memoria reale del prototipo; il recupero è lessicale e non semantico. Estrazione AI, provider, autenticazione reale e gestione dati remota non sono implementati.
- Insight, Mappa, Framework, Knowledge e Pause restano con i limiti/dimostrazioni già dichiarati nell'audit. Nessun valore clinico o sicurezza di produzione certificati.

## Test e gate

`npm run check`: typecheck completo, typecheck fixture, lint, test di dominio Node, build Nitro, 12 smoke HTTP/asset in simulazione Node. Tutti i test impiegano dati sintetici. I test TODO non sono conteggiati come successi.

Casi aggiunti: validazione schema; sorgente sogno e default senza consenso; errori di scrittura; ID dei candidate distinti e stabili per evento; recupero limitato al consenso e alla rilevanza; gate urgente; cifratura, passphrase errata, isolamento locale, controllo integrità, collisioni, snapshot modificato, export, revoca e cancellazione dopo riapertura, provenienza senza corrispondenze casuali.

## Browser da verificare in ufficio

Prima completare Sprint 0 sulla PR dedicata, poi usare la branch Sprint 1. In una sola scheda, solo dati sintetici:

1. Profilo: crea vault A, conserva nota nel Diario; ricarica, verifica bloccato; riapri con passphrase corretta. Password errata non apre. Crea B, verifica zero note; torna ad A.
2. Chat: invia senza salvare, verifica che il Diario non sia cambiato; salva una singola nota, verifica ingresso; autorizza e revoca in Diario, cerca una parola distintiva nella chat e verifica i riferimenti; controlla gate avanzati e gate urgente con frase sintetica.
3. Dream Lab: registra sogno e associazioni; verifica fonte e contenuto in Diario; prova autorizzazione esplicita.
4. Esporta JSON, verifica solo note del vault attivo; conferma cancellazione, riapri e verifica nessuna nota. Controlla che l'archivio legacy non sia stato scritto dal nuovo flusso.
5. Mobile 390px / desktop: navigazione, input, dialoghi, stato caricamento, errori, focus, assenza overflow e console. Verificare anche Cloudflare reale in un ambiente separato e autorizzato.

**Non completato il gate beta.** L'identità autenticata, l'infrastruttura server con isolamento verificato, l'AI con prove di origine, la revisione privacy/clinico-safety e i test browser restano condizioni di rilascio. Nessun dato reale.
