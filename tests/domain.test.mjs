import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { test } from "node:test";

// The project uses extensionless TypeScript imports (bundler resolution).
// Resolve only relative .ts modules for the isolated Node 24 test process.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith(".") && context.parentURL) {
      const candidate = new URL(`${specifier}.ts`, context.parentURL);
      if (candidate.protocol === "file:" && existsSync(fileURLToPath(candidate))) {
        return nextResolve(candidate.href, context);
      }
    }
    return nextResolve(specifier, context);
  },
});

const f = await import("../src/domain/cognitivePipeline.fixtures.ts");
const { runConversationPipeline } = await import("../src/domain/conversationPipeline.ts");
const { validateMemoryPipeline } = await import("../src/domain/memoryPipelineValidation.ts");
const { NoopMemoryRepository } = await import("../src/domain/noopMemoryRepository.ts");
const { saveStoredThoughts, loadStoredThoughts } = await import("../src/domain/thoughtStorage.ts");
const { createThought } = await import("../src/domain/thoughts.ts");
const { analyzeConversationDepth } = await import("../src/domain/conversationAdaptation.ts");
const { createInsightPreview } = await import("../src/domain/insightPreview.ts");
const preferences = await import("../src/domain/conversationPreferences.ts");

const run = (text, thoughts = [], recentMessages = []) =>
  runConversationPipeline({
    currentUserMessage: text,
    recentMessages,
    conversationMode: "automatica",
    thoughts,
  });

function storage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
}

test("original pipeline fixture: all 18 expected values", () => {
  const actual = {
    currentUserMessage: f.promptComposerFixture.currentUserMessage,
    uncertaintyMarkerCount: f.cognitiveExtractionFixture.uncertaintyMarkers.length,
    memoryCandidateCount: f.memoryCandidateFixture.candidates.length,
    readyForReviewCount: f.memoryReviewGateFixture.readyForReview.length,
    matchedCandidateCount: f.thoughtLookupFixture.matchedCandidates.length,
    unmatchedCandidateCount: f.thoughtLookupFixture.unmatchedCandidates.length,
    memoryIntakeDraftCount: f.memoryIntakeDraftFixture.drafts.length,
    memoryEligibleCount: f.memoryEligibilityFixture.eligible.length,
    memoryRecordCount: f.memoryRecordFactoryFixture.records.length,
    memoryStorageDecisionCount: f.memoryStorageDecisionFixture.decisions.length,
    memoryStorageRequestCount: f.memoryStorageRequestFixture.requests.length,
    memoryRepositoryInputCount: f.memoryRepositoryInputFixture.inputs.length,
    memoryPersistencePlanCount: f.memoryPersistencePlanFixture.items.length,
    memoryPipelineValidationStatus: f.memoryPipelineValidationFixture.status,
    memoryPipelineValidationIssueCount: f.memoryPipelineValidationFixture.issues.length,
    memoryPipelineRecordReferencePreserved:
      f.memoryPipelineEndToEndValidationFixture.recordReferencePreserved,
    memoryPipelineDecisionReasonPreserved:
      f.memoryPipelineEndToEndValidationFixture.decisionReasonPreserved,
    memoryPipelineRepositoryInputPreserved:
      f.memoryPipelineEndToEndValidationFixture.repositoryInputPreserved,
  };
  assert.deepEqual(actual, f.cognitivePipelineExpectedFixture);
});

test("empty message produces no candidate or persistence plan", () => {
  const result = run(" ");
  assert.equal(result.memoryCandidates.candidates.length, 0);
  assert.equal(result.memoryPersistencePlan.items.length, 0);
});

test("noop repository never claims to persist a record", async () => {
  const result = run("Forse ho bisogno di tempo.");
  const save = await new NoopMemoryRepository().saveMemoryRecord(
    result.memoryRepositoryInput.inputs[0].input,
  );
  assert.equal(save.status, "noop");
  assert.equal(save.persisted, false);
});

test("pipeline validation rejects a missing storage request", () => {
  const result = run("Forse ho bisogno di tempo.");
  const validation = validateMemoryPipeline({
    ...result,
    memoryStorageRequest: { ...result.memoryStorageRequest, requests: [] },
  });
  assert.equal(validation.status, "invalid");
  assert.ok(validation.issues.some((issue) => issue.code === "missing_storage_request"));
});

test("synthetic thought roundtrips through storage", () => {
  const s = storage();
  const thought = createThought({ text: "  Nota sintetica  ", source: "chat", tags: ["Test"] });
  saveStoredThoughts([thought], s);
  assert.deepEqual(loadStoredThoughts(s), [thought]);
  assert.equal(thought.text, "Nota sintetica");
});

test("malformed JSON in storage falls back to empty", () => {
  const s = storage();
  s.getItem = () => "{";
  assert.deepEqual(loadStoredThoughts(s), []);
});

test("basic saved conversation mode roundtrips; invalid mode falls back", () => {
  const s = storage();
  preferences.saveConversationModePreference("riflessione", s);
  assert.equal(preferences.loadConversationModePreference(s), "riflessione");
  s.getItem = () => "invalid";
  assert.equal(preferences.loadConversationModePreference(s), "automatica");
});

test("insight preview reports only the current thought-count milestone", () => {
  const thought = createThought({ text: "Nota sintetica.", source: "chat" });
  assert.equal(createInsightPreview([]).status, "empty");
  assert.equal(createInsightPreview([thought]).status, "collecting");
  assert.equal(createInsightPreview([thought, thought, thought]).status, "ready");
});

const longReflective =
  "Mi chiedo perché nella mia famiglia ripensandoci sempre noto che quando incontro una relazione nel tempo ricordo anche il passato. ".repeat(
    5,
  );
const adaptationInput = {
  message: longReflective,
  recentUserMessages: [longReflective, longReflective, longReflective],
  currentDepth: "esplorazione",
};

test("automatic adaptation cannot activate advanced depth without session confirmation", () => {
  const result = analyzeConversationDepth(adaptationInput);
  assert.equal(result.suggestedDepth, "autoanalisi");
  assert.equal(result.nextDepth, "esplorazione");
});

test("automatic adaptation may enter advanced depth with explicit session confirmation", () => {
  const result = analyzeConversationDepth({
    ...adaptationInput,
    acknowledgedAdvanced: { autoanalisi: true },
  });
  assert.equal(result.nextDepth, "autoanalisi");
});

test("restored advanced preference requires fresh session confirmation", () => {
  assert.deepEqual(preferences.resolveRestoredConversationMode("autoanalisi"), {
    mode: "automatica",
    depth: "ascolto",
    pendingDepth: "autoanalisi",
  });
  assert.deepEqual(preferences.resolveRestoredConversationMode("specchio"), {
    mode: "automatica",
    depth: "ascolto",
    pendingDepth: "specchio",
  });
  assert.deepEqual(preferences.resolveRestoredConversationMode("riflessione"), {
    mode: "riflessione",
    depth: "riflessione",
    pendingDepth: null,
  });
  assert.deepEqual(preferences.resolveRestoredConversationMode("automatica"), {
    mode: "automatica",
    depth: "ascolto",
    pendingDepth: null,
  });
});

test("advanced authorization is per depth, not globally granted", () => {
  const result = analyzeConversationDepth({
    ...adaptationInput,
    acknowledgedAdvanced: { specchio: true },
  });
  assert.equal(result.nextDepth, "esplorazione");
});

// Known beta requirements: intentionally not represented as passing baseline checks.
// Implement these during the core sprint, then replace each TODO with an assertion.
test.todo("semantic extraction of explicit goals");
test.todo("urgent safety signals recognized by a dedicated safety gate");
test.todo("memory records have unique, stable identities across messages");
test.todo("authorized longitudinal memory is retrieved into prompt context");
test.todo("stored thought schema rejects invalid dates, sources and tags");
test.todo("memory lookup matches evidence to source beyond exact text coincidence");
test.todo("approved persistence protects sensitive content and isolates accounts");
test.todo("storage write failure is surfaced without data loss");
