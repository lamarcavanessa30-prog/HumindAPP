import { useOnboarding } from "@/domain/onboardingContext";
import { useEffect, useRef, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { useThoughts } from "@/domain/ThoughtsProvider";
import { useSafety } from "@/domain/safetyContext";
import { conversationEvidenceId } from "@/domain/conversationArchive";

export function ConversationArchive() {
  const { memoryAllowed } = useOnboarding();
  const { conversations, vaultId, busy, reviewConversation, deleteConversation } = useThoughts();
  const { mode } = useSafety();
  const [query, setQuery] = useState("");
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const hash = useRouterState({ select: (state) => state.location.hash });
  const target = hash.replace(/^#/, "");
  const archive = useRef<HTMLElement>(null);
  const completedAnchor = useRef("");
  const targetExists =
    target === "conversazioni" ||
    conversations.some((c) =>
      c.turns.some((t) => "note-" + conversationEvidenceId(c.id, t.id) === target),
    );
  useEffect(() => {
    completedAnchor.current = "";
    if (target === "conversazioni" || target.startsWith("note-")) setQuery("");
  }, [target]);
  useEffect(() => {
    if (!vaultId || !targetExists || completedAnchor.current === target) return;
    const frame = requestAnimationFrame(() => {
      const element = document.getElementById(target);
      if (!element || !archive.current?.contains(element)) return;
      element.focus({ preventScroll: true });
      element.scrollIntoView({ block: "start", behavior: "instant" });
      completedAnchor.current = target;
    });
    return () => cancelAnimationFrame(frame);
  }, [vaultId, target, targetExists, query]);
  if (!vaultId) return null;
  const filtered = conversations.filter((c) =>
    c.turns.some((t) =>
      (t.user + " " + t.assistant).toLowerCase().includes(query.trim().toLowerCase()),
    ),
  );
  return (
    <section
      ref={archive}
      id="conversazioni"
      tabIndex={-1}
      aria-label="Conversazioni conservate"
      className="scroll-mt-24 focus:ring-2 focus:ring-ring mb-10 rounded-2xl border bg-card p-4 md:p-6 space-y-4"
    >
      <h2 className="font-display text-2xl">Conversazioni conservate</h2>
      <p className="text-sm text-muted-foreground">
        Solo conversazioni archiviate per tua scelta, nel vault cifrato. Ritrovale qui oppure
        eliminale. Il consenso alle analisi e quello ai documenti sono distinti; vengono azzerati se
        aggiungi altri messaggi. I messaggi di HuMind non sono usati come evidenze personali.
      </p>
      <label className="block text-sm">
        Cerca nelle conversazioni
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="mt-1 block w-full min-w-0 rounded-lg border p-2 bg-background"
        />
      </label>
      {!filtered.length && (
        <p className="text-sm text-muted-foreground">Nessuna conversazione conservata trovata.</p>
      )}
      {filtered.map((c) => (
        <article key={c.id} className="rounded-xl border p-4 space-y-4">
          <h3 className="text-sm font-medium">
            {new Date(c.turns[0].createdAt).toLocaleString("it-IT")} · {c.turns.length}{" "}
            {c.turns.length === 1 ? "scambio" : "scambi"}
          </h3>
          <div className="space-y-3">
            {c.turns.map((t) => (
              <div
                id={"note-" + conversationEvidenceId(c.id, t.id)}
                key={t.id}
                tabIndex={-1}
                aria-label={`Scambio del ${new Date(t.createdAt).toLocaleString("it-IT")}`}
                className="scroll-mt-24 focus:ring-2 focus:ring-ring rounded-lg bg-muted/40 p-3 space-y-2"
              >
                <p className="text-xs text-muted-foreground">
                  {new Date(t.createdAt).toLocaleString("it-IT")} · Tu
                </p>
                <p className="whitespace-pre-wrap break-words">{t.user}</p>
                <p className="text-xs text-muted-foreground">
                  HuMind · risposta della conversazione di prova
                </p>
                <p className="whitespace-pre-wrap break-words">{t.assistant}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-col items-start gap-3 text-sm">
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-1 accent-primary"
                checked={c.analysisAllowed}
                disabled={busy || (!c.analysisAllowed && (!memoryAllowed || mode !== "normal"))}
                onChange={(e) => void reviewConversation(c.id, "analysis", e.target.checked)}
              />
              Autorizza Insight, Mappa e Dream Lab sui miei messaggi
            </label>
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-1 accent-primary"
                checked={c.reportAllowed}
                disabled={
                  busy ||
                  (!c.reportAllowed && (!memoryAllowed || !c.analysisAllowed || mode !== "normal"))
                }
                onChange={(e) => void reviewConversation(c.id, "report", e.target.checked)}
              />
              Rendi selezionabili i miei messaggi in report, lettera e archivio annuale
            </label>
            {pendingDelete === c.id ? (
              <div className="space-y-2">
                <p>
                  Eliminare questa conversazione e i suoi collegamenti? Eventuali note salvate
                  separatamente e file già scaricati restano indipendenti.
                </p>
                <div className="flex flex-wrap gap-3">
                  <button
                    disabled={busy}
                    className="text-destructive underline"
                    onClick={async () => {
                      if (await deleteConversation(c.id)) setPendingDelete(null);
                    }}
                  >
                    Conferma eliminazione conversazione
                  </button>
                  <button onClick={() => setPendingDelete(null)}>Annulla</button>
                </div>
              </div>
            ) : (
              <button
                disabled={busy}
                className="text-destructive underline"
                onClick={() => setPendingDelete(c.id)}
              >
                Elimina conversazione
              </button>
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
