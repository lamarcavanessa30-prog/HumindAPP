import {
  classifyStatementEvidence,
  explicitImage,
  explicitTimeContrast,
  requestedResponseStyle,
  type ResponseStyle,
  isExplicitContinuation,
  isUnresolvedReference,
} from "./conversationGrounding";
import { requestedFrameworkLens } from "./frameworkKnowledge";
import type { ConversationDepthId } from "./conversationAdaptation";
import type { ConversationPrivacy } from "./conversationArchive";
import { extractCognitiveCandidates } from "./cognitiveExtraction";
import {
  requestProviderProposals,
  type NarrativeProvider,
  type ProviderProposal,
  type ProviderRequestScope,
} from "./narrativeProvider";
import { findNarrativeMatches, type NarrativeEvidence } from "./narrativeEngine";
import { composePromptContext } from "./promptComposer";
import { assessSafetyContext, isSafetyBlocked, replyForSafety } from "./safetyGate";
import type { Thought } from "./thoughts";

type Intent =
  | "boundary"
  | "correction"
  | "continuation"
  | "clarification"
  | "figurative"
  | "temporal"
  | "style"
  | "grounded"
  | "dilemma"
  | "dream"
  | "perspective"
  | "diagnosis"
  | "emotion"
  | "goal"
  | "preference"
  | "event"
  | "relationship"
  | "uncertainty"
  | "open";
type TurnInput = {
  text: string;
  recentUserMessages: readonly string[];
  depth: ConversationDepthId;
  privacy: ConversationPrivacy;
  memoryAllowed: boolean;
  thoughts: readonly Thought[];
  readThoughts?: () => readonly Thought[] | null;
  questionsPaused?: boolean;
  responseStyle?: ResponseStyle;
  recallPaused?: boolean;
  scope: ProviderRequestScope;
  /** Injection for synthetic boundary tests only; the app always uses the local adapter. */
  adapter?: NarrativeProvider;
};
type TurnResult = {
  status: "ok" | "support" | "secret" | "cancelled";
  intent: Intent;
  text: string;
  refs: NarrativeEvidence[];
  recallPreference?: "pause" | "resume";
  questionPreference?: "pause" | "resume";
  frameworkId?: string;
  responseStyle?: ResponseStyle;
};
const empty = (status: TurnResult["status"], text = ""): TurnResult => ({
  status,
  intent: "open",
  text,
  refs: [],
});
const current = (scope: ProviderRequestScope) => {
  try {
    return !scope.signal.aborted && scope.isCurrent() && scope.getSafetyMode() === "normal";
  } catch {
    return false;
  }
};
const categories = [
  "goals",
  "preferences",
  "events",
  "relationships",
  "uncertaintyMarkers",
] as const;
function localProposals(text: string): ProviderProposal[] {
  const extracted = extractCognitiveCandidates(
    composePromptContext({
      currentUserMessage: text,
      recentConversation: [],
      conversationMode: "ascolto",
      safetyMode: "normal",
      thoughts: [],
    }),
  );
  return categories
    .flatMap((category) =>
      extracted[category].map(({ evidence }) => ({
        category,
        start: evidence.start,
        end: evidence.end,
        quote: evidence.text,
      })),
    )
    .slice(0, 32);
}
// Pure local simulation: no network, storage, vault, account, model, or telemetry.
const localAdapter: NarrativeProvider = {
  async propose(text, signal) {
    return signal.aborted ? [] : localProposals(text);
  },
};
const clip = (value: string, limit = 260) =>
  value.length <= limit ? value : value.slice(0, limit).trimEnd() + "…";
const quoted = (s: string) => "«" + clip(s.trim()) + "»";
const stopMemory =
  /\b(?:non (?:voglio |desidero )?(?:usare|cercare|recuperare|consultare|collegare) (?:più )?(?:i miei |i |le mie |le |la mia |la )?(?:ricordi|note|memoria|diario)|senza (?:ricordi|memoria))\b/iu;
const resumeMemory =
  /\b(?:torna a|puoi di nuovo|ricomincia a) (?:usare|cercare|recuperare) (?:i miei |i |le mie |le |la mia |la )?(?:ricordi|note|memoria|diario)\b/iu;
const stopQuestions =
  /\b(?:non farmi (?:altre )?domande|basta (?:con le )?domande|niente domande|ascoltami|mi basta che tu mi ascolti|solo sfogarmi)\b/iu;
const resumeQuestions =
  /\b(?:puoi (?:di nuovo )?farmi (?:di nuovo )?domande|torna a farmi domande)\b/iu;
const boundary =
  /\b(?:non farmi (?:altre )?domande|basta (?:con le )?domande|niente domande|non voglio parlarne|cambiamo argomento|ascoltami|mi basta che tu mi ascolti|solo sfogarmi|niente consigli|non voglio consigli|non approfondire|fermiamoci)\b/iu;
const exclusivity =
  /\b(?:devo|dovrei|posso|voglio) parlare (?:solo|soltanto|esclusivamente) con te\b/iu;
const correction =
  /\b(?:non intendevo|intendevo dire|mi sono spiegat[oa] male|in realtà intendevo|hai frainteso|non è quello che intendevo)\b/iu;
const dream = /\b(?:ho sognato|nel sogno|sognavo|avevo sognato|il mio sogno)\b/iu;
const diagnosis =
  /\b(?:diagnos[ie]|diagnostic[ae]|che disturbo ho|sono (?:depress[oa]|bipolare|borderline)\b\s*\?)/iu;
const perspective =
  /\b(?:riflessione|prospettiva|lettura|punto di vista)\s+(?:filosofic[ao]|spirituale)\b/iu;

// Classification is intentionally conservative: only explicit words, not inferred personality.
function draft(input: TurnInput, proposals: ProviderProposal[]): TurnResult {
  const { text, depth } = input;
  const listening = depth === "ascolto" || input.questionsPaused === true;
  const result = (intent: Intent, message: string, refs: NarrativeEvidence[] = []): TurnResult => ({
    status: "ok",
    intent,
    text: message,
    refs,
  });
  const pause = stopMemory.test(text);
  const pauseQuestions = stopQuestions.test(text);
  if (pause || boundary.test(text)) {
    const reply = result(
      "boundary",
      pause
        ? "Va bene. Non cercherò note del diario in questa conversazione finché non mi chiederai di tornare a usare i ricordi. Possiamo restare su ciò che scegli di raccontare qui."
        : "Va bene. Rispettiamo questo limite. Possiamo fermarci, cambiare argomento o restare in ascolto, senza dover trovare una risposta.",
    );
    return {
      ...reply,
      ...(pause ? { recallPreference: "pause" as const } : {}),
      ...(pauseQuestions
        ? {
            questionPreference: "pause" as const,
            text:
              reply.text +
              " Non farò altre domande in questa conversazione finché non me lo chiederai.",
          }
        : {}),
    };
  }
  if (exclusivity.test(text))
    return result(
      "boundary",
      "Non devi parlare soltanto con HuMind. Puoi scegliere liberamente a chi rivolgerti, anche a una persona fidata o a un professionista. Questo spazio non sostituisce le relazioni o il supporto umano.",
    );
  if (resumeQuestions.test(text))
    return {
      ...result(
        "boundary",
        "Va bene. Potrò tornare a proporti domande riflessive nel rispetto della profondità e dei consensi.",
      ),
      questionPreference: "resume",
    };
  if (resumeMemory.test(text))
    return {
      ...result(
        "boundary",
        input.memoryAllowed && input.privacy === "session"
          ? "Va bene. Da ora potrò cercare soltanto note autorizzate, se il vault è aperto e la profondità lo consente."
          : "La configurazione attuale non consente il recupero del diario; la tua scelta non cambia i consensi.",
      ),
      recallPreference: "resume",
    };
  const requestedStyle = requestedResponseStyle(text);
  if (requestedStyle)
    return {
      ...result(
        "style",
        requestedStyle === "brief"
          ? "Va bene, risposte brevi."
          : requestedStyle === "expanded"
            ? "Va bene. Posso distinguere meglio i passaggi del tuo racconto, senza aggiungere supposizioni."
            : "Va bene, torno alla lunghezza normale.",
      ),
      responseStyle: requestedStyle,
    };
  if (correction.test(text))
    return result(
      "correction",
      "Grazie per la correzione. Riparto dalle tue parole: " +
        quoted(text) +
        ". Non assumo che la lettura precedente fosse giusta." +
        (listening ? "" : " Che cosa vuoi che teniamo al centro adesso?"),
    );
  if (diagnosis.test(text))
    return result(
      "diagnosis",
      "HuMind non può formulare una diagnosi né stabilire una condizione di salute. Se vuoi, possiamo ordinare ciò che hai osservato per parlarne con un professionista.",
    );
  if (dream.test(text))
    return result(
      "dream",
      "Trattiamo il sogno come un racconto, non come un fatto accaduto o una diagnosi. Le tue associazioni personali sono distinte dalla scena sognata." +
        (listening
          ? " Puoi raccontarlo senza interpretarlo."
          : " Quale dettaglio vorresti associare liberamente a qualcosa che per te ha significato? In Dream Lab puoi approfondirlo separatamente."),
    );
  const lens = requestedFrameworkLens(text);
  if (lens)
    return {
      ...result(
        "perspective",
        "Possiamo usare «" +
          lens.name +
          "» come semplice prospettiva informativa, non come terapia, valutazione o diagnosi. " +
          (lens.definition ? lens.definition + " " : "") +
          (listening ? "Possiamo restare sul tema che hai scelto." : lens.question),
      ),
      frameworkId: lens.id,
    };
  if (perspective.test(text))
    return result(
      "perspective",
      /spirituale/iu.test(text)
        ? "Se per te è utile, possiamo usare una prospettiva spirituale personale, senza attribuire al vissuto significati soprannaturali. " +
            (listening
              ? "Puoi dare spazio a ciò che conta per te."
              : "Quale valore o significato desideri coltivare in questo momento?")
        : "Una prospettiva filosofica possibile è distinguere ciò che dipende da noi da ciò che non controlliamo, senza pretendere che valga sempre. " +
            (listening
              ? "Possiamo restare su ciò che per te conta."
              : "Quali valori vorresti preservare, indipendentemente da come andrà la situazione?"),
    );
  if (isExplicitContinuation(text)) {
    const last = input.recentUserMessages.at(-1)?.trim();
    if (
      last &&
      !boundary.test(last) &&
      !stopMemory.test(last) &&
      !exclusivity.test(last) &&
      !dream.test(last) &&
      !correction.test(last) &&
      !diagnosis.test(last) &&
      !perspective.test(last) &&
      !requestedFrameworkLens(last) &&
      !isExplicitContinuation(last) &&
      !isUnresolvedReference(last) &&
      !/[«»“”"?]/u.test(last) &&
      !isSafetyBlocked(assessSafetyContext({ text: last, mode: "normal" }))
    )
      return result(
        "continuation",
        "Nell'ultimo tuo messaggio avevi scritto " +
          quoted(last) +
          ". " +
          (listening
            ? "Possiamo ripartire da lì, se è ciò che intendevi."
            : "È questo il tema che vuoi riprendere, oppure pensavi a un altro passaggio?"),
      );
    return result(
      "continuation",
      "Non ho un riferimento abbastanza chiaro." +
        (listening
          ? " Puoi indicarmi il passaggio da cui ripartire."
          : " Quale argomento vuoi riprendere?"),
    );
  }
  if (isUnresolvedReference(text))
    return result(
      "clarification",
      "Non voglio dare per scontato a quale passaggio ti riferisci." +
        (listening ? " Puoi indicarmelo con le tue parole." : " Quale parte intendi?"),
    );

  const image = explicitImage(text);
  if (image)
    return result(
      "figurative",
      "Hai usato queste parole: " +
        quoted(image) +
        ". Non voglio attribuire a questa immagine un significato che non le dai tu." +
        (listening
          ? " Possiamo restare sulle tue parole."
          : " Che cosa rappresenta per te, in questo momento?"),
    );
  const time = explicitTimeContrast(text);
  if (time)
    return result(
      "temporal",
      "Hai descritto due momenti distinti: " +
        quoted(time.before) +
        " e " +
        quoted(time.now) +
        ". Non considero il cambiamento una contraddizione o un tratto personale." +
        (listening ? "" : " Che cosa, secondo te, è diverso tra i due momenti?"),
    );
  const statements = classifyStatementEvidence(text);
  // A reported episode by itself follows the existing narrative path.
  // If a distinction is present, preserve the actual words and epistemic
  // boundaries instead of asserting an inference or retrieving private notes.
  const uncertain = statements.find((item) => item.role === "uncertainty");
  const interpreted = statements.find((item) => item.role === "interpretation");
  const attributed = statements.find((item) => item.role === "attributed");
  if (uncertain || interpreted || attributed) {
    const labels = {
      reported: "Episodio che riferisci",
      interpretation: "Tua impressione o ipotesi",
      uncertainty: "Dubbio che hai espresso",
      attributed: "Informazione che riferisci di aver ricevuto",
    } as const;
    const parts = statements
      .filter((item, index) => statements.findIndex((other) => other.role === item.role) === index)
      .map((item) => labels[item.role] + ": " + quoted(item.quote));
    const distinction =
      "Queste sono parole del tuo racconto: non posso verificare i fatti o stabilire che cosa pensino altre persone.";
    const question = uncertain
      ? "Quale informazione potrebbe aiutarti a chiarire il dubbio?"
      : interpreted
        ? "Che cosa hai osservato direttamente e che cosa rimane una tua impressione?"
        : "Quale parte hai potuto osservare direttamente, se ce n'è una?";
    return result(
      "grounded",
      parts.join("\n\n") +
        "\n\n" +
        distinction +
        (listening ? "" : "\n\nDomanda viva: " + question),
    );
  }
  const split =
    /^\s*((?:vorrei|voglio|desidero|da una parte)\s+[^.!?\n]{2,260}?)\s*[,;]?\s+(?:ma|però|dall['’]altra(?: parte)?)\s+([^.!?\n]{2,260})[.!]?\s*$/iu.exec(
      text,
    );
  if (split)
    return result(
      "dilemma",
      "Hai espresso due aspetti: " +
        quoted(split[1]) +
        " e " +
        quoted(split[2]) +
        ". Non devono per forza escludersi." +
        (listening
          ? " Possiamo lasciarli entrambi aperti."
          : " Che cosa conta di più per te nel tenere insieme questi due aspetti?"),
    );
  if (/^\s*(?:mi sento|provo)\s+[^.!?]{2,260}[.!]?\s*$/iu.test(text))
    return result(
      "emotion",
      "Hai descritto così il momento che stai vivendo: " +
        quoted(text) +
        ". " +
        (listening
          ? "Possiamo rimanere su ciò che senti, senza interpretarlo."
          : "Che cosa nella situazione vorresti che comprendessimo meglio?"),
    );

  const first = categories
    .map((category) => proposals.find((p) => p.category === category))
    .find(Boolean);
  let intent: Intent = "open";
  let observation = listening
    ? "Ti ascolto, senza cercare di trarre conclusioni."
    : "Possiamo partire da ciò che hai scritto, senza dover arrivare subito a una conclusione.";
  let question = "Quale parte vorresti chiarire per prima?";
  if (first) {
    const byCategory = {
      goals: [
        "goal",
        "Hai espresso un desiderio",
        "Quale piccolo aspetto di questo desiderio vorresti chiarire?",
      ],
      preferences: [
        "preference",
        "Hai indicato una preferenza",
        "Che cosa rende questa scelta importante per te?",
      ],
      events: [
        "event",
        "Hai raccontato un episodio",
        "Quale parte dell'episodio ti è rimasta più impressa?",
      ],
      relationships: [
        "relationship",
        "Hai parlato di una relazione",
        "Che cosa vorresti comprendere meglio di questo scambio?",
      ],
      uncertaintyMarkers: [
        "uncertainty",
        "Hai espresso un dubbio",
        "Quale informazione o punto di vista aiuterebbe a chiarirlo?",
      ],
    } as const;
    const [kind, prefix, followup] = byCategory[first.category];
    intent = kind;
    observation = prefix + ": " + quoted(first.quote) + ".";
    question = followup;
  }
  const canRecall =
    !listening && input.privacy === "session" && input.memoryAllowed && !input.recallPaused;
  const notes = canRecall ? (input.readThoughts ? input.readThoughts() : input.thoughts) : [];
  if (!notes || !current(input.scope)) return empty("cancelled");
  const matches = canRecall
    ? findNarrativeMatches(
        text,
        notes.filter((n) => n.source !== "dream"),
        "chat",
        "normal",
      )
    : [];
  const firstMatch = matches[0];
  const refs: NarrativeEvidence[] = [];
  if (firstMatch) {
    refs.push(firstMatch.evidence);
    const second =
      (depth === "autoanalisi" || depth === "specchio") &&
      firstMatch.note.analysisAllowed === true &&
      firstMatch.evidence.concept
        ? matches
            .slice(1)
            .find(
              (m) =>
                m.note.analysisAllowed === true &&
                m.evidence.concept === firstMatch.evidence.concept &&
                m.note.createdAt.slice(0, 10) !== firstMatch.note.createdAt.slice(0, 10),
            )
        : undefined;
    if (second) {
      refs.push(second.evidence);
      observation +=
        "\n\nIn due note autorizzate per memoria e analisi compaiono termini dello stesso tema: " +
        refs.map((r) => quoted(r.quote) + " (" + r.createdAt.slice(0, 10) + ")").join(" e ") +
        ". È una somiglianza testuale, non una spiegazione di ciò che provi.";
      question = "C'è un collegamento che riconosci tu, oppure sono situazioni diverse?";
    } else {
      observation +=
        "\n\nNella nota autorizzata del " +
        firstMatch.evidence.createdAt.slice(0, 10) +
        " compare " +
        quoted(firstMatch.evidence.quote) +
        ". Potrebbe essere un richiamo pertinente, oppure no.";
      question = "Ti sembra un collegamento utile con quello che stai raccontando?";
    }
  } else if (depth === "esplorazione" && !first)
    question = "Quale significato ha per te quello che hai raccontato?";
  else if (depth === "specchio" && !first)
    question = "Quale differenza noti tra ciò che desideri e ciò che hai scritto, se ce n'è una?";
  if (input.responseStyle === "expanded" && !listening && !firstMatch)
    observation +=
      "\n\nPossiamo distinguere ciò che hai osservato, il significato che gli attribuisci e ciò che resta da chiarire.";
  return result(
    intent,
    observation +
      (listening
        ? input.responseStyle === "brief"
          ? ""
          : " Possiamo restare qui, con calma."
        : (input.responseStyle === "brief" ? " " : "\n\nDomanda viva: ") + question),
    refs,
  );
}

export async function runReflectiveTurn(input: TurnInput): Promise<TurnResult> {
  const safety = assessSafetyContext({
    text: input.text,
    recentUserMessages: input.recentUserMessages,
    mode: input.scope.getSafetyMode(),
  });
  if (isSafetyBlocked(safety)) return empty("support", replyForSafety(safety));
  if (!input.text.trim() || input.text.length > 20000 || !current(input.scope))
    return empty("cancelled");
  if (input.privacy === "secret")
    return empty(
      "secret",
      "Ti ascolto. Puoi condividere ciò che desideri, senza recuperare o conservare ricordi.",
    );
  // Explicit limits and sensitive intents precede extraction and memory retrieval.
  if (
    stopMemory.test(input.text) ||
    resumeMemory.test(input.text) ||
    exclusivity.test(input.text) ||
    resumeQuestions.test(input.text) ||
    boundary.test(input.text) ||
    correction.test(input.text) ||
    diagnosis.test(input.text) ||
    dream.test(input.text) ||
    perspective.test(input.text) ||
    requestedFrameworkLens(input.text) !== null ||
    requestedResponseStyle(input.text) !== null ||
    explicitImage(input.text) !== null ||
    explicitTimeContrast(input.text) !== null ||
    isExplicitContinuation(input.text) ||
    isUnresolvedReference(input.text) ||
    classifyStatementEvidence(input.text).some((item) => item.role !== "reported")
  ) {
    const response = draft(input, []);
    return current(input.scope) ? response : empty("cancelled");
  }
  const extracted = await requestProviderProposals({
    text: input.text,
    authorized: true,
    safetyMode: "normal",
    recentUserMessages: input.recentUserMessages,
    scope: input.scope,
    adapter: input.adapter ?? localAdapter,
  });
  if (
    extracted.status === "cancelled" ||
    extracted.status === "safety_blocked" ||
    !current(input.scope)
  )
    return empty("cancelled");
  // Even well-formed spans are not trusted as semantic facts. Accept only categories
  // independently recognized locally; a malformed or unavailable adapter falls back.
  const local = localProposals(input.text);
  const supported = extracted.proposals.filter((p) =>
    local.some(
      (q) =>
        q.category === p.category && q.start === p.start && q.end === p.end && q.quote === p.quote,
    ),
  );
  const reply = draft(input, supported.length ? supported : local);
  return current(input.scope) ? reply : empty("cancelled");
}
