# HuMind — Google Play e beta privata: checklist di rilascio
Aggiornata il 31/12/2026. Documento di preparazione, non autorizzazione alla beta o al lancio. Nessun costo attivato.

## Sequenza: mantenere i gate esistenti
1. Risolvere il pilot cloud: R1 404 e R2 429 riportati da Nino con costi zero; causa specifica del 429 da diagnosticare. Un nuovo avvio controllato, non retry in loop. Se fallisce, catalogo e alternative compatibili con gli stessi vincoli; nessuna modifica del pilot durante l'audit. Cinque fixture esatte, review cieca prima del benchmark esteso 165; H-02 resta aperto.
2. Chiudere sicurezza qualificata, privacy/account/cancellazione server e provider, qualità generativa, QA browser e regressioni. Nessuna beta con dati reali finché i gate non sono superati.
3. Beta privata gratuita: 20–30 adulti, 3–4 settimane (decisione già approvata per quantità/durata; limitazione adulti proposta, da confermare), solo dopo gate. Avviare prima con scenari sintetici; per dati reali servono informativa, gestione incidenti, basi giuridiche, consensi quando richiesti e provider idoneo. Una beta non è una deroga alla sicurezza o alla normativa.
4. Valutare web installabile/PWA prima del pacchetto Android (nessun rifacimento nativo). Repo attuale web: non ci sono manifest PWA, service worker o build Android verificati nella revisione ea32ebf. Confrontare TWA con wrapper Android; TWA richiede dominio HTTPS e associazione Digital Asset Links. Non memorizzare chat o dati sensibili mediante cache/app shell; test offline, vault/origine, segreta, export, deep link, navigazione indietro e revoca. Non produrre o firmare AAB ora.
5. Play Console: chiarire tipo di account prima di iscrizione, verifica identità/contatti, eventuale D-U-N-S, status trader UE e informazioni pubbliche. Google richiede account organizzazione per categorie health (ad es. medical/human subjects research); HuMind ha funzionalità mental/behavioral health anche senza diagnosi. Non dare per garantita l'idoneità di un account personale; chiedere a Google su descrizione funzionale reale. D-U-N-S gratuito se richiesto. Non iscriversi né pagare ora.
6. Preparare bundle AAB, Play App Signing, target Android 16/API 36 o requisito vigente alla data di invio, test dispositivi Android reali. Scheda store, icona, screenshot non inventati, descrizione non clinica, rating, pubblico, contatti, accesso revisori sintetico. Verificare anche requisiti tecnici Android 16 e Google Play al momento dell'invio.
7. App content: Health apps declaration anche per closed testing; valutare categorie effettive (mental and behavioral health in particolare). Informativa privacy pubblica HTTPS e nell'app, Data safety coerente con architettura reale, cancellazione account dall'app e via risorsa web se account creati in app. AI policy: segnalazione risposta AI in-app, no contenuti vietati; procedimento di moderazione/risposta. Ricontrollare tutti i form alla submission. Non spuntare conformità prima di verifica.
8. Se applicabile account personale nuovo dal 13/11/2023: almeno 12 tester iscritti al closed test per 14 giorni consecutivi prima della richiesta di accesso produzione; l'accesso non è automatico. Se account organizzazione, verificare requisiti applicabili. La beta 20–30/3–4 settimane è compatibile in durata e numero con il requisito personale, ma deve avvenire nel track Google e mantenere tester attivi/iscritti; non equivalenza automatica con beta web.
9. Lancio solo dopo esito beta, safety e privacy, decisione fiscale, revisione Play e autorizzazione Vanessa. Nessun pagamento prima. Prova 14 giorni senza carta già decisa; non implementare trial con rinnovo automatico che contraddica la promessa. Valutare accesso gratuito applicativo e acquisto esplicito solo alla fine. Prezzi 8,99 €/mese, 59,99 €/anno, 4,99 €/mese fondatori invariati.

## Requisito funzionale nuovo rilevato: feedback AI
Google Play chiede segnalazione di contenuti generati senza uscire dall'app. Progettare azione discreta “Segnala questa risposta” su output generativi, categoria, consenso sulla trasmissione di testo con anteprima e minimizzazione. Gestione reale delle segnalazioni e ricezione/segnalazione di esito; no finto invio o raccolta automatica delle chat. Chat segreta: nessun invio implicito, l'utente può scegliere esplicitamente cosa segnalare, spiegare che un invio volontario esce dalla sessione; verificare coerenza con promessa di prodotto prima di implementare. In caso di H-02, non interferire con risorse di aiuto. Nessuna implementazione in questo documento.

## Privacy e qualificazione
Non basta chiamare l'app "wellness": destinazione d'uso e comportamenti effettivi devono evitare screening, diagnosi, trattamento o promesse terapeutiche se non si dispone delle necessarie verifiche. La classificazione normativa va verificata; non presumere che disclaimer risolva tutto. Anche un diario non dispositivo medico può contenere dati sulla salute mentale ai sensi del GDPR: valutare art. 6 e 9, DPIA (art. 35 quando applicabile), responsabili/contratti e trasferimenti, retention, cancellazione, sicurezza e trasparenza interazione AI (AI Act art. 50). Revisione clinica approfondita resta post-lancio come da decisione; verifica minima qualificata di sicurezza e conformità prima di persone reali. Controlli incrociati AI utili per QA, non certificazione.

## Costi — registrati, non autorizzati
- Iscrizione Google Play: USD 25 una tantum. Cambio/commissioni al pagamento non stimati. D-U-N-S gratuito se necessario.
- Test tecnici locali e pilot sintetico gratuito: obiettivo 0, nessun acquisto.
- Beta: nessun costo per tester. Costi di inference, hosting, dominio, assistenza, privacy/revisione non determinabili finché provider/volume e requisiti non verificati. Non promettere beta reale a costo zero. Budget e limiti prima di attivare.
- Abbonamenti a rinnovo automatico via Google Play: tariffa pubblicata 15%; 8,99 x 0,85 = 7,64; 59,99 x 0,85 = 50,99; 4,99 x 0,85 = 4,24. Solo simulazione su base prezzi senza imposte, non incasso netto atteso. Verificare trattamento fiscale/IVA, condizioni, commissioni e costi effettivi.
- Nessuna spesa, creazione account, deploy, raccolta dati o integrazione billing.

## Fonti ufficiali verificate
- https://support.google.com/googleplay/android-developer/answer/6112435 (iscrizione)
- https://support.google.com/googleplay/android-developer/answer/13634885 (tipo account)
- https://support.google.com/googleplay/android-developer/answer/10840893 (contatti account)
- https://support.google.com/googleplay/android-developer/answer/14151465 (test)
- https://support.google.com/googleplay/android-developer/answer/14738291 (health declaration)
- https://support.google.com/googleplay/android-developer/answer/13996367 (categorie health)
- https://support.google.com/googleplay/android-developer/answer/16679511 (health policy)
- https://support.google.com/googleplay/android-developer/answer/13985936 (generative AI)
- https://support.google.com/googleplay/android-developer/answer/13327111 (cancellazione account)
- https://support.google.com/googleplay/android-developer/answer/9859455 (review)
- https://support.google.com/googleplay/android-developer/answer/11926878 (target API)
- https://support.google.com/googleplay/android-developer/answer/9842756 (firma)
- https://support.google.com/googleplay/android-developer/answer/112622 (commissioni)
- https://developer.android.com/develop/ui/views/layout/webapps/trusted-web-activities (TWA)
- https://eur-lex.europa.eu/eli/reg/2016/679/oj (GDPR)
- https://eur-lex.europa.eu/eli/reg/2024/1689/oj (AI Act)
