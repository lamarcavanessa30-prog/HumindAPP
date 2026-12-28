import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Sparkles, Send, BookMarked } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { composeNarrativeReply, type NarrativeEvidence } from "@/domain/narrativeEngine";
import { assessSafety, isSafetyBlocked, replyForSafety } from "@/domain/safetyGate";
import { useSafety } from "@/domain/safetyContext";
import {
  analyzeConversationDepth,
  getNewAdvancedOffer,
  isAdvancedConversationDepth,
  type ConversationDepthId,
} from "@/domain/conversationAdaptation";
import {
  DEFAULT_CONVERSATION_MODE,
  loadConversationModePreference,
  resolveRestoredConversationMode,
  saveConversationModePreference,
  type ConversationModePreference,
} from "@/domain/conversationPreferences";
import {
  runConversationPipeline,
  type ConversationPipelineMessage,
} from "@/domain/conversationPipeline";
import { useThoughts } from "@/domain/ThoughtsProvider";

export const Route = createFileRoute("/_app/chat")({
  component: ChatPage,
});

type Msg = {
  id: string;
  from: "me" | "ai";
  text: string;
  refs?: NarrativeEvidence[];
  level?: DepthId;
};
type DepthId = ConversationDepthId;
type ModeId = ConversationModePreference;

type Depth = {
  id: DepthId;
  label: string;
  dot: string;
  ring: string;
  tagline: string;
  description: string;
  guide: string;
  advanced?: boolean;
  warning?: string;
};

const DEPTHS: Depth[] = [
  {
    id: "ascolto",
    label: "Ascolto",
    dot: "bg-emerald-500",
    ring: "ring-emerald-500/40",
    tagline: "Ti ascolto.",
    description: "Spazio, attenzione e chiarimento leggero. Nessuna interpretazione.",
    guide: "Hu-Mind ascolta e aiuta a chiarire. Non scava, non conclude.",
  },
  {
    id: "riflessione",
    label: "Riflessione",
    dot: "bg-sky-500",
    ring: "ring-sky-500/40",
    tagline: "Riflettiamo insieme.",
    description:
      "Osservazioni leggere, collegamenti semplici, domande aperte. Profondità moderata.",
    guide: "Hu-Mind propone osservazioni leggere e domande aperte. Modalità predefinita.",
  },
  {
    id: "esplorazione",
    label: "Esplorazione",
    dot: "bg-violet-500",
    ring: "ring-violet-500/40",
    tagline: "Cerchiamo significati.",
    description:
      "Più curiosità, ricerca di significati, collegamenti tra eventi, Domande Vive più frequenti.",
    guide: "Hu-Mind esplora temi ricorrenti e propone collegamenti tra esperienze diverse.",
  },
  {
    id: "autoanalisi",
    label: "Autoanalisi",
    dot: "bg-amber-500",
    ring: "ring-amber-500/40",
    tagline: "Guardiamo i pattern.",
    description:
      "Analisi di pattern longitudinali e collegamenti tra periodi diversi. Uso più intenso dei framework.",
    guide:
      "Hu-Mind osserva ricorrenze narrative e pattern longitudinali. Mai etichette, mai conclusioni su chi sei.",
    advanced: true,
    warning: "Questa modalità può portare a riflessioni profonde e a domande impegnative.",
  },
  {
    id: "specchio",
    label: "Specchio",
    dot: "bg-zinc-700",
    ring: "ring-zinc-500/40",
    tagline: "Ti restituisco ciò che osservo.",
    description:
      "Restituzione di pattern, contraddizioni e contrasti tra dichiarazioni e comportamenti. Nessuna interpretazione.",
    guide: "Lo Specchio osserva e restituisce. Non interpreta, non giudica, non conclude.",
    advanced: true,
    warning: "Questa modalità restituisce osservazioni dirette. Può risultare confrontante.",
  },
];

const AUTO_MODE = {
  id: DEFAULT_CONVERSATION_MODE,
  label: "Automatica ⭐ (Consigliata)",
  description: "Hu-Mind adatta profondità, ritmo e stile in base alla scrittura.",
};

function formatThoughtRef(createdAt: string) {
  return new Intl.DateTimeFormat("it-IT", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(createdAt));
}

function ChatPage() {
  const { addThought, getCurrentThoughts, vaultId, busy } = useThoughts();
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const { mode: safetyMode, getMode, inspect } = useSafety();
  const safetyHold = safetyMode !== "normal";
  const [modeId, setModeId] = useState<ModeId>(DEFAULT_CONVERSATION_MODE);
  const [depthId, setDepthId] = useState<DepthId>("ascolto");
  const [modeRestored, setModeRestored] = useState(false);
  const [acknowledgedAdvanced, setAcknowledgedAdvanced] = useState<Record<string, boolean>>({});
  const [pendingDepth, setPendingDepth] = useState<Depth | null>(null);
  const [advancedOffer, setAdvancedOffer] = useState<Depth | null>(null);
  const offeredDepths = useRef(new Set<DepthId>());
  const [depthPanelOpen, setDepthPanelOpen] = useState(false);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const messageListRef = useRef<HTMLDivElement>(null);
  const dialogReturnRef = useRef<HTMLElement | null>(null);
  const cancelDepthRef = useRef<HTMLButtonElement>(null);
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: "intro",
      from: "ai",
      text: "Questa è una conversazione di prova: il motore locale può riconoscere alcune dichiarazioni e cercare note autorizzate. Non usa ancora un modello AI. Nessun salvataggio automatico.",
      level: "ascolto",
    },
  ]);
  const [input, setInput] = useState("");
  useEffect(() => {
    const list = messageListRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, advancedOffer, safetyHold]);
  const dismissAdvanced = () => {
    setPendingDepth(null);
    setAdvancedOffer(null);
  };
  const openDepthDialog = (next: Depth) => {
    dialogReturnRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    offeredDepths.current.add(next.id);
    setPendingDepth(next);
  };
  // Restore only the user's mode preference. Conversation content stays out of localStorage.
  useEffect(() => {
    if (safetyMode === "checking") return;
    if (safetyMode === "support") {
      setModeId("ascolto");
      setDepthId("ascolto");
      setPendingDepth(null);
      setAdvancedOffer(null);
      setDepthPanelOpen(false);
      setAcknowledgedAdvanced({});
      setModeRestored(true);
      return;
    }
    const restored = resolveRestoredConversationMode(loadConversationModePreference());
    setModeId(restored.mode);
    setDepthId(restored.depth);
    if (restored.pendingDepth) offeredDepths.current.add(restored.pendingDepth);
    setPendingDepth(DEPTHS.find((item) => item.id === restored.pendingDepth) ?? null);
    setModeRestored(true);
  }, [safetyMode]);

  // TODO: Replace local preference persistence with the future conversation backend.
  useEffect(() => {
    if (modeRestored && safetyMode === "normal") saveConversationModePreference(modeId);
  }, [modeId, modeRestored, safetyMode]);

  const depth = DEPTHS.find((d) => d.id === depthId) ?? DEPTHS[1];
  const requestDepth = (next: Depth) => {
    if (getMode() !== "normal") return;
    if (isAdvancedConversationDepth(next.id) && !acknowledgedAdvanced[next.id]) {
      openDepthDialog(next);
      return;
    }
    setAdvancedOffer(null);
    if (next.id === depth.id) {
      setModeId(next.id);
      return;
    }
    setModeId(next.id);
    setDepthPanelOpen(false);
    applyDepth(next);
  };

  const applyDepth = (next: Depth) => {
    setDepthId(next.id);
    setMessages((m) => [
      ...m,
      {
        id: crypto.randomUUID(),
        from: "ai",
        text: `Cambio di profondità — ora siamo in modalità ${next.label}. ${next.tagline}`,
        level: next.id,
      },
    ]);
  };

  const confirmAdvanced = () => {
    if (!pendingDepth || getMode() !== "normal") return;
    setAcknowledgedAdvanced((a) => ({ ...a, [pendingDepth.id]: true }));
    setModeId(pendingDepth.id);
    applyDepth(pendingDepth);
    dismissAdvanced();
    setDepthPanelOpen(false);
  };

  const activateAutomaticMode = () => {
    if (getMode() !== "normal") return;
    dismissAdvanced();
    setDepthPanelOpen(false);
    setModeId(DEFAULT_CONVERSATION_MODE);
  };

  const send = () => {
    const text = input.trim();
    if (!text || text.length > 20000 || getMode() === "checking") return;
    const id = crypto.randomUUID();
    setInput("");
    const userMessage: Msg = { id, from: "me", text };
    const continuingSupport = getMode() === "support" && !isSafetyBlocked(assessSafety(text));
    const safety = inspect(
      text,
      messages.filter((m) => m.from === "me").map((m) => m.text),
    );
    if (isSafetyBlocked(safety)) {
      dismissAdvanced();
      setDepthPanelOpen(false);
      setAcknowledgedAdvanced({});
      setDepthId("ascolto");
      setModeId("ascolto");
      setMessages((m) => [
        ...m,
        userMessage,
        {
          id: crypto.randomUUID(),
          from: "ai",
          text: replyForSafety(safety, continuingSupport),
          level: "ascolto",
        },
      ]);
      return;
    }
    // Before any new memory-dependent work, reject stale authorization snapshots.
    const thoughts = vaultId ? getCurrentThoughts() : [];
    if (!thoughts) return;
    const recentConversation: ConversationPipelineMessage[] = messages.slice(-6).map((message) => ({
      role: message.from === "me" ? "user" : "assistant",
      text: message.text,
    }));
    const result = runConversationPipeline({
      eventId: id,
      currentUserMessage: text,
      recentMessages: recentConversation,
      conversationMode: modeId,
      thoughts,
      safetyMode: getMode(),
    });
    const recentUserTexts = [
      ...messages
        .filter((m) => m.from === "me")
        .slice(-3)
        .map((m) => m.text),
      text,
    ];
    const adaptation =
      modeId === DEFAULT_CONVERSATION_MODE
        ? analyzeConversationDepth({
            message: text,
            recentUserMessages: recentUserTexts,
            currentDepth: depthId,
            acknowledgedAdvanced,
            safetyMode: getMode(),
          })
        : null;
    const nextDepth = adaptation?.nextDepth ?? depthId;
    // The automatic mode can offer an advanced level; only the explicit dialog can grant it.
    if (adaptation && advancedOffer?.id !== adaptation.consentRequiredDepth) {
      const offer = getNewAdvancedOffer(adaptation, offeredDepths.current);
      if (offer) offeredDepths.current.add(offer);
      setAdvancedOffer(DEPTHS.find((d) => d.id === offer) ?? null);
    }
    setDepthId(nextDepth);
    const current = DEPTHS.find((d) => d.id === nextDepth) ?? DEPTHS[0];
    setMessages((m) => [
      ...m,
      userMessage,
      {
        id: crypto.randomUUID(),
        from: "ai",
        text: composeNarrativeReply(result.promptContext, result.extraction, nextDepth),
        level: current.id,
        refs: nextDepth === "ascolto" ? [] : result.promptContext.memoryEvidence,
      },
    ]);
  };

  return (
    <div className="flex flex-1 min-h-0 min-w-0 flex-col overflow-hidden">
      {/* Header */}
      <div className="shrink-0 px-4 md:px-12 py-3 md:py-5 border-b border-border/60 glass">
        <div className="max-w-3xl mx-auto space-y-2 md:space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
                Conversazione
              </div>
              <h1 className="font-display text-xl md:text-2xl mt-1">Conversazione riflessiva</h1>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className={`size-2 rounded-full ${depth.dot} animate-pulse-soft`} />
              <span>
                {modeId === DEFAULT_CONVERSATION_MODE
                  ? `automatica · ${depth.label.toLowerCase()}`
                  : `in modalità ${depth.label.toLowerCase()}`}
              </span>
            </div>
          </div>

          {/* Depth selector: compact mobile header, expanded controls on desktop. */}
          <button
            type="button"
            className="md:hidden text-xs underline"
            aria-expanded={depthPanelOpen}
            aria-controls="depth-controls"
            onClick={() => setDepthPanelOpen((open) => !open)}
          >
            {depthPanelOpen ? "Nascondi modalità" : "Scegli profondità"}
          </button>
          <div
            id="depth-controls"
            className={
              depthPanelOpen
                ? "block max-h-[34dvh] overflow-y-auto md:max-h-none md:overflow-visible"
                : "hidden md:block"
            }
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
                Profondità della conversazione
              </div>
              <div className="text-[11px] text-muted-foreground hidden md:block">
                Puoi cambiarla in qualsiasi momento.
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={activateAutomaticMode}
                title={AUTO_MODE.description}
                aria-pressed={modeId === DEFAULT_CONVERSATION_MODE}
                disabled={safetyHold}
                className={[
                  "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm border transition disabled:opacity-50 disabled:cursor-not-allowed",
                  modeId === DEFAULT_CONVERSATION_MODE
                    ? "bg-secondary border-border ring-2 ring-primary/30"
                    : "border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/60",
                ].join(" ")}
              >
                <Sparkles className="size-3.5" />
                <span
                  className={
                    modeId === DEFAULT_CONVERSATION_MODE ? "text-foreground font-medium" : ""
                  }
                >
                  {AUTO_MODE.label}
                </span>
              </button>
              {DEPTHS.map((d) => {
                const active = modeId !== DEFAULT_CONVERSATION_MODE && d.id === depth.id;
                return (
                  <button
                    key={d.id}
                    onClick={() => requestDepth(d)}
                    title={d.description}
                    aria-pressed={active}
                    disabled={safetyHold}
                    className={[
                      "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm border transition disabled:opacity-50 disabled:cursor-not-allowed",
                      active
                        ? `bg-secondary border-border ring-2 ${d.ring}`
                        : "border-border/60 text-muted-foreground hover:text-foreground hover:bg-muted/60",
                    ].join(" ")}
                  >
                    <span className={`size-2 rounded-full ${d.dot}`} />
                    <span className={active ? "text-foreground font-medium" : ""}>{d.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted-foreground italic">
              Hu-Mind osserva il modo in cui scrivi e adatta naturalmente profondità, ritmo e stile
              della conversazione. Puoi sempre scegliere manualmente una modalità.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{depth.guide}</p>
          </div>

          <p className="hidden md:block text-xs text-muted-foreground">
            Motore locale a regole e concetti. Collegamenti da verificare, non interpretazioni o
            risposte generative.
          </p>
          {safetyMode === "support" && (
            <p role="status" className="text-sm">
              Spazio di supporto: nessuna interpretazione, nessun recupero di memoria. HuMind non è
              un servizio di emergenza.
            </p>
          )}
        </div>
      </div>

      {/* Messages */}
      <div
        ref={messageListRef}
        role="log"
        aria-label="Messaggi della conversazione"
        aria-live="polite"
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 md:px-12 py-4 md:py-10"
      >
        <div className="max-w-3xl mx-auto space-y-5 md:space-y-8">
          {messages.map((m) => {
            const msgDepth = m.level ? DEPTHS.find((d) => d.id === m.level) : null;
            return (
              <div key={m.id} className={m.from === "me" ? "flex justify-end" : "flex gap-4"}>
                {m.from === "ai" && (
                  <div className="size-9 shrink-0 rounded-full bg-primary/10 grid place-items-center mt-1 relative">
                    <Sparkles className="size-4 text-primary" />
                    {msgDepth && (
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ${msgDepth.dot} ring-2 ring-background`}
                      />
                    )}
                  </div>
                )}
                {m.from === "me" ? (
                  <div className="min-w-0 max-w-[85%] md:max-w-[78%] rounded-2xl rounded-tr-sm px-5 py-3 bg-primary text-primary-foreground shadow-soft">
                    <p className="leading-relaxed whitespace-pre-wrap break-words">{m.text}</p>
                    {vaultId && !safetyHold && !isSafetyBlocked(assessSafety(m.text)) && (
                      <button
                        disabled={busy || savedIds.includes(m.id)}
                        className="mt-2 text-xs underline disabled:opacity-70"
                        onClick={async () => {
                          if (
                            await addThought({
                              text: m.text,
                              source: "chat",
                              originId: m.id,
                              tags: ["Conversazione"],
                            })
                          )
                            setSavedIds((ids) => [...ids, m.id]);
                        }}
                      >
                        {savedIds.includes(m.id) ? "Salvato nel Diario" : "Salva nel Diario"}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="min-w-0 max-w-[85%] md:max-w-[78%]">
                    {msgDepth && (
                      <div className="mb-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                        {msgDepth.label}
                      </div>
                    )}
                    <p className="font-display text-lg leading-relaxed text-foreground whitespace-pre-wrap break-words">
                      {m.text}
                    </p>
                    {!safetyHold && !!m.refs?.length && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {m.refs?.map((r) => (
                          <Link
                            key={r.noteId}
                            to="/diario"
                            hash={"note-" + r.noteId}
                            className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-secondary text-secondary-foreground border border-border/60 hover:underline"
                          >
                            <BookMarked className="size-3" />{" "}
                            {r.kind === "dream_narrative"
                              ? "Sogno"
                              : r.kind === "personal_association"
                                ? "Associazione"
                                : "Nota"}{" "}
                            · {formatThoughtRef(r.createdAt)} · «{r.quote}»
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {advancedOffer && !safetyHold && (
            <section
              className="rounded-xl border bg-card p-4 space-y-2"
              aria-label="Proposta di profondità"
            >
              <p className="text-sm">
                Se lo desideri, puoi valutare la modalità {advancedOffer.label}. Per ora la
                profondità non cambia.
              </p>
              <div className="flex flex-wrap gap-3 text-sm">
                <button className="underline" onClick={() => openDepthDialog(advancedOffer)}>
                  Valuta {advancedOffer.label}
                </button>
                <button className="underline" onClick={() => setAdvancedOffer(null)}>
                  Continua senza cambiare
                </button>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Composer */}
      <div className="shrink-0 px-4 md:px-12 pb-3 md:pb-8 pt-2 md:pt-4">
        <div className="max-w-3xl mx-auto glass rounded-2xl shadow-soft p-3 flex items-end gap-2">
          <textarea
            ref={composerRef}
            aria-label="Scrivi un messaggio"
            maxLength={20000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
            rows={1}
            placeholder={
              modeId === DEFAULT_CONVERSATION_MODE
                ? "Scrivi liberamente: Hu-Mind adatta la conversazione…"
                : `Scrivi in modalità ${depth.label.toLowerCase()}…`
            }
            className="min-w-0 flex-1 resize-none bg-transparent rounded outline-none focus-visible:ring-2 focus-visible:ring-ring py-2.5 px-2 leading-relaxed max-h-40"
          />
          <button
            aria-label="Invia messaggio"
            onClick={send}
            disabled={!input.trim() || safetyMode === "checking"}
            className="size-10 shrink-0 disabled:opacity-50 grid place-items-center rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition shadow-soft"
          >
            <Send className="size-4" />
          </button>
        </div>
        <div className="max-w-3xl mx-auto mt-2 text-[10px] md:text-[11px] text-muted-foreground text-center">
          {safetyHold
            ? "Nessuna nuova nota salvata durante la sospensione delle analisi."
            : "Nessun salvataggio automatico. Per conservare una nota, apri il vault nel profilo e scegli Salva nel Diario."}
        </div>
      </div>

      {/* Focus-trapped, accessible confirmation: default focus is the non-activating action. */}
      <Dialog
        open={!!pendingDepth && !safetyHold}
        onOpenChange={(open) => {
          if (!open) dismissAdvanced();
        }}
      >
        {pendingDepth && (
          <DialogContent
            className="z-[60] w-[calc(100%_-_2rem)] max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-card"
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              cancelDepthRef.current?.focus();
            }}
            onCloseAutoFocus={(event) => {
              event.preventDefault();
              const previous = dialogReturnRef.current;
              if (previous?.isConnected && previous.getClientRects().length) previous.focus();
              else composerRef.current?.focus();
              dialogReturnRef.current = null;
            }}
          >
            <DialogTitle className="font-display pr-6">Modalità {pendingDepth.label}</DialogTitle>
            <DialogDescription className="text-sm leading-relaxed">
              {pendingDepth.warning}
            </DialogDescription>
            <p className="text-xs text-muted-foreground leading-relaxed">{pendingDepth.guide}</p>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                ref={cancelDepthRef}
                onClick={dismissAdvanced}
                className="px-4 py-2 rounded-xl text-sm hover:bg-muted transition"
              >
                Annulla
              </button>
              <button
                onClick={confirmAdvanced}
                className="px-4 py-2 rounded-xl text-sm bg-primary text-primary-foreground"
              >
                Attiva {pendingDepth.label}
              </button>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
