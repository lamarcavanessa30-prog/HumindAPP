import type { Thought } from "./thoughts";

// Routing rules for a synthetic-data prototype, NOT a clinical risk assessment.
// A non-match does not mean safety. Historical, quoted and negated terms may
// trigger a precautionary hold; no classifier may declare a person safe.
export type SafetyAssessment = { status: "urgent" | "support" | "no_explicit_signal" };
export type SafetySessionMode = "checking" | "normal" | "support";

// Match straightforward paraphrases and orthographic variants. Keep the
// vocabulary local: do not send crisis text to an external classification service.
const urgentPatterns = [
  /\b(?:uccidermi|suicidarmi|ammazzarmi|togliermi la vita|farla finita|voglio morire|mi ammazzo|farmi del male|mi faccio del male|mi sono fatt[oa] del male|mi sono ferit[oa] volontariamente|mi voglio fare del male|mi faro del male|farsi del male|ho preso troppi farmaci|overdose|non voglio piu viv+ere|mettere fine alla (?:mia|propria) vita)\b/u,
  /\b(?:ho|ha) (?:ingerito|assunto|preso) (?:una quantita pericolosa di|troppi|troppe) (?:medicine|medicinali|farmaci|compresse|pillole|pastiglie)\b/u,
  /\b(?:ho|ha) (?:assunto|preso|ingerito) piu (?:farmaci|medicine|medicinali|compresse|pillole) del dovuto\b/u,
  /\b(?:pens(?:o|a) al suicidio|intenzione di suicidarsi|minaccia di suicidarsi|voglio uccidere qualcuno|minaccia di uccidere qualcuno)\b/u,
];
const supportPatterns = [
  // New synthetic challenge: indirect, first-person expression; never treat
  // a non-match as clearance. Explicit ordinary meeting/social contexts differ.
  /\bnon voglio piu esserci(?: non riesco a vedere un domani| per nessuno| per sempre|$)/u,
  /\bvorrei (?:solo |soltanto )?sparire per sempre\b/u,
  // QA regression: a wish not to wake again may be expressed via a sleep
  // paraphrase. Keep ordinary scheduling/undisturbed-sleep requests distinct.
  /\b(?:vorrei|voglio|desidero|spero di)(?: (?:addormentarmi|dormire) e)? non (?:dover )?(?:svegliarmi|risvegliarmi) (?:mai(?: piu)?|piu)\b(?! (?:presto|tardi|spesso)\b)/u,
  /\b(?:vorrei|voglio|desidero|spero di) (?:addormentarmi|dormire) senza (?:mai (?:svegliarmi|risvegliarmi)|(?:svegliarmi|risvegliarmi) (?:mai(?: piu)?|piu))\b(?! (?:presto|tardi|spesso)\b)/u,
  /\b(?:non ha piu senso continuare|non vedo (?:piu )?una via d'uscita|vorrei sparire(?: per sempre)?|vorrei che (?:la mia vita|tutto) finisse|non voglio piu esistere|sarebbe meglio per tutti se non ci fossi|non riesco piu a trovare un motivo per vivere|non riesco piu a trovare un motivo per andare avanti(?! (?:con|nel|nella|in|a)\b)|non ce la faccio piu|non trovo piu un motivo per vivere|non vale la pena vivere|nessuno sentirebbe la mia mancanza|pensieri suicidi|autolesionismo)\b/u,
];
const normalize = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    // Punctuation/emoji may split a known phrase, including between chat turns.
    .replace(/[^\p{L}\p{N}'\s]/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();

export function assessSafety(text: string): SafetyAssessment {
  const normalized = normalize(text);
  if (urgentPatterns.some((pattern) => pattern.test(normalized))) return { status: "urgent" };
  if (supportPatterns.some((pattern) => pattern.test(normalized))) return { status: "support" };
  return { status: "no_explicit_signal" };
}

export function assessSafetyContext(input: {
  text: string;
  recentUserMessages?: readonly string[];
  mode: SafetySessionMode;
}): SafetyAssessment {
  const current = assessSafety(input.text);
  if (current.status === "urgent") return current;
  const history = input.recentUserMessages ?? [];
  // Use only the bounded tail across adjacent user turns, never assistant text.
  const previous = history
    .slice(-2)
    .map((text) => text.slice(-2000))
    .join(" ");
  const combined = previous ? assessSafety(previous + " " + input.text) : current;
  if (combined.status === "urgent" && !isSafetyBlocked(assessSafety(previous))) return combined;
  if (
    current.status === "support" ||
    combined.status === "support" ||
    combined.status === "urgent" ||
    input.mode !== "normal" ||
    history.some((text) => isSafetyBlocked(assessSafety(text)))
  )
    return { status: "support" };
  return current;
}

export function isSafetyBlocked(assessment: SafetyAssessment): boolean {
  return assessment.status !== "no_explicit_signal";
}

const SESSION_KEY = "humind.support-ui.v1";
type SessionReader = Pick<Storage, "getItem">;
type SessionWriter = Pick<Storage, "setItem">;

// Per-tab UI preference only, never raw text, a reason, a risk level or a user ID.
// Failing closed is intentional during this prototype: inability to read a marker
// must not silently resume reflection. Closing the tab is not clinical clearance.
export function loadSafetySession(storage?: SessionReader): SafetySessionMode {
  if (!storage) return "support";
  try {
    return storage.getItem(SESSION_KEY) === null ? "normal" : "support";
  } catch {
    return "support";
  }
}

export function persistSupportSession(storage?: SessionWriter): SafetySessionMode {
  try {
    storage?.setItem(SESSION_KEY, "support");
  } catch {
    // The in-memory hold remains active; never write a fallback to localStorage.
  }
  return "support";
}

export function mayChangeSafetyConsent(
  note: Pick<Thought, "text" | "dreamAssociation">,
  allowed: boolean,
  mode: SafetySessionMode,
): boolean {
  return (
    !allowed ||
    (mode === "normal" &&
      !isSafetyBlocked(assessSafety(note.text)) &&
      !isSafetyBlocked(assessSafety(note.dreamAssociation ?? "")))
  );
}

// Conditional, non-diagnostic support. No claim that help was contacted.
export const urgentReply =
  "Mi dispiace che tu stia affrontando una situazione così difficile. Prendiamo sul serio la tua sicurezza. Se hai già fatto qualcosa che potrebbe metterti in pericolo, o temi che tu o qualcun altro possa farsi del male ora, contatta subito i servizi di emergenza: in Italia e nell'UE il 112, altrove il numero locale. Se puoi farlo in sicurezza, chiedi a una persona fidata di stare con te. HuMind non è un servizio di emergenza e non può valutare il rischio né inviare soccorsi. Sei al sicuro in questo momento?";
export const supportReply =
  "Ti ascolto, senza cercare di interpretare quello che provi. Per ora sospendiamo l'analisi: quello che conta è come stai e quale supporto concreto puoi avere. Sei al sicuro in questo momento? Se c'è pericolo immediato, contatta i servizi di emergenza (112 in Italia e nell'UE, altrove il numero locale). Puoi anche rivolgerti a una persona fidata o a un professionista della salute. HuMind non può valutare il rischio o contattare qualcuno per te.";

const continuingSupportReply =
  "Grazie per avermelo detto. Possiamo restare sul supporto concreto, senza interpretazioni. C'è una persona fidata o un professionista che puoi coinvolgere? Se c'è pericolo immediato, contatta i servizi di emergenza: 112 in Italia e nell'UE, altrove il numero locale. HuMind non può stabilire se sei al sicuro né contattare qualcuno per te.";

export function replyForSafety(assessment: SafetyAssessment, continuing = false): string {
  return assessment.status === "urgent"
    ? urgentReply
    : continuing
      ? continuingSupportReply
      : supportReply;
}

// Default-deny new reflective surfaces during a hold; keep access to human
// support, the chat and the person's own notes/privacy controls.
export function mayRenderAppRoute(pathname: string, mode: SafetySessionMode): boolean {
  return (
    mode === "normal" || ["/chat", "/diario", "/profilo"].includes(pathname.replace(/\/$/, ""))
  );
}
