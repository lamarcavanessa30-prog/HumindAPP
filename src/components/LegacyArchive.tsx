import { useOnboarding } from "@/domain/onboardingContext";
import { useCallback, useEffect, useState } from "react";
import { useThoughts } from "@/domain/ThoughtsProvider";
import { useSafety } from "@/domain/safetyContext";
import { inspectLegacy, type LegacySnapshot } from "@/domain/legacyArchive";

function readLegacy(): LegacySnapshot {
  try {
    return inspectLegacy(window.localStorage);
  } catch {
    return { status: "unavailable", revision: null, count: 0 };
  }
}

export function LegacyArchive() {
  const { vaultId, busy, removeLegacy, importLegacy } = useThoughts();
  const { memoryAllowed } = useOnboarding();
  const { mode } = useSafety();
  const [snapshot, setSnapshot] = useState<LegacySnapshot>({
    status: "unavailable",
    revision: null,
    count: 0,
  });
  const [action, setAction] = useState<"delete" | "migrate" | null>(null);
  const [confirmation, setConfirmation] = useState("");
  const refresh = useCallback(() => {
    setSnapshot(readLegacy());
    setAction(null);
    setConfirmation("");
  }, []);
  useEffect(() => {
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [refresh]);
  const canMigrate = snapshot.status === "valid" && !!vaultId && memoryAllowed && mode === "normal";
  const expected = action === "migrate" ? "MIGRA LEGACY" : "ELIMINA LEGACY";
  const present = snapshot.status === "valid" || snapshot.status === "invalid";
  return (
    <section className="rounded-2xl bg-card border border-border p-6 space-y-3">
      <h2 className="font-display text-2xl">Archivio della versione precedente</h2>
      <p className="text-sm text-muted-foreground">
        Questo vecchio archivio locale non è cifrato. HuMind non lo importa né lo elimina
        automaticamente.
      </p>
      {snapshot.status === "absent" && (
        <p role="status">Nessun vecchio archivio trovato in questo browser.</p>
      )}
      {snapshot.status === "unavailable" && (
        <p role="status">Impossibile verificare il vecchio archivio locale.</p>
      )}
      {snapshot.status === "valid" && (
        <p role="status">
          Archivio trovato: {snapshot.count} {snapshot.count === 1 ? "nota" : "note"}.
        </p>
      )}
      {snapshot.status === "invalid" && (
        <p role="alert">
          Archivio trovato, ma il formato non è interamente riconosciuto. La migrazione è bloccata
          per evitare perdite parziali.
        </p>
      )}
      {present && (
        <>
          <p className="text-sm">
            Puoi eliminarlo oppure trasferire tutte le note nel vault aperto. La migrazione rimuove
            l’originale solo dopo aver verificato il salvataggio cifrato; le note importate non
            hanno consensi per chat o analisi e sono escluse dai report.
          </p>
          {!action && (
            <div className="flex flex-wrap gap-3">
              <button
                disabled={busy || !canMigrate}
                onClick={() => setAction("migrate")}
                className="px-4 py-2 rounded-lg border disabled:opacity-50"
              >
                Migra nel vault aperto
              </button>
              <button
                disabled={busy}
                onClick={() => setAction("delete")}
                className="text-destructive underline text-sm"
              >
                Elimina archivio precedente
              </button>
            </div>
          )}
          {!vaultId && (
            <p className="text-xs text-muted-foreground">Apri un vault per migrare le note.</p>
          )}
          {action && (
            <div className="rounded-lg border p-4 space-y-3">
              <p>
                {action === "migrate"
                  ? "Trasferisci le note nel vault " +
                    vaultId +
                    " e rimuovi l’archivio precedente solo dopo verifica."
                  : "Elimina il vecchio archivio senza importarlo. Il contenuto potrebbe andare perso definitivamente."}
              </p>
              <label className="block text-sm">
                Digita {expected} per confermare
                <input
                  value={confirmation}
                  onChange={(e) => setConfirmation(e.target.value)}
                  autoComplete="off"
                  className="block w-full mt-1 border rounded-lg bg-background p-2"
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <button
                  disabled={
                    busy || confirmation !== expected || (action === "migrate" && !canMigrate)
                  }
                  onClick={async () => {
                    if (action === "migrate") await importLegacy(snapshot, confirmation);
                    else await removeLegacy(snapshot, confirmation);
                    refresh();
                  }}
                  className="px-4 py-2 rounded-lg bg-destructive text-destructive-foreground disabled:opacity-50"
                >
                  {action === "migrate" ? "Conferma migrazione" : "Conferma eliminazione legacy"}
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    setAction(null);
                    setConfirmation("");
                  }}
                  className="underline text-sm"
                >
                  Annulla
                </button>
              </div>
            </div>
          )}
        </>
      )}
      <p className="text-xs text-muted-foreground">
        I file già scaricati e le copie esterne non vengono cancellati da HuMind.
      </p>
    </section>
  );
}
