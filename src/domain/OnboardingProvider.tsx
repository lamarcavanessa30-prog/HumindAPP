import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  memoryEnabled,
  readMemoryChoice,
  writeMemoryChoice,
  type MemoryChoice,
} from "./onboardingState";
import { EMPTY_PROFILE, OnboardingContext, type OptionalProfile } from "./onboardingContext";
import { useSafety } from "./safetyContext";

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const { getMode, mode } = useSafety();
  const choiceRef = useRef<MemoryChoice | null>(null);
  const localDenial = useRef(false);
  const [choice, setChoice] = useState<MemoryChoice | null>(null);
  const [ready, setReady] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const [profile, setProfileState] = useState<OptionalProfile>(EMPTY_PROFILE);
  const clearProfile = useCallback(() => setProfileState(EMPTY_PROFILE), []);
  const update = useCallback((next: MemoryChoice | null) => {
    choiceRef.current = next;
    setChoice(next);
  }, []);
  const refresh = useCallback(() => {
    if (localDenial.current) return;
    try {
      update(readMemoryChoice(window.localStorage));
    } catch {
      update(null);
    }
    setReady(true);
  }, [update]);
  useEffect(() => {
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [refresh]);
  useEffect(() => {
    window.addEventListener("pagehide", clearProfile);
    window.addEventListener("pageshow", clearProfile);
    return () => {
      window.removeEventListener("pagehide", clearProfile);
      window.removeEventListener("pageshow", clearProfile);
    };
  }, [clearProfile]);
  useEffect(() => {
    if (mode === "support") clearProfile();
  }, [mode, clearProfile]);

  const getMemoryAllowed = useCallback(() => {
    try {
      return !localDenial.current && memoryEnabled(window.localStorage, choiceRef.current);
    } catch {
      return false;
    }
  }, []);
  const choose = useCallback(
    (accepted: boolean, next: MemoryChoice) => {
      if (!accepted || (next === "allow" && getMode() !== "normal")) return false;
      let persisted = false;
      try {
        persisted = writeMemoryChoice(window.localStorage, accepted, next);
      } catch {
        // A blocked browser storage must not grant memory.
      }
      if (persisted) {
        localDenial.current = false;
        setWarning(null);
        update(next);
        if (next === "deny") clearProfile();
        return true;
      }
      localDenial.current = true;
      update(next === "deny" || choiceRef.current !== null ? "deny" : null);
      clearProfile();
      setWarning(
        "Preferenza non salvata nel browser. In questa scheda la memoria è disattivata; la modifica nelle altre schede non è confermata. Riprova dalle impostazioni.",
      );
      return next === "deny";
    },
    [getMode, update, clearProfile],
  );

  return (
    <OnboardingContext.Provider
      value={{
        ready,
        choice,
        memoryAllowed: ready && choice === "allow" && getMemoryAllowed(),
        warning,
        getMemoryAllowed,
        choose,
        profile,
        setProfile: (next) => {
          if (getMode() === "normal") setProfileState(next);
        },
        clearProfile,
      }}
    >
      {children}
    </OnboardingContext.Provider>
  );
}
