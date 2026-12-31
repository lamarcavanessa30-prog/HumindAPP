import { useOnboarding } from "@/domain/onboardingContext";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import {
  BookMarked,
  BookOpen,
  Home,
  Library,
  LineChart,
  Menu,
  MessageCircle,
  MoonStar,
  Network,
  Plus,
  ShieldCheck,
  User,
  Wind,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useThoughts } from "@/domain/ThoughtsProvider";
import { useSafety } from "@/domain/safetyContext";
import { mayRenderAppRoute } from "@/domain/safetyGate";
import { CrisisSupport, EmergencyFallback } from "@/components/CrisisSupport";
import { Button } from "@/components/ui/button";

const primaryNav = [
  { to: "/", label: "Oggi", icon: Home },
  { to: "/chat", label: "Conversazione", icon: MessageCircle },
  { to: "/diario", label: "Diario", icon: BookOpen },
  { to: "/insight", label: "Insight / Report", icon: LineChart },
  { to: "/profilo", label: "Profilo", icon: User },
] as const;

const secondaryNav = [
  { to: "/pause", label: "Pause", icon: Wind },
  { to: "/mappa", label: "Mappa", icon: Network },
  { to: "/framework", label: "Come funziona", icon: BookMarked },
  { to: "/knowledge", label: "Biblioteca", icon: Library },
  { to: "/dream-lab", label: "Dream Lab", icon: MoonStar },
] as const;

export function AppShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { addThought, vaultId, busy, error } = useThoughts();
  const { memoryAllowed, choice, warning } = useOnboarding();
  const { mode: safetyMode } = useSafety();
  const canRender = mayRenderAppRoute(pathname, safetyMode);
  const [captureOpen, setCaptureOpen] = useState(false);
  const captureTrigger = useRef<HTMLButtonElement>(null);
  const captureInput = useRef<HTMLTextAreaElement>(null);
  const isChat = pathname === "/chat";
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileMenuTrigger = useRef<HTMLButtonElement>(null);
  const mobileNavigationChosen = useRef(false);
  const mainContent = useRef<HTMLElement>(null);
  const isSeta = ["/", "/mappa", "/chat"].includes(pathname) && safetyMode === "normal";
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMobileOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);
  const [thought, setThought] = useState("");
  const [tag, setTag] = useState("Riflessione");
  // A draft from a different (or locked) vault must never appear in the next vault.
  useEffect(() => {
    setThought("");
    setTag("Riflessione");
    setCaptureOpen(false);
  }, [vaultId, memoryAllowed]);

  useEffect(() => {
    if (safetyMode === "support") {
      setCaptureOpen(false);
      setThought("");
    }
  }, [safetyMode]);

  const saveThought = async () => {
    const saved = await addThought({
      text: thought,
      source: tag === "Sogno" ? "dream" : "capture",
      tags: [tag],
    });
    if (!saved) return;
    setThought("");
    setTag("Riflessione");
    setCaptureOpen(false);
  };

  const navLink = ({
    to,
    label,
    icon: Icon,
    badge,
  }: {
    to: string;
    label: string;
    icon: typeof Home;
    badge?: string;
  }) => {
    const active = to === "/" ? pathname === "/" : pathname.startsWith(to);
    return (
      <Link
        key={to}
        to={to}
        onClick={() => {
          if (mobileOpen) mobileNavigationChosen.current = true;
          setMobileOpen(false);
        }}
        aria-current={active ? "page" : undefined}
        className={`app-nav-link ${active ? "app-nav-active" : ""}`}
      >
        <Icon aria-hidden="true" className="size-4" strokeWidth={1.5} />
        <span>{label}</span>
        {badge && <span className="nav-badge ml-auto text-[10px]">{badge}</span>}
      </Link>
    );
  };

  return (
    <div
      className={
        (isSeta ? "seta " : "") +
        (isChat ? "h-dvh overflow-hidden md:flex" : "min-h-screen md:flex")
      }
    >
      <a
        href="#main-content"
        className="app-skip-link"
        onClick={(event) => {
          event.preventDefault();
          mainContent.current?.focus();
        }}
      >
        Vai al contenuto principale
      </a>
      <aside className="app-sidebar hidden h-screen w-60 shrink-0 flex-col border-r border-border/60 overflow-y-auto px-4 py-6 md:sticky md:top-0 md:flex">
        <Link to="/" className="flex items-center gap-3 px-2">
          <span aria-hidden="true" className="filo-mark">
            <i />
          </span>
          <span className="wordmark">
            HuMind<span className="brand-dot">.</span>
          </span>
        </Link>
        <nav aria-label="Navigazione principale" className="mt-8 space-y-1">
          {primaryNav.map(navLink)}
        </nav>
        <div className="my-5 border-t border-border/60" />
        <p className="sidebar-section-label px-3 text-xs font-medium">Esplora</p>
        <nav aria-label="Altri spazi" className="mt-2 space-y-0.5">
          {secondaryNav.map(navLink)}
        </nav>
        <Link
          to="/profilo"
          className="sidebar-privacy mt-auto pt-6 px-3 flex items-center gap-2 text-sm"
        >
          <ShieldCheck className="size-4 shrink-0" /> Privacy e dati
        </Link>
      </aside>

      <header className="app-mobile-header fixed inset-x-0 top-0 z-50 flex items-center justify-between border-b border-border/60 px-5 h-16 md:hidden">
        <Link to="/" className="wordmark">
          HuMind<span className="brand-dot">.</span>
        </Link>
        <Button
          ref={mobileMenuTrigger}
          variant="ghost"
          size="icon"
          aria-label={mobileOpen ? "Chiudi navigazione" : "Apri navigazione"}
          aria-expanded={mobileOpen}
          aria-controls={mobileOpen ? "mobile-navigation" : undefined}
          aria-haspopup="dialog"
          onClick={() => {
            mobileNavigationChosen.current = false;
            setMobileOpen(true);
          }}
        >
          {mobileOpen ? <X /> : <Menu />}
        </Button>
      </header>

      <Dialog open={mobileOpen} onOpenChange={setMobileOpen}>
        <DialogContent
          id="mobile-navigation"
          className={`mobile-navigation-dialog z-[60] h-dvh w-full max-w-none overflow-y-auto rounded-none px-5 pb-10 pt-10 ${isSeta ? "seta" : ""}`}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            if (mobileNavigationChosen.current || window.matchMedia("(min-width: 768px)").matches)
              mainContent.current?.focus();
            else mobileMenuTrigger.current?.focus();
            mobileNavigationChosen.current = false;
          }}
        >
          <DialogTitle>Esplora HuMind</DialogTitle>
          <DialogDescription className="sr-only">
            Scegli uno spazio. Premi Esc per tornare alla schermata precedente.
          </DialogDescription>
          <nav aria-label="Navigazione principale" className="space-y-2">
            {primaryNav.map(navLink)}
          </nav>
          <nav aria-label="Altri spazi" className="space-y-1 border-t border-border pt-4">
            {secondaryNav.map(navLink)}
          </nav>
          <EmergencyFallback />
        </DialogContent>
      </Dialog>

      <main
        id="main-content"
        ref={mainContent}
        tabIndex={-1}
        className={
          isChat
            ? "flex h-full min-h-0 min-w-0 flex-1 flex-col pt-16 md:pt-0"
            : "min-w-0 flex-1 pt-16 md:pt-0"
        }
      >
        <div className="app-utility-bar">
          <div className="app-preview-status shrink-0 px-5 py-2 text-xs text-muted-foreground">
            Anteprima · usa solo dati fittizi.{" "}
            {!memoryAllowed ? (
              <Link to="/profilo" className="underline">
                Memoria disattivata · impostazioni
              </Link>
            ) : vaultId ? (
              "Archivio locale aperto."
            ) : (
              <Link to="/profilo" className="underline">
                Archivio chiuso
              </Link>
            )}
            {warning && <p role="alert">{warning}</p>}
            {error && (
              <p role="alert" className="mt-1 text-destructive">
                {error}
              </p>
            )}
          </div>
          <CrisisSupport />
        </div>
        {memoryAllowed && safetyMode === "normal" && pathname !== "/" && pathname !== "/chat" && (
          <div className={pathname === "/mappa" ? "px-4 pt-3 md:p-0" : ""}>
            <Button
              ref={captureTrigger}
              onClick={() => setCaptureOpen(true)}
              className={
                "h-12 rounded-full px-5 shadow-float " +
                (pathname === "/mappa"
                  ? "md:fixed md:bottom-8 md:right-8 md:z-30"
                  : "fixed bottom-24 right-5 z-30 md:bottom-8 md:right-8")
              }
            >
              <Plus className="size-4" /> Cattura un pensiero
            </Button>
          </div>
        )}
        {canRender ? (
          <Outlet key={`${vaultId ?? "locked"}:${choice}:${memoryAllowed}`} />
        ) : (
          <section className="px-6 py-10 max-w-3xl space-y-4" aria-label="Spazio di supporto">
            <h1 className="font-display text-3xl">
              {secondaryNav.find((item) => item.to === pathname)?.label ??
                primaryNav.find((item) => item.to === pathname)?.label ??
                "HuMind"}
            </h1>
            <p role="status">
              {safetyMode === "checking"
                ? "Verifica delle impostazioni di supporto…"
                : "Per questa sessione le attività riflessive e le analisi sono sospese. Puoi accedere alle risorse di aiuto, alla conversazione di supporto e alle tue note esistenti."}
            </p>
            <div className="flex flex-wrap gap-4 text-sm">
              <Link to="/chat" className="underline">
                Conversazione
              </Link>
              <Link to="/diario" className="underline">
                Diario
              </Link>
              <Link to="/profilo" className="underline">
                Profilo e dati
              </Link>
            </div>
          </section>
        )}
      </main>

      {!isChat && !mobileOpen && (
        <nav className="mobile-bottom-nav md:hidden" aria-label="Navigazione rapida">
          {[primaryNav[0], primaryNav[2], secondaryNav[1], primaryNav[4]].map(
            ({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                aria-current={pathname === to ? "page" : undefined}
                className="mobile-bottom-link"
              >
                <Icon aria-hidden="true" className="size-5" strokeWidth={1.7} />
                <span>{label}</span>
              </Link>
            ),
          )}
        </nav>
      )}

      <Dialog
        open={captureOpen && memoryAllowed && safetyMode === "normal"}
        onOpenChange={setCaptureOpen}
      >
        <DialogContent
          className="z-[60] w-[calc(100%_-_2rem)] max-w-xl max-h-[90dvh] overflow-y-auto rounded-xl bg-card p-6 shadow-float md:p-8"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            captureInput.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            captureTrigger.current?.focus();
          }}
        >
          <DialogTitle className="editorial-kicker">Cattura un pensiero</DialogTitle>
          <DialogDescription>Conserva una nota solo quando scegli di salvarla.</DialogDescription>
          {!vaultId && (
            <p className="text-sm mt-2">
              Per salvare,{" "}
              <Link to="/profilo" onClick={() => setCaptureOpen(false)} className="underline">
                apri il vault nel profilo
              </Link>
              .
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <textarea
            ref={captureInput}
            aria-label="Cosa ti attraversa la mente in questo momento?"
            value={thought}
            onChange={(event) => setThought(event.target.value)}
            placeholder="Cosa ti attraversa la mente in questo momento?"
            rows={5}
            className="mt-6 w-full resize-none bg-transparent font-display text-2xl leading-relaxed outline-none placeholder:text-muted-foreground/60"
          />
          <div className="mt-5 flex flex-wrap gap-2">
            {["Riflessione", "Lettura", "Idea", "Sogno", "Emozione"].map((item) => (
              <Button
                key={item}
                size="sm"
                variant={tag === item ? "default" : "outline"}
                aria-pressed={tag === item}
                onClick={() => setTag(item)}
              >
                {item}
              </Button>
            ))}
          </div>
          <div className="mt-7 flex justify-end gap-2 border-t border-border pt-5">
            <Button variant="ghost" onClick={() => setCaptureOpen(false)}>
              Annulla
            </Button>
            <Button
              onClick={saveThought}
              disabled={
                !memoryAllowed || safetyMode !== "normal" || !thought.trim() || !vaultId || busy
              }
            >
              Conserva
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
