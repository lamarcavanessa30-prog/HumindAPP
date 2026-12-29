import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createThought, isValidThought, type NewThoughtInput, type Thought } from "./thoughts";
import {
  appendConversationTurn,
  conversationEvidence,
  createConversation,
  mayUseConversation,
  type ArchivedConversation,
  type ArchivedTurn,
} from "./conversationArchive";
import { matchesVaultSnapshot, openVault, type ThoughtVault } from "./thoughtVault";
import { deleteLegacy, migrateLegacy, type LegacySnapshot } from "./legacyArchive";
import { useOnboarding } from "./onboardingContext";
import { useSafety } from "./safetyContext";
import { isSafetyBlocked, mayChangeSafetyConsent } from "./safetyGate";

type ThoughtsContextValue = {
  thoughts: Thought[];
  conversations: ArchivedConversation[];
  analysisThoughts: Thought[];
  documentThoughts: Thought[];
  getDocumentThoughts: () => Thought[] | null;
  archiveTurn: (id: string, turn: ArchivedTurn, stillAllowed: () => boolean) => Promise<boolean>;
  reviewConversation: (
    id: string,
    purpose: "analysis" | "report",
    allowed: boolean,
  ) => Promise<boolean>;
  deleteConversation: (id: string) => Promise<boolean>;
  vaultId: string | null;
  busy: boolean;
  error: string | null;
  notice: string | null;
  unlock: (id: string, password: string, create: boolean) => Promise<boolean>;
  lock: () => void;
  /** Fresh snapshot for any new cognitive or export action. Null if locked/invalidated. */
  getCurrentThoughts: () => Thought[] | null;
  getMemoryThoughts: () => Thought[] | null;
  verifyVault: () => boolean;
  verifyExportSnapshot: (notes: Thought[], archive: ArchivedConversation[]) => boolean;
  hasCurrentVault: () => boolean;
  addThought: (input: NewThoughtInput) => Promise<Thought | null>;
  reviewThought: (id: string, allowed: boolean) => Promise<boolean>;
  reviewAnalysis: (id: string, allowed: boolean) => Promise<boolean>;
  setReportExcluded: (id: string, excluded: boolean) => Promise<boolean>;
  deleteThought: (id: string) => Promise<boolean>;
  clearThoughts: () => Promise<boolean>;
  destroyVault: (confirmedId: string) => Promise<boolean>;
  removeLegacy: (snapshot: LegacySnapshot, confirmation: string) => Promise<boolean>;
  importLegacy: (snapshot: LegacySnapshot, confirmation: string) => Promise<boolean>;
};
const ThoughtsContext = createContext<ThoughtsContextValue | null>(null);

export function ThoughtsProvider({ children }: { children: ReactNode }) {
  const { getMode, inspect } = useSafety();
  const { memoryAllowed, getMemoryAllowed, clearProfile } = useOnboarding();
  const vault = useRef<ThoughtVault | null>(null);
  const inFlight = useRef(false);
  const [thoughts, setThoughts] = useState<Thought[]>([]);
  const [conversations, setConversations] = useState<ArchivedConversation[]>([]);
  const analysisThoughts = useMemo(
    () => (memoryAllowed ? [...thoughts, ...conversationEvidence(conversations, "analysis")] : []),
    [thoughts, conversations, memoryAllowed],
  );
  const documentThoughts = useMemo(
    () => (memoryAllowed ? [...thoughts, ...conversationEvidence(conversations, "document")] : []),
    [thoughts, conversations, memoryAllowed],
  );
  const [vaultId, setVaultId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const invalidate = useCallback(() => {
    vault.current = null;
    clearProfile();
    setVaultId(null);
    setThoughts([]);
    setConversations([]);
    setError(
      "Il vault è cambiato o non è disponibile. Per la tua privacy è stato bloccato: riaprilo.",
    );
  }, [clearProfile]);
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
  const getMemoryThoughts = useCallback(() => {
    return getMemoryAllowed() ? getCurrentThoughts() : [];
  }, [getCurrentThoughts, getMemoryAllowed]);
  const getDocumentThoughts = useCallback(() => {
    if (!getMemoryAllowed()) return null;
    const current = getCurrentThoughts();
    if (!current || !vault.current) return null;
    const opened = vault.current;
    const archive = opened.listConversations();
    if (!opened.isCurrent()) {
      invalidate();
      return null;
    }
    return [...current, ...conversationEvidence(archive, "document")];
  }, [getCurrentThoughts, invalidate, getMemoryAllowed]);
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
    setNotice(null);
    try {
      await action();
      return true;
    } catch {
      setError(
        "Operazione non confermata. Controlla lo stato del vault e dell’archivio prima di riprovare.",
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
        const mayCreate = () => getMemoryAllowed() && getMode() === "normal";
        if (create && !mayCreate()) throw new Error("Memoria non autorizzata");
        const opened = await openVault(window.localStorage, id, password, create, mayCreate);
        const snapshot = opened.list();
        if (!opened.isCurrent()) throw new Error("Vault modificato");
        clearProfile();
        vault.current = opened;
        setVaultId(opened.id);
        setThoughts(snapshot);
        setConversations(opened.listConversations());
      }),
    [perform, getMemoryAllowed, getMode, clearProfile],
  );

  const lock = useCallback(() => {
    if (inFlight.current) return;
    vault.current = null;
    clearProfile();
    setVaultId(null);
    setThoughts([]);
    setConversations([]);
    setError(null);
  }, [clearProfile]);

  const change = useCallback(
    (transform: (current: Thought[]) => Thought[], mayCommit: () => boolean = () => true) =>
      perform(async () => {
        const current = getCurrentThoughts();
        if (!current || !vault.current) throw new Error("Vault bloccato");
        const opened = vault.current;
        try {
          await opened.save(transform(current), {
            mayCommit: () => vault.current === opened && mayCommit(),
          });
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

  const changeConversation = useCallback(
    (
      transform: (current: ArchivedConversation[]) => ArchivedConversation[],
      mayCommit: () => boolean = () => true,
    ) =>
      perform(async () => {
        if (!verifyVault() || !vault.current || !mayCommit())
          throw new Error("Vault o consenso non disponibili");
        const opened = vault.current;
        try {
          await opened.saveConversations(transform(opened.listConversations()), {
            mayCommit: () => vault.current === opened && mayCommit(),
          });
        } catch (error) {
          if (!opened.isCurrent()) invalidate();
          throw error;
        }
        if (vault.current !== opened || !opened.isCurrent()) {
          invalidate();
          throw new Error("Vault modificato");
        }
        setConversations(opened.listConversations());
      }),
    [perform, verifyVault, invalidate],
  );
  const archiveTurn = useCallback(
    (id: string, turn: ArchivedTurn, stillAllowed: () => boolean) =>
      changeConversation(
        (current) => {
          const previous = current.find((c) => c.id === id);
          const next = appendConversationTurn(previous ?? createConversation(id), turn);
          return [next, ...current.filter((c) => c.id !== id)];
        },
        () => stillAllowed() && getMemoryAllowed() && getMode() === "normal",
      ),
    [changeConversation, getMode, getMemoryAllowed],
  );

  const reviewConversation = useCallback(
    (id: string, purpose: "analysis" | "report", allowed: boolean) =>
      changeConversation(
        (current) => {
          const c = current.find((c) => c.id === id);
          if (
            !c ||
            (allowed && (!mayUseConversation(c) || (purpose === "report" && !c.analysisAllowed)))
          )
            throw new Error("Consenso non disponibile");
          return current.map((item) =>
            item.id !== id
              ? item
              : purpose === "analysis"
                ? {
                    ...item,
                    analysisAllowed: allowed,
                    reportAllowed: allowed ? item.reportAllowed : false,
                  }
                : { ...item, reportAllowed: allowed },
          );
        },
        () => !allowed || (getMemoryAllowed() && getMode() === "normal"),
      ),
    [changeConversation, getMode, getMemoryAllowed],
  );

  const addThought = useCallback(
    async (input: NewThoughtInput) => {
      if (isSafetyBlocked(inspect(input.text + "\n" + (input.dreamAssociation ?? "")))) {
        setError("Nuova memorizzazione sospesa. Le note esistenti non sono state modificate.");
        return null;
      }
      if (!getMemoryAllowed()) {
        setError("Memoria locale disattivata. Puoi utilizzare la chat senza memoria.");
        return null;
      }
      const thought = createThought(input);
      if (!isValidThought(thought)) {
        setError("Nota non valida: inserisci un testo da 1 a 20.000 caratteri.");
        return null;
      }
      const saved = await change(
        (current) => [thought, ...current],
        () => getMemoryAllowed() && getMode() === "normal",
      );
      return saved ? thought : null;
    },
    [change, inspect, getMode, getMemoryAllowed],
  );

  const destroyVault = useCallback(
    (confirmedId: string) =>
      perform(async () => {
        if (!verifyVault() || !vault.current) throw new Error("Vault bloccato");
        const opened = vault.current;
        try {
          await opened.destroy(confirmedId);
        } catch (error) {
          if (!opened.isCurrent()) invalidate();
          throw error;
        }
        vault.current = null;
        clearProfile();
        setVaultId(null);
        setThoughts([]);
        setConversations([]);
        setNotice(
          "Vault eliminato dalla memoria locale dell’app. I file già scaricati restano fuori da HuMind.",
        );
      }),
    [perform, verifyVault, invalidate, clearProfile],
  );

  const removeLegacy = useCallback(
    (snapshot: LegacySnapshot, confirmation: string) =>
      perform(async () => {
        await deleteLegacy(window.localStorage, snapshot, confirmation);
        setNotice("Vecchio archivio locale eliminato. Gli altri vault non sono stati modificati.");
      }),
    [perform],
  );

  const importLegacy = useCallback(
    (snapshot: LegacySnapshot, confirmation: string) =>
      perform(async () => {
        if (!getMemoryAllowed() || getMode() !== "normal" || !verifyVault() || !vault.current)
          throw new Error("Migrazione non disponibile");
        const opened = vault.current;
        const result = await migrateLegacy(
          window.localStorage,
          snapshot,
          opened,
          confirmation,
          () =>
            getMemoryAllowed() &&
            getMode() === "normal" &&
            vault.current === opened &&
            opened.isCurrent(),
        );
        if (vault.current !== opened || !opened.isCurrent()) {
          invalidate();
          throw new Error("Vault modificato");
        }
        setThoughts(opened.list());
        setNotice(
          result === "migrated"
            ? "Migrazione verificata: note nel vault cifrato, vecchio archivio rimosso. Nessun consenso importato."
            : "Note copiate nel vault cifrato, ma rimozione del vecchio archivio non confermata. Controlla e riprova senza duplicare le note.",
        );
      }),
    [perform, verifyVault, getMode, invalidate, getMemoryAllowed],
  );

  const updateConsent = useCallback(
    (id: string, allowed: boolean, purpose: "chat" | "analysis" | "report") => {
      const note = getCurrentThoughts()?.find((t) => t.id === id);
      if (
        !note ||
        (allowed && !getMemoryAllowed()) ||
        !mayChangeSafetyConsent(note, allowed, getMode())
      ) {
        setError(
          "Autorizzazione non disponibile. La revoca e la cancellazione restano disponibili.",
        );
        return Promise.resolve(false);
      }
      return change(
        (current) =>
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
        () => !allowed || (getMemoryAllowed() && getMode() === "normal"),
      );
    },
    [change, getMode, getCurrentThoughts, getMemoryAllowed],
  );

  return (
    <ThoughtsContext.Provider
      value={{
        thoughts,
        conversations,
        analysisThoughts,
        documentThoughts,
        getDocumentThoughts,
        archiveTurn,
        reviewConversation,
        deleteConversation: (id) =>
          changeConversation((current) => current.filter((c) => c.id !== id)),
        vaultId,
        busy,
        error,
        notice,
        destroyVault,
        removeLegacy,
        importLegacy,
        unlock,
        lock,
        verifyVault,
        verifyExportSnapshot: (notes, archive) =>
          verifyVault() && !inFlight.current && matchesVaultSnapshot(vault.current, notes, archive),
        hasCurrentVault,
        getCurrentThoughts,
        getMemoryThoughts,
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
  return stale
    ? {
        ...value,
        vaultId: null,
        thoughts: [],
        conversations: [],
        analysisThoughts: [],
        documentThoughts: [],
      }
    : value;
}
