# HuMind — Sprint 0: stabilizzazione

Base di lavoro: `c9ecf85df574e1809bc8af0b5e8b9bbfc16cb282` (`main` del 22 settembre 2026). Branch isolata `sprint0/stabilizzazione-2026-12-22`. Nessun merge, deploy, nuovo modello AI, database o servizio a pagamento. Dream Lab resta nel prodotto, MIOS è fuori perimetro.

## Modifiche

- Risolti i tre errori del typecheck completo della chat: tipo della modalità automatica, tipo del ruolo dei messaggi e contesto conversazionale.
- Tipizzato il tooltip di Insight; corretto il solo metadato della lingua (italiano) e aggiunte etichette accessibili al campo e all'invio chat.
- Corretto il bypass del gate delle modalità avanzate: la modalità automatica non entra in Autoanalisi o Specchio senza conferma esplicita nella sessione, il ripristino di una preferenza avanzata richiede nuovamente conferma e la conferma è specifica per profondità. Nessuna inferenza clinica aggiunta.
- Allineata la formattazione del codice al Prettier esistente, separatamente dalla logica. I file MCP auto-generati sono esclusi solo dal formatting perché il generatore ne è proprietario; le altre regole lint restano attive. Nessuna regola semantica disattivata. Restano 8 warning di Fast Refresh già presenti, senza errori bloccanti.
- Introdotta una suite di test runtime con Node 24, senza nuove dipendenze; la fixture di dominio rimane tipizzata e viene ora verificata anche a runtime.
- Sostituito il comando preview non funzionante (Vite cercava `dist/server/server.js`, il build emetteva `.output/server/index.mjs`) con una preview locale del worker compilato e degli asset. Binding simulato, accesso solo loopback. Il target infrastrutturale non è stato cambiato.
- Aggiunta CI GitHub per eseguire le verifiche di codice e build, senza deploy o segreti.

## Gate locale

`npm run check` esegue:

1. `tsc --noEmit`: typecheck app, prima 3 errori.
2. `tsc -p tsconfig.domain-fixtures.json --noEmit`: typecheck fixture.
3. `eslint .`: 0 errori; 8 warning noti.
4. Runtime Node: 12 test eseguiti e superati, 0 fallimenti, 8 TODO esplicitamente non implementati (non vengono conteggiati come successi).
5. `vite build`: compilazione Nitro/Cloudflare worker.
6. `node scripts/smoke-build.mjs`: 10 route applicative HTTP 200, asset compilato servito, route sconosciuta HTTP 404 (12 verifiche).

La preview HTTP locale è stata provata anche su tutte le 10 route e su una route inesistente. I test runtime usano esclusivamente dati sintetici. Il controllo HTTP verifica SSR e asset, non interazione o responsive nel browser; il test del runtime Node non certifica il runtime Cloudflare reale.

## Da verificare domani con browser (rinviato su richiesta)

- Desktop e mobile: Home/intro, navigazione, chat, input, invio, risposta dimostrativa, focus/tastiera e assenza di overflow orizzontale.
- Gate avanzato: rifiuto esplicito, conferma manuale, proposta automatica, ricarica con preferenza avanzata; nessun consenso implicito.
- Diario: nota sintetica dopo refresh, ricerca, comportamento del calendario; non inserire dati personali reali.
- Dream Lab: pagina accessibile, natura WIP esplicita; progettare successivamente la cattura dei sogni nel modello comune.
- Console browser e rendering su viewport 390px/desktop; eventuali warning o problemi vanno registrati prima di proporre merge.
- Verificare esito CI remoto e, quando appropriato, runtime target separato. Non è autorizzato un deploy automatico.

## Sprint successivi: requisiti non ancora soddisfatti

I test TODO sono un registro, non prove di funzionalità:

- Estrazione semantica reale; riconoscimento di segnali urgenti con un gate dedicato e revisione competente.
- Identificativi unici e provenienza dei record, memoria persistente autorizzata, retrieval verificabile nel prompt, controllo dati/consenso.
- Validazione rigorosa dei dati memorizzati, deduplicazione non distruttiva, gestione errori di scrittura ed export/cancellazione.
- Autenticazione e isolamento account, protezione del contenuto sensibile, review utente e analisi/risposte non dimostrative.
- Dream Lab: registrazione del sogno, associazioni personali e collegamenti ipotetici da confermare, senza interpretazioni automatiche presentate come fatti.

**Gate beta:** non utilizzare dati reali finché privacy, safety, affidabilità e controlli clinico-legali appropriati non sono verificati. Non considerare il superamento dello Sprint 0 un'autorizzazione al rilascio o una certificazione di sicurezza.
