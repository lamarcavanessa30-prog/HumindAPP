import { useOnboarding } from "@/domain/onboardingContext";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BookOpen,
  MessageCircle,
  LineChart,
  MoonStar,
  ShieldCheck,
  LockKeyhole,
  Wind,
} from "lucide-react";
import { useThoughts } from "@/domain/ThoughtsProvider";

export const Route = createFileRoute("/_app/")({
  head: () => ({
    meta: [
      { title: "HuMind — Il tuo spazio di riflessione" },
      {
        name: "description",
        content: "Rifletti, conserva ciò che scegli e ritrova il filo dei tuoi pensieri.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { thoughts, vaultId } = useThoughts();
  const { memoryAllowed, profile } = useOnboarding();
  const latestThought = memoryAllowed && vaultId ? thoughts[0] : undefined;
  const today = new Intl.DateTimeFormat("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <div className="workspace-page pb-28">
      <header className="flex flex-wrap items-end justify-between gap-3 mb-6">
        <div>
          <p className="text-sm capitalize text-muted-foreground">{today}</p>
          <p className="mt-1 text-xl font-medium break-words">
            {profile.name ? `Ciao, ${profile.name}.` : "Il tuo spazio, i tuoi tempi."}
          </p>
        </div>
        <Link to="/profilo" className="trust-link">
          <LockKeyhole className="size-4 shrink-0" />
          {!memoryAllowed
            ? "Memoria disattivata"
            : vaultId
              ? "Vault locale aperto"
              : "Vault non aperto"}
        </Link>
      </header>

      <section className="home-hero">
        <div className="home-hero-core">
          <h1>Fai spazio a quello che hai dentro.</h1>
          <p>
            Un luogo per mettere in parole ciò che senti, ritrovare i tuoi pensieri e osservare come
            cambiano nel tempo.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link to="/chat" className="product-button product-button-primary">
              <MessageCircle className="size-4" /> Inizia una conversazione{" "}
              <ArrowRight className="size-4" />
            </Link>
            <Link to="/diario" className="product-button product-button-secondary">
              <BookOpen className="size-4" /> Apri il Diario
            </Link>
          </div>
        </div>
        <div className="home-hero-aside">
          <span className="hero-symbol" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <ShieldCheck className="size-6" strokeWidth={1.6} />
          <p className="font-display text-2xl leading-tight">
            Le tue parole.
            <br />
            Le tue scelte.
          </p>
          <p className="text-sm leading-relaxed">
            Decidi tu cosa conservare, cosa usare nelle analisi e cosa cancellare.
          </p>
          <Link className="text-sm underline underline-offset-4" to="/profilo">
            Gestisci i tuoi dati
          </Link>
        </div>
      </section>

      <section className="mt-8" aria-labelledby="home-today">
        <h2 className="section-title" id="home-today">
          Riparti da qui
        </h2>
        <div className="grid gap-4 mt-4 lg:grid-cols-3">
          <article className="workspace-card">
            <span className="feature-icon">
              <MessageCircle className="size-5" />
            </span>
            <p className="card-label">Domanda viva</p>
            <h3 className="text-2xl font-display leading-tight">
              A quale pensiero vorresti dare un po’ di spazio oggi?
            </h3>
            <p className="text-sm text-muted-foreground">
              Una domanda generale, non ricavata dai tuoi dati.
            </p>
            <Link className="card-action" to="/chat">
              Esplora in conversazione <ArrowRight className="size-4" />
            </Link>
          </article>
          <article className="workspace-card">
            <span className="feature-icon">
              <BookOpen className="size-5" />
            </span>
            <p className="card-label">Il filo dei tuoi pensieri</p>
            <h3 className="font-display text-2xl leading-tight">
              {latestThought ? "La tua ultima nota" : "Il Diario, quando vuoi"}
            </h3>
            {latestThought ? (
              <p className="text-sm line-clamp-4 break-words whitespace-pre-wrap">
                {latestThought.text}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                {!memoryAllowed
                  ? "La memoria è disattivata. Puoi usare la chat senza salvare."
                  : !vaultId
                    ? "Apri il vault per ritrovare le tue note."
                    : "Non hai ancora note nel vault. Puoi conservarne una dal Diario."}
              </p>
            )}
            <Link className="card-action" to={latestThought || vaultId ? "/diario" : "/profilo"}>
              {latestThought || vaultId ? "Apri il Diario" : "Impostazioni memoria"}{" "}
              <ArrowRight className="size-4" />
            </Link>
          </article>
          <article className="workspace-card">
            <span className="feature-icon">
              <LineChart className="size-5" />
            </span>
            <p className="card-label">Insight e report</p>
            <h3 className="font-display text-2xl leading-tight">Osserva i collegamenti</h3>
            <p className="text-sm text-muted-foreground">
              Ritrova ricorrenze nei testi autorizzati, con le fonti originali. Solo tu decidi cosa
              condividere.
            </p>
            <Link className="card-action" to="/insight">
              Apri Insight <ArrowRight className="size-4" />
            </Link>
          </article>
        </div>
      </section>

      <section className="mt-8" aria-labelledby="home-explore">
        <h2 className="section-title" id="home-explore">
          Altri spazi, quando ne hai voglia
        </h2>
        <div className="grid gap-4 mt-4 sm:grid-cols-2">
          <Link className="feature-tile dream-tile" to="/dream-lab">
            <span className="feature-icon">
              <MoonStar className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-2xl">Dream Lab</span>
              <span className="block mt-1 text-sm leading-relaxed">
                Raccogli i sogni e le tue associazioni personali.
              </span>
            </span>
            <ArrowRight className="size-5 shrink-0" />
          </Link>
          <Link className="feature-tile" to="/pause">
            <span className="feature-icon">
              <Wind className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-2xl">Pause</span>
              <span className="block mt-1 text-sm leading-relaxed">
                Prenditi un momento, senza dover scrivere.
              </span>
            </span>
            <ArrowRight className="size-5 shrink-0" />
          </Link>
        </div>
      </section>
      <p className="mt-8 text-sm text-muted-foreground leading-relaxed">
        HuMind è uno spazio di riflessione, non un terapeuta né un servizio di emergenza.
        <Link to="/knowledge" className="ml-1 underline underline-offset-4">
          Conosci gli approcci e i loro limiti.
        </Link>
      </p>
    </div>
  );
}
