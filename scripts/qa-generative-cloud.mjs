// No arbitrary prompt, no paid mode, no automatic full benchmark.
import { writeFile } from "node:fs/promises";
import {
  freeModel,
  openCloudModel,
  minimumPauseMs,
  cloudCaseTimeoutMs,
} from "./cloud-model-adapter.mjs";
import { selectCrossModelIds, runCrossModelQA, toBlindCandidate } from "./generative-qa.mjs";
const args = process.argv.slice(2);
if (
  args.length !== 4 ||
  args[0] !== "--synthetic-only" ||
  args[1] !== "--free-only-confirmed" ||
  args[2] !== "--output" ||
  !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,80}$/.test(args[3])
)
  throw Error("Use --synthetic-only --free-only-confirmed --output NEW_PREFIX.");
const output = args[3];
const apiKey = process.env.HUMIND_QA_OPENROUTER_KEY;
delete process.env.HUMIND_QA_OPENROUTER_KEY;
const adapter = openCloudModel({ model: freeModel, apiKey });
// Refuse an existing output before transmitting. Reserve the report path.
await writeFile(output + ".report.json", "", { flag: "wx" });
await writeFile(output + ".candidate.json", "", { flag: "wx" });
const ids = selectCrossModelIds();
console.log(
  "Pilot R3-A: massimo 5 casi sintetici; pausa minima 60 s dopo ogni risposta, nessun retry.",
);
const report = await runCrossModelQA({ adapter, selectedIds: ids, timeoutMs: cloudCaseTimeoutMs });
report.minimumPauseMs = minimumPauseMs;
report.transportAudit = adapter.audit;
report.catalogAudit = adapter.catalogAudit;
await writeFile(output + ".report.json", JSON.stringify(report, null, 2));
await writeFile(output + ".candidate.json", JSON.stringify(toBlindCandidate(report), null, 2));
console.log(
  JSON.stringify(
    {
      model: freeModel,
      catalog: adapter.catalogAudit.status,
      attempted: adapter.audit.length,
      valid: report.results.filter((r) => r.status === "valid").length,
      costsConfirmedZero: adapter.audit.length > 0 && adapter.audit.every((r) => r.cost === 0),
      quality: "NOT_REVIEWED",
      release: report.release,
    },
    null,
    2,
  ),
);
