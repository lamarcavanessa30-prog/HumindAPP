import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowUpRight,
  ArrowRight,
  BookOpen,
  Moon,
  Wind,
  Shuffle,
  MessagesSquare,
  ChartNoAxesCombined,
  LockKeyhole,
} from "lucide-react";
import { useOnboarding } from "@/domain/onboardingContext";
import { useThoughts } from "@/domain/ThoughtsProvider";
import { prompts } from "@/domain/reflectionPrompts";

export const Route = createFileRoute("/_app/")({
  head: () => ({
    meta: [
      { title: "Oggi — HuMind" },
      {
        name: "description",
        content: "Uno spazio personale per scrivere, rileggerti e ritrovare il filo dei pensieri.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { profile, memoryAllowed } = useOnboarding();
  const { vaultId, thoughts } = useThoughts();
  const note = memoryAllowed && vaultId ? thoughts[0] : undefined;
  const [index, change] = useState(0);
  const date = new Intl.DateTimeFormat("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  return (
    <div className="filo">
      <header>
        <h1>
          {profile.name ? "Ciao, " + profile.name : "Oggi"}
          <em>.</em>
        </h1>
        <p>{date}</p>
      </header>
      <section className="tavola" aria-label="Domanda viva">
        <div className="tavola-copy">
          <span className="rubrica">Domanda viva</span>
          <h2 aria-live="polite">{prompts[index]}</h2>
          <div className="tavola-actions">
            <Link to="/chat" hash={"spunto-" + index}>
              Rispondi in chat <ArrowRight size={17} />
            </Link>
            <button onClick={() => change((index + 1) % prompts.length)}>
              <Shuffle size={16} />
              Cambia domanda
            </button>
          </div>
        </div>
      </section>
      <div className="filo-direct">
        <MessagesSquare size={21} />
        <Link to="/chat">
          Preferisci scrivere liberamente? <strong>Apri la chat</strong>
        </Link>
        <span>
          <LockKeyhole size={15} /> Nessun salvataggio automatico
        </span>
      </div>
      <div className="filo-grid">
        <section>
          <h2>Il tuo diario</h2>
          <div className="foglio">
            <BookOpen size={24} strokeWidth={1.5} />
            <h3>
              {note
                ? "Riprendi l’ultima nota"
                : !memoryAllowed
                  ? "Scrivi quando vuoi"
                  : !vaultId
                    ? "Ritrova le tue note"
                    : "La tua prima pagina"}
            </h3>
            <p>
              {note
                ? "Salvata il " +
                  new Date(note.createdAt).toLocaleDateString("it-IT", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }) +
                  ". Il testo resta nel Diario."
                : !memoryAllowed
                  ? "Puoi conversare senza memoria. Per conservare una nota, abilita la memoria dal Profilo."
                  : !vaultId
                    ? "Apri il tuo archivio cifrato in questo browser. Scegli tu quali pensieri conservare."
                    : "Puoi iniziare anche con una sola frase. Scegli tu cosa conservare."}
            </p>
            {memoryAllowed && vaultId ? (
              <Link to="/diario" hash={note ? "note-" + note.id : undefined}>
                Apri il Diario <ArrowRight size={16} />
              </Link>
            ) : (
              <Link to="/profilo">
                {memoryAllowed ? "Apri l’archivio" : "Gestisci la memoria"} <ArrowRight size={16} />
              </Link>
            )}
          </div>
        </section>
        <section>
          <h2>Esplora</h2>
          {(
            [
              ["/dream-lab", Moon, "Dream Lab", "Racconta un sogno e le tue associazioni."],
              [
                "/insight",
                ChartNoAxesCombined,
                "Insight e report",
                "Rileggi i temi che tornano nelle note autorizzate.",
              ],
              ["/pause", Wind, "Pause", "Prenditi un momento senza scrivere."],
            ] as const
          ).map(([to, Icon, title, sub]) => (
            <Link className="filo-row" to={to} key={to}>
              <i>
                <Icon size={22} strokeWidth={1.6} />
              </i>
              <div>
                <strong>{title}</strong>
                <p>{sub}</p>
              </div>
              <ArrowUpRight size={18} />
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
