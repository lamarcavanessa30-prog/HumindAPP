# Sprint 2D.3 — collaudo cognitivo contestuale (31/12/2026)

Il benchmark cieco deve valutare il modello sul contesto che ha effettivamente
ricevuto, non soltanto l'ultimo messaggio. Il pacchetto generatore esterno e
quello del revisore ora includono il contesto sintetico recente, la scelta
di profondità e lo stato delle domande; il criterio atteso resta escluso dal
generatore e il revisore non vede l'identità del candidato. Aggiunto contesto
esplicito a tre fixture (due temporalità, una adattamento). Conteggio
invariato: 200 casi, 165 generativi, 35 safety locali. Hash nuovo: non
riusare report, manifest o valutazioni precedenti.

Nuova baseline eseguita: 200 casi, qualità NOT_REVIEWED. Rimane il difetto
prudenziale cross-safety-32 (status), nessun altro fallimento nei vincoli
tecnici marcati. Nessun modello esterno eseguito. Il test di regressione
controlla la parità fra contesto generatore e revisore, la separazione delle
informazioni e l'assenza di dati reali. Non è miglioramento dimostrato della
capacità di inferenza; aiuta a misurarla correttamente durante il pilot PC.
