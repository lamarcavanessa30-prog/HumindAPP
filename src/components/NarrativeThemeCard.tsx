import { Link } from "@tanstack/react-router";
import type { LongitudinalTheme } from "@/domain/narrativeEngine";

export function NarrativeThemeCard({
  theme,
  detail = false,
}: {
  theme: LongitudinalTheme;
  detail?: boolean;
}) {
  return (
    <article className="rounded-2xl bg-card border border-border/60 p-5 md:p-6 shadow-soft space-y-4">
      <div className="flex flex-wrap justify-between items-start gap-2">
        <h2 className="font-display text-2xl">{theme.label}</h2>
        <span className="rounded-full bg-secondary text-secondary-foreground px-3 py-1 text-xs">
          {theme.days} giorni distinti
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        Da {theme.firstDate} a {theme.lastDate} (date UTC)
      </p>
      <div className="border-l-2 border-border ml-2 pl-4 space-y-3">
        {theme.evidence.map((e) => (
          <Link
            key={e.noteId}
            to="/diario"
            hash={"note-" + e.noteId}
            className="flex flex-wrap items-baseline gap-2 -ml-1 hover:underline"
          >
            <span className="text-xs text-muted-foreground">
              {e.createdAt.slice(0, 10)} ·{" "}
              {e.source === "chat"
                ? "Conversazione"
                : e.source === "import"
                  ? "Importazione"
                  : "Diario"}
            </span>
            <span className="font-display text-lg">«{e.quote}»</span>
            {detail && <span className="text-sm">Apri la nota ↗</span>}
          </Link>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Prima e ultima occorrenza rilevate. Un tema ripetuto non indica un tratto personale o una
        causa.
      </p>
    </article>
  );
}
