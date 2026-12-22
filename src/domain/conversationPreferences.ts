import { isAdvancedConversationDepth, type ConversationDepthId } from "./conversationAdaptation";

export type ConversationModePreference = "automatica" | ConversationDepthId;

export const DEFAULT_CONVERSATION_MODE = "automatica" as const;

const CONVERSATION_MODE_STORAGE_KEY = "humind.chat.mode";
const VALID_CONVERSATION_MODES = new Set<ConversationModePreference>([
  DEFAULT_CONVERSATION_MODE,
  "ascolto",
  "riflessione",
  "esplorazione",
  "autoanalisi",
  "specchio",
]);

type PreferenceStorage = Pick<Storage, "getItem" | "setItem">;

function getBrowserPreferenceStorage(): PreferenceStorage | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function isConversationModePreference(
  value: string | null,
): value is ConversationModePreference {
  return value !== null && VALID_CONVERSATION_MODES.has(value as ConversationModePreference);
}

export function loadConversationModePreference(
  storage = getBrowserPreferenceStorage(),
): ConversationModePreference {
  if (!storage) return DEFAULT_CONVERSATION_MODE;

  try {
    const savedMode = storage.getItem(CONVERSATION_MODE_STORAGE_KEY);
    return isConversationModePreference(savedMode) ? savedMode : DEFAULT_CONVERSATION_MODE;
  } catch {
    return DEFAULT_CONVERSATION_MODE;
  }
}

export function saveConversationModePreference(
  mode: ConversationModePreference,
  storage = getBrowserPreferenceStorage(),
) {
  if (!storage) return;
  try {
    storage.setItem(CONVERSATION_MODE_STORAGE_KEY, mode);
  } catch {
    /* preference is optional */
  }
}

// An advanced preference records a choice, not ongoing session consent.
export function resolveRestoredConversationMode(savedMode: ConversationModePreference): {
  mode: ConversationModePreference;
  depth: ConversationDepthId;
  pendingDepth: ConversationDepthId | null;
} {
  if (savedMode === DEFAULT_CONVERSATION_MODE) {
    return { mode: DEFAULT_CONVERSATION_MODE, depth: "ascolto", pendingDepth: null };
  }
  if (isAdvancedConversationDepth(savedMode)) {
    return { mode: DEFAULT_CONVERSATION_MODE, depth: "ascolto", pendingDepth: savedMode };
  }
  return { mode: savedMode, depth: savedMode, pendingDepth: null };
}
