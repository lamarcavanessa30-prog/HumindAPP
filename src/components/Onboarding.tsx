import { useState, type ReactNode } from "react";
import { BookOpen, Heart, MoonStar, MessageCircle, Layers, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CrisisSupport, EmergencyFallback, ListeningResource } from "@/components/CrisisSupport";
import { EMPTY_PROFILE, useOnboarding } from "@/domain/onboardingContext";
import { REFLECTION_FOCUS_OPTIONS, type MemoryChoice } from "@/domain/onboardingState";
import { useSafety } from "@/domain/safetyContext";

const focusIcons = {
  thoughts: BookOpen,
  emotions: Heart,
  dreams: MoonStar,
  questions: MessageCircle,
  all: Layers,
  "": Minus,
} as const;

export function OptionalProfileForm({ onDone }: { onDone?: () => void }) {
  const { profile, setProfile, clearProfile } = useOnboarding();
  const { mode } = useSafety();
  const [draft, setDraft] = useState(profile);
  const [saved, setSaved] = useState(false);
  const update = (key: keyof typeof draft, value: string) => {
    setDraft((old) => ({ ...old, [key]: value }));
    setSaved(false);
  };
  if (mode !== "normal") return null;
  return (
    <section className="space-y-4">
      <h2 className="font-display text-2xl">Conosciamoci, se vuoi</h2>
      <p className="text-sm text-muted-foreground">
        Tre domande facoltative. In questa anteprima le risposte restano solo nella scheda, non sono
        salvate nel vault né usate per analisi o report. Puoi cambiarle dal Profilo. Si perdono alla
        ricarica, al cambio di vault o alla chiusura.
      </p>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          setProfile({ ...draft, name: draft.name.trim() });
          setSaved(true);
          onDone?.();
        }}
      >
        <label className="block text-sm">
          Come vuoi essere chiamato?
          <input
            value={draft.name}
            onChange={(e) => update("name", e.target.value)}
            maxLength={60}
            autoComplete="off"
            placeholder="Nome o soprannome di prova"
            className="block w-full mt-1 border rounded-lg bg-background p-3"
          />
        </label>
        <label className="block text-sm">
          Stai già seguendo un percorso di terapia?
          <select
            value={draft.therapy}
            onChange={(e) => update("therapy", e.target.value)}
            className="block w-full mt-1 border rounded-lg bg-background p-3"
          >
            <option value="">Non rispondo</option>
            <option value="yes">Sì</option>
            <option value="no">No</option>
          </select>
        </label>
        <fieldset className="space-y-3">
          <legend className="font-semibold text-sm">
            {draft.therapy === "no"
              ? "Di cosa vuoi tenere traccia?"
              : "Di cosa vuoi tenere traccia tra una seduta e l’altra?"}
          </legend>
          <div className="focus-options">
            {REFLECTION_FOCUS_OPTIONS.map((item) => {
              const Icon = focusIcons[item.value];
              return (
                <label key={item.value} className="focus-option">
                  <input
                    type="radio"
                    name="reflection-focus"
                    value={item.value}
                    checked={draft.focus === item.value}
                    onChange={(e) => update("focus", e.target.value)}
                  />
                  <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={1.65} />
                  <span>{item.label}</span>
                </label>
              );
            })}
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            È una preferenza facoltativa, non un’autorizzazione a salvare o analizzare informazioni.
            Anche scegliendo tutto, decidi di volta in volta cosa conservare.
          </p>
        </fieldset>
        <div className="flex flex-wrap gap-3">
          <Button type="submit">
            {onDone ? "Salva per questa sessione e continua" : "Salva per questa sessione"}
          </Button>
          {onDone ? (
            <Button type="button" variant="outline" onClick={onDone}>
              Salta per ora
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                clearProfile();
                setDraft(EMPTY_PROFILE);
                setSaved(false);
              }}
            >
              Cancella risposte
            </Button>
          )}
        </div>
        {saved && (
          <p role="status" className="text-sm">
            Risposte aggiornate per questa sessione.
          </p>
        )}
      </form>
    </section>
  );
}

export function OnboardingGate({ children }: { children: ReactNode }) {
  const { ready, choice, choose, warning } = useOnboarding();
  const { mode } = useSafety();
  const [accepted, setAccepted] = useState(false);
  const [selected, setSelected] = useState<MemoryChoice | null>(null);
  const [optional, setOptional] = useState(false);
  if (ready && choice && (!optional || mode !== "normal")) return children;
  return (
    <main className="min-h-dvh bg-background px-4 py-8 md:py-14">
      <div className="onboarding-layout">
        <aside className="onboarding-visual" aria-hidden="true">
          <span className="wordmark onboarding-wordmark">
            HuMind<span>.</span>
          </span>
          <div className="onboarding-visual-copy">
            <p>Uno spazio per te.</p>
            <span>Rifletti a modo tuo. Conserva solo ciò che scegli.</span>
          </div>
        </aside>
        <div className="onboarding-content">
          <p className="wordmark onboarding-mobile-brand">
            HuMind<span className="brand-dot">.</span>
          </p>
          <div className="onboarding-form-card space-y-5">
            {!ready || mode === "checking" ? (
              <div className="space-y-4">
                <p role="status">Verifica delle impostazioni…</p>
                <EmergencyFallback />
                <ListeningResource />
              </div>
            ) : optional && choice ? (
              <OptionalProfileForm onDone={() => setOptional(false)} />
            ) : (
              <form
                className="space-y-5"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (accepted && selected && choose(true, selected))
                    setOptional(mode === "normal");
                }}
              >
                <div>
                  <h1 className="font-display text-3xl">Il tuo spazio, le tue scelte.</h1>
                  <p className="mt-2 text-sm text-muted-foreground">
                    Anteprima tecnica. Usa esclusivamente dati sintetici.
                  </p>
                </div>
                <section className="space-y-3 rounded-xl border p-4">
                  <h2 className="font-medium">Prima di iniziare</h2>
                  <p className="text-sm">
                    HuMind è uno spazio di riflessione, non un terapeuta né un servizio di
                    emergenza. Non formula diagnosi, non sostituisce cure e non invia soccorsi.
                  </p>
                  <EmergencyFallback />
                  <ListeningResource />
                  <label className="flex items-start gap-3 text-sm">
                    <input
                      type="checkbox"
                      className="mt-1 size-4 shrink-0"
                      checked={accepted}
                      onChange={(e) => setAccepted(e.target.checked)}
                      required
                    />
                    Ho letto e compreso questi limiti.
                  </label>
                </section>
                <fieldset className="space-y-3">
                  <legend className="font-medium mb-2">Vuoi abilitare la memoria locale?</legend>
                  <p className="text-sm text-muted-foreground">
                    Le note e le conversazioni che scegli di conservare possono restare in un vault
                    cifrato di questo browser. L’uso in chat, analisi e report richiede scelte
                    distinte. Nessun account o AI esterna in questa anteprima. La scelta privacy
                    resta nel browser. Cambia la scelta nel Profilo; puoi esportare o cancellare i
                    dati.
                  </p>
                  <label className="onboarding-choice flex items-start gap-3 rounded-xl border p-4 text-sm">
                    <input
                      type="radio"
                      name="memory"
                      value="allow"
                      className="mt-1 size-4 shrink-0"
                      checked={selected === "allow"}
                      disabled={mode !== "normal"}
                      onChange={() => setSelected("allow")}
                    />
                    <span>
                      <strong>Abilita memoria locale</strong>
                      <br />
                      Solo salvataggi espliciti e consensi separati.
                    </span>
                  </label>
                  <label className="onboarding-choice flex items-start gap-3 rounded-xl border p-4 text-sm">
                    <input
                      type="radio"
                      name="memory"
                      value="deny"
                      className="mt-1 size-4 shrink-0"
                      checked={selected === "deny"}
                      onChange={() => setSelected("deny")}
                    />
                    <span>
                      <strong>Continua senza memoria</strong>
                      <br />
                      Chat di sessione e chat segreta disponibili. Nessuna nuova conservazione o
                      recupero dai dati del vault.
                    </span>
                  </label>
                </fieldset>
                {warning && (
                  <p role="alert" className="text-sm">
                    {warning}
                  </p>
                )}
                <Button
                  type="submit"
                  className="w-full min-h-12 rounded-lg"
                  disabled={!accepted || !selected || (selected === "allow" && mode !== "normal")}
                >
                  Continua
                </Button>
              </form>
            )}
          </div>
          <CrisisSupport />
        </div>
      </div>
    </main>
  );
}

export function MemorySettings() {
  const { choice, memoryAllowed, choose, warning } = useOnboarding();
  const { mode } = useSafety();
  return (
    <section className="rounded-2xl border bg-card p-5 md:p-6 space-y-3">
      <h2 className="font-display text-2xl">Privacy della memoria</h2>
      <p role="status" className="text-sm font-medium">
        {memoryAllowed ? "Memoria locale abilitata" : "Memoria locale disattivata"}
      </p>
      <p className="text-sm text-muted-foreground">
        Disattivare sospende nuovi salvataggi, recupero, analisi e documenti. Le note e i consensi
        esistenti non vengono cancellati; puoi consultarli, esportarli, revocarli singolarmente o
        eliminarli. Riabilitando, i consensi esistenti tornano applicabili. La scelta vale per
        questo browser, non per un account.
      </p>
      {warning && (
        <p role="alert" className="text-sm">
          {warning}
        </p>
      )}
      {memoryAllowed || choice === "allow" ? (
        <Button type="button" variant="outline" onClick={() => choose(true, "deny")}>
          Disattiva memoria
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          disabled={mode !== "normal"}
          onClick={() => choose(true, "allow")}
        >
          Abilita memoria locale
        </Button>
      )}
    </section>
  );
}
