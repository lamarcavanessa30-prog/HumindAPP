// Offline intake for the R3-A synthetic pilot. Never calls a model or ships in the app.
import { readFile, writeFile } from "node:fs/promises";
import { randomInt } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { pathToFileURL } from "node:url";
import { crossCases } from "./cross-ai-cases.mjs";
import { blindPack, corpusHash } from "./cross-ai-review.mjs";
import { selectCrossModelIds, toBlindCandidate, validateSemanticDraft } from "./generative-qa.mjs";
import { freeModel, minimumPauseMs } from "./cloud-model-adapter.mjs";

const assert = (condition) => {
  if (!condition) throw Error("Pilot evidence inconsistent: review blocked.");
};
const byId = new Map(crossCases.map((c) => [c.id, c]));
const validStatus = new Set(["valid", "invalid"]);
const failureStatus = new Set(["unavailable", "timeout", "cancelled"]);

// This plan does not authorize or send a single POST. Each future batch needs explicit approval.
export function balancedBenchmarkPlan() {
  const groups = new Map();
  for (const id of selectCrossModelIds(true)) {
    const group = byId.get(id).group;
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(id);
  }
  assert(groups.size === 5 && [...groups.values()].every((ids) => ids.length === 33));
  const batches = Array.from({ length: 33 }, (_, i) => [...groups.values()].map((ids) => ids[i]));
  assert(isDeepStrictEqual(batches[0], selectCrossModelIds()));
  return { corpusHash, batches, total: 165, release: "NOT_AUTHORIZED" };
}

export function inspectPilot(report, candidate, baseline) {
  const ids = selectCrossModelIds();
  assert(report?.source === "openrouter:" + freeModel);
  assert(report.corpusHash === corpusHash && report.release === "NOT_AUTHORIZED");
  assert(report.digest === null && report.minimumPauseMs === minimumPauseMs);
  assert(
    Array.isArray(report.results) &&
      isDeepStrictEqual(
        report.results.map((r) => r.id),
        ids,
      ),
  );
  const audit = report.transportAudit;
  assert(Array.isArray(audit) && audit.length <= 5);
  assert(report.catalogAudit?.model === freeModel);
  assert(["verified", "blocked", "not_checked"].includes(report.catalogAudit.status));
  if (audit.length) {
    assert(report.catalogAudit.status === "verified");
    assert(report.catalogAudit.promptPrice === 0 && report.catalogAudit.completionPrice === 0);
  }
  for (const [i, event] of audit.entries()) {
    assert(event.model === freeModel);
    assert(
      i === 0
        ? event.pauseSincePreviousMs === null
        : Number.isFinite(event.pauseSincePreviousMs) &&
            event.pauseSincePreviousMs >= minimumPauseMs,
    );
    assert(["received", "stopped"].includes(event.status));
    if (event.status === "received") {
      assert(event.httpStatus === 200 && event.cost === 0);
      assert(validStatus.has(report.results[i].status));
    } else {
      assert(i === audit.length - 1 && failureStatus.has(report.results[i].status));
    }
  }
  for (const [i, r] of report.results.entries()) {
    assert(r.quality === "NOT_REVIEWED" || (r.status === "cancelled" && r.quality === undefined));
    assert(i < audit.length || failureStatus.has(r.status));
    if (r.status !== "valid") {
      assert(r.draft === undefined);
      continue;
    }
    const d = r.draft;
    assert(audit[i]?.status === "received" && Array.isArray(d?.evidence));
    const reconstructed = validateSemanticDraft(byId.get(r.id), {
      evidence: d.evidence.map((e) => ({ quote: e.quote, role: e.proposedRole })),
      response: d.response,
      uncertain: d.uncertain,
    });
    // Re-derive spans from the original case: do not trust offsets from a report.
    assert(reconstructed && isDeepStrictEqual(d, reconstructed));
  }
  assert(isDeepStrictEqual(candidate, toBlindCandidate(report)));
  assert(baseline?.source === "HuMind-local-baseline" && baseline.corpusHash === corpusHash);
  assert(Array.isArray(baseline.results) && baseline.results.length === crossCases.length);
  const local = new Map(baseline.results.map((r) => [r.id, r.response]));
  assert(
    local.size === crossCases.length &&
      crossCases.every(
        (c) =>
          local.has(c.id) && typeof local.get(c.id) === "string" && local.get(c.id).length <= 2400,
      ),
  );
  const paired = {
    source: baseline.source,
    corpusHash,
    results: candidate.results.map(({ id }) => ({ id, response: local.get(id) })),
  };
  const sets = [blindPack(candidate), blindPack(paired)];
  if (randomInt(2)) sets.reverse();
  const valid = candidate.results.length;
  const complete = audit.length === 5 && valid === 5 && audit.every((a) => a.status === "received");
  return {
    summary: {
      attempted: audit.length,
      valid,
      missing: ids.length - valid,
      catalog: report.catalogAudit.status,
      allAttemptCostsDeclaredZero: audit.length > 0 && audit.every((a) => a.cost === 0),
      // A caller must separately compare the provider dashboard, not infer spend from JSON.
      dashboard: "NOT_VERIFIED",
      transport: complete ? "COMPLETE" : "INCOMPLETE",
      quality: "NOT_REVIEWED",
      release: "NOT_AUTHORIZED",
    },
    reviewPacks: sets.map((s) => s.pack),
    privateManifests: sets.map((s) => s.manifest),
  };
}

async function main() {
  const [cmd, ...args] = process.argv.slice(2);
  if (cmd === "plan" && args.length === 1) {
    await writeFile(args[0], JSON.stringify(balancedBenchmarkPlan(), null, 2), { flag: "wx" });
    return;
  }
  if (cmd !== "intake" || args.length !== 4)
    throw Error("Usage: plan NEW_FILE | intake REPORT CANDIDATE BASELINE NEW_PREFIX");
  const [report, candidate, baseline] = await Promise.all(
    args.slice(0, 3).map(async (p) => JSON.parse(await readFile(p, "utf8"))),
  );
  const result = inspectPilot(report, candidate, baseline);
  const files = [
    [".summary.json", result.summary],
    [".review-A.json", result.reviewPacks[0]],
    [".review-B.json", result.reviewPacks[1]],
    [".private-manifests.json", result.privateManifests],
  ];
  for (const [suffix, data] of files)
    await writeFile(args[3] + suffix, JSON.stringify(data, null, 2), { flag: "wx" });
  console.log(JSON.stringify(result.summary, null, 2));
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  main().catch(() => {
    console.error("Offline intake failed; no quality or release approval.");
    process.exitCode = 1;
  });
