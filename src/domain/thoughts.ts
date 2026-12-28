export type ThoughtSource = "capture" | "chat" | "import" | "dream";

export type Thought = {
  id: string;
  text: string;
  createdAt: string;
  source: ThoughtSource;
  tags: string[];
  memoryAllowed?: boolean;
  analysisAllowed?: boolean;
  /** Explicit persistent exclusion from generated personal documents. */
  reportExcluded?: boolean;
  originId?: string;
  dreamAssociation?: string;
};

export type NewThoughtInput = {
  text: string;
  source: ThoughtSource;
  tags?: string[];
  originId?: string;
  dreamAssociation?: string;
};

export const THOUGHTS_STORAGE_KEY = "humind.thoughts.v1";

export function createThought(input: NewThoughtInput, now = new Date()): Thought {
  return {
    id: createThoughtId(now),
    text: input.text.trim(),
    createdAt: now.toISOString(),
    source: input.source,
    tags: [...(input.tags ?? [])],
    memoryAllowed: false,
    analysisAllowed: false,
    ...(input.originId ? { originId: input.originId } : {}),
    ...(input.dreamAssociation?.trim() ? { dreamAssociation: input.dreamAssociation.trim() } : {}),
  };
}

export function isValidThought(value: unknown): value is Thought {
  if (!value || typeof value !== "object") return false;
  const thought = value as Partial<Thought>;
  return (
    typeof thought.id === "string" &&
    !!thought.id.trim() &&
    thought.id.length <= 200 &&
    typeof thought.text === "string" &&
    !!thought.text.trim() &&
    thought.text.length <= 20000 &&
    typeof thought.createdAt === "string" &&
    Number.isFinite(Date.parse(thought.createdAt)) &&
    new Date(thought.createdAt).toISOString() === thought.createdAt &&
    ["capture", "chat", "import", "dream"].includes(thought.source ?? "") &&
    Array.isArray(thought.tags) &&
    thought.tags.length <= 20 &&
    thought.tags.every((tag) => typeof tag === "string" && tag.length <= 100) &&
    (thought.memoryAllowed === undefined || typeof thought.memoryAllowed === "boolean") &&
    (thought.analysisAllowed === undefined || typeof thought.analysisAllowed === "boolean") &&
    (thought.reportExcluded === undefined || typeof thought.reportExcluded === "boolean") &&
    (thought.originId === undefined ||
      (typeof thought.originId === "string" &&
        !!thought.originId.trim() &&
        thought.originId.length <= 200)) &&
    (thought.dreamAssociation === undefined ||
      (thought.source === "dream" &&
        typeof thought.dreamAssociation === "string" &&
        !!thought.dreamAssociation.trim() &&
        thought.dreamAssociation.length <= 4000))
  );
}

function createThoughtId(now: Date) {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2);

  return `thought_${now.getTime()}_${random}`;
}
