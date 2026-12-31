// Shared catalogue recovered from the original Knowledge page. Bibliographic
// entries and clinical evidence have not been independently reviewed; no treatment
// protocols or automatic psychological classifications are enabled.
export type FrameworkKnowledge = {
  id: string;
  name: string;
  acronym?: string;
  description: string;
  authors: string[];
  concepts: string[];
  usage: string;
  limits: string;
  sources: string[];
  reference?: { title: string; url: string; checkedOn: string };
  family?: string;
  educationalOnly?: boolean;
};

export const FRAMEWORK_KNOWLEDGE: FrameworkKnowledge[] = [
  {
    id: "cbt",
    name: "Lente cognitivo-comportamentale",
    acronym: "CBT",
    description:
      "Modello che osserva come pensieri, emozioni e comportamenti si influenzano reciprocamente, riconoscendo ricorrenze nel racconto personale.",
    authors: ["Aaron T. Beck", "Albert Ellis", "Judith S. Beck"],
    concepts: [
      "Triangolo cognitivo (pensieri-emozioni-comportamenti)",
      "Distorsioni cognitive",
      "Ristrutturazione cognitiva",
      "Esperimenti comportamentali",
    ],
    usage:
      "Impiego ipotizzato: usare questa cornice come lente descrittiva per nominare pattern di pensiero ricorrenti emersi nei testi.",
    limits:
      "Privilegia un livello cognitivo-comportamentale. Può risultare meno adatto quando emergono temi profondi di trauma, attaccamento o sofferenza relazionale prolungata.",
    sources: [
      "Beck, A. T. (1979). Cognitive Therapy of Depression.",
      "Hofmann, S. G. et al. (2012). The Efficacy of Cognitive Behavioral Therapy: A Review of Meta-analyses.",
    ],
  },
  {
    id: "dbt",
    name: "Dialectical Behavior Therapy",
    acronym: "DBT",
    description:
      "Cornice che integra accettazione e cambiamento, utile per descrivere abilità di osservazione, pausa e scelta intenzionale.",
    authors: ["Marsha M. Linehan"],
    concepts: [
      "Mindfulness",
      "Tolleranza del disagio",
      "Regolazione emotiva",
      "Efficacia interpersonale",
    ],
    usage:
      "Impiego ipotizzato: richiamare questa cornice quando il materiale parla di intensità emotiva, pause e scelte relazionali.",
    limits:
      "Questa pagina è informativa: Hu-Mind non propone percorsi strutturati né sostituisce supporti professionali.",
    sources: [
      "Linehan, M. M. (1993). Cognitive-Behavioral Treatment of Borderline Personality Disorder.",
      "Linehan, M. M. (2014). DBT Skills Training Manual (2nd ed.).",
    ],
  },
  {
    id: "act",
    name: "Acceptance and Commitment Therapy",
    acronym: "ACT",
    description:
      "Sviluppa la flessibilità psicologica: stare in contatto con l'esperienza presente e agire in coerenza con i propri valori.",
    authors: ["Steven C. Hayes", "Kelly G. Wilson", "Kirk D. Strosahl"],
    concepts: [
      "Defusione cognitiva",
      "Accettazione",
      "Valori personali",
      "Azione impegnata",
      "Sé come contesto",
    ],
    usage:
      "Impiego ipotizzato: richiamare ACT per leggere il rapporto tra valori dichiarati e scelte quotidiane, e per riconoscere strategie di evitamento esperienziale.",
    limits:
      "Lavora su processi e non su contenuti. Le osservazioni in chiave ACT richiedono materiale narrativo sufficiente sul piano dei valori e dell'azione.",
    sources: [
      "Hayes, S. C., Strosahl, K. D., Wilson, K. G. (1999). Acceptance and Commitment Therapy.",
      "Harris, R. (2009). ACT Made Simple.",
    ],
  },
  {
    id: "adhd",
    name: "Cornice ADHD-Informata",
    description:
      "Lente educativa che considera funzioni esecutive, regolazione dell'attenzione, percezione del tempo e regolazione emotiva.",
    authors: ["Russell A. Barkley", "Thomas E. Brown", "Edward M. Hallowell"],
    concepts: [
      "Funzioni esecutive",
      "Regolazione dell'attenzione",
      "Percezione del tempo",
      "Iperfocus",
      "Disregolazione emotiva",
    ],
    usage:
      "Impiego ipotizzato: richiamare questa cornice come lente educativa per descrivere pattern di avvio del compito, energia variabile e percezione del tempo.",
    limits:
      "È una lente descrittiva, non una classificazione della persona. Le osservazioni restano materiale per riflettere.",
    sources: [
      "Barkley, R. A. (2015). Attention-Deficit Hyperactivity Disorder: A Handbook for Diagnosis and Treatment.",
      "Brown, T. E. (2013). A New Understanding of ADHD in Children and Adults.",
    ],
  },
  {
    id: "trauma",
    name: "Cornice Trauma-Informata",
    description:
      "Approccio che riconosce l'impatto delle esperienze avverse e privilegia sicurezza, scelta, collaborazione e fiducia.",
    authors: ["Bessel van der Kolk", "Judith Herman", "Stephen Porges"],
    concepts: [
      "Sicurezza percepita",
      "Finestra di tolleranza",
      "Risposte di sopravvivenza",
      "Co-regolazione",
      "Teoria polivagale",
    ],
    usage:
      "Impiego ipotizzato: richiamare la cornice trauma-informata per riconoscere segnali di iper- o ipo-attivazione e per modulare il tono delle proprie domande.",
    limits:
      "Le osservazioni vengono presentate come ipotesi narrative, mai come spiegazioni definitive dell'esperienza.",
    sources: [
      "van der Kolk, B. (2014). The Body Keeps the Score.",
      "Porges, S. W. (2011). The Polyvagal Theory.",
    ],
  },
  {
    id: "attachment",
    name: "Teoria dell'Attaccamento",
    description:
      "Studia il modo in cui i legami precoci modellano gli schemi relazionali e la regolazione affettiva nel tempo.",
    authors: ["John Bowlby", "Mary Ainsworth", "Mary Main"],
    concepts: [
      "Modelli operativi interni",
      "Stili di attaccamento (sicuro, ansioso, evitante, disorganizzato)",
      "Base sicura",
      "Riparazione relazionale",
    ],
    usage:
      "Impiego ipotizzato: richiamare concetti di attaccamento per osservare dinamiche di ricerca di prossimità, gestione della distanza e regolazione nelle relazioni significative.",
    limits: "Gli stili sono tendenze descrittive, non categorie rigide né etichette personali.",
    sources: [
      "Bowlby, J. (1988). A Secure Base.",
      "Mikulincer, M., Shaver, P. R. (2007). Attachment in Adulthood.",
    ],
  },
  {
    id: "emo-reg",
    name: "Regolazione Emotiva",
    description:
      "Insieme di processi attraverso cui le persone influenzano quali emozioni provano, quando le provano e come le esprimono.",
    authors: ["James J. Gross", "Lisa Feldman Barrett"],
    concepts: [
      "Modello processuale della regolazione (Gross)",
      "Granularità emotiva",
      "Rilettura dei pensieri",
      "Soppressione espressiva",
    ],
    usage:
      "Impiego ipotizzato: osservare la varietà del lessico emotivo, la presenza di rivalutazioni e i momenti in cui sembra prevalere la soppressione.",
    limits:
      "Le strategie non sono né buone né cattive in assoluto: il loro valore dipende dal contesto. Hu-Mind non valuta, descrive.",
    sources: [
      "Gross, J. J. (2015). Emotion Regulation: Current Status and Future Prospects.",
      "Barrett, L. F. (2017). How Emotions Are Made.",
    ],
  },
  {
    id: "neuro",
    name: "Neuroscienze Cognitive",
    description:
      "Studio delle basi neurali di attenzione, memoria, decisione, emozione e regolazione del comportamento.",
    authors: ["Antonio Damasio", "Joseph LeDoux", "Stanislas Dehaene"],
    concepts: [
      "Sistemi attentivi",
      "Memoria di lavoro",
      "Circuiti di regolazione emotiva",
      "Errore di predizione",
    ],
    usage:
      "Impiego ipotizzato: richiamare concetti di neuroscienze cognitive come metafore esplicative dei propri ragionamenti, mai come letture cliniche del cervello dell'utente.",
    limits:
      "Le inferenze neuroscientifiche su singole persone sulla base di comportamento sono sempre indirette e approssimative.",
    sources: ["Damasio, A. (2010). Self Comes to Mind.", "LeDoux, J. (2002). Synaptic Self."],
  },
  {
    id: "personality",
    name: "Psicologia della Personalità",
    description:
      "Studio dei tratti, dei pattern motivazionali e delle differenze individuali stabili nel tempo.",
    authors: ["Robert McCrae", "Paul Costa", "Dan P. McAdams"],
    concepts: [
      "Big Five (OCEAN)",
      "Tratti, adattamenti caratteristici, identità narrativa",
      "Stabilità e cambiamento",
    ],
    usage:
      "Impiego ipotizzato: richiamare dimensioni di personalità per descrivere tendenze ricorrenti, evitando di ridurre la persona a un punteggio.",
    limits:
      "I tratti descrivono tendenze medie, non determinano il comportamento. Hu-Mind non somministra test di personalità.",
    sources: [
      "McCrae, R. R., Costa, P. T. (2008). The Five-Factor Theory of Personality.",
      "McAdams, D. P. (2015). The Art and Science of Personality Development.",
    ],
  },
  {
    id: "positive",
    name: "Psicologia Positiva",
    description:
      "Studio scientifico delle risorse personali, dei punti di forza, del benessere e della crescita.",
    authors: ["Martin E. P. Seligman", "Christopher Peterson", "Barbara Fredrickson"],
    concepts: [
      "Forze di carattere (VIA)",
      "Modello PERMA",
      "Emozioni positive ed espansione delle risorse",
      "Significato e scopo",
    ],
    usage:
      "Impiego ipotizzato: richiamare la psicologia positiva per nominare le risorse osservate e bilanciare la lettura, evitando una narrazione centrata solo sulle difficoltà.",
    limits:
      "Il rischio è la 'positività tossica': Hu-Mind cerca di nominare le risorse senza minimizzare la sofferenza.",
    sources: [
      "Seligman, M. E. P. (2011). Flourish.",
      "Peterson, C., Seligman, M. E. P. (2004). Character Strengths and Virtues.",
    ],
  },
  {
    id: "mindfulness",
    name: "Mindfulness basata su evidenze",
    description:
      "Pratiche di attenzione intenzionale e non giudicante al momento presente, presentate qui come riferimenti educativi.",
    authors: ["Jon Kabat-Zinn", "Zindel Segal", "Mark Williams"],
    concepts: [
      "MBSR (Mindfulness-Based Stress Reduction)",
      "MBCT (Mindfulness-Based Cognitive Therapy)",
      "Attenzione focalizzata e monitoraggio aperto",
      "Decentramento",
    ],
    usage:
      "Impiego possibile: ispirarsi a questa tradizione nelle Pause Guidate e nel proporre momenti di osservazione descrittiva, mai prescrittiva.",
    limits:
      "Le pratiche non sono adatte in modo indifferenziato a tutte le situazioni. Hu-Mind le presenta solo come riferimenti descrittivi.",
    sources: [
      "Kabat-Zinn, J. (1990). Full Catastrophe Living.",
      "Segal, Z., Williams, M., Teasdale, J. (2012). Mindfulness-Based Cognitive Therapy for Depression.",
    ],
  },
  {
    id: "psychodynamic",
    name: "Psicodinamica e psicoanalisi",
    family: "Psicodinamica",
    description:
      "Tradizioni che esplorano il significato delle esperienze e delle relazioni, anche attraverso la storia personale.",
    authors: ["Sigmund Freud"],
    concepts: ["Significati personali", "Storia relazionale", "Conflitti narrati"],
    usage: "Descrivere ciò che la persona associa a un'esperienza, se lo desidera.",
    limits:
      "Nessuna interpretazione dell'inconscio, dei meccanismi di difesa o delle cause della sofferenza.",
    sources: ["APA · Different approaches to psychotherapy"],
    reference: {
      title: "APA · Different approaches to psychotherapy",
      url: "https://www.apa.org/topics/psychotherapy/approaches",
      checkedOn: "2026-12-30",
    },
    educationalOnly: false,
  },
  {
    id: "jung",
    name: "Psicologia analitica junghiana",
    family: "Psicodinamica",
    description:
      "Tradizione di Jung che attribuisce rilievo a immagini e simboli nel proprio modello teorico.",
    authors: ["Carl Gustav Jung"],
    concepts: ["Simboli nella teoria", "Individuazione", "Immaginario personale"],
    usage: "Esplorare le associazioni attribuite dall'utente, distinguendo teoria e racconto.",
    limits:
      "I simboli non hanno significati universali accertati; niente archetipi assegnati alla persona, interpretazioni dei sogni o predizioni.",
    sources: ["APA Dictionary · Analytic psychology"],
    reference: {
      title: "APA Dictionary · Analytic psychology",
      url: "https://dictionary.apa.org/analytic-psychology",
      checkedOn: "2026-12-30",
    },
    educationalOnly: false,
  },
  {
    id: "person-centered",
    name: "Approccio centrato sulla persona",
    family: "Umanistica",
    description:
      "Cornice umanistica che attribuisce valore alla prospettiva della persona e a una relazione non direttiva.",
    authors: ["Carl Rogers"],
    concepts: ["Ascolto", "Autonomia", "Comprensione dell'esperienza"],
    usage: "Offrire spazio alle parole e alle preferenze esplicite dell'utente.",
    limits: "HuMind non instaura una relazione terapeutica né giudica l'autenticità della persona.",
    sources: ["APA · Different approaches to psychotherapy"],
    reference: {
      title: "APA · Different approaches to psychotherapy",
      url: "https://www.apa.org/topics/psychotherapy/approaches",
      checkedOn: "2026-12-30",
    },
    educationalOnly: false,
  },
  {
    id: "gestalt",
    name: "Gestalt",
    family: "Umanistica",
    description: "Cornice orientata all'esperienza nel presente e al rapporto con il contesto.",
    authors: [],
    concepts: ["Esperienza presente", "Consapevolezza", "Contesto"],
    usage: "Accogliere una descrizione volontaria del momento.",
    limits: "Niente esperimenti terapeutici, esercizi evocativi o interpretazioni corporee.",
    sources: ["APA Dictionary · Gestalt therapy"],
    reference: {
      title: "APA Dictionary · Gestalt therapy",
      url: "https://dictionary.apa.org/gestalt-therapy",
      checkedOn: "2026-12-30",
    },
    educationalOnly: false,
  },
  {
    id: "existential",
    name: "Prospettiva esistenziale",
    family: "Umanistica",
    description:
      "Tradizione che pone al centro interrogativi sul significato dell'esistenza e sulle scelte personali.",
    authors: [],
    concepts: ["Significato", "Scelte", "Valori"],
    usage: "Esplorare valori e significati scelti dall'utente.",
    limits:
      "Non imporre un senso alla sofferenza o attribuire responsabilità per ciò che non controlla.",
    sources: ["APA · Different approaches to psychotherapy"],
    reference: {
      title: "APA · Different approaches to psychotherapy",
      url: "https://www.apa.org/topics/psychotherapy/approaches",
      checkedOn: "2026-12-30",
    },
    educationalOnly: false,
  },
  {
    id: "systemic",
    name: "Sistemico-relazionale e familiare",
    family: "Relazionale",
    description:
      "Insieme di approcci interessati alle interazioni e ai contesti relazionali, non soltanto al singolo individuo.",
    authors: [],
    concepts: ["Relazioni", "Contesto familiare", "Interazioni"],
    usage: "Rileggere il contesto descritto e i punti di vista esplicitamente narrati.",
    limits:
      "Nessun ruolo familiare assegnato, attribuzione di intenzioni o proposta di intervento familiare.",
    sources: ["APA Dictionary · Family therapy"],
    reference: {
      title: "APA Dictionary · Family therapy",
      url: "https://dictionary.apa.org/family-therapy",
      checkedOn: "2026-12-30",
    },
    educationalOnly: false,
  },
  {
    id: "interpersonal",
    name: "Terapia interpersonale",
    family: "Relazionale",
    description:
      "Approccio clinico focalizzato sulle difficoltà nelle relazioni e sui cambiamenti interpersonali.",
    authors: [],
    concepts: ["Relazioni", "Cambiamenti di ruolo", "Esperienze interpersonali"],
    usage: "Raccogliere le osservazioni personali su una relazione o un cambiamento.",
    limits: "Non somministrare protocolli IPT, valutazioni cliniche o prescrizioni relazionali.",
    sources: ["NHS · Talking therapies"],
    reference: {
      title: "NHS · Talking therapies",
      url: "https://www.nhs.uk/tests-and-treatments/talking-therapies/",
      checkedOn: "2026-12-30",
    },
    educationalOnly: false,
  },
  {
    id: "narrative",
    name: "Approccio narrativo",
    family: "Relazionale",
    description:
      "Tradizione interessata ai racconti delle persone, alle risorse riconosciute e al contesto in cui vivono.",
    authors: ["Michael White", "David Epston"],
    concepts: ["Storie personali", "Contesto", "Valori e risorse"],
    usage: "Offrire un modo ordinato di rileggere una storia senza ridurre la persona al problema.",
    limits: "Nessuna riscrittura forzata, né interpretazione contraria alle parole della persona.",
    sources: ["Dulwich Centre · What is Narrative Therapy?"],
    reference: {
      title: "Dulwich Centre · What is Narrative Therapy?",
      url: "https://dulwichcentre.com.au/what-is-narrative-therapy/",
      checkedOn: "2026-12-30",
    },
    educationalOnly: false,
  },
  {
    id: "mentalization",
    name: "Mentalizzazione",
    family: "Relazionale",
    description:
      "Concetto legato al modo in cui si riflette sugli stati mentali propri e altrui; è alla base del trattamento MBT.",
    authors: [],
    concepts: ["Prospettive", "Incertezza", "Pensieri e sentimenti"],
    usage: "Distinguere osservazioni e ipotesi dichiarate, lasciando spazio al non sapere.",
    limits:
      "Non valutare capacità di mentalizzazione né attribuire stati mentali ad altri; niente protocollo MBT.",
    sources: ["Anna Freud · About MBT"],
    reference: {
      title: "Anna Freud · About MBT",
      url: "https://www.annafreud.org/training/health-and-social-care/mentalization-based-treatments-mbt/mentalization-based-treatment-adults/about-mbt/",
      checkedOn: "2026-12-30",
    },
    educationalOnly: false,
  },
  {
    id: "schema",
    name: "Terapia degli schemi",
    family: "Integrativa",
    description:
      "Modello clinico che studia schemi ricorrenti e bisogni emotivi nel proprio quadro teorico.",
    authors: [],
    concepts: ["Schemi come concetti teorici", "Bisogni emotivi", "Modi nella teoria"],
    usage:
      "Scheda informativa per conoscere il lessico, eventualmente da discutere con un professionista.",
    limits:
      "Non assegnare schemi, modi o etichette; non proporre tecniche esperienziali o trattamento.",
    sources: ["ISST · Schema Therapy Central Concepts"],
    reference: {
      title: "ISST · Schema Therapy Central Concepts",
      url: "https://www.schematherapysociety.org/Schema-Therapy",
      checkedOn: "2026-12-30",
    },
    educationalOnly: true,
  },
  {
    id: "motivational",
    name: "Colloquio motivazionale",
    family: "Integrativa",
    description:
      "Stile di colloquio collaborativo centrato sulle ragioni e sulle scelte espresse dalla persona.",
    authors: ["William R. Miller", "Stephen Rollnick"],
    concepts: ["Motivazioni personali", "Ambivalenza", "Autonomia"],
    usage: "Invitare a chiarire le proprie ragioni senza spingere verso una scelta.",
    limits: "Nessuna manipolazione, pressione al cambiamento o esecuzione del colloquio clinico.",
    sources: ["MINT · Understanding Motivational Interviewing"],
    reference: {
      title: "MINT · Understanding Motivational Interviewing",
      url: "https://motivationalinterviewing.org/node/11216",
      checkedOn: "2026-12-30",
    },
    educationalOnly: false,
  },
  {
    id: "emdr",
    name: "EMDR",
    family: "Trauma · solo informazione",
    description:
      "Approccio clinico strutturato, descritto qui esclusivamente come voce bibliografica.",
    authors: [],
    concepts: ["Approccio professionale", "Ricordi traumatici", "Contesto clinico"],
    usage: "Informazione generale da discutere con un professionista qualificato.",
    limits:
      "HuMind non guida EMDR, stimolazione bilaterale, rievocazione del trauma o rielaborazione autonoma.",
    sources: ["NHS · Talking therapies"],
    reference: {
      title: "NHS · Talking therapies",
      url: "https://www.nhs.uk/tests-and-treatments/talking-therapies/",
      checkedOn: "2026-12-30",
    },
    educationalOnly: true,
  },
  {
    id: "logotherapy",
    name: "Logoterapia",
    family: "Umanistica",
    description:
      "Tradizione di psicoterapia interessata alla ricerca di significato e ai valori personali.",
    authors: ["Viktor Frankl"],
    concepts: ["Senso personale", "Valori", "Scelte"],
    usage: "Riflessione facoltativa su ciò che l'utente considera significativo.",
    limits: "Nessun obbligo di trovare significato nella sofferenza; nessuna tecnica terapeutica.",
    sources: ["APA Dictionary · Logotherapy"],
    reference: {
      title: "APA Dictionary · Logotherapy",
      url: "https://dictionary.apa.org/logotherapy",
      checkedOn: "2026-12-30",
    },
    educationalOnly: false,
  },
  {
    id: "compassion",
    name: "Prospettiva della compassione",
    family: "Integrativa",
    description:
      "La terapia focalizzata sulla compassione è un modello integrativo centrato sul concetto di compassione.",
    authors: ["Paul Gilbert"],
    concepts: ["Compassione", "Rispetto di sé", "Relazione con gli altri"],
    usage: "Una domanda facoltativa sul modo in cui l'utente desidera rivolgersi a sé.",
    limits:
      "Niente trattamento, esercizi clinici o attribuzioni di vergogna, trauma o autocritica.",
    sources: ["Compassionate Mind Foundation · What is CFT?"],
    reference: {
      title: "Compassionate Mind Foundation · What is CFT?",
      url: "https://www.compassionatemind.co.uk/what-is-compassion-focused-therapy",
      checkedOn: "2026-12-30",
    },
    educationalOnly: false,
  },
  {
    id: "metacognitive",
    name: "Terapia metacognitiva",
    family: "Cognitiva · solo informazione",
    description:
      "Modello clinico che studia le credenze relative al pensiero e i processi attentivi nel suo quadro teorico.",
    authors: ["Adrian Wells"],
    concepts: ["Metacognizione", "Attenzione", "Modello teorico del pensiero perseverante"],
    usage: "Riferimento informativo da discutere con un professionista.",
    limits:
      "Nessuna valutazione di credenze disfunzionali, protocolli o interventi per interrompere processi mentali.",
    sources: ["Wells · Metacognitive Therapy: Cognition Applied To Regulating Cognition"],
    reference: {
      title: "Wells · Metacognitive Therapy: Cognition Applied To Regulating Cognition",
      url: "https://www.cambridge.org/core/journals/behavioural-and-cognitive-psychotherapy/article/abs/metacognitive-therapy-cognition-applied-to-regulating-cognition/21B378AC7D79825F6D124C78E03162C6",
      checkedOn: "2026-12-30",
    },
    educationalOnly: true,
  },
  {
    id: "developmental",
    name: "Psicologia dello sviluppo",
    family: "Ricerca · solo informazione",
    description:
      "Campo di ricerca sui cambiamenti cognitivi, comportamentali e altri aspetti dello sviluppo lungo l'arco della vita.",
    authors: [],
    concepts: ["Sviluppo lungo l'arco della vita", "Cambiamento", "Contesto"],
    usage: "Riferimento educativo per conoscere il campo, non analisi della persona.",
    limits: "Nessuna valutazione dello sviluppo o inferenza di una fase evolutiva individuale.",
    sources: ["APA Dictionary · Developmental psychology"],
    reference: {
      title: "APA Dictionary · Developmental psychology",
      url: "https://dictionary.apa.org/developmental-psychology",
      checkedOn: "2026-12-30",
    },
    educationalOnly: true,
  },
  {
    id: "social-psychology",
    name: "Psicologia sociale",
    family: "Ricerca · solo informazione",
    description:
      "Studia come la presenza reale, immaginata o rappresentata di altre persone si intreccia con pensieri, vissuti e comportamenti.",
    authors: [],
    concepts: ["Influenza sociale", "Contesto di gruppo", "Relazioni"],
    usage: "Conoscere prospettive sul contesto sociale senza interpretare i singoli rapporti.",
    limits:
      "Non inferire intenzioni altrui, pressione sociale o caratteristiche del gruppo a partire dal diario.",
    sources: ["APA Dictionary · Social psychology"],
    reference: {
      title: "APA Dictionary · Social psychology",
      url: "https://dictionary.apa.org/social-psychology",
      checkedOn: "2026-12-31",
    },
    educationalOnly: true,
  },
  {
    id: "cultural-psychology",
    name: "Psicologia culturale",
    family: "Ricerca · solo informazione",
    description:
      "Esplora i rapporti tra processi psicologici, pratiche culturali, relazioni e contesti sociali.",
    authors: [],
    concepts: ["Cultura e contesto", "Pratiche condivise", "Significati"],
    usage: "Riconoscere la varietà delle prospettive senza supporre norme universali.",
    limits:
      "Nessuna attribuzione di credenze, appartenenza culturale, etnia o valori personali da indizi testuali.",
    sources: ["APA Dictionary · Cultural psychology"],
    reference: {
      title: "APA Dictionary · Cultural psychology",
      url: "https://dictionary.apa.org/cultural-psychology",
      checkedOn: "2026-12-31",
    },
    educationalOnly: true,
  },
  {
    id: "learning-strategies",
    name: "Apprendimento e strategie",
    family: "Ricerca · solo informazione",
    description:
      "Le strategie di apprendimento riguardano il modo di organizzare, associare e recuperare informazioni.",
    authors: [],
    concepts: ["Organizzazione delle informazioni", "Associazioni", "Recupero attivo"],
    usage: "Conoscere esempi generali di strategie, senza prescrivere un metodo a una persona.",
    limits:
      "Non misurare intelligenza, capacità di apprendimento o disturbi specifici; nessun piano di riabilitazione.",
    sources: ["APA Dictionary · Learning strategy"],
    reference: {
      title: "APA Dictionary · Learning strategy",
      url: "https://dictionary.apa.org/learning-strategy",
      checkedOn: "2026-12-31",
    },
    educationalOnly: true,
  },
  {
    id: "motivation-research",
    name: "Motivazione e obiettivi",
    family: "Ricerca · solo informazione",
    description:
      "La ricerca sulla motivazione considera i fattori che orientano le azioni verso obiettivi, compresi interessi personali e influenze esterne.",
    authors: [],
    concepts: ["Motivazione intrinseca ed estrinseca", "Interessi", "Obiettivi"],
    usage:
      "Distinguere concetti generali di motivazione; non confondere con colloquio motivazionale.",
    limits:
      "Non dedurre motivi inconsci o mancanza di volontà; niente pressione, dipendenza o classificazioni.",
    sources: ["APA Dictionary · Motivation"],
    reference: {
      title: "APA Dictionary · Motivation",
      url: "https://dictionary.apa.org/motivation",
      checkedOn: "2026-12-31",
    },
    educationalOnly: true,
  },
  {
    id: "grief-loss",
    name: "Lutto e perdita",
    family: "Conoscenza · solo informazione",
    description:
      "Il lutto può accompagnare perdite significative; le esperienze e le modalità di espressione possono variare tra persone e contesti.",
    authors: [],
    concepts: ["Perdita significativa", "Vissuti individuali", "Espressione del lutto"],
    usage: "Riferimento descrittivo, senza imporre un percorso o tempi prestabiliti.",
    limits:
      "Non valutare lutto complicato, stadi o tempi individuali; nessun intervento di trattamento, il gate H-02 resta indipendente.",
    sources: ["APA Dictionary · Grief"],
    reference: {
      title: "APA Dictionary · Grief",
      url: "https://dictionary.apa.org/grief",
      checkedOn: "2026-12-31",
    },
    educationalOnly: true,
  },
  {
    id: "neurodiversity",
    name: "Neurodiversità e differenze individuali",
    family: "Conoscenza · solo informazione",
    description:
      "La neurodiversità richiama la varietà dei modi in cui le persone pensano, percepiscono, comunicano e apprendono; contesti diversi possono incidere sull'esperienza.",
    authors: [],
    concepts: ["Differenze individuali", "Accessibilità", "Contesti"],
    usage: "Conoscere la diversità delle esperienze senza attribuire identità o diagnosi.",
    limits:
      "Non individuare ADHD, autismo o altre condizioni, né inferire bisogni di supporto o profili personali.",
    sources: ["APA · Supporting Neurodiverse Kids (materiale informativo sul concetto)"],
    reference: {
      title: "APA · Supporting Neurodiverse Kids (definizione descrittiva)",
      url: "https://www.apa.org/pubs/magination/pdf/how-are-you-verity-flyer.pdf",
      checkedOn: "2026-12-31",
    },
    educationalOnly: true,
  },
];

// Explicit requests only. A plain mention of a school is never evidence that
// the user needs it. These are non-clinical questions, not therapy techniques.
const LENSES = [
  {
    id: "cbt",
    aliases: /\b(?:cbt|cognitivo.comportamentale)\b/iu,
    question:
      "Quale parte è ciò che hai osservato direttamente e quale parte è la tua lettura personale?",
  },
  {
    id: "dbt",
    aliases: /\b(?:dbt|dialettico.comportamentale)\b/iu,
    question: "Quali due esigenze vorresti tenere presenti senza doverne negare una?",
  },
  {
    id: "act",
    aliases: /\b(?:act|acceptance and commitment)\b/iu,
    question: "Quali valori personali vorresti tenere presenti in questa situazione?",
  },
  {
    id: "adhd",
    aliases: /\b(?:adhd|funzioni esecutive)\b/iu,
    question: "Quale aspetto concreto del compito o del ritmo vorresti descrivere meglio?",
  },
  {
    id: "trauma",
    aliases: /\b(?:trauma.informat[ao])\b/iu,
    question:
      "Quale aspetto della situazione ti va di raccontare, senza entrare in dettagli che preferisci lasciare fuori?",
  },
  {
    id: "attachment",
    aliases: /\b(?:attaccamento)\b/iu,
    question:
      "Che cosa vorresti raccontare del tuo bisogno di vicinanza o di spazio, se ti riconosci in questa distinzione?",
  },
  {
    id: "emo-reg",
    aliases: /\b(?:regolazione emotiva)\b/iu,
    question: "Quali parole sceglieresti tu per descrivere come hai vissuto quel momento?",
  },
  {
    id: "neuro",
    aliases: /\b(?:neuroscienze cognitive)\b/iu,
    question:
      "Quale aspetto dell'attenzione o della memoria vorresti approfondire a livello informativo?",
  },
  {
    id: "personality",
    aliases: /\b(?:psicologia della personalità|identità narrativa)\b/iu,
    question:
      "Quale tratto del tuo racconto vorresti descrivere con le tue parole, senza assegnargli un'etichetta?",
  },
  {
    id: "positive",
    aliases: /\b(?:psicologia positiva)\b/iu,
    question:
      "C'è una risorsa che riconosci nella tua esperienza, senza sminuire ciò che è difficile?",
  },
  {
    id: "mindfulness",
    aliases: /\b(?:mindfulness)\b/iu,
    question: "Che cosa desideri osservare del momento presente, se ti va?",
  },
  {
    id: "psychodynamic",
    aliases: /\b(?:psicodinamica|psicoanalisi|freudiana)\b/iu,
    question:
      "Quale significato attribuisci tu a questa esperienza, senza dover trovare una spiegazione nascosta?",
  },
  {
    id: "jung",
    aliases: /\b(?:junghiana|junghiano|psicologia analitica)\b/iu,
    question:
      "Che cosa significa per te questa immagine o esperienza, se le attribuisci un significato?",
  },
  {
    id: "person-centered",
    aliases: /\b(?:rogersiana|rogersiano|centrata sulla persona|centrato sulla persona)\b/iu,
    question: "Quali parole descrivono meglio la tua esperienza dal tuo punto di vista?",
  },
  {
    id: "gestalt",
    aliases: /\b(?:gestalt(?:ica)?)\b/iu,
    question: "Che cosa vorresti descrivere di questo momento, senza doverlo cambiare?",
  },
  {
    id: "existential",
    aliases: /\b(?:esistenziale)\b/iu,
    question: "Che cosa conta per te in questa scelta, anche se non tutto dipende da te?",
  },
  {
    id: "systemic",
    aliases: /\b(?:sistemico.relazionale|sistemica.relazionale|sistemica|familiare)\b/iu,
    question: "Quale elemento del contesto relazionale vorresti descrivere meglio?",
  },
  {
    id: "interpersonal",
    aliases: /\b(?:ipt|interpersonale)\b/iu,
    question: "Quale aspetto di questa relazione vorresti riuscire a esprimere con più chiarezza?",
  },
  {
    id: "narrative",
    aliases: /\b(?:narrativa|narrativo)\b/iu,
    question: "Quale parte della tua storia vorresti che non andasse persa mentre ne parli?",
  },
  {
    id: "mentalization",
    aliases: /\b(?:mbt|mentalizzazione)\b/iu,
    question: "Che cosa sai direttamente e che cosa rimane incerto dal tuo punto di vista?",
  },
  {
    id: "motivational",
    aliases: /\b(?:motivazionale|colloquio motivazionale)\b/iu,
    question:
      "Quali ragioni riconosci come tue, senza sentirti obbligato a prendere una decisione adesso?",
  },
  {
    id: "logotherapy",
    aliases: /\b(?:logoterapia|logoterapeutica|logoterapeutico)\b/iu,
    question:
      "Che cosa ha significato per te in questa situazione, senza dover attribuire un senso a ogni difficoltà?",
  },
  {
    id: "compassion",
    aliases: /\b(?:compassione|cft|compassionevole)\b/iu,
    question:
      "Come vorresti rivolgerti a te stesso in questo momento, con rispetto per quello che stai vivendo?",
  },
] as const;
export function requestedFrameworkLens(text: string) {
  // Conservative lexical gate: affirmative requests only, no selection from quoted
  // text, negated instructions or ambiguous multi-lens requests.
  if (/["«»“”]|\b(?:non|senza|evita|evitare|rifiuto|anziché|invece di)\b/iu.test(text)) return null;
  const requests = [
    ...text.matchAll(
      /(?:^|[.!?;]\s*)(?:vorrei|voglio|mi piacerebbe|puoi (?:usare|offrire|proporre|darmi)|dammi|proponimi|usiamo|usa)\s+(?:una? |la |il )?(?:lente|prospettiva|riflessione|lettura|spunto)\s+(?:della |del |di |in chiave |secondo la )?/giu,
    ),
  ];
  if (requests.length === 0) {
    const named =
      /^(?:come guarderesti|come leggeresti|come vedresti)\s+[^.!?\n]{1,200}\s+secondo\s+([^.!?\n]{1,100})[?!.]?$/iu.exec(
        text.trim(),
      );
    if (!named) return null;
    const matches = LENSES.filter((lens) =>
      new RegExp("^(?:" + lens.aliases.source + ")$", "iu").test(named[1].trim()),
    );
    if (matches.length !== 1) return null;
    const entry = FRAMEWORK_KNOWLEDGE.find((f) => f.id === matches[0].id && !f.educationalOnly);
    return entry
      ? {
          id: entry.id,
          name: entry.name,
          question: matches[0].question,
          definition: entry.reference ? entry.description : undefined,
        }
      : null;
  }
  if (requests.length !== 1) return null;
  const request = requests[0];
  const remainder = text.slice(request.index + request[0].length);
  const candidates = LENSES.filter((lens) => lens.aliases.test(remainder));
  if (candidates.length !== 1) return null;
  const match = candidates[0];
  if (!new RegExp("^(?:" + match.aliases.source + ")", "iu").test(remainder)) return null;
  // A named but unsupported clinical procedure must not be interpreted as a
  // request for a different lens.
  if (/\b(?:emdr|terapia degli schemi|schema therapy)\b/iu.test(remainder)) return null;
  const entry = FRAMEWORK_KNOWLEDGE.find((f) => f.id === match.id && !f.educationalOnly);
  return entry
    ? {
        id: entry.id,
        name: entry.name,
        question: match.question,
        definition: entry.reference ? entry.description : undefined,
      }
    : null;
}
