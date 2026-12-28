import { assessSafetyContext, isSafetyBlocked, type SafetySessionMode } from "./safetyGate";

// Provider-neutral structured response boundary. No network or provider is
// configured. It handles only an explicitly authorized current utterance.
const CATEGORIES = [
  "events",
  "goals",
  "preferences",
  "relationships",
  "uncertaintyMarkers",
] as const;
type Category = (typeof CATEGORIES)[number];
export type ProviderProposal = { category: Category; start: number; end: number; quote: string };
export interface NarrativeProvider {
  propose(text: string, signal: AbortSignal): Promise<unknown>;
}
export function validateProviderProposals(text: string, value: unknown): ProviderProposal[] {
  if (!Array.isArray(value) || value.length > 32) return [];
  const result: ProviderProposal[] = [];
  const seen = new Set<string>();
  for (const v of value) {
    if (
      !v ||
      typeof v !== "object" ||
      Object.keys(v).some((k) => !["category", "start", "end", "quote"].includes(k))
    )
      continue;
    const p = v as Partial<ProviderProposal>;
    if (
      !CATEGORIES.includes(p.category as Category) ||
      !Number.isInteger(p.start) ||
      !Number.isInteger(p.end) ||
      typeof p.quote !== "string"
    )
      continue;
    const start = p.start!,
      end = p.end!;
    if (
      start < 0 ||
      end <= start ||
      end > text.length ||
      end - start > 600 ||
      text.slice(start, end) !== p.quote ||
      !p.quote.trim()
    )
      continue;
    const key = `${p.category}:${start}:${end}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ category: p.category!, start, end, quote: p.quote });
  }
  return result;
}
// A caller must bind the request to its current authorization, vault/session
// revision and shared cancellation signal. No real adapter is configured.
export type ProviderRequestScope = {
  signal: AbortSignal;
  isCurrent: () => boolean;
  getSafetyMode: () => SafetySessionMode;
};

export async function requestProviderProposals(input: {
  text: string;
  authorized: boolean;
  safetyMode: SafetySessionMode;
  recentUserMessages?: readonly string[];
  scope: ProviderRequestScope;
  adapter: NarrativeProvider;
}): Promise<{
  status:
    | "not_authorized"
    | "safety_blocked"
    | "invalid_input"
    | "ok"
    | "unavailable"
    | "cancelled";
  proposals: ProviderProposal[];
}> {
  if (input.authorized !== true) return { status: "not_authorized", proposals: [] };
  if (
    input.safetyMode !== "normal" ||
    isSafetyBlocked(
      assessSafetyContext({
        text: input.text,
        recentUserMessages: input.recentUserMessages,
        mode: input.safetyMode,
      }),
    )
  )
    return { status: "safety_blocked", proposals: [] };
  if (!input.text.trim() || input.text.length > 20000)
    return { status: "invalid_input", proposals: [] };
  const scope = input.scope;
  const valid = () => {
    try {
      return (
        !!scope &&
        !scope.signal.aborted &&
        scope.isCurrent() === true &&
        scope.getSafetyMode() === "normal" &&
        input.authorized === true &&
        input.safetyMode === "normal"
      );
    } catch {
      return false;
    }
  };
  if (!valid()) return { status: "cancelled", proposals: [] };
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stop: () => void = () => {};
  try {
    const cancelled = new Promise<never>((_, reject) => {
      stop = () => {
        controller.abort();
        reject(new Error("cancelled"));
      };
      scope.signal.addEventListener("abort", stop, { once: true });
    });
    // A synchronous adapter failure or preflight cancellation must not leave
    // an unhandled rejection before Promise.race is installed.
    void cancelled.catch(() => {});
    // Re-check before any transmission, then after the asynchronous boundary.
    if (!valid()) {
      controller.abort();
      return { status: "cancelled", proposals: [] };
    }
    const response = await Promise.race([
      input.adapter.propose(input.text, controller.signal),
      cancelled,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error("timeout"));
        }, 10000);
      }),
    ]);
    if (!valid()) {
      controller.abort();
      return { status: "cancelled", proposals: [] };
    }
    if (!Array.isArray(response)) return { status: "unavailable", proposals: [] };
    return { status: "ok", proposals: validateProviderProposals(input.text, response) };
  } catch {
    if (!valid()) {
      controller.abort();
      return { status: "cancelled", proposals: [] };
    }
    return { status: "unavailable", proposals: [] };
  } finally {
    scope.signal.removeEventListener("abort", stop);
    if (timer !== undefined) clearTimeout(timer);
  }
}
