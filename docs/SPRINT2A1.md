# HuMind — Sprint 2A.1: stabilizzazione dopo collaudo
Base: PR #4, commit `c9ceab8f0f7b7aa338e10787c04a1c793fd2a4ca`. Branch separata; niente merge, deploy, nuove dipendenze, servizi o dati reali. MIOS escluso.

## Correzioni
- Diario: ricerca e selettori Timeline/Calendario in colonna sui viewport piccoli, flex responsive, input con nome accessibile, stati aria-pressed, griglia più compatta. Mese reale dello Sprint 1 preservato.
- Export: preparazione esplicita di un Blob JSON con le sole note del vault attivo e i due consensi; link di download reale in seconda azione, senza click sintetico né revoca dopo un secondo. Anteprima facoltativa consente verifica contenuto; l'URL è revocato alla chiusura, modifica del vault/delle note o navigazione. Stato indica preparazione, mai dichiara che il download è avvenuto. Export in chiaro come prima; nessuna password, nessun invio.
- Modalità automatica: il motore distingue il suggerimento bloccato dal livello effettivo. Offre una sola volta per profondità nella sessione montata, senza aprire automaticamente un dialogo. Rifiuto e annullamento non attivano; dialogo di conferma esplicito, gate per profondità, refresh richiede conferma nuova; gate urgente elimina proposta e disabilita selettori avanzati. Nessun nuovo motore clinico.
- Chat: flex nell'altezza disponibile, header mobile compatto espandibile, area messaggi scrollabile con scorrimento all'ultimo messaggio, composer visibile, tasto invio disabilitato se vuoto, rispetto IME; log e status accessibili. Modali di profondità/cattura tramite Radix già presente, titolo/descrizione, focus iniziale (Annulla per modalità avanzate), gestione Escape e ritorno focus. Bozza Cattura azzerata al cambio vault.
- Navigazione: aria-current, aria-expanded, menu mobile scrollabile.
- Il collaudo precedente aveva mostrato un timeout nel rilevare download; non era prova di bug dell'app. Il nuovo flusso riduce quel rischio e permette verifica esplicita; il download effettivo è da verificare su Edge.

## Retest browser (solo fixture, origine locale separata)
1. 320/390/768 px e desktop: Diario (Timeline, calendario dicembre 31, ricerca), nessun overflow, pulsanti visibili.
2. Chat: composer e messaggi visibili, invio tastiera, controllo profondità espandibile, scorrimento su risposta; dialogo con focus su Annulla, Tab confinato, Escape e ritorno del focus.
3. Fixture lunga dei test di dominio: tre o più messaggi fanno salire a Esplorazione, compare offerta Autoanalisi senza attivazione; rifiuto non ripropone; via manuale richiede conferma; refresh richiede nuovo consenso.
4. Urgenza dichiarativa sintetica: annulla l'offerta, blocca profondità avanzate e salvataggio, risposta visibile senza retrieval.
5. Crea vault QA con due note; prepara export, mostra JSON, verificare solo note del vault attivo, link download e nome, scaricare e controllare file. Chiudendo o bloccando sparisce; modifica note invalida preparazione; vault B non vede A.
6. Cattura: focus textarea, Escape chiude, ripristino focus; verifica accesso tramite tastiera. Nessuna certificazione WCAG o clinica.
7. Dream Lab/Insight/Mappa: non modificare l'architettura, retest regressioni sui consensi separati e associazioni sintetiche.

## Limiti
Rimane un prototipo locale a regole. Questa è la stabilizzazione, non ancora l'evoluzione freudiana/filosofica/spirituale, il backend autenticato o l'AI reale. Il runtime Cloudflare reale, verifica clinico-safety, privacy, sicurezza indipendente, export OS e audit accessibilità restano gate.

`npm run check`: nuova copertura runtime per offerta esplicita non ripetuta, blocco urgente e snapshot JSON. Gli esiti vengono riportati dopo l'esecuzione, non si inferiscono test browser dalla sola compilazione.
