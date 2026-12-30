import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import { FRAMEWORK_KNOWLEDGE } from "@/domain/frameworkKnowledge";
import {
  BookMarked,
  Brain,
  Heart,
  Compass,
  Zap,
  ShieldCheck,
  Users,
  Activity,
  Sparkles,
  Wind,
  Smile,
  Layers,
  ChevronDown,
  Info,
  ArrowRight,
} from "lucide-react";

export const Route = createFileRoute("/_app/knowledge")({
  component: KnowledgePage,
});

const FRAMEWORK_ICONS: Record<string, typeof Brain> = {
  cbt: Brain,
  dbt: Heart,
  act: Compass,
  adhd: Zap,
  trauma: ShieldCheck,
  attachment: Users,
  "emo-reg": Activity,
  neuro: Brain,
  personality: Layers,
  positive: Smile,
  mindfulness: Wind,
};
const FRAMEWORKS = FRAMEWORK_KNOWLEDGE.map((f) => ({ ...f, icon: FRAMEWORK_ICONS[f.id] ?? Brain }));

function KnowledgePage() {
  const hash = useRouterState({ select: (state) => state.location.hash });
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(() => {
    const id = hash.replace(/^#?framework-/, "");
    return FRAMEWORKS.some((f) => f.id === id) ? id : "cbt";
  });

  const visible = FRAMEWORKS.filter((f) =>
    [f.name, f.acronym ?? "", f.family ?? "", ...f.concepts]
      .join(" ")
      .toLocaleLowerCase("it")
      .includes(query.trim().toLocaleLowerCase("it")),
  );
  return (
    <div className="workspace-page">
      <header className="mb-10">
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-muted-foreground mb-2">
          <BookMarked className="size-3.5 text-primary" /> knowledge architecture
        </div>
        <h1 className="font-display text-3xl md:text-5xl leading-[1.05]">
          Le prospettive di HuMind.
        </h1>
        <p className="text-sm md:text-base text-muted-foreground mt-4 max-w-2xl leading-relaxed">
          Una biblioteca informativa di modelli teorici e riferimenti di partenza, con i loro
          limiti. Il prototipo non applica protocolli di psicoterapia né valuta la persona; la
          bibliografia storica e i contenuti devono ancora essere revisionati da professionisti. Le
          nuove schede indicano la fonte descrittiva consultata, non una valutazione di efficacia.
          Le prospettive attive nella chat sono solo spunti riflessivi, richiesti esplicitamente.
        </p>
      </header>

      {/* Principle */}
      <section className="mb-10 rounded-3xl border border-border/60 bg-secondary/40 p-6 md:p-8">
        <div className="text-[11px] uppercase tracking-widest text-muted-foreground mb-2">
          principio fondamentale
        </div>
        <p className="font-display text-xl md:text-2xl leading-snug text-foreground">
          Le persone non devono fidarsi di Hu-Mind perché sembra intelligente. Devono potersi fidare
          perché il suo ragionamento è trasparente.
        </p>
      </section>

      {/* Reasoning path */}
      <section className="mb-12">
        <div className="text-[11px] uppercase tracking-widest text-muted-foreground mb-3">
          Percorso previsto per la futura AI
        </div>
        <div className="rounded-2xl bg-card border border-border/60 p-5">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {[
              "Conversazioni",
              "Temi",
              "Pattern",
              "Evidenze",
              "Framework",
              "Osservazione finale",
            ].map((s, i, arr) => (
              <span key={s} className="flex items-center gap-2">
                <span className="px-3 py-1.5 rounded-full bg-secondary/60 border border-border/60 text-foreground/85">
                  {s}
                </span>
                {i < arr.length - 1 && <ArrowRight className="size-3.5 text-muted-foreground" />}
              </span>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-4 leading-relaxed">
            Il prototipo mostra solo fonti effettivamente utilizzate, quando disponibili. Il
            percorso completo resta un obiettivo della futura AI.
          </p>
        </div>
      </section>

      {/* Frameworks */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between mb-2">
          <h2 className="font-display text-2xl">Framework nella biblioteca</h2>
          <span className="text-xs text-muted-foreground">
            {visible.length} di {FRAMEWORKS.length} aree
          </span>
        </div>
        <label className="block text-sm" htmlFor="knowledge-search">
          Cerca una prospettiva
        </label>
        <input
          id="knowledge-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Es. sistemica, Gestalt, valori…"
          className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        />
        {visible.length === 0 && (
          <p role="status" className="text-sm text-muted-foreground">
            Nessuna prospettiva corrispondente.
          </p>
        )}
        {visible.map((f) => {
          const open = openId === f.id;
          const Icon = f.icon;
          return (
            <div
              key={f.id}
              id={"framework-" + f.id}
              className="rounded-2xl border border-border/60 bg-card overflow-hidden"
            >
              <button
                onClick={() => setOpenId(open ? null : f.id)}
                aria-expanded={open}
                className="w-full flex items-start gap-4 p-5 text-left hover:bg-muted/30 transition"
              >
                <div className="size-10 rounded-xl bg-primary/10 grid place-items-center shrink-0">
                  <Icon className="size-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h3 className="font-display text-lg">{f.name}</h3>
                    {f.acronym && (
                      <span className="text-[10px] uppercase tracking-widest text-muted-foreground px-2 py-0.5 rounded-full bg-secondary border border-border/60">
                        {f.acronym}
                      </span>
                    )}
                  </div>
                  {f.family && (
                    <div className="text-xs text-muted-foreground mt-1">
                      {f.family}
                      {f.educationalOnly ? " · Solo biblioteca" : ""}
                    </div>
                  )}
                  <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                    {f.description}
                  </p>
                </div>
                <ChevronDown
                  className={`size-4 text-muted-foreground shrink-0 mt-2 transition-transform ${open ? "rotate-180" : ""}`}
                />
              </button>

              {open && (
                <div className="border-t border-border/60 p-5 md:p-6 space-y-5 bg-secondary/20">
                  {f.authors.length > 0 && (
                    <Block label="Autori di riferimento">
                      <div className="flex flex-wrap gap-2">
                        {f.authors.map((a) => (
                          <span
                            key={a}
                            className="text-xs px-2.5 py-1 rounded-full bg-card border border-border/60"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    </Block>
                  )}

                  <Block label="Concetti chiave">
                    <ul className="grid sm:grid-cols-2 gap-2">
                      {f.concepts.map((c) => (
                        <li key={c} className="text-sm text-foreground/85 flex gap-2">
                          <span className="size-1.5 rounded-full bg-primary/60 mt-2 shrink-0" />
                          {c}
                        </li>
                      ))}
                    </ul>
                  </Block>

                  <Block label="Impiego ipotizzato nel progetto (non attivo come analisi clinica)">
                    <p className="text-sm text-foreground/85 leading-relaxed">{f.usage}</p>
                  </Block>

                  <Block label="Limiti del framework">
                    <p className="text-sm text-foreground/75 leading-relaxed border-l-2 border-border pl-3">
                      {f.limits}
                    </p>
                  </Block>

                  {f.reference ? (
                    <Block label="Fonte descrittiva consultata · revisione clinica non effettuata">
                      <a
                        href={f.reference.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary underline underline-offset-4"
                      >
                        {f.reference.title}
                      </a>
                      <p className="text-xs text-muted-foreground mt-2">
                        Consultata il {f.reference.checkedOn}. Non è una verifica di efficacia o
                        sicurezza di HuMind.
                      </p>
                    </Block>
                  ) : (
                    <Block label="Bibliografia di partenza · da revisionare">
                      <ul className="space-y-1">
                        {f.sources.map((s) => (
                          <li key={s} className="text-xs text-muted-foreground leading-relaxed">
                            — {s}
                          </li>
                        ))}
                      </ul>
                    </Block>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Disclaimer */}
      <div className="mt-12 rounded-2xl border border-border/60 bg-secondary/40 p-5 flex gap-3">
        <Info className="size-4 text-primary shrink-0 mt-0.5" />
        <p className="text-xs md:text-sm text-foreground/75 leading-relaxed">
          Le osservazioni di Hu-Mind rappresentano ipotesi riflessive costruite a partire dal
          materiale condiviso dall'utente e da lenti teoriche esplicite. Non sono etichette,
          punteggi o conclusioni sulla persona. Hu-Mind supporta consapevolezza personale e memoria
          narrativa.
        </p>
      </div>
    </div>
  );
}

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
        {label}
      </div>
      {children}
    </div>
  );
}
