export type OnboardingStatus = "not_started" | "in_progress" | "completed" | "skipped";

export type OptionalProfileCompletionStatus = "empty" | "partial" | "complete";

export type OnboardingState = {
  onboardingStatus: OnboardingStatus;
  profileCompletionStatus: OptionalProfileCompletionStatus;
  skippedOnboarding: boolean;
  lastReminderAt: string | null;
  canShowFutureReminder: boolean;
};

export const DEFAULT_ONBOARDING_STATE: OnboardingState = {
  onboardingStatus: "not_started",
  profileCompletionStatus: "empty",
  skippedOnboarding: false,
  lastReminderAt: null,
  canShowFutureReminder: false,
};

export function createOnboardingState(overrides: Partial<OnboardingState> = {}): OnboardingState {
  return {
    ...DEFAULT_ONBOARDING_STATE,
    ...overrides,
  };
}

export function shouldShowOptionalOnboardingCard(state: OnboardingState) {
  return state.onboardingStatus !== "completed" && !state.skippedOnboarding;
}

// Browser-level, versioned choice only. No answers, identifiers or note content.
export type MemoryChoice = "allow" | "deny";
export const MEMORY_CHOICE_KEY = "humind.onboarding.privacy.v1";
type ChoiceStorage = Pick<Storage, "getItem" | "setItem">;

export function readMemoryChoice(storage: Pick<Storage, "getItem">): MemoryChoice | null {
  try {
    const raw = storage.getItem(MEMORY_CHOICE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw);
    return value?.version === 1 &&
      value.noticeAccepted === true &&
      (value.memory === "allow" || value.memory === "deny")
      ? value.memory
      : null;
  } catch {
    return null;
  }
}

export function writeMemoryChoice(
  storage: ChoiceStorage,
  noticeAccepted: boolean,
  memory: MemoryChoice | null,
): boolean {
  if (!noticeAccepted || (memory !== "allow" && memory !== "deny")) return false;
  try {
    storage.setItem(
      MEMORY_CHOICE_KEY,
      JSON.stringify({ version: 1, noticeAccepted: true, memory }),
    );
    return readMemoryChoice(storage) === memory;
  } catch {
    return false;
  }
}

// Require both the tab's explicit state and a fresh matching choice in storage.
export function memoryEnabled(storage: Pick<Storage, "getItem">, local: MemoryChoice | null) {
  return local === "allow" && readMemoryChoice(storage) === "allow";
}

// Optional session preference only. This list must never change a memory or analysis consent.
export const REFLECTION_FOCUS_OPTIONS = [
  { value: "all", label: "Voglio tenere traccia di tutto" },
  { value: "thoughts", label: "Pensieri e riflessioni" },
  { value: "emotions", label: "Emozioni e situazioni" },
  { value: "dreams", label: "Sogni" },
  { value: "questions", label: "Domande da portare in seduta" },
  { value: "", label: "Non rispondo" },
] as const;
