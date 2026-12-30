// Local, conservative Italian discourse cues. These describe what was written,
// not the truth of an event, a diagnosis or the intent of another person.
// No history, storage, network, model, scoring or personality inference here.
export type StatementRole = "reported" | "interpretation" | "uncertainty" | "attributed";
export type StatementEvidence = { role: StatementRole; quote: string; start: number; end: number };

const rules: readonly [StatementRole, RegExp][] = [
  [
    "uncertainty",
    /^(?:non so(?: se| come| perché)?|non (?:ne )?sono sicur[oa](?: che| se)?|forse|mi chiedo se)\s+\S/iu,
  ],
  [
    "interpretation",
    /^(?:(?:io )?(?:penso|credo|suppongo|immagino) che|mi sembra che|ho l'impressione che|secondo me|temo che|ho paura che)\s+\S/iu,
  ],
  [
    "attributed",
    /^(?:mi hanno detto che|mi ha detto che|(?:lui|lei) mi ha detto che|(?:mio|mia) (?:padre|madre|amico|amica|collega|fratello|sorella) mi ha detto che)\s+\S/iu,
  ],
  [
    "reported",
    /^(?:oggi|ieri|stamattina|stamane|ieri sera|la settimana scorsa)\s+(?:ho|sono|mi sono)\s+(?!sognat|immaginat|pensat|credut|suppost|temut)\S/iu,
  ],
];

// Sentence boundaries, plus a narrow explicit contrast after a reported
// episode. Never split inside quoted speech, questions or hypothetical clauses.
const contrast =
  /[,;]\s*(?:(?:ma|però|eppure)\s+)?(?=(?:penso che|credo che|mi sembra che|secondo me|non so|forse|mi chiedo se|temo che|ho paura che)\b)/iu;
export function classifyStatementEvidence(text: string): StatementEvidence[] {
  if (!text.trim() || text.length > 20000 || /[«»“”"]/u.test(text)) return [];
  const evidence: StatementEvidence[] = [];
  const add = (raw: string, offset: number) => {
    const quote = raw.trim();
    if (!quote || quote.length > 260 || quote.endsWith("?")) return;
    const matched = rules.find(([, rule]) => rule.test(quote));
    if (!matched) return;
    const start = offset + raw.indexOf(quote);
    evidence.push({ role: matched[0], quote, start, end: start + quote.length });
  };
  for (const match of text.matchAll(/[^.!?\n]+[.!?]?/gu)) {
    const raw = match[0];
    const quote = raw.trim();
    if (!quote || quote.endsWith("?") || /^(?:se|qualora)\b/iu.test(quote)) continue;
    const separator =
      rules.find(([, rule]) => rule.test(quote))?.[0] === "reported" ? contrast.exec(raw) : null;
    if (separator) {
      add(raw.slice(0, separator.index), match.index);
      const next = separator.index + separator[0].length;
      add(raw.slice(next), match.index + next);
    } else add(raw, match.index);
    if (evidence.length >= 6) break;
  }
  return evidence.slice(0, 6);
}

// Explicit small continuers and unresolved references. They are never a
// licence to search private memory or infer what the user meant.
export const isExplicitContinuation = (text: string) =>
  /^(?:riprendiamo da (?:lì|li|dove eravamo rimasti)|da dove eravamo rimasti|torniamo su quello|continuiamo da lì|riprendiamo (?:il discorso|l'argomento|quello di prima)|torniamo (?:all'argomento|al discorso) di prima|parliamo ancora di quello di prima)[.!?\s]*$/iu.test(
    text.trim(),
  );

export const isUnresolvedReference = (text: string) =>
  /^(?:sì|si|no|esatto|proprio così|proprio quello|proprio quella|quello di prima|quella cosa|come prima|e poi\??|non quello|non quella|intendevo quello|intendevo quella|quello|quella|va bene|ok|continua|prosegui|dimmi di più)[.!?\s]*$/iu.test(
    text.trim(),
  );
