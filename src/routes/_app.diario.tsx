import { useOnboarding } from "@/domain/onboardingContext";
import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Calendar, Search, BookOpen } from "lucide-react";
import { useThoughts } from "@/domain/ThoughtsProvider";
import { useSafety } from "@/domain/safetyContext";
import { mayChangeSafetyConsent } from "@/domain/safetyGate";
import { ConversationArchive } from "@/components/ConversationArchive";
import type { Thought } from "@/domain/thoughts";

export const Route = createFileRoute("/_app/diario")({
  component: DiarioPage,
});

function DiarioPage() {
  const [view, setView] = useState<"timeline" | "calendar">("timeline");
  const [query, setQuery] = useState("");
  const hash = useRouterState({ select: (state) => state.location.hash });
  const diary = useRef<HTMLDivElement>(null);
  const completedAnchor = useRef("");
  const {
    thoughts,
    vaultId,
    busy,
    reviewThought,
    reviewAnalysis,
    setReportExcluded,
    deleteThought,
  } = useThoughts();
  const { memoryAllowed } = useOnboarding();
  const { mode: safetyMode } = useSafety();
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  // Follow an evidence link only when the exact original exists in this open
  // vault. Reset a search/calendar only for an explicit new link, not on edits.
  const target = hash.replace(/^#/, "");
  const targetIsNote =
    target.startsWith("note-") && thoughts.some((thought) => "note-" + thought.id === target);
  useEffect(() => {
    completedAnchor.current = "";
    if (target.startsWith("note-")) {
      setView("timeline");
      setQuery("");
    }
  }, [target]);
  useEffect(() => {
    if (!vaultId || !targetIsNote || view !== "timeline" || completedAnchor.current === target)
      return;
    const frame = requestAnimationFrame(() => {
      const element = document.getElementById(target);
      if (!element || !diary.current?.contains(element)) return;
      element.focus({ preventScroll: true });
      element.scrollIntoView({ block: "start", behavior: "instant" });
      completedAnchor.current = target;
    });
    return () => cancelAnimationFrame(frame);
  }, [vaultId, targetIsNote, target, view, query]);

  const filteredThoughts = thoughts.filter((thought) =>
    (thought.text + " " + (thought.dreamAssociation ?? ""))
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const entries = groupThoughtsByDay(filteredThoughts);
  const now = new Date();
  const year = now.getFullYear(),
    month = now.getMonth();
  const firstOffset = (new Date(year, month, 1).getDay() + 6) % 7;
  const monthDays = new Date(year, month + 1, 0).getDate();
  const activeDays = new Set(
    filteredThoughts
      .map((t) => new Date(t.createdAt))
      .filter((d) => d.getFullYear() === year && d.getMonth() === month)
      .map((d) => d.getDate()),
  );
  const today = now.getDate();

  return (
    <div ref={diary} className="workspace-page">
      <header className="flex items-end justify-between flex-wrap gap-4 mb-10">
        <div>
          <div className="text-[11px] uppercase tracking-widest text-muted-foreground">Diario</div>
          <h1 className="font-display text-4xl md:text-5xl mt-2">La cronaca dei tuoi pensieri</h1>
          <p className="text-muted-foreground mt-2">
            {thoughts.length} pensieri conservati · {vaultId ? "vault aperto" : "vault bloccato"}
          </p>
        </div>
        <div className="flex w-full min-w-0 flex-col gap-2 sm:flex-row sm:items-center lg:w-auto">
          <div className="relative min-w-0 flex-1">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Cerca nel Diario"
              placeholder="Cerca…"
              className="bg-card border border-border/60 rounded-lg pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring/30 w-full min-w-0 lg:w-56"
            />
          </div>
          <div className="flex w-full min-w-0 rounded-lg bg-card border border-border/60 p-0.5 sm:w-auto">
            <button
              onClick={() => setView("timeline")}
              aria-pressed={view === "timeline"}
              className={`flex flex-1 items-center justify-center gap-1 px-2 py-2 text-sm rounded-md sm:flex-none sm:gap-2 sm:px-3 ${view === "timeline" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
            >
              <BookOpen className="size-4" /> Timeline
            </button>
            <button
              onClick={() => setView("calendar")}
              aria-pressed={view === "calendar"}
              className={`flex flex-1 items-center justify-center gap-1 px-2 py-2 text-sm rounded-md sm:flex-none sm:gap-2 sm:px-3 ${view === "calendar" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
            >
              <Calendar className="size-4" /> Calendario
            </button>
          </div>
        </div>
      </header>

      <ConversationArchive />
      {view === "timeline" ? (
        <div className="relative">
          <div className="absolute left-[14px] md:left-[28px] top-2 bottom-2 w-px bg-border" />
          <div className="space-y-10">
            {entries.length > 0 ? (
              entries.map((group) => (
                <section key={group.date} className="relative pl-12 md:pl-20">
                  <div className="absolute left-0 top-0 flex flex-col items-center">
                    <div className="size-8 md:size-14 rounded-full bg-primary text-primary-foreground grid place-items-center font-display text-sm md:text-lg shadow-soft">
                      {group.day}
                    </div>
                  </div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground mb-3">
                    {group.date}
                  </div>
                  <div className="space-y-3">
                    {group.items.map((it) => (
                      <article
                        key={it.id}
                        id={"note-" + it.id}
                        tabIndex={-1}
                        aria-label={`Nota · ${group.date}, ${it.time}`}
                        className="scroll-mt-24 focus:ring-2 focus:ring-ring rounded-2xl bg-card border border-border/60 p-6 shadow-soft hover:shadow-float transition-all"
                      >
                        <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-muted-foreground mb-2">
                          <span className="size-1.5 rounded-full bg-primary" />
                          {it.tag} · {it.time}
                        </div>
                        <p className="font-display text-xl leading-relaxed whitespace-pre-wrap break-words">
                          {it.text}
                        </p>
                        {it.dreamAssociation && (
                          <div className="mt-3 border-l-2 border-border pl-3">
                            <p className="text-xs text-muted-foreground">
                              Associazioni personali (scritte da te)
                            </p>
                            <p className="whitespace-pre-wrap break-words">{it.dreamAssociation}</p>
                          </div>
                        )}
                        <div className="mt-4 flex flex-wrap gap-3 text-sm">
                          <button
                            disabled={
                              busy ||
                              (!memoryAllowed && !it.memoryAllowed) ||
                              !mayChangeSafetyConsent(it, !it.memoryAllowed, safetyMode)
                            }
                            className="underline disabled:opacity-60"
                            onClick={() => void reviewThought(it.id, !it.memoryAllowed)}
                          >
                            {it.memoryAllowed
                              ? "Revoca uso in conversazione"
                              : "Autorizza uso in conversazione"}
                          </button>
                          <button
                            disabled={
                              busy ||
                              (!memoryAllowed && !it.analysisAllowed) ||
                              !mayChangeSafetyConsent(it, !it.analysisAllowed, safetyMode)
                            }
                            className="underline disabled:opacity-60"
                            onClick={() => void reviewAnalysis(it.id, !it.analysisAllowed)}
                          >
                            {it.analysisAllowed
                              ? "Revoca analisi e collegamenti"
                              : "Autorizza Insight, Mappa e Dream Lab"}
                          </button>
                          <button
                            disabled={
                              busy ||
                              (!memoryAllowed && it.reportExcluded === true) ||
                              !mayChangeSafetyConsent(it, it.reportExcluded === true, safetyMode)
                            }
                            className="underline disabled:opacity-60"
                            onClick={() =>
                              void setReportExcluded(it.id, it.reportExcluded !== true)
                            }
                          >
                            {it.reportExcluded
                              ? "Rendi di nuovo selezionabile nei documenti"
                              : "Escludi da report, lettera e anno"}
                          </button>
                          {it.reportExcluded && (
                            <span className="text-muted-foreground text-xs self-center">
                              Esclusa dai documenti generati
                            </span>
                          )}
                          {pendingDelete === it.id ? (
                            <>
                              <button
                                disabled={busy}
                                className="text-destructive underline"
                                onClick={async () => {
                                  if (await deleteThought(it.id)) setPendingDelete(null);
                                }}
                              >
                                Conferma eliminazione
                              </button>
                              <button onClick={() => setPendingDelete(null)}>Annulla</button>
                            </>
                          ) : (
                            <button
                              disabled={busy}
                              className="text-destructive underline"
                              onClick={() => setPendingDelete(it.id)}
                            >
                              Elimina nota
                            </button>
                          )}
                        </div>
                        {it.links.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {it.links.map((l) => (
                              <span
                                key={l}
                                className="text-xs px-3 py-1 rounded-full bg-secondary/70 text-secondary-foreground border border-border/60"
                              >
                                ↳ {l}
                              </span>
                            ))}
                          </div>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              ))
            ) : (
              <section className="relative pl-12 md:pl-20">
                <div className="rounded-2xl bg-card border border-border/60 p-6 shadow-soft">
                  <p className="font-display text-xl leading-relaxed">Nessun pensiero trovato.</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    I pensieri che conservi compariranno qui e resteranno disponibili dopo il
                    refresh dopo aver riaperto il vault.
                  </p>
                </div>
              </section>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {["L", "M", "M", "G", "V", "S", "D"].map((d, i) => (
            <div
              key={i}
              className="text-center text-[11px] uppercase tracking-widest text-muted-foreground py-2"
            >
              {d}
            </div>
          ))}
          {Array.from({ length: Math.ceil((firstOffset + monthDays) / 7) * 7 }).map((_, i) => {
            const day = i - firstOffset + 1;
            const has = activeDays.has(day);
            const isToday = day === today;
            return (
              <div
                key={i}
                aria-current={isToday ? "date" : undefined}
                className={`min-w-0 aspect-square rounded-xl border p-1 sm:p-2 flex flex-col justify-between ${
                  isToday
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card border-border/60"
                } ${day < 1 || day > monthDays ? "opacity-30" : ""}`}
              >
                <div className="text-xs">{day >= 1 && day <= monthDays ? day : ""}</div>
                {has && day >= 1 && day <= monthDays && (
                  <div className="flex gap-1">
                    <span
                      className={`size-1.5 rounded-full ${isToday ? "bg-primary-foreground" : "bg-primary"}`}
                    />
                    <span
                      className={`size-1.5 rounded-full ${isToday ? "bg-primary-foreground/60" : "bg-accent"}`}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function groupThoughtsByDay(thoughts: Thought[]) {
  const groups = new Map<
    string,
    {
      date: string;
      day: string;
      items: Array<{
        id: string;
        tag: string;
        time: string;
        text: string;
        links: string[];
        memoryAllowed: boolean;
        analysisAllowed: boolean;
        reportExcluded: boolean;
        dreamAssociation?: string;
      }>;
    }
  >();

  thoughts.forEach((thought) => {
    const date = new Date(thought.createdAt);
    const key = date.toDateString();
    const existing = groups.get(key);
    const group = existing ?? {
      date: new Intl.DateTimeFormat("it-IT", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }).format(date),
      day: new Intl.DateTimeFormat("it-IT", { day: "2-digit" }).format(date),
      items: [],
    };

    group.items.push({
      id: thought.id,
      tag: thought.tags[0] ?? sourceLabel(thought.source),
      time: new Intl.DateTimeFormat("it-IT", { hour: "2-digit", minute: "2-digit" }).format(date),
      text: thought.text,
      links: thought.tags.slice(1),
      memoryAllowed: thought.memoryAllowed === true,
      analysisAllowed: thought.analysisAllowed === true,
      reportExcluded: thought.reportExcluded === true,
      dreamAssociation: thought.dreamAssociation,
    });

    groups.set(key, group);
  });

  return Array.from(groups.values());
}

function sourceLabel(source: Thought["source"]) {
  if (source === "dream") return "Sogno";
  if (source === "chat") return "Conversazione";
  if (source === "capture") return "Riflessione";
  return "Import";
}
