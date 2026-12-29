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
  ArrowUpRight,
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
    <div className="workspace-page home-dashboard">
      <header className="home-greeting">
        <div className="min-w-0">
          <p className="text-sm capitalize text-muted-foreground">{today}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight break-words">
            {profile.name ? `Ciao, ${profile.name}.` : "Bentornato nel tuo spazio."}
          </p>
        </div>
        <Link to="/profilo" className="trust-link">
          <LockKeyhole className="size-4 shrink-0" />
          {!memoryAllowed
            ? "Memoria disattivata"
            : vaultId
              ? "Archivio locale aperto"
              : "Archivio non aperto"}
        </Link>
      </header>

      <section className="horizon-hero">
        <div className="horizon-hero-image" aria-hidden="true" />
        <div className="horizon-hero-content">
          <h1>
            Dai un filo ai
            <br className="hidden sm:block" /> tuoi pensieri.
          </h1>
          <p>
            Scrivi liberamente, conserva ciò che scegli e ritrova il tuo percorso, una riflessione
            alla volta.
          </p>
          <div className="horizon-actions">
            <Link to="/chat" className="horizon-primary">
              <MessageCircle className="size-5" /> Inizia una conversazione{" "}
              <ArrowRight className="size-4 ml-auto" />
            </Link>
            <Link to="/diario" className="horizon-secondary">
              <BookOpen className="size-4" /> Apri il Diario
            </Link>
          </div>
          <p className="horizon-trust">
            <ShieldCheck className="size-4 shrink-0" /> Le tue parole, le tue scelte.{" "}
            <Link to="/profilo">Privacy e dati</Link>
          </p>
        </div>
      </section>

      <section className="home-section" aria-labelledby="home-today">
        <div className="home-section-heading">
          <h2 className="section-title" id="home-today">
            Il tuo spazio di oggi
          </h2>
          <Link to="/diario" className="home-section-link">
            Vai al Diario <ArrowUpRight className="size-4" />
          </Link>
        </div>
        <div className="home-focus-grid">
          <article className="home-feature prompt-feature">
            <div className="home-feature-top">
              <span className="home-feature-icon">
                <MessageCircle className="size-5" strokeWidth={1.6} />
              </span>
              <span>Domanda viva</span>
            </div>
            <h3>A quale pensiero vorresti dare un po’ di spazio oggi?</h3>
            <p>Uno spunto generale, non ricavato dai tuoi dati.</p>
            <Link className="home-feature-action" to="/chat">
              Esplora in conversazione <ArrowRight className="size-4" />
            </Link>
          </article>
          <article className="home-feature diary-feature">
            <div className="home-feature-top">
              <span className="home-feature-icon">
                <BookOpen className="size-5" strokeWidth={1.6} />
              </span>
              <span>Diario personale</span>
            </div>
            <h3>{latestThought ? "La tua ultima nota" : "Il filo dei tuoi pensieri"}</h3>
            {latestThought ? (
              <p className="line-clamp-3 break-words whitespace-pre-wrap">{latestThought.text}</p>
            ) : (
              <p>
                {!memoryAllowed
                  ? "La memoria è disattivata. Puoi usare la chat senza salvare."
                  : !vaultId
                    ? "Apri l’archivio locale per ritrovare le tue note."
                    : "Non hai ancora note. Puoi conservarne una dal Diario."}
              </p>
            )}
            <Link
              className="home-feature-action"
              to={latestThought || vaultId ? "/diario" : "/profilo"}
            >
              {latestThought || vaultId ? "Apri il Diario" : "Impostazioni memoria"}{" "}
              <ArrowRight className="size-4" />
            </Link>
          </article>
          <article className="home-feature insight-feature">
            <div className="home-feature-top">
              <span className="home-feature-icon">
                <LineChart className="size-5" strokeWidth={1.6} />
              </span>
              <span>Insight e report</span>
            </div>
            <h3>Osserva i collegamenti</h3>
            <p>
              Ritrova parole e temi nei testi autorizzati, con le fonti originali. Decidi tu cosa
              condividere.
            </p>
            <Link className="home-feature-action" to="/insight">
              Apri Insight <ArrowRight className="size-4" />
            </Link>
          </article>
        </div>
      </section>

      <section className="home-section" aria-labelledby="home-explore">
        <h2 className="section-title mb-4" id="home-explore">
          Altri spazi da esplorare
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Link className="horizon-tile dream-horizon" to="/dream-lab">
            <span className="horizon-tile-icon">
              <MoonStar className="size-6" strokeWidth={1.5} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xl font-semibold tracking-tight">Dream Lab</span>
              <span className="block mt-1 text-sm leading-relaxed">
                Raccogli i sogni e le tue associazioni personali.
              </span>
            </span>
            <ArrowUpRight className="size-5 shrink-0" />
          </Link>
          <Link className="horizon-tile pause-horizon" to="/pause">
            <span className="horizon-tile-icon">
              <Wind className="size-6" strokeWidth={1.5} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xl font-semibold tracking-tight">Pause</span>
              <span className="block mt-1 text-sm leading-relaxed">
                Prenditi un momento, senza dover scrivere.
              </span>
            </span>
            <ArrowUpRight className="size-5 shrink-0" />
          </Link>
        </div>
      </section>
      <footer className="home-footer">
        <ShieldCheck className="size-5 shrink-0" strokeWidth={1.6} />
        <p>
          HuMind è uno spazio di riflessione personale, non un terapeuta né un servizio di
          emergenza.{" "}
          <Link to="/knowledge" className="underline underline-offset-4">
            Conosci gli approcci e i loro limiti.
          </Link>
        </p>
      </footer>
    </div>
  );
}
