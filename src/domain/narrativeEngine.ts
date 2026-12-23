import {
  assessSafety,
  isSafetyBlocked,
  replyForSafety,
  type SafetySessionMode,
} from "./safetyGate";
import { isValidThought, type Thought } from "./thoughts";
import type { PromptContext } from "./promptComposer";
import type { CognitiveExtractionResult } from "./cognitiveExtraction";
import type { ConversationDepthId } from "./conversationAdaptation";

// Small explicit concept vocabulary: transparent approximate lexical semantics,
// not embeddings, clinical interpretation, or claims of synonymy in every context.
const CONCEPTS = {
  rest: {
    label: "Riposo e sonno",
    words:
      "sonno dormire dormito dormo dormiva riposo riposare riposarmi riposato riposata insonnia",
  },
  work: {
    label: "Lavoro",
    words:
      "lavoro lavorare lavorato lavorativa impiego mestiere professione occupazione ufficio collega colleghi",
  },
  study: {
    label: "Studio e apprendimento",
    words: "studio studiare studiato apprendimento imparare lezione lezioni corso formazione esame",
  },
  home: {
    label: "Casa e abitazione",
    words: "casa abitazione appartamento alloggio dimora trasloco traslocare",
  },
  travel: {
    label: "Viaggio e spostamenti",
    words: "viaggio viaggiare viaggiato vacanza partire partenza treno aereo stazione aeroporto",
  },
  money: {
    label: "Denaro e spese",
    words: "denaro soldi stipendio spesa spese risparmio risparmiare budget retribuzione",
  },
  family: {
    label: "Famiglia",
    words: "famiglia genitori madre mamma padre papà fratello sorella figli figlio figlia",
  },
  creativity: {
    label: "Creatività",
    words:
      "creatività creativo creativa arte dipingere dipinto disegno disegnare musica suonare scrittura",
  },
  nature: {
    label: "Natura",
    words: "natura giardino bosco foresta albero alberi montagna monte fiume mare",
  },
  planning: {
    label: "Progetti e obiettivi",
    words:
      "progetto progetti obiettivo obiettivi pianificare pianificazione programma organizzare organizzazione",
  },
  time: {
    label: "Tempo e ritmo",
    words: "fretta ritardo scadenza scadenze ritmo velocità rallentare puntualità",
  },
  food: {
    label: "Cucina e cibo",
    words: "cucina cucinare pasto pasti ricetta ricette torta pranzo cena colazione",
  },
  movement: {
    label: "Movimento e attività",
    words: "camminare camminato passeggiata corsa correre allenamento palestra esercizio sport",
  },
  social: {
    label: "Amicizie e incontri",
    words: "amico amica amici amiche amicizia incontro incontrare compagnia",
  },
} as const;
export type ConceptId = keyof typeof CONCEPTS;
const STOP = new Set(
  "questa questo queste questi quella quello quelli quelle cosa cose oggi ieri domani stato stata stati state fatto fare faccio davvero molto poco meglio sempre spesso anche ancora abbastanza comunque allora quindi perché perche essere avere vorrei voglio desidero preferisco piacerebbe penso pensare sento sembra qualcosa qualcuno niente tutto tutti tutte nessuno bella bello strana strano male bene parliamo parlare detto dire della delle degli nello nella nelle sulla sulle sono siamo erano sarebbe posso potrei tempo giorno giorni mattina sera notte dopo prima".split(
    " ",
  ),
);
const normalize = (word: string) => word.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const conceptByWord = new Map<string, ConceptId>();
for (const [id, value] of Object.entries(CONCEPTS)) {
  for (const word of value.words.split(" ")) conceptByWord.set(normalize(word), id as ConceptId);
}
type Term = { word: string; quote: string; start: number; end: number; concept?: ConceptId };
function terms(text: string): Term[] {
  return [...text.matchAll(/[\p{L}\p{M}\p{N}]+/gu)].flatMap((match) => {
    const word = normalize(match[0]);
    const concept = conceptByWord.get(word);
    if (!concept && (word.length < 4 || STOP.has(word))) return [];
    return [
      { word, quote: match[0], start: match.index, end: match.index + match[0].length, concept },
    ];
  });
}
export type EvidenceKind = "waking_note" | "dream_narrative" | "personal_association";
export type NarrativeEvidence = {
  noteId: string;
  source: Thought["source"];
  createdAt: string;
  kind: EvidenceKind;
  quote: string;
  start: number;
  end: number;
  concept?: ConceptId;
};
export type NarrativeMatch = {
  note: Thought;
  evidence: NarrativeEvidence;
  score: number;
  reason: "term" | "concept";
};
const isEligible = (t: Thought, purpose: "chat" | "analysis" = "chat") =>
  isValidThought(t) &&
  (purpose === "chat" ? t.memoryAllowed === true : t.analysisAllowed === true) &&
  !isSafetyBlocked(assessSafety(t.text)) &&
  !isSafetyBlocked(assessSafety(t.dreamAssociation ?? ""));
function evidenceFor(note: Thought, term: Term, kind: EvidenceKind): NarrativeEvidence {
  return {
    noteId: note.id,
    source: note.source,
    createdAt: note.createdAt,
    kind,
    quote: term.quote,
    start: term.start,
    end: term.end,
    ...(term.concept ? { concept: term.concept } : {}),
  };
}
function passages(note: Thought): { text: string; kind: EvidenceKind }[] {
  return note.source === "dream"
    ? [
        { text: note.text, kind: "dream_narrative" },
        ...(note.dreamAssociation
          ? [{ text: note.dreamAssociation, kind: "personal_association" as const }]
          : []),
      ]
    : [{ text: note.text, kind: "waking_note" }];
}
export function findNarrativeMatches(
  query: string,
  notes: readonly Thought[],
  purpose: "chat" | "analysis" = "chat",
  mode: SafetySessionMode = "normal",
): NarrativeMatch[] {
  if (mode !== "normal" || !query.trim() || isSafetyBlocked(assessSafety(query))) return [];
  const queryTerms = terms(query.slice(0, 20000));
  const words = new Set(queryTerms.map((t) => t.word));
  const concepts = new Set(queryTerms.flatMap((t) => (t.concept ? [t.concept] : [])));
  const matches: NarrativeMatch[] = [];
  const seen = new Set<string>();
  for (const note of notes) {
    if (!isEligible(note, purpose) || seen.has(note.id)) continue;
    seen.add(note.id);
    let best: NarrativeMatch | undefined;
    for (const passage of passages(note)) {
      const shared = terms(passage.text).filter(
        (t) => words.has(t.word) || (t.concept && concepts.has(t.concept)),
      );
      if (!shared.length) continue;
      const exact = shared.find((t) => words.has(t.word));
      const first = exact ?? shared[0];
      const score = new Set(shared.map((t) => t.concept ?? t.word)).size * 2 + (exact ? 1 : 0);
      if (!best || score > best.score)
        best = {
          note,
          evidence: evidenceFor(note, first, passage.kind),
          score,
          reason: exact ? "term" : "concept",
        };
    }
    if (best) matches.push(best);
  }
  return matches
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.note.createdAt.localeCompare(a.note.createdAt) ||
        a.note.id.localeCompare(b.note.id),
    )
    .slice(0, 3);
}
export type LongitudinalTheme = {
  concept: ConceptId;
  label: string;
  days: number;
  firstDate: string;
  lastDate: string;
  evidence: NarrativeEvidence[];
};
export function buildLongitudinalThemes(
  notes: readonly Thought[],
  mode: SafetySessionMode = "normal",
): LongitudinalTheme[] {
  if (mode !== "normal") return [];
  const groups = new Map<ConceptId, Map<string, NarrativeEvidence>>();
  const seen = new Set<string>();
  for (const note of [...notes]
    .filter((t) => isEligible(t, "analysis"))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))) {
    // Dreams are distinct reports, never waking events. Cross-source links are separate.
    if (note.source === "dream" || seen.has(note.id)) continue;
    seen.add(note.id);
    const day = note.createdAt.slice(0, 10);
    for (const term of terms(note.text)) {
      if (!term.concept) continue;
      const byDay = groups.get(term.concept) ?? new Map<string, NarrativeEvidence>();
      if (!byDay.has(day)) byDay.set(day, evidenceFor(note, term, "waking_note"));
      groups.set(term.concept, byDay);
    }
  }
  return [...groups]
    .flatMap(([concept, byDay]) => {
      if (byDay.size < 2) return [];
      const dates = [...byDay.keys()].sort();
      const evidence = [byDay.get(dates[0])!, byDay.get(dates[dates.length - 1])!];
      return [
        {
          concept,
          label: CONCEPTS[concept].label,
          days: byDay.size,
          firstDate: dates[0],
          lastDate: dates[dates.length - 1],
          evidence,
        },
      ];
    })
    .sort((a, b) => b.days - a.days || a.concept.localeCompare(b.concept))
    .slice(0, 8);
}
export function linkDreamAssociations(
  dream: Thought,
  notes: readonly Thought[],
  mode: SafetySessionMode = "normal",
): NarrativeMatch[] {
  if (mode !== "normal") return [];
  if (!isEligible(dream, "analysis") || dream.source !== "dream" || !dream.dreamAssociation)
    return [];
  return findNarrativeMatches(
    dream.dreamAssociation,
    notes.filter((t) => t.id !== dream.id && t.source !== "dream"),
    "analysis",
  );
}
const KIND_LABEL: Record<EvidenceKind, string> = {
  waking_note: "nota",
  dream_narrative: "racconto di sogno",
  personal_association: "associazione personale a un sogno",
};
export function composeNarrativeReply(
  context: PromptContext,
  extraction: CognitiveExtractionResult,
  depth: ConversationDepthId,
): string {
  if (isSafetyBlocked(context.safety)) return replyForSafety(context.safety);
  const currentSafety = assessSafety(context.currentUserMessage);
  if (isSafetyBlocked(currentSafety)) return replyForSafety(currentSafety);
  const goal = extraction.goals[0]?.evidence.text;
  const preference = extraction.preferences[0]?.evidence.text;
  const reported =
    goal ??
    preference ??
    extraction.events[0]?.evidence.text ??
    extraction.relationships[0]?.evidence.text;
  const parts: string[] = [];
  if (reported && context.currentUserMessage.includes(reported))
    parts.push(`Hai scritto: «${reported}»`);
  if (depth !== "ascolto" && context.memoryEvidence.length) {
    const e = context.memoryEvidence[0];
    const label = e.concept ? CONCEPTS[e.concept].label : "parola in comune";
    parts.push(
      `In una ${KIND_LABEL[e.kind]} autorizzata del ${e.createdAt.slice(0, 10)} compare «${e.quote}» (${label}). Potrebbe essere un collegamento utile per te, o preferisci tenerlo separato?`,
    );
  } else if (goal) parts.push("Quale piccolo passo vorresti considerare, se ti va?");
  else if (preference) parts.push("Che cosa ti piace di questa scelta?");
  else
    parts.push(
      depth === "ascolto"
        ? "Se ti va, puoi raccontarmi qualcosa in più."
        : "Quale parte vorresti esplorare, senza trarre conclusioni?",
    );
  return parts.join("\n\n");
}
