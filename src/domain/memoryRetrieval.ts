import { findNarrativeMatches } from "./narrativeEngine";
import type { SafetySessionMode } from "./safetyGate";
import type { Thought } from "./thoughts";

// Project the independent engine output into bounded prompt data.
export function retrieveMemoryWithEvidence(
  query: string,
  thoughts: Thought[],
  mode: SafetySessionMode,
) {
  const matches = findNarrativeMatches(query, thoughts, "chat", mode);
  return {
    memoryContext: matches.map(({ note }) => ({
      ...note,
      text: note.text.slice(0, 2000),
      ...(note.dreamAssociation ? { dreamAssociation: note.dreamAssociation.slice(0, 1000) } : {}),
      tags: [...note.tags],
    })),
    memoryEvidence: matches.map((match) => match.evidence),
  };
}
export function retrieveMemory(
  query: string,
  thoughts: Thought[],
  mode: SafetySessionMode,
): Thought[] {
  return retrieveMemoryWithEvidence(query, thoughts, mode).memoryContext;
}
