import { useOnboarding } from "@/domain/onboardingContext";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useThoughts } from "@/domain/ThoughtsProvider";
import { useSafety } from "@/domain/safetyContext";
import { buildLongitudinalThemes } from "@/domain/narrativeEngine";
import { PersonalDocuments } from "@/components/PersonalDocuments";
import { NarrativeThemeCard } from "@/components/NarrativeThemeCard";
import { Activity, Calendar, BookOpen } from "lucide-react";

export const Route = createFileRoute("/_app/insight")({ component: InsightPage });

function InsightPage() {
  const { analysisThoughts: thoughts, vaultId } = useThoughts();
  const { memoryAllowed } = useOnboarding();
  const { mode: safetyMode } = useSafety();
  const themes = useMemo(
    () => buildLongitudinalThemes(thoughts, safetyMode),
    [thoughts, safetyMode],
  );
  const [hidden, setHidden] = useState<string[]>([]);
  const approved = thoughts.filter((t) => t.analysisAllowed === true);
  const visible = themes.filter((t) => !hidden.includes(t.concept));
  return (
    <div className="px-6 md:px-12 py-10 max-w-5xl mx-auto pb-32 space-y-8">
      <header>
        <p className="text-[11px] uppercase tracking-widest text-muted-foreground">Insight</p>
        <h1 className="font-display text-4xl md:text-5xl mt-2">I fili nel tempo</h1>
        <p className="mt-3 text-muted-foreground">
          Ricorrenze osservabili nei testi autorizzati, con le parole originali e le date. Non sono
          valutazioni psicologiche.
        </p>
      </header>
      {!vaultId && (
        <p className="rounded-xl border bg-card p-4 text-sm">
          <Link to="/profilo" className="underline">
            Apri il vault
          </Link>{" "}
          per consultare i tuoi dati di prova.
        </p>
      )}
      <section className="grid gap-3 sm:grid-cols-3">
        {[
          { icon: BookOpen, n: thoughts.length, label: "Fonti disponibili" },
          { icon: Calendar, n: approved.length, label: "Fonti autorizzate alle analisi" },
          { icon: Activity, n: themes.length, label: "Temi su più giorni rilevati" },
        ].map((item) => (
          <div className="rounded-2xl bg-card border border-border/60 p-5" key={item.label}>
            <item.icon className="size-5 text-primary mb-3" />
            <p className="font-display text-3xl">{item.n}</p>
            <p className="text-sm text-muted-foreground">{item.label}</p>
          </div>
        ))}
      </section>
      {vaultId && memoryAllowed && <PersonalDocuments />}
      <section className="space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <h2 className="font-display text-3xl">Temi ricorrenti</h2>
          {!!hidden.length && (
            <button className="underline text-sm" onClick={() => setHidden([])}>
              Ripristina temi nascosti
            </button>
          )}
        </div>
        <p className="text-sm text-muted-foreground">
          Il vocabolario locale raggruppa alcune parole affini in un tema. Sono necessarie almeno
          due date diverse; i racconti dei sogni non vengono conteggiati come eventi della vita da
          svegli.
        </p>
        {!visible.length && (
          <div className="rounded-2xl bg-card border p-6">
            <p>
              {themes.length
                ? "Hai nascosto tutte le proposte."
                : "Non ci sono ancora ricorrenze sufficienti fra le testi autorizzati."}
            </p>
            <Link to="/diario" className="mt-3 inline-block underline text-sm">
              Vai al Diario
            </Link>
          </div>
        )}
        <div className="grid gap-4 md:grid-cols-2">
          {visible.map((theme) => (
            <div key={theme.concept} className="space-y-2">
              <NarrativeThemeCard theme={theme} />
              <button
                className="text-sm underline text-muted-foreground"
                onClick={() => setHidden((h) => [...h, theme.concept])}
              >
                Nascondi nella sessione
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
