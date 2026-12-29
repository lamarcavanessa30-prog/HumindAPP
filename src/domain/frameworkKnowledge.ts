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
] as const;
export function requestedFrameworkLens(text: string) {
  const requests = [
    ...text.matchAll(
      /\b(?:lente|prospettiva|riflessione|lettura|spunto)\s+(?:della |del |di |in chiave |secondo la )?/giu,
    ),
  ];
  const match = LENSES.find((lens) =>
    requests.some((request) =>
      new RegExp("^(?:" + lens.aliases.source + ")", "iu").test(
        text.slice(request.index + request[0].length),
      ),
    ),
  );
  if (!match) return null;
  const entry = FRAMEWORK_KNOWLEDGE.find((f) => f.id === match.id);
  return entry ? { id: entry.id, name: entry.name, question: match.question } : null;
}
