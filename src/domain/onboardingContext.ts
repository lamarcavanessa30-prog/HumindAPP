import { createContext, useContext } from "react";
import type { MemoryChoice } from "./onboardingState";

export type OptionalProfile = { name: string; therapy: string; focus: string };
export const EMPTY_PROFILE: OptionalProfile = { name: "", therapy: "", focus: "" };

type OnboardingContextValue = {
  ready: boolean;
  choice: MemoryChoice | null;
  memoryAllowed: boolean;
  warning: string | null;
  getMemoryAllowed: () => boolean;
  choose: (accepted: boolean, choice: MemoryChoice) => boolean;
  profile: OptionalProfile;
  setProfile: (profile: OptionalProfile) => void;
  clearProfile: () => void;
};

export const OnboardingContext = createContext<OnboardingContextValue | null>(null);
export function useOnboarding() {
  const value = useContext(OnboardingContext);
  if (!value) throw new Error("Onboarding provider missing");
  return value;
}
