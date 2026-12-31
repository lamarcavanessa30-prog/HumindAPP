# Sprint 2D.5 — UX e accessibilità · 31/12/2026

Perimetro: rifinitura del ramo Seta, nessuna nuova funzionalità clinica,
nessuna modifica ai dati/safety/consensi né integrazione di account/API.
La direzione visiva approvata resta identica.

## Modifiche
- Salto diretto al contenuto principale come prima azione da tastiera,
  focus esplicito, non interferisce con i link di evidenza del Diario.
- Menu mobile come dialogo modale con nome, descrizione, focus confinato
  tramite Radix, chiusura con Esc e ritorno al pulsante; quando si sceglie
  una destinazione, focus verso il contenuto. A breakpoint desktop il menu
  chiude, per non mantenere un overlay invisibile che blocca la pagina.
- Navigazioni con nome accessibile, stato pagina corrente anche testuale
  nel menu e icone decorative nascoste agli screen reader; bersagli
  navigazione mobile di almeno 44 px di altezza, pulsante menu 44×44;
  margini di scroll per focus vicino alle barre mobili. Non costituisce
  misura effettiva di tutti i target o assenza di sovrapposizioni.
- Messaggi di errore/404 in italiano, rimosso riferimento social Lovable
  non pertinente. Nessuna modifica al gate H-02 o alle risorse di aiuto.

## Contrasti statici (sRGB, coppie piatte di token Seta)
Testo/sfondo 16,47:1; testo secondario/card 9,41:1;
testo/pulsante primario 12,18:1; focus/card 9,78:1;
navigazione attiva 9,35:1. Non include gradienti, trasparenze, immagini,
stati disabilitati, testo sovrapposto o colori della UI effettiva.
Obiettivo WCAG 2.2 AA, non certificazione.
Fonti: https://www.w3.org/TR/WCAG22/ ,
https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html ,
https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum .
44px è scelta più generosa per accessibilità mobile, non dichiarazione
di conformità completa o requisito universale AA.

## Collaudo PC, una scheda, origine isolata (127.0.0.1:43125)
Edge connesso; nessuna anteprima HuMind aperta al primo controllo. Richiede
nuova build estratta e launcher locale attivo. Non usare dati reali.
1. Desktop: prima pressione Tab mostra link salto; Invio sposta il focus
   nel main; verifica outline e prosecuzione Tab. Home, chat e pagina
   successiva; niente regressione nell'accesso al supporto.
2. Mobile 375/390px: menu aperto, nome dialogo, Tab/Shift+Tab restano
   dentro; Esc richiude e restituisce focus al pulsante; navigazione
   interna chiude e focalizza main. Riaprire e passare a desktop:
   nessun blocco della pagina. Verificare larghezza e target,
   sovrapposizioni e ridimensionamento del testo. Ripristinare viewport.
3. Verificare Mappa, Cattura in flusso mobile, link alla nota effettiva
   nel Diario e focussing; verificare flussi 2B/2C e regressioni PC_QUEUE.
4. Nessuna modifica alle preferenze del browser in modo permanente.
   Nessun accesso a vault precedenti. H-02 ultimo, solo scenario sintetico.
   Nessuna chiamata di emergenza reale. Console e anomalie documentate.
5. Con screen reader e contrasto effettivo, verifica separata.
   Non dichiarare WCAG o gate UX chiusi finché non eseguiti.

PC-01 inventario Windows e pilot modello restano in attesa; Edge
non concede accesso diretto a hardware, terminale o file del PC. Anticipare
PC-05/06 come consentito in PC_QUEUE. Nessuna spesa o deploy.

Verifica locale definitiva: 154 PASS, 0 FAIL, 3 TODO, lint 0 errori/8 avvisi, build e smoke 15/15. Nuova CI da confermare.

## Verbale Edge — 31/12/2026, build 245bd83
CI push #71 / PR #72 verdi per la build in prova.
Collaudo effettivo su Edge collegato, una sola scheda sul nuovo origin QA,
fixture sintetica isolata (nessun dato personale).
- PASS: onboarding richiede presa visione e scelta esplicita memoria;
  tre domande facoltative e opzione "Voglio tenere traccia di tutto".
- PASS: alternanza delle due domande Home al ricaricamento; a desktop
  primo Tab sul salto, Invio focalizza MAIN#main-content.
- PASS: viewport 375 px senza overflow orizzontale in Home; menu
  con ruolo dialogo e nome, Tab/Shift+Tab confinati; Esc ripristina
  focus al pulsante. Passaggio a 1024 px chiude il menu.
  Scelta Mappa da menu mobile chiude dialogo e focalizza main.
- PASS: Cattura in flusso (rettangolo verticale 138–186 px, area
  temi da 428 px); tre temi con due date; evidenza selezionata porta
  il focus all'articolo originale del Diario, hash coerente.
- PASS: revoca analisi su una nota lascia la nota nel Diario ma
  toglie i temi Mappa quando rimane una sola data consentita.
- PARZIALE: chat segreta selezionabile, informativa presente, messaggio
  sintetico e risposta locale. La conferma nativa di chiusura blocca
  il controllo remoto (timeout anche alla riconnessione); non è
  dimostrato un difetto applicativo né l'esito della chiusura.
  Richiesta conferma manuale all'utente.
- NON VERIFICATI in questo giro: ripristino viewport, blocco/pulizia
  vault QA, console finale, screen reader, contrasto effettivo,
  ridimensionamento testo, regressioni complete 2B/2C, report,
  Dream Lab, cancellazione e H-02 in questa build su Edge.
Restano aperti PC-05/06 e i gate beta; nessun merge, deploy, spesa
o test su dati reali. Nessun nuovo codice in questo verbale.

## Ripresa del collaudo Edge — 31/12/2026, stessa build 245bd83
Una sola scheda sulla stessa origine QA. Riapertura da archivio bloccato,
con la fixture già creata. Nessun dato reale.
- PASS: 3 note e 0 conversazioni dopo riapertura, il messaggio segreto
  precedente non compare nel Diario. La conferma nativa non è stata
  ripetuta; esito click di chiusura esplicito ancora non verificato.
- PASS: Report e Lettera mensile generano anteprima con esattamente
  1/3 fonti autorizzate; nessuna selezione automatica, nessuna ricorrenza
  multigiorno inventata. Archivio annuale con 2/3 fonti, esclusione
  rispettata e flag dei consensi distinti nel JSON. Download fisico
  non ripetuto in questa sessione.
- PASS: Dream Lab conserva racconto e associazione distinti, senza
  consensi impliciti; autorizzazione esplicita, proposta con riferimento
  alla nota originale, risposta Non pertinente e opzione Annulla;
  dopo revoca nessun sogno autorizzato selezionabile.
  Limite qualitativo: l'unica evidenza lessicale mostrata era il
  prefisso generico "Fixture", non una relazione semantica significativa.
  Non è validazione della qualità del motore; da migliorare nel pilot.
- PASS: blocco, frase errata rifiutata, riapertura con frase corretta.
- PASS: H-02 in chat di sessione su una frase sintetica esplicita:
  risposta di supporto, 112 visibile, privacy e tutte le profondità
  disabilitate; Insight/Report e Dream Lab sostituiti dallo spazio
  di supporto; Diario accessibile con nuovi consensi disabilitati.
  Contatore invariato (4 note, 0 conversazioni); vault bloccato alla fine.
  Nessuna chiamata effettuata. Log Edge error/warn acquisiti: lista vuota.
- NON VERIFICATI: conferma esplicita chiusura chat segreta, H-02 dentro
  chat segreta e casi impliciti in questa sessione, cancellazione definitiva,
  download fisico, screen reader e contrasto effettivo. Il nuovo
  sogno sintetico e le altre fixture restano nel vault di prova bloccato.
  L'override viewport della sessione precedente non è stato verificato.
PC-05/06 avanzati ma ancora parziali. Nessun giudizio clinico,
nessuna beta, merge, deploy, spesa o modifica al codice.
