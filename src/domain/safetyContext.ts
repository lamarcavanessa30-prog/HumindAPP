import { createContext, useContext } from "react";
import type { SafetyAssessment, SafetySessionMode } from "./safetyGate";

type SafetyContextValue = {
  mode: SafetySessionMode;
  getMode: () => SafetySessionMode;
  inspect: (text: string, recentUserMessages?: readonly string[]) => SafetyAssessment;
  activateSupport: () => void;
};
export const SafetyContext = createContext<SafetyContextValue | null>(null);
export function useSafety() {
  const context = useContext(SafetyContext);
  if (!context) throw Error("useSafety must be used inside SafetyProvider");
  return context;
}
