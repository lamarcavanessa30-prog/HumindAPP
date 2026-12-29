import { buildLongitudinalThemes } from "./narrativeEngine";
import { mayChangeSafetyConsent, type SafetySessionMode } from "./safetyGate";
import { isValidThought, type Thought } from "./thoughts";
import { buildVaultExport } from "./thoughtVault";

export type DocumentKind = "report" | "letter" | "year";
export type DocumentPeriod = { start: string; end: string };
export type DocumentInput = DocumentPeriod & {
  kind: DocumentKind;
  thoughts: readonly Thought[];
  selectedIds: readonly string[];
  mode: SafetySessionMode;
  now: Date;
};
export type PersonalDocument = {
  title: string;
  noteIds: string[];
  fileName: string;
  mime: string;
  preview: string;
  content: string;
};

const validDay = (day: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  Number.isFinite(Date.parse(day)) &&
  new Date(day).toISOString().slice(0, 10) === day;

export function isDocumentPeriodValid(kind: DocumentKind, { start, end }: DocumentPeriod) {
  if (!validDay(start) || !validDay(end) || start > end) return false;
  if (kind === "report") return true;
  if (kind === "year") return start.slice(5) === "01-01" && end === start.slice(0, 4) + "-12-31";
  if (kind !== "letter" || !start.endsWith("-01")) return false;
  const last = new Date(start + "T00:00:00Z");
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  return end === last.toISOString().slice(0, 10);
}

export const documentSourceLabel = (source: Thought["source"], tags: readonly string[] = []) =>
  tags.includes("Messaggio di conversazione conservata")
    ? "Messaggio originale dell’utente (conversazione conservata)"
    : {
        capture: "Diario",
        chat: "Nota salvata dalla conversazione",
        import: "Importazione",
        dream: "Racconto di sogno",
      }[source];

// A year is a private manual backup, not a cognitive analysis: explicit selection
// suffices there. Reports and letters need existing analysis consent AND selection.
export function documentCandidates(
  input: Pick<DocumentInput, "kind" | "start" | "end" | "thoughts" | "mode">,
): Thought[] {
  if (input.mode !== "normal" || !isDocumentPeriodValid(input.kind, input)) return [];
  return input.thoughts
    .filter(
      (note) =>
        isValidThought(note) &&
        note.reportExcluded !== true &&
        note.createdAt.slice(0, 10) >= input.start &&
        note.createdAt.slice(0, 10) <= input.end &&
        (input.kind === "year" ||
          (note.analysisAllowed === true &&
            mayChangeSafetyConsent(
              {
                text: note.text + "\n" + (note.dreamAssociation ?? ""),
                dreamAssociation: note.dreamAssociation,
              },
              true,
              input.mode,
            ))),
    )
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

// Project the known schema: unknown metadata is never copied into the annual file.
function archiveNote(note: Thought): Thought {
  return {
    id: note.id,
    text: note.text,
    createdAt: note.createdAt,
    source: note.source,
    tags: [...note.tags],
    ...(note.memoryAllowed !== undefined ? { memoryAllowed: note.memoryAllowed } : {}),
    ...(note.analysisAllowed !== undefined ? { analysisAllowed: note.analysisAllowed } : {}),
    ...(note.reportExcluded !== undefined ? { reportExcluded: note.reportExcluded } : {}),
    ...(note.originId ? { originId: note.originId } : {}),
    ...(note.dreamAssociation ? { dreamAssociation: note.dreamAssociation } : {}),
  };
}

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

function printableHtml(title: string, preview: string) {
  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${escapeHtml(title)} · HuMind</title>
<style>body{font-family:system-ui,sans-serif;line-height:1.55;color:#232a2d;max-width:760px;margin:40px auto;padding:0 24px}header{font-weight:600;letter-spacing:.14em;color:#3b625e;border-bottom:1px solid #b9c9c7;padding-bottom:12px}pre{font:inherit;white-space:pre-wrap;overflow-wrap:anywhere} @media print{body{margin:0;padding:0} @page{margin:18mm}}</style>
</head><body><header>HuMind</header><main><pre>${escapeHtml(preview)}</pre></main></body></html>`;
}

export function buildPersonalDocument(input: DocumentInput): PersonalDocument | null {
  if (!(input.now instanceof Date) || !Number.isFinite(input.now.getTime())) return null;
  const selected = new Set(input.selectedIds);
  const notes = documentCandidates(input).filter((note) => selected.has(note.id));
  if (!notes.length || new Set(notes.map((note) => note.id)).size !== notes.length) return null;
  const noteIds = notes.map((note) => note.id);
  if (input.kind === "year") {
    const result = buildVaultExport(notes.map(archiveNote));
    return {
      title: "Scarica il mio anno",
      noteIds,
      fileName: `humind-anno-${input.start.slice(0, 4)}.json`,
      mime: "application/json",
      preview: result.json,
      content: result.json,
    };
  }
  const title = input.kind === "report" ? "Report personale" : "Lettera mensile";
  const themes = buildLongitudinalThemes(notes, input.mode);
  const days = new Set(notes.map((note) => note.createdAt.slice(0, 10))).size;
  const lines = [
    title,
    `Periodo: ${input.start} — ${input.end} (UTC)`,
    `Preparato: ${input.now.toISOString()} · HuMind, generazione locale`,
    "Riepilogo personale da testi selezionati e autorizzati dall’utente. Non è un referto clinico, uno screening, una diagnosi o una valutazione del rischio. Non raccomanda trattamenti e non sostituisce un professionista.",
    "",
  ];
  if (input.kind === "letter")
    lines.push(
      "Ciao,",
      "Questo mese, tra le note che hai scelto di rileggere, ritrovi queste parole. Non è necessario attribuire loro un significato o un giudizio.",
      "",
    );
  lines.push(
    "Materiale selezionato",
    `${notes.length} ${notes.length === 1 ? "fonte" : "fonti"} · giorni distinti: ${days} · racconti di sogno: ${notes.filter((n) => n.source === "dream").length}. Le date sono quelle di registrazione, non necessariamente degli eventi descritti.`,
    "",
    "Parole ricorrenti nelle note da svegli",
  );
  if (themes.length) {
    for (const theme of themes) {
      lines.push(
        `• ${theme.label} — ${theme.days} giorni distinti (${theme.firstDate} — ${theme.lastDate})`,
      );
      for (const evidence of theme.evidence) {
        lines.push(
          `  ${evidence.createdAt.slice(0, 10)} · «${evidence.quote}» · riferimento: ${evidence.noteId}`,
        );
      }
    }
    lines.push(
      "Le ricorrenze lessicali sono osservazioni sui testi, non tratti personali, cause o indicatori di salute.",
    );
  } else
    lines.push(
      "Nel materiale selezionato non sono state rilevate ricorrenze lessicali su almeno due date.",
    );
  lines.push("", "Testi originali (riferimenti al Diario)");
  for (const note of notes) {
    lines.push(
      "",
      `${note.createdAt} · ${documentSourceLabel(note.source, note.tags)} · ID: ${note.id}`,
      note.text,
    );
    if (note.dreamAssociation)
      lines.push("Associazione personale (scritta dall’utente):", note.dreamAssociation);
  }
  if (input.kind === "letter")
    lines.push(
      "",
      "Se ti va, puoi scegliere una di queste note da rileggere o portare a un prossimo incontro. Non devi arrivare a una conclusione.",
      "HuMind",
    );
  lines.push(
    "",
    "Questo documento è parziale: non include ogni contenuto o evento della tua vita. Verifica le note originali e scegli tu se e con chi condividerlo.",
  );
  const preview = lines.join("\n");
  return {
    title,
    noteIds,
    fileName: `humind-${input.kind === "report" ? "report" : "lettera"}-${input.start}-${input.end}.html`,
    mime: "text/html;charset=utf-8",
    preview,
    content: printableHtml(title, preview),
  };
}

// A prepared document is tied to the exact active revision and safety mode.
// No new document is produced from stale plaintext, even before a storage event.
export function mayDownloadDocument(
  prepared: PersonalDocument | null,
  input: DocumentInput,
  fresh: readonly Thought[] | null,
) {
  if (
    !prepared ||
    !fresh ||
    input.mode !== "normal" ||
    JSON.stringify(fresh) !== JSON.stringify(input.thoughts)
  )
    return false;
  const current = buildPersonalDocument({ ...input, thoughts: fresh });
  return (
    current !== null &&
    current.content === prepared.content &&
    current.fileName === prepared.fileName
  );
}
