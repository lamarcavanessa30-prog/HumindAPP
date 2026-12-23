import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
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
  addThought: (input: NewThoughtInput) => Promise<Thought | null>;
  reviewThought: (id: string, allowed: boolean) => Promise<boolean>;
  reviewAnalysis: (id: string, allowed: boolean) => Promise<boolean>;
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
        vault.current = opened;
        setVaultId(opened.id);
        setThoughts(opened.list());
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
        if (!vault.current) throw new Error("Vault bloccato");
        await vault.current.save(transform(vault.current.list()));
        setThoughts(vault.current.list());
      }),
    [perform],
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
    (id: string, allowed: boolean, purpose: "chat" | "analysis") => {
      const note = vault.current?.list().find((t) => t.id === id);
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
                ...(purpose === "chat" ? { memoryAllowed: allowed } : { analysisAllowed: allowed }),
              }
            : t,
        ),
      );
    },
    [change, getMode],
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
        addThought,
        reviewThought: (id, allowed) => updateConsent(id, allowed, "chat"),
        reviewAnalysis: (id, allowed) => updateConsent(id, allowed, "analysis"),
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
  return value;
}
