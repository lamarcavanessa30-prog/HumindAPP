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
}): PromptContext {
  const retrieval = retrieveMemoryWithEvidence(params.currentUserMessage, params.thoughts ?? []);
  return {
    currentUserMessage: params.currentUserMessage,
    recentConversation: params.recentConversation,
    conversationMode: params.conversationMode,
    ...retrieval,
    reflections: null,
    patterns: null,
    userProfile: null,
  };
}
