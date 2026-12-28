# Sprint 2A.3a — Documenti personali, 28 dicembre 2026

Perimetro: report per il professionista, lettera mensile, Scarica il mio anno. Nessun provider, account, portale clinico, pagamento, modifica della politica di conservazione chat o cancellazione totale. Solo fixture sintetiche fino ai gate pre-beta.

## Funzionamento

- Insight / Report → I tuoi documenti. Report: periodo a scelta; lettera: mese; anno: archivio JSON compatibile con l'export esistente. Date di registrazione in UTC, dichiarate; non sono necessariamente le date degli eventi.
- Report e lettera: solo note con consenso alle analisi, selezionate esplicitamente per il singolo documento e non escluse. Consenso chat distinto. Nessuna selezione automatica. Una nota salvata dalla chat, non una conversazione di sessione, può essere selezionata. Note con segnali di crisi riconosciuti escluse dall'elaborazione riflessiva.
- Il Diario permette di escludere persistentemente una nota da tutti e tre i documenti o renderla nuovamente selezionabile. L'esclusione si salva cifrata nel vault, non revoca gli altri consensi; il ripristino non conferisce consenso all'analisi. L'export integrale manuale già disponibile nel Profilo resta distinto, non viene cambiato.
- Anno: archivio personale, non analisi. L'utente può selezionare anche note non autorizzate alle analisi, purché non escluse; sono incluse esclusivamente le proprietà note del modello. Nessun dato di sessione, legacy, credenziale, o metadato sconosciuto. Il file è in chiaro; gli export già scaricati non sono richiamabili.
- Report e lettera sono HTML autonomi, leggibili offline e stampabili/salvabili come PDF attraverso il browser; nessun JavaScript, risorsa remota o HTML eseguibile proveniente dal testo della nota. Anteprima con le stesse parole del documento. Nessun invio.
- Le ricorrenze usano il motore lessicale esistente sul solo sottoinsieme selezionato, almeno due date, con citazioni e riferimenti originali. Sogni e associazioni separati, non eventi da svegli. Nessuna inferenza clinica, promessa diagnostica, stima di rischio, orario di terapia o progresso inventato. Lettera personale non generativa; nessun limite commerciale applicato fino alla decisione sul numero di regali.
- Il gate H-02 è verificato prima di generare e scaricare. Vista e URL preparati invalidati al cambio di selezione/periodo, vault, consenso/esclusione, supporto o unmount; ricontrollo della revisione effettiva e contenuto al click del download. Dati non persistiti fuori dal vault salvo download esplicito.

## Test locali
- Otto nuovi test di dominio: selezione/consenso/esclusione/periodo; sogni; fail-closed; mese; anno; escaping HTML; persistenza cifrata; revoca/deletion/stale snapshot.
- npm run check: 81 test PASS, 0 FAIL, 3 TODO già esistenti; typecheck e fixture typecheck verdi, lint 0 errori/8 warning precedenti, build verde e 12/12 smoke HTTP sul worker Node.
- Non è ancora un collaudo browser per la build 2A.3a. La 2A.2 R2 è stata collaudata su Edge e registrata nella PR #6; revisione qualificata minima H-02 e verifica provider restano obbligatorie prima della AI reale/beta.

## Collaudo browser da svolgere (solo sintetico)
1. Aprire un nuovo vault fittizio; salvare 3 note neutre e un sogno con associazione. Dare consenso analisi a 2 note e al sogno; concedere solo chat alla terza. In Insight / Report verificare che nessuna nota sia selezionata. Selezionare un sottoinsieme; anteprima: date/ID/origine, parole esatte; temi solo sul sottoinsieme, nessuna nota non selezionata/solo chat. Scaricare e aprire file HTML in locale per confrontarlo.
2. Escludere persistentemente una nota nel Diario; ricaricare/riaprire: esclusione visibile. Preparare report e lettera; esclusa non compare. Rendi nuovamente selezionabile; consenso analisi immutato.
3. Mese valido/vuoto, anno valido/vuoto. Nell'anno verificare selezione manuale anche della sola nota non autorizzata alle analisi, esclusione mantenuta, JSON scaricato e leggibile, nessuna credenziale.
4. Preparare documento, cambiare periodo e selezione: anteprima scompare. Revoca analisi e cancellazione, blocco e riapertura, attiva spazio di supporto: nessun documento precedente scaricabile. Se esplicitamente autorizzata una seconda scheda temporanea, verificare invalidazione da revisione esterna. Ripristinare una scheda.
5. Mobile 390×844: campi, selezione, anteprima, link nota originale e download utilizzabili, nessun overflow; controllare console. Rimuovere note sintetiche e bloccare vault.
