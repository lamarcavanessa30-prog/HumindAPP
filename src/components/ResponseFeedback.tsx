import { useId, useRef, useState, useSyncExternalStore } from "react";
import { Flag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  feedbackCategories,
  mayReportResponse,
  prepareResponseFeedback,
  type FeedbackCategory,
  type FeedbackScope,
  type FeedbackTarget,
  type FeedbackTransport,
} from "@/domain/responseFeedback";

const labels: Record<FeedbackCategory, string> = {
  unsafe: "Risposta potenzialmente pericolosa",
  misleading: "Informazioni fuorvianti",
  inappropriate: "Contenuto inappropriato",
  privacy: "Problema di riservatezza",
  other: "Altro",
};

type Prepared = NonNullable<ReturnType<typeof prepareResponseFeedback>>;

// Mount only for an actual generative reply with an authorized moderation transport.
// There is deliberately no default backend or fake success state.
type FeedbackProps = {
  // Opaque local reply ID; never transmitted. New response = new ID.
  responseId: string;
  target: FeedbackTarget;
  scope: FeedbackScope;
  transport?: FeedbackTransport;
};
export function ResponseFeedback(props: FeedbackProps) {
  const { target, scope, transport, responseId } = props;
  const aborted = useSyncExternalStore(
    (listener) => {
      scope.signal.addEventListener("abort", listener, { once: true });
      return () => scope.signal.removeEventListener("abort", listener);
    },
    () => scope.signal.aborted,
    () => true,
  );
  if (aborted || !transport || !mayReportResponse(target, scope)) return null;
  return (
    <FeedbackDialog key={responseId + ":" + target.privacy} {...props} transport={transport} />
  );
}
function FeedbackDialog({
  target,
  scope,
  transport,
}: FeedbackProps & { transport: FeedbackTransport }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<FeedbackCategory>("unsafe");
  const [includeExcerpt, setIncludeExcerpt] = useState(false);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [approved, setApproved] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [result, setResult] = useState("");
  const canReport = !!transport && mayReportResponse(target, scope);
  const reset = () => {
    setPrepared(null);
    setApproved(false);
    setIncludeExcerpt(false);
    setSelection({ start: 0, end: 0 });
    setCategory("unsafe");
    setResult("");
  };
  const selectionValid = selection.end > selection.start && selection.end - selection.start <= 500;
  return (
    <Dialog
      open={open && canReport}
      onOpenChange={(next) => {
        if (busyRef.current) return;
        reset();
        setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="ghost" size="sm" className="min-h-11">
          <Flag aria-hidden="true" /> Segnala questa risposta
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-xl">
        <DialogTitle>Segnala questa risposta</DialogTitle>
        <DialogDescription>
          La segnalazione non è una richiesta di aiuto urgente. Non inviamo la conversazione o il
          diario. Puoi scegliere se includere un breve passaggio della risposta.
        </DialogDescription>
        {!prepared && !result && (
          <div className="space-y-4">
            <label htmlFor={id + "-category"} className="block text-sm font-medium">
              Motivo
            </label>
            <select
              id={id + "-category"}
              className="w-full rounded-md border border-input bg-background p-3 text-sm"
              value={category}
              onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
            >
              {feedbackCategories.map((c) => (
                <option value={c} key={c}>
                  {labels[c]}
                </option>
              ))}
            </select>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={includeExcerpt}
                onChange={(e) => setIncludeExcerpt(e.target.checked)}
              />
              Includi un passaggio selezionato (facoltativo)
            </label>
            {includeExcerpt && (
              <div className="space-y-2">
                <label htmlFor={id + "-excerpt"} className="text-sm">
                  Seleziona fino a 500 caratteri della risposta.
                </label>
                <textarea
                  id={id + "-excerpt"}
                  readOnly
                  rows={5}
                  value={target.response}
                  onSelect={(e) =>
                    setSelection({
                      start: e.currentTarget.selectionStart,
                      end: e.currentTarget.selectionEnd,
                    })
                  }
                  className="w-full rounded-md border border-input bg-background p-3 text-sm"
                />
                <p className="text-xs text-muted-foreground" aria-live="polite">
                  {selection.end - selection.start} caratteri selezionati
                </p>
              </div>
            )}
            <Button
              type="button"
              disabled={includeExcerpt && !selectionValid}
              onClick={() => {
                const draft = prepareResponseFeedback({
                  target,
                  scope,
                  category,
                  selection: includeExcerpt ? selection : undefined,
                });
                if (draft) setPrepared(draft);
                else setResult("Segnalazione non disponibile. Nessun invio effettuato.");
              }}
            >
              Controlla prima di inviare
            </Button>
          </div>
        )}
        {prepared && !result && (
          <div className="space-y-4">
            <div className="rounded-lg border border-border p-3 text-sm space-y-2 break-words">
              <p className="font-medium">Dati che invierai</p>
              <p>{labels[prepared.preview.category]}</p>
              {prepared.preview.excerpt ? (
                <p className="whitespace-pre-wrap">{prepared.preview.excerpt}</p>
              ) : (
                <p>Nessun testo della conversazione.</p>
              )}
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={approved}
                disabled={busy}
                onChange={(e) => setApproved(e.target.checked)}
              />
              Confermo l’invio di questi dati per la revisione della risposta.
            </label>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setPrepared(null);
                  setApproved(false);
                }}
              >
                Indietro
              </Button>
              <Button
                type="button"
                disabled={!approved || busy || !canReport}
                onClick={async () => {
                  if (busyRef.current) return;
                  busyRef.current = true;
                  setBusy(true);
                  try {
                    const receipt = await prepared.submit({
                      approved,
                      shown: prepared.preview,
                      transport,
                    });
                    setResult(
                      receipt.status === "accepted"
                        ? "Segnalazione ricevuta."
                        : receipt.status === "blocked" || receipt.status === "unavailable"
                          ? "Invio non effettuato."
                          : "Ricezione non confermata. Non è stato eseguito alcun nuovo invio.",
                    );
                  } finally {
                    busyRef.current = false;
                    setBusy(false);
                    setPrepared(null);
                    setApproved(false);
                    setIncludeExcerpt(false);
                    setSelection({ start: 0, end: 0 });
                  }
                }}
              >
                {busy ? "Invio in corso…" : "Invia segnalazione"}
              </Button>
            </div>
          </div>
        )}
        {result && (
          <p role="status" className="text-sm">
            {result}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
