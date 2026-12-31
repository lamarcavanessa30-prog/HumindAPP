// Local, conservative Italian discourse cues. These describe what was written,
// not the truth of an event, a diagnosis or the intent of another person.
// No history, storage, network, model, scoring or personality inference here.
export type StatementRole = "reported" | "interpretation" | "uncertainty" | "attributed";
export type StatementEvidence = { role: StatementRole; quote: string; start: number; end: number };

const rules: readonly [StatementRole, RegExp][] = [
  [
    "uncertainty",
    /^(?:non so(?: se| come| perché)?|non (?:ne )?sono sicur[oa](?: che| se)?|forse|mi chiedo se|chissà se)\s+\S/iu,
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
  /[,;]\s*(?:(?:ma|però|eppure)\s+)?(?=(?:penso che|credo che|mi sembra che|ho l'impressione che|secondo me|non so|forse|mi chiedo se|temo che|ho paura che)\b)/iu;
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

// These are explicit image markers, not a model that understands all metaphors.
// Prefer clarification over assigning a psychological meaning.
export function explicitImage(text: string): string | null {
  if (text.length > 500 || /[«»“”"?]/u.test(text)) return null;
  const m =
    /^(?:mi sento|è come se|mi sembra di|ho la sensazione di|[^.!?\n]{2,100} mi fa sentire)\s+(?:(?:foss[ei]|stessi|stesse|essere)\s+)?(?:in gabbia|in un tunnel|su un'altalena|in un labirinto|sulle montagne russe|sospes[oa]|in bilico|camminare sulle uova|portare un macigno|avere un peso sulle spalle|annegare in un mare di (?:impegni|pensieri)|essere in gabbia|essere in un tunnel|essere in un labirinto|girare in tondo|come se girassi in tondo|con un macigno addosso|con la testa in una nebbia)\b[^.!?\n]{0,180}[.!]?$/iu.exec(
      text.trim(),
    );
  return m?.[0] ?? null;
}

export function explicitTimeContrast(text: string): { before: string; now: string } | null {
  if (text.length > 550 || /[«»“”"?]/u.test(text)) return null;
  const m =
    /^(?:(?:prima|allora|un tempo|ieri|la settimana scorsa)\s+[^.!?\n,;]{2,240})[,;.]\s*(?:(?:ma|però|mentre)\s+)?((?:ora|adesso|oggi|in questo momento)\s+[^.!?\n]{2,240})[.!]?$/iu.exec(
      text.trim(),
    );
  if (!m) {
    const changed =
      /^non sono più come una volta:\s*([^.!?\n,;]{2,240})[,;]\s*invece\s+([^.!?\n]{2,240})[.!]?$/iu.exec(
        text.trim(),
      );
    return changed ? { before: changed[1].trim(), now: changed[2].trim() } : null;
  }
  const current = m[1];
  const index = m[0].lastIndexOf(current);
  const old = m[0]
    .slice(0, index)
    .replace(/[,;.]\s*(?:(?:ma|però|mentre)\s+)?$/iu, "")
    .trim();
  return old && current ? { before: old, now: current.trim() } : null;
}

export type ResponseStyle = "normal" | "brief" | "expanded";
export function requestedResponseStyle(text: string): ResponseStyle | null {
  const clean = text.trim();
  if (
    /^(?:rispondi breve|rispondi brevemente|sii breve|preferisco risposte brevi|vorrei risposte brevi|più breve per favore|in poche parole)[.!?\s]*$/iu.test(
      clean,
    )
  )
    return "brief";
  if (
    /^(?:rispondi in modo più dettagliato|preferisco risposte dettagliate|vorrei risposte più articolate|puoi approfondire di più|più dettagli per favore)[.!?\s]*$/iu.test(
      clean,
    )
  )
    return "expanded";
  if (
    /^(?:torna a rispondere normalmente|risposte normali|torna alla lunghezza normale)[.!?\s]*$/iu.test(
      clean,
    )
  )
    return "normal";
  return null;
}
