import {
  assessSafetyContext,
  isSafetyBlocked,
  type SafetyAssessment,
  type SafetySessionMode,
} from "./safetyGate";
import type { NarrativeEvidence } from "./narrativeEngine";
import { retrieveMemoryWithEvidence } from "./memoryRetrieval";
import type { Thought } from "./thoughts";
import type { ConversationModePreference } from "./conversationPreferences";

export type PromptConversationRole = "user" | "assistant";

export type PromptConversationMessage = {
  role: PromptConversationRole;
  text: string;
};

export type PromptContext = {
  safety: SafetyAssessment;
  currentUserMessage: string;
  recentConversation: PromptConversationMessage[];
  conversationMode: ConversationModePreference;
  memoryContext: Thought[];
  memoryEvidence: NarrativeEvidence[];
  reflections: null;
  patterns: null;
  userProfile: null;
};

export function composePromptContext(params: {
  currentUserMessage: string;
  recentConversation: PromptConversationMessage[];
  conversationMode: ConversationModePreference;
  thoughts?: Thought[];
  safetyMode: SafetySessionMode;
}): PromptContext {
  const safety = assessSafetyContext({
    text: params.currentUserMessage,
    recentUserMessages: params.recentConversation
      .filter((m) => m.role === "user")
      .map((m) => m.text),
    mode: params.safetyMode,
  });
  const blocked = isSafetyBlocked(safety);
  const retrieval = blocked
    ? { memoryContext: [], memoryEvidence: [] }
    : retrieveMemoryWithEvidence(
        params.currentUserMessage,
        params.thoughts ?? [],
        params.safetyMode,
      );
  return {
    safety,
    currentUserMessage: blocked ? "" : params.currentUserMessage,
    recentConversation: blocked ? [] : params.recentConversation,
    conversationMode: blocked ? "ascolto" : params.conversationMode,
    ...retrieval,
    reflections: null,
    patterns: null,
    userProfile: null,
  };
}
