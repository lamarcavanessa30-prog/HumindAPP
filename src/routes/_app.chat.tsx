import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Sparkles, Send, BookMarked, AlertTriangle, X } from "lucide-react";
import { composeNarrativeReply, type NarrativeEvidence } from "@/domain/narrativeEngine";
import { assessSafety, urgentReply } from "@/domain/safetyGate";
import {
  analyzeConversationDepth,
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
  const { addThought, thoughts, vaultId, busy } = useThoughts();
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [safetyHold, setSafetyHold] = useState(false);
  const [modeId, setModeId] = useState<ModeId>(DEFAULT_CONVERSATION_MODE);
  const [depthId, setDepthId] = useState<DepthId>("ascolto");
  const [modeRestored, setModeRestored] = useState(false);
  const [acknowledgedAdvanced, setAcknowledgedAdvanced] = useState<Record<string, boolean>>({});
  const [pendingDepth, setPendingDepth] = useState<Depth | null>(null);
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: "intro",
      from: "ai",
      text: "Questa è una conversazione di prova: il motore locale può riconoscere alcune dichiarazioni e cercare note autorizzate. Non usa ancora un modello AI. Nessun salvataggio automatico.",
      level: "ascolto",
    },
  ]);
  const [input, setInput] = useState("");
  // Restore only the user's mode preference. Conversation content stays out of localStorage.
  useEffect(() => {
    const restored = resolveRestoredConversationMode(loadConversationModePreference());
    setModeId(restored.mode);
    setDepthId(restored.depth);
    setPendingDepth(DEPTHS.find((item) => item.id === restored.pendingDepth) ?? null);
    setModeRestored(true);
  }, []);

  // TODO: Replace local preference persistence with the future conversation backend.
  useEffect(() => {
    if (modeRestored) saveConversationModePreference(modeId);
  }, [modeId, modeRestored]);

  const depth = DEPTHS.find((d) => d.id === depthId) ?? DEPTHS[1];
  const requestDepth = (next: Depth) => {
    if (safetyHold) return;
    if (isAdvancedConversationDepth(next.id) && !acknowledgedAdvanced[next.id]) {
      setPendingDepth(next);
      return;
    }
    if (next.id === depth.id) {
      setModeId(next.id);
      return;
    }
    setModeId(next.id);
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
    if (!pendingDepth || safetyHold) return;
    setAcknowledgedAdvanced((a) => ({ ...a, [pendingDepth.id]: true }));
    setModeId(pendingDepth.id);
    applyDepth(pendingDepth);
    setPendingDepth(null);
  };

  const activateAutomaticMode = () => {
    if (safetyHold) return;
    setPendingDepth(null);
    setModeId(DEFAULT_CONVERSATION_MODE);
  };

  const send = () => {
    const text = input.trim();
    if (!text || text.length > 20000) return;
    const id = crypto.randomUUID();
    setInput("");
    const userMessage: Msg = { id, from: "me", text };
    if (safetyHold || assessSafety(text).status === "urgent") {
      setSafetyHold(true);
      setPendingDepth(null);
      setAcknowledgedAdvanced({});
      setDepthId("ascolto");
      setModeId("ascolto");
      setMessages((m) => [
        ...m,
        userMessage,
        { id: crypto.randomUUID(), from: "ai", text: urgentReply, level: "ascolto" },
      ]);
      return;
    }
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
          })
        : null;
    const nextDepth = adaptation?.nextDepth ?? depthId;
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
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="px-6 md:px-12 py-5 border-b border-border/60 glass sticky top-0 z-10">
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
                Conversazione
              </div>
              <h1 className="font-display text-2xl mt-1">Conversazione riflessiva</h1>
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

          {/* Depth selector */}
          <div>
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
                className={[
                  "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm border transition",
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
                    className={[
                      "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm border transition",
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

          <p className="text-xs text-muted-foreground">
            Motore locale a regole e concetti. Collegamenti da verificare, non interpretazioni o
            risposte generative.
          </p>
          {safetyHold && (
            <p role="status" className="text-sm">
              Modalità di sicurezza: analisi avanzata e memorizzazione sospese per questa
              conversazione.
            </p>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 md:px-12 py-10">
        <div className="max-w-3xl mx-auto space-y-8">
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
                  <div className="max-w-[78%] rounded-2xl rounded-tr-sm px-5 py-3 bg-primary text-primary-foreground shadow-soft">
                    <p className="leading-relaxed whitespace-pre-wrap break-words">{m.text}</p>
                    {vaultId && !safetyHold && assessSafety(m.text).status !== "urgent" && (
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
                  <div className="max-w-[78%]">
                    {msgDepth && (
                      <div className="mb-1 text-[10px] uppercase tracking-widest text-muted-foreground">
                        {msgDepth.label}
                      </div>
                    )}
                    <p className="font-display text-lg leading-relaxed text-foreground whitespace-pre-wrap break-words">
                      {m.text}
                    </p>
                    {!!m.refs?.length && (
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
        </div>
      </div>

      {/* Composer */}
      <div className="px-6 md:px-12 pb-8 pt-4">
        <div className="max-w-3xl mx-auto glass rounded-2xl shadow-soft p-3 flex items-end gap-2">
          <textarea
            aria-label="Scrivi un messaggio"
            maxLength={20000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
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
            className="flex-1 resize-none bg-transparent outline-none py-2.5 px-2 leading-relaxed max-h-40"
          />
          <button
            aria-label="Invia messaggio"
            onClick={send}
            className="size-10 grid place-items-center rounded-xl bg-primary text-primary-foreground hover:opacity-90 transition shadow-soft"
          >
            <Send className="size-4" />
          </button>
        </div>
        <div className="max-w-3xl mx-auto mt-3 text-[11px] text-muted-foreground text-center">
          Nessun salvataggio automatico. Per conservare una nota, apri il vault nel profilo e scegli
          Salva nel Diario.
        </div>
      </div>

      {/* Advanced mode confirmation */}
      {pendingDepth && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/20 backdrop-blur-sm p-6">
          <div className="max-w-md w-full rounded-2xl bg-card border border-border shadow-soft p-6">
            <div className="flex items-start gap-3">
              <div
                className={`size-9 shrink-0 rounded-full grid place-items-center ${pendingDepth.dot}/20`}
              >
                <AlertTriangle className="size-4 text-foreground" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className={`size-2 rounded-full ${pendingDepth.dot}`} />
                  <h2 className="font-display text-lg">Modalità {pendingDepth.label}</h2>
                </div>
                <p className="mt-2 text-sm text-foreground/80 leading-relaxed">
                  {pendingDepth.warning}
                </p>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  {pendingDepth.guide}
                </p>
              </div>
              <button
                onClick={() => setPendingDepth(null)}
                className="size-8 grid place-items-center rounded-lg text-muted-foreground hover:bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                onClick={() => setPendingDepth(null)}
                className="px-4 py-2 rounded-xl text-sm hover:bg-muted transition"
              >
                Annulla
              </button>
              <button
                onClick={confirmAdvanced}
                className="px-4 py-2 rounded-xl text-sm bg-primary text-primary-foreground shadow-soft hover:opacity-90 transition"
              >
                Attiva {pendingDepth.label}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
