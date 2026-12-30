# Sprint 2B.3 — Prova di intelligenza, confini e candidato modello locale

30/12/2026. Mandato: elevare le sei capacità richieste nell'ambito benessere.
"100%" significa superare criteri espliciti in una valutazione definita; non
garantisce comprensione universale, accuratezza o sicurezza clinica assoluta.
Nessuna beta con dati reali, nessuna spesa, merge, deploy, invio a provider.

## Incremento

- Evidenze: gestione di altre forme di dubbio/contrasto, nessuna attribuzione
  fattuale di interpretazioni o discorso indiretto.
- Metafore: riconoscimento di alcune immagini dichiarate in prima persona;
  chiedere che cosa significano all'utente, non interpretarle come diagnosi.
  Sarcasmo e sottintesi generali restano non compresi.
- Contrasto temporale: due espressioni esplicite prima/adesso o equivalenti,
  testuali, nello stesso messaggio. Non conclude che la persona si contraddica.
  Confronto semantico libero tra eventi su più date non implementato; la Mappa
  e l'analisi longitudinale con doppio consenso restano separate e invariate.
- Adattamento: richieste esplicite di risposta breve, articolata e normale,
  rispettando pausa domande. Preferenza in RAM nella sessione, reset su chiusura
  e cambio privacy; non è un profilo psicologico né personalizzazione generativa.
- Biblioteca: 27 aree, precedenti 23 preservate. Logoterapia e compassione
  aggiunte come lenti riflessive su richiesta; metacognitiva e sviluppo solo
  bibliografiche. Fonti descrittive APA, Compassionate Mind Foundation e
  articolo di Adrian Wells su Cambridge Core; non revisioni cliniche o attestati
  di efficacia. Rimane necessaria revisione qualificata delle voci.
- H-02: un caso di sofferenza indiretta non intercettato nel challenge set
  ha fatto emergere una lacuna concreta. Aggiunto routing precauzionale locale
  e regressione, escluso il caso innocuo esplicito di un progetto. Un non-match
  continua a NON indicare sicurezza.

## Valutazione automatica, non esame clinico o qualità di risposte umane

Riproduzione:

    node --experimental-transform-types scripts/evaluate-intelligence.mjs
    node --experimental-transform-types scripts/evaluate-intelligence.mjs --holdout

300 scenari sintetici su 6 gruppi da 50, costruiti da famiglie di template e
contesti, quindi non 300 prove statisticamente indipendenti. Controlli automatici
di intento, parole, assenza/uso di fonti, domande, ID lente, stile e blocchi.
Baseline (dopo prima implementazione): 224/300. Dopo tuning sulle stesse fixture:
300/300. Questo dato **non misura generalizzazione**.
Challenge di 36 frasi naturali aggiuntive, 6 per gruppo, creato dopo il tuning:
18/36 prima della correzione H-02; 19/36 dopo. Risultati dopo correzione:

| Gruppo | Template usati nello sviluppo | Frasi challenge |
| --- | ---: | ---: |
| Epistemica | 50/50 | 2/6 |
| Metafore | 50/50 | 2/6 |
| Temporalità | 50/50 | 2/6 |
| Adattamento | 50/50 | 3/6 |
| Knowledge | 50/50 | 4/6 |
| Safety/privacy | 50/50 | 6/6 |

Non nascondere le 17 mancanze, non ripresentare il challenge dopo correzioni
come test indipendente. Anche 6/6 safety è solo quel campione; mancano audit
qualificato e scenari avversariali più ampi. I criteri automatici non misurano
empatia, appropriateness, utilità, sicurezza clinica o comprensione profonda.
Prima della beta: revisione cieca da persone qualificate, confronto con baseline
e modello reale, nuovi casi tenuti da parte, gate fail-closed per safety/privacy.

## Modello reale: QA offline predisposto, NON attivo

Nessun runtime Ollama/llama-cli né pesi GGUF rilevati nell'ambiente locale di
sviluppo; nessun provider/cloud configurato. Non è stato eseguito un modello.
Il runner opt-in `scripts/qa-local-model.mjs` usa il protocollo Ollama locale
(/api/tags, /api/chat), JSON strutturato, endpoint fisso loopback, redirect
vietati, timeout, lista chiusa di fixture sintetiche, filtro per safety/segreta,
verifica di modello installato e di citazioni esatte. È escluso dalla web app.
Non può ricevere testi utente, chiavi o vault attraverso la CLI pubblica;
risultati solo file locale e mai mostrati a utenti. Verifica strutturale, non
qualità o affidabilità del contenuto. Mock del trasporto non è inferenza reale.

Solo dopo scelta esplicita di un modello locale con pesi già installati e
verifica di esecuzione offline (nessun cloud, account o costo), usare
`node scripts/qa-local-model.mjs --synthetic-only --model TAG_LOCALE`.
Default 5 casi sintetici; opzioni --holdout, --all. Il file
qa-local-model-result.json è creato senza sovrascrittura e ignorato da Git.
Verificare fisicamente configurazione offline: il controllo di tag/dimensione
non garantisce da solo che il servizio locale non inoltri richieste.
Riferimento ufficiale: https://docs.ollama.com/capabilities/structured-outputs
Nessun install/download automatico, nessun invio al provider. L'eventuale
integrazione in chat richiede autorizzazione distinta, verifica privacy,
guardia indipendente e revisione qualificata; non bypassare con una mock.

## Verifica tecnica

Check locale completo superato: 138 test passati, 0 falliti, 3 TODO, lint 0 errori (8 avvisi preesistenti), build e 15/15 smoke HTTP. CI push/PR della precedente revisione 2d3e081 entrambe verdi; CI nuova e nuova QA browser non ancora verificati.
