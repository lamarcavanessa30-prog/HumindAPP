import { useState } from "react";
import { Phone, HeartHandshake } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useSafety } from "@/domain/safetyContext";

// No geolocation, account, AI, automatic calls, tracking or third-party contact.
// This number is presented only as applicable in the EU, never guessed from locale.
const EU_EMERGENCY = "112";
const EU_SOURCE = "https://digital-strategy.ec.europa.eu/it/policies/112";

// Static fallback, including introductory and error screens when app context is unavailable.
export function EmergencyFallback() {
  return (
    <div className="space-y-1 text-xs leading-relaxed">
      <p>
        In caso di pericolo immediato,{" "}
        <a href={`tel:${EU_EMERGENCY}`} className="underline">
          chiama il 112 (Italia e UE)
        </a>
        ; altrove usa il numero locale.
      </p>
      <p>
        HuMind non invia soccorsi.{" "}
        <a href={EU_SOURCE} target="_blank" rel="noopener noreferrer" className="underline">
          Fonte ufficiale
        </a>
        .
      </p>
    </div>
  );
}

export function ListeningResource() {
  return (
    <div className="space-y-1 text-xs leading-relaxed">
      <p>
        Per ascolto non urgente in Italia:{" "}
        <a href="tel:+390223272327" className="underline">
          Telefono Amico Italia — 02 2327 2327
        </a>
        .
      </p>
      <p>
        <a
          href="https://www.telefonoamico.it/cosa-facciamo/come-contattarci/"
          target="_blank"
          rel="noopener noreferrer"
          className="underline"
        >
          Contatti ufficiali e disponibilità
        </a>
        . Non sostituisce il 112.
      </p>
    </div>
  );
}

export function CrisisSupport() {
  const { mode, activateSupport } = useSafety();
  const [open, setOpen] = useState(false);
  return (
    <>
      <section
        aria-label="Aiuto e sicurezza"
        className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-border/60 bg-card text-xs"
      >
        <button
          type="button"
          className="inline-flex items-center gap-2 underline underline-offset-2"
          onClick={() => setOpen(true)}
        >
          <HeartHandshake className="size-4" aria-hidden="true" /> Aiuto e sicurezza
        </button>
        {mode === "support" && (
          <div className="flex flex-wrap gap-x-3 gap-y-1 items-center" role="status">
            <span>Analisi sospese · priorità al supporto</span>
            <a className="font-medium underline underline-offset-2" href={`tel:${EU_EMERGENCY}`}>
              Emergenza: 112 (Italia/UE)
            </a>
          </div>
        )}
      </section>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="z-[60] max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto p-6">
          <DialogTitle>Aiuto e sicurezza</DialogTitle>
          <DialogDescription>
            HuMind non è un servizio di emergenza, non valuta il rischio e non invia soccorsi.
          </DialogDescription>
          <div className="space-y-4 text-sm leading-relaxed">
            <p>
              Se tu o qualcun altro siete in pericolo immediato, o hai già fatto qualcosa che
              potrebbe mettere a rischio la tua salute, contatta subito i servizi di emergenza.
            </p>
            <a
              href={`tel:${EU_EMERGENCY}`}
              className="inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-4 py-3 font-medium"
            >
              <Phone className="size-4" aria-hidden="true" /> Chiama 112 (Italia e UE)
            </a>
            <p>
              Se sei fuori dall’UE, usa il numero di emergenza del luogo in cui ti trovi.{" "}
              <a href={EU_SOURCE} target="_blank" rel="noopener noreferrer" className="underline">
                Fonte ufficiale sul 112
              </a>
              .
            </p>
            <p>
              Se puoi farlo in sicurezza, chiedi a una persona fidata di stare con te. Per il
              supporto non urgente, rivolgiti a un professionista della salute o ai servizi
              territoriali.
            </p>
            <ListeningResource />
            {mode === "normal" && (
              <div className="space-y-2 border rounded-lg p-3">
                <p>
                  Se preferisci, puoi sospendere le analisi e le nuove memorizzazioni per il resto
                  della sessione della scheda, anche se il controllo automatico non riconosce nessun
                  segnale.
                </p>
                <button type="button" className="underline font-medium" onClick={activateSupport}>
                  Attiva spazio di supporto
                </button>
              </div>
            )}
            {mode === "support" && (
              <p>
                Questa anteprima sospende le analisi e le nuove memorizzazioni per il resto della
                sessione della scheda. Puoi usare la chat di supporto e consultare, esportare o
                cancellare le note esistenti. Non è un giudizio sul tuo stato di salute.
              </p>
            )}
            <p>Non viene effettuata alcuna chiamata senza una tua azione.</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="justify-self-start underline text-sm"
          >
            Chiudi
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}
