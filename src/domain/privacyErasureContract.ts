// Server-internal, provider-neutral erasure workflow prototype.
// Not an HTTP/API contract or proof of a real deletion. Never accept evidence
// from clients. Real adapters must bind acknowledgements to scoped operations
// and persist changes atomically with the access/restore fence.
export const ERASURE_SURFACES = [
  "access-restore-fence",
  "in-flight-work",
  "live-snapshots",
  "derived-data",
  "files-and-caches",
  "logs-and-analytics",
  "backups",
  "ai-provider",
  "account-identity",
  "sessions",
] as const;
export type ErasureSurface = (typeof ERASURE_SURFACES)[number];
export type ErasureScope =
  | "entry"
  | "vault"
  | "sync-revocation"
  | "account"
  | "analysis-revocation";
type Outcome = "verified-removed" | "verified-absent" | "retry-required" | "retained";
type SurfaceStatus = "pending" | "in-progress" | Outcome;
type SurfaceState = { status: SurfaceStatus; attempt: number };
export type ErasureState = Readonly<{
  operationId: string; // unique server-generated opaque id; never use as authentication
  scope: ErasureScope;
  surfaces: Readonly<Partial<Record<ErasureSurface, Readonly<SurfaceState>>>>;
}>;
export type ErasureAttempt = {
  operationId: string;
  surface: ErasureSurface;
  attempt: number;
};

const verified = (s?: SurfaceState) =>
  s?.status === "verified-removed" || s?.status === "verified-absent";
const validId = (id: unknown): id is string =>
  typeof id === "string" && /^[A-Za-z0-9_-]{16,128}$/.test(id);
const outcomes: readonly Outcome[] = [
  "verified-removed",
  "verified-absent",
  "retry-required",
  "retained",
];

export function requiredErasureSurfaces(scope: ErasureScope): readonly ErasureSurface[] {
  switch (scope) {
    case "account":
      return [...ERASURE_SURFACES];
    case "entry":
    case "vault":
    case "sync-revocation":
      return ERASURE_SURFACES.filter((s) => s !== "account-identity" && s !== "sessions");
    case "analysis-revocation":
      // Preserve source notes and account; remove only revoked analysis
      // artifacts and provider inputs/outputs, including copies and backups.
      return ERASURE_SURFACES.filter(
        (s) => s !== "live-snapshots" && s !== "account-identity" && s !== "sessions",
      );
    default:
      throw new Error("Unsupported erasure scope");
  }
}

export function startErasure(operationId: string, scope: ErasureScope): ErasureState {
  if (!validId(operationId)) throw new Error("Invalid operation id");
  return {
    operationId,
    scope,
    surfaces: Object.fromEntries(
      requiredErasureSurfaces(scope).map((s) => [s, { status: "pending", attempt: 0 }]),
    ),
  };
}

// A verified access/restore fence precedes any destructive work; the queue
// must then be drained/cancelled before erasing copies. This avoids marking
// completed while an old in-flight job could still recreate material.
export function beginErasureAttempt(
  state: ErasureState,
  surface: ErasureSurface,
): { state: ErasureState; attempt: ErasureAttempt } | null {
  const prior = state.surfaces[surface];
  if (!requiredErasureSurfaces(state.scope).includes(surface) || !prior || verified(prior))
    return null;
  if (surface !== "access-restore-fence" && !verified(state.surfaces["access-restore-fence"]))
    return null;
  if (
    surface !== "access-restore-fence" &&
    surface !== "in-flight-work" &&
    !verified(state.surfaces["in-flight-work"])
  )
    return null;
  if (!Number.isSafeInteger(prior.attempt) || prior.attempt >= Number.MAX_SAFE_INTEGER - 1)
    return null;
  const attempt = prior.attempt + 1;
  return {
    state: {
      ...state,
      surfaces: { ...state.surfaces, [surface]: { status: "in-progress", attempt } },
    },
    attempt: { operationId: state.operationId, surface, attempt },
  };
}

// Only a trusted, authenticated internal adapter can make this call.
// A stale/duplicate or unrelated acknowledgement does not change state.
// "Retained" is not success, e.g. backup retention or provider unable to purge.
export function acknowledgeErasure(
  state: ErasureState,
  attempt: ErasureAttempt,
  outcome: Outcome,
): ErasureState {
  if (
    !attempt ||
    attempt.operationId !== state.operationId ||
    !requiredErasureSurfaces(state.scope).includes(attempt.surface) ||
    !outcomes.includes(outcome)
  )
    return state;
  const prior = state.surfaces[attempt.surface];
  if (!prior || prior.status !== "in-progress" || prior.attempt !== attempt.attempt) return state;
  // The guard is a positive control, not a removable/absent data copy.
  if (
    (attempt.surface === "access-restore-fence" || attempt.surface === "in-flight-work") &&
    outcome === "verified-absent"
  )
    return state;
  return {
    ...state,
    surfaces: { ...state.surfaces, [attempt.surface]: { ...prior, status: outcome } },
  };
}

// Minimal content-free receipt; no accountId, note ID, prompt, provider
// response or operation token. No completed claim for missing surfaces.
// A future status endpoint must separately authenticate/authorize access.
export function erasureSummary(state: ErasureState) {
  const surfaces = requiredErasureSurfaces(state.scope);
  const completed = surfaces.filter((s) => verified(state.surfaces[s])).length;
  const retained = surfaces.filter((s) => state.surfaces[s]?.status === "retained");
  const retry = surfaces.filter((s) => state.surfaces[s]?.status === "retry-required");
  return {
    scope: state.scope,
    status:
      completed === surfaces.length
        ? "verified-complete"
        : retained.length || retry.length
          ? "requires-follow-up"
          : "pending",
    verifiedSurfaces: completed,
    requiredSurfaces: surfaces.length,
    retainedSurfaces: retained,
    retrySurfaces: retry,
    externalExportsRecallable: false,
  } as const;
}

// Conservative restore rule for opaque encrypted snapshots. A restored DB
// cannot be its own authority: the anchor must come from a current,
// independent, trusted monotonic ledger that is not rolled back with backups.
// A deleted/revoked/unknown account or vault has no usable anchor. This is a
// reference predicate, not a ledger, digest verifier, or production restore.
export type RestoreSnapshotIdentity = {
  accountId: string;
  vaultId: string;
  generation: number;
  revision: number;
  digest: string;
};
export type RestoreAnchor = RestoreSnapshotIdentity & { accountActive: true; syncEnabled: true };
const validSnapshotIdentity = (v: RestoreSnapshotIdentity) =>
  validId(v.accountId) &&
  /^[A-Za-z0-9_-]{1,64}$/.test(v.vaultId) &&
  Number.isSafeInteger(v.generation) &&
  v.generation > 0 &&
  Number.isSafeInteger(v.revision) &&
  v.revision > 0 &&
  /^[a-f0-9]{64}$/.test(v.digest);

export function mayRestoreSnapshot(
  candidate: RestoreSnapshotIdentity | null,
  trustedCurrentAnchor: RestoreAnchor | null,
): boolean {
  if (
    !candidate ||
    !trustedCurrentAnchor ||
    trustedCurrentAnchor.accountActive !== true ||
    trustedCurrentAnchor.syncEnabled !== true ||
    !validSnapshotIdentity(candidate) ||
    !validSnapshotIdentity(trustedCurrentAnchor)
  )
    return false;
  return (
    candidate.accountId === trustedCurrentAnchor.accountId &&
    candidate.vaultId === trustedCurrentAnchor.vaultId &&
    candidate.generation === trustedCurrentAnchor.generation &&
    candidate.revision === trustedCurrentAnchor.revision &&
    candidate.digest === trustedCurrentAnchor.digest
  );
}
