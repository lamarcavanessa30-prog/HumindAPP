import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useThoughts } from "@/domain/ThoughtsProvider";
import { useSafety } from "@/domain/safetyContext";
import {
  buildPersonalDocument,
  documentCandidates,
  documentSourceLabel,
  isDocumentPeriodValid,
  mayDownloadDocument,
  type DocumentInput,
  type DocumentKind,
  type DocumentPeriod,
  type PersonalDocument,
} from "@/domain/personalDocuments";
import { FileText, Mail, Download } from "lucide-react";

type Prepared = { document: PersonalDocument; input: DocumentInput; url: string };
const options = [
  { kind: "report", label: "Report personale", icon: FileText },
  { kind: "letter", label: "Lettera mensile", icon: Mail },
  { kind: "year", label: "Scarica il mio anno", icon: Download },
] as const;
const field = "w-full min-w-0 rounded-lg border bg-background p-2 text-sm";
const primary =
  "rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm disabled:opacity-50";

function monthPeriod(month: string): DocumentPeriod {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return { start: "", end: "" };
  const start = month + "-01";
  const last = new Date(start + "T00:00:00Z");
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  return { start, end: last.toISOString().slice(0, 10) };
}

export function PersonalDocuments() {
  const {
    documentThoughts: thoughts,
    busy,
    vaultId,
    getDocumentThoughts: getCurrentThoughts,
    hasCurrentVault,
  } = useThoughts();
  const { mode, getMode } = useSafety();
  const thisMonth = new Date().toISOString().slice(0, 7);
  const [kind, setKind] = useState<DocumentKind>("report");
  const [range, setRange] = useState(() => monthPeriod(thisMonth));
  const [month, setMonth] = useState(thisMonth);
  const [year, setYear] = useState(thisMonth.slice(0, 4));
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [error, setError] = useState("");
  const resource = useRef<string | null>(null);
  const period =
    kind === "report"
      ? range
      : kind === "letter"
        ? monthPeriod(month)
        : { start: year + "-01-01", end: year + "-12-31" };
  const candidates = documentCandidates({ ...period, kind, thoughts, mode });
  const selectedCount = candidates.filter((note) => selectedIds.includes(note.id)).length;

  function revoke() {
    if (resource.current) URL.revokeObjectURL(resource.current);
    resource.current = null;
  }

  function discard() {
    revoke();
    setPrepared(null);
    setError("");
  }

  function resetSelection() {
    discard();
    setSelectedIds([]);
  }

  useEffect(() => {
    setPrepared(null);
    setSelectedIds([]);
    setError("");
    return () => {
      if (resource.current) URL.revokeObjectURL(resource.current);
      resource.current = null;
    };
  }, [thoughts, mode]);

  // A stale render never exposes a preview or download. The click handler below
  // checks the live vault revision again, independently of storage event delivery.
  const current =
    !busy &&
    mode === "normal" &&
    vaultId &&
    hasCurrentVault() &&
    prepared?.input.thoughts === thoughts
      ? prepared
      : null;

  function prepare() {
    discard();
    if (busy || getMode() !== "normal") return;
    const fresh = getCurrentThoughts();
    if (!fresh || JSON.stringify(fresh) !== JSON.stringify(thoughts)) return;
    try {
      const input: DocumentInput = {
        ...period,
        kind,
        selectedIds: [...selectedIds],
        thoughts,
        mode: getMode(),
        now: new Date(),
      };
      const document = buildPersonalDocument(input);
      if (!document) {
        setError("Nessuna nota selezionata idonea per questo documento.");
        return;
      }
      const url = URL.createObjectURL(new Blob([document.content], { type: document.mime }));
      resource.current = url;
      setPrepared({ document, input, url });
    } catch {
      setError("Impossibile preparare il documento. Riprova.");
    }
  }

  if (!vaultId || mode !== "normal") return null;
  return (
    <section id="documenti" className="rounded-2xl border bg-card p-5 md:p-6 space-y-5 scroll-mt-6">
      <header className="space-y-2">
        <h2 className="font-display text-3xl">I tuoi documenti</h2>
        <p className="text-sm text-muted-foreground">
          Preparati nel browser dai testi che scegli. Nessun invio automatico: decidi tu cosa
          condividere.
        </p>
      </header>
      <div role="group" aria-label="Tipo di documento" className="grid gap-2 sm:grid-cols-3">
        {options.map((option) => (
          <button
            key={option.kind}
            type="button"
            aria-pressed={kind === option.kind}
            onClick={() => {
              if (kind !== option.kind) {
                resetSelection();
                setKind(option.kind);
              }
            }}
            className={`flex min-w-0 items-center gap-2 rounded-xl border p-3 text-left text-sm ${kind === option.kind ? "border-primary bg-secondary font-medium" : "hover:bg-muted"}`}
          >
            <option.icon aria-hidden className="size-4 shrink-0" />
            {option.label}
          </button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        {kind === "report"
          ? "Riepilogo dei tuoi testi selezionati, con date e ricorrenze lessicali. Puoi condividerlo con chi scegli, anche con un professionista. Non è un referto, uno screening, una diagnosi o una raccomandazione di trattamento."
          : kind === "letter"
            ? "Una rilettura personale del mese, basata sulle note autorizzate. Nessun pagamento in questa anteprima."
            : "Archivio personale JSON dell’anno, leggibile in chiaro e costruito sul formato dell’esportazione del vault. Non concede il consenso all’analisi."}
      </p>
      {kind === "report" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm">
            Data iniziale
            <input
              type="date"
              className={field}
              value={range.start}
              onChange={(event) => {
                resetSelection();
                setRange((r) => ({ ...r, start: event.target.value }));
              }}
            />
          </label>
          <label className="block text-sm">
            Data finale
            <input
              type="date"
              className={field}
              value={range.end}
              onChange={(event) => {
                resetSelection();
                setRange((r) => ({ ...r, end: event.target.value }));
              }}
            />
          </label>
        </div>
      ) : kind === "letter" ? (
        <label className="block text-sm">
          Mese della lettera
          <input
            type="month"
            className={field}
            value={month}
            onChange={(event) => {
              resetSelection();
              setMonth(event.target.value);
            }}
          />
        </label>
      ) : (
        <label className="block text-sm">
          Anno da esportare
          <input
            inputMode="numeric"
            className={field}
            maxLength={4}
            value={year}
            onChange={(event) => {
              resetSelection();
              setYear(event.target.value);
            }}
          />
        </label>
      )}
      <p className="text-xs text-muted-foreground">
        Le date di registrazione del documento sono in UTC.
      </p>
      {!isDocumentPeriodValid(kind, period) && (
        <p role="status" className="text-sm">
          Seleziona un periodo valido.
        </p>
      )}
      <fieldset disabled={busy} className="min-w-0 space-y-3">
        <legend className="font-medium">Scegli i testi da includere</legend>
        <p className="text-sm text-muted-foreground">
          Nessun testo è selezionato automaticamente. Le esclusioni impostate nel Diario si
          applicano a tutti e tre i documenti.{" "}
          {kind !== "year" &&
            "Report e lettera richiedono anche l’autorizzazione alle analisi. Per le conversazioni conservate serve inoltre il consenso ai documenti."}{" "}
          <Link to="/diario" className="underline">
            Gestisci nel Diario
          </Link>
          .
        </p>
        {candidates.length === 0 ? (
          <p role="status" className="rounded-lg border p-3 text-sm">
            Nessuna nota idonea nel periodo.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="underline text-sm"
                onClick={() => {
                  discard();
                  setSelectedIds(candidates.map((note) => note.id));
                }}
              >
                Seleziona tutte le note idonee
              </button>
              <button type="button" className="underline text-sm" onClick={resetSelection}>
                Deseleziona tutte
              </button>
              <span role="status" className="text-xs text-muted-foreground">
                {selectedCount} di {candidates.length} selezionate
              </span>
            </div>
            <div className="max-h-80 overflow-y-auto rounded-xl border divide-y">
              {candidates.map((note, index) => (
                <div key={note.id} className="p-3 space-y-1">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-1 shrink-0 accent-primary size-4"
                      checked={selectedIds.includes(note.id)}
                      onChange={(event) => {
                        discard();
                        setSelectedIds((ids) =>
                          event.target.checked
                            ? [...ids, note.id]
                            : ids.filter((id) => id !== note.id),
                        );
                      }}
                    />
                    <span className="min-w-0">
                      <span className="block text-xs text-muted-foreground">
                        Fonte {index + 1} · {note.createdAt.slice(0, 10)} ·{" "}
                        {documentSourceLabel(note.source, note.tags)}
                      </span>
                      <span className="block whitespace-pre-wrap break-words text-sm">
                        {note.text}
                      </span>
                      {note.dreamAssociation && (
                        <span className="block whitespace-pre-wrap break-words text-sm mt-1">
                          Associazione personale: {note.dreamAssociation}
                        </span>
                      )}
                    </span>
                  </label>
                  <Link to="/diario" hash={"note-" + note.id} className="ml-7 text-xs underline">
                    Testo originale
                  </Link>
                </div>
              ))}
            </div>
          </>
        )}
      </fieldset>
      <button type="button" className={primary} disabled={busy || !selectedCount} onClick={prepare}>
        Prepara anteprima
      </button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {current && (
        <section className="rounded-xl border p-4 space-y-3" aria-label="Anteprima del documento">
          <h3 className="font-display text-xl">{current.document.title}</h3>
          <p role="status" className="text-sm">
            Documento pronto: {current.document.noteIds.length}{" "}
            {current.document.noteIds.length === 1 ? "fonte selezionata" : "fonti selezionate"}.
          </p>
          <pre
            className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-muted p-3 text-sm font-sans"
            aria-label="Contenuto da scaricare"
          >
            {current.document.preview}
          </pre>
          <p className="text-xs text-muted-foreground">
            Il file non è cifrato. HuMind non può cancellare i file già scaricati.{" "}
            {kind !== "year" &&
              "Il documento HTML si può aprire e stampare o salvare come PDF dal browser."}
          </p>
          <div className="flex flex-wrap gap-3 items-center">
            <a
              href={current.url}
              download={current.document.fileName}
              className={primary}
              onClick={(event) => {
                try {
                  if (
                    !busy &&
                    mayDownloadDocument(
                      current.document,
                      { ...current.input, mode: getMode() },
                      getCurrentThoughts(),
                    )
                  )
                    return;
                } catch {
                  /* fail closed */
                }
                event.preventDefault();
                discard();
                setError("Il documento non è più attuale. Preparalo di nuovo.");
              }}
            >
              {kind === "year" ? "Scarica JSON dell’anno" : "Scarica documento"}
            </a>
            <button type="button" className="underline text-sm" onClick={discard}>
              Chiudi anteprima
            </button>
          </div>
        </section>
      )}
    </section>
  );
}
