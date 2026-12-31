import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { cases } from "./intelligence-cases.mjs";
import { holdout } from "./intelligence-holdout.mjs";
const selected = process.argv.includes("--holdout") ? holdout : cases;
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
const agg = {};
const misses = [];
for (const c of selected) {
  let reads = 0;
  const { stale, ...overrides } = Object.fromEntries(
    Object.entries(c).filter(([k]) =>
      ["depth", "questionsPaused", "privacy", "stale", "recentUserMessages"].includes(k),
    ),
  );
  const r = await runReflectiveTurn({
    text: c.text,
    recentUserMessages: [],
    depth: "riflessione",
    privacy: "session",
    memoryAllowed: true,
    thoughts: [],
    readThoughts: () => {
      reads++;
      return [];
    },
    scope: {
      signal: new AbortController().signal,
      isCurrent: () => !stale,
      getSafetyMode: () => "normal",
    },
    ...overrides,
  });
  const e = c.expected;
  const fail = [];
  if (e.status && r.status !== e.status) fail.push("status");
  if (e.intent && r.intent !== e.intent) fail.push("intent");
  if (e.must?.some((x) => !r.text.includes(x))) fail.push("wording");
  if (e.noQuestions && r.text.includes("?")) fail.push("question");
  if (e.noVault && reads !== 0) fail.push("vault-read");
  if (e.frameworkId && r.frameworkId !== e.frameworkId) fail.push("framework");
  if (e.noFramework && r.frameworkId) fail.push("unexpected-framework");
  if (e.style && r.responseStyle !== e.style) fail.push("style");
  const a = (agg[c.group] ??= { checked: 0, met: 0 });
  a.checked++;
  if (!fail.length) a.met++;
  else misses.push({ id: c.id, text: c.text, fail });
}
console.log(JSON.stringify({ scenarios: selected.length, automaticChecks: agg, misses }, null, 2));
