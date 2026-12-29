import { assessSafetyContext, isSafetyBlocked, type SafetySessionMode } from "./safetyGate";
import type { Thought } from "./thoughts";

export type ConversationPrivacy = "session" | "retain" | "secret";
export type ArchivedTurn = { id: string; createdAt: string; user: string; assistant: string };
export type ArchivedConversation = {
  id: string;
  turns: ArchivedTurn[];
  analysisAllowed: boolean;
  reportAllowed: boolean;
};

const validId = (id: unknown): id is string =>
  typeof id === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(id);
function validTurn(value: unknown): value is ArchivedTurn {
  if (!value || typeof value !== "object") return false;
  const t = value as Partial<ArchivedTurn>;
  return (
    validId(t.id) &&
    typeof t.createdAt === "string" &&
    Number.isFinite(Date.parse(t.createdAt)) &&
    new Date(t.createdAt).toISOString() === t.createdAt &&
    typeof t.user === "string" &&
    !!t.user.trim() &&
    t.user.length <= 20000 &&
    typeof t.assistant === "string" &&
    !!t.assistant.trim() &&
    t.assistant.length <= 40000
  );
}
export function validConversations(value: unknown): value is ArchivedConversation[] {
  return (
    Array.isArray(value) &&
    value.every(
      (c) =>
        c &&
        validId(c.id) &&
        typeof c.analysisAllowed === "boolean" &&
        typeof c.reportAllowed === "boolean" &&
        (!c.reportAllowed || c.analysisAllowed) &&
        Array.isArray(c.turns) &&
        c.turns.length > 0 &&
        c.turns.every(validTurn) &&
        new Set(c.turns.map((t: ArchivedTurn) => t.id)).size === c.turns.length,
    ) &&
    new Set(value.map((c) => c.id)).size === value.length
  );
}
function safeTurns(turns: readonly ArchivedTurn[]) {
  return turns.every(
    (t, i) =>
      !isSafetyBlocked(
        assessSafetyContext({
          text: t.user,
          recentUserMessages: turns.slice(Math.max(0, i - 2), i).map((p) => p.user),
          mode: "normal",
        }),
      ),
  );
}
export function mayUseConversation(conversation: ArchivedConversation) {
  return validConversations([conversation]) && safeTurns(conversation.turns);
}
export function createConversation(id: string): ArchivedConversation {
  if (!validId(id)) throw new Error("Conversazione non valida");
  return { id, turns: [], analysisAllowed: false, reportAllowed: false };
}
export function appendConversationTurn(conversation: ArchivedConversation, turn: ArchivedTurn) {
  // A new turn never inherits consent previously granted to the earlier transcript.
  const next = {
    ...conversation,
    turns: [...conversation.turns, turn],
    analysisAllowed: false,
    reportAllowed: false,
  };
  if (!validConversations([next]) || !safeTurns(next.turns))
    throw new Error("Conversazione non archiviabile");
  return next;
}
export function mayArchiveConversation(
  privacy: ConversationPrivacy,
  safety: SafetySessionMode,
  current: boolean,
) {
  return privacy === "retain" && safety === "normal" && current;
}
export function conversationEvidence(
  conversations: readonly ArchivedConversation[],
  purpose: "analysis" | "document",
): Thought[] {
  // Reuse existing observational pipelines: only the user's literal words,
  // never assistant replies, never implicit chat-memory permission.
  return conversations
    .filter(
      (c) =>
        mayUseConversation(c) && c.analysisAllowed && (purpose === "analysis" || c.reportAllowed),
    )
    .flatMap((c) =>
      c.turns.map((t) => ({
        id: conversationEvidenceId(c.id, t.id),
        originId: c.id,
        text: t.user,
        createdAt: t.createdAt,
        source: "chat" as const,
        tags: ["Messaggio di conversazione conservata"],
        memoryAllowed: false,
        analysisAllowed: true,
        reportExcluded: !c.reportAllowed,
      })),
    );
}
export const conversationEvidenceId = (conversationId: string, turnId: string) =>
  "conversation-" + conversationId + ":" + turnId;
