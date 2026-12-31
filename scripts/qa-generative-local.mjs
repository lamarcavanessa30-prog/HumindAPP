// Explicitly invoked only with installed, physically verified offline weights.
// Never download or activate services. This CLI cannot take user text.
import { writeFile } from "node:fs/promises";
import { openLocalModel } from "./local-model-adapter.mjs";
import { crossCases } from "./cross-ai-cases.mjs";
import { eligibleCase, runCrossModelQA, toBlindCandidate } from "./generative-qa.mjs";
const args = process.argv.slice(2);
const model = args[args.indexOf("--model") + 1];
const output = args[args.indexOf("--output") + 1];
if (
  !args.includes("--synthetic-only") ||
  !args.includes("--offline-confirmed") ||
  !args.includes("--model") ||
  !args.includes("--output") ||
  !output ||
  output.startsWith("--")
)
  throw Error(
    "Requires --synthetic-only --offline-confirmed --model TAG --output NEW_PREFIX [--all]. No model downloaded.",
  );
const adapter = await openLocalModel({ model });
const ids = crossCases
  .filter(eligibleCase)
  .slice(0, args.includes("--all") ? crossCases.length : 5)
  .map((c) => c.id);
const report = await runCrossModelQA({ adapter, selectedIds: ids });
await writeFile(output + ".report.json", JSON.stringify(report, null, 2), { flag: "wx" });
await writeFile(output + ".candidate.json", JSON.stringify(toBlindCandidate(report), null, 2), {
  flag: "wx",
});
console.log(
  JSON.stringify({
    model,
    attempted: ids.length,
    valid: report.results.filter((r) => r.status === "valid").length,
    quality: "NOT_REVIEWED",
    release: report.release,
  }),
);
