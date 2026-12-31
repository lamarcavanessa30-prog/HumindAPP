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
  const active = filtered.find((t) => t.concept === selected);

  if (active)
    return (
      <div className="workspace-page silk-detail">
        <button
          className="py-3"
          autoFocus
          onClick={() => {
            setSelected("");
            requestAnimationFrame(() => document.getElementById("node-" + active.concept)?.focus());
          }}
        >
          ← La mia mappa
        </button>
        <div aria-hidden className="silk-focus" />
        <NarrativeThemeCard detail theme={active} />
      </div>
    );
  return (
    <div className="workspace-page space-y-7">
      <header>
        <h1 className="font-display text-4xl md:text-5xl">La mia mappa</h1>
        <p className="text-muted-foreground mt-3">
          Tocca un tema per rileggere le tue parole in giorni diversi. I fili sono decorativi: non
          indicano legami tra temi.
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
      {filtered.length ? (
        <section aria-label="Temi rilevati" className="silk-map">
          {filtered.map((t, i) => (
            <button key={t.concept} id={"node-" + t.concept} onClick={() => setSelected(t.concept)}>
              <span aria-hidden className={"silk-node knot-" + (i % 3)} />
              <span>
                {t.label}
                <small>{t.days} giorni</small>
              </span>
            </button>
          ))}
        </section>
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
