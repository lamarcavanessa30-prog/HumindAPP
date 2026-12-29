import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Fingerprint, Link2, ShieldCheck } from "lucide-react";
import { FRAMEWORK_KNOWLEDGE } from "@/domain/frameworkKnowledge";

export const Route = createFileRoute("/_app/framework")({ component: FrameworkPage });

function FrameworkPage() {
  return (
    <div className="workspace-page space-y-8">
      <header>
        <h1 className="font-display text-4xl md:text-5xl">Come nascono i collegamenti</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground leading-relaxed">
          HuMind mette in relazione parole e concetti nei testi che hai autorizzato. Non misura la
          tua personalità, non assegna punteggi psicologici e non formula diagnosi.
        </p>
      </header>
      <section className="grid gap-4 md:grid-cols-3" aria-label="Metodo del prototipo">
        {[
          {
            icon: ShieldCheck,
            title: "Prima, il tuo consenso",
            description:
              "Il recupero in chat e le analisi sono scelte distinte. Conservare una nota non autorizza automaticamente il suo uso.",
          },
          {
            icon: Link2,
            title: "Collegamenti verificabili",
            description:
              "Il motore locale raggruppa termini affini. Per i temi longitudinali servono almeno due date diverse: una coincidenza non basta.",
          },
          {
            icon: Fingerprint,
            title: "L’ultima parola è tua",
            description:
              "Leggi le fonti originali, nascondi proposte non pertinenti o revoca l’autorizzazione. Il collegamento non è una conclusione su di te.",
          },
        ].map((item) => (
          <article className="workspace-card" key={item.title}>
            <span className="feature-icon">
              <item.icon className="size-5" />
            </span>
            <h2 className="font-display text-2xl">{item.title}</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">{item.description}</p>
          </article>
        ))}
      </section>
      <Link to="/insight" className="product-button product-button-primary">
        Consulta i tuoi Insight <ArrowRight className="size-4" />
      </Link>
      <section className="rounded-2xl border border-border bg-card p-5 md:p-8 space-y-5">
        <h2 className="font-display text-3xl">Il patrimonio di conoscenza</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Le {FRAMEWORK_KNOWLEDGE.length} aree della raccolta originaria sono consultabili a scopo
          informativo. I riferimenti non sono ancora stati revisionati indipendentemente. Non sono
          terapie automatizzate né classificazioni individuali.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {FRAMEWORK_KNOWLEDGE.map((framework) => (
            <Link
              key={framework.id}
              to="/knowledge"
              hash={"framework-" + framework.id}
              className="flex items-center gap-3 min-h-12 rounded-lg border px-3 py-2 text-sm hover:bg-secondary"
            >
              <BookOpen className="size-4 text-primary shrink-0" />
              <span className="flex-1">
                {framework.name}
                {framework.acronym ? " · " + framework.acronym : ""}
              </span>
              <ArrowRight className="size-4 shrink-0" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
