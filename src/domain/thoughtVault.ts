import { isValidThought, type Thought } from "./thoughts";
import { validConversations, type ArchivedConversation } from "./conversationArchive";
import { withLocalWriteLock } from "./localWriteLock";

type VaultStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Envelope = { version: 1; salt: string; iv: string; ciphertext: string };
export type ThoughtVault = {
  id: string;
  /** False after external revision, deletion or a read failure. Reopen to recover. */
  isCurrent(): boolean;
  list(): Thought[];
  listConversations(): ArchivedConversation[];
  saveConversations(
    conversations: ArchivedConversation[],
    options?: { mayCommit?: () => boolean; afterCommit?: () => void },
  ): Promise<void>;
  save(
    thoughts: Thought[],
    options?: { mayCommit?: () => boolean; afterCommit?: () => void },
  ): Promise<void>;
  destroy(confirmedId: string): Promise<void>;
};

const bytes = (value: string) => Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
const base64 = (value: Uint8Array) =>
  btoa(Array.from(value, (char) => String.fromCharCode(char)).join(""));
const encoder = new TextEncoder();
const clone = (thoughts: Thought[]) => structuredClone(thoughts);
const validList = (value: unknown): value is Thought[] =>
  Array.isArray(value) &&
  value.every(isValidThought) &&
  new Set(value.map((t) => t.id)).size === value.length;

async function deriveKey(password: string, salt: Uint8Array<ArrayBuffer>) {
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveKey",
  ]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600_000 },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

// Local prototype: an isolated encrypted namespace, NOT authenticated server accounts.
// Never overwrite bad data, never fall back to plaintext. The passphrase is not persisted.
export async function openVault(
  storage: VaultStorage,
  id: string,
  password: string,
  create: boolean,
  mayCreate: () => boolean = () => true,
): Promise<ThoughtVault> {
  if (!/^[a-z0-9_-]{1,40}$/.test(id) || password.length < 12 || !globalThis.crypto?.subtle) {
    throw new Error("Vault non disponibile o credenziali non valide");
  }
  const storageKey = "humind.vault.v1." + id;
  let previous = storage.getItem(storageKey);
  if (create ? previous !== null : previous === null)
    throw new Error("Vault già esistente o non trovato");
  let envelope: Envelope | null = null;
  let salt: Uint8Array<ArrayBuffer>;
  if (create) salt = crypto.getRandomValues(new Uint8Array(16));
  else {
    envelope = JSON.parse(previous!) as Envelope;
    if (
      envelope.version !== 1 ||
      typeof envelope.salt !== "string" ||
      typeof envelope.iv !== "string" ||
      typeof envelope.ciphertext !== "string"
    )
      throw new Error("Vault non valido");
    salt = bytes(envelope.salt);
    if (salt.length !== 16 || bytes(envelope.iv).length !== 12) throw new Error("Vault non valido");
  }
  const key = await deriveKey(password, salt);
  const additionalData = encoder.encode(storageKey);
  let current: Thought[] = [];
  let conversations: ArchivedConversation[] = [];
  if (envelope) {
    const plaintext = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes(envelope.iv), additionalData },
      key,
      bytes(envelope.ciphertext),
    );
    const decoded: unknown = JSON.parse(new TextDecoder().decode(plaintext));
    if (validList(decoded)) current = decoded;
    else if (
      decoded &&
      typeof decoded === "object" &&
      "version" in decoded &&
      decoded.version === 2 &&
      "thoughts" in decoded &&
      validList(decoded.thoughts) &&
      "conversations" in decoded &&
      validConversations(decoded.conversations)
    ) {
      current = decoded.thoughts;
      conversations = decoded.conversations;
    } else throw new Error("Contenuto non valido");
  }
  let writing = false;
  let invalidated = false;
  const isCurrent = () => {
    if (invalidated) return false;
    try {
      if (storage.getItem(storageKey) === previous) return true;
    } catch {
      /* fail closed */
    }
    invalidated = true;
    current = [];
    conversations = [];
    return false;
  };
  async function commit(
    thoughts: Thought[],
    archive: ArchivedConversation[],
    options?: { mayCommit?: () => boolean; afterCommit?: () => void },
  ) {
    if (!isCurrent() || writing || !validList(thoughts) || !validConversations(archive))
      throw new Error("Scrittura non valida o in corso");
    writing = true;
    try {
      const next = clone(thoughts);
      const nextArchive = structuredClone(archive);
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const cipher = await crypto.subtle.encrypt(
        { name: "AES-GCM", iv, additionalData },
        key,
        encoder.encode(JSON.stringify({ version: 2, thoughts: next, conversations: nextArchive })),
      );
      const raw = JSON.stringify({
        version: 1,
        salt: base64(salt),
        iv: base64(iv),
        ciphertext: base64(new Uint8Array(cipher)),
      } satisfies Envelope);
      await withLocalWriteLock(storageKey, () => {
        if (!isCurrent() || options?.mayCommit?.() === false)
          throw new Error("Vault modificato o scrittura non autorizzata");
        storage.setItem(storageKey, raw);
        previous = raw;
        current = next;
        conversations = nextArchive;
        if (!isCurrent()) throw new Error("Verifica di scrittura non riuscita");
        options?.afterCommit?.();
      });
    } finally {
      writing = false;
    }
  }
  const vault: ThoughtVault = {
    id,
    isCurrent,
    list: () => (isCurrent() ? clone(current) : []),
    listConversations: () => (isCurrent() ? structuredClone(conversations) : []),
    save: (thoughts, options) => commit(thoughts, conversations, options),
    saveConversations: (archive, options) => commit(current, archive, options),
    async destroy(confirmedId) {
      if (confirmedId !== id || writing || !isCurrent())
        throw new Error("Cancellazione non confermata");
      writing = true;
      try {
        await withLocalWriteLock(storageKey, () => {
          if (!isCurrent()) throw new Error("Vault modificato: riaprilo");
          try {
            storage.removeItem(storageKey);
            if (storage.getItem(storageKey) !== null)
              throw new Error("Cancellazione non verificata");
          } finally {
            // A failed removal or read is not a successful deletion; lock anyway.
            invalidated = true;
            current = [];
            conversations = [];
          }
        });
      } finally {
        writing = false;
      }
    },
  };
  if (create) await vault.save([], { mayCommit: mayCreate });
  if (!isCurrent()) throw new Error("Vault modificato: riaprilo");
  return vault;
}

// Explicit export only; the user is told the downloaded file is plaintext.
export function exportThoughts(thoughts: Thought[]): string {
  if (!validList(thoughts)) throw new Error("Export non valido");
  return JSON.stringify({ version: 1, thoughts }, null, 2);
}

// Prepare an explicit export of the supplied active-vault snapshot only.
export function buildVaultExport(thoughts: Thought[], archive?: ArchivedConversation[]) {
  if (archive !== undefined && !validConversations(archive)) throw new Error("Export non valido");
  if (!validList(thoughts)) throw new Error("Export non valido");
  return {
    fileName: "humind-note.json",
    noteCount: thoughts.length,
    conversationCount: archive?.length ?? 0,
    json: archive?.length
      ? JSON.stringify({ version: 2, thoughts, conversations: archive }, null, 2)
      : exportThoughts(thoughts),
  };
}

// A prepared full backup must match both live datasets, not simply an open key.
export function matchesVaultSnapshot(
  vault: ThoughtVault | null,
  thoughts: Thought[],
  archive: ArchivedConversation[],
) {
  return (
    !!vault &&
    vault.isCurrent() &&
    JSON.stringify(vault.list()) === JSON.stringify(thoughts) &&
    JSON.stringify(vault.listConversations()) === JSON.stringify(archive) &&
    vault.isCurrent()
  );
}
