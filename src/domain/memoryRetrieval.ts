import { findNarrativeMatches } from "./narrativeEngine";
import type { Thought } from "./thoughts";

// Project the independent engine output into bounded prompt data.
export function retrieveMemoryWithEvidence(query: string, thoughts: Thought[]) {
  const matches = findNarrativeMatches(query, thoughts);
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
export function retrieveMemory(query: string, thoughts: Thought[]): Thought[] {
  return retrieveMemoryWithEvidence(query, thoughts).memoryContext;
}
