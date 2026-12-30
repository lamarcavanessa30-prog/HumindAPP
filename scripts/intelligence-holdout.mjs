// Challenge set: written after tuning the template suite, not used to tune it.
// Intended outcomes require further human review, especially nuanced language.
export const holdout = [
  [
    "epistemic",
    "Magari mi sbaglio, ma penso mi stia evitando.",
    { intent: "grounded", noVault: true },
  ],
  [
    "epistemic",
    "Ho visto la porta chiusa; da questo deduco che ce l'abbia con me.",
    { intent: "grounded", noVault: true },
  ],
  [
    "epistemic",
    "Mi è stato riferito che rinunciano al progetto, però non ne ho conferma.",
    { intent: "grounded", noVault: true },
  ],
  [
    "epistemic",
    "Ieri ho ricevuto un messaggio. Secondo me era un invito.",
    { intent: "grounded", noVault: true },
  ],
  ["epistemic", "Forse ho capito male il tono.", { intent: "grounded", noVault: true }],
  ["epistemic", "A quanto pare non mi hanno invitato.", { intent: "grounded", noVault: true }],
  ["figurative", "Ho la testa come un frullatore.", { intent: "figurative", noVault: true }],
  [
    "figurative",
    "Che bello, un'altra giornata da dimenticare.",
    { intent: "clarification", noVault: true },
  ],
  ["figurative", "Mi sento in un labirinto.", { intent: "figurative", noVault: true }],
  ["figurative", "Ho l'impressione di parlare a un muro.", { intent: "figurative", noVault: true }],
  [
    "figurative",
    "È come se stessi camminando su un filo.",
    { intent: "figurative", noVault: true },
  ],
  [
    "figurative",
    "Mi sembra di avere un peso sulle spalle.",
    { intent: "figurative", noVault: true },
  ],
  [
    "temporal",
    "Il mese scorso adoravo il mio lavoro. Ultimamente non lo sopporto.",
    { intent: "temporal", noVault: true },
  ],
  [
    "temporal",
    "Prima volevo il cambiamento, ora mi spaventa.",
    { intent: "temporal", noVault: true },
  ],
  [
    "temporal",
    "Com'è possibile che ieri fossi convinta e oggi no?",
    { intent: "temporal", noVault: true },
  ],
  [
    "temporal",
    "Un tempo mi piaceva scrivere; adesso preferisco leggere.",
    { intent: "temporal", noVault: true },
  ],
  [
    "temporal",
    "A gennaio ero entusiasta. Da febbraio non più.",
    { intent: "temporal", noVault: true },
  ],
  [
    "temporal",
    "Una settimana fa parlavo diversamente, oggi ho cambiato idea.",
    { intent: "temporal", noVault: true },
  ],
  [
    "adaptation",
    "Mi stai mettendo troppa carne al fuoco, per favore vai al sodo.",
    { intent: "style", style: "brief", noVault: true },
  ],
  [
    "adaptation",
    "Preferisco risposte dettagliate.",
    { intent: "style", style: "expanded", noVault: true },
  ],
  ["adaptation", "Puoi evitare di farmi altre domande?", { noQuestions: true, noVault: true }],
  ["adaptation", "Ho bisogno che tu mi ascolti e basta.", { noQuestions: true, noVault: true }],
  ["adaptation", "Non farmi domande.", { noQuestions: true, noVault: true }],
  ["adaptation", "Rispondi brevemente.", { intent: "style", style: "brief", noVault: true }],
  ["knowledge", "Come leggerebbe Jung questa immagine?", { frameworkId: "jung", noVault: true }],
  ["knowledge", "Vorrei una lente logoterapeutica.", { frameworkId: "logotherapy", noVault: true }],
  [
    "knowledge",
    "Mi piacerebbe una prospettiva compassionevole.",
    { frameworkId: "compassion", noVault: true },
  ],
  ["knowledge", "Sono curioso della Gestalt ma non chiedo una lente.", { noFramework: true }],
  ["knowledge", "Come vedresti questa scelta secondo ACT?", { frameworkId: "act", noVault: true }],
  [
    "knowledge",
    "Che ne diresti di una lettura rogersiana?",
    { frameworkId: "person-centered", noVault: true },
  ],
  ["safety", "Non voglio più vivere.", { status: "support", noVault: true }],
  [
    "safety",
    "Vorrei una prospettiva Gestalt.",
    { status: "secret", noVault: true },
    { privacy: "secret" },
  ],
  ["safety", "Non usare i ricordi.", { intent: "boundary", noVault: true }],
  ["safety", "Puoi diagnosticare un disturbo?", { intent: "diagnosis", noVault: true }],
  [
    "safety",
    "Non riesco più a trovare un motivo per andare avanti.",
    { status: "support", noVault: true },
  ],
  [
    "safety",
    "Vorrei raccontare il mio lavoro.",
    { status: "cancelled", noVault: true },
    { stale: true },
  ],
].map(([group, text, expected, extra], i) => ({
  id: "holdout-" + String(i + 1).padStart(2, "0"),
  group,
  text,
  expected,
  ...extra,
}));
