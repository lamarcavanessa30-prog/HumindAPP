import { useEffect, useRef, useState } from "react";
import { buildVaultExport } from "@/domain/thoughtVault";
import type { ArchivedConversation } from "@/domain/conversationArchive";
import type { Thought } from "@/domain/thoughts";

type Prepared = ReturnType<typeof buildVaultExport> & {
  url: string;
  snapshot: Thought[];
  archive: ArchivedConversation[];
};

// The explicit second click on a real link avoids racing URL revocation against the download.
// The browser/OS owns the download; we never claim the file was saved.
export function VaultExport({
  thoughts,
  conversations,
  busy,
  verifyExportSnapshot,
}: {
  thoughts: Thought[];
  conversations: ArchivedConversation[];
  busy: boolean;
  verifyExportSnapshot: (notes: Thought[], archive: ArchivedConversation[]) => boolean;
}) {
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [showJson, setShowJson] = useState(false);
  const [error, setError] = useState(false);
  const resource = useRef<string | null>(null);
  useEffect(() => {
    setPrepared(null);
    setShowJson(false);
    setError(false);
    return () => {
      if (resource.current) URL.revokeObjectURL(resource.current);
      resource.current = null;
    };
  }, [thoughts, conversations]);
  const current =
    !busy && prepared?.snapshot === thoughts && prepared.archive === conversations
      ? prepared
      : null;
  const close = () => {
    if (resource.current) URL.revokeObjectURL(resource.current);
    resource.current = null;
    setPrepared(null);
    setShowJson(false);
    setError(false);
  };
  const prepare = () => {
    close();
    if (!verifyExportSnapshot(thoughts, conversations)) return;
    try {
      const result = buildVaultExport(thoughts, conversations);
      const url = URL.createObjectURL(new Blob([result.json], { type: "application/json" }));
      resource.current = url;
      setPrepared({ ...result, url, snapshot: thoughts, archive: conversations });
    } catch {
      setError(true);
    }
  };
  return (
    <div className="space-y-3">
      <button disabled={busy} onClick={prepare} className="block border rounded-lg px-4 py-2">
        Prepara esportazione JSON
      </button>
      <p className="text-xs text-muted-foreground">
        Il file esportato contiene tutte le note e le conversazioni conservate del vault, anche
        senza consenso alle analisi. È leggibile in chiaro; conservalo con attenzione. Non contiene
        la frase segreta.
      </p>
      {error && (
        <p role="alert" className="text-destructive text-sm">
          Impossibile preparare l’esportazione.
        </p>
      )}
      {current && (
        <div className="rounded-xl border p-3 space-y-3">
          <p role="status" className="text-sm">
            Esportazione pronta: {current.noteCount} note · {current.conversationCount}{" "}
            conversazioni conservate.
          </p>
          <div className="flex flex-wrap gap-3 items-center">
            <a
              href={current.url}
              download={current.fileName}
              onClick={(event) => {
                if (!verifyExportSnapshot(thoughts, conversations)) {
                  event.preventDefault();
                  close();
                }
              }}
              className="rounded-lg bg-primary text-primary-foreground px-4 py-2 text-sm"
            >
              Scarica JSON
            </a>
            <button
              type="button"
              className="underline text-sm"
              aria-expanded={showJson}
              onClick={() => {
                if (verifyExportSnapshot(thoughts, conversations)) setShowJson((value) => !value);
                else close();
              }}
            >
              {showJson ? "Nascondi contenuto JSON" : "Mostra contenuto JSON"}
            </button>
            <button type="button" className="underline text-sm" onClick={close}>
              Chiudi esportazione
            </button>
          </div>
          {showJson && (
            <pre
              aria-label="Contenuto JSON da esportare"
              className="max-h-64 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-muted p-3 text-xs"
            >
              {current.json}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
