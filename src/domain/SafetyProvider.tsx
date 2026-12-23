import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  assessSafetyContext,
  isSafetyBlocked,
  loadSafetySession,
  persistSupportSession,
  type SafetySessionMode,
} from "./safetyGate";

import { SafetyContext } from "./safetyContext";

function tabStorage() {
  try {
    return typeof window === "undefined" ? undefined : window.sessionStorage;
  } catch {
    return undefined;
  }
}

// One provider per app/tab, outside vault-keyed and route-keyed subtrees. State
// can only advance to support in this prototype, never clear on an ordinary turn.
export function SafetyProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<SafetySessionMode>("checking");
  const current = useRef<SafetySessionMode>("checking");
  useEffect(() => {
    if (current.current !== "checking") return;
    current.current = loadSafetySession(tabStorage());
    setMode(current.current);
  }, []);
  const getMode = useCallback(() => current.current, []);
  const activateSupport = useCallback(() => {
    current.current = persistSupportSession(tabStorage());
    setMode(current.current);
  }, []);
  const inspect = useCallback(
    (text: string, recentUserMessages?: readonly string[]) => {
      const assessment = assessSafetyContext({ text, recentUserMessages, mode: current.current });
      if (
        isSafetyBlocked(assessment) &&
        current.current !== "support" &&
        current.current !== "checking"
      ) {
        activateSupport();
      }
      return assessment;
    },
    [activateSupport],
  );
  return (
    <SafetyContext.Provider value={{ mode, getMode, inspect, activateSupport }}>
      {children}
    </SafetyContext.Provider>
  );
}
