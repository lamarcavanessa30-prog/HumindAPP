import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  LineChart as LineChartIcon,
  Activity,
  Layers,
  Compass,
  TrendingUp,
  FileText,
  Download,
  Share2,
  Info,
  Heart,
  Shield,
  Brain,
  Sparkles,
  Users,
  Target,
  Wind,
  Flame,
  Sprout,
  CheckCircle2,
  ArrowRight,
  Calendar,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  XAxis,
  YAxis,
  Tooltip,
  type TooltipProps,
  CartesianGrid,
} from "recharts";
import { ReasoningTrace, type ReasoningTraceData } from "@/components/ReasoningTrace";
import { createInsightPreview, type InsightPreviewResult } from "@/domain/insightPreview";
import { useThoughts } from "@/domain/ThoughtsProvider";

// ——— Reasoning traces (demo) ———
const TRACE_EMOTIONAL: ReasoningTraceData = {
  observation: "Tendenza generale verso una calma più stabile nella settimana.",
  sources: [
    {
      type: "chat",
      label: "12 conversazioni con riferimenti a stati emotivi",
      date: "ultimi 7 gg",
    },
    {
      type: "journal",
      label: "8 pensieri con descrittori emotivi espliciti",
      date: "ultima settimana",
    },
    { type: "pattern", label: "Pattern: tensione serale ricorrente", date: "ricorrente" },
    { type: "milestone", label: "Routine serale stabile per 21 giorni", date: "maggio" },
  ],
  evidence: {
    count: 20,
    distribution: "Distribuita su 7 giorni consecutivi",
    continuity: "Continua nelle ultime 3 settimane",
    recurrence: "Ricorrente, soprattutto nelle ore serali",
  },
  frameworks: ["Regolazione Emotiva", "DBT", "Mindfulness"],
  confidence: "high",
  limits:
    "Questa osservazione si basa su materiale condiviso spontaneamente dall'utente e potrebbe non rappresentare l'intera esperienza della persona.",
};

const TRACE_THEMES: ReasoningTraceData = {
  observation: "I confini personali sono il tema più presente nel materiale recente.",
  sources: [
    { type: "theme", label: "Tema attivo: Confini personali", date: "attivo" },
    {
      type: "chat",
      label: "5 conversazioni in cui hai descritto un 'sì' faticoso",
      date: "ultimi 14 gg",
    },
    { type: "journal", label: "Voce di diario · «Il limite»", date: "7 giu" },
  ],
  evidence: {
    count: 24,
    distribution: "Concentrata nelle ultime 4 settimane",
    continuity: "Tema presente in modo discontinuo da 3 mesi",
    recurrence: "Ricorrente in contesti lavorativi e familiari",
  },
  frameworks: ["CBT", "Attaccamento", "ACT"],
  confidence: "very-high",
  limits:
    "La frequenza non implica importanza: Hu-Mind sta proponendo questa lettura come ipotesi, da confermare nel dialogo.",
};

export const Route = createFileRoute("/_app/insight")({
  component: InsightPage,
});

type TabId = "overview" | "patterns" | "awareness" | "growth" | "reports";

const TABS: { id: TabId; label: string; icon: typeof LineChartIcon; hint: string }[] = [
  { id: "overview", label: "Panoramica", icon: Activity, hint: "Tendenze emotive nel tempo" },
  { id: "patterns", label: "Pattern", icon: Layers, hint: "Schemi ricorrenti" },
  { id: "awareness", label: "Mappa di sé", icon: Compass, hint: "Aree di consapevolezza" },
  { id: "growth", label: "Percorso", icon: TrendingUp, hint: "La tua evoluzione" },
  { id: "reports", label: "Report", icon: FileText, hint: "Sintesi da scaricare" },
];

// ——— Demo data: illustrative only, not computed from stored thoughts yet. ———
const emotionalTrend = [
  { d: "Lun", calma: 62, energia: 48, tensione: 30 },
  { d: "Mar", calma: 58, energia: 55, tensione: 36 },
  { d: "Mer", calma: 70, energia: 52, tensione: 22 },
  { d: "Gio", calma: 65, energia: 60, tensione: 28 },
  { d: "Ven", calma: 72, energia: 64, tensione: 24 },
  { d: "Sab", calma: 80, energia: 58, tensione: 18 },
  { d: "Dom", calma: 76, energia: 50, tensione: 20 },
];

const moodFluctuation = [
  { d: "S1", umore: 58 },
  { d: "S2", umore: 62 },
  { d: "S3", umore: 54 },
  { d: "S4", umore: 70 },
  { d: "S5", umore: 66 },
  { d: "S6", umore: 74 },
  { d: "S7", umore: 71 },
  { d: "S8", umore: 78 },
];

const topThemes = [
  { name: "Confini personali", value: 24 },
  { name: "Lavoro & senso", value: 19 },
  { name: "Relazioni vicine", value: 17 },
  { name: "Solitudine", value: 12 },
  { name: "Sonno & energia", value: 9 },
];

const strengths = [
  { label: "Auto-riflessione", value: 84 },
  { label: "Curiosità", value: 78 },
  { label: "Cura per gli altri", value: 73 },
  { label: "Costanza", value: 66 },
];

const difficulties = [
  { label: "Tolleranza all'incertezza", value: 42 },
  { label: "Riposo senza colpa", value: 48 },
  { label: "Chiedere aiuto", value: 38 },
];

const awarenessAreas = [
  {
    key: "Regolazione emotiva",
    value: 68,
    icon: Wind,
    desc: "Riesci spesso a riconoscere un'emozione prima di reagire. Le serate restano un momento più delicato.",
  },
  {
    key: "Autostima",
    value: 61,
    icon: Heart,
    desc: "Tendi a riconoscere i tuoi limiti con chiarezza; il riconoscimento dei meriti è più discontinuo.",
  },
  {
    key: "Impulsività",
    value: 35,
    icon: Flame,
    desc: "Bassa impulsività generale. Piccoli picchi quando il sonno scende sotto le 6 ore.",
  },
  {
    key: "Funzionamento esecutivo",
    value: 72,
    icon: Target,
    desc: "Pianifichi bene le settimane. Le micro-decisioni quotidiane consumano più energia del previsto.",
  },
  {
    key: "Attenzione e focus",
    value: 64,
    icon: Brain,
    desc: "Le finestre di concentrazione profonda durano in media 38 minuti, con cali dopo riunioni.",
  },
  {
    key: "Interazione sociale",
    value: 58,
    icon: Users,
    desc: "Energia stabile in 1-a-1, più dispersa nei gruppi numerosi.",
  },
  {
    key: "Motivazione",
    value: 70,
    icon: Sparkles,
    desc: "La motivazione si rinnova quando colleghi un'azione a un valore personale chiaro.",
  },
  {
    key: "Resilienza",
    value: 66,
    icon: Shield,
    desc: "Recupero medio 2-3 giorni dopo un evento stressante; più rapido con attività fisica leggera.",
  },
];

const radarData = awarenessAreas.map((a) => ({ area: a.key.split(" ")[0], v: a.value }));

const triggers = [
  { tag: "Carico mentale", note: "Aumenta nei giorni con più di 4 riunioni consecutive." },
  { tag: "Conflitto evitato", note: "Si ripresenta dopo conversazioni rimandate da oltre 48 ore." },
  {
    tag: "Sonno irregolare",
    note: "Notti sotto 6h correlate a maggiore irritabilità il giorno dopo.",
  },
];

const distortions = [
  {
    name: "Pensiero tutto-o-nulla",
    freq: "frequente",
    hint: "Spesso emerge quando giudichi una giornata 'fallita' per un singolo episodio.",
  },
  {
    name: "Catastrofizzazione",
    freq: "occasionale",
    hint: "Visibile in contesti di incertezza professionale.",
  },
  {
    name: "Personalizzazione",
    freq: "moderata",
    hint: "Tendi ad attribuirti la responsabilità dell'umore altrui.",
  },
];

const behaviors = [
  {
    name: "Procrastinazione strategica",
    desc: "Rimandi compiti emotivamente carichi al pomeriggio.",
  },
  {
    name: "Rituale serale",
    desc: "Lettura prima di dormire associata a umore più alto il mattino.",
  },
  {
    name: "Iper-pianificazione",
    desc: "Picco di liste nei lunedì che precedono settimane intense.",
  },
];

const relationships = [
  { name: "Cerchio vicino", desc: "Comunicazione diretta e rigenerante con 3 persone ricorrenti." },
  {
    name: "Contesto lavorativo",
    desc: "Tendi a posticipare richieste personali per non disturbare.",
  },
  { name: "Famiglia di origine", desc: "Emergono temi di confine non ancora del tutto definiti." },
];

const stressors = [
  "Riunioni back-to-back",
  "Notifiche serali",
  "Decisioni urgenti",
  "Mancanza di pause",
];
const protectors = [
  "Camminate al mattino",
  "Lettura analogica",
  "Conversazioni con A.",
  "Scrittura libera",
];

const milestones = [
  {
    date: "Marzo",
    text: "Hai iniziato a nominare le emozioni invece di descriverle in modo generico.",
  },
  { date: "Aprile", text: "Prima settimana con confini espressi chiaramente sul lavoro." },
  { date: "Maggio", text: "Routine serale stabile per 21 giorni consecutivi." },
  {
    date: "Giugno",
    text: "Hai distinto stanchezza fisica da stanchezza emotiva con più precisione.",
  },
];

const skills = [
  { name: "Riconoscere un'emozione mentre accade", level: 78 },
  { name: "Mettere in pausa una reazione automatica", level: 64 },
  { name: "Chiedere uno spazio personale", level: 55 },
  { name: "Rileggere una giornata con gentilezza", level: 71 },
];

const nextSteps = [
  "Sperimenta una micro-pausa di 3 minuti dopo ogni riunione, per una settimana.",
  "Annota una situazione in cui hai chiesto aiuto: cosa l'ha resa possibile?",
  "Prova a riformulare un pensiero 'tutto-o-nulla' in una frase più sfumata.",
];

// ——— Small UI helpers ———
function SectionHeader({ eyebrow, title, sub }: { eyebrow?: string; title: string; sub?: string }) {
  return (
    <div className="mb-5">
      {eyebrow && (
        <div className="text-[11px] uppercase tracking-widest text-muted-foreground mb-1.5">
          {eyebrow}
        </div>
      )}
      <h2 className="font-display text-2xl md:text-3xl text-foreground">{title}</h2>
      {sub && <p className="text-sm text-muted-foreground mt-2 max-w-2xl leading-relaxed">{sub}</p>}
    </div>
  );
}

function Progress({
  value,
  tone = "sage",
}: {
  value: number;
  tone?: "sage" | "dust" | "anthracite";
}) {
  const bg =
    tone === "dust"
      ? "from-dust to-sage"
      : tone === "anthracite"
        ? "from-anthracite to-sage-deep"
        : "from-sage to-sage-deep";
  return (
    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
      <div
        className={`h-full rounded-full bg-gradient-to-r ${bg} transition-all`}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl bg-card border border-border/60 shadow-soft ${className}`}>
      {children}
    </div>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-muted-foreground px-2.5 py-1 rounded-full bg-muted/70 border border-border/60">
      {children}
    </span>
  );
}

function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`flex gap-3 rounded-2xl border border-border/60 bg-secondary/40 ${compact ? "p-3" : "p-4 md:p-5"}`}
    >
      <Info className="size-4 text-primary shrink-0 mt-0.5" />
      <p
        className={`${compact ? "text-xs" : "text-xs md:text-sm"} text-foreground/75 leading-relaxed`}
      >
        Hu-Mind offre spunti di auto-riflessione.{" "}
        <span className="text-foreground">
          Non formula giudizi sulla persona, punteggi psicologici o consigli medici.
        </span>
      </p>
    </div>
  );
}

// ——— Chart palette (hex equivalents close to tokens) ———
const C = {
  sage: "#5f8a73",
  sageDeep: "#3f6b56",
  dust: "#a9bcd1",
  anthracite: "#3a3d4a",
  cream: "#f3ecdc",
};

function ChartTooltip({
  active,
  payload,
  label,
}: TooltipProps<number | string | Array<number | string>, number | string>) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border/60 bg-card/95 backdrop-blur px-3 py-2 shadow-soft text-xs">
      <div className="text-muted-foreground mb-1">{label}</div>
      {payload.map((p, index) => (
        <div key={p.dataKey ?? p.name ?? index} className="flex items-center gap-2">
          <span className="size-2 rounded-full" style={{ background: p.color }} />
          <span className="capitalize">{p.dataKey}</span>
          <span className="ml-auto font-medium">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

function formatInsightPreviewDate(date: string | null) {
  if (!date) return "nessun pensiero ancora";

  return new Intl.DateTimeFormat("it-IT", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

function InsightPreviewCard({ preview }: { preview: InsightPreviewResult }) {
  return (
    <Card className="mb-8 p-5 md:p-6">
      <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
            anteprima dai tuoi pensieri
          </div>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-foreground/80">
            {preview.message}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 text-sm md:min-w-80">
          <div className="rounded-xl border border-border/60 bg-secondary/40 p-3">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
              pensieri
            </div>
            <div className="mt-1 font-display text-2xl text-primary">{preview.totalThoughts}</div>
          </div>
          <div className="rounded-xl border border-border/60 bg-secondary/40 p-3">
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
              ultimo
            </div>
            <div className="mt-1 text-xs leading-snug text-foreground/80">
              {formatInsightPreviewDate(preview.latestThoughtDate)}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

// ——— Page ———
function InsightPage() {
  const [tab, setTab] = useState<TabId>("overview");
  const { thoughts } = useThoughts();
  const insightPreview = createInsightPreview(thoughts);

  return (
    <div className="p-6 md:p-12 max-w-7xl mx-auto pb-32">
      {/* Header */}
      <header className="mb-8">
        <div className="flex items-center gap-2 text-[11px] uppercase tracking-widest text-muted-foreground mb-2">
          <LineChartIcon className="size-3.5 text-primary" /> insight & report
        </div>
        <h1 className="font-display text-3xl md:text-5xl leading-[1.05]">
          Le connessioni che stiamo notando.
        </h1>
        <p className="text-sm md:text-base text-muted-foreground mt-3 max-w-2xl leading-relaxed">
          Demo di sintesi narrativa. In futuro userà conversazioni e pensieri reali; per ora i
          grafici sono contenuti illustrativi.
        </p>
      </header>

      <InsightPreviewCard preview={insightPreview} />

      {/* Tabs */}
      <div className="mb-8 -mx-2 px-2 overflow-x-auto">
        <div
          role="tablist"
          className="inline-flex min-w-full md:min-w-0 gap-1 p-1 rounded-2xl bg-muted/60 border border-border/60"
        >
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`group relative flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm transition-all whitespace-nowrap ${
                  active
                    ? "bg-card text-foreground shadow-soft"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="size-4" />
                <span className="font-medium">{t.label}</span>
                <span className="hidden lg:inline text-[11px] text-muted-foreground/70 ml-1">
                  · {t.hint}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {tab === "overview" && <OverviewTab />}
      {tab === "patterns" && <PatternsTab />}
      {tab === "awareness" && <AwarenessTab />}
      {tab === "growth" && <GrowthTab />}
      {tab === "reports" && <ReportsTab />}

      <div className="mt-12">
        <Disclaimer />
      </div>
    </div>
  );
}

// ——— OVERVIEW ———
function OverviewTab() {
  return (
    <div className="space-y-10">
      <section>
        <SectionHeader
          eyebrow="tendenze emotive"
          title="Come si sono mosse le tue emozioni questa settimana"
          sub="Demo visiva di come potrebbero apparire tendenze qualitative. Non rappresenta dati reali."
        />
        <Card className="p-5 md:p-6">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={emotionalTrend}
                margin={{ left: -10, right: 10, top: 10, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={C.sage} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={C.sage} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={C.dust} stopOpacity={0.4} />
                    <stop offset="100%" stopColor={C.dust} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="g3" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={C.anthracite} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={C.anthracite} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 6" stroke="rgba(0,0,0,0.06)" vertical={false} />
                <XAxis
                  dataKey="d"
                  tick={{ fontSize: 12, fill: "#6b6f7d" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "#6b6f7d" }}
                  axisLine={false}
                  tickLine={false}
                  width={28}
                />
                <Tooltip content={<ChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="calma"
                  stroke={C.sageDeep}
                  fill="url(#g1)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="energia"
                  stroke={C.dust}
                  fill="url(#g2)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="tensione"
                  stroke={C.anthracite}
                  fill="url(#g3)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-4 mt-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-2">
              <span className="size-2 rounded-full" style={{ background: C.sageDeep }} /> Calma demo
            </span>
            <span className="flex items-center gap-2">
              <span className="size-2 rounded-full" style={{ background: C.dust }} /> Energia demo
            </span>
            <span className="flex items-center gap-2">
              <span className="size-2 rounded-full" style={{ background: C.anthracite }} /> Tensione
              demo
            </span>
          </div>
          <ReasoningTrace data={TRACE_EMOTIONAL} />
        </Card>
      </section>

      <section className="grid md:grid-cols-2 gap-6">
        <Card className="p-5 md:p-6">
          <SectionHeader eyebrow="demo andamento" title="Esempio di andamento narrativo" />
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={moodFluctuation}
                margin={{ left: -10, right: 10, top: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 6" stroke="rgba(0,0,0,0.06)" vertical={false} />
                <XAxis
                  dataKey="d"
                  tick={{ fontSize: 12, fill: "#6b6f7d" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: "#6b6f7d" }}
                  axisLine={false}
                  tickLine={false}
                  width={28}
                  domain={[40, 90]}
                />
                <Tooltip content={<ChartTooltip />} />
                <Line
                  type="monotone"
                  dataKey="umore"
                  stroke={C.sageDeep}
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: C.sageDeep }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
            Esempio dimostrativo: questa linea non è ancora calcolata dai tuoi pensieri reali.
          </p>
        </Card>

        <Card className="p-5 md:p-6">
          <SectionHeader eyebrow="temi demo" title="Esempio di temi ricorrenti" />
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={topThemes}
                layout="vertical"
                margin={{ left: 10, right: 16, top: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 6" stroke="rgba(0,0,0,0.06)" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fontSize: 12, fill: "#3a3d4a" }}
                  axisLine={false}
                  tickLine={false}
                  width={130}
                />
                <Tooltip content={<ChartTooltip />} />
                <Bar dataKey="value" fill={C.sage} radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ReasoningTrace data={TRACE_THEMES} />
        </Card>
      </section>

      <section className="grid md:grid-cols-2 gap-6">
        <Card className="p-5 md:p-6">
          <SectionHeader eyebrow="punti di forza" title="Risorse personali che emergono" />
          <ul className="space-y-4">
            {strengths.map((s) => (
              <li key={s.label}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="text-foreground">{s.label}</span>
                  <span className="text-muted-foreground text-xs">demo</span>
                </div>
                <Progress value={s.value} />
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5 md:p-6">
          <SectionHeader eyebrow="aree di fatica" title="Dove serve più cura" />
          <ul className="space-y-4">
            {difficulties.map((s) => (
              <li key={s.label}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="text-foreground">{s.label}</span>
                  <span className="text-muted-foreground text-xs">demo</span>
                </div>
                <Progress value={s.value} tone="dust" />
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground mt-5 italic leading-relaxed">
            Non sono giudizi: sono indizi gentili di dove rallentare e ascoltarti meglio.
          </p>
        </Card>
      </section>

      <section className="grid md:grid-cols-2 gap-6">
        {[
          {
            label: "Sintesi demo settimanale",
            date: "periodo demo",
            body: "Esempio di sintesi narrativa: qui comparirà una lettura basata sui pensieri reali salvati.",
          },
          {
            label: "Sintesi demo mensile",
            date: "periodo demo",
            body: "Esempio di riepilogo esteso: in futuro distinguerà temi, domande vive e continuità nel tempo.",
          },
        ].map((s) => (
          <Card key={s.label} className="p-5 md:p-6">
            <div className="flex items-center justify-between mb-2">
              <Pill>
                <Calendar className="size-3" /> {s.label}
              </Pill>
              <span className="text-xs text-muted-foreground">{s.date}</span>
            </div>
            <p className="font-display text-lg leading-snug mt-2">{s.body}</p>
          </Card>
        ))}
      </section>
    </div>
  );
}

// ——— PATTERNS ———
function PatternsTab() {
  return (
    <div className="space-y-10">
      <SectionHeader
        eyebrow="pattern"
        title="Esempi di schemi che potrebbero emergere"
        sub="Dati demo. In futuro saranno ipotesi di lettura costruite sulle tue parole e sempre modificabili."
      />

      <section className="grid md:grid-cols-2 gap-6">
        <Card className="p-5 md:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Flame className="size-4 text-primary" />
            <h3 className="font-display text-xl">Trigger emotivi ricorrenti</h3>
          </div>
          <ul className="space-y-4">
            {triggers.map((t) => (
              <li key={t.tag} className="rounded-xl bg-muted/50 border border-border/60 p-4">
                <div className="text-sm font-medium text-foreground">{t.tag}</div>
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{t.note}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5 md:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Brain className="size-4 text-primary" />
            <h3 className="font-display text-xl">Ricorrenze di pensiero demo</h3>
          </div>
          <ul className="space-y-4">
            {distortions.map((d) => (
              <li key={d.name} className="rounded-xl bg-muted/50 border border-border/60 p-4">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium">{d.name}</div>
                  <Pill>{d.freq}</Pill>
                </div>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{d.hint}</p>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-muted-foreground mt-4 italic">
            Concetti educativi mostrati come esempio, non letture della persona.
          </p>
        </Card>
      </section>

      <section className="grid md:grid-cols-2 gap-6">
        <Card className="p-5 md:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="size-4 text-primary" />
            <h3 className="font-display text-xl">Pattern comportamentali</h3>
          </div>
          <ul className="space-y-4">
            {behaviors.map((b) => (
              <li key={b.name} className="border-l-2 border-primary/40 pl-4">
                <div className="text-sm font-medium">{b.name}</div>
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{b.desc}</p>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5 md:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Users className="size-4 text-primary" />
            <h3 className="font-display text-xl">Dinamiche relazionali</h3>
          </div>
          <ul className="space-y-4">
            {relationships.map((r) => (
              <li key={r.name} className="border-l-2 border-dust pl-4">
                <div className="text-sm font-medium">{r.name}</div>
                <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{r.desc}</p>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section className="grid md:grid-cols-2 gap-6">
        <Card className="p-5 md:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Wind className="size-4 text-destructive" />
            <h3 className="font-display text-xl">Fattori di stress</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {stressors.map((s) => (
              <span
                key={s}
                className="text-sm px-3 py-1.5 rounded-full bg-destructive/10 text-foreground/80 border border-destructive/20"
              >
                {s}
              </span>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-4 leading-relaxed">
            Si ripresentano nelle settimane con meno spazi non strutturati.
          </p>
        </Card>
        <Card className="p-5 md:p-6">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="size-4 text-primary" />
            <h3 className="font-display text-xl">Fattori protettivi</h3>
          </div>
          <div className="flex flex-wrap gap-2">
            {protectors.map((s) => (
              <span
                key={s}
                className="text-sm px-3 py-1.5 rounded-full bg-primary/10 text-foreground/80 border border-primary/20"
              >
                {s}
              </span>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-4 leading-relaxed">
            Tendono a stabilizzare l'umore quando sono presenti almeno tre volte a settimana.
          </p>
        </Card>
      </section>
    </div>
  );
}

// ——— AWARENESS ———
function AwarenessTab() {
  return (
    <div className="space-y-10">
      <SectionHeader
        eyebrow="mappa di sé"
        title="Aree di consapevolezza"
        sub="Demo di visualizzazione qualitativa. I valori sono segnaposto e non misurano la persona."
      />

      <Card className="p-5 md:p-6">
        <div className="grid md:grid-cols-5 gap-6 items-center">
          <div className="md:col-span-2 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="80%">
                <PolarGrid stroke="rgba(0,0,0,0.08)" />
                <PolarAngleAxis dataKey="area" tick={{ fontSize: 11, fill: "#3a3d4a" }} />
                <PolarRadiusAxis tick={false} axisLine={false} domain={[0, 100]} />
                <Radar dataKey="v" stroke={C.sageDeep} fill={C.sage} fillOpacity={0.35} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <p className="md:col-span-3 text-sm text-muted-foreground leading-relaxed">
            La forma di questa mappa cambia con il tempo. Non c'è una "figura ideale": le linee
            morbide raccontano semplicemente come ti stai muovendo in questo periodo.
          </p>
        </div>
      </Card>

      <section className="grid md:grid-cols-2 gap-4">
        {awarenessAreas.map((a) => {
          const Icon = a.icon;
          return (
            <Card key={a.key} className="p-5">
              <div className="flex items-start gap-4">
                <div className="size-10 rounded-xl bg-secondary grid place-items-center shrink-0">
                  <Icon className="size-4 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <div className="font-medium truncate">{a.key}</div>
                    <span className="text-xs text-muted-foreground shrink-0">demo</span>
                  </div>
                  <Progress value={a.value} />
                  <p className="text-sm text-muted-foreground mt-3 leading-relaxed">{a.desc}</p>
                </div>
              </div>
            </Card>
          );
        })}
      </section>
    </div>
  );
}

// ——— GROWTH ———
function GrowthTab() {
  return (
    <div className="space-y-10">
      <SectionHeader
        eyebrow="percorso"
        title="Come ti stai muovendo nel tempo"
        sub="Piccoli movimenti che, messi vicini, raccontano una direzione. Non un traguardo: una continuità."
      />

      <section>
        <h3 className="font-display text-xl mb-4">Tappe significative</h3>
        <div className="relative pl-6 space-y-5 before:absolute before:left-2 before:top-1 before:bottom-1 before:w-px before:bg-border">
          {milestones.map((m) => (
            <div key={m.date} className="relative">
              <span className="absolute -left-[18px] top-1.5 size-3 rounded-full bg-primary ring-4 ring-background" />
              <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
                {m.date}
              </div>
              <p className="font-display text-lg leading-snug mt-1">{m.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid md:grid-cols-2 gap-6">
        <Card className="p-5 md:p-6">
          <h3 className="font-display text-xl mb-1 flex items-center gap-2">
            <Sprout className="size-4 text-primary" /> Cambiamenti positivi
          </h3>
          <p className="text-sm text-muted-foreground mb-5">
            Movimenti gentili registrati negli ultimi 90 giorni.
          </p>
          <ul className="space-y-3">
            {[
              "Pause più frequenti durante la giornata",
              "Linguaggio meno autocritico nelle riflessioni",
              "Maggiore coerenza tra valori e scelte settimanali",
            ].map((t) => (
              <li key={t} className="flex items-start gap-3 text-sm">
                <CheckCircle2 className="size-4 text-primary mt-0.5 shrink-0" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5 md:p-6">
          <h3 className="font-display text-xl mb-5">Abilità che stai sviluppando</h3>
          <ul className="space-y-4">
            {skills.map((s) => (
              <li key={s.name}>
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span>{s.name}</span>
                  <span className="text-xs text-muted-foreground">demo</span>
                </div>
                <Progress value={s.level} />
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <section>
        <h3 className="font-display text-xl mb-4">Prossimi passi suggeriti</h3>
        <div className="grid md:grid-cols-3 gap-4">
          {nextSteps.map((n, i) => (
            <Card key={i} className="p-5">
              <div className="text-[11px] uppercase tracking-widest text-muted-foreground mb-2">
                passo {i + 1}
              </div>
              <p className="font-display text-lg leading-snug">{n}</p>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs text-primary">
                prova questa settimana <ArrowRight className="size-3.5" />
              </div>
            </Card>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-4 italic">
          Sperimentazioni, non prescrizioni. Tienile se ti sono utili, lasciale andare se non lo
          sono.
        </p>
      </section>
    </div>
  );
}

// ——— REPORTS ———
function ReportsTab() {
  const [mode, setMode] = useState<"personale" | "strutturato">("personale");
  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <div className="text-[11px] uppercase tracking-widest text-muted-foreground mb-1.5">
            report
          </div>
          <h2 className="font-display text-2xl md:text-3xl">
            {mode === "personale" ? "Report di auto-riflessione" : "Report strutturato demo"}
          </h2>
          <p className="text-sm text-muted-foreground mt-2 max-w-2xl leading-relaxed">
            {mode === "personale"
              ? "Demo di sintesi narrativa, pensata per essere letta con calma."
              : "Demo di sintesi strutturata del materiale raccolto, pensata come formato esportabile futuro."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setMode("personale")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm transition border ${
              mode === "personale"
                ? "bg-primary text-primary-foreground border-transparent shadow-soft"
                : "bg-card border-border/60 hover:bg-muted"
            }`}
          >
            <Heart className="size-4" /> Diario narrativo
          </button>
          <button
            onClick={() => setMode("strutturato")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm transition border ${
              mode === "strutturato"
                ? "bg-primary text-primary-foreground border-transparent shadow-soft"
                : "bg-card border-border/60 hover:bg-muted"
            }`}
          >
            <FileText className="size-4" /> Report strutturato
          </button>
          <button
            onClick={() => typeof window !== "undefined" && window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-card border border-border/60 text-sm hover:bg-muted transition"
            title={
              mode === "personale"
                ? "Scarica il Diario narrativo in PDF"
                : "Scarica il Report strutturato in PDF"
            }
          >
            <Download className="size-4" /> Scarica {mode === "personale" ? "diario" : "report"}{" "}
            (PDF)
          </button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground -mt-2 max-w-2xl leading-relaxed">
        Questi documenti sono esempi dimostrativi. Il{" "}
        <span className="text-foreground/80">Diario narrativo</span> è pensato per te; il{" "}
        <span className="text-foreground/80">Report strutturato</span> mostra un possibile formato
        esportabile futuro.
      </p>

      {mode === "personale" ? <PersonalReport /> : <ProfessionalReport />}
    </div>
  );
}

function PersonalReport() {
  return (
    <article className="rounded-3xl bg-card border border-border/60 shadow-soft overflow-hidden">
      <header className="px-6 md:px-10 py-6 md:py-8 bg-gradient-to-br from-secondary via-card to-accent/20 border-b border-border/60">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
              Hu-Mind · report personale
            </div>
            <h3 className="font-display text-2xl md:text-3xl mt-1">Riflessioni — demo</h3>
          </div>
          <Pill>
            <Calendar className="size-3" /> contenuto demo
          </Pill>
        </div>
      </header>

      <div className="px-6 md:px-10 py-8 md:py-10 space-y-10">
        <ReportSection title="Sintesi esecutiva">
          <p>
            Negli ultimi 30 giorni, le tue conversazioni e i tuoi appunti hanno disegnato un periodo
            di stabilizzazione. Emergono tre temi vivi: i confini sul lavoro, la qualità del riposo
            serale e il modo in cui riconosci i tuoi meriti. Le risorse personali più nominate
            restano la curiosità e la capacità di auto-osservazione.
          </p>
        </ReportSection>

        <ReportSection title="Osservazioni chiave">
          <ul className="list-disc pl-5 space-y-2 marker:text-primary">
            <li>
              Le serate restano il momento più delicato della giornata, con un calo medio
              dell'energia percepita.
            </li>
            <li>
              Il linguaggio che usi su te stessa è diventato più descrittivo e meno valutativo.
            </li>
            <li>
              Hai introdotto due nuove pratiche stabili: lettura prima di dormire e camminata
              mattutina.
            </li>
          </ul>
        </ReportSection>

        <ReportSection title="Tendenze emotive">
          <p>
            La calma percepita è in lieve aumento; la tensione mostra un andamento più piatto
            rispetto al mese precedente, con picchi nelle giornate ad alta densità di riunioni.
            L'energia segue un ritmo coerente con i cicli di sonno.
          </p>
        </ReportSection>

        <ReportSection title="Pattern identificati">
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              "Pensiero tutto-o-nulla nei giorni intensi",
              "Procrastinazione su compiti emotivamente carichi",
              "Maggiore disponibilità relazionale dopo le camminate",
              "Tendenza a rimandare le richieste personali",
            ].map((p) => (
              <div key={p} className="rounded-xl bg-muted/50 border border-border/60 p-3 text-sm">
                {p}
              </div>
            ))}
          </div>
        </ReportSection>

        <ReportSection title="Punti di forza">
          <div className="flex flex-wrap gap-2">
            {strengths.map((s) => (
              <span
                key={s.label}
                className="text-sm px-3 py-1.5 rounded-full bg-primary/10 text-foreground/80 border border-primary/20"
              >
                {s.label}
              </span>
            ))}
          </div>
        </ReportSection>

        <ReportSection title="Aree suggerite di riflessione">
          <ul className="space-y-3">
            {[
              "Cosa rende difficile riposare senza colpa, anche quando ne hai bisogno?",
              "Quando hai chiesto aiuto recentemente, cosa l'ha reso possibile?",
              "Cosa cambierebbe se concedessi a una giornata il diritto di non essere produttiva?",
            ].map((q) => (
              <li key={q} className="border-l-2 border-primary/40 pl-4 text-foreground/85">
                {q}
              </li>
            ))}
          </ul>
        </ReportSection>

        <ReportSection title="Epifanie">
          <p className="text-sm text-muted-foreground -mt-1 mb-4">
            Frasi brevi che hanno provato a dare un nome a qualcosa che già sentivi. Non sono
            verità: sono offerte. Tienile se ti risuonano, lasciale andare se non lo fanno.
          </p>
          <div className="space-y-4">
            {[
              {
                line: "Non è stanchezza fisica, è una stanchezza di scelte.",
                why: "Connessa al pattern di sovraccarico decisionale osservato nelle giornate ad alta densità di richieste.",
              },
              {
                line: "Ti muovi come se dovessi sempre chiedere il permesso di esistere.",
                why: "Lettura ispirata alla Teoria dell'Attaccamento, a partire da ricorrenze di compiacenza nei contesti professionali.",
              },
              {
                line: "Il tuo «sì» pesa più dei tuoi «no».",
                why: "Pattern osservato di confini negoziati a fatica, con costo energetico riferito il giorno seguente.",
              },
              {
                line: "Stai imparando a stare con quello che senti senza doverlo aggiustare subito.",
                why: "Indicatore descrittivo di tolleranza al disagio, in linea con la cornice DBT.",
              },
            ].map((e) => (
              <figure
                key={e.line}
                className="rounded-2xl border border-border/60 bg-gradient-to-br from-secondary/40 to-card p-5"
              >
                <blockquote className="font-display text-lg md:text-xl leading-snug text-foreground">
                  &ldquo;{e.line}&rdquo;
                </blockquote>
                <figcaption className="mt-3 text-xs text-muted-foreground leading-relaxed">
                  <span className="uppercase tracking-widest">Perché</span> · {e.why}
                </figcaption>
              </figure>
            ))}
          </div>
        </ReportSection>

        <ProDisclaimer text="Questo documento demo è uno strumento di auto-riflessione. Non è un giudizio sulla persona, una misurazione psicologica o un consiglio medico." />
      </div>
    </article>
  );
}

// ——— PROFESSIONAL REPORT ———
const proSources = [
  {
    name: "Conversazioni con Hu-Mind",
    weight: 42,
    count: "demo",
    desc: "Dialoghi testuali a tema libero. In futuro forniranno il materiale narrativo più ampio.",
    quote: "«Mi accorgo che mi giudico prima ancora di provare a fare la cosa.»",
  },
  {
    name: "Diario personale",
    weight: 28,
    count: "demo",
    desc: "Annotazioni brevi, scritte in autonomia, spesso al mattino. Materiale meno strutturato ma più immediato.",
    quote: "«Oggi ho dormito meglio. Forse contava davvero spegnere prima.»",
  },
  {
    name: "Domande e questionari riflessivi",
    weight: 18,
    count: "demo",
    desc: "Risposte a domande aperte proposte dall'app. Utili per osservare costanti tra periodi diversi.",
    quote: "«Quando dico di sì controvoglia, mi sento più stanca il giorno dopo.»",
  },
  {
    name: "Comportamenti e tracce d'uso",
    weight: 12,
    count: "interazioni e ritmi d'uso",
    desc: "Frequenza, orari e durata delle sessioni. Futuro contesto d'uso, non indicatore sulla persona.",
    quote: null,
  },
];

const proThemes = [
  {
    name: "Regolazione emotiva",
    freq: "Alta",
    trend: "In crescita",
    evidence: "24 elementi osservati",
    note: "Le riflessioni mostrano una crescente capacità di riconoscere e nominare gli stati emotivi prima dell'azione.",
  },
  {
    name: "Gestione dei confini personali",
    freq: "Alta",
    trend: "Stabile",
    evidence: "19 elementi osservati",
    note: "Sembra emergere una maggiore attenzione alla distinzione tra richieste esterne e priorità personali, soprattutto in ambito lavorativo.",
  },
  {
    name: "Energia percepita e carico mentale",
    freq: "Media",
    trend: "Variabile",
    evidence: "16 elementi osservati",
    note: "Si osserva una correlazione ricorrente tra giornate ad alta densità cognitiva e cali serali di energia.",
  },
  {
    name: "Qualità del riposo",
    freq: "Media",
    trend: "In miglioramento",
    evidence: "11 elementi osservati",
    note: "È stato registrato con maggiore continuità un investimento su rituali serali più sostenibili.",
  },
];

const proPatterns = [
  {
    name: "Auto-critica anticipatoria",
    freq: "Frequente",
    trend: "Stabile",
    desc: "Tendenza a valutare la propria performance prima ancora del completamento del compito.",
  },
  {
    name: "Procrastinazione emotiva",
    freq: "Frequente",
    trend: "In lieve calo",
    desc: "Rinvio osservato per attività associate a contenuti emotivi più intensi.",
  },
  {
    name: "Ricerca di rassicurazione",
    freq: "Moderata",
    trend: "Stabile",
    desc: "Richiesta di conferma in contesti di incertezza relazionale o decisionale.",
  },
  {
    name: "Iperfocalizzazione",
    freq: "Moderata",
    trend: "Episodica",
    desc: "Periodi di concentrazione prolungata seguiti da cali significativi di energia.",
  },
  {
    name: "Difficoltà nella definizione dei confini",
    freq: "Moderata",
    trend: "In evoluzione",
    desc: "Le osservazioni suggeriscono un graduale passaggio da accomodamento a negoziazione.",
  },
];

const proResources = [
  {
    name: "Capacità riflessiva",
    desc: "Frequente attivazione di processi di auto-osservazione descrittivi e non giudicanti.",
  },
  { name: "Curiosità", desc: "Apertura ricorrente verso nuove letture e domande personali." },
  {
    name: "Consapevolezza emotiva",
    desc: "Crescente granularità nel descrivere gli stati interni.",
  },
  { name: "Perseveranza", desc: "Continuità nelle pratiche introdotte negli ultimi due mesi." },
  {
    name: "Capacità relazionale",
    desc: "Disponibilità al confronto e all'ascolto in contesti significativi.",
  },
  {
    name: "Resilienza",
    desc: "Recupero osservato dopo episodi di sovraccarico, con tempi di rientro in diminuzione.",
  },
];

const proTriggers = [
  "Sovraccarico lavorativo concentrato in finestre di 3-4 giorni",
  "Conflitti relazionali a basso livello ma protratti",
  "Riduzione delle ore di sonno sotto le 6 ore",
  "Cambiamenti improvvisi di routine settimanale",
];

const proCopingHelpful = [
  "Scrittura riflessiva serale",
  "Camminate brevi e regolari",
  "Richiesta di supporto a figure di fiducia",
  "Pianificazione realistica delle priorità",
];
const proCopingLess = [
  "Evitamento di conversazioni difficili",
  "Posticipo di attività di auto-cura",
  "Aumento del carico cognitivo nelle fasi di stanchezza",
];

const proFrameworks = [
  {
    name: "CBT",
    focus: "Distorsioni cognitive",
    themes: ["Pensiero tutto-o-nulla", "Catastrofizzazione moderata"],
    evidence: "Evidenza moderata",
    note: "Si osserva un linguaggio interno che oscilla tra valutazioni assolute e descrizioni più sfumate, con tendenza recente alla seconda.",
  },
  {
    name: "DBT",
    focus: "Regolazione e tolleranza",
    themes: ["Tolleranza al disagio", "Efficacia interpersonale"],
    evidence: "Evidenza moderata",
    note: "Le osservazioni suggeriscono una progressiva capacità di stare con stati emotivi intensi senza azioni reattive immediate.",
  },
  {
    name: "ACT",
    focus: "Flessibilità psicologica",
    themes: ["Contatto con i valori", "Defusione cognitiva"],
    evidence: "Evidenza moderata",
    note: "Sembra emergere un riferimento più stabile ad alcuni valori personali nelle decisioni quotidiane.",
  },
  {
    name: "ADHD-informed",
    focus: "Funzioni esecutive",
    themes: ["Avvio del compito", "Percezione del tempo"],
    evidence: "Evidenza preliminare",
    note: "Si osservano episodi ricorrenti di difficoltà di avvio non riconducibili a mancanza di motivazione.",
  },
  {
    name: "Autism-informed",
    focus: "Funzionamento sensoriale e sociale",
    themes: ["Carico sensoriale", "Energia sociale", "Masking", "Routine rigeneranti"],
    evidence: "Demo",
    note: "Esempio di come potrebbero essere descritti pattern funzionali senza trasformarli in etichette o conclusioni personali.",
  },
  {
    name: "Attaccamento e Relazioni",
    focus: "Modelli relazionali",
    themes: ["Ricerca di prossimità", "Gestione della distanza"],
    evidence: "Evidenza moderata",
    note: "È stato registrato con maggiore continuità un lavoro di negoziazione nei legami significativi.",
  },
  {
    name: "Trauma-informed",
    focus: "Sicurezza percepita",
    themes: ["Evitamento mirato", "Comportamenti di protezione"],
    evidence: "Evidenza preliminare",
    note: "Le osservazioni vengono presentate come ipotesi e non come indicatori clinici.",
  },
];

const proAutismPatterns = [
  {
    label: "Carico sensoriale",
    desc: "Riferimenti ricorrenti a stanchezza dopo ambienti rumorosi, luci intense o spazi affollati. La persona descrive il bisogno di rientro in ambienti a stimolazione ridotta come modalità rigenerativa.",
  },
  {
    label: "Energia sociale (social battery)",
    desc: "Le interazioni prolungate sembrano comportare un costo energetico significativo, con tempi di recupero descritti come più lunghi rispetto al carico percepito durante l'evento.",
  },
  {
    label: "Masking",
    desc: "Sono presenti riferimenti espliciti allo sforzo di 'sembrare nella norma' in contesti professionali, con conseguente affaticamento descritto a posteriori.",
  },
  {
    label: "Interessi profondi e routine rigeneranti",
    desc: "Vengono nominate attività specifiche descritte come fonte stabile di concentrazione, piacere e regolazione. Funzionano come risorsa, non come evitamento.",
  },
];

const proDreamThemes = [
  {
    symbol: "Acqua che sale / sommersione",
    dayLink: "Picchi di ansia da prestazione e scadenze ravvicinate",
    note: "Si osserva una correlazione ricorrente tra immagini oniriche di sommersione e periodi in cui la persona ha descritto la sensazione di 'non riuscire a stare al passo'.",
  },
  {
    symbol: "Stanze sconosciute nella propria casa",
    dayLink: "Periodi di ridefinizione personale o decisionale",
    note: "Le immagini di scoperta di spazi interni nuovi tendono a comparire in concomitanza con riflessioni sulla propria identità professionale.",
  },
  {
    symbol: "Inseguimenti senza minaccia esplicita",
    dayLink: "Settimane ad alto carico relazionale",
    note: "L'elemento ricorrente non è la paura quanto la fatica del movimento, in parallelo con riferimenti diurni a richieste relazionali percepite come eccessive.",
  },
  {
    symbol: "Voce che non esce",
    dayLink: "Episodi di confini negoziati a fatica",
    note: "Compare in prossimità di situazioni in cui la persona descrive di aver detto 'sì' a malincuore.",
  },
];

const proTimeline = [
  {
    label: "Primo periodo demo",
    text: "Temi predominanti: sovraccarico, auto-critica, difficoltà nel riposo. Tono complessivo più valutativo.",
  },
  {
    label: "Periodo intermedio demo",
    text: "Comparsa di pratiche di auto-osservazione e prime sperimentazioni sui confini. Maggiore granularità emotiva.",
  },
  {
    label: "Periodo recente demo",
    text: "Consolidamento di rituali quotidiani, riduzione dell'auto-critica anticipatoria, emergere di domande sulla qualità del riposo e sull'energia.",
  },
];

const proLiveQuestions = [
  "Cosa rende difficile riposare senza colpa, anche quando il bisogno è chiaro?",
  "In quali contesti i confini personali risultano più negoziabili?",
  "Che relazione esiste tra l'energia percepita e il senso di efficacia?",
  "Quali condizioni rendono più sostenibile chiedere aiuto?",
];

const proQuotes = [
  "«Mi accorgo di rimandare proprio le cose che mi importano di più.»",
  "«Quando cammino, le idee si mettono in fila da sole.»",
  "«Non è stanchezza fisica, è una stanchezza di scelte.»",
];

function ProfessionalReport() {
  return (
    <article className="rounded-3xl bg-card border border-border/60 shadow-soft overflow-hidden">
      <header className="px-6 md:px-12 py-10 md:py-14 bg-gradient-to-b from-secondary/60 via-card to-card border-b border-border/60">
        <div className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          Hu-Mind · report strutturato demo
        </div>
        <h3 className="font-display text-3xl md:text-4xl mt-3 leading-tight">
          Report di osservazione personale demo
        </h3>
        <p className="text-sm md:text-base text-muted-foreground mt-3 max-w-2xl leading-relaxed">
          Esempio di formato esportabile. Non contiene ancora dati reali calcolati da Hu-Mind.
        </p>
        <div className="mt-6 grid sm:grid-cols-3 gap-4 text-sm">
          <CoverField label="Periodo" value="demo" />
          <CoverField label="Generazione" value="demo" />
          <CoverField label="Versione" value="formato demo" />
        </div>
        <div className="mt-6 rounded-2xl border border-border/60 bg-card/60 p-4 md:p-5">
          <div className="flex gap-3">
            <Shield className="size-4 text-primary mt-0.5 shrink-0" />
            <p className="text-xs md:text-sm text-foreground/75 leading-relaxed">
              Questo documento è dimostrativo. Le osservazioni sono esempi di sintesi narrativa e
              non vanno lette come valutazioni, classificazioni o indicazioni sulla persona.
            </p>
          </div>
        </div>
      </header>

      <div className="px-6 md:px-12 py-10 md:py-12 space-y-12">
        <ProSection title="Fonti del materiale considerato" index="01">
          <p className="mb-5">
            Questa sezione usa contenuti demo per mostrare il formato. In futuro indicherà fonti
            reali collegate ai pensieri salvati e alla memoria narrativa.
          </p>
          <div className="space-y-3">
            {proSources.map((s) => (
              <div key={s.name} className="rounded-2xl border border-border/60 bg-card p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="font-medium text-foreground">{s.name}</div>
                  <div className="text-xs text-muted-foreground">{s.count}</div>
                </div>
                <div className="mt-3 flex items-center gap-3">
                  <div className="h-1.5 flex-1 rounded-full bg-secondary overflow-hidden">
                    <div
                      className="h-full bg-primary/70 rounded-full"
                      style={{ width: `${s.weight}%` }}
                    />
                  </div>
                  <div className="text-xs tabular-nums text-muted-foreground w-10 text-right">
                    demo
                  </div>
                </div>
                <p className="mt-3 text-sm text-foreground/80 leading-relaxed">{s.desc}</p>
                {s.quote && (
                  <p className="mt-3 text-sm italic text-foreground/70 border-l-2 border-border/60 pl-3">
                    {s.quote}
                  </p>
                )}
              </div>
            ))}
          </div>
          <p className="mt-5 text-xs text-muted-foreground leading-relaxed">
            Le citazioni riportate sono esempi dimostrativi del formato.
          </p>
        </ProSection>

        <ProSection title="Sintesi generale" index="02">
          <p>
            Nel periodo osservato emergono con maggiore frequenza temi legati alla regolazione
            emotiva, alla gestione dei confini personali e alla relazione tra energia percepita e
            carico mentale. Le osservazioni suggeriscono un progressivo spostamento da un registro
            valutativo a uno più descrittivo nell'auto-narrazione. Sembra emergere una maggiore
            continuità nelle pratiche di auto-cura, accompagnata da episodi ricorrenti di
            auto-critica anticipatoria nelle fasi ad alta densità cognitiva. Le risorse più
            stabilmente nominate restano la capacità riflessiva, la curiosità e la disponibilità al
            confronto relazionale.
          </p>
        </ProSection>

        <ProSection title="Temi principali" index="03">
          <div className="space-y-4">
            {proThemes.map((t) => (
              <div key={t.name} className="rounded-2xl border border-border/60 bg-card p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="font-display text-lg">{t.name}</h4>
                  <div className="flex flex-wrap gap-3 text-[11px] uppercase tracking-widest text-muted-foreground">
                    <span>
                      Frequenza:{" "}
                      <span className="text-foreground/80 normal-case tracking-normal">
                        {t.freq}
                      </span>
                    </span>
                    <span>
                      Evoluzione:{" "}
                      <span className="text-foreground/80 normal-case tracking-normal">
                        {t.trend}
                      </span>
                    </span>
                    <span>
                      Evidenza:{" "}
                      <span className="text-foreground/80 normal-case tracking-normal">
                        {t.evidence}
                      </span>
                    </span>
                  </div>
                </div>
                <p className="text-sm text-foreground/80 mt-3 leading-relaxed">{t.note}</p>
              </div>
            ))}
          </div>
        </ProSection>

        <ProSection title="Pattern ricorrenti" index="04">
          <div className="grid md:grid-cols-2 gap-3">
            {proPatterns.map((p) => (
              <div key={p.name} className="rounded-xl border border-border/60 bg-muted/30 p-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h5 className="font-medium">{p.name}</h5>
                  <span className="text-[11px] uppercase tracking-widest text-muted-foreground">
                    {p.freq}
                  </span>
                </div>
                <p className="text-sm text-foreground/75 mt-2 leading-relaxed">{p.desc}</p>
                <div className="text-[11px] uppercase tracking-widest text-muted-foreground mt-3">
                  Andamento:{" "}
                  <span className="text-foreground/80 normal-case tracking-normal">{p.trend}</span>
                </div>
              </div>
            ))}
          </div>
        </ProSection>

        <ProSection title="Risorse e fattori protettivi" index="05">
          <div className="grid md:grid-cols-2 gap-3">
            {proResources.map((r) => (
              <div key={r.name} className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="size-3.5 text-primary" />
                  <h5 className="font-medium">{r.name}</h5>
                </div>
                <p className="text-sm text-foreground/80 mt-2 leading-relaxed">{r.desc}</p>
              </div>
            ))}
          </div>
        </ProSection>

        <ProSection title="Trigger e contesti associati" index="06">
          <p className="text-sm text-muted-foreground mb-3">
            Elementi presentati come ipotesi osservative, non come fattori causali.
          </p>
          <ul className="space-y-2">
            {proTriggers.map((t) => (
              <li key={t} className="text-sm border-l-2 border-border pl-4 py-1 text-foreground/85">
                {t}
              </li>
            ))}
          </ul>
        </ProSection>

        <ProSection title="Strategie di coping osservate" index="07">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <div className="text-[11px] uppercase tracking-widest text-muted-foreground mb-2">
                Apparentemente utili
              </div>
              <ul className="space-y-2">
                {proCopingHelpful.map((s) => (
                  <li key={s} className="text-sm text-foreground/85 flex gap-2">
                    <CheckCircle2 className="size-4 text-primary mt-0.5 shrink-0" />
                    {s}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-widest text-muted-foreground mb-2">
                Apparentemente meno efficaci
              </div>
              <ul className="space-y-2">
                {proCopingLess.map((s) => (
                  <li key={s} className="text-sm text-foreground/85 flex gap-2">
                    <ArrowRight className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </ProSection>

        <ProSection title="Lenti teoriche utilizzate" index="08">
          <p className="text-sm text-muted-foreground mb-4">
            Le lenti sono esempi interpretativi del materiale raccolto, non classificazioni della
            persona.
          </p>
          <div className="space-y-3">
            {proFrameworks.map((f) => (
              <div key={f.name} className="rounded-2xl border border-border/60 p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
                      {f.focus}
                    </div>
                    <h5 className="font-display text-lg mt-0.5">{f.name}</h5>
                  </div>
                  <span className="text-[11px] uppercase tracking-widest text-muted-foreground">
                    {f.evidence}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {f.themes.map((th) => (
                    <span
                      key={th}
                      className="text-xs px-2.5 py-1 rounded-full bg-secondary/60 border border-border/60"
                    >
                      {th}
                    </span>
                  ))}
                </div>
                <p className="text-sm text-foreground/80 mt-3 leading-relaxed">{f.note}</p>
              </div>
            ))}
          </div>
        </ProSection>

        <ProSection title="Evoluzione nel tempo" index="09">
          <ol className="space-y-4">
            {proTimeline.map((p) => (
              <li key={p.label} className="border-l-2 border-primary/40 pl-4">
                <div className="text-[11px] uppercase tracking-widest text-muted-foreground">
                  {p.label}
                </div>
                <p className="text-sm text-foreground/85 mt-1 leading-relaxed">{p.text}</p>
              </li>
            ))}
          </ol>
        </ProSection>

        <ProSection title="Funzionamento sensoriale e sociale" index="10">
          <p className="text-sm text-muted-foreground mb-4">
            Esempio demo ispirato alla cornice{" "}
            <span className="text-foreground/80">Autism-informed</span>. Descrive pattern funzionali
            come materiale narrativo, non come indicatori o etichette.
          </p>
          <div className="space-y-3">
            {proAutismPatterns.map((a) => (
              <div key={a.label} className="rounded-2xl border border-border/60 bg-card p-5">
                <h5 className="font-display text-lg">{a.label}</h5>
                <p className="text-sm text-foreground/80 mt-2 leading-relaxed">{a.desc}</p>
              </div>
            ))}
          </div>
        </ProSection>

        <ProSection title="Temi onirici ricorrenti" index="11">
          <p className="text-sm text-muted-foreground mb-4">
            Sintesi demo di immagini oniriche annotate dalla persona, messe in relazione descrittiva
            con eventi e stati riferiti durante il giorno.
          </p>
          <div className="space-y-3">
            {proDreamThemes.map((d) => (
              <div key={d.symbol} className="rounded-2xl border border-border/60 bg-card p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h5 className="font-display text-lg">{d.symbol}</h5>
                  <span className="text-[11px] uppercase tracking-widest text-muted-foreground">
                    Correlato diurno
                  </span>
                </div>
                <p className="text-sm text-foreground/85 mt-2 leading-relaxed">{d.dayLink}</p>
                <p className="text-sm text-foreground/75 mt-2 leading-relaxed italic">{d.note}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground leading-relaxed">
            L'attività onirica viene considerata come materiale narrativo della persona, non come
            oggetto di interpretazione simbolica universale. Le associazioni tra sogni e vita diurna
            sono basate esclusivamente su co-occorrenze temporali del materiale raccolto.
          </p>
        </ProSection>

        <ProSection title="Domande vive" index="12">
          <ul className="space-y-3">
            {proLiveQuestions.map((q) => (
              <li
                key={q}
                className="rounded-xl border border-border/60 bg-secondary/30 p-4 text-foreground/85"
              >
                {q}
              </li>
            ))}
          </ul>
        </ProSection>

        <ProSection title="Citazioni rappresentative" index="13">
          <p className="text-sm text-muted-foreground mb-3">
            Estratti brevi e anonimizzati, utili a restituire il tono emotivo del materiale.
          </p>
          <div className="space-y-2">
            {proQuotes.map((q) => (
              <blockquote
                key={q}
                className="text-sm italic text-foreground/80 border-l-2 border-border pl-4"
              >
                {q}
              </blockquote>
            ))}
          </div>
        </ProSection>

        <ProSection title="Fondamenti teorici utilizzati" index="14">
          <p className="text-sm text-muted-foreground mb-4">
            Le lenti teoriche elencate sono utilizzate come cornice interpretativa del materiale
            raccolto. Per una mappa estesa di ciascun framework, dei suoi autori e dei suoi limiti,
            si rimanda alla sezione{" "}
            <span className="text-foreground/85">Knowledge Architecture</span> dell'app.
          </p>
          <div className="space-y-3">
            {[
              {
                name: "Lente cognitivo-comportamentale",
                desc: "Lettura del legame pensieri-emozioni-comportamenti e delle ricorrenze narrative.",
                authors: "A. T. Beck, A. Ellis, J. S. Beck",
                role: "Riconoscimento di pattern di pensiero ricorrenti.",
                usage: "Demo",
              },
              {
                name: "Lente DBT",
                desc: "Abilità di osservazione emotiva, pausa e scelta relazionale.",
                authors: "M. M. Linehan",
                role: "Lettura delle oscillazioni emotive e delle dinamiche relazionali.",
                usage: "Demo",
              },
              {
                name: "Lente ACT",
                desc: "Flessibilità psicologica, contatto con valori e azione impegnata.",
                authors: "S. C. Hayes, K. Wilson, K. Strosahl",
                role: "Lettura della coerenza tra valori dichiarati e scelte quotidiane.",
                usage: "Demo",
              },
              {
                name: "Cornice ADHD-informata",
                desc: "Funzioni esecutive, percezione del tempo, regolazione dell'attenzione.",
                authors: "R. Barkley, T. Brown",
                role: "Descrizione educativa di pattern di avvio del compito e iperfocus.",
                usage: "Utilizzo preliminare",
              },
              {
                name: "Cornice Autism-informata",
                desc: "Profili sensoriali, energia sociale, masking, interessi profondi e routine rigeneranti, letti come descrittori funzionali.",
                authors: "D. Murray, F. Happé, S. Kapp, C. Pellicano",
                role: "Lettura del carico sensoriale e del costo dell'adattamento come materiale narrativo.",
                usage: "Demo",
              },
              {
                name: "Cornice Trauma-informata",
                desc: "Sicurezza percepita, finestra di tolleranza, risposte di sopravvivenza.",
                authors: "B. van der Kolk, S. Porges",
                role: "Modulazione del tono delle osservazioni.",
                usage: "Utilizzo preliminare",
              },
              {
                name: "Teoria dell'Attaccamento",
                desc: "Modelli operativi interni e dinamiche relazionali.",
                authors: "J. Bowlby, M. Ainsworth",
                role: "Lettura di dinamiche di prossimità e distanza nei legami.",
                usage: "Utilizzo moderato",
              },
              {
                name: "Regolazione Emotiva (Gross)",
                desc: "Processi di influenza su quali emozioni si provano e come si esprimono.",
                authors: "J. J. Gross, L. F. Barrett",
                role: "Osservazione della granularità emotiva e delle strategie ricorrenti.",
                usage: "Utilizzo elevato",
              },
              {
                name: "Psicologia Positiva",
                desc: "Risorse personali, forze di carattere, benessere e significato.",
                authors: "M. Seligman, C. Peterson",
                role: "Bilanciamento della lettura: nominare le risorse oltre alle difficoltà.",
                usage: "Utilizzo moderato",
              },
              {
                name: "Mindfulness basata su evidenze",
                desc: "Pratiche di attenzione intenzionale, non giudicante.",
                authors: "J. Kabat-Zinn, Z. Segal",
                role: "Cornice delle Pause Guidate proposte nel percorso.",
                usage: "Utilizzo moderato",
              },
            ].map((f) => (
              <div key={f.name} className="rounded-2xl border border-border/60 p-5 bg-card">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h5 className="font-display text-lg">{f.name}</h5>
                  <span className="text-[11px] uppercase tracking-widest text-muted-foreground">
                    {f.usage}
                  </span>
                </div>
                <p className="text-sm text-foreground/80 mt-2 leading-relaxed">{f.desc}</p>
                <div className="grid sm:grid-cols-2 gap-3 mt-3 text-xs">
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      Autori principali
                    </div>
                    <div className="text-foreground/85 mt-0.5">{f.authors}</div>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      Ruolo nel report
                    </div>
                    <div className="text-foreground/85 mt-0.5">{f.role}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </ProSection>

        <ProDisclaimer text="Le osservazioni riportate sono contenuti demo. Il documento mostra una possibile mappa ragionata del materiale raccolto, non una misura o una classificazione della persona." />
      </div>
    </article>
  );
}

function CoverField({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-card/60 p-3">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="text-sm text-foreground/90 mt-1">{value}</div>
    </div>
  );
}

function ProSection({
  title,
  index,
  children,
}: {
  title: string;
  index: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="flex items-baseline gap-3 mb-4 pb-2 border-b border-border/60">
        <span className="text-[11px] uppercase tracking-widest text-muted-foreground">{index}</span>
        <h4 className="font-display text-xl md:text-2xl">{title}</h4>
      </div>
      <div className="text-[15px] leading-relaxed text-foreground/90 space-y-3">{children}</div>
    </section>
  );
}

function ProDisclaimer({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-border/60 bg-secondary/40 p-4 md:p-5">
      <div className="flex gap-3">
        <Info className="size-4 text-primary mt-0.5 shrink-0" />
        <p className="text-xs md:text-sm text-foreground/75 leading-relaxed">{text}</p>
      </div>
    </div>
  );
}

function ReportSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="text-[11px] uppercase tracking-widest text-muted-foreground mb-2">
        {title}
      </div>
      <div className="text-[15px] leading-relaxed text-foreground/90 space-y-3 font-sans">
        {children}
      </div>
    </section>
  );
}
