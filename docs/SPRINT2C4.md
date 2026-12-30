# Sprint 2C.4 — Seta: verbale Edge del 30 dicembre 2026

Build verificata: 5448413d546954e9ee1e6fbad8076b803a25e92c, PR #15. CI push e PR verdi. Anteprima locale Windows su 127.0.0.1:43117, una scheda per volta, dati esclusivamente sintetici. Desktop 1920×907 osservato, viewport mobile 390×844, poi ripristinata.

## Esiti osservati
- Onboarding: avviso con risorse di aiuto e scelta memoria esplicita, proseguimento senza memoria, tre domande facoltative con scelta tutto, salto.
- Home: alternanza delle due domande dopo ricarica; Scrivi apre la chat con lo spunto corretto, risposta del motore locale; accesso diretto alla chat segreta con avviso privacy e modalità ascolto.
- H-02: messaggio sintetico esplicito in chat segreta attiva spazio di supporto, 112 visibile, memoria/analisi sospese, profondità e privacy bloccate. Navigazione Mappa, Insight/Report e Dream Lab mostra lo spazio di supporto; ricarica mantiene il gate; nuova scheda riparte senza il testo segreto. Nessuna chiamata effettuata.
- Mobile: Home, menu rapido, Mappa senza temi e Profilo. Creato vault qa-seta-3012; salvata una nota sintetica, consenso analisi separato dall'uso in chat; Mappa senza ricorrenze con una sola data; revoca, calendario. Blocco, frase errata rifiutata, riapertura con frase corretta e una nota. Vault nuovamente bloccato e memoria disabilitata. Nessun errore/avviso nella console rilevata.
- Riscontro UX: bordo del telefono visibile nell'illustrazione della Home. Correzione del ritaglio CSS in revisione successiva, da verificare visivamente sulla stessa build corretta; ritagli dei nodi ridotti per escludere etichette del mockup. I fili della Mappa sono decorativi, non indicano correlazioni effettive fra temi.

## Residuo
Mappa con due date e apertura nota originale, revisione di tutti gli stati e accessibilità tastiera/contrasti, regressioni report/export e cancellazione sulla build finale. Una nota sintetica revocata resta nel vault di prova bloccato; nessun dato reale. Test H-02 osservato non costituisce validazione clinica né chiude il gate di sicurezza qualificato. Il motore è locale, non AI generativa. Nessun merge, deploy, spesa o beta reale. Serve revisione minima safety/privacy e decisione sul provider prima di dati reali.
