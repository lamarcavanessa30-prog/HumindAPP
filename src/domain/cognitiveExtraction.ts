import { assessSafety, isSafetyBlocked } from "./safetyGate";
import type { PromptContext } from "./promptComposer";

export type CognitiveExtractionConfidence = "medium" | "high";

export type CognitiveObservedEvidence = {
  kind: "observed_text";
  text: string;
  start: number;
  end: number;
};

export type CognitiveInference = {
  label: string;
  confidence: CognitiveExtractionConfidence;
};

export type CognitiveCandidate = {
  evidence: CognitiveObservedEvidence;
  inference?: CognitiveInference;
};

export type CognitiveExtractionResult = {
  events: CognitiveCandidate[];
  goals: CognitiveCandidate[];
  preferences: CognitiveCandidate[];
  relationships: CognitiveCandidate[];
  recurringThemes: CognitiveCandidate[];
  uncertaintyMarkers: CognitiveCandidate[];
  safetyMarkers: CognitiveCandidate[];
};

const UNCERTAINTY_MARKERS = [
  "forse",
  "non so",
  "mi chiedo",
  "non capisco",
  "non sono sicura",
  "non sono sicuro",
];

function createEmptyExtraction(): CognitiveExtractionResult {
  return {
    events: [],
    goals: [],
    preferences: [],
    relationships: [],
    recurringThemes: [],
    uncertaintyMarkers: [],
    safetyMarkers: [],
  };
}

function observed(text: string, label: string, start: number): CognitiveCandidate {
  return {
    evidence: { kind: "observed_text", text, start, end: start + text.length },
    inference: { label, confidence: "medium" },
  };
}

function findUncertaintyMarkers(text: string): CognitiveCandidate[] {
  return UNCERTAINTY_MARKERS.flatMap((marker) => {
    const match = new RegExp("\\b" + marker + "\\b", "iu").exec(text);
    return match ? [observed(match[0], "uncertainty_marker", match.index)] : [];
  });
}

// Conservative sentence rules. The labels describe the utterance, not a fact or diagnosis.
const GOAL = /^(?:vorrei|desidero|il mio obiettivo (?:è|e')|mi piacerebbe|voglio)\s+\S/iu;
const PREFERENCE = /^(?:preferisco|mi piace|mi piacciono|prediligo)\s+\S/iu;
const EVENT =
  /^(?:oggi|ieri|stamattina|stamane|la settimana scorsa|ieri sera)\s+(?:ho|sono|mi sono)\s+(?!sognat|immaginat|pensat)\S/iu;
const RELATION =
  /^(?:mia (?:sorella|madre|figlia|amica|moglie)|mio (?:fratello|padre|figlio|amico|marito)|il mio partner|la mia compagna|il mio compagno)\s+\S/iu;
export function extractCognitiveCandidates(context: PromptContext): CognitiveExtractionResult {
  const currentMessage = context.currentUserMessage;
  const result = createEmptyExtraction();
  if (
    !currentMessage.trim() ||
    isSafetyBlocked(context.safety) ||
    isSafetyBlocked(assessSafety(currentMessage))
  )
    return result;
  result.uncertaintyMarkers = findUncertaintyMarkers(currentMessage);
  // Abstain on quoted speech and explicit dream narratives rather than
  // treating a narrated dream as a real-world statement.
  if (/\b(?:ho sognato|nel sogno|sognavo|avevo sognato)\b/iu.test(currentMessage)) return result;
  if (/[«»“”"]/u.test(currentMessage)) return result;
  for (const match of currentMessage.matchAll(/[^.!?\n]+[.!?]?/gu)) {
    const raw = match[0];
    const sentence = raw.trim();
    const start = match.index + raw.indexOf(sentence);
    if (
      !sentence ||
      sentence.length > 600 ||
      /[«»“”"]/u.test(sentence) ||
      sentence.endsWith("?") ||
      /^(?:non|se|forse)\b/iu.test(sentence)
    )
      continue;
    if (GOAL.test(sentence) && !/^(?:vorrei|voglio|desidero)\s+non\b/iu.test(sentence))
      result.goals.push(observed(sentence, "explicit_goal", start));
    if (PREFERENCE.test(sentence))
      result.preferences.push(observed(sentence, "explicit_preference", start));
    if (EVENT.test(sentence)) result.events.push(observed(sentence, "reported_event", start));
    if (RELATION.test(sentence))
      result.relationships.push(observed(sentence, "reported_relationship", start));
  }
  return result;
}
