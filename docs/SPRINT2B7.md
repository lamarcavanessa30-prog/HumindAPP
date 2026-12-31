# Sprint 2B.7 — pilot cloud gratuito, solo fixture
Decisione Vanessa: sospendere Ollama dopo problemi di blocco riportati su
entrambi i PC; non richiede nuovo hardware. Prima scelta **OpenRouter,
openai/gpt-oss-20b:free**. Non è il modello commerciale selezionato.
OpenRouter documenta inferenza gratuita per le varianti :free senza
fallback a pagamento o add-on; quota indicativa 50 richieste/giorno
per account non finanziati e 20/minuto. Verificare quota reale nel
proprio account, nessuna ricarica. Il modello non dispone di routing
regionale UE secondo la scheda; solo testi sintetici, no utenti reali.
Alternative future: Groq (piano gratuito da verificare), Gemini,
altri modelli :free specifici. Non usare il router dinamico per confronti
a parità di modello. Nessun provider preso per idoneo ai dati sanitari.
Fonti consultate:
- https://openrouter.ai/openai/gpt-oss-20b:free
- https://openrouter.ai/docs/guides/routing/model-variants/free
- https://openrouter.ai/docs/api_reference/limits
- https://openrouter.ai/docs/guides/routing/provider-selection
- https://openrouter.ai/docs/guides/features/structured-outputs
- https://openrouter.ai/docs/cookbook/administration/usage-accounting
- https://console.groq.com/docs/your-data

## Attuazione
Adapter standalone, non importato dall'app, URL HTTPS fisso, esatta
variante :free, max_price prompt/completion/request = 0, nessun fallback
o tool/plugin, filtro data_collection deny e require_parameters.
Queste restrizioni possono rendere il modello indisponibile; non
rilassarle automaticamente. Filtra nuovamente il payload confrontando
testo, system e schema con il corpus eleggibile locale. Cinque richieste
massimo per esecuzione, no retry, stop su errore HTTP, modello non
corrispondente, risposta incompleta o costo non esplicitamente zero.
Redacted audit (modello, provider, stato HTTP, costo); chiave in memoria
di processo, mai nel repository o nel browser dell'app. Il costo
autodichiarato dal provider non certifica assenza di addebiti; controllare
la pagina usage. No credito, no carta, no ricarica.
Riutilizza schema, evidence, corpus 200 e review già implementati.
I 35 casi safety restano nel gate locale e non sono inviati a provider.
La validazione meccanica non è giudizio semantico o clinico.
Pilot fisso 5 casi, niente --all in questa revisione. Passare alla
campagna completa in batch solo dopo review del pilot e verifica quote;
tenere traccia anche delle risposte mancanti e dei fallimenti.
Nessuna AI integrata in chat o Dream Lab, nessun account beta, no deploy.

## Attivazione manuale del pilot
Account OpenRouter gratuito senza metodo di pagamento/credito; creare
chiave dedicata QA, non inviarla in chat. Usare launcher locale Windows
che richiede la chiave in input mascherato, non la salva, la cancella
dalla variabile di processo al termine. Node 24 già usato per anteprima.
Il file report contiene solo risposte sintetiche e audit; caricarlo in
chat per review; non caricare chiavi. In assenza di chiave non chiamare
alcun endpoint. Verificare il costo nella dashboard dopo il pilot.
La scheda privacy del modello e il filtro provider non garantiscono
conformità per dati reali: requisiti contrattuali, retention, cancellazione,
localizzazione, accesso e consenso da valutare prima di beta.

## Verifica tecnica
Check completo: 155 PASS, 0 FAIL, 3 TODO; lint 0 errori/8 avvisi
preesistenti; build e smoke locale 15/15. Test mock verifica payload
fisso, safety esclusa, prezzo limite, errore/costo assente/nonzero,
quota HTTP 429, mismatch, troncamento, cap 5 e nessun retry.
Pacchetto indipendente verificato in estrazione e rifiuto senza chiave
su Node 24. Launcher Windows non eseguito in questo ambiente; nessuna
chiamata autentica, nessun addebito e nessun risultato generativo reale.

## R2 — 31/12/2026, sostituzione del modello
Report Nino ore 19:16 CET: primo POST HTTP 404, 1 tentativo, 0 risposte
valide; dashboard riferita $0.00; rilascio NOT_AUTHORIZED. Il catalogo
pubblico consultato nuovamente senza chiavi (489 voci) non contiene più
openai/gpt-oss-20b:free; contiene z-ai/glm-5.3:free con prezzi prompt e
completion pari a zero, text/text, response_format e structured_outputs.
Endpoint pubblico della variante: Decart, prezzo zero. Disponibilità
effettiva sotto le restrizioni di routing e qualità non ancora testate.
R2 blocca il modello sul nuovo ID e fa GET del catalogo senza credenziali
prima del primo POST, con verifica esatta di ID/prezzi/parametri, altrimenti
zero POST, audit catalogo separato. Nessun fallback. Reasoning low per
ridurre rischio di troncamento entro limite invariato 1800 token.
Il filtro ora accetta solo i cinque casi pilot esatti, anche a livello
di adapter. I limiti di costo, dati, timeout, chiave e release restano.
Riesecuzione in ambiente Nino con chiave dedicata già attiva; solo
fixture sintetiche. H-02 aperto, nessuna autorizzazione beta.

## R3-A — pilot cadenzato, 31/12/2026
Nino riferisce secondo run R2: primo caso valido, HTTP 200 Decart, costo
0, 7,9 s; secondo HTTP 429 a circa 1 s; stop; dashboard 1 richiesta,
422 token, $0.00. Diagnosi riferita: quota chiave intatta e routing
privacy funzionante sul primo caso; probabile limitazione endpoint
free. R3-A mantiene modello, payload, dati sintetici e tutti i vincoli
R2; attende almeno 60 s misurati da fine POST precedente e verifica
intervallo monotono prima di avviare il successivo. Blocco concorrente,
timer cancellabile, timeout runner 170 s per contenere pausa + POST,
timeout POST invariato 90 s. Audit pauseSincePreviousMs; 4 attese
minime per 5 POST, nessun retry/fallback. Mock copre 5 invii cadenzati,
timer insufficiente (stop prima del secondo), HTTP 429 al secondo
(stop prima del terzo) oltre ai gate precedenti. Nessuna inferenza
reale in questo aggiornamento. Groq candidato alternativo, non attivo:
piano gratuito e trattamento dati vanno verificati prima del suo uso.
Nino solo per esecuzione con chiave in cassaforte. H-02 aperto.
