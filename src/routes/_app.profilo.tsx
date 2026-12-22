import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { exportThoughts } from "@/domain/thoughtVault";
import { useThoughts } from "@/domain/ThoughtsProvider";

export const Route = createFileRoute("/_app/profilo")({ component: ProfiloPage });

function ProfiloPage() {
  const {
    thoughts,
    vaultId,
    busy,
    unlock,
    lock,
    clearThoughts,
    reviewThought,
    reviewAnalysis,
    error,
  } = useThoughts();
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [clearConfirm, setClearConfirm] = useState(false);
  const open = async (create: boolean) => {
    const ok = await unlock(id.trim().toLowerCase(), password, create);
    if (ok) setPassword("");
  };
  const exportNotes = () => {
    if (!vaultId) return;
    const url = URL.createObjectURL(
      new Blob([exportThoughts(thoughts)], { type: "application/json" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "humind-note.json";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div className="px-6 md:px-12 py-10 max-w-4xl mx-auto pb-32 space-y-8">
      <header>
        <h1 className="font-display text-4xl">Profilo e memoria</h1>
        <p className="text-muted-foreground mt-2">
          Decidi cosa conservare e cosa HuMind può ritrovare.
        </p>
      </header>
      <section className="rounded-2xl bg-card border border-border p-6 space-y-4">
        <h2 className="font-display text-2xl">Archivio locale di prova</h2>
        <p className="text-sm text-muted-foreground">
          Solo dati sintetici. Questo vault è cifrato nel browser; non è un account online, non
          sincronizza e non recupera una frase segreta dimenticata. Usa un nome fittizio e una frase
          segreta di prova, non una password reale. Le note della precedente versione non sono
          migrate, né cancellate.
        </p>
        {vaultId ? (
          <>
            <p>
              Vault aperto: <strong>{vaultId}</strong> · {thoughts.length} note
            </p>
            <button
              disabled={busy}
              onClick={() => {
                lock();
                setClearConfirm(false);
              }}
              className="px-4 py-2 rounded-lg border"
            >
              Blocca vault
            </button>
          </>
        ) : (
          <>
            <label className="block text-sm">
              Nome vault (lettere minuscole, numeri, trattini)
              <input
                value={id}
                onChange={(e) => setId(e.target.value)}
                maxLength={40}
                className="block w-full mt-1 border rounded-lg bg-background p-2"
              />
            </label>
            <label className="block text-sm">
              Frase segreta di prova (almeno 12 caratteri)
              <input
                type="password"
                autoComplete="off"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="block w-full mt-1 border rounded-lg bg-background p-2"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                disabled={busy || password.length < 12 || !id.trim()}
                onClick={() => void open(true)}
                className="px-4 py-2 rounded-lg bg-primary text-primary-foreground disabled:opacity-50"
              >
                Crea vault
              </button>
              <button
                disabled={busy || password.length < 12 || !id.trim()}
                onClick={() => void open(false)}
                className="px-4 py-2 rounded-lg border disabled:opacity-50"
              >
                Apri vault
              </button>
            </div>
          </>
        )}
        {busy && <p role="status">Operazione in corso…</p>}
        {error && (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}
      </section>
      {vaultId && (
        <>
          <section className="space-y-3">
            <h2 className="font-display text-2xl">Memoria autorizzata</h2>
            <p className="text-sm text-muted-foreground">
              Ogni nota resta privata rispetto al contesto della conversazione finché non ne
              autorizzi il recupero dal{" "}
              <Link to="/diario" className="underline">
                Diario
              </Link>
              . Il recupero in chat usa parole e concetti, non un modello AI. Insight, Mappa e Dream
              Lab richiedono un’autorizzazione separata nel Diario.
            </p>
            {thoughts.filter((t) => t.memoryAllowed === true || t.analysisAllowed === true)
              .length === 0 && <p className="text-sm">Nessuna nota autorizzata.</p>}
            {thoughts
              .filter((t) => t.memoryAllowed === true || t.analysisAllowed === true)
              .map((t) => (
                <article key={t.id} className="border rounded-xl bg-card p-4">
                  <p className="whitespace-pre-wrap break-words">{t.text}</p>
                  {t.memoryAllowed && (
                    <button
                      disabled={busy}
                      onClick={() => void reviewThought(t.id, false)}
                      className="text-sm underline mt-2 mr-3"
                    >
                      Revoca uso in chat
                    </button>
                  )}
                  {t.analysisAllowed && (
                    <button
                      disabled={busy}
                      onClick={() => void reviewAnalysis(t.id, false)}
                      className="text-sm underline mt-2"
                    >
                      Revoca analisi e collegamenti
                    </button>
                  )}
                </article>
              ))}
          </section>
          <section className="rounded-2xl bg-card border border-border p-6 space-y-3">
            <h2 className="font-display text-2xl">Gestione dei dati locali</h2>
            <button
              disabled={busy}
              onClick={exportNotes}
              className="block border rounded-lg px-4 py-2"
            >
              Esporta note (JSON non cifrato)
            </button>
            <p className="text-xs text-muted-foreground">
              Il file esportato è leggibile in chiaro; conservalo con attenzione.
            </p>
            {!clearConfirm ? (
              <button
                disabled={busy}
                onClick={() => setClearConfirm(true)}
                className="text-destructive underline text-sm"
              >
                Cancella tutte le note di questo vault
              </button>
            ) : (
              <div className="space-y-2">
                <p>
                  Confermi la cancellazione delle note e delle autorizzazioni nel vault aperto? Non
                  elimina vecchi archivi o esportazioni.
                </p>
                <button
                  disabled={busy}
                  onClick={async () => {
                    if (await clearThoughts()) setClearConfirm(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-destructive text-destructive-foreground"
                >
                  Conferma cancellazione
                </button>
                <button
                  disabled={busy}
                  onClick={() => setClearConfirm(false)}
                  className="ml-3 text-sm underline"
                >
                  Annulla
                </button>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
