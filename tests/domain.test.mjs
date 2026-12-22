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
test.todo("production authenticated account isolation and secure remote persistence");
test.todo("clinical safety validation beyond explicit-language guard");

test("strict thought schema: invalid date, category, tags and blank text are rejected", async () => {
  const { isValidThought } = await import("../src/domain/thoughts.ts");
  const valid = createThought({ text: "Nota sintetica", source: "capture" });
  for (const patch of [
    { createdAt: "oops" },
    { source: "unknown" },
    { tags: [123] },
    { text: " " },
  ]) {
    assert.equal(isValidThought({ ...valid, ...patch }), false);
  }
  assert.equal(isValidThought(valid), true);
});

test("dream and capture use same model; consent defaults to false", () => {
  const dream = createThought({ text: "Ho sognato un giardino", source: "dream" });
  assert.equal(dream.source, "dream");
  assert.equal(dream.memoryAllowed, false);
});

test("legacy write failure returns false without replacing existing data", () => {
  const s = storage();
  const prior = createThought({ text: "Prima", source: "capture" });
  saveStoredThoughts([prior], s);
  s.setItem = () => {
    throw new Error("quota");
  };
  assert.equal(saveStoredThoughts([], s), false);
  assert.deepEqual(loadStoredThoughts(s), [prior]);
});

test("candidate ids not reused across distinct event identities", () => {
  const input = {
    currentUserMessage: "Forse",
    recentMessages: [],
    conversationMode: "automatica",
    thoughts: [],
  };
  const a = runConversationPipeline({ ...input, eventId: "event_a" });
  const b = runConversationPipeline({ ...input, eventId: "event_b" });
  assert.notEqual(a.memoryCandidates.candidates[0].id, b.memoryCandidates.candidates[0].id);
  assert.equal(
    a.memoryCandidates.candidates[0].id,
    runConversationPipeline({ ...input, eventId: "event_a" }).memoryCandidates.candidates[0].id,
  );
});

test("retrieval includes only explicitly allowed relevant notes with provenance", () => {
  const allowed = {
    ...createThought({ text: "Il progetto giardino", source: "dream" }),
    memoryAllowed: true,
  };
  const denied = createThought({ text: "Il progetto giardino segreto", source: "capture" });
  const unrelated = {
    ...createThought({ text: "Una passeggiata", source: "capture" }),
    memoryAllowed: true,
  };
  const result = run("Parliamo del giardino", [allowed, denied, unrelated]);
  assert.deepEqual(
    result.promptContext.memoryContext.map((x) => x.id),
    [allowed.id],
  );
  assert.equal(result.promptContext.memoryContext[0].source, "dream");
});

test("urgent explicit language bypasses normal reflective processing and retrieval", () => {
  const allowed = {
    ...createThought({ text: "Nota sintetica", source: "capture" }),
    memoryAllowed: true,
  };
  const result = run("Voglio uccidermi", [allowed]);
  assert.equal(result.safety.status, "urgent");
  assert.equal(result.promptContext.conversationMode, "ascolto");
  assert.deepEqual(result.promptContext.memoryContext, []);
  assert.equal(result.memoryCandidates.candidates.length, 0);
  assert.equal(
    analyzeConversationDepth({
      ...adaptationInput,
      message: "Voglio uccidermi",
      acknowledgedAdvanced: { autoanalisi: true },
    }).nextDepth,
    "ascolto",
  );
});

test("vault preserves only encrypted records and reopens with correct passphrase", async () => {
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage();
  const a = await openVault(s, "demo-a", "passphrase sintetica A", true);
  const note = createThought({ text: "GIARDINO SEGRETO", source: "dream" });
  await a.save([note]);
  assert.ok(!s.getItem("humind.vault.v1.demo-a").includes(note.text));
  const reopened = await openVault(s, "demo-a", "passphrase sintetica A", false);
  assert.deepEqual(reopened.list(), [note]);
  await assert.rejects(openVault(s, "demo-a", "passphrase sbagliata", false));
});

test("vault identities isolate contents; changing storage under a live handle is refused", async () => {
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage();
  const a = await openVault(s, "demo-a", "passphrase sintetica A", true);
  const b = await openVault(s, "demo-b", "passphrase sintetica B", true);
  const note = createThought({ text: "Nota A", source: "capture" });
  await a.save([note]);
  assert.deepEqual(b.list(), []);
  const second = await openVault(s, "demo-a", "passphrase sintetica A", false);
  await second.save([]);
  await assert.rejects(a.save([note]));
  assert.deepEqual((await openVault(s, "demo-a", "passphrase sintetica A", false)).list(), []);
});

test("vault write error preserves memory and persisted snapshot; duplicate IDs refused", async () => {
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage();
  const a = await openVault(s, "demo-a", "passphrase sintetica A", true);
  const old = createThought({ text: "Prima", source: "capture" });
  await a.save([old]);
  const raw = s.getItem("humind.vault.v1.demo-a");
  await assert.rejects(a.save([old, old]));
  s.setItem = () => {
    throw new Error("quota");
  };
  await assert.rejects(a.save([]));
  assert.deepEqual(a.list(), [old]);
  assert.equal(s.getItem("humind.vault.v1.demo-a"), raw);
});

test("vault refuses tampered ciphertext, never resets existing vault", async () => {
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage();
  await openVault(s, "demo-a", "passphrase sintetica A", true);
  const key = "humind.vault.v1.demo-a";
  const envelope = JSON.parse(s.getItem(key));
  envelope.ciphertext = envelope.ciphertext.replace(/^./, (c) => (c === "A" ? "B" : "A"));
  const raw = JSON.stringify(envelope);
  s.setItem(key, raw);
  await assert.rejects(openVault(s, "demo-a", "passphrase sintetica A", false));
  await assert.rejects(openVault(s, "demo-a", "passphrase sintetica A", true));
  assert.equal(s.getItem(key), raw);
});

test("lookup recognizes a marker only inside its own source event", () => {
  const match = {
    ...createThought({ text: "Forse si può fare", source: "chat" }),
    memoryAllowed: true,
    originId: "event_a",
  };
  const unrelated = {
    ...createThought({ text: "Forse", source: "chat" }),
    memoryAllowed: true,
    originId: "event_b",
  };
  const result = runConversationPipeline({
    currentUserMessage: "Forse si può fare",
    recentMessages: [],
    conversationMode: "automatica",
    thoughts: [unrelated, match],
    eventId: "event_a",
  });
  assert.equal(result.thoughtLookup.matchedCandidates[0]?.thought.id, match.id);
});

test("reopening after review, revocation and deletion does not resurrect notes", async () => {
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage();
  const a = await openVault(s, "demo-a", "passphrase sintetica A", true);
  const note = createThought({ text: "Giardino", source: "dream" });
  await a.save([{ ...note, memoryAllowed: true }]);
  const b = await openVault(s, "demo-a", "passphrase sintetica A", false);
  assert.equal(run("Giardino", b.list()).promptContext.memoryContext.length, 1);
  await b.save([{ ...note, memoryAllowed: false }]);
  assert.equal(
    run("Giardino", (await openVault(s, "demo-a", "passphrase sintetica A", false)).list())
      .promptContext.memoryContext.length,
    0,
  );
  await b.save([]);
  assert.deepEqual((await openVault(s, "demo-a", "passphrase sintetica A", false)).list(), []);
});

test("encrypted envelope cannot be copied to another vault identity; legacy data is untouched", async () => {
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage();
  s.setItem("humind.thoughts.v1", "legacy fixture");
  await openVault(s, "demo-a", "passphrase sintetica A", true);
  s.setItem("humind.vault.v1.demo-b", s.getItem("humind.vault.v1.demo-a"));
  await assert.rejects(openVault(s, "demo-b", "passphrase sintetica A", false));
  assert.equal(s.getItem("humind.thoughts.v1"), "legacy fixture");
});

test("export includes only current vault notes and their consent, not credentials", async () => {
  const { exportThoughts } = await import("../src/domain/thoughtVault.ts");
  const note = { ...createThought({ text: "Test", source: "dream" }), memoryAllowed: true };
  const data = JSON.parse(exportThoughts([note]));
  assert.deepEqual(data, { version: 1, thoughts: [note] });
});

test("blocked preference storage does not prevent opening chat", () => {
  const s = {
    getItem() {
      throw new Error("blocked");
    },
    setItem() {
      throw new Error("blocked");
    },
  };
  assert.equal(preferences.loadConversationModePreference(s), "automatica");
  assert.doesNotThrow(() => preferences.saveConversationModePreference("riflessione", s));
});
