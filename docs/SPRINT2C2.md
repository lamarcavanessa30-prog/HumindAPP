# Sprint 2C.2 — Horizon: design, preferenze e posizionamento non clinico

29/12/2026 — Vanessa ha giudicato la prima UX seria, ma troppo poco distintiva. La Home 2C.1 è stata osservata su Edge nell'anteprima locale; mancava l'opzione di scelta "tutto" nel profilo. Iterazione sul codice esistente, senza Lovable, merge, deploy o nuovi servizi.

## Design
- Direzione editoriale: blu inchiostro, avorio caldo, rame, salvia/blu minerale. Sidebar scura; Home con immagine fotografica originale generata per HuMind (arco architettonico, luce calda e orizzonte marino), convertita in WebP locale. Nessuna risorsa fotografica o font esterno.
- Gerarchia: conversazione e Diario in primo piano; Domanda Viva, nota recente e Insight distinti per funzione; Dream Lab e Pause identificabili. Nessuna metrica artificiale, animazione compulsiva o falso dato personalizzato.
- Onboarding con pannello fotografico e opzioni facilmente leggibili. "Voglio tenere traccia di tutto" si aggiunge alle preferenze facoltative: non è salvata nel vault, non autorizza raccolta, memoria, recupero, analisi o report. Rimane possibile non rispondere o saltare.
- Navigazione rapida in basso su mobile (esclusa la chat per non interferire con il composer), menu completo già presente. Stato anteprima e voce Aiuto e sicurezza restano accessibili. Identità e token condivisi anche su Insight, Dream Lab, Diario, Profilo e chat.

## Promessa e destinazione d'uso — decisione di prodotto, da revisionare prima del lancio
HuMind è uno spazio personale di riflessione narrativa e organizzazione volontaria dei propri appunti. L'utente sceglie cosa conservare, recuperare, analizzare come ricorrenza testuale e condividere. Non promette diagnosi, screening clinico, monitoraggio di patologie, valutazione del rischio, prevenzione o trattamento di disturbi, raccomandazioni terapeutiche o sostituzione di professionisti. Non è un servizio di emergenza.
- Report personale: riepilogo osservativo dei testi autorizzati e selezionati con fonti, date e ricorrenze lessicali; scaricabile e condivisibile con chi si desidera, anche un professionista. Nessuna decisione clinica assistita, score o stima del rischio. Non cambiano autorizzazioni e regole di esclusione.
- La presenza di safety gate e risorse di aiuto è cautela non clinica; non presentare H-02 come screening, rilevazione di rischio clinicamente validata, triage o invio di soccorsi.
- Modelli di psicoterapia trattati come riferimenti informativi, non protocolli terapeutici automatici. Dream Lab esplora associazioni dichiarate dall'utente, non formula interpretazioni come fatti.
- La destinazione d'uso deve risultare coerente da funzioni reali, interfaccia, export, store, marketing e documentazione; un disclaimer non basta. Non è una qualificazione regolatoria definitiva, né attestazione di conformità. Revisione effettiva pre-beta e prima di qualsiasi uso reale, incluse privacy e dati sensibili. Eventuali future AI, funzionalità sanitarie o portali professionali impongono rivalutazione.

Fonti primarie consultate il 29/12/2026:
- Regolamento (UE) 2017/745, art. 2(1) e (12), destinazione d'uso e definizione del dispositivo medico: https://eur-lex.europa.eu/eli/reg/2017/745/oj
- MDCG 2019-11 rev.1, giugno 2025, qualificazione e classificazione del software, §3: https://health.ec.europa.eu/system/files/2025-06/mdcg_2019_11_en.pdf
- Nessuna equivalenza automatica tra benessere e assenza di obblighi normativi. Non dichiarare certificazioni, validazioni o conformità non dimostrate.

## Checklist residua
Confronto visivo in Edge su nuova build: onboarding/preferenza tutto senza consensi impliciti, Home, navigazione mobile, chat e Dream Lab, report e export reale su dati sintetici. Verifiche contrasto, tastiera, focus, console, dispositivi e rete, H-02 e revoca come in SPRINT2C.md. Nessun dato reale, nessuna beta prima dei gate. L'anteprima 2C.1 già osservata non equivale a verifica della nuova 2C.2.
