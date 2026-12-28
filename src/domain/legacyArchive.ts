import { THOUGHTS_STORAGE_KEY, isValidThought, type Thought } from "./thoughts";
import { withLocalWriteLock } from "./localWriteLock";
import type { ThoughtVault } from "./thoughtVault";

type LegacyStorage = Pick<Storage, "getItem" | "removeItem">;
export type LegacySnapshot =
  | { status: "unavailable" | "absent"; revision: null; count: 0 }
  | { status: "invalid" | "valid"; revision: string; count: number };
export type LegacyMigrationResult = "migrated" | "copied_legacy_retained";

const key = THOUGHTS_STORAGE_KEY;
const knownFields = new Set([
  "id",
  "text",
  "createdAt",
  "source",
  "tags",
  "memoryAllowed",
  "analysisAllowed",
  "reportExcluded",
  "originId",
  "dreamAssociation",
]);

function parse(raw: string): Thought[] {
  const decoded: unknown = JSON.parse(raw);
  if (
    !Array.isArray(decoded) ||
    !decoded.every(
      (t) => isValidThought(t) && Object.keys(t).every((field) => knownFields.has(field)),
    ) ||
    new Set(decoded.map((t) => t.id)).size !== decoded.length
  )
    throw new Error("Archivio legacy non migrabile integralmente");
  return decoded;
}

// Revision is an internal exact comparison token, never displayed or logged.
export function inspectLegacy(storage: LegacyStorage): LegacySnapshot {
  let raw: string | null;
  try {
    raw = storage.getItem(key);
  } catch {
    return { status: "unavailable", revision: null, count: 0 };
  }
  if (raw === null) return { status: "absent", revision: null, count: 0 };
  try {
    return { status: "valid", revision: raw, count: parse(raw).length };
  } catch {
    return { status: "invalid", revision: raw, count: 0 };
  }
}

function verifyRevision(storage: LegacyStorage, snapshot: LegacySnapshot) {
  if (snapshot.revision === null || storage.getItem(key) !== snapshot.revision)
    throw new Error("Archivio legacy modificato: ricontrollalo");
}

function removeVerified(storage: LegacyStorage, snapshot: LegacySnapshot) {
  verifyRevision(storage, snapshot);
  storage.removeItem(key);
  if (storage.getItem(key) !== null) throw new Error("Rimozione legacy non verificata");
}

export function deleteLegacy(
  storage: LegacyStorage,
  snapshot: LegacySnapshot,
  confirmation: string,
) {
  return withLocalWriteLock(key, () => {
    if (confirmation !== "ELIMINA LEGACY") throw new Error("Cancellazione non confermata");
    removeVerified(storage, snapshot);
  });
}

function importedNote(note: Thought): Thought {
  return { ...note, memoryAllowed: false, analysisAllowed: false, reportExcluded: true };
}

function equivalent(a: Thought, b: Thought) {
  return Array.from(knownFields).every(
    (field) =>
      JSON.stringify(a[field as keyof Thought]) === JSON.stringify(b[field as keyof Thought]),
  );
}

export function migrateLegacy(
  storage: LegacyStorage,
  snapshot: LegacySnapshot,
  vault: ThoughtVault,
  confirmation: string,
  mayMigrate: () => boolean,
): Promise<LegacyMigrationResult> {
  return withLocalWriteLock(key, async () => {
    if (
      confirmation !== "MIGRA LEGACY" ||
      snapshot.status !== "valid" ||
      !mayMigrate() ||
      !vault.isCurrent()
    )
      throw new Error("Migrazione non autorizzata");
    verifyRevision(storage, snapshot);
    const notes = parse(snapshot.revision).map(importedNote);
    const current = vault.list();
    const byId = new Map(current.map((note) => [note.id, note]));
    const additions: Thought[] = [];
    for (const note of notes) {
      const existing = byId.get(note.id);
      if (existing && !equivalent(existing, note))
        throw new Error("Conflitto tra note: legacy conservato");
      if (!existing) additions.push(note);
    }
    let result: LegacyMigrationResult = "copied_legacy_retained";
    // Keep the vault write lock through the verified legacy removal. The legacy
    // lock prevents another cooperating migration/deletion from racing this copy.
    await vault.save([...additions, ...current], {
      mayCommit: () => {
        verifyRevision(storage, snapshot);
        return mayMigrate();
      },
      afterCommit: () => {
        try {
          removeVerified(storage, snapshot);
          result = "migrated";
        } catch {
          /* Copy committed; do not claim legacy removal. Retry is idempotent. */
        }
      },
    });
    return result;
  });
}
