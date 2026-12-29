import { MemorySettings, OptionalProfileForm } from "@/components/Onboarding";
import { useOnboarding } from "@/domain/onboardingContext";
import { useSafety } from "@/domain/safetyContext";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { LegacyArchive } from "@/components/LegacyArchive";
import { VaultExport } from "@/components/VaultExport";
import { useThoughts } from "@/domain/ThoughtsProvider";

export const Route = createFileRoute("/_app/profilo")({ component: ProfiloPage });

function ProfiloPage() {
  const {
    thoughts,
    conversations,
    vaultId,
    busy,
    unlock,
    lock,
    clearThoughts,
    destroyVault,
    notice,
    verifyExportSnapshot,
    reviewThought,
    reviewAnalysis,
    error,
  } = useThoughts();
  const { memoryAllowed } = useOnboarding();
  const { mode } = useSafety();
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [clearConfirm, setClearConfirm] = useState(false);
  const [destroyConfirm, setDestroyConfirm] = useState(false);
  const [destroyAlias, setDestroyAlias] = useState("");
  const open = async (create: boolean) => {
    const ok = await unlock(id.trim().toLowerCase(), password, create);
    if (ok) setPassword("");
  };
  return (
    <div className="workspace-page space-y-8">
      <header>
        <h1 className="font-display text-4xl">Profilo e memoria</h1>
        <p className="text-muted-foreground mt-2">
          Decidi cosa conservare e cosa HuMind può ritrovare.
        </p>
      </header>
      <MemorySettings />
      {mode === "normal" && (
        <div className="rounded-2xl bg-card border border-border p-5">
          <OptionalProfileForm />
        </div>
      )}
      <section className="rounded-2xl bg-card border border-border p-6 space-y-4">
        <h2 className="font-display text-2xl">Archivio locale di prova</h2>
        <p className="text-sm text-muted-foreground">
          Solo dati sintetici. Questo vault è cifrato nel browser; non è un account online, non
          sincronizza e non recupera una frase segreta dimenticata. Usa un nome fittizio e una frase
          segreta di prova, non una password reale. Le note della precedente versione non sono
          migrate, né cancellate automaticamente.
        </p>
        {vaultId ? (
          <>
            <p>
              Vault aperto: <strong>{vaultId}</strong> · {thoughts.length}{" "}
              {thoughts.length === 1 ? "nota" : "note"} · {conversations.length}{" "}
              {conversations.length === 1 ? "conversazione" : "conversazioni"}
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
                disabled={
                  !memoryAllowed || mode !== "normal" || busy || password.length < 12 || !id.trim()
                }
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
        {notice && (
          <p role="status" className="text-sm">
            {notice}
          </p>
        )}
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
            <VaultExport
              key={vaultId}
              thoughts={thoughts}
              conversations={conversations}
              busy={busy}
              verifyExportSnapshot={verifyExportSnapshot}
            />
            <p className="text-sm text-muted-foreground">
              Cancellare una nota o un vault non richiama report, export o copie già scaricati. La
              cancellazione rimuove i dati gestiti da HuMind in questo browser, non copie o backup
              esterni.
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
                  elimina conversazioni conservate, vecchi archivi o esportazioni.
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
            <div className="border-t pt-4 space-y-3">
              {!destroyConfirm ? (
                <button
                  disabled={busy}
                  onClick={() => {
                    setDestroyConfirm(true);
                    setClearConfirm(false);
                  }}
                  className="text-destructive underline text-sm"
                >
                  Elimina definitivamente questo vault
                </button>
              ) : (
                <>
                  <p className="text-sm">
                    Elimina il vault {vaultId}, tutte le note, le conversazioni conservate, tutti i
                    consensi e le anteprime gestite dall’app. Non sarà più possibile riaprirlo. Non
                    modifica altri vault, il vecchio archivio o i file scaricati.
                  </p>
                  <label className="block text-sm">
                    Digita il nome esatto del vault ({vaultId}) per confermare
                    <input
                      value={destroyAlias}
                      onChange={(e) => setDestroyAlias(e.target.value)}
                      autoComplete="off"
                      className="block w-full mt-1 border rounded-lg bg-background p-2"
                    />
                  </label>
                  <div className="flex flex-wrap gap-3">
                    <button
                      disabled={busy || destroyAlias !== vaultId}
                      onClick={() => void destroyVault(destroyAlias)}
                      className="px-4 py-2 rounded-lg bg-destructive text-destructive-foreground disabled:opacity-50"
                    >
                      Conferma eliminazione vault
                    </button>
                    <button
                      disabled={busy}
                      onClick={() => {
                        setDestroyConfirm(false);
                        setDestroyAlias("");
                      }}
                      className="text-sm underline"
                    >
                      Annulla
                    </button>
                  </div>
                </>
              )}
            </div>
          </section>
        </>
      )}
      <LegacyArchive />
    </div>
  );
}
