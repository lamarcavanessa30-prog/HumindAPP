import { assessSafety } from "./safetyGate";
import { isValidThought, type Thought } from "./thoughts";

function tokens(text: string) {
  return new Set(
    text
      .toLowerCase()
      .normalize("NFC")
      .match(/[\p{L}\p{N}]{4,}/gu) ?? [],
  );
}

// Lexical, local and bounded retrieval; no inference or semantic claim.
export function retrieveMemory(query: string, thoughts: Thought[]): Thought[] {
  if (assessSafety(query).status === "urgent") return [];
  const words = tokens(query);
  return thoughts
    .filter(
      (t) =>
        isValidThought(t) && t.memoryAllowed === true && assessSafety(t.text).status !== "urgent",
    )
    .map((t) => ({ t, score: [...tokens(t.text)].filter((word) => words.has(word)).length }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.t.createdAt.localeCompare(a.t.createdAt))
    .slice(0, 3)
    .map(({ t }) => ({ ...t, text: t.text.slice(0, 2000), tags: [...t.tags] }));
}
