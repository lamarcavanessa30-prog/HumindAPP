import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useThoughts } from "@/domain/ThoughtsProvider";
import { useSafety } from "@/domain/safetyContext";
import { buildLongitudinalThemes } from "@/domain/narrativeEngine";
import { NarrativeThemeCard } from "@/components/NarrativeThemeCard";
import { Search } from "lucide-react";

export const Route = createFileRoute("/_app/mappa")({ component: MapPage });

function MapPage() {
  const { analysisThoughts: thoughts, vaultId } = useThoughts();
  const { mode: safetyMode } = useSafety();
  const themes = useMemo(
    () => buildLongitudinalThemes(thoughts, safetyMode),
    [thoughts, safetyMode],
  );
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState("");
  const filtered = themes.filter((t) => t.label.toLowerCase().includes(query.trim().toLowerCase()));
  const active = filtered.find((t) => t.concept === selected) ?? filtered[0];
  return (
    <div className="px-6 md:px-12 py-10 max-w-5xl mx-auto pb-32 space-y-7">
      <header>
        <h1 className="font-display text-4xl md:text-5xl">Mappa delle connessioni</h1>
        <p className="text-muted-foreground mt-3">
          Scegli un tema e risali alle parole che lo collegano a note di date diverse. Nessun nodo o
          legame inventato.
        </p>
      </header>
      {!vaultId && (
        <p className="text-sm">
          <Link to="/profilo" className="underline">
            Apri il vault
          </Link>{" "}
          per vedere la mappa.
        </p>
      )}
      <label className="relative block max-w-sm">
        <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
        <input
          aria-label="Cerca un tema"
          className="w-full border rounded-xl py-2 pl-9 pr-3 bg-card"
          placeholder="Cerca un tema…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {active ? (
        <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] gap-5">
          <section className="rounded-2xl border bg-card p-5 space-y-3">
            <h2 className="font-display text-xl">Temi rilevati</h2>
            {filtered.map((t) => (
              <button
                key={t.concept}
                aria-pressed={t.concept === active.concept}
                onClick={() => setSelected(t.concept)}
                className={
                  "w-full flex items-center justify-between gap-2 text-left rounded-xl px-4 py-3 border " +
                  (t.concept === active.concept ? "bg-secondary border-primary" : "hover:bg-muted")
                }
              >
                <span>{t.label}</span>
                <span className="text-xs text-muted-foreground">{t.days} giorni</span>
              </button>
            ))}
          </section>
          <NarrativeThemeCard theme={active} />
        </div>
      ) : (
        <div className="rounded-2xl border bg-card p-6">
          <p>
            {themes.length
              ? "Nessun tema corrisponde alla ricerca."
              : "La mappa si formerà con ricorrenze in note di almeno due date diverse autorizzate alle analisi."}
          </p>
          <Link to="/diario" className="text-sm underline inline-block mt-3">
            Apri il Diario
          </Link>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Le connessioni fra sogni e note sono esplorabili in{" "}
        <Link to="/dream-lab" className="underline">
          Dream Lab
        </Link>
        , a partire dalle tue associazioni personali.
      </p>
    </div>
  );
}
