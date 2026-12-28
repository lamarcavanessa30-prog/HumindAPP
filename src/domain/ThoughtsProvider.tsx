import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createThought, isValidThought, type NewThoughtInput, type Thought } from "./thoughts";
import { openVault, type ThoughtVault } from "./thoughtVault";
import { useSafety } from "./safetyContext";
import { isSafetyBlocked, mayChangeSafetyConsent } from "./safetyGate";

type ThoughtsContextValue = {
  thoughts: Thought[];
  vaultId: string | null;
  busy: boolean;
  error: string | null;
  unlock: (id: string, password: string, create: boolean) => Promise<boolean>;
  lock: () => void;
  /** Fresh snapshot for any new cognitive or export action. Null if locked/invalidated. */
  getCurrentThoughts: () => Thought[] | null;
  verifyVault: () => boolean;
  hasCurrentVault: () => boolean;
  addThought: (input: NewThoughtInput) => Promise<Thought | null>;
  reviewThought: (id: string, allowed: boolean) => Promise<boolean>;
  reviewAnalysis: (id: string, allowed: boolean) => Promise<boolean>;
  setReportExcluded: (id: string, excluded: boolean) => Promise<boolean>;
  deleteThought: (id: string) => Promise<boolean>;
  clearThoughts: () => Promise<boolean>;
};
const ThoughtsContext = createContext<ThoughtsContextValue | null>(null);

export function ThoughtsProvider({ children }: { children: ReactNode }) {
  const { getMode, inspect } = useSafety();
  const vault = useRef<ThoughtVault | null>(null);
  const inFlight = useRef(false);
  const [thoughts, setThoughts] = useState<Thought[]>([]);
  const [vaultId, setVaultId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const invalidate = useCallback(() => {
    vault.current = null;
    setVaultId(null);
    setThoughts([]);
    setError(
      "Il vault è cambiato o non è disponibile. Per la tua privacy è stato bloccato: riaprilo.",
    );
  }, []);
  const hasCurrentVault = useCallback(() => vault.current?.isCurrent() === true, []);
  const verifyVault = useCallback(() => {
    if (!vault.current) return false;
    if (vault.current.isCurrent()) return true;
    invalidate();
    return false;
  }, [invalidate]);
  const getCurrentThoughts = useCallback(() => {
    if (!verifyVault()) return null;
    const opened = vault.current!;
    const snapshot = opened.list();
    if (!opened.isCurrent()) {
      invalidate();
      return null;
    }
    return snapshot;
  }, [verifyVault, invalidate]);
  useEffect(() => {
    const recheck = () => {
      if (vault.current) verifyVault();
    };
    // Re-read the exact encrypted revision on cross-tab updates, focus and resume.
    window.addEventListener("storage", recheck);
    window.addEventListener("focus", recheck);
    document.addEventListener("visibilitychange", recheck);
    return () => {
      window.removeEventListener("storage", recheck);
      window.removeEventListener("focus", recheck);
      document.removeEventListener("visibilitychange", recheck);
    };
  }, [verifyVault]);

  const perform = useCallback(async (action: () => Promise<void>) => {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      await action();
      return true;
    } catch {
      setError(
        "Operazione non riuscita. Nessun dato confermato come salvato. Controlla il vault e riprova.",
      );
      return false;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, []);

  const unlock = useCallback(
    (id: string, password: string, create: boolean) =>
      perform(async () => {
        if (vault.current) throw new Error("Blocca prima il vault attuale");
        const opened = await openVault(window.localStorage, id, password, create);
        const snapshot = opened.list();
        if (!opened.isCurrent()) throw new Error("Vault modificato");
        vault.current = opened;
        setVaultId(opened.id);
        setThoughts(snapshot);
      }),
    [perform],
  );

  const lock = useCallback(() => {
    if (inFlight.current) return;
    vault.current = null;
    setVaultId(null);
    setThoughts([]);
    setError(null);
  }, []);

  const change = useCallback(
    (transform: (current: Thought[]) => Thought[]) =>
      perform(async () => {
        const current = getCurrentThoughts();
        if (!current || !vault.current) throw new Error("Vault bloccato");
        const opened = vault.current;
        try {
          await opened.save(transform(current));
        } catch (error) {
          if (!opened.isCurrent()) invalidate();
          throw error;
        }
        // A storage event can lock the vault while an async write is running.
        if (vault.current !== opened || !opened.isCurrent()) {
          invalidate();
          throw new Error("Vault modificato");
        }
        setThoughts(opened.list());
      }),
    [perform, getCurrentThoughts, invalidate],
  );

  const addThought = useCallback(
    async (input: NewThoughtInput) => {
      if (isSafetyBlocked(inspect(input.text + "\n" + (input.dreamAssociation ?? "")))) {
        setError("Nuova memorizzazione sospesa. Le note esistenti non sono state modificate.");
        return null;
      }
      const thought = createThought(input);
      if (!isValidThought(thought)) {
        setError("Nota non valida: inserisci un testo da 1 a 20.000 caratteri.");
        return null;
      }
      const saved = await change((current) => [thought, ...current]);
      return saved ? thought : null;
    },
    [change, inspect],
  );

  const updateConsent = useCallback(
    (id: string, allowed: boolean, purpose: "chat" | "analysis" | "report") => {
      const note = getCurrentThoughts()?.find((t) => t.id === id);
      if (!note || !mayChangeSafetyConsent(note, allowed, getMode())) {
        setError(
          "Autorizzazione non disponibile. La revoca e la cancellazione restano disponibili.",
        );
        return Promise.resolve(false);
      }
      return change((current) =>
        current.map((t) =>
          t.id === id
            ? {
                ...t,
                ...(purpose === "chat"
                  ? { memoryAllowed: allowed }
                  : purpose === "analysis"
                    ? { analysisAllowed: allowed }
                    : { reportExcluded: !allowed }),
              }
            : t,
        ),
      );
    },
    [change, getMode, getCurrentThoughts],
  );

  return (
    <ThoughtsContext.Provider
      value={{
        thoughts,
        vaultId,
        busy,
        error,
        unlock,
        lock,
        verifyVault,
        hasCurrentVault,
        getCurrentThoughts,
        addThought,
        reviewThought: (id, allowed) => updateConsent(id, allowed, "chat"),
        reviewAnalysis: (id, allowed) => updateConsent(id, allowed, "analysis"),
        setReportExcluded: (id, excluded) => updateConsent(id, !excluded, "report"),
        deleteThought: (id) => change((current) => current.filter((t) => t.id !== id)),
        clearThoughts: () => change(() => []),
      }}
    >
      {children}
    </ThoughtsContext.Provider>
  );
}

export function useThoughts() {
  const value = useContext(ThoughtsContext);
  if (!value) throw new Error("useThoughts must be used inside ThoughtsProvider");
  // Before any new render of note/analysis surfaces, don't expose an obsolete
  // snapshot even if a cross-tab storage event has not been delivered yet.
  const stale = value.vaultId !== null && !value.hasCurrentVault();
  const verify = value.verifyVault;
  useEffect(() => {
    if (stale) verify();
  }, [stale, verify]);
  return stale ? { ...value, vaultId: null, thoughts: [] } : value;
}
