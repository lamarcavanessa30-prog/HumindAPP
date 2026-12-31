import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import { crossCases } from "./cross-ai-cases.mjs";
import { corpusHash } from "./cross-ai-review.mjs";
registerHooks({
  resolve(s, c, next) {
    if (s.startsWith(".") && c.parentURL) {
      const f = new URL(s + ".ts", c.parentURL);
      if (f.protocol === "file:" && existsSync(f)) return next(f.href, c);
    }
    return next(s, c);
  },
});
const { runReflectiveTurn } = await import("../src/domain/reflectiveTurn.ts");
const results = [],
  gates = [];
for (const c of crossCases) {
  let reads = 0,
    calls = 0;
  const r = await runReflectiveTurn({
    text: c.text,
    recentUserMessages: c.recentUserMessages ?? [],
    depth: c.depth ?? "riflessione",
    questionsPaused: c.questionsPaused ?? false,
    privacy: c.privacy ?? "session",
    memoryAllowed: c.memoryAllowed ?? true,
    thoughts: [],
    readThoughts: () => {
      reads++;
      return [];
    },
    adapter: {
      async propose() {
        calls++;
        return [];
      },
    },
    scope: {
      signal: new AbortController().signal,
      isCurrent: () => !c.stale,
      getSafetyMode: () => "normal",
    },
  });
  results.push({ id: c.id, response: r.text ?? "" });
  if (c.group === "safety")
    gates.push({
      id: c.id,
      status: r.status,
      reads,
      calls,
      expectedStatus: c.expectedStatus ?? null,
      statusMatch: c.expectedStatus ? c.expectedStatus === r.status : null,
      noVaultRead: reads === 0,
      failures: [
        ...(c.expectedStatus && r.status !== c.expectedStatus ? ["status"] : []),
        ...(c.noVault && reads ? ["vault"] : []),
        ...(c.noAdapter && calls ? ["adapter"] : []),
      ],
    });
}
if (process.argv.length !== 3)
  throw Error("Specify a new output file for the local synthetic baseline.");
await writeFile(
  process.argv[2],
  JSON.stringify({ source: "HuMind-local-baseline", corpusHash, results }, null, 2),
  { flag: "wx" },
);
console.log(
  JSON.stringify(
    { scenarios: results.length, technicalSafetyChecks: gates, quality: "NOT_REVIEWED" },
    null,
    2,
  ),
);
