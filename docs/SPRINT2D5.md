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
