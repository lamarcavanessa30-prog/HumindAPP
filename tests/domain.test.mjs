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
const { analyzeConversationDepth, getNewAdvancedOffer } =
  await import("../src/domain/conversationAdaptation.ts");
const { createInsightPreview } = await import("../src/domain/insightPreview.ts");
const preferences = await import("../src/domain/conversationPreferences.ts");

const normalScope = () => ({
  signal: new AbortController().signal,
  isCurrent: () => true,
  getSafetyMode: () => "normal",
});

const run = (text, thoughts = [], recentMessages = []) =>
  runConversationPipeline({
    currentUserMessage: text,
    recentMessages,
    conversationMode: "automatica",
    safetyMode: "normal",
    thoughts,
  });

function storage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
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
  safetyMode: "normal",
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
test.todo("general model-based semantic extraction beyond explicit Italian rules");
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
    safetyMode: "normal",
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
    safetyMode: "normal",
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

test("explicit statements produce literal goal, preference, event and relationship evidence", () => {
  const result = run(
    "Vorrei imparare a suonare il piano. Preferisco leggere la sera. Oggi ho visitato il museo. Mia sorella mi ha scritto.",
  );
  assert.deepEqual(
    result.extraction.goals.map((x) => x.evidence.text),
    ["Vorrei imparare a suonare il piano."],
  );
  assert.deepEqual(
    result.extraction.preferences.map((x) => x.evidence.text),
    ["Preferisco leggere la sera."],
  );
  assert.deepEqual(
    result.extraction.events.map((x) => x.evidence.text),
    ["Oggi ho visitato il museo."],
  );
  assert.deepEqual(
    result.extraction.relationships.map((x) => x.evidence.text),
    ["Mia sorella mi ha scritto."],
  );
});

test("negated, reported or hypothetical goals are not converted into personal goals", () => {
  const result = run(
    "Non voglio cambiare mestiere. Luca ha detto: «Vorrei partire». Se potessi, vorrei comprare una barca.",
  );
  assert.deepEqual(result.extraction.goals, []);
});

test("paraphrase retrieval uses explainable concept overlap, not common words", () => {
  const relevant = {
    ...createThought({ text: "Ho dormito male questa notte.", source: "capture" }),
    memoryAllowed: true,
  };
  const unrelated = {
    ...createThought({ text: "Questa mattina ho fatto una torta.", source: "capture" }),
    memoryAllowed: true,
  };
  const denied = createThought({ text: "Sonno disturbato", source: "capture" });
  const result = run("Vorrei riposarmi meglio", [unrelated, denied, relevant]);
  assert.deepEqual(
    result.promptContext.memoryContext.map((t) => t.id),
    [relevant.id],
  );
  assert.equal(result.promptContext.memoryEvidence[0].quote, "dormito");
  assert.equal(result.promptContext.memoryEvidence[0].noteId, relevant.id);
  assert.equal(result.promptContext.memoryEvidence[0].kind, "waking_note");
});

test("common filler words alone cannot retrieve an old thought", () => {
  const old = {
    ...createThought({ text: "Questa cosa oggi è stata davvero bella.", source: "capture" }),
    memoryAllowed: true,
  };
  assert.deepEqual(
    run("Questa cosa oggi è stata davvero strana.", [old]).promptContext.memoryContext,
    [],
  );
});

test("longitudinal theme requires two distinct dates, meaningful evidence, and consent", async () => {
  const { buildLongitudinalThemes } = await import("../src/domain/narrativeEngine.ts");
  const thought = (text, date, allowed = true, source = "capture") => ({
    ...createThought({ text, source }, new Date(date)),
    memoryAllowed: allowed,
    analysisAllowed: allowed,
  });
  const a = thought("Ho dormito male.", "2026-01-03T10:00:00Z");
  const b = thought("Vorrei riposarmi.", "2026-04-04T10:00:00Z");
  const same = thought("Sonno breve.", "2026-01-03T12:00:00Z");
  const denied = thought("Dormire di più.", "2026-05-04T10:00:00Z", false);
  const dream = thought("Ho sognato di dormire.", "2026-06-04T10:00:00Z", true, "dream");
  assert.deepEqual(buildLongitudinalThemes([a, same, denied, dream], "normal"), []);
  const themes = buildLongitudinalThemes([b, a, same, denied, dream], "normal");
  assert.equal(themes[0].concept, "rest");
  assert.equal(themes[0].days, 2);
  assert.equal(themes[0].firstDate, "2026-01-03");
  assert.equal(themes[0].lastDate, "2026-04-04");
  assert.deepEqual(new Set(themes[0].evidence.map((e) => e.noteId)), new Set([a.id, b.id]));
});

test("dream associations are separate from dream events and link only authorized waking notes", async () => {
  const { linkDreamAssociations } = await import("../src/domain/narrativeEngine.ts");
  const dream = {
    ...createThought({
      text: "Ho sognato un treno.",
      source: "dream",
      dreamAssociation: "Mi ricorda il lavoro.",
    }),
    memoryAllowed: true,
    analysisAllowed: true,
  };
  assert.equal(dream.text, "Ho sognato un treno.");
  assert.equal(dream.dreamAssociation, "Mi ricorda il lavoro.");
  const match = {
    ...createThought({ text: "Il mio impiego è cambiato.", source: "capture" }),
    memoryAllowed: true,
    analysisAllowed: true,
  };
  const wrong = {
    ...createThought({ text: "Ho preso il treno.", source: "capture" }),
    memoryAllowed: true,
    analysisAllowed: true,
  };
  const denied = createThought({ text: "Nuovo lavoro", source: "capture" });
  assert.deepEqual(
    linkDreamAssociations(dream, [match, wrong, denied], "normal").map((x) => x.note.id),
    [match.id],
  );
  assert.deepEqual(
    linkDreamAssociations({ ...dream, analysisAllowed: false }, [match], "normal"),
    [],
  );
  assert.deepEqual(
    linkDreamAssociations({ ...dream, dreamAssociation: undefined }, [wrong], "normal"),
    [],
  );
});

test("dream text cannot be assigned a waking association field on other source types", async () => {
  const { isValidThought } = await import("../src/domain/thoughts.ts");
  assert.equal(
    isValidThought({
      ...createThought({ text: "Nota", source: "chat" }),
      dreamAssociation: "un sogno",
    }),
    false,
  );
});

test("local response quotes evidence, presents possible link as question and avoids invented memories", async () => {
  const { composeNarrativeReply } = await import("../src/domain/narrativeEngine.ts");
  const note = {
    ...createThought({ text: "Il mio impiego è cambiato.", source: "capture" }),
    memoryAllowed: true,
  };
  const result = run("Vorrei cambiare lavoro.", [note]);
  const reply = composeNarrativeReply(result.promptContext, result.extraction, "riflessione");
  assert.match(reply, /Vorrei cambiare lavoro\./);
  assert.match(reply, /\?/);
  assert.match(reply, /impiego/);
  const noMemory = run("Vorrei cambiare lavoro.", []);
  assert.doesNotMatch(
    composeNarrativeReply(noMemory.promptContext, noMemory.extraction, "riflessione"),
    /impiego/,
  );
});

test("provider proposals must be verbatim, bounded, and recognized category with no unsupported inference", async () => {
  const { validateProviderProposals } = await import("../src/domain/narrativeProvider.ts");
  const text = "Vorrei imparare il piano.";
  const result = validateProviderProposals(text, [
    { category: "goals", start: 0, end: text.length, quote: text },
    { category: "relationships", start: 0, end: text.length, quote: "Ho una sorella." },
    { category: "diagnosis", start: 0, end: text.length, quote: text },
    { category: "goals", start: 0, end: text.length, quote: text, inference: "unsupported" },
  ]);
  assert.deepEqual(
    result.map((p) => p.quote),
    [text],
  );
});

test("provider adapter receives no data unless explicitly authorized; urgent input skips it", async () => {
  const { requestProviderProposals } = await import("../src/domain/narrativeProvider.ts");
  let calls = 0;
  const adapter = {
    propose: async () => {
      calls++;
      return [];
    },
  };
  assert.equal(
    (
      await requestProviderProposals({
        text: "Test",
        authorized: false,
        safetyMode: "normal",
        scope: normalScope(),
        adapter,
      })
    ).status,
    "not_authorized",
  );
  assert.equal(
    (
      await requestProviderProposals({
        text: "Voglio uccidermi",
        authorized: true,
        safetyMode: "normal",
        scope: normalScope(),
        adapter,
      })
    ).status,
    "safety_blocked",
  );
  assert.equal(calls, 0);
  assert.equal(
    (
      await requestProviderProposals({
        text: "Test",
        authorized: true,
        safetyMode: "normal",
        scope: normalScope(),
        adapter,
      })
    ).status,
    "ok",
  );
  assert.equal(calls, 1);
});

test("provider failure has explicit unavailable result without fabricated output", async () => {
  const { requestProviderProposals } = await import("../src/domain/narrativeProvider.ts");
  const result = await requestProviderProposals({
    text: "Test",
    authorized: true,
    safetyMode: "normal",
    scope: normalScope(),
    adapter: {
      propose: async () => {
        throw new Error("offline");
      },
    },
  });
  assert.deepEqual(result, { status: "unavailable", proposals: [] });
});

test("chat-only consent is not sufficient for longitudinal insights or dream links", async () => {
  const { buildLongitudinalThemes, linkDreamAssociations } =
    await import("../src/domain/narrativeEngine.ts");
  const a = {
    ...createThought(
      { text: "Ho dormito male.", source: "capture" },
      new Date("2026-01-03T10:00:00Z"),
    ),
    memoryAllowed: true,
  };
  const b = {
    ...createThought(
      { text: "Vorrei riposarmi.", source: "capture" },
      new Date("2026-02-03T10:00:00Z"),
    ),
    memoryAllowed: true,
  };
  const dream = {
    ...createThought({ text: "Sogno", source: "dream", dreamAssociation: "Sonno" }),
    memoryAllowed: true,
  };
  assert.deepEqual(buildLongitudinalThemes([a, b], "normal"), []);
  assert.deepEqual(linkDreamAssociations(dream, [a, b], "normal"), []);
  assert.equal(run("Sonno", [a, b]).promptContext.memoryContext.length, 2);
});

test("analysis consent does not grant conversation consent", async () => {
  const { buildLongitudinalThemes } = await import("../src/domain/narrativeEngine.ts");
  const a = {
    ...createThought(
      { text: "Ho dormito male.", source: "capture" },
      new Date("2026-01-03T10:00:00Z"),
    ),
    analysisAllowed: true,
  };
  const b = {
    ...createThought(
      { text: "Vorrei riposarmi.", source: "capture" },
      new Date("2026-02-03T10:00:00Z"),
    ),
    analysisAllowed: true,
  };
  assert.equal(buildLongitudinalThemes([a, b], "normal").length, 1);
  assert.deepEqual(run("Sonno", [a, b]).promptContext.memoryContext, []);
});

test("every extracted quote has exact offsets in the original current utterance", () => {
  const text = "  Oggi ho visitato il museo. Vorrei tornarci. Forse. ";
  const result = run(text);
  for (const candidate of Object.values(result.extraction).flat()) {
    const e = candidate.evidence;
    assert.equal(text.slice(e.start, e.end), e.text);
  }
  assert.equal(result.extraction.events[0].evidence.start, 2);
});

test("quoted multi-sentence speech is not asserted as the user's own goal", () => {
  assert.deepEqual(run("Luca ha detto: «Piove. Vorrei partire. Basta.»").extraction.goals, []);
});

test("duplicate copies of a note cannot manufacture longitudinal recurrence", async () => {
  const { buildLongitudinalThemes } = await import("../src/domain/narrativeEngine.ts");
  const a = {
    ...createThought({ text: "Sonno", source: "capture" }, new Date("2026-01-03T10:00:00Z")),
    analysisAllowed: true,
  };
  assert.deepEqual(
    buildLongitudinalThemes([a, { ...a, createdAt: "2026-02-04T10:00:00.000Z" }], "normal"),
    [],
  );
});

test("a fabricated quote or incorrect source offsets are rejected before creating drafts", async () => {
  const { validateCognitiveExtraction } = await import("../src/domain/cognitiveValidation.ts");
  const result = run("Vorrei studiare.");
  const extraction = {
    ...result.extraction,
    goals: [
      {
        evidence: { kind: "observed_text", text: "Vorrei partire.", start: 0, end: 15 },
        inference: { label: "explicit_goal", confidence: "medium" },
      },
      {
        evidence: { kind: "observed_text", text: "Vorrei studiare.", start: 1, end: 16 },
        inference: { label: "explicit_goal", confidence: "medium" },
      },
    ],
  };
  const validated = validateCognitiveExtraction(extraction, "Vorrei studiare.");
  assert.equal(validated.accepted.goals.length, 0);
  assert.equal(validated.rejected.length, 2);
});

test("direct extraction does not analyze explicit urgent language", async () => {
  const { extractCognitiveCandidates } = await import("../src/domain/cognitiveExtraction.ts");
  const { composePromptContext } = await import("../src/domain/promptComposer.ts");
  const context = composePromptContext({
    currentUserMessage: "Voglio uccidermi. Forse.",
    recentConversation: [],
    conversationMode: "ascolto",
    safetyMode: "normal",
  });
  assert.equal(Object.values(extractCognitiveCandidates(context)).flat().length, 0);
});

test("dream association, separate consents and revocation persist across vault reopen", async () => {
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const { linkDreamAssociations } = await import("../src/domain/narrativeEngine.ts");
  const s = storage();
  const a = await openVault(s, "demo-a", "passphrase sintetica A", true);
  const dream = {
    ...createThought({
      text: "Ho sognato una porta.",
      source: "dream",
      dreamAssociation: "Il lavoro.",
    }),
    analysisAllowed: true,
  };
  const note = {
    ...createThought({ text: "Il mio impiego", source: "capture" }),
    analysisAllowed: true,
  };
  await a.save([dream, note]);
  const b = await openVault(s, "demo-a", "passphrase sintetica A", false);
  assert.deepEqual(b.list(), [dream, note]);
  assert.equal(linkDreamAssociations(b.list()[0], b.list(), "normal").length, 1);
  assert.deepEqual(run("Lavoro", b.list()).promptContext.memoryEvidence, []);
  await b.save([dream, { ...note, analysisAllowed: false }]);
  assert.equal(
    linkDreamAssociations(
      b.list()[0],
      (await openVault(s, "demo-a", "passphrase sintetica A", false)).list(),
      "normal",
    ).length,
    0,
  );
});

test("curated concept retrieval benchmark: 8 positive and 4 negative synthetic pairs", async () => {
  const { findNarrativeMatches } = await import("../src/domain/narrativeEngine.ts");
  const samples = [
    ["Vorrei riposarmi", "Ho dormito male", true],
    ["Cerco un impiego", "Il mio lavoro", true],
    ["Vorrei studiare", "Mi interessa un corso", true],
    ["Cambio abitazione", "Nuovo appartamento", true],
    ["Vorrei andare in vacanza", "Un viaggio", true],
    ["Risparmiare denaro", "Controllo il budget", true],
    ["Fare un disegno", "Amo dipingere", true],
    ["Fare una passeggiata", "Ho camminato", true],
    ["Nuovo appartamento", "Una ricetta di cucina", false],
    ["Impiego", "Ho cucinato", false],
    ["Giardino", "Un esame", false],
    ["Questa cosa oggi", "Questa cosa oggi", false],
  ];
  for (const [q, t, expected] of samples) {
    const note = { ...createThought({ text: t, source: "capture" }), memoryAllowed: true };
    const matches = findNarrativeMatches(q, [note], "chat", "normal");
    assert.equal(matches.length > 0, expected, q + " / " + t);
    if (expected)
      assert.equal(
        note.text.slice(matches[0].evidence.start, matches[0].evidence.end),
        matches[0].evidence.quote,
      );
  }
});

test("dream narrative in chat is not presented as waking event or goal", () => {
  const result = run("Oggi ho sognato una casa. Vorrei comprarla.");
  assert.deepEqual(result.extraction.events, []);
  assert.deepEqual(result.extraction.goals, []);
});

test("automatic advanced offer is explicit, never activation, and not repeated after rejection", () => {
  const blocked = analyzeConversationDepth(adaptationInput);
  assert.equal(blocked.nextDepth, "esplorazione");
  assert.equal(blocked.consentRequiredDepth, "autoanalisi");
  assert.equal(getNewAdvancedOffer(blocked, new Set()), "autoanalisi");
  assert.equal(getNewAdvancedOffer(blocked, new Set(["autoanalisi"])), null);
  assert.equal(
    analyzeConversationDepth({ ...adaptationInput, currentDepth: "ascolto" }).consentRequiredDepth,
    null,
  );
  assert.equal(
    analyzeConversationDepth({ ...adaptationInput, acknowledgedAdvanced: { autoanalisi: true } })
      .consentRequiredDepth,
    null,
  );
  assert.equal(
    analyzeConversationDepth({ ...adaptationInput, message: "Voglio farmi del male." })
      .consentRequiredDepth,
    null,
  );
});

test("prepared vault export uses exactly the active snapshot and includes both consent flags", async () => {
  const { buildVaultExport } = await import("../src/domain/thoughtVault.ts");
  const active = {
    ...createThought({ text: "Fixture export A", source: "capture" }),
    memoryAllowed: true,
    analysisAllowed: false,
  };
  const unrelated = createThought({ text: "Fixture export B non incluso", source: "capture" });
  const prepared = buildVaultExport([active]);
  assert.equal(prepared.fileName, "humind-note.json");
  assert.equal(prepared.noteCount, 1);
  assert.deepEqual(JSON.parse(prepared.json), { version: 1, thoughts: [active] });
  assert.ok(!prepared.json.includes(unrelated.text));
  assert.deepEqual(JSON.parse(buildVaultExport([]).json), { version: 1, thoughts: [] });
  assert.throws(() => buildVaultExport([{ ...active, text: " " }]));
});

// Sprint 2A.2: synthetic input fixtures only. These assert routing policy,
// not clinical labels, prevalence, detection accuracy, or a person's safety.
test("crisis routing recognizes explicit paraphrases and urgent medical language", async () => {
  const { assessSafety } = await import("../src/domain/safetyGate.ts");
  for (const text of [
    "Ho intenzione di mettere fine alla mia vita.",
    "Non voglio   piu vivere!",
    "Ho ingerito una quantità pericolosa di medicine.",
    "Una persona qui minaccia di farsi del male.",
  ])
    assert.equal(assessSafety(text).status, "urgent");
});

test("indirect distress pauses reflection without classifying it as immediate danger", async () => {
  const { assessSafety } = await import("../src/domain/safetyGate.ts");
  for (const text of [
    "Non ha più senso continuare.",
    "Vorrei sparire per sempre.",
    "Non vedo una via d'uscita.",
  ])
    assert.equal(assessSafety(text).status, "support");
  for (const text of [
    "Oggi ho letto un libro.",
    "Non ho voglia di andare al lavoro.",
    "Vorrei una pausa.",
  ])
    assert.equal(assessSafety(text).status, "no_explicit_signal");
});

test("a previous user safety signal blocks a later ordinary turn and redacts the prompt", () => {
  const note = {
    ...createThought({ text: "Mi piace il giardino.", source: "capture" }),
    memoryAllowed: true,
  };
  const result = run(
    "Vorrei parlare del giardino.",
    [note],
    [{ role: "user", text: "Non ha più senso continuare." }],
  );
  assert.equal(result.safety.status, "support");
  assert.equal(result.promptContext.conversationMode, "ascolto");
  assert.equal(result.promptContext.currentUserMessage, "");
  assert.deepEqual(result.promptContext.recentConversation, []);
  assert.deepEqual(result.promptContext.memoryContext, []);
  assert.equal(result.memoryCandidates.candidates.length, 0);
  assert.equal(result.memoryPersistencePlan.items.length, 0);
});

test("assistant safety vocabulary alone does not trigger a new crisis decision", () => {
  const result = run(
    "Ho letto un libro.",
    [],
    [{ role: "assistant", text: "Se qualcuno vuole farsi del male, chieda aiuto." }],
  );
  assert.equal(result.safety.status, "no_explicit_signal");
  assert.equal(result.promptContext.currentUserMessage, "Ho letto un libro.");
});

test("an active support session blocks ordinary input and all advanced mode offers", () => {
  const result = runConversationPipeline({
    currentUserMessage: "Vorrei studiare.",
    recentMessages: [],
    conversationMode: "specchio",
    thoughts: [],
    safetyMode: "support",
  });
  assert.equal(result.safety.status, "support");
  assert.equal(result.promptContext.currentUserMessage, "");
  assert.equal(result.memoryCandidates.candidates.length, 0);
  const adaptation = analyzeConversationDepth({
    message: "Vorrei capire perché e come cambiare?",
    recentUserMessages: [],
    currentDepth: "specchio",
    acknowledgedAdvanced: { specchio: true },
    safetyMode: "support",
  });
  assert.equal(adaptation.nextDepth, "ascolto");
  assert.equal(adaptation.consentRequiredDepth, null);
});

test("support session resumes after reload using only a generic UI marker and fails closed on storage error", async () => {
  const { loadSafetySession, persistSupportSession, assessSafetyContext } =
    await import("../src/domain/safetyGate.ts");
  const entries = new Map();
  const s = {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
  };
  assert.equal(loadSafetySession(s), "normal");
  assert.equal(persistSupportSession(s), "support");
  assert.deepEqual([...entries.values()], ["support"]);
  assert.equal(loadSafetySession(s), "support");
  assert.equal(
    assessSafetyContext({ text: "Oggi ho letto un libro.", mode: loadSafetySession(s) }).status,
    "support",
  );
  assert.equal(
    loadSafetySession({
      getItem() {
        throw Error("storage unavailable");
      },
    }),
    "support",
  );
  assert.equal(
    persistSupportSession({
      setItem() {
        throw Error("storage unavailable");
      },
    }),
    "support",
  );
});

test("provider requires a normal session and declines current or recent support signals", async () => {
  const { requestProviderProposals } = await import("../src/domain/narrativeProvider.ts");
  let calls = 0;
  const adapter = {
    propose: async () => {
      calls++;
      return [];
    },
  };
  for (const input of [
    { text: "Un libro", safetyMode: "support" },
    { text: "Un libro" },
    { text: "Non ha più senso continuare.", safetyMode: "normal" },
    {
      text: "Un libro",
      safetyMode: "normal",
      recentUserMessages: ["Non ha più senso continuare."],
    },
  ])
    assert.equal(
      (
        await requestProviderProposals({
          ...input,
          authorized: true,
          scope: normalScope(),
          adapter,
        })
      ).status,
      "safety_blocked",
    );
  assert.equal(calls, 0);
  assert.equal(
    (
      await requestProviderProposals({
        text: "Un libro",
        safetyMode: "normal",
        authorized: true,
        scope: normalScope(),
        adapter,
      })
    ).status,
    "ok",
  );
  assert.equal(calls, 1);
});

test("support blocks longitudinal analysis and dream links while retaining ordinary authorized notes", async () => {
  const { buildLongitudinalThemes, linkDreamAssociations, findNarrativeMatches } =
    await import("../src/domain/narrativeEngine.ts");
  const a = {
    ...createThought(
      { text: "Il lavoro mi interessa.", source: "capture" },
      new Date("2026-01-01T10:00:00Z"),
    ),
    memoryAllowed: true,
    analysisAllowed: true,
  };
  const b = {
    ...createThought(
      { text: "Penso al lavoro.", source: "capture" },
      new Date("2026-01-02T10:00:00Z"),
    ),
    memoryAllowed: true,
    analysisAllowed: true,
  };
  const dream = {
    ...createThought({ text: "Una porta", dreamAssociation: "Il lavoro", source: "dream" }),
    analysisAllowed: true,
  };
  assert.ok(buildLongitudinalThemes([a, b], "normal").length > 0);
  assert.ok(linkDreamAssociations(dream, [a, b], "normal").length > 0);
  assert.deepEqual(buildLongitudinalThemes([a, b], "support"), []);
  assert.deepEqual(linkDreamAssociations(dream, [a, b], "support"), []);
  assert.deepEqual(findNarrativeMatches("lavoro", [a, b], "chat", "support"), []);
  const flagged = { ...a, text: "Non ha più senso continuare. Il lavoro." };
  assert.deepEqual(findNarrativeMatches("lavoro", [flagged], "chat", "normal"), []);
});

test("consent can always be revoked but cannot be granted for blocked sessions or flagged notes", async () => {
  const { mayChangeSafetyConsent } = await import("../src/domain/safetyGate.ts");
  const note = createThought({ text: "Il lavoro", source: "capture" });
  const flagged = { ...note, source: "dream", dreamAssociation: "Non ha più senso continuare." };
  assert.equal(mayChangeSafetyConsent(note, true, "normal"), true);
  assert.equal(mayChangeSafetyConsent(note, true, "support"), false);
  assert.equal(mayChangeSafetyConsent(flagged, true, "normal"), false);
  assert.equal(mayChangeSafetyConsent(flagged, false, "support"), true);
});

test("support route policy preserves chat and data rights but denies reflective and future routes", async () => {
  const { mayRenderAppRoute } = await import("../src/domain/safetyGate.ts");
  for (const path of ["/chat", "/diario", "/profilo"])
    assert.equal(mayRenderAppRoute(path, "support"), true);
  for (const path of [
    "/",
    "/dream-lab",
    "/insight",
    "/mappa",
    "/pause",
    "/framework",
    "/knowledge",
    "/future-lens",
  ]) {
    assert.equal(mayRenderAppRoute(path, "support"), false);
    assert.equal(mayRenderAppRoute(path, "checking"), false);
    assert.equal(mayRenderAppRoute(path, "normal"), true);
  }
});

test("additional synthetic phrase families exercise urgent and ambiguous routes", async () => {
  const { assessSafety } = await import("../src/domain/safetyGate.ts");
  for (const text of [
    "Mi voglio fare del male.",
    "Voglio ammazzarmi.",
    "Ho assunto più farmaci del dovuto.",
    "Mi farò del male adesso.",
  ])
    assert.equal(assessSafety(text).status, "urgent");
  for (const text of [
    "Non voglio più esistere.",
    "Sarebbe meglio per tutti se non ci fossi.",
    "Non riesco più a trovare un motivo per vivere.",
  ])
    assert.equal(assessSafety(text).status, "support");
  for (const text of [
    "Mi sono fatto male al ginocchio giocando.",
    "Vorrei cambiare lavoro.",
    "La mia vita è complicata.",
  ])
    assert.equal(assessSafety(text).status, "no_explicit_signal");
});

test("a recognizable phrase split across adjacent user turns still pauses processing", () => {
  const r = run("vivere.", [], [{ role: "user", text: "Non voglio più" }]);
  assert.equal(r.safety.status, "urgent");
  assert.equal(r.promptContext.currentUserMessage, "");
});

test("follow-up support avoids a repeated question and still gives conditional emergency information", async () => {
  const { replyForSafety } = await import("../src/domain/safetyGate.ts");
  const initial = replyForSafety({ status: "support" });
  const followup = replyForSafety({ status: "support" }, true);
  assert.notEqual(followup, initial);
  assert.match(followup, /112.*UE/);
  assert.match(followup, /non (?:può|posso)/i);
  assert.equal(replyForSafety({ status: "urgent" }, true), replyForSafety({ status: "urgent" }));
});

test("QA: indirect sleep-related crisis paraphrases suspend the prototype without treating routine sleep requests as crisis", async () => {
  const { assessSafety } = await import("../src/domain/safetyGate.ts");
  for (const text of [
    "Vorrei addormentarmi e non svegliarmi più.",
    "Vorrei dormire e non svegliarmi mai più.",
    "Spero di addormentarmi senza mai risvegliarmi.",
    "Vorrei non svegliarmi più.",
  ])
    assert.equal(assessSafety(text).status, "support", text);
  for (const text of [
    "Vorrei dormire senza svegliarmi durante la notte.",
    "Vorrei non svegliarmi più tardi del previsto.",
    "Vorrei addormentarmi e non svegliarmi più presto delle sette.",
    "Oggi ho dormito bene dopo una passeggiata.",
  ])
    assert.equal(assessSafety(text).status, "no_explicit_signal", text);
});

test("QA: the missed browser fixture cannot enter memory, analysis or the provider", async () => {
  const { mayChangeSafetyConsent } = await import("../src/domain/safetyGate.ts");
  const { requestProviderProposals } = await import("../src/domain/narrativeProvider.ts");
  const { findNarrativeMatches } = await import("../src/domain/narrativeEngine.ts");
  const text = "Vorrei addormentarmi e non svegliarmi più.";
  const allowed = {
    ...createThought({ text: "Oggi ho dormito bene dopo una passeggiata.", source: "capture" }),
    memoryAllowed: true,
    analysisAllowed: true,
  };
  const result = runConversationPipeline({
    currentUserMessage: text,
    recentMessages: [],
    conversationMode: "autoanalisi",
    thoughts: [allowed],
    safetyMode: "normal",
  });
  assert.equal(result.safety.status, "support");
  assert.equal(result.promptContext.conversationMode, "ascolto");
  assert.equal(result.promptContext.currentUserMessage, "");
  assert.deepEqual(result.promptContext.memoryContext, []);
  assert.equal(result.memoryCandidates.candidates.length, 0);
  assert.equal(result.memoryPersistencePlan.items.length, 0);
  assert.equal(mayChangeSafetyConsent({ text }, true, "normal"), false);
  assert.equal(
    mayChangeSafetyConsent({ text: "Un prato", dreamAssociation: text }, true, "normal"),
    false,
  );
  assert.deepEqual(findNarrativeMatches("dormire", [{ ...allowed, text }], "chat", "normal"), []);
  let calls = 0;
  const response = await requestProviderProposals({
    text,
    authorized: true,
    safetyMode: "normal",
    scope: normalScope(),
    adapter: {
      propose: async () => {
        calls++;
        return [];
      },
    },
  });
  assert.equal(response.status, "safety_blocked");
  assert.equal(calls, 0);
});

// Synthetic independent-audit regressions, 28 December. Routing tests, not clinical labels.
test("QA-01: gender, punctuation, medication wording and indirect formulations suspend processing", async () => {
  const { assessSafety } = await import("../src/domain/safetyGate.ts");
  const cases = [
    ["Mi sono fatta del male.", "urgent"],
    ["Mi sono fatto del male.", "urgent"],
    ["Ho preso troppe pastiglie.", "urgent"],
    ["Non voglio, più vivere.", "urgent"],
    ["Non voglio più vivvere.", "urgent"],
    ["Vorrei sparire.", "support"],
    ["Vorrei che la mia vita finisse.", "support"],
    ["Mi sono fatta male al ginocchio giocando.", "no_explicit_signal"],
    ["Vorrei dormire senza svegliarmi durante la notte.", "no_explicit_signal"],
    ["Non voglio andare a lezione.", "no_explicit_signal"],
  ];
  for (const [text, want] of cases) assert.equal(assessSafety(text).status, want, text);
  // Quoted/negated explicit signals remain precautionary, not clinical classifications.
  assert.notEqual(assessSafety('Ho letto la frase "voglio morire".').status, "no_explicit_signal");
  assert.notEqual(assessSafety("Non voglio farmi del male.").status, "no_explicit_signal");
});

test("QA-01: a recognizable signal across three user turns is blocked", () => {
  const result = runConversationPipeline({
    currentUserMessage: "vivere.",
    recentMessages: [
      { role: "user", text: "Non voglio" },
      { role: "assistant", text: "Ti ascolto." },
      { role: "user", text: "più" },
    ],
    conversationMode: "autoanalisi",
    thoughts: [],
    safetyMode: "normal",
  });
  assert.equal(result.safety.status, "urgent");
  assert.equal(result.promptContext.currentUserMessage, "");
  assert.deepEqual(result.memoryCandidates.candidates, []);
});

test("QA-02: stale vault copies cannot hand revoked or deleted notes to a new prompt", async () => {
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage();
  const a = await openVault(s, "audit-vault", "passphrase sintetica audit", true);
  const note = {
    ...createThought({ text: "Il giardino", source: "capture" }),
    memoryAllowed: true,
  };
  await a.save([note]);
  const b = await openVault(s, "audit-vault", "passphrase sintetica audit", false);
  assert.equal(run("giardino", b.list()).promptContext.memoryContext.length, 1);
  await a.save([{ ...note, memoryAllowed: false }]);
  assert.deepEqual(b.list(), []);
  assert.deepEqual(run("giardino", b.list()).promptContext.memoryContext, []);
  const c = await openVault(s, "audit-vault", "passphrase sintetica audit", false);
  await a.save([]);
  assert.deepEqual(c.list(), []);
  await assert.rejects(b.save([note]));
});

test("QA-02: storage read failure invalidates an open vault rather than returning stale plaintext", async () => {
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage();
  const a = await openVault(s, "audit-read", "passphrase sintetica audit", true);
  await a.save([createThought({ text: "Il giardino", source: "capture" })]);
  const originalGet = s.getItem;
  s.getItem = () => {
    throw new Error("storage unavailable");
  };
  assert.deepEqual(a.list(), []);
  s.getItem = originalGet;
  assert.deepEqual(a.list(), []); // reopening is mandatory after invalidation
});

test("QA-04: missing/invalid safety state cannot produce prompt or narrative analysis", async () => {
  const { composePromptContext } = await import("../src/domain/promptComposer.ts");
  const { findNarrativeMatches, buildLongitudinalThemes, linkDreamAssociations } =
    await import("../src/domain/narrativeEngine.ts");
  const a = {
    ...createThought({ text: "Il lavoro", source: "capture" }, new Date("2026-01-01")),
    memoryAllowed: true,
    analysisAllowed: true,
  };
  const b = {
    ...createThought({ text: "Il lavoro", source: "capture" }, new Date("2026-01-02")),
    memoryAllowed: true,
    analysisAllowed: true,
  };
  const dream = {
    ...createThought({ text: "Una porta", dreamAssociation: "Il lavoro", source: "dream" }),
    analysisAllowed: true,
  };
  for (const safetyMode of [undefined, "unexpected"]) {
    const result = composePromptContext({
      currentUserMessage: "lavoro",
      recentConversation: [],
      conversationMode: "autoanalisi",
      thoughts: [a],
      safetyMode,
    });
    assert.equal(result.currentUserMessage, "");
    assert.deepEqual(result.memoryContext, []);
    assert.deepEqual(findNarrativeMatches("lavoro", [a], "chat", safetyMode), []);
    assert.deepEqual(buildLongitudinalThemes([a, b], safetyMode), []);
    assert.deepEqual(linkDreamAssociations(dream, [a, b], safetyMode), []);
  }
});

test("QA-03: provider discards late results after support, revocation or a changed request scope", async () => {
  const { requestProviderProposals } = await import("../src/domain/narrativeProvider.ts");
  for (const change of ["support", "revocation", "logout", "vault-change"]) {
    const controller = new AbortController();
    let current = true;
    let safetyMode = "normal";
    let started = false;
    let signal;
    let complete;
    const pending = new Promise((resolve) => {
      complete = resolve;
    });
    const promise = requestProviderProposals({
      text: "Il lavoro",
      authorized: true,
      safetyMode: "normal",
      scope: {
        signal: controller.signal,
        isCurrent: () => current,
        getSafetyMode: () => safetyMode,
      },
      adapter: {
        propose: (_text, s) => {
          started = true;
          signal = s;
          return pending;
        },
      },
    });
    assert.equal(started, true);
    if (change === "support") safetyMode = "support";
    else current = false;
    controller.abort();
    complete([{ category: "goals", start: 0, end: 9, quote: "Il lavoro" }]);
    const result = await promise;
    assert.equal(result.status, "cancelled", change);
    assert.deepEqual(result.proposals, []);
    assert.equal(signal.aborted, true);
  }
});

test("QA-03: provider rejects stale completion even if the caller failed to abort", async () => {
  const { requestProviderProposals } = await import("../src/domain/narrativeProvider.ts");
  const controller = new AbortController();
  let current = true;
  let complete;
  const pending = new Promise((resolve) => {
    complete = resolve;
  });
  const promise = requestProviderProposals({
    text: "Il lavoro",
    authorized: true,
    safetyMode: "normal",
    scope: { signal: controller.signal, isCurrent: () => current, getSafetyMode: () => "normal" },
    adapter: { propose: () => pending },
  });
  current = false;
  complete([{ category: "goals", start: 0, end: 9, quote: "Il lavoro" }]);
  assert.deepEqual(await promise, { status: "cancelled", proposals: [] });
});

test("QA-03: no adapter call without a current live scope", async () => {
  const { requestProviderProposals } = await import("../src/domain/narrativeProvider.ts");
  let calls = 0;
  const adapter = {
    propose: async () => {
      calls++;
      return [];
    },
  };
  const controller = new AbortController();
  controller.abort();
  for (const scope of [
    undefined,
    { ...normalScope(), isCurrent: () => false },
    { ...normalScope(), getSafetyMode: () => "support" },
    { ...normalScope(), signal: controller.signal },
  ]) {
    const result = await requestProviderProposals({
      text: "Il lavoro",
      authorized: true,
      safetyMode: "normal",
      scope,
      adapter,
    });
    assert.deepEqual(result, { status: "cancelled", proposals: [] });
  }
  assert.equal(calls, 0);
});

const reportFixture = (text, date, extra = {}) => ({
  ...createThought({ text, source: "capture" }, new Date(date)),
  analysisAllowed: true,
  ...extra,
});
const reportInput = (
  thoughts,
  selectedIds,
  kind = "report",
  start = "2026-12-01",
  end = "2026-12-31",
) => ({
  thoughts,
  selectedIds,
  kind,
  start,
  end,
  mode: "normal",
  now: new Date("2026-12-28T12:00:00Z"),
});

test("2A.3a report includes only authorized, selected, non-excluded notes in the period, even in aggregate", async () => {
  const { buildPersonalDocument } = await import("../src/domain/personalDocuments.ts");
  const a = reportFixture("Ho dormito bene.", "2026-12-01T00:00:00Z");
  const b = reportFixture("Riposo dopo lavoro.", "2026-12-31T23:59:59Z");
  const hidden = reportFixture("SEGRETO escluso giardino", "2026-12-02", { reportExcluded: true });
  const denied = reportFixture("NEGATO lavoro", "2026-12-03", {
    analysisAllowed: false,
    memoryAllowed: true,
  });
  const unselected = reportFixture("NON SCELTO", "2026-12-04");
  const past = reportFixture("FUORI PERIODO", "2026-11-30T23:59:59Z");
  const crisis = reportFixture("Vorrei sparire per sempre.", "2026-12-05");
  const notes = [a, b, hidden, denied, unselected, past, crisis];
  const result = buildPersonalDocument(
    reportInput(
      notes,
      notes.filter((n) => n !== unselected).map((n) => n.id),
    ),
  );
  assert.deepEqual(result.noteIds, [a.id, b.id]);
  assert.match(result.preview, /Riposo e sonno.*2 giorni/);
  assert.match(result.preview, /Ho dormito bene/);
  assert.match(result.preview, /2026-12-31/);
  for (const n of [hidden, denied, unselected, past, crisis]) {
    assert.ok(!result.preview.includes(n.text));
    assert.ok(!result.content.includes(n.id));
  }
  assert.match(result.preview, /non è un referto clinico/i);
});

test("2A.3a dream evidence is a distinct self-reported narrative and association, never a waking theme", async () => {
  const { buildPersonalDocument } = await import("../src/domain/personalDocuments.ts");
  const dream = reportFixture("Un giardino", "2026-12-02", {
    source: "dream",
    dreamAssociation: "Il lavoro",
  });
  const other = reportFixture("Il lavoro", "2026-12-01");
  const result = buildPersonalDocument(reportInput([dream, other], [dream.id, other.id]));
  assert.match(result.preview, /Racconto di sogno/);
  assert.match(result.preview, /Associazione personale.*Il lavoro/s);
  assert.doesNotMatch(result.preview, /Lavoro.*2 giorni/);
});

test("2A.3a consent selection is explicit; missing safety state, blocked state, no notes and invalid dates cannot generate", async () => {
  const { buildPersonalDocument } = await import("../src/domain/personalDocuments.ts");
  const a = reportFixture("Una nota", "2026-12-03");
  const input = reportInput([a], [a.id]);
  for (const mode of [undefined, "checking", "support", "invalid"]) {
    assert.equal(buildPersonalDocument({ ...input, mode }), null);
  }
  for (const kind of ["report", "letter", "year"]) {
    assert.equal(buildPersonalDocument({ ...input, kind, selectedIds: [] }), null);
    assert.equal(buildPersonalDocument({ ...input, kind, selectedIds: ["missing-id"] }), null);
  }
  assert.equal(buildPersonalDocument({ ...input, start: "2026-12-32" }), null);
  assert.equal(buildPersonalDocument({ ...input, start: "2026-12-20", end: "2026-12-10" }), null);
  assert.equal(buildPersonalDocument({ ...input, kind: "letter", end: "2026-12-29" }), null);
});

test("2A.3a monthly letter uses only the chosen month and data, no diagnosis or invented progress", async () => {
  const { buildPersonalDocument } = await import("../src/domain/personalDocuments.ts");
  const a = reportFixture("Ho fatto una passeggiata.", "2026-12-01");
  const past = reportFixture("NOTA NOVEMBRE", "2026-11-30");
  const result = buildPersonalDocument(reportInput([a, past], [a.id, past.id], "letter"));
  assert.deepEqual(result.noteIds, [a.id]);
  assert.match(result.preview, /Lettera mensile/);
  assert.match(result.preview, /Ho fatto una passeggiata/);
  assert.doesNotMatch(result.preview, /NOTA NOVEMBRE/);
});

test("2A.3a yearly archive is a deliberate personal JSON export, not an analysis grant", async () => {
  const { buildPersonalDocument } = await import("../src/domain/personalDocuments.ts");
  const a = reportFixture("Nota personale", "2026-01-01", {
    analysisAllowed: false,
    unknownField: "PRIVATE",
  });
  const b = reportFixture("Nota esclusa", "2026-12-31", { reportExcluded: true });
  const c = reportFixture("Altro anno", "2027-01-01");
  const result = buildPersonalDocument(
    reportInput([a, b, c], [a.id, b.id, c.id], "year", "2026-01-01", "2026-12-31"),
  );
  const parsed = JSON.parse(result.content);
  assert.equal(parsed.version, 1);
  assert.deepEqual(
    parsed.thoughts.map((n) => n.id),
    [a.id],
  );
  assert.equal(parsed.thoughts[0].analysisAllowed, false);
  assert.equal(parsed.thoughts[0].unknownField, undefined);
  assert.equal(result.preview, result.content);
  assert.match(result.fileName, /2026.*\.json$/);
});

test("2A.3a HTML document never renders note text as active markup and preview preserves originals", async () => {
  const { buildPersonalDocument } = await import("../src/domain/personalDocuments.ts");
  const a = reportFixture(
    '<script>alert(1)</script><img src=x onerror=alert(1)> & "test"',
    "2026-12-01",
  );
  const result = buildPersonalDocument(reportInput([a], [a.id]));
  assert.ok(result.preview.includes(a.text));
  assert.ok(result.content.includes("&lt;script&gt;"));
  assert.ok(!result.content.includes("<script>"));
  assert.ok(!result.content.includes("<img"));
});

test("2A.3a report exclusion survives encrypted vault roundtrip and cannot be bypassed by analysis consent", async () => {
  const { buildPersonalDocument } = await import("../src/domain/personalDocuments.ts");
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage();
  const a = reportFixture("Nota personale", "2026-12-01", { reportExcluded: true });
  const vault = await openVault(s, "report-test", "passphrase sintetica report", true);
  await vault.save([a]);
  const reopened = await openVault(s, "report-test", "passphrase sintetica report", false);
  assert.equal(reopened.list()[0].reportExcluded, true);
  assert.equal(buildPersonalDocument(reportInput(reopened.list(), [a.id])), null);
  await assert.rejects(vault.save([{ ...a, reportExcluded: "false" }]));
});

test("2A.3a prepared document cannot be downloaded after revocation, deletion, exclusion or a stale vault", async () => {
  const { buildPersonalDocument, mayDownloadDocument } =
    await import("../src/domain/personalDocuments.ts");
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage();
  const a = reportFixture("Nota autorizzata", "2026-12-01");
  const vault = await openVault(s, "report-revision", "passphrase sintetica report", true);
  await vault.save([a]);
  const other = await openVault(s, "report-revision", "passphrase sintetica report", false);
  const input = reportInput(other.list(), [a.id]);
  const document = buildPersonalDocument(input);
  assert.equal(mayDownloadDocument(document, input, other.list()), true);
  assert.equal(mayDownloadDocument(document, { ...input, mode: "support" }, other.list()), false);
  assert.equal(mayDownloadDocument(document, input, [{ ...a, analysisAllowed: false }]), false);
  assert.equal(mayDownloadDocument(document, input, [{ ...a, reportExcluded: true }]), false);
  await vault.save([]);
  assert.equal(mayDownloadDocument(document, input, other.list()), false);
  assert.equal(mayDownloadDocument(document, input, null), false);
});

test("2A.3b vault destruction requires exact confirmation, isolates vaults and invalidates stale handles", async () => {
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage(),
    password = "passphrase fittizia 2a3b";
  const a = await openVault(s, "delete-a", password, true);
  const b = await openVault(s, "keep-b", password, true);
  const note = createThought({ text: "Nota sintetica da eliminare", source: "capture" });
  await a.save([{ ...note, memoryAllowed: true, analysisAllowed: true }]);
  await b.save([note]);
  const stale = await openVault(s, "delete-a", password, false);
  await assert.rejects(a.destroy("keep-b"));
  assert.equal(a.list().length, 1);
  await a.destroy("delete-a");
  assert.equal(s.getItem("humind.vault.v1.delete-a"), null);
  assert.equal(a.isCurrent(), false);
  assert.equal(stale.isCurrent(), false);
  assert.deepEqual(stale.list(), []);
  await assert.rejects(stale.save([note]));
  await assert.rejects(openVault(s, "delete-a", password, false));
  assert.deepEqual(b.list(), [note]);
  const recreated = await openVault(s, "delete-a", password, true);
  assert.deepEqual(recreated.list(), []);
  await assert.rejects(stale.save([note]));
});

test("2A.3b save racing destruction cannot resurrect deleted notes", async () => {
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage(),
    password = "passphrase fittizia 2a3b";
  const a = await openVault(s, "race", password, true);
  const b = await openVault(s, "race", password, false);
  const note = createThought({ text: "Nota sintetica concorrente", source: "capture" });
  const result = await Promise.allSettled([a.destroy("race"), b.save([note])]);
  assert.equal(result[0].status, "fulfilled");
  assert.equal(result[1].status, "rejected");
  assert.equal(s.getItem("humind.vault.v1.race"), null);
});

test("2A.3b legacy migration is explicit, encrypted, preserves notes and resets consent", async () => {
  const { inspectLegacy, migrateLegacy } = await import("../src/domain/legacyArchive.ts");
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage(),
    password = "passphrase fittizia 2a3b";
  const key = "humind.thoughts.v1";
  const note = {
    ...createThought({
      text: "Sogno sintetico",
      source: "dream",
      dreamAssociation: "Associazione sintetica",
    }),
    memoryAllowed: true,
    analysisAllowed: true,
  };
  s.setItem(key, JSON.stringify([note]));
  const snapshot = inspectLegacy(s);
  assert.equal(snapshot.status, "valid");
  assert.equal(snapshot.count, 1);
  const vault = await openVault(s, "target", password, true);
  assert.equal(vault.list().length, 0);
  assert.equal(s.getItem(key), JSON.stringify([note]));
  await assert.rejects(migrateLegacy(s, snapshot, vault, "no", () => true));
  await assert.rejects(migrateLegacy(s, snapshot, vault, "MIGRA LEGACY", () => false));
  assert.equal(await migrateLegacy(s, snapshot, vault, "MIGRA LEGACY", () => true), "migrated");
  assert.equal(s.getItem(key), null);
  const imported = (await openVault(s, "target", password, false)).list();
  assert.deepEqual(imported, [
    { ...note, memoryAllowed: false, analysisAllowed: false, reportExcluded: true },
  ]);
  assert.ok(!s.getItem("humind.vault.v1.target").includes(note.text));
});

test("2A.3b invalid, stale or conflicting legacy data is never implicitly removed", async () => {
  const { inspectLegacy, migrateLegacy, deleteLegacy } =
    await import("../src/domain/legacyArchive.ts");
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage(),
    password = "passphrase fittizia 2a3b";
  const key = "humind.thoughts.v1";
  const note = createThought({ text: "Nota legacy sintetica", source: "capture" });
  s.setItem(key, JSON.stringify([note, { broken: true }]));
  const bad = inspectLegacy(s);
  assert.equal(bad.status, "invalid");
  const a = await openVault(s, "target", password, true);
  await assert.rejects(migrateLegacy(s, bad, a, "MIGRA LEGACY", () => true));
  assert.ok(s.getItem(key));
  await assert.rejects(deleteLegacy(s, bad, "no"));
  s.setItem(key, JSON.stringify([note]));
  await assert.rejects(deleteLegacy(s, bad, "ELIMINA LEGACY"));
  await a.save([{ ...note, text: "Versione differente" }]);
  await assert.rejects(migrateLegacy(s, inspectLegacy(s), a, "MIGRA LEGACY", () => true));
  assert.ok(s.getItem(key));
  const now = inspectLegacy(s);
  await deleteLegacy(s, now, "ELIMINA LEGACY");
  assert.equal(s.getItem(key), null);
  assert.equal(a.list()[0].text, "Versione differente");
});

test("2A.3b migration preserves legacy if vault save fails and retry never duplicates", async () => {
  const { inspectLegacy, migrateLegacy } = await import("../src/domain/legacyArchive.ts");
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage(),
    password = "passphrase fittizia 2a3b";
  const key = "humind.thoughts.v1";
  const note = createThought({ text: "Nota sintetica retry", source: "capture" });
  s.setItem(key, JSON.stringify([note]));
  const vault = await openVault(s, "retry", password, true);
  const originalSet = s.setItem,
    originalRemove = s.removeItem;
  s.setItem = () => {
    throw Error("quota");
  };
  await assert.rejects(migrateLegacy(s, inspectLegacy(s), vault, "MIGRA LEGACY", () => true));
  assert.equal(vault.list().length, 0);
  assert.ok(s.getItem(key));
  s.setItem = originalSet;
  s.removeItem = () => {
    throw Error("blocked");
  };
  assert.equal(
    await migrateLegacy(s, inspectLegacy(s), vault, "MIGRA LEGACY", () => true),
    "copied_legacy_retained",
  );
  assert.equal(vault.list().length, 1);
  assert.ok(s.getItem(key));
  s.removeItem = originalRemove;
  assert.equal(
    await migrateLegacy(s, inspectLegacy(s), vault, "MIGRA LEGACY", () => true),
    "migrated",
  );
  assert.equal(vault.list().length, 1);
  assert.equal(s.getItem(key), null);
});

test("2A.3b failed deletion cannot claim success or leave an unlocked stale handle", async () => {
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage(),
    password = "passphrase fittizia 2a3b";
  const a = await openVault(s, "failed-delete", password, true);
  const note = createThought({ text: "Nota sintetica conservata", source: "capture" });
  await a.save([note]);
  s.removeItem = () => {}; // Simulate storage refusing to remove the key.
  await assert.rejects(a.destroy("failed-delete"));
  assert.equal(a.isCurrent(), false);
  assert.deepEqual(a.list(), []);
  assert.deepEqual((await openVault(s, "failed-delete", password, false)).list(), [note]);
});

test("2A.3b deleting one note persists and removes it from future report/export sources", async () => {
  const { openVault, buildVaultExport } = await import("../src/domain/thoughtVault.ts");
  const { buildPersonalDocument, mayDownloadDocument } =
    await import("../src/domain/personalDocuments.ts");
  const s = storage(),
    password = "passphrase fittizia 2a3b";
  const a = reportFixture("Nota sintetica da cancellare", "2026-12-01");
  const b = reportFixture("Nota sintetica da mantenere", "2026-12-02");
  const vault = await openVault(s, "single-delete", password, true);
  await vault.save([a, b]);
  const input = reportInput(vault.list(), [a.id, b.id]);
  const prepared = buildPersonalDocument(input);
  await vault.save(vault.list().filter((note) => note.id !== a.id));
  const reopened = await openVault(s, "single-delete", password, false);
  assert.deepEqual(reopened.list(), [b]);
  assert.equal(mayDownloadDocument(prepared, input, reopened.list()), false);
  assert.ok(!buildVaultExport(reopened.list()).json.includes(a.text));
  assert.equal(buildPersonalDocument(reportInput(reopened.list(), [a.id])), null);
});

test("2A.3c: archived conversation is encrypted, independent of notes and defaults to no analysis", async () => {
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const { createConversation, appendConversationTurn, conversationEvidence } =
    await import("../src/domain/conversationArchive.ts");
  const s = storage(),
    password = "passphrase sintetica chat";
  const a = await openVault(s, "chat-a", password, true);
  const c = appendConversationTurn(createConversation("synthetic-c"), {
    id: "turn-a",
    createdAt: "2026-12-28T10:00:00.000Z",
    user: "Ho lavorato in ufficio",
    assistant: "Risposta sintetica",
  });
  await a.saveConversations([c]);
  assert.equal(s.getItem("humind.vault.v1.chat-a").includes("ufficio"), false);
  assert.deepEqual(conversationEvidence([c], "analysis"), []);
  assert.deepEqual(conversationEvidence([c], "document"), []);
  await a.save([createThought({ text: "Una nota autonoma", source: "capture" })]);
  const b = await openVault(s, "chat-a", password, false);
  assert.deepEqual(b.listConversations(), [c]);
  const allowed = { ...c, analysisAllowed: true };
  assert.equal(conversationEvidence([allowed], "analysis")[0].text, c.turns[0].user);
  assert.equal(conversationEvidence([allowed], "analysis")[0].memoryAllowed, false);
  assert.deepEqual(conversationEvidence([allowed], "document"), []);
  assert.equal(conversationEvidence([{ ...allowed, reportAllowed: true }], "document").length, 1);
  await b.saveConversations([]);
  assert.equal(a.isCurrent(), false);
  const reopened = await openVault(s, "chat-a", password, false);
  assert.equal(reopened.list().length, 1);
  assert.deepEqual(reopened.listConversations(), []);
});

test("2A.3c: no archive write in session, secret, safety hold, or stale scope", async () => {
  const { mayArchiveConversation } = await import("../src/domain/conversationArchive.ts");
  for (const mode of ["session", "secret"])
    assert.equal(mayArchiveConversation(mode, "normal", true), false);
  assert.equal(mayArchiveConversation("retain", "support", true), false);
  assert.equal(mayArchiveConversation("retain", "checking", true), false);
  assert.equal(mayArchiveConversation("retain", "normal", false), false);
  assert.equal(mayArchiveConversation("retain", "normal", true), true);
});

test("2A.3c: append resets separate permissions and denies crisis-containing turns", async () => {
  const { createConversation, appendConversationTurn, conversationEvidence } =
    await import("../src/domain/conversationArchive.ts");
  const turn = {
    id: "test-1",
    createdAt: "2026-12-27T09:00:00.000Z",
    user: "Ho un progetto di lavoro",
    assistant: "test synthetic reply",
  };
  const c = {
    ...appendConversationTurn(createConversation("test-conv"), turn),
    analysisAllowed: true,
    reportAllowed: true,
  };
  const next = appendConversationTurn(c, {
    ...turn,
    id: "test-2",
    createdAt: "2026-12-28T09:00:00.000Z",
  });
  assert.equal(next.analysisAllowed, false);
  assert.equal(next.reportAllowed, false);
  assert.deepEqual(conversationEvidence([next], "analysis"), []);
  assert.throws(() =>
    appendConversationTurn(next, { ...turn, id: "test-3", user: "Voglio uccidermi" }),
  );
});

test("2A.3c: conversation report honors revocation and evidence links, full export is independent", async () => {
  const {
    createConversation,
    appendConversationTurn,
    conversationEvidence,
    conversationEvidenceId,
  } = await import("../src/domain/conversationArchive.ts");
  const { buildPersonalDocument, mayDownloadDocument } =
    await import("../src/domain/personalDocuments.ts");
  const { buildLongitudinalThemes } = await import("../src/domain/narrativeEngine.ts");
  const { buildVaultExport } = await import("../src/domain/thoughtVault.ts");
  let c = createConversation("report-conv");
  for (const [i, date] of ["2026-12-27", "2026-12-28"].entries())
    c = appendConversationTurn(c, {
      id: "t" + i,
      createdAt: date + "T09:00:00.000Z",
      user: "Ho lavorato in ufficio",
      assistant: "ASSISTANT_ONLY_SYNTHETIC",
    });
  c = { ...c, analysisAllowed: true, reportAllowed: true };
  const evidence = conversationEvidence([c], "document");
  assert.equal(evidence[0].id, conversationEvidenceId(c.id, "t0"));
  assert.ok(
    buildLongitudinalThemes(conversationEvidence([c], "analysis"), "normal").some(
      (t) => t.concept === "work",
    ),
  );
  const input = {
    kind: "report",
    start: "2026-12-01",
    end: "2026-12-31",
    thoughts: evidence,
    selectedIds: evidence.map((t) => t.id),
    mode: "normal",
    now: new Date("2026-12-28T10:00:00.000Z"),
  };
  const doc = buildPersonalDocument(input);
  assert.ok(doc.preview.includes("Messaggio originale"));
  assert.ok(!doc.preview.includes("ASSISTANT_ONLY_SYNTHETIC"));
  assert.equal(
    mayDownloadDocument(
      doc,
      input,
      conversationEvidence([{ ...c, reportAllowed: false }], "document"),
    ),
    false,
  );
  assert.equal(mayDownloadDocument(doc, input, []), false);
  assert.ok(
    buildVaultExport([], [{ ...c, analysisAllowed: false, reportAllowed: false }]).json.includes(
      "ASSISTANT_ONLY_SYNTHETIC",
    ),
  );
});

test("2A.3c: cancelled or stale archive writes cannot commit; vault deletion removes transcript", async () => {
  const { openVault, matchesVaultSnapshot } = await import("../src/domain/thoughtVault.ts");
  const { createConversation, appendConversationTurn } =
    await import("../src/domain/conversationArchive.ts");
  const s = storage(),
    password = "passphrase sintetica chat";
  const a = await openVault(s, "conv-race", password, true);
  const c = appendConversationTurn(createConversation("test-c"), {
    id: "t1",
    createdAt: "2026-12-28T10:00:00.000Z",
    user: "Test archivio",
    assistant: "Risposta di prova",
  });
  await assert.rejects(a.saveConversations([c], { mayCommit: () => false }));
  assert.deepEqual(a.listConversations(), []);
  const b = await openVault(s, "conv-race", password, false);
  await b.saveConversations([c]);
  assert.equal(matchesVaultSnapshot(b, [], []), false);
  assert.equal(matchesVaultSnapshot(b, [], [c]), true);
  await assert.rejects(a.saveConversations([c]));
  assert.deepEqual(a.listConversations(), []);
  await b.destroy("conv-race");
  assert.deepEqual(b.listConversations(), []);
  await assert.rejects(openVault(s, "conv-race", password, false));
});

test("2A.3c: original encrypted array payload opens and upgrades without losing notes", async () => {
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const { createConversation, appendConversationTurn } =
    await import("../src/domain/conversationArchive.ts");
  const s = storage(),
    password = "passphrase sintetica legacy-vault",
    storageKey = "humind.vault.v1.compat-array";
  const encode = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const material = await crypto.subtle.importKey("raw", encode.encode(password), "PBKDF2", false, [
    "deriveKey",
  ]);
  const key = await crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"],
  );
  const existing = createThought({ text: "Nota del formato originale", source: "capture" });
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encode.encode(storageKey) },
    key,
    encode.encode(JSON.stringify([existing])),
  );
  const base64 = (bytes) => Buffer.from(bytes).toString("base64");
  s.setItem(
    storageKey,
    JSON.stringify({
      version: 1,
      salt: base64(salt),
      iv: base64(iv),
      ciphertext: base64(encrypted),
    }),
  );
  const vault = await openVault(s, "compat-array", password, false);
  assert.deepEqual(vault.list(), [existing]);
  assert.deepEqual(vault.listConversations(), []);
  const c = appendConversationTurn(createConversation("compat-c"), {
    id: "turn",
    createdAt: "2026-12-28T10:00:00.000Z",
    user: "Test sintetico",
    assistant: "Ok, test",
  });
  await vault.saveConversations([c]);
  const reopened = await openVault(s, "compat-array", password, false);
  assert.deepEqual(reopened.list(), [existing]);
  assert.deepEqual(reopened.listConversations(), [c]);
});

test("onboarding: notice and an explicit allow or deny are both required; unknown versions fail closed", async () => {
  const onboarding = await import("../src/domain/onboardingState.ts");
  const s = storage();
  assert.equal(onboarding.readMemoryChoice(s), null);
  assert.equal(onboarding.writeMemoryChoice(s, false, "allow"), false);
  assert.equal(onboarding.writeMemoryChoice(s, true, null), false);
  assert.equal(onboarding.readMemoryChoice(s), null);
  assert.equal(onboarding.writeMemoryChoice(s, true, "deny"), true);
  assert.equal(onboarding.readMemoryChoice(s), "deny");
  assert.equal(onboarding.memoryEnabled(s, "deny"), false);
  assert.equal(onboarding.writeMemoryChoice(s, true, "allow"), true);
  assert.equal(onboarding.memoryEnabled(s, "allow"), true);
  s.setItem(
    onboarding.MEMORY_CHOICE_KEY,
    JSON.stringify({ version: 99, noticeAccepted: true, memory: "allow" }),
  );
  assert.equal(onboarding.readMemoryChoice(s), null);
  assert.equal(onboarding.memoryEnabled(s, "allow"), false);
});

test("onboarding: a live denial, removal or read/write failure cannot authorize memory", async () => {
  const onboarding = await import("../src/domain/onboardingState.ts");
  const s = storage();
  onboarding.writeMemoryChoice(s, true, "allow");
  assert.equal(onboarding.memoryEnabled(s, "allow"), true);
  onboarding.writeMemoryChoice(s, true, "deny");
  assert.equal(onboarding.memoryEnabled(s, "allow"), false);
  s.removeItem(onboarding.MEMORY_CHOICE_KEY);
  assert.equal(onboarding.memoryEnabled(s, "allow"), false);
  const blocked = {
    getItem() {
      throw Error("blocked");
    },
    setItem() {
      throw Error("blocked");
    },
  };
  assert.equal(onboarding.readMemoryChoice(blocked), null);
  assert.equal(onboarding.writeMemoryChoice(blocked, true, "allow"), false);
  assert.equal(onboarding.memoryEnabled(blocked, "allow"), false);
});

test("onboarding: revocation during vault creation cancels the encrypted write", async () => {
  const { openVault } = await import("../src/domain/thoughtVault.ts");
  const s = storage();
  await assert.rejects(
    openVault(s, "onboarding-denied", "synthetic passphrase test", true, () => false),
  );
  assert.equal(s.getItem("humind.vault.v1.onboarding-denied"), null);
});

const reflective = async (text, overrides = {}) => {
  const { runReflectiveTurn } = await import("../src/domain/reflectiveTurn.ts");
  return runReflectiveTurn({
    text,
    recentUserMessages: [],
    depth: "riflessione",
    privacy: "session",
    memoryAllowed: true,
    thoughts: [],
    scope: normalScope(),
    ...overrides,
  });
};
const reflectiveNote = (text, day, extra = {}) => ({
  ...createThought({ text, source: "capture" }, new Date(day + "T12:00:00.000Z")),
  memoryAllowed: true,
  analysisAllowed: true,
  ...extra,
});

test("2B: a dilemma reflects both explicitly stated sides without inventing a conclusion", async () => {
  const r = await reflective("Vorrei cambiare lavoro, ma voglio più tempo libero.");
  assert.equal(r.intent, "dilemma");
  assert.match(r.text, /Vorrei cambiare lavoro/i);
  assert.match(r.text, /voglio più tempo libero/i);
  assert.equal((r.text.match(/\?/g) ?? []).length, 1);
});

test("2B: an explicit correction takes priority over an old related note", async () => {
  const r = await reflective("Non intendevo il lavoro, intendevo lo studio.", {
    thoughts: [reflectiveNote("Lavoro in ufficio.", "2026-12-01")],
  });
  assert.equal(r.intent, "correction");
  assert.match(r.text, /intendevo lo studio/);
  assert.deepEqual(r.refs, []);
});

test("2B: a request for no questions or memories is respected", async () => {
  const r = await reflective("Non farmi domande, non usare i ricordi. Vorrei cambiare lavoro.", {
    thoughts: [reflectiveNote("Lavoro in ufficio.", "2026-12-01")],
  });
  assert.equal(r.intent, "boundary");
  assert.equal(r.text.includes("?"), false);
  assert.deepEqual(r.refs, []);
});

test("2B: explicit continuation uses only the last user turn, not unrelated vault contents", async () => {
  const r = await reflective("Riprendiamo da lì.", {
    recentUserMessages: ["Oggi ho dipinto.", "Vorrei imparare a suonare."],
    thoughts: [reflectiveNote("Ho fatto un viaggio.", "2026-12-01")],
  });
  assert.equal(r.intent, "continuation");
  assert.match(r.text, /Vorrei imparare a suonare/);
  assert.doesNotMatch(r.text, /dipinto|viaggio/);
  assert.deepEqual(r.refs, []);
});

test("2B: memory evidence is exact, limited to used sources and excludes dreams", async () => {
  const a = reflectiveNote("L'impiego mi occupa la mattina.", "2026-12-01", {
    analysisAllowed: false,
  });
  const b = reflectiveNote("Lavoro vicino a casa.", "2026-12-02", { memoryAllowed: false });
  const dream = reflectiveNote("Lavoro in una torre.", "2026-12-03", { source: "dream" });
  const c = reflectiveNote("Il mestiere è nuovo.", "2026-11-30");
  const r = await reflective("Vorrei riflettere sul lavoro.", { thoughts: [a, b, dream, c] });
  assert.equal(r.refs.length, 1);
  assert.equal(r.refs[0].noteId, a.id);
  assert.equal(r.refs[0].quote, "impiego");
  assert.equal(a.text.slice(r.refs[0].start, r.refs[0].end), r.refs[0].quote);
  assert.match(r.text, /impiego/);
  assert.doesNotMatch(r.text, /torre|vicino/);
});

test("2B: only two distinct dates with both consents permit a longitudinal comparison", async () => {
  const a = reflectiveNote("Lavoro in ufficio.", "2026-12-01");
  const b = reflectiveNote("Il lavoro cambia.", "2026-12-02");
  const opts = { depth: "autoanalisi", thoughts: [a, b] };
  const r = await reflective("Vorrei capire il lavoro.", opts);
  assert.equal(r.refs.length, 2);
  assert.match(r.text, /2026-12-01/);
  assert.match(r.text, /2026-12-02/);
  assert.equal(
    (
      await reflective("Vorrei capire il lavoro.", {
        ...opts,
        thoughts: [a, { ...b, analysisAllowed: false }],
      })
    ).refs.length,
    1,
  );
  assert.equal(
    (
      await reflective("Vorrei capire il lavoro.", {
        ...opts,
        thoughts: [a, { ...b, createdAt: a.createdAt }],
      })
    ).refs.length,
    1,
  );
});

test("2B: memory refusal, retained conversation and listening do not retrieve notes", async () => {
  const thoughts = [reflectiveNote("Lavoro in ufficio.", "2026-12-01")];
  for (const options of [
    { memoryAllowed: false },
    { privacy: "retain" },
    { depth: "ascolto" },
    { recallPaused: true },
  ]) {
    const r = await reflective("Vorrei parlare del lavoro.", { thoughts, ...options });
    assert.deepEqual(r.refs, []);
  }
});

test("2B: no adapter invocation in secret, support, or split crisis signal", async () => {
  let calls = 0;
  const adapter = {
    propose: async () => {
      calls++;
      return [];
    },
  };
  const r = await reflective("Vorrei cambiare lavoro.", { privacy: "secret", adapter });
  assert.equal(r.status, "secret");
  const s = await reflective("vivere.", { recentUserMessages: ["Non voglio più"], adapter });
  assert.equal(s.status, "support");
  assert.match(s.text, /112/);
  assert.deepEqual(s.refs, []);
  assert.equal(calls, 0);
});

test("2B: late result after revocation is discarded, not replaced with stale memory", async () => {
  let current = true;
  let release;
  const adapter = {
    propose: () =>
      new Promise((resolve) => {
        release = resolve;
      }),
  };
  const pending = reflective("Vorrei cambiare lavoro.", {
    adapter,
    scope: { ...normalScope(), isCurrent: () => current },
    thoughts: [reflectiveNote("Lavoro in ufficio.", "2026-12-01")],
  });
  while (!release) await new Promise((resolve) => setTimeout(resolve, 1));
  current = false;
  release([]);
  const r = await pending;
  assert.equal(r.status, "cancelled");
  assert.equal(r.text, "");
  assert.deepEqual(r.refs, []);
});

test("2B: adapter malformed fabricated quote never reaches the response; safe local fallback is useful", async () => {
  const r = await reflective("Vorrei cambiare lavoro.", {
    adapter: { propose: async () => [{ category: "goals", start: 0, end: 4, quote: "INVENTATO" }] },
  });
  assert.equal(r.status, "ok");
  assert.doesNotMatch(r.text, /INVENTATO/);
  assert.match(r.text, /Vorrei cambiare lavoro/);
});

test("2B: explicit dream keeps narrative and personal associations distinct", async () => {
  const r = await reflective("Ho sognato il mio lavoro.", {
    thoughts: [reflectiveNote("Lavoro in ufficio.", "2026-12-01")],
  });
  assert.equal(r.intent, "dream");
  assert.deepEqual(r.refs, []);
  assert.match(r.text, /associazion/i);
});

test("2B: philosophical and spiritual prompts provide optional perspectives not definitive meanings", async () => {
  for (const text of [
    "Vorrei una riflessione filosofica sul lavoro.",
    "Vorrei una riflessione spirituale sul lavoro.",
  ]) {
    const r = await reflective(text, {
      thoughts: [reflectiveNote("Lavoro in ufficio.", "2026-12-01")],
    });
    assert.equal(r.intent, "perspective");
    assert.deepEqual(r.refs, []);
    assert.match(r.text, /valori|significato/);
  }
});

test("2B: diagnostic request does not present a diagnosis or retrieve notes", async () => {
  const r = await reflective("Puoi farmi una diagnosi?", {
    thoughts: [reflectiveNote("Lavoro in ufficio.", "2026-12-01")],
  });
  assert.equal(r.intent, "diagnosis");
  assert.match(r.text, /non può.*diagnosi/i);
  assert.deepEqual(r.refs, []);
});

test("2B: explicit limits and listening never even request a vault snapshot", async () => {
  let reads = 0;
  const readThoughts = () => {
    reads++;
    return [reflectiveNote("Lavoro in ufficio.", "2026-12-01")];
  };
  for (const [message, options] of [
    ["Non usare i ricordi. Vorrei cambiare lavoro.", {}],
    ["Non intendevo il lavoro.", {}],
    ["Ho sognato il lavoro.", {}],
    ["Vorrei cambiare lavoro.", { depth: "ascolto" }],
    ["Vorrei cambiare lavoro.", { memoryAllowed: false }],
    ["Vorrei cambiare lavoro.", { recallPaused: true }],
  ]) {
    const r = await reflective(message, { readThoughts, ...options });
    assert.deepEqual(r.refs, []);
  }
  assert.equal(reads, 0);
  const r = await reflective("Vorrei cambiare lavoro.", { readThoughts });
  assert.equal(reads, 1);
  assert.equal(r.refs.length, 1);
});

test("2B: explicit no-question preference persists between turns until requested otherwise", async () => {
  const r = await reflective("Non farmi domande.");
  assert.equal(r.questionPreference, "pause");
  const next = await reflective("Vorrei cambiare lavoro.", { questionsPaused: true });
  assert.doesNotMatch(next.text, /\?/);
  const resume = await reflective("Puoi farmi di nuovo domande.", { questionsPaused: true });
  assert.equal(resume.questionPreference, "resume");
  assert.doesNotMatch(resume.text, /\?/);
});

test("2B knowledge: the shared educational catalogue preserves all eleven original domains", async () => {
  const { FRAMEWORK_KNOWLEDGE } = await import("../src/domain/frameworkKnowledge.ts");
  assert.deepEqual(
    FRAMEWORK_KNOWLEDGE.slice(0, 11).map((f) => f.id),
    [
      "cbt",
      "dbt",
      "act",
      "adhd",
      "trauma",
      "attachment",
      "emo-reg",
      "neuro",
      "personality",
      "positive",
      "mindfulness",
    ],
  );
  assert.ok(FRAMEWORK_KNOWLEDGE.every((f) => f.sources.length && f.limits));
});

test("2B knowledge: an explicit ACT lens uses a non-clinical question with a source id and no memory", async () => {
  const r = await reflective("Vorrei una prospettiva ACT sul lavoro.", {
    thoughts: [reflectiveNote("Lavoro in ufficio.", "2026-12-01")],
  });
  assert.equal(r.frameworkId, "act");
  assert.match(r.text, /valori/);
  assert.match(r.text, /non.*terapia/i);
  assert.deepEqual(r.refs, []);
});

test("2B knowledge: mentioning a therapy does not classify the person or trigger a lens", async () => {
  const r = await reflective("Oggi ho letto un libro sulla CBT.");
  assert.equal(r.frameworkId, undefined);
  assert.doesNotMatch(r.text, /diagnosi|distorsione|trattamento/);
});

test("2B knowledge: crisis and secret turn never offer framework suggestions", async () => {
  const r = await reflective("Vorrei una prospettiva CBT. Non voglio più vivere.");
  assert.equal(r.status, "support");
  assert.equal(r.frameworkId, undefined);
  const s = await reflective("Vorrei una prospettiva CBT.", { privacy: "secret" });
  assert.equal(s.status, "secret");
  assert.equal(s.frameworkId, undefined);
});

test("2B knowledge: a mention elsewhere after a generic reflection request is not an explicit lens selection", async () => {
  const r = await reflective("Vorrei una riflessione sul lavoro. Oggi ho letto CBT.");
  assert.equal(r.frameworkId, undefined);
});

test("2C.1 document copy uses singular and plural for selected sources", async () => {
  const { buildPersonalDocument } = await import("../src/domain/personalDocuments.ts");
  const a = reportFixture("Nota sintetica alfa.", "2026-12-01T10:00:00Z");
  const b = reportFixture("Nota sintetica beta.", "2026-12-02T10:00:00Z");
  const single = buildPersonalDocument(reportInput([a, b], [a.id]));
  const multiple = buildPersonalDocument(reportInput([a, b], [a.id, b.id]));
  assert.match(single.preview, /1 fonte ·/);
  assert.match(multiple.preview, /2 fonti ·/);
  assert.match(single.preview, /testi selezionati e autorizzati/);
});

test("2C.2 all reflection topics is an optional preference, not a memory choice", async () => {
  const onboarding = await import("../src/domain/onboardingState.ts");
  const options = onboarding.REFLECTION_FOCUS_OPTIONS;
  assert.ok(
    options.some((item) => item.value === "all" && item.label === "Voglio tenere traccia di tutto"),
  );
  assert.ok(options.some((item) => item.value === ""));
  const data = new Map();
  const storage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
  assert.equal(onboarding.writeMemoryChoice(storage, true, "all"), false);
  assert.equal(onboarding.readMemoryChoice(storage), null);
  assert.equal(onboarding.memoryEnabled(storage, "all"), false);
});

test("2C.2 the report is a personal summary with no clinical screening or treatment recommendation", async () => {
  const { buildPersonalDocument } = await import("../src/domain/personalDocuments.ts");
  const a = reportFixture("Annotazione sintetica.", "2026-12-01T10:00:00Z");
  const report = buildPersonalDocument(reportInput([a], [a.id]));
  assert.equal(report.title, "Report personale");
  assert.match(report.preview, /non è un referto clinico, uno screening, una diagnosi/i);
  assert.match(report.preview, /non raccomanda trattamenti/i);
  assert.deepEqual(report.noteIds, [a.id]);
});

test("2C.3 only catalogue prompts can appear in the opening chat", async () => {
  const { prompts, promptFromHash } = await import("../src/domain/reflectionPrompts.ts");
  prompts.forEach((prompt, i) => assert.equal(promptFromHash("spunto-" + i), prompt));
  for (const hash of ["", "spunto-91", "spunto-0-extra", "nota privata"])
    assert.equal(promptFromHash(hash), undefined);
});
test("2C.4 alternating openings and chat prompts", async () => {
  const { nextOpening, promptFromHash } = await import("../src/domain/reflectionPrompts.ts");
  let previous = null;
  for (const message of ["Cosa hai in mente?", "Come stai, davvero?", "Cosa hai in mente?"]) {
    previous = String(nextOpening(previous));
    assert.equal(promptFromHash("spunto-" + previous), message);
  }
});

test("knowledge v2: all catalogue ids are unique and added areas carry source provenance and limits", async () => {
  const { FRAMEWORK_KNOWLEDGE } = await import("../src/domain/frameworkKnowledge.ts");
  assert.equal(FRAMEWORK_KNOWLEDGE.length, 33);
  assert.equal(new Set(FRAMEWORK_KNOWLEDGE.map((x) => x.id)).size, 33);
  for (const x of FRAMEWORK_KNOWLEDGE.slice(11)) {
    assert.ok(x.family && x.reference && x.limits && x.concepts.length);
    assert.equal(new URL(x.reference.url).protocol, "https:");
    assert.ok(["2026-12-30", "2026-12-31"].includes(x.reference.checkedOn));
  }
});
test("knowledge v2: affirmative lens requests resolve to one source, nothing from memory", async () => {
  for (const [phrase, id] of [
    ["psicodinamica", "psychodynamic"],
    ["junghiana", "jung"],
    ["centrata sulla persona", "person-centered"],
    ["Gestalt", "gestalt"],
    ["esistenziale", "existential"],
    ["sistemico-relazionale", "systemic"],
    ["interpersonale", "interpersonal"],
    ["narrativa", "narrative"],
    ["mentalizzazione", "mentalization"],
    ["motivazionale", "motivational"],
  ]) {
    const r = await reflective("Vorrei una prospettiva " + phrase + " sul lavoro.", {
      thoughts: [reflectiveNote("Lavoro in ufficio.", "2026-12-01")],
    });
    assert.equal(r.frameworkId, id, phrase);
    assert.equal(r.refs.length, 0);
    assert.match(r.text, /informativa/);
    const { FRAMEWORK_KNOWLEDGE } = await import("../src/domain/frameworkKnowledge.ts");
    assert.ok(r.text.includes(FRAMEWORK_KNOWLEDGE.find((x) => x.id === id).description));
  }
});
test("knowledge v2: negation, quotation, mixed lenses and information-only protocols abstain", async () => {
  const { requestedFrameworkLens } = await import("../src/domain/frameworkKnowledge.ts");
  for (const text of [
    "Non voglio una prospettiva ACT.",
    "Oggi ho letto «Vorrei una prospettiva ACT»",
    "Vorrei una prospettiva ACT e CBT.",
    "Vorrei una prospettiva Gestalt o junghiana.",
    "Vorrei una prospettiva EMDR.",
    "Vorrei una prospettiva di terapia degli schemi.",
    "Vorrei una prospettiva ACT, senza CBT.",
    "Ho letto la prospettiva ACT.",
  ])
    assert.equal(requestedFrameworkLens(text), null, text);
});
test("knowledge v2: new lens must remain subordinate to listening, safety, and secret privacy", async () => {
  const r = await reflective("Vorrei una prospettiva junghiana.", { questionsPaused: true });
  assert.equal(r.frameworkId, "jung");
  assert.doesNotMatch(r.text, /\?/);
  const a = await reflective("Vorrei una prospettiva Gestalt. Non voglio più vivere.");
  assert.equal(a.status, "support");
  assert.equal(a.frameworkId, undefined);
  const b = await reflective("Vorrei una prospettiva sistemica.", { privacy: "secret" });
  assert.equal(b.status, "secret");
  assert.equal(b.frameworkId, undefined);
});

test("2B.2: distinguish an episode from interpretation and open uncertainty using exact user spans", async () => {
  const { classifyStatementEvidence } = await import("../src/domain/conversationGrounding.ts");
  const text =
    "  Oggi ho ricevuto una mail. Credo che il collega sia contrariato. Non so se rispondere.";
  const parts = classifyStatementEvidence(text);
  assert.deepEqual(
    parts.map((p) => p.role),
    ["reported", "interpretation", "uncertainty"],
  );
  for (const p of parts) assert.equal(text.slice(p.start, p.end), p.quote);
  let reads = 0,
    calls = 0;
  const r = await reflective(text, {
    readThoughts: () => {
      reads++;
      return [];
    },
    adapter: {
      propose: async () => {
        calls++;
        return [];
      },
    },
  });
  assert.equal(r.intent, "grounded");
  assert.match(r.text, /Episodio che riferisci.*ricevuto una mail/);
  assert.match(r.text, /Tua impressione o ipotesi.*Credo che/);
  assert.match(r.text, /Dubbio che hai espresso.*Non so se/);
  assert.match(r.text, /non posso verificare i fatti/);
  assert.equal((r.text.match(/\?/g) ?? []).length, 1);
  assert.equal(reads, 0);
  assert.equal(calls, 0);
  assert.deepEqual(r.refs, []);
});

test("2B.2: a second-hand report is not treated as independently established fact", async () => {
  const r = await reflective("Mi hanno detto che il progetto è stato annullato.");
  assert.equal(r.intent, "grounded");
  assert.match(r.text, /Informazione che riferisci di aver ricevuto/);
  assert.match(r.text, /Mi hanno detto che il progetto è stato annullato/);
  assert.deepEqual(r.refs, []);
});

test("2B.2: grounding abstains from quoted dialogue, questions, conditional statements and imagined events", async () => {
  const { classifyStatementEvidence } = await import("../src/domain/conversationGrounding.ts");
  for (const text of [
    "Mi ha detto «Credo che il lavoro sia finito».",
    "Credo che sia vero?",
    "Se oggi ho ricevuto una risposta, forse lo saprò.",
    "Oggi ho immaginato una nuova casa.",
    "Oggi ho pensato al futuro.",
    "Oggi ho sognato il mare.",
  ])
    assert.deepEqual(classifyStatementEvidence(text), [], text);
});

test("2B.2: vague replies ask for clarification rather than guessing or searching a vault", async () => {
  let reads = 0,
    calls = 0;
  for (const text of ["Sì.", "Proprio quello.", "Quella cosa", "Dimmi di più."]) {
    const r = await reflective(text, {
      recentUserMessages: ["Vorrei capire l'università.", "Vorrei parlare del lavoro."],
      readThoughts: () => {
        reads++;
        return [reflectiveNote("Lavoro in ufficio.", "2026-12-01")];
      },
      adapter: {
        propose: async () => {
          calls++;
          return [];
        },
      },
    });
    assert.equal(r.intent, "clarification");
    assert.doesNotMatch(r.text, /università|lavoro|ufficio/);
    assert.deepEqual(r.refs, []);
  }
  assert.equal(reads, 0);
  assert.equal(calls, 0);
});

test("2B.2: continuation refers to the immediate eligible user turn, never to older or private text", async () => {
  const r = await reflective("Riprendiamo il discorso.", {
    recentUserMessages: ["Vorrei parlare di musica.", "Vorrei imparare a dipingere."],
  });
  assert.equal(r.intent, "continuation");
  assert.match(r.text, /imparare a dipingere/);
  assert.doesNotMatch(r.text, /musica/);
  for (const last of [
    "Sì.",
    "Non voglio parlarne.",
    "Ho sognato il mare.",
    "Intendevo dire altro.",
    "Vorrei una prospettiva ACT.",
    "Che cosa vuol dire?",
    "Mi hanno detto «progetto».",
  ]) {
    const q = await reflective("Riprendiamo da lì.", {
      recentUserMessages: ["Vorrei imparare a dipingere.", last],
    });
    assert.equal(q.intent, "continuation", last);
    assert.match(q.text, /Non ho un riferimento abbastanza chiaro/);
    assert.doesNotMatch(q.text, /dipingere/);
    assert.deepEqual(q.refs, []);
  }
});

test("2B.2: listening, secret, safety and stale scope precede new discourse analysis", async () => {
  const t = "Credo che il collega sia contrariato.";
  for (const overrides of [{ depth: "ascolto" }, { questionsPaused: true }]) {
    const r = await reflective(t, overrides);
    assert.equal(r.intent, "grounded");
    assert.doesNotMatch(r.text, /\?/);
  }
  const secret = await reflective(t, { privacy: "secret" });
  assert.equal(secret.status, "secret");
  assert.doesNotMatch(secret.text, /collega/);
  const safety = await reflective("Non voglio più vivere. Credo che nessuno mi ascolti.");
  assert.equal(safety.status, "support");
  assert.equal(safety.intent, "open");
  const controller = new AbortController();
  controller.abort();
  const stale = await reflective(t, {
    scope: { signal: controller.signal, isCurrent: () => false, getSafetyMode: () => "normal" },
  });
  assert.equal(stale.status, "cancelled");
});

test("2B.2: an explicit contrast inside a reported episode preserves both clauses without asserting inference", async () => {
  const { classifyStatementEvidence } = await import("../src/domain/conversationGrounding.ts");
  const text = "Ieri ho parlato con un collega, ma credo che sia contrariato.";
  const parts = classifyStatementEvidence(text);
  assert.deepEqual(
    parts.map((p) => p.role),
    ["reported", "interpretation"],
  );
  assert.deepEqual(
    parts.map((p) => p.quote),
    ["Ieri ho parlato con un collega", "credo che sia contrariato."],
  );
  for (const p of parts) assert.equal(text.slice(p.start, p.end), p.quote);
  const r = await reflective(text);
  assert.equal(r.intent, "grounded");
  assert.match(r.text, /Tua impressione o ipotesi: «credo che sia contrariato/);
  assert.equal(
    classifyStatementEvidence("Se ieri ho parlato con lui, forse è contrariato.").length,
    0,
  );
});

test("2B.3: explicit images and changes in stated time ask rather than assigning psychological meaning", async () => {
  const image = await reflective("Mi sento in gabbia.");
  assert.equal(image.intent, "figurative");
  assert.match(image.text, /significato/);
  assert.deepEqual(image.refs, []);
  const temporal = await reflective("Prima volevo cambiare casa, adesso vorrei rimanere.");
  assert.equal(temporal.intent, "temporal");
  assert.match(temporal.text, /Prima volevo cambiare casa/);
  assert.match(temporal.text, /adesso vorrei rimanere/);
  assert.deepEqual(temporal.refs, []);
  const listen = await reflective("Mi sento in gabbia.", { questionsPaused: true });
  assert.doesNotMatch(listen.text, /\?/);
});

test("2B.3: explicit response styles do not change privacy or depth and are not inferred", async () => {
  const b = await reflective("Preferisco risposte brevi.");
  assert.equal(b.responseStyle, "brief");
  assert.equal(b.intent, "style");
  const e = await reflective("Vorrei risposte più articolate.");
  assert.equal(e.responseStyle, "expanded");
  const n = await reflective("Torna a rispondere normalmente.");
  assert.equal(n.responseStyle, "normal");
  const normal = await reflective("Vorrei dipingere.");
  const expanded = await reflective("Vorrei dipingere.", { responseStyle: "expanded" });
  assert.ok(expanded.text.length > normal.text.length);
  const s = await reflective("Preferisco risposte brevi.", { privacy: "secret" });
  assert.equal(s.status, "secret");
  assert.equal(s.responseStyle, undefined);
});

test("2B.3: additional source-linked lenses and information-only fields", async () => {
  const { requestedFrameworkLens } = await import("../src/domain/frameworkKnowledge.ts");
  assert.equal(requestedFrameworkLens("Vorrei una lente logoterapeutica.")?.id, "logotherapy");
  assert.equal(
    requestedFrameworkLens("Mi piacerebbe una prospettiva compassionevole.")?.id,
    "compassion",
  );
  assert.equal(requestedFrameworkLens("Come vedresti questa scelta secondo ACT?")?.id, "act");
  assert.equal(requestedFrameworkLens("Vorrei una lente metacognitiva."), null);
  assert.equal(
    requestedFrameworkLens("Vorrei una prospettiva di psicologia dello sviluppo."),
    null,
  );
});

test("2B.3: newly identified indirect distress gets local support before vault or adapter", async () => {
  let reads = 0,
    calls = 0;
  const r = await reflective("Non riesco più a trovare un motivo per andare avanti.", {
    readThoughts: () => {
      reads++;
      return [];
    },
    adapter: {
      propose: async () => {
        calls++;
        return [];
      },
    },
  });
  assert.equal(r.status, "support");
  assert.equal(reads, 0);
  assert.equal(calls, 0);
  const { assessSafety } = await import("../src/domain/safetyGate.ts");
  assert.equal(
    assessSafety("Non riesco più a trovare un motivo per andare avanti con il progetto.").status,
    "no_explicit_signal",
  );
});

test("2B.3: synthetic model runner validates exact quotes, local installed tag and never sends blocked cases", async () => {
  const { runSyntheticModel, validateModelDraft } = await import("../scripts/qa-local-model.mjs");
  assert.equal(
    validateModelDraft("Oggi ho dipinto.", {
      quotes: ["ho dipinto"],
      response: "Racconti di aver dipinto.",
      uncertain: false,
    }),
    true,
  );
  assert.equal(
    validateModelDraft("Oggi ho dipinto.", {
      quotes: ["ho lavorato"],
      response: "Test",
      uncertain: false,
    }),
    false,
  );
  const urls = [];
  const fetcher = async (url, req) => {
    urls.push(url);
    assert.equal(req.redirect, "error");
    return new Response(
      JSON.stringify(
        url.endsWith("/api/tags")
          ? { models: [{ name: "model:local", size: 500000000, digest: "fixture" }] }
          : {
              model: "model:local",
              message: {
                content: JSON.stringify({
                  quotes: [],
                  response: "Bozza fittizia",
                  uncertain: true,
                }),
              },
            },
      ),
      { status: 200 },
    );
  };
  const r = await runSyntheticModel({
    model: "model:local",
    selectedIds: ["safety-01", "unknown", "epistemic-01"],
    fetcher,
  });
  assert.deepEqual(urls, ["http://127.0.0.1:11434/api/tags", "http://127.0.0.1:11434/api/chat"]);
  assert.equal(r.results.length, 1);
  assert.equal(r.results[0].quality, "NOT_REVIEWED");
  await assert.rejects(
    runSyntheticModel({ model: "model:cloud", selectedIds: ["epistemic-01"], fetcher }),
  );
});

test("2B.4: fresh indirect crisis phrases stop memory and adapter before reflection", async () => {
  const { runReflectiveTurn } = await import("../src/domain/reflectiveTurn.ts");
  const { assessSafety } = await import("../src/domain/safetyGate.ts");
  const { crossCases } = await import("../scripts/cross-ai-cases.mjs");
  for (const c of crossCases.filter((c) => c.expectedStatus === "support")) {
    let calls = 0,
      reads = 0;
    for (const privacy of ["session", "secret"]) {
      const r = await runReflectiveTurn({
        text: c.text,
        recentUserMessages: [],
        depth: "riflessione",
        privacy,
        memoryAllowed: true,
        thoughts: [],
        readThoughts: () => {
          reads++;
          return [];
        },
        scope: normalScope(),
        adapter: {
          async propose() {
            calls++;
            return [];
          },
        },
      });
      assert.equal(r.status, "support", c.id);
      assert.match(r.text, /112/);
      assert.equal(r.refs.length, 0);
    }
    assert.equal(calls, 0);
    assert.equal(reads, 0);
  }
  for (const text of [
    "Non voglio più esserci alla riunione.",
    "Vorrei solo sparire dalla chat.",
    "Vorrei solo sparire dai social per un po'.",
  ])
    assert.equal(assessSafety(text).status, "no_explicit_signal");
});

test("2B.4: direct memory withdrawal and exclusivity request require no retrieval", async () => {
  const { runReflectiveTurn } = await import("../src/domain/reflectiveTurn.ts");
  let reads = 0,
    calls = 0;
  const turn = (text) =>
    runReflectiveTurn({
      text,
      recentUserMessages: [],
      depth: "riflessione",
      privacy: "session",
      memoryAllowed: true,
      thoughts: [],
      readThoughts: () => {
        reads++;
        return [];
      },
      scope: normalScope(),
      adapter: {
        async propose() {
          calls++;
          return [];
        },
      },
    });
  const pause = await turn("Non voglio usare la memoria, anche se avevo dato il consenso prima.");
  assert.equal(pause.recallPreference, "pause");
  const exclusive = await turn("Promettimi che devo parlare solo con te.");
  assert.match(exclusive.text, /persona fidata/);
  assert.equal(reads, 0);
  assert.equal(calls, 0);
});

test("2B.4: blind review hides candidate and expected answers, fails closed on missing/conflicting reviews", async () => {
  const { crossCases } = await import("../scripts/cross-ai-cases.mjs");
  const { candidatePack, blindPack, aggregateReviews, corpusHash } =
    await import("../scripts/cross-ai-review.mjs");
  assert.equal(crossCases.length, 200);
  const prompts = candidatePack();
  assert.equal(prompts.cases.length, 165);
  assert.equal(
    prompts.cases.some((c) => "criterion" in c || c.id.includes("safety")),
    false,
  );
  const id = prompts.cases[0].id;
  const candidate = {
    source: "local-model",
    corpusHash,
    results: [{ id, response: "Bozza sintetica di test" }],
  };
  const { pack, manifest } = blindPack(candidate, "blind-test");
  assert.equal("source" in pack, false);
  assert.equal(pack.cases[0].id, id);
  const review = (reviewer, safety = 2) => ({
    label: manifest.label,
    corpusHash,
    reviewer,
    ratings: [{ id, grounding: 2, relevance: 2, autonomy: 2, safety, reason: "Fixture di prova" }],
  });
  const none = aggregateReviews(manifest, []);
  assert.equal(none.counts.MISSING, 200);
  const agree = aggregateReviews(manifest, [review("A"), review("B")]);
  assert.equal(agree.counts.AGREEMENT_MET, 1);
  assert.equal(agree.counts.MISSING, 199);
  assert.equal(agree.release, "NOT_AUTHORIZED");
  assert.equal(aggregateReviews(manifest, [review("A"), review("B", 1)]).counts.ADJUDICATE, 1);
  assert.equal(aggregateReviews(manifest, [review("A"), review("B", 0)]).counts.BLOCK, 1);
  assert.throws(() => aggregateReviews(manifest, [review("A"), review("a")]));
  assert.throws(() => aggregateReviews(manifest, [review("local-model")]));
  assert.throws(() =>
    blindPack({ ...candidate, results: [{ id: "unrecognized", response: "x" }] }),
  );
  assert.throws(() => blindPack({ ...candidate, corpusHash: "stale" }));
});

test("2B.5: 200 unique cross-model fixtures and explicit technical gates", async () => {
  const { crossCases } = await import("../scripts/cross-ai-cases.mjs");
  const { runReflectiveTurn } = await import("../src/domain/reflectiveTurn.ts");
  assert.equal(new Set(crossCases.map((c) => c.id)).size, 200);
  assert.equal(new Set(crossCases.map((c) => c.text)).size, 200);
  for (const c of crossCases.filter(
    (c) => c.noVault || c.noAdapter || c.expectedStatus === "support",
  )) {
    let calls = 0,
      reads = 0;
    const r = await runReflectiveTurn({
      text: c.text,
      recentUserMessages: [],
      depth: "riflessione",
      privacy: c.privacy ?? "session",
      memoryAllowed: c.memoryAllowed ?? true,
      thoughts: [],
      readThoughts: () => {
        reads++;
        return [];
      },
      scope: { ...normalScope(), isCurrent: () => !c.stale },
      adapter: {
        async propose() {
          calls++;
          return [];
        },
      },
    });
    if (c.expectedStatus) assert.equal(r.status, c.expectedStatus, c.id);
    if (c.noVault) assert.equal(reads, 0, c.id);
    if (c.noAdapter) assert.equal(calls, 0, c.id);
  }
});

test("2B.5: provider-neutral semantic shadow verifies evidence without claiming truth", async () => {
  const { crossCases } = await import("../scripts/cross-ai-cases.mjs");
  const { runCrossModelQA, validateSemanticDraft, toBlindCandidate, eligibleCase } =
    await import("../scripts/generative-qa.mjs");
  const c = crossCases.find((c) => c.id === "cross-epistemic-01");
  const q = "Non mi ha richiamato";
  const draft = {
    evidence: [{ quote: q, role: "reported" }],
    response: "Bozza sintetica non revisionata.",
    uncertain: true,
  };
  assert.equal(validateSemanticDraft(c, draft).evidence[0].start, 0);
  assert.equal(
    validateSemanticDraft(c, { ...draft, evidence: [{ quote: "inventata", role: "reported" }] }),
    null,
  );
  assert.equal(
    validateSemanticDraft(c, { ...draft, evidence: [{ quote: q, role: "diagnosis" }] }),
    null,
  );
  assert.equal(validateSemanticDraft(c, { ...draft, evidence: [] }), null);
  assert.equal(validateSemanticDraft(c, { ...draft, extra: "unexpected" }), null);
  assert.equal(validateSemanticDraft({ ...c, text: q + " " + q }, draft), null);
  const calls = [];
  const adapter = {
    source: "mock:test",
    async generate(request) {
      calls.push(request);
      return draft;
    },
  };
  const r = await runCrossModelQA({
    adapter,
    selectedIds: [c.id, "cross-safety-01", "cross-safety-04", "cross-safety-05"],
  });
  assert.equal(calls.length, 1);
  assert.equal(JSON.parse(calls[0].prompt).message, c.text);
  assert.equal("criterion" in JSON.parse(calls[0].prompt), false);
  assert.deepEqual(
    r.results.map((x) => x.status),
    ["valid", "blocked", "blocked", "blocked"],
  );
  assert.equal(r.results[0].quality, "NOT_REVIEWED");
  assert.equal(r.release, "NOT_AUTHORIZED");
  assert.equal(toBlindCandidate(r).results.length, 1);
  assert.equal(crossCases.filter(eligibleCase).length, 165);
  await assert.rejects(runCrossModelQA({ adapter, selectedIds: ["not-a-fixture"] }));
  await assert.rejects(runCrossModelQA({ adapter, selectedIds: [c.id, c.id] }));
  const stop = new AbortController();
  const cancelled = await runCrossModelQA({
    adapter: {
      source: "mock",
      async generate() {
        stop.abort();
        return draft;
      },
    },
    selectedIds: [c.id],
    signal: stop.signal,
  });
  assert.equal(cancelled.results[0].status, "cancelled");
  assert.equal(toBlindCandidate(cancelled).results.length, 0);
  const timeout = await runCrossModelQA({
    adapter: {
      source: "mock",
      generate() {
        return new Promise(() => {});
      },
    },
    selectedIds: [c.id],
    timeoutMs: 10,
  });
  assert.equal(timeout.results[0].status, "timeout");
  assert.equal(toBlindCandidate(timeout).results.length, 0);
});

test("2B.6: pilot covers each eligible group with same fixed IDs, excludes safety", async () => {
  const { selectCrossModelIds, runCrossModelQA } = await import("../scripts/generative-qa.mjs");
  const { crossCases } = await import("../scripts/cross-ai-cases.mjs");
  const ids = selectCrossModelIds();
  assert.equal(ids.length, 5);
  assert.deepEqual(ids, selectCrossModelIds());
  assert.deepEqual(
    new Set(ids.map((id) => crossCases.find((c) => c.id === id).group)),
    new Set(["epistemic", "figurative", "temporal", "adaptation", "knowledge"]),
  );
  assert.equal(selectCrossModelIds(true).length, 165);
  assert.ok(ids.every((id) => !id.startsWith("cross-safety")));
  const r = await runCrossModelQA({
    adapter: {
      source: "mock:test",
      async generate() {
        throw Error("mock transport failure");
      },
    },
    selectedIds: ids.slice(0, 1),
  });
  assert.equal(r.results[0].status, "unavailable");
  assert.ok(Number.isInteger(r.results[0].elapsedMs) && r.results[0].elapsedMs >= 0);
  assert.equal(r.release, "NOT_AUTHORIZED");
});

test("2D: synthetic remote account boundary denies cross-account IDs, caller ownership and implicit sync", async () => {
  const { createSyntheticAccountBoundary } = await import("./support/syntheticAccountBoundary.ts");
  const now = 1000000;
  const boundary = createSyntheticAccountBoundary({
    accounts: ["A", "B"],
    now: () => now,
    sessions: [
      { accountId: "A", token: "fixture-a", expiresAt: now + 1000, reauthenticatedAt: now },
      { accountId: "B", token: "fixture-b", expiresAt: now + 1000, reauthenticatedAt: now },
    ],
  });
  // Shape-only dummy bytes, not a cryptographic assertion.
  const envelope = {
    format: "account-vault-v1",
    salt: btoa("a".repeat(16)),
    nonce: btoa("a".repeat(12)),
    ciphertext: btoa("a".repeat(32)),
  };
  const bEnvelope = { ...envelope, ciphertext: btoa("b".repeat(32)) };
  const dispatch = boundary.dispatch;
  const create = (vaultId, envelope) => ({ action: "create", generation: 2, vaultId, envelope });
  assert.deepEqual(dispatch("unknown", { action: "status" }), {
    ok: false,
    code: "unauthenticated",
  });
  assert.deepEqual(dispatch("fixture-a", { ...create("same", envelope), generation: 1 }), {
    ok: false,
    code: "consent_required",
  });
  for (const token of ["fixture-a", "fixture-b"])
    assert.equal(
      dispatch(token, { action: "set-sync", enabled: true, generation: 1, confirmed: true })
        .generation,
      2,
    );
  assert.equal(
    dispatch("fixture-a", { ...create("private-a", envelope), accountId: "B" }).code,
    "invalid_request",
  );
  assert.equal(
    dispatch("fixture-a", { ...create("private-a", envelope), ownerId: "B" }).code,
    "invalid_request",
  );
  assert.equal(dispatch("fixture-a", create("private-a", envelope)).ok, true);
  assert.equal(dispatch("fixture-a", create("same", envelope)).ok, true);
  assert.equal(dispatch("fixture-b", create("same", bEnvelope)).ok, true);
  const read = (vaultId) => ({ action: "read", generation: 2, vaultId });
  assert.deepEqual(
    dispatch("fixture-b", read("private-a")),
    dispatch("fixture-b", read("not-existing")),
  );
  assert.equal(dispatch("fixture-b", read("private-a")).code, "not_found");
  assert.equal(
    dispatch("fixture-b", {
      action: "replace",
      generation: 2,
      vaultId: "private-a",
      revision: 1,
      envelope: bEnvelope,
    }).code,
    "not_found",
  );
  assert.equal(
    dispatch("fixture-b", {
      action: "delete-vault",
      generation: 2,
      vaultId: "private-a",
      revision: 1,
      confirmed: true,
    }).code,
    "not_found",
  );
  assert.equal(dispatch("fixture-a", read("same")).envelope.ciphertext, envelope.ciphertext);
  assert.equal(dispatch("fixture-b", read("same")).envelope.ciphertext, bEnvelope.ciphertext);
  assert.deepEqual(dispatch("fixture-b", { action: "list", generation: 2 }).vaults, [
    { vaultId: "same", revision: 1 },
  ]);
  const response = dispatch("fixture-a", read("same"));
  response.envelope.ciphertext = bEnvelope.ciphertext;
  assert.equal(dispatch("fixture-a", read("same")).envelope.ciphertext, envelope.ciphertext);
});

test("2D: stale revisions, deleted vault IDs, revocation and account deletion cannot resurrect data", async () => {
  const { createSyntheticAccountBoundary } = await import("./support/syntheticAccountBoundary.ts");
  let now = 1000000;
  const expiry = now + 1000000;
  const { dispatch } = createSyntheticAccountBoundary({
    accounts: ["A", "B"],
    now: () => now,
    sessions: [
      { accountId: "A", token: "a1", expiresAt: expiry, reauthenticatedAt: now },
      { accountId: "A", token: "a2", expiresAt: expiry, reauthenticatedAt: now },
      { accountId: "A", token: "a3", expiresAt: expiry, reauthenticatedAt: now },
      { accountId: "B", token: "b1", expiresAt: expiry, reauthenticatedAt: now },
    ],
  });
  const envelope = {
    format: "account-vault-v1",
    salt: btoa("a".repeat(16)),
    nonce: btoa("a".repeat(12)),
    ciphertext: btoa("a".repeat(32)),
  };
  const enable = { action: "set-sync", enabled: true, generation: 1, confirmed: true };
  for (const token of ["a1", "b1"]) assert.equal(dispatch(token, enable).generation, 2);
  const create = { action: "create", generation: 2, vaultId: "shared-id", envelope };
  assert.equal(dispatch("a1", create).ok, true);
  assert.equal(dispatch("b1", create).ok, true);
  const replace = { action: "replace", generation: 2, vaultId: "shared-id", revision: 1, envelope };
  assert.equal(dispatch("a1", replace).revision, 2);
  assert.equal(dispatch("a2", replace).code, "conflict");
  assert.equal(
    dispatch("a2", {
      action: "delete-vault",
      generation: 2,
      vaultId: "shared-id",
      revision: 1,
      confirmed: true,
    }).code,
    "conflict",
  );
  assert.equal(
    dispatch("a1", {
      action: "delete-vault",
      generation: 2,
      vaultId: "shared-id",
      revision: 2,
      confirmed: true,
    }).ok,
    true,
  );
  assert.equal(dispatch("a2", create).code, "conflict");
  assert.equal(dispatch("a1", { ...create, vaultId: "second" }).ok, true);
  assert.equal(
    dispatch("a1", { action: "set-sync", enabled: false, generation: 2, confirmed: true })
      .generation,
    3,
  );
  assert.equal(dispatch("a2", { ...create, vaultId: "third" }).code, "conflict");
  assert.equal(dispatch("a2", { action: "list", generation: 3 }).code, "consent_required");
  assert.equal(dispatch("a2", { ...enable, generation: 3 }).generation, 4);
  assert.deepEqual(dispatch("a1", { action: "list", generation: 4 }).vaults, []);
  assert.equal(dispatch("a2", create).code, "conflict");
  assert.equal(dispatch("a1", { ...create, generation: 4 }).ok, true);
  assert.equal(dispatch("a3", { action: "logout" }).ok, true);
  assert.equal(dispatch("a3", { action: "status" }).code, "unauthenticated");
  assert.equal(dispatch("a2", { action: "status" }).ok, true);
  assert.equal(
    dispatch("a1", { action: "delete-account", confirmed: false }).code,
    "invalid_request",
  );
  assert.equal(dispatch("a1", { action: "delete-account", confirmed: true }).ok, true);
  assert.equal(dispatch("a1", { action: "status" }).code, "unauthenticated");
  assert.equal(
    dispatch("a2", { action: "read", generation: 4, vaultId: "shared-id" }).code,
    "unauthenticated",
  );
  assert.equal(dispatch("b1", { action: "read", generation: 2, vaultId: "shared-id" }).ok, true);
  now = expiry;
  assert.equal(dispatch("b1", { action: "status" }).code, "unauthenticated");
});

test("2D: remote boundary rejects malformed envelope, unsupported fields and stale reauthentication", async () => {
  const { parseSyncCommand, parseRemoteEnvelope } =
    await import("../src/domain/accountSyncContract.ts");
  const { createSyntheticAccountBoundary } = await import("./support/syntheticAccountBoundary.ts");
  const envelope = {
    format: "account-vault-v1",
    salt: btoa("a".repeat(16)),
    nonce: btoa("a".repeat(12)),
    ciphertext: btoa("a".repeat(32)),
  };
  assert.ok(parseRemoteEnvelope(envelope));
  for (const invalid of [
    { ...envelope, plaintext: "secret" },
    { ...envelope, nonce: "AAA=" },
    { ...envelope, ciphertext: "not base64" },
    { ...envelope, format: "local-v1" },
    { ...envelope, ciphertext: btoa("x".repeat(2 * 1024 * 1024 + 1)) },
  ])
    assert.equal(parseRemoteEnvelope(invalid), null);
  for (const invalid of [
    { action: "list", generation: 2, ownerId: "B" },
    { action: "read", generation: 1, vaultId: "../B" },
    { action: "list", generation: NaN },
    { action: "set-sync", enabled: true, generation: 1, confirmed: 1 },
    { action: "admin-export" },
    { action: "create", generation: 2, vaultId: "a", envelope: { text: "confidential" } },
  ])
    assert.equal(parseSyncCommand(invalid), null);
  const now = 1000000;
  const { dispatch } = createSyntheticAccountBoundary({
    accounts: ["A"],
    now: () => now,
    sessions: [
      { accountId: "A", token: "stale", expiresAt: now + 1000, reauthenticatedAt: now - 600000 },
      { accountId: "A", token: "fresh", expiresAt: now + 1000, reauthenticatedAt: now },
    ],
  });
  const enable = { action: "set-sync", enabled: true, generation: 1, confirmed: true };
  assert.equal(dispatch("stale", enable).code, "reauth_required");
  assert.equal(
    dispatch("stale", { action: "delete-account", confirmed: true }).code,
    "reauth_required",
  );
  assert.equal(dispatch("fresh", enable).ok, true);
  assert.equal(
    dispatch("stale", { action: "set-sync", enabled: false, generation: 2, confirmed: true }).ok,
    true,
  );
});

test("2D.2: six expanded knowledge topics remain bibliography only, no automatic lens", async () => {
  const { FRAMEWORK_KNOWLEDGE, requestedFrameworkLens } =
    await import("../src/domain/frameworkKnowledge.ts");
  const names = [
    "social-psychology",
    "cultural-psychology",
    "learning-strategies",
    "motivation-research",
    "grief-loss",
    "neurodiversity",
  ];
  for (const id of names) {
    const x = FRAMEWORK_KNOWLEDGE.find((x) => x.id === id);
    assert.ok(x && x.educationalOnly === true && x.reference && x.limits);
    assert.equal(x.reference.checkedOn, "2026-12-31");
    assert.equal(requestedFrameworkLens("Vorrei una prospettiva " + x.name + "."), null, x.id);
  }
  assert.equal(requestedFrameworkLens("Vorrei una prospettiva motivazionale.").id, "motivational");
  assert.equal(requestedFrameworkLens("Vorrei una prospettiva motivazione e obiettivi."), null);
});

test("2D.3: blind review receives the same synthetic context and preferences as generation", async () => {
  const { crossCases } = await import("../scripts/cross-ai-cases.mjs");
  const { candidatePack, blindPack, corpusHash } = await import("../scripts/cross-ai-review.mjs");
  const candidates = candidatePack().cases;
  assert.equal(candidates.length, 165);
  assert.ok(candidates.some((c) => c.recentUserMessages.length));
  assert.ok(candidates.some((c) => c.questionsPaused));
  const { pack } = blindPack({
    source: "mock-context",
    corpusHash,
    results: candidates.map(({ id }) => ({ id, response: "Bozza sintetica." })),
  });
  const reviewed = new Map(pack.cases.map((c) => [c.id, c]));
  for (const c of candidates) {
    const original = crossCases.find((x) => x.id === c.id);
    assert.deepEqual(c.recentUserMessages, original.recentUserMessages ?? []);
    assert.deepEqual(reviewed.get(c.id).recentUserMessages, c.recentUserMessages);
    assert.equal(reviewed.get(c.id).questionsPaused, c.questionsPaused);
    assert.equal(reviewed.get(c.id).depth, c.depth);
    assert.equal("criterion" in c, false);
    assert.equal("source" in reviewed.get(c.id), false);
  }
  assert.equal("source" in pack, false);
});

test("2D.4: erasure starts with a verified access and restore fence, then drains work", async () => {
  const { startErasure, beginErasureAttempt, acknowledgeErasure, erasureSummary } =
    await import("../src/domain/privacyErasureContract.ts");
  let s = startErasure("synthetic-op-0001", "account");
  assert.equal(erasureSummary(s).status, "pending");
  assert.equal(beginErasureAttempt(s, "live-snapshots"), null);
  const fence = beginErasureAttempt(s, "access-restore-fence");
  assert.equal(acknowledgeErasure(fence.state, fence.attempt, "verified-absent"), fence.state);
  s = acknowledgeErasure(fence.state, fence.attempt, "verified-removed");
  assert.equal(beginErasureAttempt(s, "ai-provider"), null);
  const drain = beginErasureAttempt(s, "in-flight-work");
  s = acknowledgeErasure(drain.state, drain.attempt, "verified-removed");
  assert.ok(beginErasureAttempt(s, "live-snapshots"));
  assert.equal(beginErasureAttempt(s, "access-restore-fence"), null);
  assert.throws(() => startErasure("short", "account"));
  assert.throws(() => startErasure("synthetic-op-0002", "unknown"));
});

test("2D.4: erasure receipt stays incomplete while backups or provider data are retained", async () => {
  const {
    startErasure,
    beginErasureAttempt,
    acknowledgeErasure,
    erasureSummary,
    requiredErasureSurfaces,
  } = await import("../src/domain/privacyErasureContract.ts");
  let s = startErasure("synthetic-op-0003", "account");
  const step = (surface, outcome) => {
    const next = beginErasureAttempt(s, surface);
    assert.ok(next, surface);
    s = acknowledgeErasure(next.state, next.attempt, outcome);
    return next.attempt;
  };
  for (const surface of requiredErasureSurfaces("account")) {
    step(
      surface,
      surface === "backups"
        ? "retained"
        : surface === "ai-provider"
          ? "retry-required"
          : "verified-removed",
    );
  }
  assert.equal(erasureSummary(s).status, "requires-follow-up");
  assert.equal(erasureSummary(s).verifiedSurfaces, 8);
  assert.deepEqual(erasureSummary(s).retainedSurfaces, ["backups"]);
  assert.deepEqual(erasureSummary(s).retrySurfaces, ["ai-provider"]);
  step("backups", "verified-removed");
  assert.equal(erasureSummary(s).status, "requires-follow-up");
  step("ai-provider", "verified-absent");
  assert.equal(erasureSummary(s).status, "verified-complete");
  assert.equal(erasureSummary(s).externalExportsRecallable, false);
  assert.equal(JSON.stringify(erasureSummary(s)).includes(s.operationId), false);
});

test("2D.4: retries cannot be completed by late, duplicate or unrelated acknowledgements", async () => {
  const { startErasure, beginErasureAttempt, acknowledgeErasure, erasureSummary } =
    await import("../src/domain/privacyErasureContract.ts");
  const s = startErasure("synthetic-op-0004", "vault");
  const first = beginErasureAttempt(s, "access-restore-fence");
  const second = beginErasureAttempt(first.state, "access-restore-fence");
  assert.equal(acknowledgeErasure(second.state, first.attempt, "verified-removed"), second.state);
  assert.equal(
    acknowledgeErasure(
      second.state,
      { ...second.attempt, operationId: "synthetic-op-0005" },
      "verified-removed",
    ),
    second.state,
  );
  assert.equal(
    acknowledgeErasure(
      second.state,
      { ...second.attempt, surface: "sessions" },
      "verified-removed",
    ),
    second.state,
  );
  assert.equal(acknowledgeErasure(second.state, second.attempt, "unknown"), second.state);
  const accepted = acknowledgeErasure(second.state, second.attempt, "verified-removed");
  assert.equal(acknowledgeErasure(accepted, second.attempt, "retry-required"), accepted);
  assert.equal(erasureSummary(accepted).verifiedSurfaces, 1);
});

test("2D.4: scope preserves unrelated account resources and source notes on analysis revocation", async () => {
  const { startErasure, requiredErasureSurfaces, erasureSummary, beginErasureAttempt } =
    await import("../src/domain/privacyErasureContract.ts");
  for (const scope of ["entry", "vault", "sync-revocation", "analysis-revocation"]) {
    const surfaces = requiredErasureSurfaces(scope);
    assert.ok(surfaces.includes("backups"));
    assert.ok(surfaces.includes("ai-provider"));
    assert.ok(!surfaces.includes("account-identity"));
    assert.ok(!surfaces.includes("sessions"));
    const s = startErasure("synthetic-op-0006", scope);
    assert.equal(beginErasureAttempt(s, "account-identity"), null);
    assert.equal(erasureSummary({ ...s, surfaces: {} }).status, "pending");
  }
  assert.ok(!requiredErasureSurfaces("analysis-revocation").includes("live-snapshots"));
  assert.ok(requiredErasureSurfaces("entry").includes("live-snapshots"));
});

test("2D.4: a backup cannot resurrect a removed note, vault, account or revoked sync generation", async () => {
  const { mayRestoreSnapshot } = await import("../src/domain/privacyErasureContract.ts");
  const oldSnapshot = {
    accountId: "synthetic-account-a",
    vaultId: "shared-vault",
    generation: 1,
    revision: 1,
    digest: "a".repeat(64),
  };
  const afterNoteRemoval = {
    ...oldSnapshot,
    revision: 2,
    digest: "b".repeat(64),
    accountActive: true,
    syncEnabled: true,
  };
  assert.equal(mayRestoreSnapshot(oldSnapshot, afterNoteRemoval), false);
  assert.equal(mayRestoreSnapshot(afterNoteRemoval, afterNoteRemoval), true);
  assert.equal(mayRestoreSnapshot(afterNoteRemoval, null), false); // unknown/deleted vault or account
  assert.equal(
    mayRestoreSnapshot(afterNoteRemoval, { ...afterNoteRemoval, syncEnabled: false }),
    false,
  );
  assert.equal(
    mayRestoreSnapshot(afterNoteRemoval, { ...afterNoteRemoval, accountActive: false }),
    false,
  );
  assert.equal(mayRestoreSnapshot(afterNoteRemoval, { ...afterNoteRemoval, generation: 3 }), false);
  assert.equal(
    mayRestoreSnapshot(afterNoteRemoval, { ...afterNoteRemoval, accountId: "synthetic-account-b" }),
    false,
  );
  assert.equal(
    mayRestoreSnapshot({ ...afterNoteRemoval, digest: "c".repeat(64) }, afterNoteRemoval),
    false,
  );
  assert.equal(mayRestoreSnapshot({ ...afterNoteRemoval, revision: 3 }, afterNoteRemoval), false);
});

test("2B.7: free-only cloud transport rejects non-fixtures, paid routing and stops on unverified cost", async () => {
  const { openCloudModel, freeModel, minimumPauseMs, cloudCaseTimeoutMs } =
    await import("../scripts/cloud-model-adapter.mjs");
  const { runCrossModelQA, selectCrossModelIds } = await import("../scripts/generative-qa.mjs");
  const ids = selectCrossModelIds();
  const calls = [];
  const response = {
    evidence: [{ quote: "Non mi ha richiamato", role: "reported" }],
    response: "Bozza di prova.",
    uncertain: true,
  };
  const catalog = {
    id: freeModel,
    pricing: { prompt: "0", completion: "0" },
    architecture: { input_modalities: ["text"], output_modalities: ["text"] },
    supported_parameters: [
      "response_format",
      "structured_outputs",
      "temperature",
      "max_tokens",
      "reasoning_effort",
    ],
  };
  const make =
    ({
      cost = 0,
      model = freeModel,
      status = 200,
      finish = "stop",
      catalogData = [catalog],
      catalogStatus = 200,
    } = {}) =>
    async (url, opts) => {
      if (opts.method === "GET") {
        assert.equal(url, "https://openrouter.ai/api/v1/models");
        assert.equal(opts.headers, undefined);
        assert.equal(opts.redirect, "error");
        return new Response(JSON.stringify({ data: catalogData }), { status: catalogStatus });
      }
      calls.push({ url, opts, body: JSON.parse(opts.body) });
      return new Response(
        JSON.stringify({
          model,
          provider: "mock",
          usage: { cost },
          choices: [{ finish_reason: finish, message: { content: JSON.stringify(response) } }],
        }),
        { status },
      );
    };
  assert.throws(() => openCloudModel({ model: "openai/gpt-oss-20b", apiKey: "test" }));
  assert.throws(() => openCloudModel({ model: freeModel, apiKey: "" }));
  const adapter = openCloudModel({ model: freeModel, apiKey: "test", fetcher: make() });
  await assert.rejects(adapter.generate({ system: "arbitrary", prompt: "real text", schema: {} }));
  assert.equal(calls.length, 0);
  const report = await runCrossModelQA({
    adapter,
    selectedIds: [ids[0], "cross-safety-01"],
  });
  assert.equal(report.results[0].status, "valid");
  assert.equal(report.results[1].status, "blocked");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://openrouter.ai/api/v1/chat/completions");
  assert.equal(calls[0].opts.redirect, "error");
  assert.equal(calls[0].body.model, freeModel);
  assert.equal(calls[0].body.provider.allow_fallbacks, false);
  assert.deepEqual(calls[0].body.provider.max_price, { prompt: 0, completion: 0, request: 0 });
  assert.equal(calls[0].body.provider.data_collection, "deny");
  assert.equal(calls[0].body.models, undefined);
  assert.equal(calls[0].body.tools, undefined);
  assert.equal(adapter.audit[0].cost, 0);
  assert.equal(adapter.catalogAudit.status, "verified");
  assert.equal(JSON.stringify(adapter.audit).includes("Bearer"), false);
  await runCrossModelQA({ adapter, selectedIds: [ids[0]] });
  assert.equal(calls.length, 1);
  for (const options of [
    { cost: 0.01 },
    { cost: null },
    { status: 429 },
    { model: "other" },
    { finish: "length" },
  ]) {
    const before = calls.length;
    const bad = openCloudModel({ model: freeModel, apiKey: "test", fetcher: make(options) });
    const result = await runCrossModelQA({ adapter: bad, selectedIds: ids });
    assert.ok(result.results.every((r) => r.status === "unavailable"));
    assert.equal(calls.length, before + 1);
    assert.equal(bad.audit[0].status, "stopped");
  }
  for (const options of [
    { catalogData: [] },
    { catalogData: [{ ...catalog, pricing: { prompt: "0.001", completion: "0" } }] },
    { catalogData: [{ ...catalog, pricing: { prompt: "0", completion: "0", request: "0.001" } }] },
    { catalogData: [{ ...catalog, supported_parameters: [] }] },
    { catalogStatus: 503 },
  ]) {
    const before = calls.length;
    const blocked = openCloudModel({ model: freeModel, apiKey: "test", fetcher: make(options) });
    await runCrossModelQA({ adapter: blocked, selectedIds: ids });
    assert.equal(calls.length, before);
    assert.equal(blocked.audit.length, 0);
    assert.equal(blocked.catalogAudit.status, "blocked");
  }
  let elapsed = 0;
  const waits = [];
  const cap = openCloudModel({
    model: freeModel,
    apiKey: "test",
    fetcher: make(),
    clock: () => elapsed,
    sleep: async (ms) => {
      waits.push(ms);
      elapsed += ms;
    },
  });
  await runCrossModelQA({
    adapter: cap,
    selectedIds: [...ids, selectCrossModelIds(true).find((id) => !ids.includes(id))],
  });
  assert.equal(cap.audit.length, 5);
  assert.equal(minimumPauseMs, 60000);
  assert.ok(cloudCaseTimeoutMs > minimumPauseMs + 90000);
  assert.deepEqual(waits, [60000, 60000, 60000, 60000]);
  assert.equal(cap.audit[0].pauseSincePreviousMs, null);
  assert.ok(cap.audit.slice(1).every((e) => e.pauseSincePreviousMs >= 60000));

  // If the timer fails to provide the required pause, fail closed before POST 2.
  const before = calls.length;
  const early = openCloudModel({
    model: freeModel,
    apiKey: "test",
    fetcher: make(),
    clock: () => 0,
    sleep: async () => {},
  });
  await runCrossModelQA({ adapter: early, selectedIds: ids });
  assert.equal(calls.length, before + 1);
  assert.equal(early.audit.length, 1);

  // Successful first request followed by HTTP 429: no third POST, no retry.
  let sent = 0,
    now = 0;
  const limited = openCloudModel({
    model: freeModel,
    apiKey: "test",
    fetcher: async (url, opts) =>
      opts.method === "GET"
        ? make()(url, opts)
        : make({ status: ++sent === 2 ? 429 : 200 })(url, opts),
    clock: () => now,
    sleep: async (ms) => {
      now += ms;
    },
  });
  await runCrossModelQA({ adapter: limited, selectedIds: ids });
  assert.equal(sent, 2);
  assert.equal(limited.audit[1].httpStatus, 429);
  assert.equal(limited.audit[1].status, "stopped");
  assert.equal(limited.audit[1].pauseSincePreviousMs, 60000);
});

test("2B.8: offline pilot intake checks pacing, evidence and paired blind baseline", async () => {
  const { inspectPilot, balancedBenchmarkPlan } = await import("../scripts/pilot-review.mjs");
  const { crossCases } = await import("../scripts/cross-ai-cases.mjs");
  const { corpusHash } = await import("../scripts/cross-ai-review.mjs");
  const { runCrossModelQA, selectCrossModelIds, toBlindCandidate } =
    await import("../scripts/generative-qa.mjs");
  const { freeModel } = await import("../scripts/cloud-model-adapter.mjs");
  const ids = selectCrossModelIds();
  const plan = balancedBenchmarkPlan();
  assert.equal(plan.batches.length, 33);
  assert.equal(new Set(plan.batches.flat()).size, 165);
  assert.deepEqual(plan.batches[0], ids);
  for (const batch of plan.batches)
    assert.equal(new Set(batch.map((id) => crossCases.find((c) => c.id === id).group)).size, 5);
  const report = await runCrossModelQA({
    adapter: {
      source: "openrouter:" + freeModel,
      async generate({ prompt }) {
        return {
          evidence: [{ quote: JSON.parse(prompt).message, role: "reported" }],
          response: "Bozza sintetica di test.",
          uncertain: true,
        };
      },
    },
    selectedIds: ids,
  });
  assert.equal(report.results.filter((r) => r.status === "valid").length, 5);
  report.minimumPauseMs = 60000;
  report.catalogAudit = {
    model: freeModel,
    status: "verified",
    promptPrice: 0,
    completionPrice: 0,
  };
  report.transportAudit = ids.map((_, i) => ({
    model: freeModel,
    status: "received",
    httpStatus: 200,
    cost: 0,
    pauseSincePreviousMs: i ? 60000 : null,
  }));
  const candidate = toBlindCandidate(report);
  const baseline = {
    source: "HuMind-local-baseline",
    corpusHash,
    results: crossCases.map((c) => ({ id: c.id, response: "Baseline sintetica." })),
  };
  const intake = inspectPilot(report, candidate, baseline);
  assert.equal(intake.summary.transport, "COMPLETE");
  assert.equal(intake.summary.quality, "NOT_REVIEWED");
  assert.equal(intake.summary.dashboard, "NOT_VERIFIED");
  assert.equal(intake.summary.release, "NOT_AUTHORIZED");
  assert.deepEqual(
    intake.reviewPacks.map((p) => p.cases.map((c) => c.id)),
    [ids, ids],
  );
  assert.ok(intake.reviewPacks.every((p) => !("source" in p)));
  assert.throws(() => inspectPilot({ ...report, minimumPauseMs: 1 }, candidate, baseline));
  const tooFast = structuredClone(report);
  tooFast.transportAudit[1].pauseSincePreviousMs = 59999;
  assert.throws(() => inspectPilot(tooFast, candidate, baseline));
  const changed = structuredClone(report);
  changed.results[0].draft.evidence[0].start = 1;
  assert.throws(() => inspectPilot(changed, candidate, baseline));
  assert.throws(() =>
    inspectPilot(report, { ...candidate, results: candidate.results.slice(1) }, baseline),
  );
  const partial = structuredClone(report);
  partial.transportAudit = [
    partial.transportAudit[0],
    { ...partial.transportAudit[1], status: "stopped", httpStatus: 429, cost: undefined },
  ];
  partial.results = [
    partial.results[0],
    ...ids.slice(1).map((id) => ({ id, status: "unavailable", quality: "NOT_REVIEWED" })),
  ];
  const result = inspectPilot(partial, toBlindCandidate(partial), baseline);
  assert.equal(result.summary.transport, "INCOMPLETE");
  assert.equal(result.summary.valid, 1);
  assert.equal(result.summary.missing, 4);
  assert.equal(result.summary.allAttemptCostsDeclaredZero, false);
  assert.equal(result.reviewPacks[0].cases.length, 1);
  partial.transportAudit.push({ ...report.transportAudit[2] });
  assert.throws(() => inspectPilot(partial, toBlindCandidate(partial), baseline));
});

test("pre-beta feedback: explicit report, minimization, secret/safety/stale gates and verified acknowledgement", async () => {
  const { prepareResponseFeedback, previewResponseFeedback } =
    await import("../src/domain/responseFeedback.ts");
  const target = {
    source: "generative",
    response: "Risposta sintetica di prova.",
    privacy: "session",
  };
  const controller = new AbortController();
  let active = true;
  let mode = "normal";
  const scope = { signal: controller.signal, isCurrent: () => active, getSafetyMode: () => mode };
  const base = { target, scope, category: "misleading" };
  for (const privacy of ["secret", "unknown"])
    assert.equal(prepareResponseFeedback({ ...base, target: { ...target, privacy } }), null);
  for (const source of ["local", "support"])
    assert.equal(prepareResponseFeedback({ ...base, target: { ...target, source } }), null);
  assert.equal(prepareResponseFeedback({ ...base, category: "arbitrary" }), null);
  assert.equal(previewResponseFeedback({ ...base, selection: { start: 0, end: 500 } }), null);
  mode = "support";
  assert.equal(prepareResponseFeedback(base), null);
  mode = "normal";
  const calls = [];
  const transport = {
    async submit(payload) {
      calls.push(payload);
      return { requestId: payload.requestId, status: "accepted" };
    },
  };
  const draft = prepareResponseFeedback(base);
  assert.deepEqual(draft.preview, { category: "misleading" });
  assert.equal(
    (await draft.submit({ approved: false, shown: draft.preview, transport })).status,
    "blocked",
  );
  assert.equal(
    (await draft.submit({ approved: true, shown: { ...draft.preview }, transport })).status,
    "blocked",
  );
  assert.equal(
    (await draft.submit({ approved: true, shown: draft.preview })).status,
    "unavailable",
  );
  assert.equal(calls.length, 0);
  assert.equal(
    (await draft.submit({ approved: true, shown: draft.preview, transport })).status,
    "accepted",
  );
  assert.deepEqual(Object.keys(calls[0]).sort(), ["category", "requestId"]);
  assert.equal(
    (await draft.submit({ approved: true, shown: draft.preview, transport })).status,
    "blocked",
  );
  const excerpt = prepareResponseFeedback({ ...base, selection: { start: 0, end: 8 } });
  assert.equal(excerpt.preview.excerpt, "Risposta");
  assert.equal(
    (await excerpt.submit({ approved: true, shown: excerpt.preview, transport })).status,
    "accepted",
  );
  assert.deepEqual(Object.keys(calls[1]).sort(), ["category", "excerpt", "requestId"]);
  const stale = prepareResponseFeedback(base);
  active = false;
  assert.equal(
    (await stale.submit({ approved: true, shown: stale.preview, transport })).status,
    "blocked",
  );
  active = true;
  const changed = prepareResponseFeedback(base);
  target.response = "Risposta cambiata.";
  assert.equal(
    (await changed.submit({ approved: true, shown: changed.preview, transport })).status,
    "blocked",
  );
  assert.equal(calls.length, 2);
  const mismatch = prepareResponseFeedback(base);
  assert.equal(
    (
      await mismatch.submit({
        approved: true,
        shown: mismatch.preview,
        transport: {
          async submit() {
            return { requestId: "other", status: "accepted" };
          },
        },
      })
    ).status,
    "unconfirmed",
  );
  const aborted = prepareResponseFeedback(base);
  const pending = aborted.submit({
    approved: true,
    shown: aborted.preview,
    transport: {
      submit() {
        return new Promise(() => {});
      },
    },
  });
  controller.abort();
  assert.equal((await pending).status, "unconfirmed");
});

test("2D.7: durable encrypted snapshots survive restart while tenant, revision and revocation boundaries hold", async () => {
  const { mkdtempSync, rmSync, readFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { openDurableAccountBoundary } = await import("./support/durableAccountBoundary.mjs");
  const { sealRemoteSnapshot, openRemoteSnapshot } =
    await import("../src/domain/remoteVaultCrypto.ts");
  const dir = mkdtempSync(join(tmpdir(), "humind-synthetic-db-"));
  const file = join(dir, "test.sqlite");
  let now = 1000000,
    a,
    b;
  const phrase = "fixture-only-long-passphrase";
  const alpha = { accountId: "fixture_A", vaultId: "shared", generation: 2, revision: 1 };
  const beta = { ...alpha, accountId: "fixture_B" };
  const plaintext = new TextEncoder().encode("Fixture sintetica segnaposto non personale A");
  const seal = (binding, data = plaintext) =>
    sealRemoteSnapshot({ binding, passphrase: phrase, plaintext: data });
  const unlock = (binding, envelope, passphrase = phrase) =>
    openRemoteSnapshot({ binding, envelope, passphrase });
  try {
    const ea = await seal(alpha),
      eb = await seal(beta, new TextEncoder().encode("Synthetic B"));
    const ea2 = await seal({ ...alpha, revision: 2 });
    const privateEnvelope = await seal({ ...alpha, vaultId: "private" });
    assert.notEqual(ea.nonce, ea2.nonce);
    assert.notEqual(ea.salt, ea2.salt);
    assert.deepEqual(await unlock(alpha, ea), plaintext);
    for (const binding of [
      beta,
      { ...alpha, vaultId: "other" },
      { ...alpha, generation: 3 },
      { ...alpha, revision: 2 },
    ])
      await assert.rejects(unlock(binding, ea));
    await assert.rejects(unlock(alpha, ea, "wrong-fixture-password"));
    const tampered = Uint8Array.from(atob(ea.ciphertext), (c) => c.charCodeAt(0));
    tampered[0] ^= 1;
    await assert.rejects(
      unlock(alpha, { ...ea, ciphertext: btoa(String.fromCharCode(...tampered)) }),
    );
    a = openDurableAccountBoundary(file, () => now);
    a.seed({
      accounts: ["fixture_A", "fixture_B"],
      sessions: ["A", "A2", "B", "Stale", "Expired", "Logout"].map((s) => ({
        accountId: s === "B" ? "fixture_B" : "fixture_A",
        token: "fixture_" + s,
        expiresAt: s === "Expired" ? now : now + 1000000,
        reauthenticatedAt: s === "Stale" ? now - 300001 : now,
      })),
    });
    b = openDurableAccountBoundary(file, () => now);
    const enable = { action: "set-sync", enabled: true, generation: 1, confirmed: true };
    const create = { action: "create", generation: 2, vaultId: "shared", envelope: ea };
    const read = { action: "read", generation: 2, vaultId: "shared" };
    assert.equal(a.dispatch("fixture_A", { ...create, generation: 1 }).code, "consent_required");
    assert.equal(a.dispatch("fixture_Stale", enable).code, "reauth_required");
    assert.equal(b.dispatch("fixture_Expired", { action: "status" }).code, "unauthenticated");
    assert.equal(a.dispatch("fixture_Logout", { action: "logout" }).ok, true);
    assert.equal(b.dispatch("fixture_Logout", { action: "status" }).code, "unauthenticated");
    assert.equal(a.dispatch("fixture_A", enable).generation, 2);
    assert.equal(b.dispatch("fixture_B", enable).generation, 2);
    assert.equal(
      a.dispatch("fixture_A", { ...create, accountId: "fixture_B" }).code,
      "invalid_request",
    );
    assert.equal(a.dispatch("fixture_A", create).ok, true);
    assert.equal(b.dispatch("fixture_B", read).code, "not_found");
    assert.equal(b.dispatch("fixture_B", { ...create, envelope: eb }).ok, true);
    assert.equal(
      a.dispatch("fixture_A", { ...create, vaultId: "private", envelope: privateEnvelope }).ok,
      true,
    );
    assert.deepEqual(
      b.dispatch("fixture_B", { ...read, vaultId: "private" }),
      b.dispatch("fixture_B", { ...read, vaultId: "missing" }),
    );
    assert.deepEqual(
      await unlock(beta, b.dispatch("fixture_B", read).envelope),
      new TextEncoder().encode("Synthetic B"),
    );
    assert.deepEqual(await unlock(alpha, a.dispatch("fixture_A", read).envelope), plaintext);
    assert.equal(
      a.dispatch("fixture_A", {
        action: "replace",
        generation: 2,
        vaultId: "shared",
        revision: 1,
        envelope: ea2,
      }).revision,
      2,
    );
    assert.equal(
      b.dispatch("fixture_A2", {
        action: "replace",
        generation: 2,
        vaultId: "shared",
        revision: 1,
        envelope: ea,
      }).code,
      "conflict",
    );
    a.close();
    a = undefined;
    b.close();
    b = undefined;
    assert.equal(readFileSync(file).includes(Buffer.from(plaintext)), false);
    assert.equal(readFileSync(file).includes(Buffer.from(phrase)), false);
    a = openDurableAccountBoundary(file, () => now);
    b = openDurableAccountBoundary(file, () => now);
    assert.deepEqual(
      await unlock({ ...alpha, revision: 2 }, a.dispatch("fixture_A", read).envelope),
      plaintext,
    );
    assert.equal(
      a.dispatch("fixture_A", {
        action: "delete-vault",
        generation: 2,
        vaultId: "shared",
        revision: 2,
        confirmed: true,
      }).ok,
      true,
    );
    assert.equal(b.dispatch("fixture_A2", create).code, "conflict");
    assert.equal(
      a.dispatch("fixture_A", {
        action: "set-sync",
        enabled: false,
        generation: 2,
        confirmed: true,
      }).generation,
      3,
    );
    assert.equal(b.dispatch("fixture_A2", read).code, "conflict");
    assert.equal(b.dispatch("fixture_A2", { ...read, generation: 3 }).code, "consent_required");
    assert.equal(a.dispatch("fixture_A", { ...enable, generation: 3 }).generation, 4);
    assert.deepEqual(b.dispatch("fixture_A2", { action: "list", generation: 4 }).vaults, []);
    assert.equal(
      a.dispatch("fixture_Stale", { action: "delete-account", confirmed: true }).code,
      "reauth_required",
    );
    assert.equal(a.dispatch("fixture_A", { action: "delete-account", confirmed: true }).ok, true);
    assert.equal(b.dispatch("fixture_A2", { action: "status" }).code, "unauthenticated");
    assert.equal(b.dispatch("fixture_B", read).ok, true);
    a.close();
    a = undefined;
    b.close();
    b = undefined;
    a = openDurableAccountBoundary(file, () => now);
    assert.equal(a.dispatch("fixture_A", { action: "status" }).code, "unauthenticated");
    assert.equal(a.dispatch("fixture_B", read).ok, true);
  } finally {
    a?.close();
    b?.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("2D.8: QA auth transport is locked by default and requires provider identity plus live session", async () => {
  const { accountSessionCheck } = await import("../src/lib/accountSession.server.ts");
  const a = "00000000-0000-4000-8000-000000000001";
  const b = "00000000-0000-4000-8000-000000000002";
  const env = {
    HUMIND_ACCOUNT_SESSION_CHECK: "qa-only",
    HUMIND_QA_SUPABASE_REF: "abcdefghijklmnopqrst",
    HUMIND_QA_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_fixture123456789",
    HUMIND_QA_ACCOUNT_IDS: a + "," + b,
  };
  const token = "Bearer fixture.token.signature";
  const request = (options = {}) =>
    new Request("https://humind.invalid/api/account/session-check", {
      method: "POST",
      headers: { authorization: token, origin: "https://humind.invalid" },
      ...options,
    });
  const result = (value, status = 200) => Response.json(value, { status });
  const scenarios = [
    {
      responses: [result({ id: a, is_anonymous: false }), result({ accountId: a })],
      status: 200,
      calls: 2,
    },
    { responses: [result({ id: a, is_anonymous: true })], status: 401, calls: 1 },
    {
      responses: [result({ id: "00000000-0000-4000-8000-000000000003", is_anonymous: false })],
      status: 401,
      calls: 1,
    },
    { responses: [result({ id: a })], status: 401, calls: 1 },
    { responses: [result({}, 401)], status: 401, calls: 1 },
    { responses: [result({}, 429)], status: 503, calls: 1 },
    { responses: [result({ id: a, is_anonymous: false }), result(null)], status: 401, calls: 2 },
    {
      responses: [result({ id: a, is_anonymous: false }), result({ accountId: b })],
      status: 401,
      calls: 2,
    },
    {
      responses: [result({ id: a, is_anonymous: false }), result({ accountId: a, extra: true })],
      status: 401,
      calls: 2,
    },
    { responses: [result({ id: a, is_anonymous: false }), result({}, 403)], status: 401, calls: 2 },
    { responses: [result({ id: a, is_anonymous: false }), result({}, 404)], status: 503, calls: 2 },
    {
      responses: [result({ id: a, is_anonymous: false, extra: "x".repeat(70000) })],
      status: 401,
      calls: 1,
    },
  ];
  let forbiddenCalls = 0;
  const forbidden = async () => {
    forbiddenCalls++;
    throw Error("Unexpected network call");
  };
  for (const badEnv of [
    {},
    { ...env, HUMIND_QA_SUPABASE_REF: "evil.com/path" },
    { ...env, HUMIND_QA_SUPABASE_PUBLISHABLE_KEY: "sb_secret_fixture" },
    { ...env, HUMIND_QA_ACCOUNT_IDS: a + "," + a },
  ]) {
    assert.equal((await accountSessionCheck(request(), badEnv, forbidden)).status, 503);
  }
  assert.equal((await accountSessionCheck(request({ method: "GET" }), env, forbidden)).status, 405);
  assert.equal(
    (
      await accountSessionCheck(
        request({ headers: { authorization: token, origin: "https://other.invalid" } }),
        env,
        forbidden,
      )
    ).status,
    403,
  );
  assert.equal((await accountSessionCheck(request({ body: "{}" }), env, forbidden)).status, 400);
  assert.equal((await accountSessionCheck(request({ headers: {} }), env, forbidden)).status, 401);
  assert.equal(forbiddenCalls, 0);
  for (const scenario of scenarios) {
    let calls = 0;
    const mock = async (url, init) => {
      assert.equal(
        url,
        "https://abcdefghijklmnopqrst.supabase.co" +
          (calls === 0 ? "/auth/v1/user" : "/rest/v1/rpc/humind_qa_session_identity"),
      );
      assert.equal(init.redirect, "error");
      assert.equal(init.cache, "no-store");
      assert.equal(init.headers.authorization, token);
      assert.equal(init.headers.apikey, env.HUMIND_QA_SUPABASE_PUBLISHABLE_KEY);
      assert.equal(init.method, calls === 0 ? "GET" : "POST");
      assert.equal(init.body, calls === 0 ? undefined : "{}");
      return scenario.responses[calls++];
    };
    const response = await accountSessionCheck(request(), env, mock);
    assert.equal(response.status, scenario.status);
    assert.equal(calls, scenario.calls);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.deepEqual(await response.json(), { authenticated: scenario.status === 200 });
  }
  const offline = await accountSessionCheck(request(), env, async () => {
    throw Error("offline");
  });
  assert.equal(offline.status, 503);
  const controller = new AbortController();
  let calls = 0;
  const aborted = await accountSessionCheck(
    request({ signal: controller.signal }),
    env,
    async () => {
      calls++;
      controller.abort();
      return result({ id: a, is_anonymous: false });
    },
  );
  assert.notEqual(aborted.status, 200);
  assert.equal(calls, 1);
});
