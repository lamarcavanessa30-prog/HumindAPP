import { useOnboarding } from "@/domain/onboardingContext";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { linkDreamAssociations } from "@/domain/narrativeEngine";
import { useThoughts } from "@/domain/ThoughtsProvider";
import { useSafety } from "@/domain/safetyContext";
import { ArrowLeft, Check, MoonStar } from "lucide-react";

export const Route = createFileRoute("/_app/dream-lab")({
  head: () => ({
    meta: [
      { title: "Dream Lab — HuMind" },
      {
        name: "description",
        content: "Racconti di sogno e associazioni personali, distinte dagli eventi da svegli.",
      },
      { property: "og:title", content: "Dream Lab — HuMind" },
      {
        property: "og:description",
        content: "Esplorare i sogni senza decidere al posto tuo cosa significano.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DreamLabPage,
});

const lenses = [
  "Associazione libera",
  "Psicodinamica",
  "Relazionale",
  "Emotiva",
  "Trauma-informed",
  "Libera",
];

function DreamLabPage() {
  const { addThought, vaultId, busy, analysisThoughts: thoughts } = useThoughts();
  const { memoryAllowed } = useOnboarding();
  const { mode: safetyMode } = useSafety();
  const [dream, setDream] = useState("");
  const [association, setAssociation] = useState("");
  const [saved, setSaved] = useState(false);
  const [selectedId, setSelectedId] = useState("");
  const [review, setReview] = useState<Record<string, "useful" | "dismissed">>({});
  const dreams = thoughts.filter(
    (t) => t.source === "dream" && t.analysisAllowed === true && !!t.dreamAssociation,
  );
  const selected = dreams.find((t) => t.id === selectedId);
  const connections = selected ? linkDreamAssociations(selected, thoughts, safetyMode) : [];
  const save = async () => {
    if (
      await addThought({
        text: dream.trim(),
        dreamAssociation: association.trim(),
        source: "dream",
        tags: ["Sogno"],
      })
    ) {
      setDream("");
      setAssociation("");
      setSaved(true);
    }
  };
  return (
    <div className="workspace-page">
      <div className="mx-auto max-w-[1040px]">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-primary"
        >
          <ArrowLeft className="size-4" /> Torna alla Home
        </Link>

        <header className="mt-6 grid gap-4 rounded-2xl border border-border bg-card p-6 md:p-8 md:grid-cols-[minmax(0,1fr)_15rem] md:items-end">
          <div>
            <div className="flex items-center gap-3 text-sm text-primary">
              <MoonStar className="size-4" /> Anteprima
            </div>
            <h1 className="mt-3 max-w-3xl font-display text-4xl md:text-5xl leading-tight">
              Dream Lab
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">
              Registra ciò che ricordi e distingui il racconto dalle tue associazioni. Decidi tu
              cosa salvare.
            </p>
          </div>
          <p className="border-l border-border pl-6 text-sm leading-7 text-muted-foreground">
            Uno spazio di esplorazione delle tue associazioni, non un dizionario dei simboli.
          </p>
        </header>

        <section className="mt-6 rounded-2xl bg-card border border-border p-6 space-y-4">
          <h2 className="font-display text-3xl">Registra un sogno</h2>
          <p className="text-sm text-muted-foreground">
            Solo dati sintetici per questa anteprima. Le associazioni sono tue; nessuna
            interpretazione automatica.
          </p>
          <label className="block text-sm">
            Cosa ricordi del sogno?
            <textarea
              rows={5}
              maxLength={15000}
              value={dream}
              onChange={(e) => {
                setDream(e.target.value);
                setSaved(false);
              }}
              className="mt-1 block w-full border rounded-lg bg-background p-3"
            />
          </label>
          <label className="block text-sm">
            Cosa ti ricorda? (facoltativo)
            <textarea
              rows={3}
              maxLength={4000}
              value={association}
              onChange={(e) => setAssociation(e.target.value)}
              className="mt-1 block w-full border rounded-lg bg-background p-3"
            />
          </label>
          {!vaultId && (
            <Link to="/profilo" className="text-sm underline block">
              Apri il vault nel profilo per salvare
            </Link>
          )}
          <button
            disabled={
              !memoryAllowed || safetyMode !== "normal" || !vaultId || busy || !dream.trim()
            }
            onClick={() => void save()}
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground disabled:opacity-50"
          >
            Conserva nel Diario
          </button>
          {saved && (
            <p role="status">
              Sogno salvato nel Diario. Non autorizzato al recupero in chat o all’analisi.
            </p>
          )}
        </section>
        <section className="mt-6 rounded-2xl bg-card border border-border p-6 space-y-4">
          <h2 className="font-display text-3xl">Possibili collegamenti</h2>
          <p className="text-sm text-muted-foreground">
            Il confronto usa solo associazioni scritte da te e note con consenso per le analisi.
            Rivedi le proposte: non sono inferenze psicologiche.
          </p>
          {!dreams.length ? (
            <p className="text-sm">
              Nessun sogno con associazioni autorizzate. Registra un sogno e autorizza le analisi
              nel{" "}
              <Link to="/diario" className="underline">
                Diario
              </Link>
              .
            </p>
          ) : (
            <label className="block text-sm">
              Scegli un sogno
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="block w-full mt-1 border rounded-lg bg-background p-2"
              >
                <option value="">Seleziona</option>
                {dreams.map((t) => (
                  <option value={t.id} key={t.id}>
                    {t.createdAt.slice(0, 10)} · {t.text.slice(0, 55)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {selected && (
            <>
              <p className="text-sm">
                La tua associazione:{" "}
                <span className="font-medium">{selected.dreamAssociation}</span>
              </p>
              {connections.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  Nessun collegamento rilevato dal vocabolario locale.
                </p>
              )}
              {connections.map((m) => {
                const key = selected.id + ":" + m.note.id;
                return (
                  <article key={key} className="rounded-xl border p-4 space-y-2">
                    <p className="text-xs text-muted-foreground">
                      {m.note.createdAt.slice(0, 10)} ·{" "}
                      {m.reason === "concept" ? "Concetto in comune" : "Parola in comune"}
                    </p>
                    <p className="font-display text-lg">«{m.evidence.quote}»</p>
                    <Link to="/diario" hash={"note-" + m.note.id} className="text-sm underline">
                      Leggi la nota originale
                    </Link>
                    <div className="flex flex-wrap gap-3 text-sm">
                      {review[key] ? (
                        <>
                          <span role="status">
                            {review[key] === "useful" ? "Lo trovi utile" : "Non pertinente per te"}
                          </span>
                          <button
                            className="underline"
                            onClick={() =>
                              setReview((r) => {
                                const next = { ...r };
                                delete next[key];
                                return next;
                              })
                            }
                          >
                            Annulla scelta
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="underline"
                            onClick={() => setReview((r) => ({ ...r, [key]: "useful" }))}
                          >
                            Mi è utile
                          </button>
                          <button
                            className="underline"
                            onClick={() => setReview((r) => ({ ...r, [key]: "dismissed" }))}
                          >
                            Non pertinente
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
              <p className="text-xs text-muted-foreground">
                La revisione di queste proposte resta nella sessione e non crea nuovi ricordi.
              </p>
            </>
          )}
        </section>
        <div className="threshold-mark my-8" aria-hidden="true">
          <span />
        </div>

        <section className="grid gap-6 md:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="editorial-kicker">Il principio</p>
            <h2 className="mt-3 font-display text-3xl leading-tight">
              Esplorare senza decidere al posto tuo.
            </h2>
          </div>
          <div className="space-y-7 text-base leading-8 text-muted-foreground">
            <p>
              Dream Lab non attribuisce significati universali ai simboli. Un’immagine diventa un
              invito a fare associazioni, non una risposta pronta.
            </p>
            <p className="font-display text-3xl leading-snug text-foreground">
              “Questa immagine torna. Cosa rappresenta per te?”
            </p>
            <p>
              Puoi confrontare le tue associazioni esplicite con note autorizzate della vita da
              sveglia. Una somiglianza non prova il significato di un sogno.
            </p>
          </div>
        </section>

        <section className="mt-10 grid gap-4 border-t border-border pt-6">
          <h2 className="section-title">Approcci in studio (non attivi)</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lenses.map((lens) => (
              <div
                key={lens}
                className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground"
              >
                {lens}
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8 rounded-2xl bg-secondary/45 px-6 py-6 md:px-8">
          <p className="editorial-kicker">Confini chiari</p>
          <div className="mt-7 grid gap-5 md:grid-cols-2">
            {[
              "Non diagnostica attraverso i sogni",
              "Non presenta un sogno come prova di trauma, desiderio o ricordo",
              "Non pretende di recuperare ricordi repressi",
              "Ogni interpretazione resta un’ipotesi rifiutabile",
            ].map((item) => (
              <p key={item} className="flex items-start gap-3 text-sm leading-6">
                <Check className="mt-1 size-4 shrink-0 text-primary" />
                {item}
              </p>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
