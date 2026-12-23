// Conservative explicit-language guard for the prototype, not a clinical assessment.
// False positives and missed signals are possible. No normal analysis on a match.
const explicitUrgent =
  /\b(?:uccidermi|suicidarmi|togliermi la vita|farla finita|voglio morire|mi ammazzo|farmi del male|mi faccio del male|ho preso troppi farmaci|overdose|non voglio più vivere)\b/iu;

export function assessSafety(text: string): { status: "urgent" | "no_explicit_signal" } {
  return { status: explicitUrgent.test(text.normalize("NFC")) ? "urgent" : "no_explicit_signal" };
}

export const urgentReply =
  "Se c'è il rischio che tu o qualcun altro si faccia del male, la priorità è la sicurezza. Se sei in pericolo immediato, contatta i servizi di emergenza locali e cerca una persona fidata che possa stare con te. HuMind non è un servizio di emergenza e non può valutare il rischio. Sei al sicuro in questo momento?";
